-- ============================================================
-- HIDRA Hub v2.0.0 · 듀얼 앱(일반/임원진) + 학번 명부 · 임원진 초대 코드 · 공식 콘텐츠 잠금 마이그레이션
-- ============================================================
-- 대상: 이미 운영 중인 Supabase DB (v1.7.1 스키마 + 기존 데이터 보존)
-- 성격: 멱등(idempotent) — 여러 번 실행해도 안전합니다.
--   · 기존 행(row)을 삭제하거나 덮어쓰지 않습니다.
--   · 새 컬럼은 `add column if not exists`, 새 테이블은 `create table if not exists` 로만 추가합니다.
--   · 함수는 `create or replace` 로 갱신합니다.
--
-- 실행 방법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체 붙여넣기 → Run
--
-- 추가되는 컬럼
--   · members.password_reset_required boolean not null default false
--   · members.is_owner                boolean not null default false
--   · members(student_id) 부분 unique 인덱스 (members_student_id_uidx)
--
-- 추가되는 테이블 (RLS ON · anon/authenticated 직접 접근 전면 차단)
--   · member_roster         : 학회원 명부 (학번·이름·전화번호·상태·비밀번호 분실 요청)
--   · exec_invite_codes     : 1회용 임원진 초대 코드 (SHA-256 해시 + 코드 힌트만 저장)
--   · event_board_posts     : 이벤트 게시판 글 (로그인한 학회원 누구나 작성 · 공개 읽기)
--   · event_board_contacts  : 이벤트 게시판 연락처 (비공개 · 로그인 세션 + RPC 로만 조회)
--
-- v2.0 추가 변경
--   · 스꺼러 종목 개편: 러닝 · 헬스 · 스포츠 · 기타 (기존 배드민턴/풋살/농구 → 스포츠)
--   · 이벤트 게시판 RPC: list_event_board_posts / create_event_board_post /
--     get_event_board_contact / update_event_board_post_status / delete_event_board_post /
--     admin_delete_event_board_post
--
-- 새/변경 RPC (anon, authenticated 실행 허용 · 내부에서 세션/권한 검증)
--   · claim_roster_member / login_member_by_student_id / request_password_reset / register_exec_with_code
--   · admin_list_roster / admin_upsert_roster / admin_bulk_upsert_roster / admin_delete_roster
--   · admin_reset_member_password / admin_list_exec_codes / admin_create_exec_code / admin_revoke_exec_code
--   · admin_overview / admin_list_members / admin_set_member_role (v2.0 갱신)
--   · admin_create_sport_note / admin_update_sport_note / admin_delete_sport_note
--   · admin_create_sport_meetup / admin_update_sport_meetup
--
-- [v2.0 보안 잠금] 공식 콘텐츠 변경 RPC 는 require_executive 로 임원진만 통과
--   · create_notice / delete_notice / create_event_task / set_event_task_done /
--     delete_event_task / set_event_status / create_sport_note
--   · create_sport_meetup → club = '독서클럽' 인 경우에만 require_executive
--
-- 제거되는 구(舊) 가입 RPC (v1.7 이하 전화번호+가입코드 방식)
--   · register_member / check_member_code / admin_set_member_code /
--     admin_set_exec_code / promote_with_exec_code
--   · login_member(p_phone, p_password) 는 호환용으로 그대로 유지합니다.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. members 안전 컬럼 + student_id 정규화 + unique 인덱스
-- ------------------------------------------------------------
alter table public.members add column if not exists password_reset_required boolean not null default false;
alter table public.members add column if not exists is_owner boolean not null default false;
alter table public.members add column if not exists house text;

update public.members
   set student_id = nullif(regexp_replace(student_id, '[^0-9]', '', 'g'), '')
 where student_id is not null and student_id ~ '[^0-9]';

create unique index if not exists members_student_id_uidx
  on public.members(student_id)
  where student_id is not null and student_id <> '';

-- ------------------------------------------------------------
-- 1-b. 스꺼러 종목 개편 (러닝 · 헬스 · 스포츠 · 기타)
--   기존 CHECK 제약을 먼저 내린 뒤 기존 값을 새 목록으로 정리하고
--   sport_meetups 의 sport CHECK 제약을 다시 추가합니다.
--   (독서클럽 · 줌공 · 번개 의 기존 종목 값은 그대로 유지)
-- ------------------------------------------------------------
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
       and rel.relname = 'sport_meetups'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%sport%'
  loop
    execute format('alter table public.sport_meetups drop constraint %I', v_con.conname);
  end loop;
end $$;
update public.sport_meetups set sport = '스포츠' where club = '스꺼러' and sport in ('배드민턴', '풋살', '농구');
update public.sport_meetups set sport = '기타' where club = '스꺼러' and sport not in ('러닝', '헬스', '스포츠', '기타');
-- 번개 종목 개편: 영화 → 노래방
update public.sport_meetups set sport = '노래방' where club = '번개' and sport = '영화';
update public.sport_meetups set sport = '기타' where club = '번개' and sport not in ('밥약', '카공', '노래방', '산책', '기타');
-- 참고: '줌공' 은 표시 라벨만 '디스코드 공부방' 으로 바뀌고 DB 값(club = '줌공', sport = '줌스터디')은 그대로 유지합니다.
alter table public.sport_meetups
  add constraint sport_meetups_sport_check check (
    (club = '스꺼러' and sport in ('러닝', '헬스', '스포츠', '기타'))
    or (club = '독서클럽' and sport in ('소설', '에세이', '전공·기술서', '인문·교양'))
    or (club = '줌공' and sport = '줌스터디')
    or (club = '번개' and sport in ('밥약', '카공', '노래방', '산책', '기타'))
    or (club not in ('스꺼러', '독서클럽', '줌공', '번개'))
  );

-- ------------------------------------------------------------
-- 1-b2. 조원 찾기 카테고리 개편 (대회 · 학회 · CPU(캠특) · 교내 · 교외 · 기타)
--   기존 CHECK 제약을 먼저 내린 뒤 값을 변환하고 다시 추가합니다.
--   기존 IC·반도체 / FPGA·MCU / AI·SW → 대회, 창업·아이디어 → 교외, 학술제·교내 → 교내
-- ------------------------------------------------------------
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
       and rel.relname = 'posts'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%category%'
  loop
    execute format('alter table public.posts drop constraint %I', v_con.conname);
  end loop;
end $$;
update public.posts
   set category = case category
                    when 'IC·반도체' then '대회'
                    when 'FPGA·MCU' then '대회'
                    when 'AI·SW' then '대회'
                    when '창업·아이디어' then '교외'
                    when '학술제·교내' then '교내'
                    else category
                  end
 where category in ('IC·반도체', 'FPGA·MCU', 'AI·SW', '창업·아이디어', '학술제·교내');
update public.posts set category = '기타' where category not in ('대회', '학회', 'CPU(캠특)', '교내', '교외', '기타');
alter table public.posts
  add constraint posts_category_check check (category in ('대회', '학회', 'CPU(캠특)', '교내', '교외', '기타'));

-- ------------------------------------------------------------
-- 2. 새 테이블 (멱등) + RLS + 직접 접근 차단
-- ------------------------------------------------------------
create table if not exists public.member_roster (
  id uuid primary key default gen_random_uuid(),
  student_id text not null unique check (student_id ~ '^[0-9]{6,12}$'),
  name text not null,
  phone text not null check (phone ~ '^01[016789][0-9]{7,8}$'),
  house text,
  memo text,
  status text not null default 'unregistered' check (status in ('unregistered', 'registered', 'reset_pending')),
  member_id uuid references public.members(id) on delete set null,
  registered_at timestamptz,
  reset_requested boolean not null default false,
  reset_requested_at timestamptz,
  reset_note text,
  reset_approved_at timestamptz,
  reset_approved_by text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.member_roster add column if not exists house text;

-- ------------------------------------------------------------
-- 1-c. HOUSE (ALPHA · DELTA · SIGMA) CHECK 제약 (멱등)
-- ------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'members_house_check') then
    alter table public.members add constraint members_house_check
      check (house is null or house in ('ALPHA', 'DELTA', 'SIGMA'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'member_roster_house_check') then
    alter table public.member_roster add constraint member_roster_house_check
      check (house is null or house in ('ALPHA', 'DELTA', 'SIGMA'));
  end if;
end $$;
create index if not exists member_roster_status_idx on public.member_roster(status);
create index if not exists member_roster_reset_idx on public.member_roster(reset_requested);

create table if not exists public.exec_invite_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  code_hint text not null,
  label text,
  expires_at timestamptz,
  used_by_member_id uuid references public.members(id) on delete set null,
  used_by_name text,
  used_at timestamptz,
  revoked boolean not null default false,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists exec_invite_codes_created_idx on public.exec_invite_codes(created_at desc);

-- 2-2c) 이벤트 게시판 (v2.0) — 로그인한 학회원 누구나 글 작성 (족보·자료 / 밥약 / 자유·나눔)
--   · event_board_posts    : 공개 읽기 (연락처 컬럼 없음!)
--   · event_board_contacts : 비공개 — 로그인 세션(member_from_token)이 있어야 get_event_board_contact RPC 로만 조회
--                            (신입생 전화번호·카톡 ID 무단 수집 방지)
create table if not exists public.event_board_posts (
  id uuid primary key default gen_random_uuid(),
  tag text not null default '밥약' check (tag in ('족보·자료', '밥약', '자유·나눔', '기타')),
  title text not null,
  body text not null default '',
  author_name text not null,
  author_year text,
  author_member_id uuid references public.members(id) on delete set null,
  status text not null default 'open' check (status in ('open', 'closed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists event_board_posts_created_idx on public.event_board_posts(created_at desc);

-- 2-2d) 인앱 알림 (v2.0) — 지원서가 들어오면 모집글 작성자에게 알림 (본인 계정만 조회)
--   · RLS ON + anon/authenticated/public 직접 접근 전면 차단 (RPC 로만 · member_from_token)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_member_id uuid not null references public.members(id) on delete cascade,
  kind text not null default 'application' check (kind in ('application', 'reset', 'system')),
  title text not null,
  body text not null,
  related_post_id uuid references public.posts(id) on delete cascade,
  related_app_id uuid references public.applications(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_idx on public.notifications(recipient_member_id, created_at desc);

create table if not exists public.event_board_contacts (
  post_id uuid primary key references public.event_board_posts(id) on delete cascade,
  contact_type text not null default '카톡 ID' check (contact_type in ('오픈카톡', '카톡 ID', '전화번호', '인스타', '기타')),
  contact_value text not null
);

alter table public.member_roster add column if not exists house text;
alter table public.sport_meetups add column if not exists creator_year text;
alter table public.member_roster     enable row level security;
alter table public.exec_invite_codes enable row level security;
alter table public.event_board_posts    enable row level security;
alter table public.event_board_contacts enable row level security;
alter table public.notifications enable row level security;

revoke all on public.member_roster, public.exec_invite_codes from public, anon, authenticated;
-- v2.0 이벤트 게시판: 글(event_board_posts)은 공개 읽기 전용, 연락처(event_board_contacts)는 공개 접근 전면 차단
revoke insert, update, delete on public.event_board_posts from anon, authenticated;
revoke all on public.event_board_contacts from public, anon, authenticated;
-- v2.0 인앱 알림: 본인 계정만 RPC 로 조회 (직접 접근 전면 차단)
revoke all on public.notifications from public, anon, authenticated;

drop policy if exists "event_board_posts_public_read" on public.event_board_posts;
create policy "event_board_posts_public_read" on public.event_board_posts for select using (true);

-- 공개 읽기 테이블의 SELECT 권한은 그대로 유지 (v2.0: 쓰기는 RPC 로만, 공식 콘텐츠는 임원진만)
grant usage on schema public to anon, authenticated;
grant select on table
  public.posts, public.notices, public.events, public.event_tasks, public.studies,
  public.sport_meetups, public.sport_notes, public.event_board_posts
  to anon, authenticated;
revoke insert, update, delete on public.posts, public.notices, public.events,
  public.event_tasks, public.studies, public.sport_meetups, public.sport_notes
  from anon, authenticated;

-- ------------------------------------------------------------
-- 3. v2.0 회원 RPC (명부 확인 가입 · 학번 로그인 · 비밀번호 분실 요청 · 임원진 초대 코드 가입)
-- ------------------------------------------------------------
create or replace function public.claim_roster_member(
  p_student_id text, p_name text, p_phone text, p_password text, p_dept text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sid text := regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g');
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_r public.member_roster;
  v_m public.members;
  v_token text;
begin
  if v_sid = '' or length(v_sid) > 12 then
    raise exception 'roster_not_found' using errcode = '28000';
  end if;
  if p_password is null or length(p_password) < 6 then
    raise exception 'weak_password';
  end if;

  select * into v_r from public.member_roster where student_id = v_sid for update;
  if not found or v_r.name <> v_name or v_r.phone <> v_phone then
    raise exception 'roster_not_found' using errcode = '28000';
  end if;
  if v_r.status = 'registered' then
    raise exception 'already_registered' using errcode = '28000';
  end if;

  if v_r.member_id is not null then
    select * into v_m from public.members where id = v_r.member_id for update;
  end if;

  if v_m.id is null then
    select * into v_m from public.members where student_id = v_sid for update;
    if not found then
      select * into v_m from public.members where phone = v_phone for update;
      if found then
        if (v_m.student_id is not null and v_m.student_id <> '' and v_m.student_id <> v_sid)
           or (not v_m.password_reset_required and btrim(v_m.name) <> v_name) then
          raise exception 'phone_taken';
        end if;
      end if;
    end if;
  end if;

  if v_m.id is null then
    insert into public.members(phone, password_hash, name, student_id, dept, house, role)
    values (v_phone, crypt(p_password, gen_salt('bf', 10)), left(v_name, 20), v_sid,
            nullif(btrim(coalesce(p_dept, '')), ''), v_r.house, 'member')
    returning * into v_m;
  else
    if exists (select 1 from public.members where student_id = v_sid and id <> v_m.id) then
      raise exception 'student_id_taken';
    end if;
    if exists (select 1 from public.members where phone = v_phone and id <> v_m.id) then
      raise exception 'phone_taken';
    end if;
    update public.members
       set student_id = v_sid,
           name = coalesce(nullif(v_name, ''), name),
           phone = v_phone,
           password_hash = crypt(p_password, gen_salt('bf', 10)),
           password_reset_required = false,
           dept = coalesce(nullif(btrim(coalesce(p_dept, '')), ''), dept),
           house = coalesce(v_r.house, house),
           updated_at = now()
     where id = v_m.id
     returning * into v_m;
  end if;

  update public.member_roster
     set status = 'registered',
         member_id = v_m.id,
         registered_at = coalesce(registered_at, now()),
         reset_requested = false,
         reset_requested_at = null,
         reset_note = null,
         updated_at = now()
   where id = v_r.id;

  v_token := public.new_session(v_m.id);
  return jsonb_build_object('token', v_token, 'member', public.member_public_json(v_m, true));
end;
$$;

create or replace function public.login_member_by_student_id(p_student_id text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sid text := regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g');
  v_r public.member_roster;
  v_m public.members;
  v_token text;
begin
  if v_sid = '' then
    raise exception 'invalid_credentials' using errcode = '28000';
  end if;

  select * into v_r from public.member_roster where student_id = v_sid;
  if found then
    if v_r.status = 'reset_pending' then
      raise exception 'password_reset_required' using errcode = '28000';
    end if;
    if v_r.status = 'unregistered' then
      raise exception 'not_registered' using errcode = '28000';
    end if;
  end if;

  select * into v_m from public.members where student_id = v_sid;
  if not found then
    raise exception 'invalid_credentials' using errcode = '28000';
  end if;
  if v_m.password_reset_required then
    raise exception 'password_reset_required' using errcode = '28000';
  end if;
  if v_m.password_hash <> crypt(coalesce(p_password, ''), v_m.password_hash) then
    raise exception 'invalid_credentials' using errcode = '28000';
  end if;

  v_token := public.new_session(v_m.id);
  return jsonb_build_object('token', v_token, 'member', public.member_public_json(v_m, true));
end;
$$;

create or replace function public.request_password_reset(
  p_student_id text, p_name text, p_phone text, p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sid text := regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g');
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_r public.member_roster;
begin
  select * into v_r from public.member_roster where student_id = v_sid for update;
  if not found or v_r.name <> v_name or v_r.phone <> v_phone then
    raise exception 'roster_mismatch' using errcode = '28000';
  end if;
  if v_r.status = 'unregistered' then
    raise exception 'not_registered' using errcode = '28000';
  end if;
  if v_r.status = 'reset_pending' then
    return jsonb_build_object('ok', true, 'already_reset', true);
  end if;
  update public.member_roster
     set reset_requested = true,
         reset_requested_at = now(),
         reset_note = nullif(left(btrim(coalesce(p_note, '')), 200), ''),
         updated_at = now()
   where id = v_r.id;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.register_exec_with_code(
  p_code text, p_student_id text, p_name text, p_phone text, p_password text, p_dept text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_norm_code text := upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g'));
  v_hash text;
  v_i public.exec_invite_codes;
  v_sid text := regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g');
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_m public.members;
  v_r public.member_roster;
  v_token text;
begin
  if v_norm_code = '' then
    raise exception 'invalid_exec_invite' using errcode = '28000';
  end if;
  v_hash := encode(digest(v_norm_code, 'sha256'), 'hex');
  select * into v_i from public.exec_invite_codes where code_hash = v_hash for update;
  if not found or v_i.revoked or v_i.used_at is not null
     or (v_i.expires_at is not null and v_i.expires_at <= now()) then
    raise exception 'invalid_exec_invite' using errcode = '28000';
  end if;

  if v_sid !~ '^[0-9]{6,12}$' then raise exception 'invalid_student_id'; end if;
  if length(v_name) < 1 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^01[016789][0-9]{7,8}$' then raise exception 'invalid_phone'; end if;
  if p_password is null or length(p_password) < 6 then raise exception 'weak_password'; end if;

  select * into v_m from public.members where student_id = v_sid for update;
  if not found then
    select * into v_m from public.members where phone = v_phone for update;
    if found then
      if (v_m.student_id is not null and v_m.student_id <> '' and v_m.student_id <> v_sid)
         or btrim(v_m.name) <> v_name then
        raise exception 'phone_taken';
      end if;
    end if;
  end if;

  if v_m.id is not null then
    if exists (select 1 from public.members where phone = v_phone and id <> v_m.id) then
      raise exception 'phone_taken';
    end if;
    update public.members
       set student_id = v_sid,
           name = left(v_name, 20),
           phone = v_phone,
           password_hash = crypt(p_password, gen_salt('bf', 10)),
           password_reset_required = false,
           role = 'executive',
           dept = coalesce(nullif(btrim(coalesce(p_dept, '')), ''), dept),
           updated_at = now()
     where id = v_m.id
     returning * into v_m;
  else
    insert into public.members(phone, password_hash, name, student_id, dept, role)
    values (v_phone, crypt(p_password, gen_salt('bf', 10)), left(v_name, 20), v_sid,
            nullif(btrim(coalesce(p_dept, '')), ''), 'executive')
    returning * into v_m;
  end if;

  select * into v_r from public.member_roster where student_id = v_sid for update;
  if found then
    if v_r.member_id is not null and v_r.member_id <> v_m.id and v_r.status <> 'unregistered' then
      raise exception 'student_id_taken';
    end if;
    update public.member_roster
       set name = v_name,
           phone = v_phone,
           status = 'registered',
           member_id = v_m.id,
           registered_at = coalesce(registered_at, now()),
           reset_requested = false,
           reset_requested_at = null,
           reset_note = null,
           updated_at = now()
     where id = v_r.id;
  else
    insert into public.member_roster(student_id, name, phone, status, member_id, registered_at, memo, created_by)
    values (v_sid, v_name, v_phone, 'registered', v_m.id, now(), '임원진', 'exec_invite');
  end if;

  update public.exec_invite_codes
     set used_by_member_id = v_m.id,
         used_by_name = v_m.name,
         used_at = now()
   where id = v_i.id;

  v_token := public.new_session(v_m.id);
  return jsonb_build_object('token', v_token, 'member', public.member_public_json(v_m, true));
end;
$$;

create or replace function public.list_event_board_posts(p_tag text default null)
returns setof public.event_board_posts
language sql
stable
security definer
set search_path = public, extensions
as $$
  select p.* from public.event_board_posts p
   where (p_tag is null or btrim(p_tag) = '' or btrim(p_tag) = '전체' or p.tag = btrim(p_tag))
   order by p.created_at desc;
$$;

create or replace function public.create_event_board_post(
  p_token text, p_tag text, p_title text, p_body text, p_contact_type text, p_contact_value text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_p public.event_board_posts;
  v_type text := coalesce(nullif(btrim(coalesce(p_contact_type, '')), ''), '카톡 ID');
  v_value text := left(btrim(coalesce(p_contact_value, '')), 120);
  v_year text := null;
begin
  v_m := public.member_from_token(p_token);
  v_year := public.member_year_tag(v_m.student_id);
  if p_tag is null or p_tag not in ('족보·자료', '밥약', '자유·나눔', '기타') then raise exception 'invalid_tag'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if length(btrim(coalesce(p_body, ''))) > 1500 then raise exception 'body_too_long'; end if;
  if v_type not in ('오픈카톡', '카톡 ID', '전화번호', '인스타', '기타') then raise exception 'invalid_contact_type'; end if;
  if length(v_value) < 2 then raise exception 'invalid_contact'; end if;
  insert into public.event_board_posts(tag, title, body, author_name, author_year, author_member_id, status, is_sample)
  values (p_tag, left(btrim(p_title), 80), btrim(coalesce(p_body, '')), left(v_m.name, 20), v_year, v_m.id, 'open', false)
  returning * into v_p;
  insert into public.event_board_contacts(post_id, contact_type, contact_value)
  values (v_p.id, v_type, v_value)
  on conflict (post_id) do update set contact_type = excluded.contact_type, contact_value = excluded.contact_value;
  return jsonb_build_object('id', v_p.id, 'tag', v_p.tag, 'title', v_p.title, 'status', v_p.status,
                            'author_name', v_p.author_name, 'author_year', coalesce(v_p.author_year, ''),
                            'created_at', v_p.created_at);
end;
$$;

create or replace function public.get_event_board_contact(p_token text, p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_c public.event_board_contacts;
begin
  v_m := public.member_from_token(p_token);
  select * into v_c from public.event_board_contacts where post_id = p_post_id;
  if not found then
    raise exception 'not_found';
  end if;
  return jsonb_build_object('contact_type', v_c.contact_type, 'contact_value', v_c.contact_value);
end;
$$;

create or replace function public.update_event_board_post_status(p_token text, p_post_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_p public.event_board_posts;
begin
  v_m := public.member_from_token(p_token);
  if p_status is null or p_status not in ('open', 'closed') then raise exception 'invalid_status'; end if;
  select * into v_p from public.event_board_posts where id = p_post_id for update;
  if not found then raise exception 'not_found'; end if;
  if not (v_p.author_member_id = v_m.id or coalesce(v_m.role, 'member') = 'executive') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.event_board_posts set status = p_status, updated_at = now() where id = p_post_id;
  return true;
end;
$$;

create or replace function public.delete_event_board_post(p_token text, p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_p public.event_board_posts;
begin
  v_m := public.member_from_token(p_token);
  select * into v_p from public.event_board_posts where id = p_post_id for update;
  if not found then raise exception 'not_found'; end if;
  if not (v_p.author_member_id = v_m.id or coalesce(v_m.role, 'member') = 'executive') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.event_board_posts where id = p_post_id;
  return true;
end;
$$;

create or replace function public.create_post(
  p_token text, p_title text, p_host text, p_category text, p_deadline date,
  p_team_target integer, p_team_current integer, p_roles text[], p_level text,
  p_leader_name text, p_leader_year text, p_description text, p_contact_info text,
  p_owner_key text, p_show_phone boolean default null
)
returns public.posts
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_post public.posts;
begin
  v_m := public.member_from_token(p_token);
  if p_show_phone is not null then
    update public.members set show_phone = p_show_phone, updated_at = now() where id = v_m.id;
  end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  -- v2.0 카테고리: 대회 · 학회 · CPU(캠특) · 교내 · 교외 · 기타
  if p_category not in ('대회', '학회', 'CPU(캠특)', '교내', '교외', '기타') then raise exception 'invalid_category'; end if;
  if p_level not in ('초보 환영', '전공 기초', '심화') then raise exception 'invalid_level'; end if;
  if p_deadline is null then raise exception 'invalid_deadline'; end if;

  insert into public.posts(
    title, host, category, deadline, team_target, team_current, roles, level,
    leader_name, leader_year, description, status, is_sample
  ) values (
    left(btrim(p_title), 80),
    coalesce(nullif(btrim(p_host), ''), 'HIDRA'),
    p_category, p_deadline,
    greatest(2, least(coalesce(p_team_target, 4), 20)),
    greatest(1, least(coalesce(p_team_current, 1), 20)),
    coalesce(p_roles, '{}'), p_level,
    -- v2.0 — 올린 사람은 계정 이름 · {YY}학번 으로 고정 (다른 이름으로 바꿔 쓰기 불가)
    left(btrim(coalesce(v_m.name, '')), 20),
    public.member_year_tag(v_m.student_id),
    btrim(coalesce(p_description, '')),
    'recruiting', false
  ) returning * into v_post;

  insert into public.post_contacts(post_id, contact_info)
  values (v_post.id, btrim(coalesce(p_contact_info, '')))
  on conflict (post_id) do update set contact_info = excluded.contact_info;

  insert into public.post_owners(post_id, owner_key, owner_member_id)
  values (v_post.id, p_owner_key, v_m.id)
  on conflict (post_id) do update set owner_key = excluded.owner_key, owner_member_id = excluded.owner_member_id;

  return v_post;
end;
$$;

create or replace function public.apply_to_post(
  p_token text, p_post_id uuid, p_role text, p_name text, p_student_id text,
  p_intro text, p_contact text, p_notify boolean, p_applicant_key text,
  p_show_phone boolean default null
)
returns public.applications
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_post public.posts;
  v_app public.applications;
  v_owner uuid;
  v_body text;
begin
  v_m := public.member_from_token(p_token);
  if p_show_phone is not null then
    update public.members set show_phone = p_show_phone, updated_at = now() where id = v_m.id;
  end if;
  select * into v_post from public.posts where id = p_post_id;
  if not found then raise exception 'not_found'; end if;
  if v_post.status <> 'recruiting' then raise exception 'post_closed'; end if;
  if exists (
    select 1 from public.applications
    where post_id = p_post_id and applicant_member_id = v_m.id and status in ('pending', 'accepted')
  ) then
    raise exception 'already_applied';
  end if;

  insert into public.applications(post_id, role, name, student_id, intro, contact_info, notify, applicant_key, applicant_member_id)
  values (p_post_id, nullif(btrim(coalesce(p_role, '')), ''), left(btrim(coalesce(p_name, '')), 20),
          nullif(btrim(coalesce(p_student_id, '')), ''), btrim(coalesce(p_intro, '')),
          btrim(coalesce(p_contact, '')), coalesce(p_notify, true), p_applicant_key, v_m.id)
  returning * into v_app;

  -- v2.0 인앱 알림: 모집글 작성자에게 지원자 이름·분야·학번·연락처를 담아 알림 1건 (본인 지원은 제외)
  select o.owner_member_id into v_owner from public.post_owners o where o.post_id = p_post_id;
  if v_owner is not null and v_owner <> v_m.id then
    v_body := format('%s — %s%s%s · 연락처: %s',
      v_post.title,
      coalesce(nullif(btrim(v_app.name), ''), '지원자'),
      case when coalesce(nullif(btrim(coalesce(v_app.role, '')), ''), '') <> '' then ' (' || btrim(v_app.role) || ')' else '' end,
      case when coalesce(nullif(btrim(coalesce(v_app.student_id, '')), ''), '') <> '' then ' · ' || btrim(v_app.student_id) else '' end,
      coalesce(nullif(btrim(coalesce(v_app.contact_info, '')), ''), '연락처 미기재'));
    insert into public.notifications(recipient_member_id, kind, title, body, related_post_id, related_app_id, is_read)
    values (v_owner, 'application', '새 팀원 지원이 왔어요', left(v_body, 500), p_post_id, v_app.id, false);
  end if;

  return v_app;
end;
$$;

create or replace function public.get_my_notifications(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_items jsonb;
  v_unread bigint;
begin
  v_m := public.member_from_token(p_token);
  select count(*) into v_unread
    from public.notifications n
   where n.recipient_member_id = v_m.id and n.is_read = false;
  select coalesce(jsonb_agg(x.obj order by x.created_at desc), '[]'::jsonb) into v_items
    from (
      select n.created_at,
             jsonb_build_object(
               'id', n.id, 'kind', n.kind, 'title', n.title, 'body', n.body,
               'related_post_id', n.related_post_id, 'related_app_id', n.related_app_id,
               'is_read', n.is_read, 'created_at', n.created_at) as obj
        from public.notifications n
       where n.recipient_member_id = v_m.id
       order by n.created_at desc
       limit 50
    ) x;
  return jsonb_build_object('unread_count', coalesce(v_unread, 0), 'items', v_items);
end;
$$;

create or replace function public.mark_notifications_read(p_token text, p_notification_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_unread bigint;
begin
  v_m := public.member_from_token(p_token);
  if p_notification_id is null then
    update public.notifications set is_read = true
     where recipient_member_id = v_m.id and is_read = false;
  else
    update public.notifications set is_read = true
     where recipient_member_id = v_m.id and id = p_notification_id;
  end if;
  select count(*) into v_unread
    from public.notifications n
   where n.recipient_member_id = v_m.id and n.is_read = false;
  return jsonb_build_object('ok', true, 'unread_count', coalesce(v_unread, 0));
end;
$$;

create or replace function public.member_year_tag(p_student_id text)
returns text
language sql
immutable
as $$
  -- 학번 앞 4자리 중 3~4번째 = 입학년도 두 자리 → '25학번' (예: 2025012345 → 25학번, 202712345 → 27학번)
  select case when coalesce(p_student_id, '') ~ '^[0-9]{4}' then substr(p_student_id, 3, 2) || '학번' else null end;
$$;

-- ------------------------------------------------------------
-- 4. 공식 콘텐츠 잠금 (일반 학회원은 공지·행사·체크리스트·모임 공지·독서클럽 모임을 변경할 수 없음)
-- ------------------------------------------------------------
-- [v2.0 보안 잠금] 공지 작성/삭제는 임원진(role = executive) 전용입니다.
--   일반 학회원이 호출하면 require_executive 가 42501 'forbidden' 을 돌려줍니다.
create or replace function public.create_notice(
  p_token text, p_category text, p_title text, p_body text,
  p_pinned boolean, p_author text, p_event_id uuid default null
)
returns public.notices
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_n public.notices;
begin
  v_m := public.require_executive(p_token);
  if p_category not in ('행사', '학술', '모집') then raise exception 'invalid_category'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;
  insert into public.notices(category, title, body, pinned, author, is_sample, event_id)
  values (p_category, left(btrim(p_title), 100), btrim(p_body), coalesce(p_pinned, false),
          coalesce(nullif(btrim(coalesce(p_author, '')), ''), v_m.name, '운영진'), false, p_event_id)
  returning * into v_n;
  return v_n;
end;
$$;

create or replace function public.delete_notice(p_token text, p_notice_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.require_executive(p_token);
  delete from public.notices where id = p_notice_id;
  return found;
end;
$$;

create or replace function public.create_event_task(p_token text, p_event_id uuid, p_title text)
returns public.event_tasks
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_t public.event_tasks;
  v_sort integer;
begin
  v_m := public.require_executive(p_token);
  if p_title is null or length(btrim(p_title)) < 1 then raise exception 'invalid_title'; end if;
  select coalesce(max(sort_order), 0) + 1 into v_sort from public.event_tasks where event_id = p_event_id;
  insert into public.event_tasks(event_id, title, done, sort_order)
  values (p_event_id, left(btrim(p_title), 80), false, v_sort)
  returning * into v_t;
  return v_t;
end;
$$;

create or replace function public.set_event_task_done(p_token text, p_task_id uuid, p_done boolean)
returns public.event_tasks
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_t public.event_tasks;
begin
  v_m := public.require_executive(p_token);
  update public.event_tasks set done = coalesce(p_done, false) where id = p_task_id returning * into v_t;
  if not found then raise exception 'not_found'; end if;
  return v_t;
end;
$$;

create or replace function public.delete_event_task(p_token text, p_task_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.require_executive(p_token);
  delete from public.event_tasks where id = p_task_id;
  return found;
end;
$$;

create or replace function public.set_event_status(p_token text, p_event_id uuid, p_status text)
returns public.events
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_e public.events;
begin
  v_m := public.require_executive(p_token);
  if p_status not in ('예정', '준비중', '진행중', '조정중', '완료') then raise exception 'invalid_status'; end if;
  update public.events set status = p_status where id = p_event_id returning * into v_e;
  if not found then raise exception 'not_found'; end if;
  return v_e;
end;
$$;

-- [v2.0 보안 잠금] 모임 공지·기록(sport_notes) 작성은 임원진 전용입니다.
--   독서클럽 모임(sport_meetups, club = '독서클럽') 생성도 임원진만 가능합니다.
--   그 외 스꺼러 · 줌공 · 번개 모임/번개는 학회원도 열 수 있습니다.
create or replace function public.create_sport_meetup(
  p_token text, p_club text, p_sport text, p_title text, p_meet_date date, p_meet_time text,
  p_place text, p_capacity integer, p_description text
)
returns public.sport_meetups
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_mt public.sport_meetups;
  v_club text := coalesce(nullif(btrim(coalesce(p_club, '')), ''), '스꺼러');
begin
  if v_club = '독서클럽' then
    v_m := public.require_executive(p_token);
  else
    v_m := public.member_from_token(p_token);
  end if;
  if v_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_sport is null or length(btrim(p_sport)) < 1 then raise exception 'invalid_sport'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_meet_date is null then raise exception 'invalid_date'; end if;
  if p_place is null or length(btrim(p_place)) < 1 then raise exception 'invalid_place'; end if;
  insert into public.sport_meetups(club, sport, title, meet_date, meet_time, place, capacity, joined_base, description, creator_name, creator_year, creator_member_id, is_sample)
  values (v_club, left(btrim(p_sport), 20), left(btrim(p_title), 80), p_meet_date, nullif(btrim(coalesce(p_meet_time, '')), ''),
          left(btrim(p_place), 80), greatest(2, least(coalesce(p_capacity, 6), 30)), 1,
          btrim(coalesce(p_description, '')), v_m.name, public.member_year_tag(v_m.student_id), v_m.id, false)
  returning * into v_mt;
  return v_mt;
end;
$$;

create or replace function public.create_sport_note(p_token text, p_club text, p_kind text, p_title text, p_body text)
returns public.sport_notes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_n public.sport_notes;
  v_club text := coalesce(nullif(btrim(coalesce(p_club, '')), ''), '스꺼러');
begin
  v_m := public.require_executive(p_token);
  if v_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_kind not in ('기록', '공지') then raise exception 'invalid_kind'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;
  insert into public.sport_notes(club, kind, title, body, is_sample)
  values (v_club, p_kind, left(btrim(p_title), 80), btrim(p_body), false)
  returning * into v_n;
  return v_n;
end;
$$;

-- ------------------------------------------------------------
-- 5. 임원진 어플(admin.html) RPC — v2.0
--    · v2.0 에서 반환/인자 모양이 바뀐 함수는 drop 후 재생성합니다.
-- ------------------------------------------------------------
drop function if exists public.update_member_profile(text, text, text, text, boolean);
drop function if exists public.admin_list_roster(text, text, text);
drop function if exists public.admin_upsert_roster(text, text, text, text, text, uuid);
create or replace function public.member_public_json(m public.members, include_phone boolean)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', m.id,
    'name', m.name,
    'student_id', coalesce(m.student_id, ''),
    'dept', coalesce(m.dept, ''),
    'house', coalesce(m.house, ''),
    'role', m.role,
    'show_phone', m.show_phone,
    'created_at', m.created_at
  ) || case when include_phone then jsonb_build_object('phone', m.phone) else '{}'::jsonb end;
$$;

create or replace function public.update_member_profile(
  p_token text, p_dept text, p_house text, p_show_phone boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_house text := nullif(upper(btrim(coalesce(p_house, ''))), '');
begin
  v_m := public.member_from_token(p_token);
  -- v2.0 보안 잠금: 회원은 이름 · 학번 · 전화번호를 바꿀 수 없습니다 (임원진 명부에서만 변경).
  --   회원이 바꿀 수 있는 것은 dept · house · show_phone 뿐입니다.
  if v_house is not null and v_house not in ('ALPHA', 'DELTA', 'SIGMA') then
    raise exception 'invalid_house';
  end if;
  update public.members
    set dept = coalesce(nullif(btrim(coalesce(p_dept, '')), ''), dept),
        house = v_house,
        show_phone = coalesce(p_show_phone, show_phone),
        updated_at = now()
    where id = v_m.id
    returning * into v_m;
  update public.member_roster
     set house = v_m.house, updated_at = now()
   where member_id = v_m.id and house is distinct from v_m.house;
  return public.member_public_json(v_m, true);
end;
$$;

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
    'event_board_count', (select count(*) from public.event_board_posts),
    'roster_total', (select count(*) from public.member_roster),
    'roster_registered', (select count(*) from public.member_roster where status = 'registered'),
    'roster_unregistered', (select count(*) from public.member_roster where status = 'unregistered'),
    'roster_reset_pending', (select count(*) from public.member_roster where status = 'reset_pending'),
    'reset_requested_count', (select count(*) from public.member_roster
                               where reset_requested = true and status = 'registered'),
    'exec_codes_unused', (select count(*) from public.exec_invite_codes
                           where used_at is null and revoked = false
                             and (expires_at is null or expires_at > now())),
    'sample_posts', (select count(*) from public.posts where is_sample = true),
    'sample_notices', (select count(*) from public.notices where is_sample = true),
    'sample_anon_posts', (select count(*) from public.anon_posts where is_sample = true),
    'sample_anon_comments', (select count(*) from public.anon_comments where is_sample = true),
    'sample_sport_meetups', (select count(*) from public.sport_meetups where is_sample = true),
    'sample_sport_notes', (select count(*) from public.sport_notes where is_sample = true),
    'sample_event_board_posts', (select count(*) from public.event_board_posts where is_sample = true)
  ) into v_json;
  return v_json;
end;
$$;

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
  n_event_board_posts integer := 0;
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

  delete from public.event_board_posts where is_sample = true;
  get diagnostics n_event_board_posts = row_count;

  return jsonb_build_object(
    'posts', n_posts,
    'notices', n_notices,
    'anon_posts', n_anon_posts,
    'anon_comments', n_anon_comments,
    'sport_meetups', n_sport_meetups,
    'sport_notes', n_sport_notes,
    'event_board_posts', n_event_board_posts,
    'total', n_posts + n_notices + n_anon_posts + n_anon_comments + n_sport_meetups + n_sport_notes + n_event_board_posts
  );
end;
$$;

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
    if coalesce(v_m.is_owner, false) then
      raise exception 'cannot_demote_owner';
    end if;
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

create or replace function public.admin_list_roster(
  p_token text, p_filter text default 'all', p_search text default null
)
returns table (
  id uuid,
  student_id text,
  name text,
  phone text,
  house text,
  memo text,
  status text,
  member_id uuid,
  registered_at timestamptz,
  reset_requested boolean,
  reset_requested_at timestamptz,
  reset_note text,
  reset_approved_at timestamptz,
  reset_approved_by text,
  created_at timestamptz,
  updated_at timestamptz,
  member_role text,
  is_owner boolean
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_filter text := coalesce(nullif(btrim(coalesce(p_filter, '')), ''), 'all');
  v_q text := btrim(coalesce(p_search, ''));
  v_q_digits text := regexp_replace(v_q, '[^0-9]', '', 'g');
begin
  perform public.require_executive(p_token);
  return query
    select r.id,
           r.student_id,
           r.name,
           r.phone,
           coalesce(r.house, '') as house,
           coalesce(r.memo, '') as memo,
           r.status,
           r.member_id,
           r.registered_at,
           r.reset_requested,
           r.reset_requested_at,
           r.reset_note,
           r.reset_approved_at,
           r.reset_approved_by,
           r.created_at,
           r.updated_at,
           coalesce(m.role, '') as member_role,
           coalesce(m.is_owner, false) as is_owner
      from public.member_roster r
      left join public.members m on m.id = r.member_id
     where (
             v_filter = 'all'
             or (v_filter = 'reset_requested' and r.reset_requested = true)
             or (v_filter = 'registered' and r.status = 'registered')
             or (v_filter = 'unregistered' and r.status = 'unregistered')
             or (v_filter = 'reset_pending' and r.status = 'reset_pending')
           )
       and (
             v_q = ''
             or r.name ilike '%' || v_q || '%'
             or r.student_id ilike '%' || v_q || '%'
             or (v_q_digits <> '' and r.phone ilike '%' || v_q_digits || '%')
             or coalesce(r.memo, '') ilike '%' || v_q || '%'
           )
     order by case when r.reset_requested then 0 else 1 end,
              case when r.status = 'reset_pending' then 0 else 1 end,
              r.created_at desc;
end;
$$;

create or replace function public.admin_upsert_roster(
  p_token text, p_student_id text, p_name text, p_phone text,
  p_memo text default null, p_roster_id uuid default null, p_house text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_sid text := regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g');
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_memo text := nullif(left(btrim(coalesce(p_memo, '')), 120), '');
  v_house text := nullif(upper(btrim(coalesce(p_house, ''))), '');
  v_r public.member_roster;
begin
  v_exec := public.require_executive(p_token);
  if v_sid !~ '^[0-9]{6,12}$' then raise exception 'invalid_student_id'; end if;
  if length(v_name) < 1 then raise exception 'invalid_name'; end if;
  if v_phone !~ '^01[016789][0-9]{7,8}$' then raise exception 'invalid_phone'; end if;
  if v_house is not null and v_house not in ('ALPHA', 'DELTA', 'SIGMA') then raise exception 'invalid_house'; end if;
  v_name := left(v_name, 30);

  if p_roster_id is not null then
    select * into v_r from public.member_roster where id = p_roster_id for update;
    if not found then raise exception 'not_found'; end if;
    if exists (select 1 from public.member_roster where student_id = v_sid and id <> p_roster_id) then
      raise exception 'student_id_taken';
    end if;
    update public.member_roster
       set student_id = v_sid,
           name = v_name,
           phone = v_phone,
           memo = v_memo,
           house = v_house,
           updated_at = now()
     where id = p_roster_id
     returning * into v_r;
  else
    select * into v_r from public.member_roster where student_id = v_sid for update;
    if found then
      update public.member_roster
         set name = v_name,
             phone = v_phone,
             memo = coalesce(v_memo, memo),
             house = v_house,
             updated_at = now()
       where id = v_r.id
       returning * into v_r;
    else
      insert into public.member_roster(student_id, name, phone, memo, house, status, created_by)
      values (v_sid, v_name, v_phone, v_memo, v_house, 'unregistered', coalesce(nullif(btrim(v_exec.name), ''), '운영진'))
      returning * into v_r;
    end if;
  end if;

  -- v2.0 — 연결된 회원 계정(members)에도 이름 · 학번 · 전화번호 · HOUSE 를 자동 동기화
  if v_r.member_id is not null then
    if exists (select 1 from public.members where student_id = v_sid and id <> v_r.member_id) then
      raise exception 'student_id_taken';
    end if;
    if exists (select 1 from public.members where phone = v_phone and id <> v_r.member_id) then
      raise exception 'phone_taken';
    end if;
    update public.members
       set name = left(v_name, 20),
           student_id = v_sid,
           phone = v_phone,
           house = v_house,
           updated_at = now()
     where id = v_r.member_id;
  end if;

  return jsonb_build_object('ok', true, 'id', v_r.id, 'student_id', v_r.student_id, 'status', v_r.status, 'house', coalesce(v_r.house, ''));
end;
$$;

create or replace function public.admin_bulk_upsert_roster(p_token text, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_item jsonb;
  v_idx integer := 0;
  v_sid text;
  v_name text;
  v_phone text;
  v_memo text;
  v_house text;
  v_r public.member_roster;
  n_added integer := 0;
  n_updated integer := 0;
  n_skipped integer := 0;
  v_errors jsonb := '[]'::jsonb;
begin
  v_exec := public.require_executive(p_token);
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'invalid_items';
  end if;
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_idx := v_idx + 1;
    begin
      v_sid := regexp_replace(coalesce(v_item->>'student_id', ''), '[^0-9]', '', 'g');
      v_name := left(btrim(regexp_replace(coalesce(v_item->>'name', ''), '\s+', ' ', 'g')), 30);
      v_phone := regexp_replace(coalesce(v_item->>'phone', ''), '[^0-9]', '', 'g');
      v_memo := nullif(left(btrim(coalesce(v_item->>'memo', '')), 120), '');
      v_house := nullif(upper(btrim(coalesce(v_item->>'house', ''))), '');
      if v_house is not null and v_house not in ('ALPHA', 'DELTA', 'SIGMA') then v_house := null; end if;

      if v_sid !~ '^[0-9]{6,12}$' or length(v_name) < 1 or v_phone !~ '^01[016789][0-9]{7,8}$' then
        n_skipped := n_skipped + 1;
        v_errors := v_errors || jsonb_build_array(jsonb_build_object(
          'line', v_idx, 'name', v_name, 'student_id', v_sid, 'reason', 'invalid_fields'));
        continue;
      end if;

      select * into v_r from public.member_roster where student_id = v_sid for update;
      if found then
        if v_r.status = 'unregistered' then
          update public.member_roster
             set name = v_name,
                 phone = v_phone,
                 memo = coalesce(v_memo, memo),
                 house = coalesce(v_house, house),
                 updated_at = now()
           where id = v_r.id;
          n_updated := n_updated + 1;
        else
          n_skipped := n_skipped + 1;
          v_errors := v_errors || jsonb_build_array(jsonb_build_object(
            'line', v_idx, 'name', v_name, 'student_id', v_sid, 'reason', 'already_active'));
        end if;
      else
        insert into public.member_roster(student_id, name, phone, memo, house, status, created_by)
        values (v_sid, v_name, v_phone, v_memo, v_house, 'unregistered', coalesce(nullif(btrim(v_exec.name), ''), '운영진'));
        n_added := n_added + 1;
      end if;
    exception when others then
      n_skipped := n_skipped + 1;
      v_errors := v_errors || jsonb_build_array(jsonb_build_object(
        'line', v_idx, 'student_id', coalesce(v_item->>'student_id', ''), 'reason', sqlerrm));
    end;
  end loop;

  return jsonb_build_object('added', n_added, 'updated', n_updated, 'skipped', n_skipped, 'errors', v_errors);
end;
$$;

create or replace function public.admin_delete_roster(p_token text, p_roster_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_r public.member_roster;
  v_m public.members;
  v_exec_count integer := 0;
  v_deleted_member boolean := false;
begin
  v_exec := public.require_executive(p_token);
  select * into v_r from public.member_roster where id = p_roster_id for update;
  if not found then raise exception 'not_found'; end if;
  if v_r.member_id is not null then
    select * into v_m from public.members where id = v_r.member_id;
    if found then
      if coalesce(v_m.is_owner, false) then
        raise exception 'cannot_delete_owner';
      end if;
      if v_m.role = 'executive' then
        select count(*) into v_exec_count from public.members where role = 'executive';
        if v_exec_count <= 1 then
          raise exception 'last_executive';
        end if;
      end if;
    end if;
  end if;
  delete from public.member_roster where id = p_roster_id;
  if v_r.member_id is not null and v_m.id is not null then
    delete from public.members where id = v_r.member_id;
    v_deleted_member := true;
  end if;
  return jsonb_build_object('ok', true, 'deleted_member', v_deleted_member);
end;
$$;

create or replace function public.admin_reset_member_password(p_token text, p_roster_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_r public.member_roster;
  v_by text;
begin
  v_exec := public.require_executive(p_token);
  select * into v_r from public.member_roster where id = p_roster_id for update;
  if not found then raise exception 'not_found'; end if;
  if v_r.status = 'unregistered' then
    raise exception 'not_registered';
  end if;
  v_by := coalesce(nullif(btrim(v_exec.name), ''), '운영진');

  if v_r.member_id is not null then
    delete from public.sessions where member_id = v_r.member_id;
    update public.members
       set password_hash = crypt(gen_random_uuid()::text, gen_salt('bf', 10)),
           password_reset_required = true,
           updated_at = now()
     where id = v_r.member_id;
  end if;

  update public.member_roster
     set status = 'reset_pending',
         reset_requested = false,
         reset_requested_at = null,
         reset_note = null,
         reset_approved_at = now(),
         reset_approved_by = v_by,
         updated_at = now()
   where id = p_roster_id;

  return jsonb_build_object('ok', true, 'student_id', v_r.student_id, 'reset_approved_by', v_by);
end;
$$;

create or replace function public.admin_list_exec_codes(p_token text)
returns table (
  id uuid,
  code_hint text,
  label text,
  expires_at timestamptz,
  used_by_name text,
  used_at timestamptz,
  revoked boolean,
  created_by text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.require_executive(p_token);
  return query
    select c.id,
           c.code_hint,
           coalesce(c.label, '') as label,
           c.expires_at,
           coalesce(c.used_by_name, '') as used_by_name,
           c.used_at,
           c.revoked,
           coalesce(c.created_by, '') as created_by,
           c.created_at
      from public.exec_invite_codes c
     order by c.created_at desc;
end;
$$;

create or replace function public.admin_create_exec_code(
  p_token text, p_label text default null, p_valid_days integer default 7
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_raw text := '';
  v_code text;
  v_hint text;
  v_hash text;
  v_id uuid;
  v_label text := nullif(left(btrim(coalesce(p_label, '')), 60), '');
  v_days integer := coalesce(p_valid_days, 7);
  v_expires timestamptz := null;
begin
  v_exec := public.require_executive(p_token);
  if v_days < 0 then v_days := 7; end if;
  if v_days > 365 then v_days := 365; end if;
  v_bytes := gen_random_bytes(8);
  for i in 0..7 loop
    v_raw := v_raw || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;
  v_code := 'HDEX-' || substr(v_raw, 1, 4) || '-' || substr(v_raw, 5, 4);
  v_hint := 'HDEX-····' || right(v_code, 4);
  v_hash := encode(digest(v_code, 'sha256'), 'hex');
  if v_days > 0 then
    v_expires := now() + (v_days || ' days')::interval;
  end if;

  insert into public.exec_invite_codes(code_hash, code_hint, label, expires_at, created_by)
  values (v_hash, v_hint, v_label, v_expires, coalesce(nullif(btrim(v_exec.name), ''), '운영진'))
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'code', v_code, 'code_hint', v_hint,
                            'label', coalesce(v_label, ''), 'expires_at', v_expires);
end;
$$;

create or replace function public.admin_revoke_exec_code(p_token text, p_code_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_i public.exec_invite_codes;
begin
  v_exec := public.require_executive(p_token);
  select * into v_i from public.exec_invite_codes where id = p_code_id for update;
  if not found then raise exception 'not_found'; end if;
  if v_i.used_at is not null then raise exception 'already_used'; end if;
  update public.exec_invite_codes set revoked = true where id = p_code_id;
  return jsonb_build_object('ok', true);
end;
$$;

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

create or replace function public.admin_create_sport_note(
  p_token text, p_club text, p_kind text, p_title text, p_body text
)
returns public.sport_notes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_n public.sport_notes;
  v_club text := coalesce(nullif(btrim(coalesce(p_club, '')), ''), '독서클럽');
begin
  v_exec := public.require_executive(p_token);
  if v_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_kind is null or p_kind not in ('기록', '공지') then raise exception 'invalid_kind'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;
  insert into public.sport_notes(club, kind, title, body, is_sample)
  values (v_club, p_kind, left(btrim(p_title), 80), btrim(p_body), false)
  returning * into v_n;
  return v_n;
end;
$$;

create or replace function public.admin_update_sport_note(
  p_token text, p_note_id uuid, p_club text, p_kind text, p_title text, p_body text
)
returns public.sport_notes
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_n public.sport_notes;
begin
  v_exec := public.require_executive(p_token);
  if p_club is null or p_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_kind is null or p_kind not in ('기록', '공지') then raise exception 'invalid_kind'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;
  update public.sport_notes
     set club = p_club,
         kind = p_kind,
         title = left(btrim(p_title), 80),
         body = btrim(p_body)
   where id = p_note_id
   returning * into v_n;
  if not found then raise exception 'not_found'; end if;
  return v_n;
end;
$$;

create or replace function public.admin_delete_sport_note(p_token text, p_note_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.sport_notes where id = p_note_id;
  return found;
end;
$$;

create or replace function public.admin_create_sport_meetup(
  p_token text, p_club text, p_sport text, p_title text, p_meet_date date, p_meet_time text,
  p_place text, p_capacity integer, p_description text, p_zoom_link text default ''
)
returns public.sport_meetups
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_mt public.sport_meetups;
  v_club text := coalesce(nullif(btrim(coalesce(p_club, '')), ''), '독서클럽');
begin
  v_exec := public.require_executive(p_token);
  if v_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_sport is null or length(btrim(p_sport)) < 1 then raise exception 'invalid_sport'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_meet_date is null then raise exception 'invalid_date'; end if;
  if p_place is null or length(btrim(p_place)) < 1 then raise exception 'invalid_place'; end if;
  insert into public.sport_meetups(club, sport, title, meet_date, meet_time, place, capacity, joined_base, description, zoom_link, creator_name, creator_year, creator_member_id, is_sample)
  values (v_club, left(btrim(p_sport), 20), left(btrim(p_title), 80), p_meet_date,
          nullif(btrim(coalesce(p_meet_time, '')), ''), left(btrim(p_place), 80),
          greatest(2, least(coalesce(p_capacity, 6), 30)), 0,
          btrim(coalesce(p_description, '')), left(btrim(coalesce(p_zoom_link, '')), 300),
          v_exec.name, public.member_year_tag(v_exec.student_id), v_exec.id, false)
  returning * into v_mt;
  return v_mt;
end;
$$;

create or replace function public.admin_update_sport_meetup(
  p_token text, p_meetup_id uuid, p_club text, p_sport text, p_title text, p_meet_date date,
  p_meet_time text, p_place text, p_capacity integer, p_description text, p_zoom_link text default ''
)
returns public.sport_meetups
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_mt public.sport_meetups;
begin
  v_exec := public.require_executive(p_token);
  if p_club is null or p_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_sport is null or length(btrim(p_sport)) < 1 then raise exception 'invalid_sport'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_meet_date is null then raise exception 'invalid_date'; end if;
  if p_place is null or length(btrim(p_place)) < 1 then raise exception 'invalid_place'; end if;
  update public.sport_meetups
     set club = p_club,
         sport = left(btrim(p_sport), 20),
         title = left(btrim(p_title), 80),
         meet_date = p_meet_date,
         meet_time = nullif(btrim(coalesce(p_meet_time, '')), ''),
         place = left(btrim(p_place), 80),
         capacity = greatest(2, least(coalesce(p_capacity, 6), 30)),
         description = btrim(coalesce(p_description, '')),
         zoom_link = left(btrim(coalesce(p_zoom_link, '')), 300)
   where id = p_meetup_id
   returning * into v_mt;
  if not found then raise exception 'not_found'; end if;
  return v_mt;
end;
$$;

create or replace function public.admin_delete_event_board_post(p_token text, p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
begin
  v_exec := public.require_executive(p_token);
  delete from public.event_board_posts where id = p_post_id;
  return found;
end;
$$;

-- ------------------------------------------------------------
-- 6. 구(舊) v1 가입/승격 RPC 정리 (v2.0 에서는 명부 + 1회용 임원진 코드로 대체)
--    · admin_list_members 는 반환 컬럼(is_owner 추가)이 바뀌어 drop 후 재생성합니다.
-- ------------------------------------------------------------
drop function if exists public.admin_list_members(text);
create or replace function public.admin_list_members(p_token text)
returns table (
  id uuid,
  name text,
  student_id text,
  dept text,
  phone_masked text,
  role text,
  show_phone boolean,
  is_owner boolean,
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
           coalesce(m.is_owner, false) as is_owner,
           m.created_at
      from public.members m
     order by case when m.role = 'executive' then 0 else 1 end,
              case when coalesce(m.is_owner, false) then 0 else 1 end,
              m.created_at desc;
end;
$$;

drop function if exists public.register_member(text, text, text, text, text);
drop function if exists public.check_member_code(text);
drop function if exists public.admin_set_member_code(text, text);
drop function if exists public.admin_set_exec_code(text, text);
drop function if exists public.promote_with_exec_code(text, text);
delete from public.app_settings where key in ('member_code_hash', 'exec_code_hash');

-- ------------------------------------------------------------
-- 7. 실행 권한 (모든 공개 RPC: revoke public → grant execute to anon, authenticated)
-- ------------------------------------------------------------
revoke all on function public.claim_roster_member(text, text, text, text, text) from public;
revoke all on function public.login_member_by_student_id(text, text) from public;
revoke all on function public.request_password_reset(text, text, text, text) from public;
revoke all on function public.register_exec_with_code(text, text, text, text, text, text) from public;
revoke all on function public.update_member_profile(text, text, text, boolean) from public;
revoke all on function public.get_my_notifications(text) from public;
revoke all on function public.mark_notifications_read(text, uuid) from public;
revoke all on function public.list_event_board_posts(text) from public;
revoke all on function public.create_event_board_post(text, text, text, text, text, text) from public;
revoke all on function public.get_event_board_contact(text, uuid) from public;
revoke all on function public.update_event_board_post_status(text, uuid, text) from public;
revoke all on function public.delete_event_board_post(text, uuid) from public;
revoke all on function public.admin_overview(text) from public;
revoke all on function public.admin_purge_samples(text) from public;
revoke all on function public.admin_list_members(text) from public;
revoke all on function public.admin_set_member_role(text, uuid, text) from public;
revoke all on function public.admin_list_roster(text, text, text) from public;
revoke all on function public.admin_upsert_roster(text, text, text, text, text, uuid, text) from public;
revoke all on function public.admin_bulk_upsert_roster(text, jsonb) from public;
revoke all on function public.admin_delete_roster(text, uuid) from public;
revoke all on function public.admin_reset_member_password(text, uuid) from public;
revoke all on function public.admin_list_exec_codes(text) from public;
revoke all on function public.admin_create_exec_code(text, text, integer) from public;
revoke all on function public.admin_revoke_exec_code(text, uuid) from public;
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
revoke all on function public.admin_create_sport_note(text, text, text, text, text) from public;
revoke all on function public.admin_update_sport_note(text, uuid, text, text, text, text) from public;
revoke all on function public.admin_delete_sport_note(text, uuid) from public;
revoke all on function public.admin_create_sport_meetup(text, text, text, text, date, text, text, integer, text, text) from public;
revoke all on function public.admin_update_sport_meetup(text, uuid, text, text, text, date, text, text, integer, text, text) from public;
revoke all on function public.admin_delete_event_board_post(text, uuid) from public;
revoke all on function public.create_notice(text, text, text, text, boolean, text, uuid) from public;
revoke all on function public.delete_notice(text, uuid) from public;
revoke all on function public.create_event_task(text, uuid, text) from public;
revoke all on function public.set_event_task_done(text, uuid, boolean) from public;
revoke all on function public.delete_event_task(text, uuid) from public;
revoke all on function public.set_event_status(text, uuid, text) from public;
revoke all on function public.create_sport_meetup(text, text, text, text, date, text, text, integer, text) from public;
revoke all on function public.create_sport_note(text, text, text, text, text) from public;
grant execute on function public.claim_roster_member(text, text, text, text, text) to anon, authenticated;
grant execute on function public.login_member_by_student_id(text, text) to anon, authenticated;
grant execute on function public.request_password_reset(text, text, text, text) to anon, authenticated;
grant execute on function public.register_exec_with_code(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.update_member_profile(text, text, text, boolean) to anon, authenticated;
grant execute on function public.get_my_notifications(text) to anon, authenticated;
grant execute on function public.mark_notifications_read(text, uuid) to anon, authenticated;
grant execute on function public.list_event_board_posts(text) to anon, authenticated;
grant execute on function public.create_event_board_post(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_event_board_contact(text, uuid) to anon, authenticated;
grant execute on function public.update_event_board_post_status(text, uuid, text) to anon, authenticated;
grant execute on function public.delete_event_board_post(text, uuid) to anon, authenticated;
grant execute on function public.admin_overview(text) to anon, authenticated;
grant execute on function public.admin_purge_samples(text) to anon, authenticated;
grant execute on function public.admin_list_members(text) to anon, authenticated;
grant execute on function public.admin_set_member_role(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_list_roster(text, text, text) to anon, authenticated;
grant execute on function public.admin_upsert_roster(text, text, text, text, text, uuid, text) to anon, authenticated;
grant execute on function public.admin_bulk_upsert_roster(text, jsonb) to anon, authenticated;
grant execute on function public.admin_delete_roster(text, uuid) to anon, authenticated;
grant execute on function public.admin_reset_member_password(text, uuid) to anon, authenticated;
grant execute on function public.admin_list_exec_codes(text) to anon, authenticated;
grant execute on function public.admin_create_exec_code(text, text, integer) to anon, authenticated;
grant execute on function public.admin_revoke_exec_code(text, uuid) to anon, authenticated;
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
grant execute on function public.admin_create_sport_note(text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_update_sport_note(text, uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_delete_sport_note(text, uuid) to anon, authenticated;
grant execute on function public.admin_create_sport_meetup(text, text, text, text, date, text, text, integer, text, text) to anon, authenticated;
grant execute on function public.admin_update_sport_meetup(text, uuid, text, text, text, date, text, text, integer, text, text) to anon, authenticated;
grant execute on function public.admin_delete_event_board_post(text, uuid) to anon, authenticated;
grant execute on function public.create_notice(text, text, text, text, boolean, text, uuid) to anon, authenticated;
grant execute on function public.delete_notice(text, uuid) to anon, authenticated;
grant execute on function public.create_event_task(text, uuid, text) to anon, authenticated;
grant execute on function public.set_event_task_done(text, uuid, boolean) to anon, authenticated;
grant execute on function public.delete_event_task(text, uuid) to anon, authenticated;
grant execute on function public.set_event_status(text, uuid, text) to anon, authenticated;
grant execute on function public.create_sport_meetup(text, text, text, text, date, text, text, integer, text) to anon, authenticated;
grant execute on function public.create_sport_note(text, text, text, text, text) to anon, authenticated;
revoke all on function public.require_executive(text) from public, anon, authenticated;
revoke all on function public.member_year_tag(text) from public, anon, authenticated;

commit;

-- ============================================================
-- (필수 1회) 첫 '대표(오너)' 임원진 지정 — 본인 학번으로 바꿔서 실행하세요.
--   · 앱의 [임원진 어플] 로그인 화면에서 학번+비밀번호로 먼저 가입/로그인한 뒤 실행하거나,
--     아래처럼 기존 계정을 바로 오너로 지정할 수 있어요.
--   · is_owner = true 인 계정은 '회원으로 내리기' 가 막혀 있어 실수로 임원진이 0명이 되지 않아요.
-- ============================================================
-- update public.members
--    set role = 'executive', is_owner = true, updated_at = now()
--  where student_id = '2025000000';
--
-- 대표(오너)가 [임원진 어플 → 임원진 코드] 에서 코드를 발급해 다른 임원진에게 전달하면
-- 그 임원진은 [임원진 코드로 가입] 으로 바로 임원진 계정을 만들 수 있어요.
-- (임원진이 명부를 등록하지 않은 학번 하나라도 첫 임원진이 직접 [임원진 코드로 가입] 하면 됩니다.)
