-- ============================================================
-- HIDRA Hub · supabase-schema.sql  (v2.0.0 · 듀얼 앱 + 학번 명부 · 임원진 초대 + 임원진 전용 콘텐츠 잠금)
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
  house text check (house is null or house in ('ALPHA', 'DELTA', 'SIGMA')),
  role text not null default 'member' check (role in ('member', 'executive')),
  show_phone boolean not null default false,
  password_reset_required boolean not null default false,
  is_owner boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists members_student_id_uidx on public.members(student_id)
  where student_id is not null and student_id <> '';

-- 2-2) 로그인 세션 (랜덤 토큰 64자 hex, 30일 만료)
create table if not exists public.sessions (
  token text primary key,
  member_id uuid not null references public.members(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_member_idx on public.sessions(member_id);
create index if not exists sessions_expires_idx on public.sessions(expires_at);

-- 2-2a) 학회원 명부 (v2.0) — 임원진이 이름·학번·전화번호를 미리 등록해 두고,
--   학회원은 '첫 로그인 · 비밀번호 설정'에서 본인 확인 후 비밀번호를 만들어 가입합니다.
--   · status : unregistered(미가입) → registered(가입완료) → reset_pending(초기화 · 재등록 대기)
--   · reset_requested : 학회원이 '비밀번호 분실 요청'을 누르면 true → 임원진 초기화 시 false
--   · RLS ON + anon/authenticated 직접 접근 전면 차단 (RPC 로만)
create table if not exists public.member_roster (
  id uuid primary key default gen_random_uuid(),
  student_id text not null unique check (student_id ~ '^[0-9]{6,12}$'),
  name text not null,
  phone text not null check (phone ~ '^01[016789][0-9]{7,8}$'),
  memo text,
  house text check (house is null or house in ('ALPHA', 'DELTA', 'SIGMA')),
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
create index if not exists member_roster_status_idx on public.member_roster(status);
create index if not exists member_roster_reset_idx on public.member_roster(reset_requested);

-- 2-2b) 임원진 초대 코드 (v2.0) — 1회용, SHA-256 해시만 저장(평문 코드는 발급 직후 한 번만 표시)
--   · code_hint : 발급 목록 표시용 'HDEX-····XXXX' (마지막 4자리)
--   · RLS ON + anon/authenticated 직접 접근 전면 차단 (RPC 로만)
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

-- 2-3) 조원 모집글 (공개 읽기 · 연락처는 별도 테이블 + RPC)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  host text not null default 'HIDRA',
  category text not null check (category in ('대회', '학회', 'CPU(캠특)', '교내', '교외', '기타')),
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
alter table public.member_roster    enable row level security;
alter table public.exec_invite_codes enable row level security;
alter table public.event_board_posts    enable row level security;
alter table public.event_board_contacts enable row level security;
alter table public.notifications enable row level security;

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

-- v2.0 이벤트 게시판 글: 누구나 읽기 가능 (연락처는 event_board_contacts 에 따로 있어 공개되지 않음)
drop policy if exists "event_board_posts_public_read" on public.event_board_posts;
create policy "event_board_posts_public_read" on public.event_board_posts for select using (true);

-- 익명 게시판: 학회원 전용 (비로그인 공개 조회 전면 차단 — 로그인 세션 기반 RPC로만 열람)
drop policy if exists "anon_posts_public_read" on public.anon_posts;
drop policy if exists "anon_comments_public_read" on public.anon_comments;

-- 민감 테이블: anon/authenticated 직접 접근 전면 차단 (RPC 로만)
revoke all on public.app_settings, public.members, public.sessions, public.post_contacts,
  public.post_owners, public.applications, public.event_rsvps, public.inquiries, public.anon_likes,
  public.anon_posts, public.anon_comments
  from anon, authenticated;
-- v2.0: 학회원 명부 · 임원진 초대 코드는 anon/authenticated/public 직접 접근 전면 차단 (RPC 로만)
revoke all on public.member_roster, public.exec_invite_codes from public, anon, authenticated;
-- v2.0 이벤트 게시판: 글(event_board_posts)은 공개 읽기 전용, 연락처(event_board_contacts)는 공개 접근 전면 차단
revoke insert, update, delete on public.event_board_posts from anon, authenticated;
revoke all on public.event_board_contacts from public, anon, authenticated;
grant select on table public.event_board_posts to anon, authenticated;
-- v2.0 인앱 알림: 본인 계정만 RPC 로 조회 (직접 접근 전면 차단)
revoke all on public.notifications from public, anon, authenticated;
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
    'house', coalesce(m.house, ''),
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

-- 5-1) (v2.0) 학회원 가입은 더 이상 '가입 코드'가 아니라 [학회원 명부] 기반
--   claim_roster_member 로만 가능합니다. (구 가입 코드 RPC 는 v2.0 에서 제거)

-- 5-2) 로그인 (전화번호 + 비밀번호 → 세션 토큰 + 공개 프로필 · v1.7 이하 호환용으로 유지)
--   v2.0 앱은 5-6) login_member_by_student_id 를 사용합니다.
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
--   [v2.0] 공지·행사·체크리스트 작성/수정/삭제는 모두 require_executive 로 잠깁니다.
--   일반 학회원은 공지·행사·체크리스트를 읽기 전용으로만 봅니다.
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
grant execute on function public.login_member(text, text) to anon, authenticated;
grant execute on function public.get_session_member(text) to anon, authenticated;
grant execute on function public.logout_member(text) to anon, authenticated;
grant execute on function public.update_member_profile(text, text, text, boolean) to anon, authenticated;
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
  ('11111111-1111-4111-8111-111111111100', '히드라 디스코드 공부방', null, 'month', '24시간 상시', '상시', '진행중', null, '디스코드 공부방에서 24시간 상시 음성·화상으로 함께 공부해요. 지금 공부 중인 사람과 공부 시간이 실시간으로 연동됩니다.', 0),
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
  ('33333333-3333-4333-8333-333333333303', '히드라 디스코드 공부방', '24시간 상시', '상시 · Discord', '디스코드 공부방에서 24시간 언제든 음성·화상으로 함께 공부하는 상시 스터디예요. 학회원 누구나 자유롭게 참여합니다.', '#5B2A86', 3),
  ('33333333-3333-4333-8333-333333333304', '스꺼러 (운동부)', '친목 · 운동', '비정기 · 러닝 / 헬스 / 스포츠 등', '스꺼러는 히드라의 운동부예요. 학회원끼리 가볍게 땀 흘리며 친해지는 시간을 가집니다.', '#C85A17', 4),
  ('33333333-3333-4333-8333-333333333305', '히드라온 (멘토·멘티)', '3/17 시작', '3/17(수) 시작 · 학기 중', '27-1학기 멘토·멘티 프로그램이에요. 선배가 후배의 수업·진로 고민을 함께 나눠 줍니다.', '#8E2448', 5)
on conflict (id) do nothing;

-- 예시 모집글 6개 ([예시] 배지)
insert into public.posts (id, title, host, category, deadline, team_target, team_current, roles, level, leader_name, leader_year, description, status, is_sample, created_at) values
  ('44444444-4444-4444-8444-444444444401', '2027 반도체 설계 경진대회 — 아날로그 회로 파트 1명 구해요', '대한전자공학회 학생 경진대회 (예시)', '대회', '2027-01-04', 4, 3, array['회로설계','발표·기획'], '전공 기초', '예시 리더', '25학번', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 주제: 저전력 아날로그 프론트엔드 (LDO + 비교기)
• 필요 역할: 회로 설계 1명 — LTspice/Cadence 경험이 있으면 좋아요. 없어도 함께 배워요.
• 일정: 매주 화·목 저녁 온라인 회의 + 학기 중 주말 1회 오프라인
• 제출물: 회로도, 시뮬레이션 결과, 10분 발표 자료', 'recruiting', true, '2026-12-28T21:10:00+09:00'),
  ('44444444-4444-4444-8444-444444444402', 'FPGA 가속기 해커톤 — Verilog 팀원 2명 모집', '전국 대학생 FPGA 해커톤 (예시)', '대회', '2027-01-22', 4, 2, array['FPGA/Verilog','펌웨어/MCU'], '초보 환영', '예시 리더', '26학번', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 주제: CNN 추론 가속기 (Basys3 / Zybo 보드 사용)
• 팀 구성: RTL 2명, 펌웨어 1명, 발표 1명 — 현재 2명, 2명 더 찾아요
• 일정: 1월 중순 주말 합숙 1회 + 온라인 빌드업', 'recruiting', true, '2026-12-27T15:30:00+09:00'),
  ('44444444-4444-4444-8444-444444444403', '온디바이스 AI 경진대회 — MCU 펌웨어 1명, AI 모델링 1명', '대학생 온디바이스 AI 경진대회 (예시)', '대회', '2027-02-06', 4, 2, array['AI/SW','펌웨어/MCU'], '전공 기초', '예시 리더', '25학번', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 주제: STM32 + 경량 CNN으로 센서 이상 감지
• 역할: AI 모델 경량화(TFLite Micro) 1명, MCU 펌웨어(C) 1명', 'recruiting', true, '2026-12-26T11:00:00+09:00'),
  ('44444444-4444-4444-8444-444444444404', '캠퍼스 문제해결 아이디어 공모전 — 기획·발표 2명', 'ERICA 창업 아이디어 공모전 (예시)', '교외', '2027-02-20', 5, 3, array['발표·기획','디자인'], '초보 환영', '예시 리더', '26학번', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 아이디어: 캠퍼스 전동킥보드·자전거 충돌 알림 IoT 스티커
• 필요한 역할: 사업계획·발표 기획 1명, 브랜딩·카드뉴스 디자인 1명', 'recruiting', true, '2026-12-24T19:20:00+09:00'),
  ('44444444-4444-4444-8444-444444444405', 'ERICA 학술제 전시 부스 팀 — 회로 시연·디자인 모집', 'ERICA 전자공학부 학술제 (예시)', '교내', '2027-03-12', 5, 2, array['회로설계','디자인'], '초보 환영', '예시 리더', '25학번', '예시 게시글입니다. 실제 모집 공고가 아닙니다.

• 전시 주제: MCU로 만든 인터랙티브 LED 배지 (30주년 기념)
• 모집: 회로 설계 1명, 포스터·굿즈 디자인 1명, 부스 운영 도우미', 'recruiting', true, '2026-12-22T14:00:00+09:00'),
  ('44444444-4444-4444-8444-444444444406', '2026 동계 IC 캡스톤 — 아날로그 비교기 팀 (모집 마감 예시)', '교내 IC 캡스톤 (예시)', '대회', '2026-12-20', 3, 3, array['회로설계','FPGA/Verilog'], '심화', '예시 리더', '24학번', '예시 게시글입니다. 마감된 게시글 화면을 보여 주기 위한 예시예요.', 'closed', true, '2026-12-01T10:00:00+09:00')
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


-- v2.0 이벤트 게시판 예시 3개 ([예시] 배지 · 가상의 연락처 · 실제 인적 정보 아님)
insert into public.event_board_posts (id, tag, title, body, author_name, author_year, status, is_sample, created_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '족보·자료', '25학번 전자기학1 공부/자료 같이 볼 분 구해요 (예시)', '예시 게시글입니다. 과목 기출·족보 자료를 같이 정리하면서 시험 대비 같이 할 분을 찾아요. (실제 연락처가 아닌 예시예요)', '예시 작성자', '25학번', 'open', true, '2026-12-29T20:10:00+09:00'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '밥약', '개강 첫 주 에리카 정문 밥약 잡을 사람~ (예시)', '예시 게시글입니다. 개강 첫 주에 학식/정문 맛집 같이 먹을 사람 구해요. 부담 없이 연락 주세요! (실제 연락처가 아닌 예시예요)', '예시 작성자', '26학번', 'open', true, '2026-12-29T12:40:00+09:00'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '자유·나눔', '전공 책 필요하신 분 계세요? (예시 · 마감)', '예시 게시글입니다. 26-2 때 본 전공 책 나눔해요. 이미 나눔 마감된 예시 글이에요.', '예시 작성자', '24학번', 'closed', true, '2026-12-27T18:05:00+09:00')
on conflict (id) do nothing;

insert into public.event_board_contacts (post_id, contact_type, contact_value) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01', '오픈카톡', '예시 오픈카톡 링크 (예시)'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02', '카톡 ID', 'example_kakao_id (예시)'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03', '기타', '과방 B107 (예시)')
on conflict (post_id) do nothing;


-- ============================================================
-- 13. 스꺼러 (운동·친목 소모임) · 스탬프 적립
-- ============================================================
create table if not exists public.sport_meetups (
  id uuid primary key default gen_random_uuid(),
  club text not null default '스꺼러' check (club in ('스꺼러', '독서클럽', '줌공', '번개')),
  sport text not null check (
    (club = '스꺼러' and sport in ('러닝', '헬스', '스포츠', '기타'))
    or (club = '독서클럽' and sport in ('소설', '에세이', '전공·기술서', '인문·교양'))
    or (club = '줌공' and sport = '줌스터디')
    or (club = '번개' and sport in ('밥약', '카공', '노래방', '산책', '기타'))
  ),
  title text not null,
  meet_date date not null,
  meet_time text,
  place text not null default '',
  capacity integer not null default 6 check (capacity between 2 and 30),
  joined_base integer not null default 0,
  description text not null default '',
  zoom_link text not null default '',
  creator_name text,
  creator_year text,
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
  ('88888888-8888-4888-8888-888888888802', '스꺼러', '스포츠', '교내 체육관 스포츠 모임 2시간 (예시)', '2027-03-18', '18:00', 'ERICA 체육관 (예시)', 8, 5, E'예시 번개입니다. 실제 일정이 아니에요.\n• 라켓은 과방에 여분 있어요\n• 초보도 환영!', '', true, '2026-12-27T13:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888803', '스꺼러', '스포츠', '주말 스포츠 3:3 번개 (예시)', '2027-03-21', '15:00', '교내 운동장 (예시)', 6, 4, E'예시 번개입니다. 실제 일정이 아니에요.\n• 인원 맞춰서 팀 나눠요\n• 운동화만 있으면 돼요', '', true, '2026-12-26T18:30:00+09:00'),
  ('88888888-8888-4888-8888-888888888804', '스꺼러', '헬스', '헬스 · 스트레칭 같이 해요 (초보 환영, 예시)', '2027-04-03', '16:00', 'ERICA 체육관 (예시)', 6, 2, E'예시 번개입니다. 실제 일정이 아니에요.\n• 가볍게 뛰고 싶은 분 환영\n• 공은 과방에 있어요', '', true, '2026-12-25T10:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888805', '독서클럽', '전공·기술서', '이달의 책 《클린 코드》 함께 읽기 (예시)', '2027-03-15', '21:00', '온라인 Zoom (예시)', 8, 3, E'예시 독서 모임입니다. 실제 일정이 아니에요.\n• 범위: 1~3장\n• 모임 전 한 줄 평 남기기', '', true, '2026-12-28T18:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888806', '독서클럽', '에세이', '이달의 책 《어떻게 살 것인가》 한 줄 평 (예시)', '2027-04-12', '21:00', '온라인 Zoom (예시)', 8, 1, '예시 독서 모임입니다. 실제 일정이 아니에요.', '', true, '2026-12-24T18:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888807', '줌공', '줌스터디', '1월 공부방 · 12월 공부 공유 (예시)', '2027-01-16', '21:00', 'Discord 공부방 (예시)', 20, 5, '예시 공부방 일정입니다. 실제 일정이 아니에요. 디스코드 공부방에서 각자 공부한 내용을 짧게 공유해요.', 'https://discord.gg/example-invite (예시)', true, '2026-12-28T22:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888808', '줌공', '줌스터디', '2월 공부방 · 싱글사이클 CPU 톺아보기 (예시)', '2027-02-13', '21:00', 'Discord 공부방 (예시)', 20, 2, '예시 공부방 일정입니다. 실제 일정이 아니에요.', 'https://discord.gg/example-invite (예시)', true, '2026-12-20T22:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888809', '번개', '밥약', '개강 전 학식 같이 먹을 사람 (예시)', '2027-03-05', '12:30', '학생회관 식당 앞 (예시)', 4, 2, '예시 번개입니다. 실제 약속이 아니에요. 가볍게 밥 먹고 헤어져요.', '', true, '2026-12-28T12:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888810', '번개', '카공', '중앙도서관 카공 2시간 (예시)', '2027-03-10', '14:00', '중앙도서관 3층 (예시)', 5, 1, '예시 번개입니다. 실제 약속이 아니에요. 조용히 각자 공부해요.', '', true, '2026-12-27T12:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888811', '번개', '노래방', '주말 노래방 가실 분~ (예시)', '2027-03-13', '18:00', '노래방 (예시)', 4, 0, '예시 번개입니다. 실제 약속이 아니에요. 부르고 싶은 노래는 같이 정해요.', '', true, '2026-12-26T12:00:00+09:00'),
  ('88888888-8888-4888-8888-888888888812', '번개', '산책', '저녁 캠퍼스 산책 30분 (예시)', '2027-03-08', '19:00', '제3공학관 로비 (예시)', 6, 2, '예시 번개입니다. 실제 약속이 아니에요. 가볍게 걷고 이야기해요.', '', true, '2026-12-25T12:00:00+09:00')
on conflict (id) do nothing;

insert into public.sport_notes (id, club, kind, title, body, is_sample, created_at) values
  ('99999999-9999-4999-8999-999999999901', '스꺼러', '공지', '스꺼러 27-1 운동 번개 시작해요', '예시 공지입니다. 스꺼러는 학회원 누구나 자유롭게 참여하는 운동·친목 소모임이에요. 종목과 시간은 매번 번개로 열려요.', true, '2026-12-28T09:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999902', '스꺼러', '기록', '26-2 스꺼러 스포츠 번개 후기', '예시 기록입니다. 12명이 모여 2시간 동안 스포츠를 즐겼어요. 다음에는 러닝·헬스도 열어 보려고 합니다.', true, '2026-12-20T21:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999903', '스꺼러', '기록', '스꺼러 첫 헬스 모임', '예시 기록입니다. 스트레칭을 처음 해 본 학회원도 함께했어요.', true, '2026-12-12T20:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999904', '독서클럽', '공지', '독서클럽 27-1 운영 안내 (예시)', '예시 공지입니다. 매달 한 권을 정해 함께 읽고, 모임 전에 한 줄 평을 남겨요.', true, '2026-12-28T10:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999905', '독서클럽', '기록', '《클린 코드》 1장 한 줄 평 (예시)', '예시 기록입니다. 이름 짓는 데 시간을 쓰는 것이 센스다 — 짧게, 의미 있게.', true, '2026-12-22T22:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999906', '줌공', '공지', '디스코드 공부방 이용 안내 (예시)', '예시 공지입니다. 디스코드 공부방에서 24시간 언제든 함께 공부해요. 지금 공부 중인 사람과 공부 시간은 Discord 실시간 연동으로 보여요.', true, '2026-12-28T11:00:00+09:00'),
  ('99999999-9999-4999-8999-999999999907', '줌공', '기록', '1월 공부방 기록 (예시)', '예시 메모입니다. Verilog always_ff와 blocking/non-blocking 차이를 다시 정리했어요.', true, '2026-12-18T21:30:00+09:00'),
  ('99999999-9999-4999-8999-999999999908', '번개', '공지', '번개 게시판 이용 안내 (예시)', '예시 공지입니다. 밥약·카공·노래방·산책 등 즉흥 모임을 자유롭게 열어 보세요. 참가 신청은 로그인 후 가능해요.', true, '2026-12-28T12:30:00+09:00')
on conflict (id) do nothing;

-- 운영진: 행사 스탬프 코드 발급 예시 (실제 행사 전에 코드를 바꿔 등록하세요)
-- insert into public.stamp_codes(code, event_label, expires_at) values ('2701', '3/9 개강총회', now() + interval '7 days');

-- ============================================================
-- 13-b. v2.0 학번 명부 · 임원진 초대 코드 RPC (일반 어플 · 임원진 어플 공용)
--   · claim_roster_member      : 명부(학번+이름+전화번호) 확인 → 비밀번호 설정 → 가입완료 + 로그인
--   · login_member_by_student_id : '학번 + 비밀번호' 로그인 (초기화 대기면 password_reset_required)
--   · request_password_reset   : 비밀번호 분실 요청 → 임원진 어플에 표시
--   · register_exec_with_code  : 1회용 임원진 초대 코드로 임원진 가입 (bcrypt + sha256 해시 검증)
-- ============================================================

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

-- ============================================================
-- 13-c. v2.0 이벤트 게시판 RPC (로그인한 학회원 누구나 글 작성 · 연락처는 로그인 후에만 조회) · 인앱 알림 RPC
-- ============================================================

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

grant execute on function public.list_event_board_posts(text) to anon, authenticated;
grant execute on function public.create_event_board_post(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_event_board_contact(text, uuid) to anon, authenticated;
grant execute on function public.update_event_board_post_status(text, uuid, text) to anon, authenticated;
grant execute on function public.delete_event_board_post(text, uuid) to anon, authenticated;
grant execute on function public.get_my_notifications(text) to anon, authenticated;
grant execute on function public.mark_notifications_read(text, uuid) to anon, authenticated;

create or replace function public.member_year_tag(p_student_id text)
returns text
language sql
immutable
as $$
  -- 학번 앞 4자리 중 3~4번째 = 입학년도 두 자리 → '25학번' (예: 2025012345 → 25학번, 202712345 → 27학번)
  select case when coalesce(p_student_id, '') ~ '^[0-9]{4}' then substr(p_student_id, 3, 2) || '학번' else null end;
$$;
revoke all on function public.member_year_tag(text) from public, anon, authenticated;

-- ============================================================
-- 14. 임원진 전용 콘솔 (임원진 어플 admin.html) RPC — v2.0.0
--   · 모든 admin_* 는 require_executive 로 role = 'executive' 세션만 통과합니다.
--   · 이미 운영 중인 DB 에는 같은 내용을 담은 `supabase-roster-exec-migration.sql` 을
--     따로 실행해 주세요(멱등 · 데이터 보존).
--   · 익명 글·댓글(anon_posts / anon_comments)에는 작성자 컬럼이 없으며,
--     아래 admin 함수들도 작성자를 조회·반환하지 않습니다.
--   · admin_list_exec_codes 는 code_hash 를 절대 반환하지 않습니다.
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

-- 14-2b) 회원 · 임원진 역할 관리 (v2.0: is_owner 보호 · phone_masked 만 반환)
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

-- 14-3) 학회원 명부 · 비밀번호 분실 초기화 (v2.0)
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
  return jsonb_build_object('ok', true);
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

-- 14-3b) 임원진 초대 코드 (1회용 · 해시만 저장)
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

-- 14-7b) 독서클럽 · 모임 공지/모임 관리 (v2.0)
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

-- 14-8) 임원진 콘솔 RPC 실행 권한 (내부에서 세션 토큰 + role 검증)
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

-- 끝. v2.0 — 첫 대표(오너) 임원진 지정은 DEPLOY.md 참고:
--   update public.members set role = 'executive', is_owner = true where student_id = '학번';