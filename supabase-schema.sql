-- ============================================================
-- HIDRA Hub · supabase-schema.sql  (v1.7.0 · 임원진 콘솔 #admin 포함)
-- 한양대 ERICA IC 설계 학회 HIDRA — 통합 웹앱(PWA) 백엔드 스키마
--
-- 구성
--   1) 확장 · 설정 · 공통 함수
--   2) 테이블 (members, sessions, posts, applications, events,
--      event_tasks, studies, inquiries, anon_posts, anon_comments ...)
--   3) RLS · 권한 (공개 읽기 / 쓰기·연락처·계정은 로그인 세션 필요)
--   4) SECURITY DEFINER RPC
--      · 계정: register_member / login_member / logout_member /
--              get_session_member / update_member_profile
--      · 조원 찾기 · 행사 · 공지 · 문의 · 익명 게시판
--   5) 시드 데이터 (27-1 일정 · 예시 글)
--
-- 사용법: Supabase 대시보드 → SQL Editor 에 전체 붙여넣고 Run
-- ⚠️ 실행 전에 맨 아래 "학회원 가입 코드" 부분을 반드시 바꿔 주세요.
-- ============================================================

-- ------------------------------------------------------------
-- 1. 확장 · 설정
-- ------------------------------------------------------------
create extension if not exists pgcrypto;

-- 앱 설정 (학회원 가입 코드 해시만 저장. 평문 코드는 저장하지 않음)
create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2. 테이블
-- ------------------------------------------------------------

-- 2-1) 회원 계정 (전화번호 + 비밀번호 로그인)
--   · phone      : 숫자만 저장 (예: 01000000000 — 자리수 예시)
--   · password_hash : pgcrypto bcrypt (crypt(pw, gen_salt('bf', 10)))
--   · show_phone : '전화번호 공개 허용' opt-in (기본 false)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique check (phone ~ '^01[016789][0-9]{7,8}$'),
  password_hash text not null,
  name text not null,
  student_id text,
  dept text,
  role text not null default 'member' check (role in ('member', 'executive')),
  show_phone boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2-2) 로그인 세션 (랜덤 토큰 64자 hex, 30일 만료)
create table if not exists public.sessions (
  token text primary key,
  member_id uuid not null references public.members(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_member_idx on public.sessions(member_id);
create index if not exists sessions_expires_idx on public.sessions(expires_at);

-- 2-3) 조원 모집글 (공개 읽기 · 연락처는 별도 테이블 + RPC)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  host text not null default 'HIDRA',
  category text not null check (category in ('IC·반도체', 'FPGA·MCU', 'AI·SW', '창업·아이디어', '학술제·교내')),
  deadline date not null,
  team_target integer not null default 4 check (team_target between 1 and 30),
  team_current integer not null default 1 check (team_current between 0 and 30),
  roles text[] not null default '{}',
  level text not null default '전공 기초' check (level in ('초보 환영', '전공 기초', '심화')),
  leader_name text not null,
  leader_year text,
  description text not null default '',
  status text not null default 'recruiting' check (status in ('recruiting', 'closed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_deadline_idx on public.posts(deadline);
create index if not exists posts_created_idx on public.posts(created_at desc);

-- 모집글 연락처 (비공개 — 로그인 세션 + get_post_contact RPC 로만 접근)
create table if not exists public.post_contacts (
  post_id uuid primary key references public.posts(id) on delete cascade,
  contact_info text not null default ''
);

-- 모집글 작성자 매핑 (비공개 — 작성자 기기키 + 회원 id)
create table if not exists public.post_owners (
  post_id uuid primary key references public.posts(id) on delete cascade,
  owner_key text,
  owner_member_id uuid references public.members(id) on delete set null
);

-- 2-4) 지원서 (비공개 — 지원자/모집자 모두 로그인 + RPC 로만 접근)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  role text not null,
  name text not null,
  student_id text,
  intro text,
  contact_info text not null default '',
  notify boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  applicant_key text,
  applicant_member_id uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists applications_post_idx on public.applications(post_id);

-- 2-5) 공지사항 (공개 읽기)
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('행사', '학술', '모집')),
  title text not null,
  body text not null,
  pinned boolean not null default false,
  author text not null default '운영진',
  is_sample boolean not null default false,
  event_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists notices_created_idx on public.notices(created_at desc);

-- 2-6) 27-1 행사 일정 (공개 읽기)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_on date,
  date_precision text not null default 'day' check (date_precision in ('day', 'month')),
  date_label text,
  category text not null check (category in ('행사', '학술', '견학', '친목', '상시')),
  status text not null default '예정' check (status in ('예정', '준비중', '진행중', '조정중', '완료')),
  status_note text,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2-7) 행사 준비 체크리스트 (공개 읽기, 쓰기는 로그인 RPC)
create table if not exists public.event_tasks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists event_tasks_event_idx on public.event_tasks(event_id, sort_order);

-- 2-8) 행사 참여 관심 RSVP (비공개 · 집계만 공개)
create table if not exists public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, member_id)
);

-- 2-9) 스터디 · 소모임 (공개 읽기)
create table if not exists public.studies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tag text,
  schedule text,
  description text,
  color text default '#0038C7',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2-10) 문의 · 건의 (비공개 — 해당 부서/본인만 RPC 로 조회)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  dept text not null check (dept in ('회장단', '총무부', '기획부', '홍보부', '스꺼러')),
  category text not null check (category in ('행사', '대회', '회비', '과방', '건의')),
  title text not null,
  body text not null,
  anonymous boolean not null default false,
  contact text,
  sender_name text,
  sender_member_id uuid references public.members(id) on delete set null,
  status text not null default '접수됨' check (status in ('접수됨', '확인중', '답변완료', 'open', 'done')),
  reply text,
  replied_at timestamptz,
  replied_by text,
  created_at timestamptz not null default now()
);
create index if not exists inquiries_member_idx on public.inquiries(sender_member_id);

-- 2-11) 익명 게시판 (공개 읽기)
--   ⚠️ 개인정보 금지: 이름·학번·전화번호·회원 id(member_id) 컬럼이 없습니다.
--   · is_anonymous = true(기본): display_name = '익명', auto_tag 만 노출
--   · is_anonymous = false(opt-in '이름 공개'): display_name 에 '홍길동 · 25학번'
create table if not exists public.anon_posts (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('자유', '수업·전공', '대회·질문', '건의')),
  title text not null,
  body text not null,
  auto_tag text not null,
  display_name text not null default '익명',
  is_anonymous boolean not null default true,
  likes integer not null default 0,
  comment_count integer not null default 0,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists anon_posts_created_idx on public.anon_posts(created_at desc);

create table if not exists public.anon_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.anon_posts(id) on delete cascade,
  body text not null,
  auto_tag text not null,
  display_name text not null default '익명',
  is_anonymous boolean not null default true,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists anon_comments_post_idx on public.anon_comments(post_id, created_at);

-- 공감(좋아요) — 누가 눌렀는지는 비공개 테이블에만 저장 (anon_posts 와 분리)
create table if not exists public.anon_likes (
  post_id uuid not null references public.anon_posts(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, member_id)
);

-- ------------------------------------------------------------
-- 3. RLS · 권한
-- ------------------------------------------------------------
alter table public.app_settings     enable row level security;
alter table public.members          enable row level security;
alter table public.sessions         enable row level security;
alter table public.posts            enable row level security;
alter table public.post_contacts    enable row level security;
alter table public.post_owners      enable row level security;
alter table public.applications     enable row level security;
alter table public.notices          enable row level security;
alter table public.events           enable row level security;
alter table public.event_tasks      enable row level security;
alter table public.event_rsvps      enable row level security;
alter table public.studies          enable row level security;
alter table public.inquiries        enable row level security;
alter table public.anon_posts       enable row level security;
alter table public.anon_comments    enable row level security;
alter table public.anon_likes       enable row level security;

-- 공개 읽기 (구경은 누구나)
drop policy if exists "posts_public_read" on public.posts;
create policy "posts_public_read" on public.posts for select using (true);

drop policy if exists "notices_public_read" on public.notices;
create policy "notices_public_read" on public.notices for select using (true);

drop policy if exists "events_public_read" on public.events;
create policy "events_public_read" on public.events for select using (true);

drop policy if exists "event_tasks_public_read" on public.event_tasks;
create policy "event_tasks_public_read" on public.event_tasks for select using (true);

drop policy if exists "studies_public_read" on public.studies;
create policy "studies_public_read" on public.studies for select using (true);

-- 익명 게시판: 학회원 전용 (비로그인 공개 조회 전면 차단 — 로그인 세션 기반 RPC로만 열람)
drop policy if exists "anon_posts_public_read" on public.anon_posts;
drop policy if exists "anon_comments_public_read" on public.anon_comments;

-- 민감 테이블: anon/authenticated 직접 접근 전면 차단 (RPC 로만)
revoke all on public.app_settings, public.members, public.sessions, public.post_contacts,
  public.post_owners, public.applications, public.event_rsvps, public.inquiries, public.anon_likes,
  public.anon_posts, public.anon_comments
  from anon, authenticated;
revoke insert, update, delete on public.posts, public.notices, public.events,
  public.event_tasks, public.studies
  from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table
  public.posts,
  public.notices,
  public.events,
  public.event_tasks,
  public.studies
  to anon, authenticated;

-- ------------------------------------------------------------
-- 4. 공통 함수
-- ------------------------------------------------------------

-- 4-1) 학회원 가입 코드 검증 (app_settings 저장값은 pgcrypto 해시)
create or replace function public.check_member_code(p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  if p_code is null or length(btrim(p_code)) = 0 then
    return false;
  end if;
  select value into v_hash from public.app_settings where key = 'member_code_hash';
  if v_hash is null or v_hash = '' then
    return false;
  end if;
  return v_hash = crypt(btrim(p_code), v_hash);
end;
$$;
revoke all on function public.check_member_code(text) from public, anon, authenticated;

-- 4-2) 세션 토큰 → 회원 (없거나 만료면 예외)
create or replace function public.member_from_token(p_token text)
returns public.members
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  if p_token is null or length(p_token) < 16 then
    raise exception 'invalid_session' using errcode = '28000';
  end if;
  select m.* into v_m
  from public.sessions s
  join public.members m on m.id = s.member_id
  where s.token = p_token and s.expires_at > now();
  if not found then
    raise exception 'invalid_session' using errcode = '28000';
  end if;
  return v_m;
end;
$$;
revoke all on function public.member_from_token(text) from public, anon, authenticated;

-- 4-3) 공개 프로필 JSON (password_hash 절대 포함 금지)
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
    'role', m.role,
    'show_phone', m.show_phone,
    'created_at', m.created_at
  ) || case when include_phone then jsonb_build_object('phone', m.phone) else '{}'::jsonb end;
$$;
revoke all on function public.member_public_json(public.members, boolean) from public, anon, authenticated;

-- 4-4) 새 세션 발급
create or replace function public.new_session(p_member_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text;
begin
  v_token := encode(gen_random_bytes(32), 'hex');
  delete from public.sessions where expires_at < now();
  insert into public.sessions(token, member_id, expires_at)
  values (v_token, p_member_id, now() + interval '365 days');
  return v_token;
end;
$$;
revoke all on function public.new_session(uuid) from public, anon, authenticated;

-- 4-5) 표시용 전화번호 포맷 헬퍼
create or replace function public.fmt_phone(p text)
returns text
language sql
immutable
as $$
  select regexp_replace(p, '^(\d{3})(\d{3,4})(\d{4})$', '\1-\2-\3');
$$;

-- ------------------------------------------------------------
-- 5. 계정 RPC
-- ------------------------------------------------------------

-- 5-1) 학회원 가입 (가입 코드 1회 확인 → bcrypt 해시 저장 → 세션 발급)
create or replace function public.register_member(
  p_code text, p_name text, p_student_id text, p_phone text, p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_name text;
  v_sid text;
  v_m public.members;
  v_token text;
begin
  if not public.check_member_code(p_code) then
    raise exception 'invalid_member_code' using errcode = '28000';
  end if;
  v_phone := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if v_phone !~ '^01[016789][0-9]{7,8}$' then
    raise exception 'invalid_phone';
  end if;
  v_name := btrim(coalesce(p_name, ''));
  if length(v_name) < 1 then
    raise exception 'invalid_name';
  end if;
  if p_password is null or length(p_password) < 8 then
    raise exception 'weak_password';
  end if;
  v_sid := nullif(regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g'), '');
  if v_sid is not null and v_sid !~ '^[0-9]{8,10}$' then
    raise exception 'invalid_student_id';
  end if;
  if exists (select 1 from public.members where phone = v_phone) then
    raise exception 'phone_taken';
  end if;

  insert into public.members(phone, password_hash, name, student_id)
  values (v_phone, crypt(p_password, gen_salt('bf', 10)), left(v_name, 20), v_sid)
  returning * into v_m;

  v_token := public.new_session(v_m.id);
  return jsonb_build_object('token', v_token, 'member', public.member_public_json(v_m, true));
end;
$$;

-- 5-2) 로그인 (전화번호 + 비밀번호 → 세션 토큰 + 공개 프로필)
create or replace function public.login_member(p_phone text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_m public.members;
  v_token text;
begin
  v_phone := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  select * into v_m from public.members where phone = v_phone;
  if not found or v_m.password_hash <> crypt(coalesce(p_password, ''), v_m.password_hash) then
    raise exception 'invalid_credentials' using errcode = '28000';
  end if;
  v_token := public.new_session(v_m.id);
  return jsonb_build_object('token', v_token, 'member', public.member_public_json(v_m, true));
end;
$$;

-- 5-3) 세션 확인 (유효하지 않으면 null)
create or replace function public.get_session_member(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  if p_token is null or length(p_token) < 16 then
    return null;
  end if;
  select m.* into v_m
  from public.sessions s
  join public.members m on m.id = s.member_id
  where s.token = p_token and s.expires_at > now();
  if not found then
    return null;
  end if;
  -- 슬라이딩 세션: 앱을 열 때마다 남은 기간이 365일로 자동 연장됨
  update public.sessions
  set expires_at = now() + interval '365 days'
  where token = p_token;
  return public.member_public_json(v_m, true);
end;
$$;

-- 5-4) 로그아웃
create or replace function public.logout_member(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  delete from public.sessions where token = p_token;
  return found;
end;
$$;

-- 5-5) 프로필 · 전화번호 공개 허용 업데이트
create or replace function public.update_member_profile(
  p_token text, p_name text, p_student_id text, p_dept text, p_show_phone boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  update public.members
    set name = coalesce(nullif(btrim(coalesce(p_name, '')), ''), name),
        student_id = nullif(regexp_replace(coalesce(p_student_id, ''), '[^0-9]', '', 'g'), ''),
        dept = nullif(btrim(coalesce(p_dept, '')), ''),
        show_phone = coalesce(p_show_phone, show_phone),
        updated_at = now()
    where id = v_m.id
    returning * into v_m;
  return public.member_public_json(v_m, true);
end;
$$;

-- ------------------------------------------------------------
-- 6. 조원 찾기 RPC
-- ------------------------------------------------------------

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
  if p_category not in ('IC·반도체', 'FPGA·MCU', 'AI·SW', '창업·아이디어', '학술제·교내') then raise exception 'invalid_category'; end if;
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
    left(btrim(coalesce(p_leader_name, '')), 20),
    nullif(btrim(coalesce(p_leader_year, '')), ''),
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

create or replace function public.set_post_status(p_token text, p_post_id uuid, p_closed boolean)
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
  update public.posts
    set status = case when coalesce(p_closed, false) then 'closed' else 'recruiting' end
    where id = p_post_id
    returning * into v_post;
  if not found then raise exception 'not_found'; end if;
  return v_post;
end;
$$;

create or replace function public.delete_post(p_token text, p_post_id uuid, p_owner_key text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  delete from public.posts p
   using public.post_owners o
   where o.post_id = p.id and p.id = p_post_id
     and (o.owner_member_id = v_m.id or (o.owner_member_id is null and o.owner_key = p_owner_key));
  return found;
end;
$$;

-- 연락처 + (작성자가 전화번호 공개 허용 시) 전화번호
create or replace function public.get_post_contact(p_token text, p_post_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_contact text := '';
  v_phone text;
begin
  v_m := public.member_from_token(p_token);
  select c.contact_info into v_contact from public.post_contacts c where c.post_id = p_post_id;
  v_contact := coalesce(v_contact, '');
  select public.fmt_phone(m.phone) into v_phone
    from public.post_owners o
    join public.members m on m.id = o.owner_member_id
    where o.post_id = p_post_id and m.show_phone = true;
  if v_phone is not null then
    v_contact := v_contact || case when v_contact = '' then '' else ' · ' end || '전화번호(공개 동의) ' || v_phone;
  end if;
  return v_contact;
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
  return v_app;
end;
$$;

-- 지원자 목록 (지원자가 전화번호 공개 허용을 켰을 때만 phone 반환)
create or replace function public.get_post_applications(p_token text, p_post_id uuid)
returns table (
  id uuid, post_id uuid, role text, name text, student_id text, intro text,
  contact_info text, notify boolean, status text, created_at timestamptz, phone text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query
    select a.id, a.post_id, a.role, a.name, a.student_id, a.intro, a.contact_info,
           a.notify, a.status, a.created_at,
           case when m.show_phone then public.fmt_phone(m.phone) else null end as phone
    from public.applications a
    left join public.members m on m.id = a.applicant_member_id
    where a.post_id = p_post_id
    order by a.created_at desc;
end;
$$;

create or replace function public.get_my_applications(p_token text, p_applicant_key text)
returns setof public.applications
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query
    select a.* from public.applications a
    where a.applicant_member_id = v_m.id
       or (a.applicant_member_id is null and a.applicant_key = p_applicant_key)
    order by a.created_at desc;
end;
$$;

create or replace function public.get_my_posts(p_token text, p_owner_key text)
returns setof public.posts
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query
    select p.* from public.posts p
    join public.post_owners o on o.post_id = p.id
    where o.owner_member_id = v_m.id
       or (o.owner_member_id is null and o.owner_key = p_owner_key)
    order by p.created_at desc;
end;
$$;

create or replace function public.set_application_status(p_token text, p_application_id uuid, p_status text)
returns public.applications
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_app public.applications;
begin
  v_m := public.member_from_token(p_token);
  if p_status not in ('pending', 'accepted', 'rejected') then raise exception 'invalid_status'; end if;
  update public.applications set status = p_status where id = p_application_id returning * into v_app;
  if not found then raise exception 'not_found'; end if;
  return v_app;
end;
$$;

create or replace function public.cancel_application(p_token text, p_application_id uuid, p_applicant_key text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  delete from public.applications
   where id = p_application_id and status = 'pending'
     and (applicant_member_id = v_m.id or (applicant_member_id is null and applicant_key = p_applicant_key));
  return found;
end;
$$;

-- ------------------------------------------------------------
-- 7. 공지 · 행사 · 스터디 RPC
-- ------------------------------------------------------------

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
  v_m := public.member_from_token(p_token);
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
  v_m := public.member_from_token(p_token);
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
  v_m := public.member_from_token(p_token);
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
  v_m := public.member_from_token(p_token);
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
  v_m := public.member_from_token(p_token);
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
  v_m := public.member_from_token(p_token);
  if p_status not in ('예정', '준비중', '진행중', '조정중', '완료') then raise exception 'invalid_status'; end if;
  update public.events set status = p_status where id = p_event_id returning * into v_e;
  if not found then raise exception 'not_found'; end if;
  return v_e;
end;
$$;

-- RSVP 집계 (공개 — 개인 정보 없음)
create or replace function public.get_rsvp_counts()
returns table (event_id uuid, cnt bigint)
language sql
security definer
set search_path = public, extensions
as $$
  select r.event_id, count(*)::bigint as cnt from public.event_rsvps r group by r.event_id;
$$;

create or replace function public.toggle_event_rsvp(p_token text, p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  if exists (select 1 from public.event_rsvps where event_id = p_event_id and member_id = v_m.id) then
    delete from public.event_rsvps where event_id = p_event_id and member_id = v_m.id;
    return false;
  else
    insert into public.event_rsvps(event_id, member_id) values (p_event_id, v_m.id);
    return true;
  end if;
end;
$$;

create or replace function public.get_my_rsvps(p_token text)
returns setof uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query select r.event_id from public.event_rsvps r where r.member_id = v_m.id;
end;
$$;

-- ------------------------------------------------------------
-- 8. 문의 · 건의 RPC
-- ------------------------------------------------------------

create or replace function public.create_inquiry(
  p_token text, p_dept text, p_category text, p_title text, p_body text,
  p_anonymous boolean, p_contact text, p_sender_name text
)
returns public.inquiries
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_i public.inquiries;
  v_anon boolean := coalesce(p_anonymous, false);
begin
  v_m := public.member_from_token(p_token);
  if p_dept not in ('회장단', '총무부', '기획부', '홍보부', '스꺼러') then raise exception 'invalid_dept'; end if;
  if p_category not in ('행사', '대회', '회비', '과방', '건의') then raise exception 'invalid_category'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;

  insert into public.inquiries(dept, category, title, body, anonymous, contact, sender_name, sender_member_id)
  values (
    p_dept, p_category, left(btrim(p_title), 100), btrim(p_body), v_anon,
    case when v_anon then null else nullif(btrim(coalesce(p_contact, '')), '') end,
    case when v_anon then null else coalesce(nullif(btrim(coalesce(p_sender_name, '')), ''), v_m.name) end,
    v_m.id
  ) returning * into v_i;
  return v_i;
end;
$$;

create or replace function public.get_my_inquiries(p_token text)
returns setof public.inquiries
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query
    select i.* from public.inquiries i
    where i.sender_member_id = v_m.id
    order by i.created_at desc;
end;
$$;

-- ------------------------------------------------------------
-- 9. 익명 게시판 RPC
--   ⚠️ '이름 공개' opt-in 을 켠 경우에만 display_name 에 이름이 들어가고,
--      어느 경우에도 회원 id / 전화번호 / 학번 원본은 저장하지 않습니다.
--      (표시용 '홍길동 · 25학번' 의 '25학번' 은 학번 앞 4자리에서 뽑은 연도만 사용)
-- ------------------------------------------------------------

create or replace function public.list_anon_posts(p_token text)
returns setof public.anon_posts
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.member_from_token(p_token);
  return query select * from public.anon_posts order by created_at desc;
end;
$$;

create or replace function public.list_anon_comments(p_token text, p_post_id uuid)
returns setof public.anon_comments
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public.member_from_token(p_token);
  return query select * from public.anon_comments where post_id = p_post_id order by created_at asc;
end;
$$;

grant execute on function public.list_anon_posts(text) to anon, authenticated;
grant execute on function public.list_anon_comments(text, uuid) to anon, authenticated;

create or replace function public.create_anon_post(
  p_token text, p_category text, p_title text, p_body text, p_is_anonymous boolean default true
)
returns public.anon_posts
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_post public.anon_posts;
  v_anon boolean := coalesce(p_is_anonymous, true);
  v_display text := '익명';
begin
  v_m := public.member_from_token(p_token);
  if p_category not in ('자유', '수업·전공', '대회·질문', '건의') then raise exception 'invalid_category'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_body is null or length(btrim(p_body)) < 5 then raise exception 'invalid_body'; end if;
  if not v_anon then
    v_display := v_m.name;
    if coalesce(v_m.student_id, '') ~ '^[0-9]{4}' then
      v_display := v_display || ' · ' || substr(v_m.student_id, 3, 2) || '학번';
    end if;
  end if;

  insert into public.anon_posts(category, title, body, auto_tag, display_name, is_anonymous, likes, comment_count, is_sample)
  values (p_category, left(btrim(p_title), 100), btrim(p_body),
          '익명 #' || upper(substr(md5(gen_random_uuid()::text), 1, 4)),
          v_display, v_anon, 0, 0, false)
  returning * into v_post;
  return v_post;
end;
$$;

create or replace function public.create_anon_comment(
  p_token text, p_post_id uuid, p_body text, p_is_anonymous boolean default true
)
returns public.anon_comments
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_c public.anon_comments;
  v_anon boolean := coalesce(p_is_anonymous, true);
  v_display text := '익명';
begin
  v_m := public.member_from_token(p_token);
  if p_body is null or length(btrim(p_body)) < 1 then raise exception 'invalid_body'; end if;
  if not exists (select 1 from public.anon_posts where id = p_post_id) then raise exception 'not_found'; end if;
  if not v_anon then
    v_display := v_m.name;
    if coalesce(v_m.student_id, '') ~ '^[0-9]{4}' then
      v_display := v_display || ' · ' || substr(v_m.student_id, 3, 2) || '학번';
    end if;
  end if;

  insert into public.anon_comments(post_id, body, auto_tag, display_name, is_anonymous, is_sample)
  values (p_post_id, left(btrim(p_body), 1000),
          '익명 #' || upper(substr(md5(gen_random_uuid()::text), 1, 4)),
          v_display, v_anon, false)
  returning * into v_c;

  update public.anon_posts set comment_count = comment_count + 1 where id = p_post_id;
  return v_c;
end;
$$;

create or replace function public.toggle_anon_like(p_token text, p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_liked boolean;
  v_likes integer;
begin
  v_m := public.member_from_token(p_token);
  if not exists (select 1 from public.anon_posts where id = p_post_id) then raise exception 'not_found'; end if;
  if exists (select 1 from public.anon_likes where post_id = p_post_id and member_id = v_m.id) then
    delete from public.anon_likes where post_id = p_post_id and member_id = v_m.id;
    update public.anon_posts set likes = greatest(0, likes - 1) where id = p_post_id returning likes into v_likes;
    v_liked := false;
  else
    insert into public.anon_likes(post_id, member_id) values (p_post_id, v_m.id);
    update public.anon_posts set likes = likes + 1 where id = p_post_id returning likes into v_likes;
    v_liked := true;
  end if;
  return jsonb_build_object('liked', v_liked, 'likes', coalesce(v_likes, 0));
end;
$$;

create or replace function public.get_my_anon_likes(p_token text)
returns setof uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query select l.post_id from public.anon_likes l where l.member_id = v_m.id;
end;
$$;

-- ------------------------------------------------------------
-- 10. RPC 실행 권한 (anon 키로 호출 가능 · 내부에서 세션/코드 검증)
-- ------------------------------------------------------------
grant execute on function public.register_member(text, text, text, text, text) to anon, authenticated;
grant execute on function public.login_member(text, text) to anon, authenticated;
grant execute on function public.get_session_member(text) to anon, authenticated;
grant execute on function public.logout_member(text) to anon, authenticated;
grant execute on function public.update_member_profile(text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.create_post(text, text, text, text, date, integer, integer, text[], text, text, text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.set_post_status(text, uuid, boolean) to anon, authenticated;
grant execute on function public.delete_post(text, uuid, text) to anon, authenticated;
grant execute on function public.get_post_contact(text, uuid) to anon, authenticated;
grant execute on function public.apply_to_post(text, uuid, text, text, text, text, text, boolean, text, boolean) to anon, authenticated;
grant execute on function public.get_post_applications(text, uuid) to anon, authenticated;
grant execute on function public.get_my_applications(text, text) to anon, authenticated;
grant execute on function public.get_my_posts(text, text) to anon, authenticated;
grant execute on function public.set_application_status(text, uuid, text) to anon, authenticated;
grant execute on function public.cancel_application(text, uuid, text) to anon, authenticated;
grant execute on function public.create_notice(text, text, text, text, boolean, text, uuid) to anon, authenticated;
grant execute on function public.delete_notice(text, uuid) to anon, authenticated;
grant execute on function public.create_event_task(text, uuid, text) to anon, authenticated;
grant execute on function public.set_event_task_done(text, uuid, boolean) to anon, authenticated;
grant execute on function public.delete_event_task(text, uuid) to anon, authenticated;
grant execute on function public.set_event_status(text, uuid, text) to anon, authenticated;
grant execute on function public.get_rsvp_counts() to anon, authenticated;
grant execute on function public.toggle_event_rsvp(text, uuid) to anon, authenticated;
grant execute on function public.get_my_rsvps(text) to anon, authenticated;
grant execute on function public.create_inquiry(text, text, text, text, text, boolean, text, text) to anon, authenticated;
grant execute on function public.get_my_inquiries(text) to anon, authenticated;
grant execute on function public.create_anon_post(text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.create_anon_comment(text, uuid, text, boolean) to anon, authenticated;
grant execute on function public.toggle_anon_like(text, uuid) to anon, authenticated;
grant execute on function public.get_my_anon_likes(text) to anon, authenticated;

-- ============================================================
-- 11. ⚠️ 학회원 가입 코드 설정 (반드시 원하는 코드로 바꿔 실행!)
--   아래 CHANGE-ME-TO-A-STRONG-CODE 를 운영진만 아는 코드로 바꾸고
--   아래 한 줄의 주석(--)을 지운 뒤 실행하세요.
--   (실행하지 않으면 가입이 막혀 있습니다 — 안전한 기본값)
-- ============================================================
-- insert into public.app_settings(key, value)
-- values ('member_code_hash', crypt('CHANGE-ME-TO-A-STRONG-CODE', gen_salt('bf', 10)))
-- on conflict (key) do update set value = excluded.value, updated_at = now();

-- 나중에 코드를 바꿀 때:
-- update public.app_settings set value = crypt('NEW-STRONG-CODE', gen_salt('bf', 10)), updated_at = now()
-- where key = 'member_code_hash';

-- ============================================================
-- 12. 시드 데이터 (27-1 일정 · 예시 글)
--   예시 글은 is_sample = true 로 표시되어 앱에서 [예시] 배지가 붙습니다.
--   실제 공개 전에 지우려면:
--     delete from public.posts where is_sample = true;
--     delete from public.notices where is_sample = true;
--     delete from public.anon_posts where is_sample = true;
-- ============================================================

insert into public.events (id, title, starts_on, date_precision, date_label, category, status, status_note, description, sort_order) values
  ('11111111-1111-4111-8111-111111111100', '히드라 줌스터디', null, 'month', '매달 상시', '상시', '진행중', null, '매달 한 번 줌으로 모여 공부한 내용과 관심 기술을 공유합니다.', 0),
  ('11111111-1111-4111-8111-111111111101', '신입 새내기 환영회', '2027-02-25', 'day', null, '행사', '조정중', '2/25 신환회 이후', '2027학번 새내기 환영회는 2/25 신환회 이후로 조정 중이에요. 확정되면 공지로 안내됩니다.', 1),
  ('11111111-1111-4111-8111-111111111102', '개강총회 (개총)', '2027-03-09', 'day', null, '행사', '예정', null, '27-1학기 개강총회. 시간과 장소는 추후 공지됩니다.', 2),
  ('11111111-1111-4111-8111-111111111103', '히드라온 (멘토·멘티) 시작', '2027-03-17', 'day', null, '학술', '예정', null, '27-1학기 멘토·멘티 매칭을 시작합니다.', 3),
  ('11111111-1111-4111-8111-111111111104', '스터디 시작 · 학술제 설명회', '2027-03-23', 'day', null, '학술', '예정', null, '스터디가 시작되고 학술제에 대한 설명회가 진행됩니다.', 4),
  ('11111111-1111-4111-8111-111111111105', '봄 놀이공원 (장소 미정)', '2027-03-27', 'day', null, '친목', '준비중', '장소 미정', '장소는 아직 미정이에요. 확정되면 공지로 안내됩니다.', 5),
  ('11111111-1111-4111-8111-111111111106', '만우절 행사', '2027-04-01', 'day', null, '행사', '예정', null, '4월 1일 만우절 행사가 진행됩니다.', 6),
  ('11111111-1111-4111-8111-111111111107', '히드라 영화관', '2027-04-01', 'month', '4월 예정', '친목', '예정', null, '4월 중 진행 예정이에요.', 7),
  ('11111111-1111-4111-8111-111111111108', '벚꽃 피크닉', '2027-04-01', 'month', '4월 예정', '친목', '예정', null, '4월 중 진행 예정이에요.', 8),
  ('11111111-1111-4111-8111-111111111109', '중간고사 야식사업', '2027-04-01', 'month', '4월 예정', '행사', '예정', null, '중간고사 기간 중 야식사업이 진행될 예정이에요.', 9),
  ('11111111-1111-4111-8111-111111111110', '삼성전자 견학 (이노베이션 뮤지엄)', '2027-05-07', 'day', null, '견학', '준비중', '5/7(금) 희망', '5월 7일(금) 희망. 확정되면 공지로 안내됩니다.', 10),
  ('11111111-1111-4111-8111-111111111111', '연합 한강 (인하 · 경희)', '2027-05-01', 'month', '5월 예정', '친목', '예정', null, '5월 중 진행 예정이에요.', 11),
  ('11111111-1111-4111-8111-111111111112', 'MT', '2027-05-01', 'month', '5월 예정', '친목', '예정', null, '5월 중 진행 예정이에요.', 12),
  ('11111111-1111-4111-8111-111111111113', '히드라 주점', '2027-05-01', 'month', '5월 예정', '행사', '조정중', '일정 미정', '세부 일정은 미정이에요.', 13),
  ('11111111-1111-4111-8111-111111111114', '기말고사 야식사업', '2027-06-01', 'month', '6월 예정', '행사', '예정', null, '기말고사 기간 중 야식사업이 진행될 예정이에요.', 14),
  ('11111111-1111-4111-8111-111111111115', '종강총회 (종총)', '2027-06-01', 'month', '6월 예정', '행사', '예정', null, '6월 중 종강총회가 진행될 예정이에요.', 15),
  ('11111111-1111-4111-8111-111111111116', 'ASML 벨트호벤 본사 견학', '2027-07-01', 'month', '7월 목표', '견학', '조정중', '추진 중', '여름방학 중 ASML 벨트호벤 본사 견학을 목표로 추진 중이에요.', 16)
on conflict (id) do nothing;

insert into public.event_tasks (id, event_id, title, done, sort_order) values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', '2/25 신환회 일정 확인', true, 1),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', '환영회 장소·시간 확정', false, 2),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', '강의실·장소 예약 확인', false, 1),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', '개총 공지 올리기', false, 2),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102', '참석 인원 파악', false, 3),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111103', '멘토·멘티 신청 폼 열기', false, 1),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111103', '매칭 결과 안내', false, 2),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111104', '학술제 설명회 자료 준비', false, 1),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111104', '스터디 팀 구성 공지', false, 2),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111105', '놀이공원 장소 투표', false, 1),
  ('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111105', '단체 예매', false, 2),
  ('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111105', '이동편 안내', false, 3),
  ('22222222-2222-4222-8222-222222222213', '11111111-1111-4111-8111-111111111106', '행사 아이디어 회의', false, 1),
  ('22222222-2222-4222-8222-222222222214', '11111111-1111-4111-8111-111111111106', '준비물 체크', false, 2),
  ('22222222-2222-4222-8222-222222222215', '11111111-1111-4111-8111-111111111110', '견학 신청서 제출', false, 1),
  ('22222222-2222-4222-8222-222222222216', '11111111-1111-4111-8111-111111111110', '참석 인원 확정', false, 2),
  ('22222222-2222-4222-8222-222222222217', '11111111-1111-4111-8111-111111111110', '집결 시간·이동 안내', false, 3),
  ('22222222-2222-4222-8222-222222222218', '11111111-1111-4111-8111-111111111116', '제안서 초안 작성', true, 1),
  ('22222222-2222-4222-8222-222222222219', '11111111-1111-4111-8111-111111111116', '교수님 동행 확인', false, 2),
  ('22222222-2222-4222-8222-222222222220', '11111111-1111-4111-8111-111111111116', '제안서·메일 발송', false, 3),
  ('22222222-2222-4222-8222-222222222221', '11111111-1111-4111-8111-111111111116', '답신 확인', false, 4)
on conflict (id) do nothing;

insert into public.studies (id, name, tag, schedule, description, color, sort_order) values
  ('33333333-3333-4333-8333-333333333301', 'MCU · FPGA 스터디', '하드웨어', '주 1회 · 과방 B107 / 온라인', 'STM32·보드 실습과 Verilog(FPGA) 기초를 함께 진행하는 스터디예요. 처음이어도 기초 교재부터 차근차근 따라갑니다.', '#0038C7', 1),
  ('33333333-3333-4333-8333-333333333302', 'Digital IC 설계 스터디', '회로 설계', '주 1회 · 온라인', '논리 합성, 타이밍, CMOS 회로 기초 등 Digital IC 설계 흐름을 배우고 간단한 모듈을 직접 설계해 봅니다.', '#165345', 2),
  ('33333333-3333-4333-8333-333333333303', '히드라 줌스터디', '매달 상시', '매달 · Zoom', '매달 한 번, 줌으로 모여 각자 공부한 내용이나 관심 기술을 짧게 공유하는 상시 스터디예요. 학회원 누구나 자유롭게 참여합니다.', '#5B2A86', 3),
  ('33333333-3333-4333-8333-333333333304', '스꺼러 (운동부)', '친목 · 운동', '비정기 · 농구 / 풋살 등', '스꺼러는 히드라의 운동부예요. 학회원끼리 가볍게 땀 흘리며 친해지는 시간을 가집니다.', '#C85A17', 4),
  ('33333333-3333-4333-8333-333333333305', '히드라온 (멘토·멘티)', '3/17 시작', '3/17(수) 시작 · 학기 중', '27-1학기 멘토·멘티 프로그램이에요. 선배가 후배의 수업·진로 고민을 함께 나눠 줍니다.', '#8E2448', 5)
on conflict (id) do nothing;

-- 예시 모집글 6개 ([예시] 배지)
insert into public.posts (id, title, host, category, deadline, team_target, team_current, roles, level, leader_name, leader_year, description, status, is_sample, created_at) values
  ('44444444-4444-4444-8444-444444444401', '2027 반도체 설계 경진대회 — 아날로그 회로 파트 1명 구해요', '대한전자공학회 학생 경진대회 (예시)', 'IC·반도체', '2027-01-04', 4, 3, array['회로설계','발표·기획'], '전공 기초', '예시 리더', '3학년', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 주제: 저전력 아날로그 프론트엔드 (LDO + 비교기)
• 필요 역할: 회로 설계 1명 — LTspice/Cadence 경험이 있으면 좋아요. 없어도 함께 배워요.
• 일정: 매주 화·목 저녁 온라인 회의 + 학기 중 주말 1회 오프라인
• 제출물: 회로도, 시뮬레이션 결과, 10분 발표 자료', 'recruiting', true, '2026-12-28T21:10:00+09:00'),
  ('44444444-4444-4444-8444-444444444402', 'FPGA 가속기 해커톤 — Verilog 팀원 2명 모집', '전국 대학생 FPGA 해커톤 (예시)', 'FPGA·MCU', '2027-01-22', 4, 2, array['FPGA/Verilog','펌웨어/MCU'], '초보 환영', '예시 리더', '2학년', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 주제: CNN 추론 가속기 (Basys3 / Zybo 보드 사용)
• 팀 구성: RTL 2명, 펌웨어 1명, 발표 1명 — 현재 2명, 2명 더 찾아요
• 일정: 1월 중순 주말 합숙 1회 + 온라인 빌드업', 'recruiting', true, '2026-12-27T15:30:00+09:00'),
  ('44444444-4444-4444-8444-444444444403', '온디바이스 AI 경진대회 — MCU 펌웨어 1명, AI 모델링 1명', '대학생 온디바이스 AI 경진대회 (예시)', 'AI·SW', '2027-02-06', 4, 2, array['AI/SW','펌웨어/MCU'], '전공 기초', '예시 리더', '3학년', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 주제: STM32 + 경량 CNN으로 센서 이상 감지
• 역할: AI 모델 경량화(TFLite Micro) 1명, MCU 펌웨어(C) 1명', 'recruiting', true, '2026-12-26T11:00:00+09:00'),
  ('44444444-4444-4444-8444-444444444404', '캠퍼스 문제해결 아이디어 공모전 — 기획·발표 2명', 'ERICA 창업 아이디어 공모전 (예시)', '창업·아이디어', '2027-02-20', 5, 3, array['발표·기획','디자인'], '초보 환영', '예시 리더', '2학년', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 아이디어: 캠퍼스 전동킥보드·자전거 충돌 알림 IoT 스티커
• 필요한 역할: 사업계획·발표 기획 1명, 브랜딩·카드뉴스 디자인 1명', 'recruiting', true, '2026-12-24T19:20:00+09:00'),
  ('44444444-4444-4444-8444-444444444405', 'ERICA 학술제 전시 부스 팀 — 회로 시연·디자인 모집', 'ERICA 전자공학부 학술제 (예시)', '학술제·교내', '2027-03-12', 5, 2, array['회로설계','디자인'], '초보 환영', '예시 리더', '3학년', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 전시 주제: MCU로 만든 인터랙티브 LED 배지 (30주년 기념)
• 모집: 회로 설계 1명, 포스터·굿즈 디자인 1명, 부스 운영 도우미', 'recruiting', true, '2026-12-22T14:00:00+09:00'),
  ('44444444-4444-4444-8444-444444444406', '2026 동계 IC 캡스톤 — 아날로그 비교기 팀 (모집 마감 예시)', '교내 IC 캡스톤 (예시)', 'IC·반도체', '2026-12-20', 3, 3, array['회로설계','FPGA/Verilog'], '심화', '예시 리더', '4학년', '예시 게시글입니다. 마감된 게시글 화면을 보여 주기 위한 예시예요.', 'closed', true, '2026-12-01T10:00:00+09:00')
on conflict (id) do nothing;

insert into public.post_contacts (post_id, contact_info) values
  ('44444444-4444-4444-8444-444444444401', '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample1'),
  ('44444444-4444-4444-8444-444444444402', '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample2'),
  ('44444444-4444-4444-8444-444444444403', '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample3'),
  ('44444444-4444-4444-8444-444444444404', '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample4'),
  ('44444444-4444-4444-8444-444444444405', '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample5'),
  ('44444444-4444-4444-8444-444444444406', '오픈채팅 예시 링크 · https://open.kakao.com/o/hidra-sample6')
on conflict (post_id) do nothing;

-- 예시 공지 5개 ([예시] 배지 · 관련 행사 연결)
insert into public.notices (id, category, title, body, pinned, author, is_sample, event_id, created_at) values
  ('55555555-5555-4555-8555-555555555501', '행사', '27-1 개강총회 · 3/9(화)에 만나요', '2027학년도 1학기 개강총회가 3월 9일(화)에 열립니다. 27-1 전체 일정은 [행사판 → 타임라인/달력]에서 확인할 수 있어요. (예시 공지입니다)', true, '운영진 (예시)', true, '11111111-1111-4111-8111-111111111102', '2026-12-29T10:00:00+09:00'),
  ('55555555-5555-4555-8555-555555555502', '학술', '스터디 시작 & 학술제 설명회 · 3/23(화)', '3월 17일(수) 히드라온(멘토·멘티)을 시작으로, 3/23(화)에는 스터디 시작과 학술제 설명회가 진행됩니다. (예시 공지입니다)', false, '운영진 (예시)', true, '11111111-1111-4111-8111-111111111104', '2026-12-28T09:00:00+09:00'),
  ('55555555-5555-4555-8555-555555555503', '모집', '27-1 신입 회원 · 새내기 환영회 일정 안내', '새내기 환영회는 2/25 신환회 이후로 조정 중이에요. 조원 찾기 게시판에서 팀원 모집 글도 확인해 보세요. (예시 공지입니다)', false, '운영진 (예시)', true, null, '2026-12-27T18:30:00+09:00'),
  ('55555555-5555-4555-8555-555555555504', '행사', '5/7(금) 삼성전자 이노베이션 뮤지엄 견학 (희망)', '5월 7일(금) 삼성전자 이노베이션 뮤지엄 견학을 희망하고 있어요. 세부 일정이 확정되면 공지로 안내됩니다. (예시 공지입니다)', false, '운영진 (예시)', true, '11111111-1111-4111-8111-111111111110', '2026-12-26T12:00:00+09:00'),
  ('55555555-5555-4555-8555-555555555505', '학술', '2027 ASML 벨트호벤 본사 견학 추진 중', '여름방학 중 ASML 벨트호벤 본사 견학을 목표로 준비하고 있습니다. 확정되면 별도 공지로 안내할게요. (예시 공지입니다)', false, '운영진 (예시)', true, '11111111-1111-4111-8111-111111111116', '2026-12-25T11:00:00+09:00')
on conflict (id) do nothing;

-- 예시 익명 글 5개 + 댓글 4개 ([예시] 배지 · 개인 정보 없음)
insert into public.anon_posts (id, category, title, body, auto_tag, display_name, is_anonymous, likes, comment_count, is_sample, created_at) values
  ('66666666-6666-4666-8666-666666666601', '자유', '27-1 개강 전에 과방 같이 정리하실 분?', '방학 동안 쌓인 물건 정리하고 매트 들어갈 자리도 같이 치우려고 해요. 2월 말쯤 한 번 모여서 같이 정리하면 좋을 것 같아요. (예시 글입니다)', '익명 #H27A', '익명', true, 6, 2, true, '2026-12-29T22:10:00+09:00'),
  ('66666666-6666-4666-8666-666666666602', '수업·전공', '전자기학2랑 신호및시스템 같이 듣는 분 계신가요?', '다음 학기 수강신청 고민 중인데 두 과목 같이 듣는 게 괜찮을지 궁금해요. 선배님들 팁 있으면 알려 주세요! (예시 글입니다)', '익명 #K4D9', '익명', true, 4, 1, true, '2026-12-29T14:30:00+09:00'),
  ('66666666-6666-4666-8666-666666666603', '대회·질문', 'FPGA 해커톤 처음인데 팀을 꼭 짜야 할까요?', 'Verilog는 조금 해 봤는데 혼자 나가는 게 나을지, 조원 찾기에서 팀원을 구해 보는 게 나을지 고민이에요. (예시 글입니다)', '익명 #P8M2', '익명', true, 3, 1, true, '2026-12-28T19:05:00+09:00'),
  ('66666666-6666-4666-8666-666666666604', '건의', '과방 B107 납땜 자리 정리 건의', '납땜 인두 사용 후 정리 규칙을 하나 정하면 좋을 것 같아요. 작은 메모라도 붙여 두면 깔끔할 것 같습니다. (예시 글입니다)', '익명 #R3T6', '익명', true, 2, 0, true, '2026-12-28T11:40:00+09:00'),
  ('66666666-6666-4666-8666-666666666605', '자유', '기말 끝나고 다들 뭐 하면서 쉬나요?', '이번 방학엔 여행도 가 보고 싶고, 밀린 책도 읽고 싶어요. 다들 방학 계획 있나요? (예시 글입니다)', '익명 #W9C1', '익명', true, 5, 0, true, '2026-12-27T20:15:00+09:00')
on conflict (id) do nothing;

insert into public.anon_comments (id, post_id, body, auto_tag, display_name, is_anonymous, is_sample, created_at) values
  ('77777777-7777-4777-8777-777777777701', '66666666-6666-4666-8666-666666666601', '저도 도와드리고 싶어요! 2월 마지막 주면 시간 돼요.', '익명 #B2Q7', '익명', true, true, '2026-12-29T22:40:00+09:00'),
  ('77777777-7777-4777-8777-777777777702', '66666666-6666-4666-8666-666666666601', '매트 들어오면 방 분위기 확 달라질 것 같아요.', '익명 #Z5E3', '익명', true, true, '2026-12-29T23:05:00+09:00'),
  ('77777777-7777-4777-8777-777777777703', '66666666-6666-4666-8666-666666666602', '두 개 같이 들으면 계산은 좀 빡세지만 같이 복습하면 괜찮아요.', '익명 #M1N8', '익명', true, true, '2026-12-29T15:10:00+09:00'),
  ('77777777-7777-4777-8777-777777777704', '66666666-6666-4666-8666-666666666603', '처음이면 팀 하는 걸 추천해요. 역할 나눠서 배우는 게 커요.', '익명 #C6V4', '익명', true, true, '2026-12-28T20:12:00+09:00')
on conflict (id) do nothing;


-- ============================================================
-- 13. 스꺼러 (운동·친목 소모임) · 스탬프 적립
-- ============================================================
create table if not exists public.sport_meetups (
  id uuid primary key default gen_random_uuid(),
  club text not null default '스꺼러' check (club in ('스꺼러', '독서클럽', '줌공', '번개')),
  sport text not null,
  title text not null,
  meet_date date not null,
  meet_time text,
  place text not null default '',
  capacity integer not null default 6 check (capacity between 2 and 30),
  joined_base integer not null default 0,
  description text not null default '',
  zoom_link text not null default '',
  creator_name text,
  creator_member_id uuid references public.members(id) on delete set null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists sport_meetups_date_idx on public.sport_meetups(meet_date);

create table if not exists public.sport_rsvps (
  meetup_id uuid not null references public.sport_meetups(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (meetup_id, member_id)
);

create table if not exists public.sport_notes (
  id uuid primary key default gen_random_uuid(),
  club text not null default '스꺼러' check (club in ('스꺼러', '독서클럽', '줌공', '번개')),
  kind text not null default '기록' check (kind in ('기록', '공지')),
  title text not null,
  body text not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

-- 줌공(줌스터디) '지금 참여중' 체크인 (하루 1회 · 집계만 공개)
create table if not exists public.zoom_checkins (
  day date not null default current_date,
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (day, member_id)
);

-- 스탬프 적립: 행사 코드(운영진이 발급) · 사진 인증 확인 요청
create table if not exists public.stamp_codes (
  code text primary key,
  event_label text,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.stamp_claims (
  member_id uuid not null references public.members(id) on delete cascade,
  code text not null references public.stamp_codes(code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (member_id, code)
);

create table if not exists public.stamp_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  note text,
  status text not null default '확인 대기' check (status in ('확인 대기', '확정', '반려')),
  event_label text,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz not null default now()
);

alter table public.sport_meetups  enable row level security;
alter table public.sport_notes    enable row level security;
alter table public.sport_rsvps    enable row level security;
alter table public.stamp_codes    enable row level security;
alter table public.stamp_claims   enable row level security;
alter table public.stamp_requests enable row level security;
alter table public.zoom_checkins  enable row level security;

drop policy if exists "sport_meetups_public_read" on public.sport_meetups;
create policy "sport_meetups_public_read" on public.sport_meetups for select using (true);

drop policy if exists "sport_notes_public_read" on public.sport_notes;
create policy "sport_notes_public_read" on public.sport_notes for select using (true);

revoke all on public.sport_rsvps, public.stamp_codes, public.stamp_claims, public.stamp_requests, public.zoom_checkins
  from anon, authenticated;
revoke insert, update, delete on public.sport_meetups, public.sport_notes from anon, authenticated;
grant select on table public.sport_meetups, public.sport_notes to anon, authenticated;

create or replace function public.get_sport_rsvp_counts()
returns table (meetup_id uuid, cnt bigint)
language sql
security definer
set search_path = public, extensions
as $$
  select r.meetup_id, count(*)::bigint as cnt from public.sport_rsvps r group by r.meetup_id;
$$;

create or replace function public.toggle_sport_rsvp(p_token text, p_meetup_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  if not exists (select 1 from public.sport_meetups where id = p_meetup_id) then raise exception 'not_found'; end if;
  if exists (select 1 from public.sport_rsvps where meetup_id = p_meetup_id and member_id = v_m.id) then
    delete from public.sport_rsvps where meetup_id = p_meetup_id and member_id = v_m.id;
    return false;
  else
    insert into public.sport_rsvps(meetup_id, member_id) values (p_meetup_id, v_m.id);
    return true;
  end if;
end;
$$;

create or replace function public.get_my_sport_rsvps(p_token text)
returns setof uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query select r.meetup_id from public.sport_rsvps r where r.member_id = v_m.id;
end;
$$;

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
  v_m := public.member_from_token(p_token);
  if v_club not in ('스꺼러', '독서클럽', '줌공', '번개') then raise exception 'invalid_club'; end if;
  if p_sport is null or length(btrim(p_sport)) < 1 then raise exception 'invalid_sport'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if p_meet_date is null then raise exception 'invalid_date'; end if;
  if p_place is null or length(btrim(p_place)) < 1 then raise exception 'invalid_place'; end if;
  insert into public.sport_meetups(club, sport, title, meet_date, meet_time, place, capacity, joined_base, description, creator_name, creator_member_id, is_sample)
  values (v_club, left(btrim(p_sport), 20), left(btrim(p_title), 80), p_meet_date, nullif(btrim(coalesce(p_meet_time, '')), ''),
          left(btrim(p_place), 80), greatest(2, least(coalesce(p_capacity, 6), 30)), 1,
          btrim(coalesce(p_description, '')), v_m.name, v_m.id, false)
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
  v_m := public.member_from_token(p_token);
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

-- 줌공 '지금 참여중' 체크인
create or replace function public.get_zoom_checkin_count()
returns bigint
language sql
security definer
set search_path = public, extensions
as $$
  select count(*)::bigint from public.zoom_checkins where day = current_date;
$$;

create or replace function public.toggle_zoom_checkin(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  if exists (select 1 from public.zoom_checkins where day = current_date and member_id = v_m.id) then
    delete from public.zoom_checkins where day = current_date and member_id = v_m.id;
    return false;
  else
    insert into public.zoom_checkins(day, member_id) values (current_date, v_m.id);
    return true;
  end if;
end;
$$;

create or replace function public.get_my_zoom_checkin(p_token text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return exists (select 1 from public.zoom_checkins where day = current_date and member_id = v_m.id);
end;
$$;

-- 행사 코드 적립: 코드가 유효하면 1회 적립 기록 (같은 코드 재사용 불가)
create or replace function public.claim_stamp_code(p_token text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_c public.stamp_codes;
begin
  v_m := public.member_from_token(p_token);
  select * into v_c from public.stamp_codes
   where code = upper(btrim(coalesce(p_code, ''))) and is_active = true
     and (expires_at is null or expires_at > now());
  if not found then
    return jsonb_build_object('ok', false);
  end if;
  if not exists (select 1 from public.stamp_claims where member_id = v_m.id and code = v_c.code) then
    insert into public.stamp_claims(member_id, code) values (v_m.id, v_c.code);
  end if;
  return jsonb_build_object('ok', true, 'label', coalesce(v_c.event_label, '행사 코드'));
end;
$$;

create or replace function public.request_stamp_review(p_token text, p_note text)
returns public.stamp_requests
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_r public.stamp_requests;
begin
  v_m := public.member_from_token(p_token);
  insert into public.stamp_requests(member_id, note, status)
  values (v_m.id, left(btrim(coalesce(p_note, '')), 200), '확인 대기')
  returning * into v_r;
  return v_r;
end;
$$;

grant execute on function public.get_sport_rsvp_counts() to anon, authenticated;
grant execute on function public.toggle_sport_rsvp(text, uuid) to anon, authenticated;
grant execute on function public.get_my_sport_rsvps(text) to anon, authenticated;
grant execute on function public.create_sport_meetup(text, text, text, text, date, text, text, integer, text) to anon, authenticated;
grant execute on function public.create_sport_note(text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_zoom_checkin_count() to anon, authenticated;
grant execute on function public.toggle_zoom_checkin(text) to anon, authenticated;
grant execute on function public.get_my_zoom_checkin(text) to anon, authenticated;
grant execute on function public.claim_stamp_code(text, text) to anon, authenticated;
grant execute on function public.request_stamp_review(text, text) to anon, authenticated;

-- 소모임 예시 데이터 ([예시] 배지 · 실제 일정 아님) — 스꺼러 · 독서클럽 · 줌공 · 번개
insert into public.sport_meetups (id, club, sport, title, meet_date, meet_time, place, capacity, joined_base, description, zoom_link, is_sample, created_at) values
  ('88888888-8888-4888-8888-888888888801', '스꺼러', '러닝', '한강 저녁 러닝 5km 번개', '2027-03-11', '19:30', '한강공원 반포지구 (예시)', 6, 3, E'예시 번개입니다. 실제 일정이 아니에요.\n• 코스: 5km 천천히\n• 페이스: 말하면서 뛸 수 있는 속도\n• 준비물: 운동화, 물', '', true, '2026-12-28T20:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888802', '스꺼러', '배드민턴', '교내 체육관 배드민턴 2시간', '2027-03-18', '18:00', 'ERICA 체육관 (예시)', 8, 5, E'예시 번개입니다. 실제 일정이 아니에요.\n• 라켓은 과방에 여분 있어요\n• 초보도 환영!', '', true, '2026-12-27T13:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888803', '스꺼러', '풋살', '주말 풋살 3:3 번개', '2027-03-21', '15:00', '풋살장 (예시)', 6, 4, E'예시 번개입니다. 실제 일정이 아니에요.\n• 인원 맞춰서 팀 나눠요\n• 운동화만 있으면 돼요', '', true, '2026-12-26T18:30:00+09:00'),
  ('88888888-8888-4888-8888-888888888804', '스꺼러', '농구', '농구 반코트 3:3 (초보 환영)', '2027-04-03', '16:00', '교내 농구장 (예시)', 6, 2, E'예시 번개입니다. 실제 일정이 아니에요.\n• 가볍게 뛰고 싶은 분 환영\n• 공은 과방에 있어요', '', true, '2026-12-25T10:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888805', '독서클럽', '전공·기술서', '이달의 책 《클린 코드》 함께 읽기 (예시)', '2027-03-15', '21:00', '온라인 Zoom (예시)', 8, 3, E'예시 독서 모임입니다. 실제 일정이 아니에요.\n• 범위: 1~3장\n• 모임 전 한 줄 평 남기기', '', true, '2026-12-28T18:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888806', '독서클럽', '에세이', '이달의 책 《어떻게 살 것인가》 한 줄 평 (예시)', '2027-04-12', '21:00', '온라인 Zoom (예시)', 8, 1, '예시 독서 모임입니다. 실제 일정이 아니에요.', '', true, '2026-12-24T18:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888807', '줌공', '줌스터디', '1월 줌공 · 12월 공부 공유 (예시)', '2027-01-16', '21:00', 'Zoom 온라인', 20, 5, '예시 줌공입니다. 실제 일정이 아니에요. 매달 한 번 줌으로 모여 각자 공부한 내용을 짧게 공유해요.', 'https://zoom.us/j/00000000000', true, '2026-12-28T22:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888808', '줌공', '줌스터디', '2월 줌공 · 싱글사이클 CPU 톺아보기 (예시)', '2027-02-13', '21:00', 'Zoom 온라인', 20, 2, '예시 줌공입니다. 실제 일정이 아니에요.', 'https://zoom.us/j/00000000000', true, '2026-12-20T22:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888809', '번개', '밥약', '개강 전 학식 같이 먹을 사람 (예시)', '2027-03-05', '12:30', '학생회관 식당 앞 (예시)', 4, 2, '예시 번개입니다. 실제 약속이 아니에요. 가볍게 밥 먹고 헤어져요.', '', true, '2026-12-28T12:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888810', '번개', '카공', '중앙도서관 카공 2시간 (예시)', '2027-03-10', '14:00', '중앙도서관 3층 (예시)', 5, 1, '예시 번개입니다. 실제 약속이 아니에요. 조용히 각자 공부해요.', '', true, '2026-12-27T12:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888811', '번개', '영화', '주말 영화 한 편 같이 (예시)', '2027-03-13', '18:00', '영화관 (예시)', 4, 0, '예시 번개입니다. 실제 약속이 아니에요. 보고 싶은 영화는 같이 정해요.', '', true, '2026-12-26T12:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888812', '번개', '산책', '저녁 캠퍼스 산책 30분 (예시)', '2027-03-08', '19:00', '제3공학관 로비 (예시)', 6, 2, '예시 번개입니다. 실제 약속이 아니에요. 가볍게 걷고 이야기해요.', '', true, '2026-12-25T12:00:00+09:00')
on conflict (id) do nothing;

insert into public.sport_notes (id, club, kind, title, body, is_sample, created_at) values
  ('99999999-9999-4999-8999-999999999901', '스꺼러', '공지', '스꺼러 27-1 운동 번개 시작해요', '예시 공지입니다. 스꺼러는 학회원 누구나 자유롭게 참여하는 운동·친목 소모임이에요. 종목과 시간은 매번 번개로 열려요.', true, '2026-12-28T09:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999902', '스꺼러', '기록', '26-2 스꺼러 풋살 번개 후기', '예시 기록입니다. 12명이 모여 2시간 동안 풋살을 했어요. 다음에는 농구도 열어 보려고 합니다.', true, '2026-12-20T21:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999903', '스꺼러', '기록', '스꺼러 첫 배드민턴 모임', '예시 기록입니다. 라켓을 처음 잡아 본 학회원도 함께했어요.', true, '2026-12-12T20:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999904', '독서클럽', '공지', '독서클럽 27-1 운영 안내 (예시)', '예시 공지입니다. 매달 한 권을 정해 함께 읽고, 모임 전에 한 줄 평을 남겨요.', true, '2026-12-28T10:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999905', '독서클럽', '기록', '《클린 코드》 1장 한 줄 평 (예시)', '예시 기록입니다. 이름 짓는 데 시간을 쓰는 것이 센스다 — 짧게, 의미 있게.', true, '2026-12-22T22:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999906', '줌공', '공지', '줌공(줌스터디) 진행 방식 (예시)', '예시 공지입니다. 매달 한 번 줌으로 모여 각자 공부한 내용을 5분씩 공유해요. 참여 중 버튼으로 오늘 함께하는 사람을 알 수 있어요.', true, '2026-12-28T11:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999907', '줌공', '기록', '1월 줌공 세션 메모 (예시)', '예시 메모입니다. Verilog always_ff와 blocking/non-blocking 차이를 다시 정리했어요.', true, '2026-12-18T21:30:00+09:00'),
  ('99999999-9999-4999-8999-999999999908', '번개', '공지', '번개 게시판 이용 안내 (예시)', '예시 공지입니다. 밥약·카공·영화·산책 등 즉흥 모임을 자유롭게 열어 보세요. 참가 신청은 로그인 후 가능해요.', true, '2026-12-28T12:30:00+09:00')
on conflict (id) do nothing;

-- 운영진: 행사 스탬프 코드 발급 예시 (실제 행사 전에 코드를 바꿔 등록하세요)
-- insert into public.stamp_codes(code, event_label, expires_at) values ('2701', '3/9 개강총회', now() + interval '7 days');

-- ============================================================
-- 14. 임원진 전용 콘솔 (#admin) RPC — v1.7.0
--   · 모든 admin_* / promote_with_exec_code 는 require_executive 로
--     role = 'executive' 인 세션만 통과합니다.
--   · 이미 운영 중인 DB 에는 같은 내용을 담은
--     `supabase-admin-migration.sql` 을 따로 실행해 주세요(멱등).
--   · 익명 글·댓글(anon_posts / anon_comments)에는 작성자 컬럼이 없으며,
--     아래 admin 함수들도 작성자를 조회·반환하지 않습니다.
-- ============================================================

-- 14-1) 임원진 인증 헬퍼 (내부 전용 · 외부 실행 권한 없음)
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

-- 14-2) 요약 · 예시 정리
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

-- 14-3) 회원 · 가입코드 관리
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

-- 14-4) 문의함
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

-- 14-5) 공지 · 행사 관리 (임원진 전용)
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

-- 14-6) 스탬프 관리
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

-- 14-7) 글 관리 (익명 유지 — 익명 글·댓글은 작성자 정보를 조회·반환하지 않음)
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

-- 14-8) 임원진 콘솔 RPC 실행 권한 (내부에서 세션 토큰 + role 검증)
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

-- 끝. 11번 섹션(학회원 가입 코드)을 꼭 설정하세요!
