-- ============================================================
-- HIDRA Hub v1.7.0 · 임원진 전용 콘솔(#admin) 마이그레이션
-- ============================================================
-- 대상: 이미 운영 중인 Supabase DB (v1.6.5 스키마 + 기존 데이터 보존)
-- 성격: 멱등(idempotent) — 여러 번 실행해도 안전합니다.
--   · 기존 행(row)을 삭제하거나 덮어쓰지 않습니다.
--   · 새 컬럼은 `add column if not exists` 로만 추가합니다.
--   · 함수는 `create or replace` 로 갱신합니다.
--   · 실행 전/후 상관없이 공개 읽기 테이블 7종의 SELECT 권한과
--     365일 슬라이딩 세션(new_session / get_session_member)은 그대로 유지됩니다.
--
-- 실행 방법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체 붙여넣기 → Run
--
-- 추가되는 컬럼
--   · inquiries     : reply text, replied_at timestamptz, replied_by text
--                     status check 에 'open' / 'done' 허용 추가(기존 한글 상태도 유지)
--   · stamp_requests: event_label text, reviewed_at timestamptz, reviewed_by text
--
-- 추가되는 내부 함수(비공개)
--   · require_executive(p_token text) returns public.members
--
-- 추가되는 RPC (anon, authenticated 실행 허용 · 내부에서 임원진 세션 검증)
--   · admin_overview / admin_purge_samples
--   · admin_list_members / admin_set_member_role / admin_set_member_code / admin_set_exec_code
--   · promote_with_exec_code
--   · admin_list_inquiries / admin_reply_inquiry
--   · admin_create_notice / admin_set_notice_pinned / admin_delete_notice
--   · admin_update_event / admin_create_event_task / admin_set_event_task_done / admin_delete_event_task
--   · admin_list_stamp_codes / admin_create_stamp_code / admin_set_stamp_code_active / admin_delete_stamp_code
--   · admin_list_stamp_requests / admin_review_stamp_request
--   · admin_list_anon_comments / admin_delete_post / admin_delete_anon_post /
--     admin_delete_anon_comment / admin_delete_sport_meetup
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. 스키마 보강 (기존 데이터 보존 · 멱등)
-- ------------------------------------------------------------

-- 1-1) 문의함: 임원진 답변 컬럼
alter table public.inquiries add column if not exists reply text;
alter table public.inquiries add column if not exists replied_at timestamptz;
alter table public.inquiries add column if not exists replied_by text;

-- 1-2) 문의 상태 check: 기존 한글 상태('접수됨'/'확인중'/'답변완료') + 'open'/'done' 모두 허용
do $$
declare
  v_con record;
begin
  for v_con in
    select con.conname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace nsp on nsp.oid = rel.relnamespace
     where nsp.nspname = 'public'
       and rel.relname = 'inquiries'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%status%'
  loop
    execute format('alter table public.inquiries drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.inquiries drop constraint if exists inquiries_status_check;
alter table public.inquiries
  add constraint inquiries_status_check
  check (status in ('접수됨', '확인중', '답변완료', 'open', 'done'));

-- 1-3) 스탬프 사진 인증 요청: 확정 시 연결할 행사 라벨 · 검토 기록
alter table public.stamp_requests add column if not exists event_label text;
alter table public.stamp_requests add column if not exists reviewed_at timestamptz;
alter table public.stamp_requests add column if not exists reviewed_by text;

-- 1-4) 공개 읽기 7종 SELECT 권한 재확인 (변경 없음 · 안전장치)
grant usage on schema public to anon, authenticated;
grant select on table
  public.posts,
  public.notices,
  public.events,
  public.event_tasks,
  public.studies,
  public.sport_meetups,
  public.sport_notes
  to anon, authenticated;

-- ------------------------------------------------------------
-- 2. 임원진 인증 헬퍼 (내부 전용 · 외부 실행 권한 없음)
-- ------------------------------------------------------------

-- 2-1) 세션 토큰 → 임원진 회원. 비임원이면 'forbidden' 예외.
create or replace function public.require_executive(p_token text)
returns public.members
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  if coalesce(v_m.role, 'member') <> 'executive' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return v_m;
end;
$$;
revoke all on function public.require_executive(text) from public, anon, authenticated;

-- ------------------------------------------------------------
-- 3. 요약 · 예시 정리
-- ------------------------------------------------------------

-- 3-1) 콘솔 상단 KPI + [예시] 개수 + 코드 설정 여부
create or replace function public.admin_overview(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_json jsonb;
begin
  v_exec := public.require_executive(p_token);
  select jsonb_build_object(
    'total_members', (select count(*) from public.members),
    'executive_count', (select count(*) from public.members where role = 'executive'),
    'open_posts', (select count(*) from public.posts where status = 'recruiting'),
    'pending_inquiries', (select count(*) from public.inquiries
                           where replied_at is null
                             and coalesce(status, '') not in ('답변완료', 'done')),
    'pending_stamp_requests', (select count(*) from public.stamp_requests where status = '확인 대기'),
    'anon_post_count', (select count(*) from public.anon_posts),
    'sample_posts', (select count(*) from public.posts where is_sample = true),
    'sample_notices', (select count(*) from public.notices where is_sample = true),
    'sample_anon_posts', (select count(*) from public.anon_posts where is_sample = true),
    'sample_anon_comments', (select count(*) from public.anon_comments where is_sample = true),
    'sample_sport_meetups', (select count(*) from public.sport_meetups where is_sample = true),
    'sample_sport_notes', (select count(*) from public.sport_notes where is_sample = true),
    'has_member_code', exists(select 1 from public.app_settings
                               where key = 'member_code_hash' and coalesce(value, '') <> ''),
    'has_exec_code', exists(select 1 from public.app_settings
                             where key = 'exec_code_hash' and coalesce(value, '') <> '')
  ) into v_json;
  return v_json;
end;
$$;

-- 3-2) [예시] 데이터 일괄 정리 — is_sample = true 행만 삭제.
--   ⚠️ 실제 27-1 행사(events) · 준비 체크리스트(event_tasks) · 스터디(studies)는 건드리지 않습니다.
create or replace function public.admin_purge_samples(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  n_posts integer := 0;
  n_notices integer := 0;
  n_anon_posts integer := 0;
  n_anon_comments integer := 0;
  n_sport_meetups integer := 0;
  n_sport_notes integer := 0;
begin
  v_exec := public.require_executive(p_token);

  delete from public.anon_comments where is_sample = true;
  get diagnostics n_anon_comments = row_count;

  delete from public.anon_posts where is_sample = true;
  get diagnostics n_anon_posts = row_count;

  delete from public.posts where is_sample = true;
  get diagnostics n_posts = row_count;

  delete from public.notices where is_sample = true;
  get diagnostics n_notices = row_count;

  delete from public.sport_meetups where is_sample = true;
  get diagnostics n_sport_meetups = row_count;

  delete from public.sport_notes where is_sample = true;
  get diagnostics n_sport_notes = row_count;

  return jsonb_build_object(
    'posts', n_posts,
    'notices', n_notices,
    'anon_posts', n_anon_posts,
    'anon_comments', n_anon_comments,
    'sport_meetups', n_sport_meetups,
    'sport_notes', n_sport_notes,
    'total', n_posts + n_notices + n_anon_posts + n_anon_comments + n_sport_meetups + n_sport_notes
  );
end;
$$;

-- ------------------------------------------------------------
-- 4. 회원 · 가입코드 관리
-- ------------------------------------------------------------

-- 4-1) 회원 목록 (전화번호는 마스킹해서만 반환 · 전체 번호 절대 반환 금지)
create or replace function public.admin_list_members(p_token text)
returns table (
  id uuid,
  name text,
  student_id text,
  dept text,
  phone_masked text,
  role text,
  show_phone boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.require_executive(p_token);
  return query
    select m.id,
           m.name,
           coalesce(m.student_id, '') as student_id,
           coalesce(m.dept, '') as dept,
           case
             when length(m.phone) >= 10
               then left(m.phone, 3) || '-****-' || right(m.phone, 4)
             else '****'
           end as phone_masked,
           m.role,
           m.show_phone,
           m.created_at
      from public.members m
     order by case when m.role = 'executive' then 0 else 1 end, m.created_at desc;
end;
$$;

-- 4-2) 회원 역할 변경 (member ↔ executive). 마지막 남은 임원진은 강등 불가.
create or replace function public.admin_set_member_role(
  p_token text, p_member_id uuid, p_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_m public.members;
  v_exec_count integer := 0;
begin
  v_exec := public.require_executive(p_token);
  if p_role is null or p_role not in ('member', 'executive') then
    raise exception 'invalid_role';
  end if;
  select * into v_m from public.members where id = p_member_id for update;
  if not found then raise exception 'not_found'; end if;

  if v_m.role = 'executive' and p_role = 'member' then
    select count(*) into v_exec_count from public.members where role = 'executive';
    if v_exec_count <= 1 then
      raise exception 'last_executive';
    end if;
  end if;

  update public.members
     set role = p_role,
         updated_at = now()
   where id = p_member_id
   returning * into v_m;

  return public.member_public_json(v_m, false);
end;
$$;

-- 4-3) 학회원 가입 코드 변경 (bcrypt 해시만 저장)
create or replace function public.admin_set_member_code(p_token text, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_code text := btrim(coalesce(p_code, ''));
begin
  v_exec := public.require_executive(p_token);
  if length(v_code) < 4 then
    raise exception 'weak_code';
  end if;
  if length(v_code) > 64 then
    raise exception 'code_too_long';
  end if;
  insert into public.app_settings(key, value, updated_at)
  values ('member_code_hash', crypt(v_code, gen_salt('bf', 10)), now())
  on conflict (key) do update
    set value = excluded.value, updated_at = now();
  return true;
end;
$$;

-- 4-4) 임원진 승격 코드 변경 (bcrypt 해시만 저장 · 최소 6자)
create or replace function public.admin_set_exec_code(p_token text, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_code text := btrim(coalesce(p_code, ''));
begin
  v_exec := public.require_executive(p_token);
  if length(v_code) < 6 then
    raise exception 'weak_code';
  end if;
  if length(v_code) > 64 then
    raise exception 'code_too_long';
  end if;
  insert into public.app_settings(key, value, updated_at)
  values ('exec_code_hash', crypt(v_code, gen_salt('bf', 10)), now())
  on conflict (key) do update
    set value = excluded.value, updated_at = now();
  return true;
end;
$$;

-- 4-5) 임원진 코드로 내 계정을 임원진으로 승격 (로그인 본인 계정만 · 코드 일치 시)
create or replace function public.promote_with_exec_code(p_token text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_hash text;
  v_code text := btrim(coalesce(p_code, ''));
begin
  v_m := public.member_from_token(p_token);
  if length(v_code) = 0 then
    raise exception 'invalid_exec_code' using errcode = '28000';
  end if;
  select value into v_hash from public.app_settings where key = 'exec_code_hash';
  if v_hash is null or v_hash = '' or v_hash <> crypt(v_code, v_hash) then
    raise exception 'invalid_exec_code' using errcode = '28000';
  end if;
  if v_m.role <> 'executive' then
    update public.members
       set role = 'executive', updated_at = now()
     where id = v_m.id
     returning * into v_m;
  end if;
  return public.member_public_json(v_m, true);
end;
$$;

-- ------------------------------------------------------------
-- 5. 문의함 (임원진 연락)
-- ------------------------------------------------------------

-- 5-1) 전체 문의 목록 (최신순 · 답변 컬럼 포함)
create or replace function public.admin_list_inquiries(p_token text)
returns setof public.inquiries
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.require_executive(p_token);
  return query
    select i.* from public.inquiries i order by i.created_at desc;
end;
$$;

-- 5-2) 문의 답변 작성 → status '답변완료' 처리
create or replace function public.admin_reply_inquiry(
  p_token text, p_inquiry_id uuid, p_reply text
)
returns public.inquiries
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_i public.inquiries;
  v_reply text := btrim(coalesce(p_reply, ''));
begin
  v_exec := public.require_executive(p_token);
  if length(v_reply) < 1 then
    raise exception 'invalid_reply';
  end if;
  update public.inquiries
     set reply = left(v_reply, 2000),
         replied_at = now(),
         replied_by = coalesce(nullif(btrim(v_exec.name), ''), '운영진'),
         status = '답변완료'
   where id = p_inquiry_id
   returning * into v_i;
  if not found then raise exception 'not_found'; end if;
  return v_i;
end;
$$;

-- ------------------------------------------------------------
-- 6. 공지 · 행사 관리 (임원진 전용 RPC)
-- ------------------------------------------------------------

-- 6-1) 공지 작성
create or replace function public.admin_create_notice(
  p_token text, p_category text, p_title text, p_body text,
  p_pinned boolean, p_author text, p_event_id uuid
)
returns public.notices
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_n public.notices;
begin
  v_exec := public.require_executive(p_token);
  if p_category is null or p_category not in ('행사', '학술', '모집') then
    raise exception 'invalid_category';
  end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;
  insert into public.notices(category, title, body, pinned, author, is_sample, event_id)
  values (p_category, left(btrim(p_title), 100), btrim(p_body), coalesce(p_pinned, false),
          coalesce(nullif(btrim(coalesce(p_author, '')), ''), nullif(btrim(v_exec.name), ''), '운영진'),
          false, p_event_id)
  returning * into v_n;
  return v_n;
end;
$$;

-- 6-2) 공지 상단 고정/해제
create or replace function public.admin_set_notice_pinned(
  p_token text, p_notice_id uuid, p_pinned boolean
)
returns public.notices
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_n public.notices;
begin
  v_exec := public.require_executive(p_token);
  update public.notices
     set pinned = coalesce(p_pinned, false)
   where id = p_notice_id
   returning * into v_n;
  if not found then raise exception 'not_found'; end if;
  return v_n;
end;
$$;

-- 6-3) 공지 삭제
create or replace function public.admin_delete_notice(p_token text, p_notice_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.notices where id = p_notice_id;
  return found;
end;
$$;

-- 6-4) 행사 정보 수정 (상태 · 상태 메모 · 날짜 · 날짜 라벨 · 설명)
create or replace function public.admin_update_event(
  p_token text, p_event_id uuid, p_status text, p_status_note text,
  p_starts_on date, p_date_label text, p_description text
)
returns public.events
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_e public.events;
  v_status text := nullif(btrim(coalesce(p_status, '')), '');
begin
  v_exec := public.require_executive(p_token);
  if v_status is not null and v_status not in ('예정', '준비중', '진행중', '조정중', '완료') then
    raise exception 'invalid_status';
  end if;
  update public.events
     set status = coalesce(v_status, status),
         status_note = nullif(btrim(coalesce(p_status_note, '')), ''),
         starts_on = coalesce(p_starts_on, starts_on),
         date_label = nullif(btrim(coalesce(p_date_label, '')), ''),
         description = nullif(btrim(coalesce(p_description, '')), '')
   where id = p_event_id
   returning * into v_e;
  if not found then raise exception 'not_found'; end if;
  return v_e;
end;
$$;

-- 6-5) 행사 준비 체크리스트 추가 (임원진 전용)
create or replace function public.admin_create_event_task(
  p_token text, p_event_id uuid, p_title text
)
returns public.event_tasks
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_t public.event_tasks;
  v_sort integer := 1;
begin
  v_exec := public.require_executive(p_token);
  if p_title is null or length(btrim(p_title)) < 1 then raise exception 'invalid_title'; end if;
  if not exists (select 1 from public.events where id = p_event_id) then
    raise exception 'not_found';
  end if;
  select coalesce(max(sort_order), 0) + 1 into v_sort
    from public.event_tasks where event_id = p_event_id;
  insert into public.event_tasks(event_id, title, done, sort_order)
  values (p_event_id, left(btrim(p_title), 80), false, v_sort)
  returning * into v_t;
  return v_t;
end;
$$;

-- 6-6) 행사 준비 체크리스트 완료 토글 (임원진 전용)
create or replace function public.admin_set_event_task_done(
  p_token text, p_task_id uuid, p_done boolean
)
returns public.event_tasks
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_t public.event_tasks;
begin
  v_exec := public.require_executive(p_token);
  update public.event_tasks
     set done = coalesce(p_done, false)
   where id = p_task_id
   returning * into v_t;
  if not found then raise exception 'not_found'; end if;
  return v_t;
end;
$$;

-- 6-7) 행사 준비 체크리스트 삭제 (임원진 전용)
create or replace function public.admin_delete_event_task(p_token text, p_task_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.event_tasks where id = p_task_id;
  return found;
end;
$$;

-- ------------------------------------------------------------
-- 7. 스탬프 관리
-- ------------------------------------------------------------

-- 7-1) 스탬프 코드 전체 목록 (활성 · 만료 · 비활성 모두)
create or replace function public.admin_list_stamp_codes(p_token text)
returns setof public.stamp_codes
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.require_executive(p_token);
  return query
    select c.* from public.stamp_codes c order by c.created_at desc;
end;
$$;

-- 7-2) 새 4자리 스탬프 코드 발급 (이미 있으면 갱신 + 활성)
create or replace function public.admin_create_stamp_code(
  p_token text, p_code text, p_event_label text, p_expires_at timestamptz
)
returns public.stamp_codes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_c public.stamp_codes;
  v_code text := btrim(coalesce(p_code, ''));
begin
  v_exec := public.require_executive(p_token);
  if v_code !~ '^[0-9]{4}$' then
    raise exception 'invalid_code';
  end if;
  insert into public.stamp_codes(code, event_label, expires_at, is_active)
  values (v_code, nullif(btrim(coalesce(p_event_label, '')), ''), p_expires_at, true)
  on conflict (code) do update
    set event_label = excluded.event_label,
        expires_at = excluded.expires_at,
        is_active = true
  returning * into v_c;
  return v_c;
end;
$$;

-- 7-3) 스탬프 코드 만료/재활성 (is_active 토글)
create or replace function public.admin_set_stamp_code_active(
  p_token text, p_code text, p_active boolean
)
returns public.stamp_codes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_c public.stamp_codes;
begin
  v_exec := public.require_executive(p_token);
  update public.stamp_codes
     set is_active = coalesce(p_active, false)
   where code = upper(btrim(coalesce(p_code, '')))
   returning * into v_c;
  if not found then raise exception 'not_found'; end if;
  return v_c;
end;
$$;

-- 7-4) 스탬프 코드 삭제 (해당 코드 적립 기록도 cascade 삭제)
create or replace function public.admin_delete_stamp_code(p_token text, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.stamp_codes where code = upper(btrim(coalesce(p_code, '')));
  return found;
end;
$$;

-- 7-5) 스탬프 사진 인증 요청 전체 목록 (회원 이름 · 학번 포함)
create or replace function public.admin_list_stamp_requests(p_token text)
returns table (
  id uuid,
  member_id uuid,
  member_name text,
  student_id text,
  note text,
  status text,
  event_label text,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.require_executive(p_token);
  return query
    select r.id,
           r.member_id,
           coalesce(m.name, '') as member_name,
           coalesce(m.student_id, '') as student_id,
           coalesce(r.note, '') as note,
           r.status,
           r.event_label,
           r.reviewed_at,
           r.reviewed_by,
           r.created_at
      from public.stamp_requests r
      left join public.members m on m.id = r.member_id
     order by r.created_at desc;
end;
$$;

-- 7-6) 스탬프 사진 인증 승인/반려
--   · 승인: 요청의 행사 라벨(없으면 메모)에 해당하는 stamp_claims 를
--     해당 회원에게 아직 없을 때만 1건 적립 생성합니다.
--   · 반려: status '반려' + 검토 기록만 남깁니다.
create or replace function public.admin_review_stamp_request(
  p_token text, p_request_id uuid, p_decision text, p_event_label text default null
)
returns public.stamp_requests
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_r public.stamp_requests;
  v_decision text := lower(btrim(coalesce(p_decision, '')));
  v_label text;
  v_code text;
begin
  v_exec := public.require_executive(p_token);
  select * into v_r from public.stamp_requests where id = p_request_id for update;
  if not found then raise exception 'not_found'; end if;

  if v_decision in ('확정', 'approve', 'approved') then
    v_label := nullif(btrim(coalesce(p_event_label, '')), '');
    if v_label is null then v_label := nullif(btrim(coalesce(v_r.note, '')), ''); end if;
    if v_label is null then v_label := '스티커 인증'; end if;
    v_label := left(v_label, 80);

    select c.code into v_code
      from public.stamp_codes c
     where c.event_label = v_label
     order by c.created_at desc
     limit 1;

    if v_code is null then
      v_code := 'S' || upper(substr(md5(v_r.id::text), 1, 7));
      insert into public.stamp_codes(code, event_label, expires_at, is_active)
      values (v_code, v_label, null, true)
      on conflict (code) do update set event_label = excluded.event_label;
    end if;

    if not exists (
      select 1
        from public.stamp_claims cl
        join public.stamp_codes sc on sc.code = cl.code
       where cl.member_id = v_r.member_id
         and coalesce(sc.event_label, '') = v_label
    ) then
      insert into public.stamp_claims(member_id, code)
      values (v_r.member_id, v_code)
      on conflict (member_id, code) do nothing;
    end if;

    update public.stamp_requests
       set status = '확정',
           event_label = v_label,
           reviewed_at = now(),
           reviewed_by = coalesce(nullif(btrim(v_exec.name), ''), '운영진')
     where id = p_request_id
     returning * into v_r;

  elsif v_decision in ('반려', 'reject', 'rejected') then
    update public.stamp_requests
       set status = '반려',
           reviewed_at = now(),
           reviewed_by = coalesce(nullif(btrim(v_exec.name), ''), '운영진')
     where id = p_request_id
     returning * into v_r;

  else
    raise exception 'invalid_decision';
  end if;

  return v_r;
end;
$$;

-- ------------------------------------------------------------
-- 8. 글 관리 (익명 유지 — 익명 글·댓글은 작성자 정보를 조회·반환하지 않음)
-- ------------------------------------------------------------

-- 8-1) 익명 댓글 목록 (익명 게시판 댓글은 작성자 컬럼 자체가 없습니다)
create or replace function public.admin_list_anon_comments(p_token text, p_post_id uuid)
returns setof public.anon_comments
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.require_executive(p_token);
  return query
    select c.* from public.anon_comments c
     where c.post_id = p_post_id
     order by c.created_at asc;
end;
$$;

-- 8-2) 조원 찾기 모집글 삭제 (지원서·연락처·작성자 매핑은 cascade)
create or replace function public.admin_delete_post(p_token text, p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.posts where id = p_post_id;
  return found;
end;
$$;

-- 8-3) 익명 글 삭제 (작성자 조회 없음 · 댓글은 cascade)
create or replace function public.admin_delete_anon_post(p_token text, p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.anon_posts where id = p_post_id;
  return found;
end;
$$;

-- 8-4) 익명 댓글 삭제 (작성자 조회 없음 · 댓글 수 감소)
create or replace function public.admin_delete_anon_comment(p_token text, p_comment_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_post_id uuid;
begin
  v_exec := public.require_executive(p_token);
  select c.post_id into v_post_id from public.anon_comments c where c.id = p_comment_id;
  if not found then return false; end if;
  delete from public.anon_comments where id = p_comment_id;
  update public.anon_posts
     set comment_count = greatest(0, coalesce(comment_count, 0) - 1)
   where id = v_post_id;
  return true;
end;
$$;

-- 8-5) 모임 · 번개 삭제 (참가 신청은 cascade)
create or replace function public.admin_delete_sport_meetup(p_token text, p_meetup_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.sport_meetups where id = p_meetup_id;
  return found;
end;
$$;

-- ------------------------------------------------------------
-- 9. RPC 실행 권한
--   · 모든 admin_* / promote_with_exec_code 는 내부에서 세션 토큰과
--     role = 'executive' 를 검증하므로 anon, authenticated 에 실행 권한만 부여합니다.
--   · require_executive 는 외부에서 직접 호출할 수 없습니다(위에서 revoke 완료).
-- ------------------------------------------------------------

revoke all on function public.admin_overview(text) from public;
revoke all on function public.admin_purge_samples(text) from public;
revoke all on function public.admin_list_members(text) from public;
revoke all on function public.admin_set_member_role(text, uuid, text) from public;
revoke all on function public.admin_set_member_code(text, text) from public;
revoke all on function public.admin_set_exec_code(text, text) from public;
revoke all on function public.promote_with_exec_code(text, text) from public;
revoke all on function public.admin_list_inquiries(text) from public;
revoke all on function public.admin_reply_inquiry(text, uuid, text) from public;
revoke all on function public.admin_create_notice(text, text, text, text, boolean, text, uuid) from public;
revoke all on function public.admin_set_notice_pinned(text, uuid, boolean) from public;
revoke all on function public.admin_delete_notice(text, uuid) from public;
revoke all on function public.admin_update_event(text, uuid, text, text, date, text, text) from public;
revoke all on function public.admin_create_event_task(text, uuid, text) from public;
revoke all on function public.admin_set_event_task_done(text, uuid, boolean) from public;
revoke all on function public.admin_delete_event_task(text, uuid) from public;
revoke all on function public.admin_list_stamp_codes(text) from public;
revoke all on function public.admin_create_stamp_code(text, text, text, timestamptz) from public;
revoke all on function public.admin_set_stamp_code_active(text, text, boolean) from public;
revoke all on function public.admin_delete_stamp_code(text, text) from public;
revoke all on function public.admin_list_stamp_requests(text) from public;
revoke all on function public.admin_review_stamp_request(text, uuid, text, text) from public;
revoke all on function public.admin_list_anon_comments(text, uuid) from public;
revoke all on function public.admin_delete_post(text, uuid) from public;
revoke all on function public.admin_delete_anon_post(text, uuid) from public;
revoke all on function public.admin_delete_anon_comment(text, uuid) from public;
revoke all on function public.admin_delete_sport_meetup(text, uuid) from public;

grant execute on function public.admin_overview(text) to anon, authenticated;
grant execute on function public.admin_purge_samples(text) to anon, authenticated;
grant execute on function public.admin_list_members(text) to anon, authenticated;
grant execute on function public.admin_set_member_role(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_set_member_code(text, text) to anon, authenticated;
grant execute on function public.admin_set_exec_code(text, text) to anon, authenticated;
grant execute on function public.promote_with_exec_code(text, text) to anon, authenticated;
grant execute on function public.admin_list_inquiries(text) to anon, authenticated;
grant execute on function public.admin_reply_inquiry(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_create_notice(text, text, text, text, boolean, text, uuid) to anon, authenticated;
grant execute on function public.admin_set_notice_pinned(text, uuid, boolean) to anon, authenticated;
grant execute on function public.admin_delete_notice(text, uuid) to anon, authenticated;
grant execute on function public.admin_update_event(text, uuid, text, text, date, text, text) to anon, authenticated;
grant execute on function public.admin_create_event_task(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_set_event_task_done(text, uuid, boolean) to anon, authenticated;
grant execute on function public.admin_delete_event_task(text, uuid) to anon, authenticated;
grant execute on function public.admin_list_stamp_codes(text) to anon, authenticated;
grant execute on function public.admin_create_stamp_code(text, text, text, timestamptz) to anon, authenticated;
grant execute on function public.admin_set_stamp_code_active(text, text, boolean) to anon, authenticated;
grant execute on function public.admin_delete_stamp_code(text, text) to anon, authenticated;
grant execute on function public.admin_list_stamp_requests(text) to anon, authenticated;
grant execute on function public.admin_review_stamp_request(text, uuid, text, text) to anon, authenticated;
grant execute on function public.admin_list_anon_comments(text, uuid) to anon, authenticated;
grant execute on function public.admin_delete_post(text, uuid) to anon, authenticated;
grant execute on function public.admin_delete_anon_post(text, uuid) to anon, authenticated;
grant execute on function public.admin_delete_anon_comment(text, uuid) to anon, authenticated;
grant execute on function public.admin_delete_sport_meetup(text, uuid) to anon, authenticated;

commit;

-- ============================================================
-- (선택) 실행 후 확인용 — 임원진 계정을 SQL 로 바로 지정하고 싶을 때
--   앱의 프로필 → 임원진 인증에서 코드로 승격하거나, 아래를 실행하세요.
--   ※ 전화번호는 본인 계정의 numbers-only 값으로 바꿔서 실행하세요.
-- ============================================================
-- update public.members set role = 'executive', updated_at = now()
-- where phone = '01000000000';
--
-- 임원진 승격 코드 설정 예시 (앱의 임원진 콘솔 → 회원·코드 에서도 바꿀 수 있어요):
-- insert into public.app_settings(key, value, updated_at)
-- values ('exec_code_hash', crypt('여기에-임원진-코드', gen_salt('bf', 10)), now())
-- on conflict (key) do update set value = excluded.value, updated_at = now();
