-- ============================================================
-- HIDRA Hub v2.3.13 · 시험·과제 알림판 승인제 · 알림받기 · 임원진 1:1 문의 디렉터리
-- (멱등 · idempotent — 여러 번 실행해도 안전 · 기존 데이터 보존)
-- ============================================================
-- 추가되는 것
--   A. 시험·과제 알림판 임원진 승인제 (public.course_deadlines 확장)
--        · approval_status ('pending' 기본 | 'approved' | 'rejected') · reviewed_by · reviewed_at · reject_reason
--        · create_course_deadline : 임원진 직접 등록 → 즉시 'approved' / 일반 회원 제보 → 'pending' + 모든 임원진에게 notifications('deadline') 발송
--        · list_course_deadlines  : 'approved' 만 반환 (+ alert_count · my_alert 추가) — 미승인 제보 절대 유출 금지
--        · list_my_course_deadlines(p_token) : 내가 제보한 일정(승인 대기/반려됨/승인됨)만 approval_status · reject_reason 포함해 본인에게
--        · admin_list_course_deadlines(p_token, p_status) : 임원진 전용 (비임원진 403) · 제보자 표시는 '{YY}학번 {이름}'
--        · admin_review_course_deadline(p_token, p_id, p_action, p_reason) : 'approve' | 'reject' · 처리 결과를 제보자에게 notifications('deadline')
--   B. 시험·과제 '알림받기' 구독 (public.course_deadline_alerts)
--        · RLS ON · 정책 0 · anon/authenticated 직접 접근 0 (SECURITY DEFINER RPC 로만)
--        · toggle_course_deadline_alert(p_token, p_deadline_id) → { deadline_id, subscribed, alert_count }
--        · list_my_deadline_alerts(p_token) → 내가 알림받기 켠 deadline_id 배열
--        · get_my_deadline_reminders(p_token) → 내가 알림받기 켠 일정 중 오늘(D-day)~D-3 임박 일정
--        · 웹 푸시(VAPID/Edge Function/sw push) 없음 — 앱 내 알림 · D-day 강조 · .ics 캘린더 알람만
--   C. 개별 임원진 1:1 문의 디렉터리 list_exec_directory(p_token)
--        · 로그인 회원만 (비로그인 403 invalid_session) · 임원진(role='executive') 최소 공개 정보만
--        · { id, label('{YY}학번 {이름}'), exec_tier, tier_label('회장단'|'부장단'|'임원진'), is_owner, dept, is_self }
--        · 전화번호 · 전체 학번 · 비밀번호 해시 · 디스코드 · 토큰 0건
--        · 실제 1:1 대화는 기존 open_or_create_dm(p_token, p_target_member_id) 로 그 임원진에게만
--   D. notifications.kind check 에 'deadline' 추가 (기존 값 그대로 유지)
--
-- 보안 원칙
--   · 세션 토큰(member_from_token) 검증 · 비임원진 admin_* → 403 forbidden
--   · 기존 보호 대상(admin_delete_roster · member_public_json · 익명 쪽지 · post_confirmed_members · meal chat) 불변
--   · 웹 푸시 · 디스코드 초대 링크 · 워크플로 없음
-- ============================================================

begin;

-- ------------------------------------------------------------
-- A-1. course_deadlines — 승인 상태 컬럼 확장
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'course_deadlines' and column_name = 'approval_status'
  ) then
    alter table public.course_deadlines add column approval_status text not null default 'pending';
    -- 마이그레이션 이전에 이미 올라와 있던 일정은 그대로 승인 상태 유지
    update public.course_deadlines set approval_status = 'approved';
  end if;
end $$;

alter table public.course_deadlines add column if not exists reviewed_by uuid references public.members(id) on delete set null;
alter table public.course_deadlines add column if not exists reviewed_at timestamptz;
alter table public.course_deadlines add column if not exists reject_reason text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.course_deadlines'::regclass and conname = 'course_deadlines_approval_status_check'
  ) then
    alter table public.course_deadlines
      add constraint course_deadlines_approval_status_check
      check (approval_status in ('pending', 'approved', 'rejected'));
  end if;
end $$;

create index if not exists course_deadlines_approval_idx on public.course_deadlines(approval_status);

-- notifications.kind check — 'deadline' 허용 (기존 'application' · 'reset' · 'system' · 'chat' 유지)
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('application', 'reset', 'system', 'chat', 'deadline'));

-- ------------------------------------------------------------
-- B-1. course_deadline_alerts — '알림받기' 구독 (회원 × 일정)
-- ------------------------------------------------------------
create table if not exists public.course_deadline_alerts (
  member_id uuid not null references public.members(id) on delete cascade,
  deadline_id uuid not null references public.course_deadlines(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (member_id, deadline_id)
);

create index if not exists course_deadline_alerts_deadline_idx on public.course_deadline_alerts(deadline_id);

alter table public.course_deadline_alerts enable row level security;
revoke all on table public.course_deadline_alerts from public, anon, authenticated;
-- 정책 0개 — SECURITY DEFINER RPC 로만 접근

-- ------------------------------------------------------------
-- 공통 아이템 JSON (내부 전용 · revoke)
--   · 공개 필드 + confirm_count · dispute_count · alert_count(숫자만) · my_vote · my_alert · approval_status · reject_reason
--   · 전화번호 · 전체 학번 · created_by UUID · reviewed_by UUID 0건
-- ------------------------------------------------------------
create or replace function public.course_deadline_item_json(p_d public.course_deadlines, p_uid uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', p_d.id,
    'course_name', p_d.course_name,
    'course_code', coalesce(p_d.course_code, ''),
    'professor', p_d.professor,
    'section', coalesce(p_d.section, ''),
    'semester', p_d.semester,
    'kind', p_d.kind,
    'title', p_d.title,
    'due_at', p_d.due_at,
    'location', coalesce(p_d.location, ''),
    'note', coalesce(p_d.note, ''),
    'author_label', coalesce(nullif(p_d.author_label, ''), '익명 학우'),
    'is_sample', p_d.is_sample,
    'confirm_count', (select count(*)::int from public.course_deadline_votes v where v.deadline_id = p_d.id and v.vote = 'confirm'),
    'dispute_count', (select count(*)::int from public.course_deadline_votes v where v.deadline_id = p_d.id and v.vote = 'dispute'),
    'alert_count', (select count(*)::int from public.course_deadline_alerts a where a.deadline_id = p_d.id),
    'is_exec_verified', p_d.is_exec_verified,
    'verified', (
      p_d.is_exec_verified
      or (
        (select count(*) from public.course_deadline_votes v where v.deadline_id = p_d.id and v.vote = 'confirm') >= 2
        and (select count(*) from public.course_deadline_votes v where v.deadline_id = p_d.id and v.vote = 'confirm')
          > (select count(*) from public.course_deadline_votes v where v.deadline_id = p_d.id and v.vote = 'dispute')
      )
    ),
    'my_vote', case
      when p_uid is null then null
      else (select v.vote from public.course_deadline_votes v where v.deadline_id = p_d.id and v.member_id = p_uid limit 1)
    end,
    'my_alert', case
      when p_uid is null then false
      else exists (select 1 from public.course_deadline_alerts a where a.deadline_id = p_d.id and a.member_id = p_uid)
    end,
    'is_mine', (p_uid is not null and p_d.created_by = p_uid),
    'approval_status', p_d.approval_status,
    'reject_reason', coalesce(p_d.reject_reason, ''),
    'created_at', p_d.created_at
  );
$$;
revoke all on function public.course_deadline_item_json(public.course_deadlines, uuid) from public, anon, authenticated;

-- ------------------------------------------------------------
-- A-2. list_course_deadlines — 공개 읽기 (비로그인 외부인 허용 · 승인된 것만 · PII 0건)
--      v2.3.13: approval_status = 'approved' 만 반환 (+ alert_count · my_alert)
-- ------------------------------------------------------------
create or replace function public.list_course_deadlines(
  p_token text default null,
  p_semester text default null,
  p_search text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_uid uuid := null;
  v_sem text;
  v_q text;
  v_out jsonb;
begin
  /* 로그인 토큰이 유효하면 my_vote · my_alert · is_mine 을 채우고, 없거나 잘못돼도 외부인처럼 읽기만 가능 */
  if p_token is not null and length(btrim(p_token)) >= 16 then
    begin
      v_m := public.member_from_token(p_token);
      v_uid := v_m.id;
    exception when others then
      v_uid := null;
    end;
  end if;

  v_sem := nullif(btrim(coalesce(p_semester, '')), '');
  if v_sem = '전체' then v_sem := null; end if;
  v_q := nullif(btrim(coalesce(p_search, '')), '');
  if v_q is not null then
    v_q := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');
  end if;

  select coalesce(jsonb_agg(public.course_deadline_item_json(d, v_uid)
      order by (d.due_at >= now()) desc,
               case when d.due_at >= now() then d.due_at end asc,
               d.due_at desc,
               d.created_at desc), '[]'::jsonb)
  into v_out
  from public.course_deadlines d
  where d.approval_status = 'approved'
    and (v_sem is null or d.semester = v_sem)
    and (v_q is null
         or d.course_name ilike '%' || v_q || '%'
         or d.professor ilike '%' || v_q || '%'
         or coalesce(d.section, '') ilike '%' || v_q || '%'
         or coalesce(d.course_code, '') ilike '%' || v_q || '%'
         or d.title ilike '%' || v_q || '%');

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- A-3. list_my_course_deadlines — 내가 제보한 일정 (본인만 · 승인 대기/반려됨/승인됨 + 사유)
-- ------------------------------------------------------------
create or replace function public.list_my_course_deadlines(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);

  select coalesce(jsonb_agg(public.course_deadline_item_json(d, v_m.id) order by d.created_at desc), '[]'::jsonb)
  into v_out
  from public.course_deadlines d
  where d.created_by = v_m.id;

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- A-4. create_course_deadline — 일정 제보 (로그인 필수)
--      · 임원진(executive) 직접 등록 → 즉시 'approved' (reviewed_by = 본인, reviewed_at = now())
--      · 일반 회원 제보 → 'pending' + 모든 임원진에게 notifications('deadline') 발송
-- ------------------------------------------------------------
create or replace function public.create_course_deadline(
  p_token text,
  p_course_name text,
  p_professor text,
  p_kind text,
  p_title text,
  p_due_at timestamptz,
  p_course_code text default null,
  p_section text default null,
  p_semester text default '2026-겨울',
  p_location text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_course text;
  v_prof text;
  v_kind text;
  v_kind_label text;
  v_title text;
  v_code text;
  v_sec text;
  v_sem text;
  v_loc text;
  v_note text;
  v_label text;
  v_exec boolean;
  v_status text;
  v_row public.course_deadlines;
begin
  v_m := public.member_from_token(p_token);

  v_course := regexp_replace(btrim(coalesce(p_course_name, '')), '\s+', ' ', 'g');
  v_prof := regexp_replace(btrim(coalesce(p_professor, '')), '\s+', ' ', 'g');
  v_kind := lower(btrim(coalesce(p_kind, '')));
  v_title := regexp_replace(btrim(coalesce(p_title, '')), '\s+', ' ', 'g');
  v_code := nullif(regexp_replace(btrim(coalesce(p_course_code, '')), '\s+', ' ', 'g'), '');
  v_sec := nullif(regexp_replace(btrim(coalesce(p_section, '')), '\s+', ' ', 'g'), '');
  v_sem := nullif(regexp_replace(btrim(coalesce(p_semester, '')), '\s+', ' ', 'g'), '');
  v_loc := nullif(regexp_replace(btrim(coalesce(p_location, '')), '\s+', ' ', 'g'), '');
  v_note := nullif(btrim(coalesce(p_note, '')), '');

  if v_course = '' then raise exception 'course_required'; end if;
  if char_length(v_course) > 60 then raise exception 'course_too_long'; end if;
  if v_prof = '' then raise exception 'professor_required'; end if;
  if char_length(v_prof) > 40 then raise exception 'professor_too_long'; end if;
  if v_kind is null or v_kind not in ('midterm', 'final', 'hw', 'quiz', 'project', 'other') then raise exception 'invalid_deadline_kind'; end if;
  if v_title = '' then raise exception 'title_required'; end if;
  if char_length(v_title) > 80 then raise exception 'title_too_long'; end if;
  if p_due_at is null then raise exception 'due_required'; end if;
  if p_due_at < timestamptz '2000-01-01 00:00:00+00' or p_due_at > timestamptz '2100-01-01 00:00:00+00' then raise exception 'invalid_due_at'; end if;
  if v_code is not null and char_length(v_code) > 20 then raise exception 'course_code_too_long'; end if;
  if v_sec is not null and char_length(v_sec) > 30 then raise exception 'section_too_long'; end if;
  if v_sem is null then v_sem := '2026-겨울'; end if;
  if char_length(v_sem) > 20 then raise exception 'semester_too_long'; end if;
  if v_loc is not null and char_length(v_loc) > 80 then raise exception 'location_too_long'; end if;
  if v_note is not null and char_length(v_note) > 240 then raise exception 'note_too_long'; end if;

  /* 공개 표시용 작성자 라벨 — 실명·전화번호·전체 학번은 절대 저장하지 않음 */
  v_exec := (coalesce(v_m.role, 'member') = 'executive');
  if v_exec then
    v_label := 'HIDRA 임원진';
    v_status := 'approved';
  else
    v_status := 'pending';
    if v_m.student_id ~ '^[0-9]{4}' then
      v_label := substr(v_m.student_id, 3, 2) || '학번';
    else
      v_label := '익명 학우';
    end if;
  end if;

  insert into public.course_deadlines (
    course_name, course_code, professor, section, semester, kind, title, due_at,
    location, note, created_by, author_label, is_exec_verified,
    approval_status, reviewed_by, reviewed_at
  ) values (
    v_course, v_code, v_prof, v_sec, v_sem, v_kind, v_title, p_due_at,
    v_loc, v_note, v_m.id, v_label, v_exec,
    v_status,
    case when v_exec then v_m.id else null end,
    case when v_exec then now() else null end
  )
  returning * into v_row;

  /* 일반 회원 제보 → 모든 임원진에게 승인 대기 알림 */
  if not v_exec then
    v_kind_label := case v_kind
      when 'midterm' then '중간고사' when 'final' then '기말고사' when 'hw' then '과제'
      when 'quiz' then '퀴즈' when 'project' then '프로젝트' else '기타' end;
    insert into public.notifications (recipient_member_id, kind, title, body)
    select m.id, 'deadline', '새 시험·과제 제보 승인 대기',
           v_course || ' · ' || v_title || ' — ' || v_label || ' 제보 · ' || v_kind_label || ' '
             || to_char(p_due_at at time zone 'Asia/Seoul', 'MM.DD HH24:MI')
      from public.members m
     where coalesce(m.role, 'member') = 'executive'
       and m.id <> v_m.id;
  end if;

  return public.course_deadline_item_json(v_row, v_m.id);
end;
$$;

-- ------------------------------------------------------------
-- A-5. vote_course_deadline — 맞아요 👍 / 날짜 다름 ⚠️ / null(취소)
--      v2.3.13: 승인된 일정 또는 본인 제보만 투표 허용 (미승인 제보 보호)
-- ------------------------------------------------------------
create or replace function public.vote_course_deadline(
  p_token text,
  p_deadline_id uuid,
  p_vote text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_d public.course_deadlines;
  v_vote text;
  v_conf int;
  v_disp int;
begin
  v_m := public.member_from_token(p_token);

  select * into v_d from public.course_deadlines where id = p_deadline_id;
  if not found then raise exception 'not_found'; end if;

  if v_d.approval_status <> 'approved'
     and (v_d.created_by is null or v_d.created_by <> v_m.id) then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;

  v_vote := nullif(lower(btrim(coalesce(p_vote, ''))), '');
  if v_vote is not null and v_vote not in ('confirm', 'dispute') then
    raise exception 'invalid_vote';
  end if;

  if v_vote is null then
    delete from public.course_deadline_votes where deadline_id = p_deadline_id and member_id = v_m.id;
  else
    insert into public.course_deadline_votes (deadline_id, member_id, vote)
    values (p_deadline_id, v_m.id, v_vote)
    on conflict (deadline_id, member_id) do update set vote = excluded.vote, created_at = now();
  end if;

  select count(*) filter (where vote = 'confirm')::int, count(*) filter (where vote = 'dispute')::int
    into v_conf, v_disp
    from public.course_deadline_votes
   where deadline_id = p_deadline_id;

  return jsonb_build_object(
    'deadline_id', p_deadline_id,
    'confirm_count', v_conf,
    'dispute_count', v_disp,
    'my_vote', v_vote,
    'is_exec_verified', v_d.is_exec_verified,
    'verified', (v_d.is_exec_verified or (v_conf >= 2 and v_conf > v_disp))
  );
end;
$$;

-- ------------------------------------------------------------
-- A-6. admin_list_course_deadlines — 임원진 전용 승인 목록 (비임원진 403 forbidden)
--      p_status: 'pending'(기본) | 'approved' | 'rejected' | 'all'
--      제보자 표시: '{YY}학번 {이름}' (전화번호 · 전체 학번 0건)
-- ------------------------------------------------------------
create or replace function public.admin_list_course_deadlines(
  p_token text,
  p_status text default 'pending'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_status text;
  v_out jsonb;
begin
  /* 임원진 전용 — 비로그인 403 invalid_session · 일반 회원 403 forbidden (PT403) */
  v_m := public.member_from_token(p_token);
  if coalesce(v_m.role, 'member') <> 'executive' then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;

  v_status := lower(btrim(coalesce(p_status, '')));
  if v_status = '' then v_status := 'pending'; end if;
  if v_status not in ('pending', 'approved', 'rejected', 'all') then raise exception 'invalid_status'; end if;

  select coalesce(jsonb_agg(
      public.course_deadline_item_json(d, v_m.id)
        || jsonb_build_object(
             'submitter_label', case when d.created_by is null then '알 수 없음' else public.chat_member_label(d.created_by) end,
             'reviewed_at', d.reviewed_at,
             'reviewer_label', case when d.reviewed_by is null then '' else public.chat_member_label(d.reviewed_by) end
           )
      order by case d.approval_status when 'pending' then 0 when 'approved' then 1 else 2 end,
               case when d.approval_status = 'pending' then d.created_at end asc,
               d.created_at desc), '[]'::jsonb)
  into v_out
  from public.course_deadlines d
  where (v_status = 'all' or d.approval_status = v_status);

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- A-7. admin_review_course_deadline — 승인 / 반려 (임원진 전용 · 비임원진 403)
--      p_action: 'approve' | 'reject' · p_reason: 반려 사유(200자)
-- ------------------------------------------------------------
create or replace function public.admin_review_course_deadline(
  p_token text,
  p_id uuid,
  p_action text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_d public.course_deadlines;
  v_action text;
  v_reason text;
  v_prev text;
  v_row public.course_deadlines;
begin
  /* 임원진 전용 — 비로그인 403 invalid_session · 일반 회원 403 forbidden (PT403) */
  v_m := public.member_from_token(p_token);
  if coalesce(v_m.role, 'member') <> 'executive' then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;

  select * into v_d from public.course_deadlines where id = p_id for update;
  if not found then raise exception 'not_found'; end if;

  v_action := lower(btrim(coalesce(p_action, '')));
  if v_action not in ('approve', 'reject') then raise exception 'invalid_action'; end if;

  v_prev := v_d.approval_status;

  if v_action = 'approve' then
    update public.course_deadlines
       set approval_status = 'approved',
           reject_reason = null,
           reviewed_by = v_m.id,
           reviewed_at = now(),
           updated_at = now()
     where id = p_id
     returning * into v_row;

    if v_row.created_by is not null and v_prev <> 'approved' then
      insert into public.notifications (recipient_member_id, kind, title, body)
      values (v_row.created_by, 'deadline', '제보한 시험·과제 일정이 승인됐어요',
              v_row.course_name || ' · ' || v_row.title || ' — 임원진 승인 후 전체 시험·과제 알림판에 올라갔어요.');
    end if;
  else
    v_reason := nullif(regexp_replace(btrim(coalesce(p_reason, '')), '\s+', ' ', 'g'), '');
    if v_reason is null then raise exception 'reason_required'; end if;
    if char_length(v_reason) > 200 then raise exception 'reason_too_long'; end if;

    update public.course_deadlines
       set approval_status = 'rejected',
           reject_reason = v_reason,
           reviewed_by = v_m.id,
           reviewed_at = now(),
           updated_at = now()
     where id = p_id
     returning * into v_row;

    if v_row.created_by is not null and v_prev <> 'rejected' then
      insert into public.notifications (recipient_member_id, kind, title, body)
      values (v_row.created_by, 'deadline', '제보한 시험·과제 일정이 반려됐어요',
              v_row.course_name || ' · ' || v_row.title || ' — 사유: ' || v_reason);
    end if;
  end if;

  return public.course_deadline_item_json(v_row, v_m.id)
    || jsonb_build_object(
         'submitter_label', case when v_row.created_by is null then '알 수 없음' else public.chat_member_label(v_row.created_by) end,
         'reviewed_at', v_row.reviewed_at,
         'reviewer_label', public.chat_member_label(v_m.id)
       );
end;
$$;

-- ------------------------------------------------------------
-- B-2. toggle_course_deadline_alert — 알림받기 켜기/끄기 (로그인 필수)
--      승인된 일정 또는 본인 제보만 · 반환: { deadline_id, subscribed, alert_count }
-- ------------------------------------------------------------
create or replace function public.toggle_course_deadline_alert(
  p_token text,
  p_deadline_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_d public.course_deadlines;
  v_sub boolean;
  v_cnt int;
begin
  v_m := public.member_from_token(p_token);

  select * into v_d from public.course_deadlines where id = p_deadline_id;
  if not found then raise exception 'not_found'; end if;

  if v_d.approval_status <> 'approved'
     and (v_d.created_by is null or v_d.created_by <> v_m.id) then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;

  if exists (select 1 from public.course_deadline_alerts a where a.member_id = v_m.id and a.deadline_id = p_deadline_id) then
    delete from public.course_deadline_alerts where member_id = v_m.id and deadline_id = p_deadline_id;
    v_sub := false;
  else
    insert into public.course_deadline_alerts (member_id, deadline_id)
    values (v_m.id, p_deadline_id)
    on conflict (member_id, deadline_id) do nothing;
    v_sub := true;
  end if;

  select count(*)::int into v_cnt from public.course_deadline_alerts a where a.deadline_id = p_deadline_id;

  return jsonb_build_object('deadline_id', p_deadline_id, 'subscribed', v_sub, 'alert_count', v_cnt);
end;
$$;

-- ------------------------------------------------------------
-- B-3. list_my_deadline_alerts — 내가 알림받기 켠 deadline_id 배열
-- ------------------------------------------------------------
create or replace function public.list_my_deadline_alerts(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);

  select coalesce(jsonb_agg(a.deadline_id order by a.created_at desc), '[]'::jsonb)
  into v_out
  from public.course_deadline_alerts a
  where a.member_id = v_m.id;

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- B-4. get_my_deadline_reminders — 알림받기 켠 일정 중 오늘(D-day) ~ D-3 임박 일정
--      (KST 날짜 기준 · 승인된 일정만 · 앱 내 알림 카드용)
-- ------------------------------------------------------------
create or replace function public.get_my_deadline_reminders(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_today timestamptz;
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);

  v_today := (date_trunc('day', now() at time zone 'Asia/Seoul')) at time zone 'Asia/Seoul';

  select coalesce(jsonb_agg(public.course_deadline_item_json(d, v_m.id) order by d.due_at asc), '[]'::jsonb)
  into v_out
  from public.course_deadline_alerts a
  join public.course_deadlines d on d.id = a.deadline_id
  where a.member_id = v_m.id
    and d.approval_status = 'approved'
    and d.due_at >= v_today
    and d.due_at < v_today + interval '4 days';

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- C. list_exec_directory — 개별 임원진 1:1 문의용 디렉터리 (로그인 회원만 · 비로그인 403)
--    최소 공개 정보만 — 전화번호 · 전체 학번 · 비밀번호 해시 · 디스코드 · 토큰 0건
-- ------------------------------------------------------------
create or replace function public.list_exec_directory(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id,
      'label', public.chat_member_label(m.id),
      'exec_tier', coalesce(nullif(m.exec_tier, ''), 'staff'),
      'tier_label', case coalesce(nullif(m.exec_tier, ''), 'staff')
                      when 'president' then '회장단'
                      when 'lead' then '부장단'
                      else '임원진' end,
      'is_owner', coalesce(m.is_owner, false),
      'dept', coalesce(btrim(m.dept), ''),
      'is_self', (m.id = v_m.id)
    )
    order by case coalesce(nullif(m.exec_tier, ''), 'staff')
               when 'president' then 1 when 'lead' then 2 else 3 end,
             m.student_id nulls last, m.name), '[]'::jsonb)
  into v_out
  from public.members m
  where coalesce(m.role, 'member') = 'executive';

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- 권한 — anon(비로그인 외부인) · authenticated 실행 허용 (내부 검증은 함수가 수행)
-- ------------------------------------------------------------
grant execute on function public.list_course_deadlines(text, text, text) to anon, authenticated;
grant execute on function public.list_my_course_deadlines(text) to anon, authenticated;
grant execute on function public.create_course_deadline(text, text, text, text, text, timestamptz, text, text, text, text, text) to anon, authenticated;
grant execute on function public.vote_course_deadline(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_list_course_deadlines(text, text) to anon, authenticated;
grant execute on function public.admin_review_course_deadline(text, uuid, text, text) to anon, authenticated;
grant execute on function public.toggle_course_deadline_alert(text, uuid) to anon, authenticated;
grant execute on function public.list_my_deadline_alerts(text) to anon, authenticated;
grant execute on function public.get_my_deadline_reminders(text) to anon, authenticated;
grant execute on function public.list_exec_directory(text) to anon, authenticated;

-- ============================================================
-- E. 채팅방 나가기 확장 — 1:1 DM · 조원찾기 · 자유·이벤트 · 익명 쪽지 · 임원진 문의
--    (group · meal 은 기존처럼 참여자 제거 / house 공식 방은 나가기 불가 유지)
--    · public.chat_room_hides(room_id, member_id, hidden_at) — 내 채팅함에서만 숨김
--      RLS ON · 정책 0 · anon/authenticated 테이블 권한 0 · member/room ON DELETE CASCADE
--    · 새 메시지(created_at > hidden_at)가 오거나 open_or_create_* 로 다시 열면 자동 복귀
--    · get_unread_chat_count · list_my_chat_rooms 에서 숨긴 방 제외
--    · post 방을 나가도 post_confirmed_members · 대화 기록은 그대로 보존
-- ============================================================

create table if not exists public.chat_room_hides (
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (room_id, member_id)
);

create index if not exists chat_room_hides_member_idx on public.chat_room_hides(member_id);

alter table public.chat_room_hides enable row level security;
revoke all on table public.chat_room_hides from public, anon, authenticated;
-- 정책 0개 — SECURITY DEFINER RPC 로만 접근

-- E-1. leave_chat_room — group·meal 은 참여자 제거 / 1:1·문의·익명 방은 숨김(hidden) / house 는 불가
create or replace function public.leave_chat_room(p_token text, p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_room public.chat_rooms;
  v_left integer;
  v_kind text;
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if v_room.kind = 'house' then raise exception 'house_room_locked'; end if;
  if v_room.kind = 'meal' and coalesce(v_room.expires_at, 'epoch'::timestamptz) <= now() then
    raise exception 'meal_room_expired';
  end if;
  v_kind := v_room.kind;

  /* 그룹 · 밥약 방: 참여자 목록에서 나감 (방이 비면 삭제) — 기존과 동일 */
  if v_kind in ('group', 'meal') then
    if not public.chat_can_access(v_room, v_m) then
      raise exception 'forbidden' using errcode = '0L000';
    end if;
    delete from public.chat_room_members where room_id = p_room_id and member_id = v_m.id;
    get diagnostics v_left = row_count;
    if v_left > 0 and not exists (select 1 from public.chat_room_members where room_id = p_room_id) then
      delete from public.chat_rooms where id = p_room_id;
      return jsonb_build_object('ok', true, 'left', true, 'room_deleted', true, 'hidden', false);
    end if;
    return jsonb_build_object('ok', true, 'left', (v_left > 0), 'room_deleted', false, 'hidden', false);
  end if;

  /* v2.3.13 — 1:1 DM · 조원찾기 · 자유·이벤트 · 익명 쪽지 · 임원진 문의:
     상대 대화 기록은 보존하고 내 채팅함에서만 숨김 (새 메시지·다시 열기 시 자동 복귀) */
  if v_kind in ('dm', 'post', 'event_board', 'anon') then
    if v_room.member_a_id is distinct from v_m.id and v_room.member_b_id is distinct from v_m.id then
      raise exception 'forbidden' using errcode = '0L000';
    end if;
  elsif v_kind = 'exec_inquiry' then
    if v_room.member_a_id is distinct from v_m.id then
      raise exception 'forbidden' using errcode = '0L000';
    end if;
  else
    raise exception 'cannot_leave_room';
  end if;

  insert into public.chat_room_hides(room_id, member_id, hidden_at)
  values (p_room_id, v_m.id, now())
  on conflict (room_id, member_id) do update set hidden_at = now();

  return jsonb_build_object('ok', true, 'left', true, 'room_deleted', false, 'hidden', true);
end;
$$;

-- E-2. list_my_chat_rooms — 숨긴 방 제외 (숨긴 뒤 새 메시지가 없을 때만)
create or replace function public.list_my_chat_rooms(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);
  select coalesce(jsonb_agg(x.obj order by x.pin_rank asc, x.last_message_at desc), '[]'::jsonb) into v_out
    from (
      select
        case when r.kind = 'house' then
          case r.house when 'ALPHA' then 1 when 'DELTA' then 2 when 'SIGMA' then 3 else 9 end
        when r.kind = 'meal' then 4
        else 10 end as pin_rank,
        r.last_message_at,
        public.chat_room_json(r, v_m, false) as obj
        from public.chat_rooms r
       where (
              (r.kind in ('post', 'event_board', 'dm', 'exec_inquiry', 'anon')
                and (r.member_a_id = v_m.id or r.member_b_id = v_m.id))
           or (r.kind = 'house' and public.chat_can_access(r, v_m))
           or (r.kind = 'group'
               and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
           or (r.kind = 'meal' and r.expires_at > now()
               and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
             )
         and not exists (
           select 1 from public.chat_room_hides h
            where h.room_id = r.id
              and h.member_id = v_m.id
              and h.hidden_at >= coalesce((select max(m2.created_at) from public.chat_messages m2 where m2.room_id = r.id), 'epoch'::timestamptz)
         )
    ) x;
  return v_out;
end;
$$;

-- E-3. get_unread_chat_count — 숨긴 방(새 메시지 없는) 미읽음 제외
create or replace function public.get_unread_chat_count(p_token text)
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_cnt bigint;
begin
  v_m := public.member_from_token(p_token);
  select coalesce(sum((
      select count(*)
        from public.chat_messages m
        left join public.chat_reads cr
          on cr.room_id = m.room_id and cr.member_id = v_m.id
       where m.room_id = r.id
         and m.sender_id <> v_m.id
         and m.created_at > coalesce(cr.last_read_at, 'epoch'::timestamptz)
    )), 0) into v_cnt
    from public.chat_rooms r
   where (
          r.member_a_id = v_m.id
       or r.member_b_id = v_m.id
       or (r.kind = 'house' and public.chat_can_access(r, v_m))
       or (r.kind = 'group'
           and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
       or (r.kind = 'meal' and r.expires_at > now()
           and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
         )
     and not exists (
       select 1 from public.chat_room_hides h
        where h.room_id = r.id
          and h.member_id = v_m.id
          and h.hidden_at >= coalesce((select max(m2.created_at) from public.chat_messages m2 where m2.room_id = r.id), 'epoch'::timestamptz)
     );
  return least(v_cnt, 2147483647)::integer;
end;
$$;

-- E-4. send_chat_message — 새 메시지가 오면 숨겼던 사람들의 숨김을 해제 (자동 복귀)
create or replace function public.send_chat_message(p_token text, p_room_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_room public.chat_rooms;
  v_body text := btrim(coalesce(p_body, ''));
  v_msg public.chat_messages;
  v_desk boolean := false;
  v_label text;
  v_recipient uuid;
  v_title text;
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if v_room.kind = 'meal' and coalesce(v_room.expires_at, 'epoch'::timestamptz) <= now() then
    raise exception 'meal_room_expired';
  end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;
  if length(v_body) < 1 then raise exception 'empty_message'; end if;
  if length(v_body) > 1000 then raise exception 'message_too_long'; end if;

  v_desk := (v_room.kind = 'exec_inquiry'
    and coalesce(v_m.role, 'member') = 'executive'
    and v_room.member_a_id <> v_m.id
    and coalesce(v_room.member_b_id, '00000000-0000-0000-0000-000000000000'::uuid) <> v_m.id);

  v_label := case
    when v_room.kind = 'anon' then '익명'
    when v_desk then 'HIDRA 임원진'
    else public.chat_member_label(v_m.id)
  end;

  insert into public.chat_messages(room_id, sender_id, sender_is_exec_desk, sender_label, body)
  values (p_room_id, v_m.id, v_desk, v_label, v_body)
  returning * into v_msg;

  update public.chat_rooms
     set last_message_text = left(v_body, 120),
         last_message_at = v_msg.created_at
   where id = p_room_id;

  /* v2.3.13 — 나갔던 방에 새 메시지가 오면 다시 채팅함에 보이도록 숨김 해제 */
  delete from public.chat_room_hides where room_id = p_room_id;

  insert into public.chat_reads(room_id, member_id, last_read_at)
  values (p_room_id, v_m.id, now())
  on conflict (room_id, member_id) do update set last_read_at = now();

  -- 인앱 알림 1건 (DM · 글 연결 1:1 · 익명 쪽지 · 임원진 문의 답장) — HOUSE · 그룹 · 밥약 방은 알림 대신 안 읽음 배지
  v_recipient := null;
  v_title := null;
  if v_room.kind = 'exec_inquiry' then
    if v_desk then v_recipient := v_room.member_a_id; v_title := 'HIDRA 임원진 새 메시지'; end if;
  elsif v_room.kind = 'anon' then
    v_recipient := case when v_room.member_a_id = v_m.id then v_room.member_b_id else v_room.member_a_id end;
    v_title := '새 익명 쪽지';
  elsif v_room.kind in ('dm', 'post', 'event_board') then
    v_recipient := case when v_room.member_a_id = v_m.id then v_room.member_b_id else v_room.member_a_id end;
    v_title := '새 1:1 채팅 메시지';
  end if;

  if v_recipient is not null and v_recipient <> v_m.id then
    insert into public.notifications(recipient_member_id, kind, title, body, is_read)
    values (
      v_recipient,
      'chat',
      v_title,
      left(v_label || ' · ' || v_body, 300),
      false
    );
  end if;

  return jsonb_build_object(
    'id', v_msg.id,
    'room_id', v_msg.room_id,
    'sender_is_exec_desk', v_msg.sender_is_exec_desk,
    'sender_label', case when v_room.kind = 'anon' then '익명' else v_msg.sender_label end,
    'body', v_msg.body,
    'created_at', v_msg.created_at,
    'mine', true
  );
end;
$$;

-- E-5. open_or_create_chat_room — 같은 방을 다시 열면 숨김 해제 (post · event_board · exec_inquiry)
create or replace function public.open_or_create_chat_room(
  p_token text,
  p_kind text,
  p_ref_id text default null,
  p_peer_member_id uuid default null,
  p_ref_title text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_peer public.members;
  v_room public.chat_rooms;
  v_kind text := btrim(coalesce(p_kind, ''));
  v_ref text := nullif(btrim(coalesce(p_ref_id, '')), '');
  v_title text := left(btrim(coalesce(p_ref_title, '')), 120);
  v_ref_uuid uuid;
  v_owner uuid;
  v_post_title text;
begin
  v_m := public.member_from_token(p_token);
  if v_kind not in ('post', 'event_board', 'exec_inquiry') then
    raise exception 'invalid_kind';
  end if;

  if v_kind = 'exec_inquiry' then
    select * into v_room
      from public.chat_rooms
     where kind = 'exec_inquiry' and member_a_id = v_m.id
     order by last_message_at desc
     limit 1;
    if found then
      if v_title <> '' and v_title <> v_room.ref_title then
        update public.chat_rooms set ref_title = v_title where id = v_room.id returning * into v_room;
      end if;
    else
      insert into public.chat_rooms(kind, ref_id, ref_title, member_a_id, member_b_id)
      values ('exec_inquiry', v_ref, coalesce(nullif(v_title, ''), 'HIDRA 임원진 문의'), v_m.id, null)
      returning * into v_room;
    end if;
  else
    if p_peer_member_id is null then raise exception 'peer_required'; end if;
    if p_peer_member_id = v_m.id then raise exception 'cannot_chat_self'; end if;
    select * into v_peer from public.members where id = p_peer_member_id;
    if not found then raise exception 'peer_not_found'; end if;
    if v_ref is null then raise exception 'ref_required'; end if;
    begin
      v_ref_uuid := v_ref::uuid;
    exception when others then
      raise exception 'invalid_ref';
    end;

    if v_kind = 'post' then
      select p.title into v_post_title from public.posts p where p.id = v_ref_uuid;
      if not found then raise exception 'not_found'; end if;
      select o.owner_member_id into v_owner from public.post_owners o where o.post_id = v_ref_uuid;
      if v_owner is null then raise exception 'no_author'; end if;
      if v_owner <> p_peer_member_id then raise exception 'forbidden' using errcode = '42501'; end if;
    else
      select p.title, p.author_member_id into v_post_title, v_owner
        from public.event_board_posts p where p.id = v_ref_uuid;
      if not found then raise exception 'not_found'; end if;
      if v_owner is null then raise exception 'no_author'; end if;
      if v_owner <> p_peer_member_id then raise exception 'forbidden' using errcode = '42501'; end if;
    end if;
    if v_title = '' then v_title := left(coalesce(v_post_title, ''), 120); end if;

    select * into v_room
      from public.chat_rooms
     where kind = v_kind
       and ref_id = v_ref
       and ((member_a_id = v_m.id and member_b_id = p_peer_member_id)
         or (member_a_id = p_peer_member_id and member_b_id = v_m.id))
     order by last_message_at desc
     limit 1;
    if not found then
      insert into public.chat_rooms(kind, ref_id, ref_title, member_a_id, member_b_id)
      values (v_kind, v_ref, v_title, v_m.id, p_peer_member_id)
      returning * into v_room;
    end if;
  end if;

  /* v2.3.13 — 숨겼던 방을 다시 열면 숨김 해제 */
  delete from public.chat_room_hides where room_id = v_room.id and member_id = v_m.id;

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- E-6. open_or_create_dm — 숨겼던 1:1 DM 을 다시 열면 숨김 해제
create or replace function public.open_or_create_dm(p_token text, p_target_member_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_t public.members;
  v_room public.chat_rooms;
begin
  v_m := public.member_from_token(p_token);
  if p_target_member_id is null then raise exception 'peer_required'; end if;
  if p_target_member_id = v_m.id then raise exception 'cannot_chat_self'; end if;
  select * into v_t from public.members where id = p_target_member_id;
  if not found then raise exception 'peer_not_found'; end if;

  select * into v_room
    from public.chat_rooms
   where kind = 'dm'
     and ((member_a_id = v_m.id and member_b_id = p_target_member_id)
       or (member_a_id = p_target_member_id and member_b_id = v_m.id))
   order by last_message_at desc
   limit 1;
  if not found then
    insert into public.chat_rooms(kind, ref_title, title, member_a_id, member_b_id, created_by)
    values ('dm', '', '', v_m.id, p_target_member_id, v_m.id)
    returning * into v_room;
  end if;

  /* v2.3.13 — 숨겼던 1:1 DM 을 다시 열면 숨김 해제 */
  delete from public.chat_room_hides where room_id = v_room.id and member_id = v_m.id;

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- E-7. open_anon_note_room — 숨겼던 익명 쪽지방을 다시 열면 숨김 해제
create or replace function public.open_anon_note_room(p_token text, p_post_id uuid, p_comment_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_post public.anon_posts;
  v_owner uuid;
  v_room public.chat_rooms;
begin
  v_m := public.member_from_token(p_token);
  if p_post_id is null then raise exception 'not_found'; end if;
  select * into v_post from public.anon_posts where id = p_post_id;
  if not found then raise exception 'not_found'; end if;
  if p_comment_id is not null then
    if not exists (select 1 from public.anon_comments c where c.id = p_comment_id and c.post_id = p_post_id) then
      raise exception 'not_found';
    end if;
  end if;

  select k.member_id into v_owner
    from public.anon_note_keys k
   where k.post_id = p_post_id
     and ((p_comment_id is null and k.comment_id is null) or (k.comment_id = p_comment_id))
   limit 1;
  if v_owner is null then raise exception 'note_unavailable'; end if;
  if v_owner = v_m.id then raise exception 'self_note'; end if;

  select * into v_room
    from public.chat_rooms r
   where r.kind = 'anon'
     and r.anon_post_id = p_post_id
     and ((p_comment_id is null and r.anon_comment_id is null) or (r.anon_comment_id = p_comment_id))
     and r.member_a_id = v_owner
     and r.member_b_id = v_m.id
   limit 1;

  if not found then
    begin
      insert into public.chat_rooms(kind, ref_id, ref_title, member_a_id, member_b_id, created_by, title,
                                    anon_post_id, anon_comment_id, last_message_text, last_message_at)
      values ('anon', p_post_id::text, left(v_post.title, 120), v_owner, v_m.id, v_m.id, '익명 쪽지',
              p_post_id, p_comment_id, '', now())
      returning * into v_room;
    exception when unique_violation then
      select * into v_room
        from public.chat_rooms r
       where r.kind = 'anon'
         and r.anon_post_id = p_post_id
         and ((p_comment_id is null and r.anon_comment_id is null) or (r.anon_comment_id = p_comment_id))
         and r.member_b_id = v_m.id
       limit 1;
    end;
  end if;

  /* v2.3.13 — 숨겼던 익명 쪽지방을 다시 열면 숨김 해제 */
  delete from public.chat_room_hides where room_id = v_room.id and member_id = v_m.id;

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

grant execute on function public.leave_chat_room(text, uuid) to anon, authenticated;
grant execute on function public.list_my_chat_rooms(text) to anon, authenticated;
grant execute on function public.get_unread_chat_count(text) to anon, authenticated;
grant execute on function public.send_chat_message(text, uuid, text) to anon, authenticated;
grant execute on function public.open_or_create_chat_room(text, text, text, uuid, text) to anon, authenticated;
grant execute on function public.open_or_create_dm(text, uuid) to anon, authenticated;
grant execute on function public.open_anon_note_room(text, uuid, uuid) to anon, authenticated;

commit;
