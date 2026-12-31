-- ============================================================
-- HIDRA Hub v2.3.11 · 과목·교수님별 시험·과제 알림판 마이그레이션
-- (멱등 · idempotent — 여러 번 실행해도 안전 · 기존 데이터 보존)
-- ============================================================
-- 추가되는 것
--   1) public.course_deadlines — 과목·교수님별 시험·과제·퀴즈·프로젝트 마감 일정 (집단지성 공유판)
--        · course_name · professor · kind('midterm'|'final'|'hw'|'quiz'|'project'|'other') · title · due_at 필수
--        · course_code · section · semester(기본 '2026-겨울') · location · note(240자) 선택
--        · created_by(members.id ON DELETE SET NULL) · author_label(공개 표시용 · PII 0건) · is_exec_verified
--        · RLS ON · 정책 0 · anon/authenticated 테이블 권한 0 (세션 검증 RPC 로만 접근)
--   2) public.course_deadline_votes — 맞아요 👍('confirm') / 날짜 다름 ⚠️('dispute') 투표
--        · PK (deadline_id, member_id) · deadline/member FK ON DELETE CASCADE
--        · RLS ON · 정책 0 · anon/authenticated 테이블 권한 0
--   3) list_course_deadlines(p_token, p_semester, p_search) — 공개 읽기 (SECURITY DEFINER)
--        · 비로그인 외부인도 호출 가능 (200) · PII 0건 (전화번호·실명·전체 학번·이메일·created_by UUID 미노출)
--        · confirm_count · dispute_count · verified(임원진 작성 또는 confirm_count >= 2 && confirm_count > dispute_count)
--        · my_vote · is_mine · is_exec_verified · author_label (예: '25학번' · 'HIDRA 임원진')
--   4) create_course_deadline(p_token, p_course_name, p_professor, p_kind, p_title, p_due_at,
--                             p_course_code, p_section, p_semester, p_location, p_note)
--        · member_from_token 필수 (비로그인/가짜 토큰 → 403 invalid_session)
--        · 길이 검증 (과목 60 · 교수 40 · 제목 80 · 메모 240 · 장소 80 · 분반 30 · 학수번호 20 · 학기 20)
--        · author_label = 임원진이면 'HIDRA 임원진' · 일반이면 '{YY}학번' (실명·전번·전체 학번 저장 안 함)
--        · 원문 텍스트 그대로 저장 + 앱에서 esc() 이스케이프 렌더링 (XSS 안전)
--   5) vote_course_deadline(p_token, p_deadline_id, p_vote) — 'confirm' | 'dispute' | null(취소)
--        · upsert/delete · 반환: confirm_count · dispute_count · my_vote · verified · is_exec_verified
--   6) delete_course_deadline(p_token, p_deadline_id) — 본인 작성분 또는 임원진(is_exec)만 (그 외 403 forbidden)
--
-- 보안 원칙
--   · 세션 토큰(member_from_token) 검증 · 응답 JSON 에 phone · student_id(전체 학번) · password_hash · created_by UUID 0건
--   · 기존 보호 대상(admin_delete_roster · member_public_json · 익명 쪽지 · post_confirmed_members) 불변
--   · 웹 푸시 · 디스코드 초대 링크 · 워크플로 없음
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. course_deadlines — 과목·교수님별 시험·과제 마감 일정
-- ------------------------------------------------------------
create table if not exists public.course_deadlines (
  id uuid primary key default gen_random_uuid(),
  course_name text not null,
  course_code text,
  professor text not null,
  section text,
  semester text not null default '2026-겨울',
  kind text not null check (kind in ('midterm', 'final', 'hw', 'quiz', 'project', 'other')),
  title text not null,
  due_at timestamptz not null,
  location text,
  note text,
  created_by uuid references public.members(id) on delete set null,
  author_label text,
  is_exec_verified boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.course_deadlines add column if not exists is_exec_verified boolean not null default false;

create index if not exists course_deadlines_due_idx on public.course_deadlines(due_at);
create index if not exists course_deadlines_semester_idx on public.course_deadlines(semester);
create index if not exists course_deadlines_created_by_idx on public.course_deadlines(created_by);

alter table public.course_deadlines enable row level security;
revoke all on table public.course_deadlines from public, anon, authenticated;
-- 정책은 만들지 않는다 (0개) — SECURITY DEFINER RPC 로만 접근

-- ------------------------------------------------------------
-- 2. course_deadline_votes — 맞아요 👍 / 날짜 다름 ⚠️ 투표
-- ------------------------------------------------------------
create table if not exists public.course_deadline_votes (
  deadline_id uuid not null references public.course_deadlines(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  vote text not null check (vote in ('confirm', 'dispute')),
  created_at timestamptz not null default now(),
  primary key (deadline_id, member_id)
);

create index if not exists course_deadline_votes_member_idx on public.course_deadline_votes(member_id);

alter table public.course_deadline_votes enable row level security;
revoke all on table public.course_deadline_votes from public, anon, authenticated;
-- 정책 0개 — SECURITY DEFINER RPC 로만 접근

-- ------------------------------------------------------------
-- 3. list_course_deadlines — 공개 읽기 (비로그인 외부인 허용 · PII 0건)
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
  /* 로그인 토큰이 유효하면 my_vote · is_mine 을 채우고, 없거나 잘못돼도 외부인처럼 읽기만 가능 */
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

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', d.id,
      'course_name', d.course_name,
      'course_code', coalesce(d.course_code, ''),
      'professor', d.professor,
      'section', coalesce(d.section, ''),
      'semester', d.semester,
      'kind', d.kind,
      'title', d.title,
      'due_at', d.due_at,
      'location', coalesce(d.location, ''),
      'note', coalesce(d.note, ''),
      'author_label', coalesce(nullif(d.author_label, ''), '익명 학우'),
      'is_sample', d.is_sample,
      'confirm_count', c.confirm_count,
      'dispute_count', c.dispute_count,
      'is_exec_verified', d.is_exec_verified,
      'verified', (d.is_exec_verified or (c.confirm_count >= 2 and c.confirm_count > c.dispute_count)),
      'my_vote', c.my_vote,
      'is_mine', (v_uid is not null and d.created_by = v_uid),
      'created_at', d.created_at
    ) order by (d.due_at >= now()) desc,
               case when d.due_at >= now() then d.due_at end asc,
               d.due_at desc,
               d.created_at desc), '[]'::jsonb)
  into v_out
  from public.course_deadlines d
  cross join lateral (
    select
      (select count(*)::int from public.course_deadline_votes v where v.deadline_id = d.id and v.vote = 'confirm') as confirm_count,
      (select count(*)::int from public.course_deadline_votes v where v.deadline_id = d.id and v.vote = 'dispute') as dispute_count,
      (select v.vote from public.course_deadline_votes v where v.deadline_id = d.id and v.member_id = v_uid limit 1) as my_vote
  ) c
  where (v_sem is null or d.semester = v_sem)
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
-- 4. create_course_deadline — 일정 제보 (로그인 필수)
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
  v_title text;
  v_code text;
  v_sec text;
  v_sem text;
  v_loc text;
  v_note text;
  v_label text;
  v_exec boolean;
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
  elsif v_m.student_id ~ '^[0-9]{4}' then
    v_label := substr(v_m.student_id, 3, 2) || '학번';
  else
    v_label := '익명 학우';
  end if;

  insert into public.course_deadlines (
    course_name, course_code, professor, section, semester, kind, title, due_at,
    location, note, created_by, author_label, is_exec_verified
  ) values (
    v_course, v_code, v_prof, v_sec, v_sem, v_kind, v_title, p_due_at,
    v_loc, v_note, v_m.id, v_label, v_exec
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'course_name', v_row.course_name,
    'course_code', coalesce(v_row.course_code, ''),
    'professor', v_row.professor,
    'section', coalesce(v_row.section, ''),
    'semester', v_row.semester,
    'kind', v_row.kind,
    'title', v_row.title,
    'due_at', v_row.due_at,
    'location', coalesce(v_row.location, ''),
    'note', coalesce(v_row.note, ''),
    'author_label', v_row.author_label,
    'is_sample', v_row.is_sample,
    'confirm_count', 0,
    'dispute_count', 0,
    'is_exec_verified', v_row.is_exec_verified,
    'verified', v_row.is_exec_verified,
    'my_vote', null,
    'is_mine', true,
    'created_at', v_row.created_at
  );
end;
$$;

-- ------------------------------------------------------------
-- 5. vote_course_deadline — 맞아요 👍 / 날짜 다름 ⚠️ / null(취소)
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
-- 6. delete_course_deadline — 본인 작성분 또는 임원진만
-- ------------------------------------------------------------
create or replace function public.delete_course_deadline(
  p_token text,
  p_deadline_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_d public.course_deadlines;
begin
  v_m := public.member_from_token(p_token);

  select * into v_d from public.course_deadlines where id = p_deadline_id;
  if not found then raise exception 'not_found'; end if;

  if coalesce(v_m.role, 'member') <> 'executive'
     and (v_d.created_by is null or v_d.created_by <> v_m.id) then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;

  delete from public.course_deadlines where id = p_deadline_id;
  return true;
end;
$$;

-- ------------------------------------------------------------
-- 7. 권한 — anon(비로그인 외부인) · authenticated 실행 허용 (내부 검증은 함수가 수행)
-- ------------------------------------------------------------
grant execute on function public.list_course_deadlines(text, text, text) to anon, authenticated;
grant execute on function public.create_course_deadline(text, text, text, text, text, timestamptz, text, text, text, text, text) to anon, authenticated;
grant execute on function public.vote_course_deadline(text, uuid, text) to anon, authenticated;
grant execute on function public.delete_course_deadline(text, uuid) to anon, authenticated;

commit;
