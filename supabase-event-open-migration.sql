-- ============================================================
-- HIDRA Hub v2.3.1 · 행사 정시 예약 오픈 + 서버 시각 잠금 마이그레이션 (멱등 · idempotent)
-- ============================================================
-- 대상: 운영 중인 HIDRA Hub Supabase DB (v2.0~v2.3.0 스키마 + 데이터 보존)
-- 성격: 여러 번 실행해도 안전합니다. 기존 행을 삭제하지 않습니다.
--
-- 변경되는 것
--   1) public.events 컬럼 추가
--        · join_open_at timestamptz null   (예약 오픈 시각 · UTC 저장 · UI는 KST 입력/표시)
--        · join_mode    text not null default 'off'
--            check (join_mode in ('off', 'now', 'scheduled'))
--            (기존 join_enabled = true 행은 'now' 로 백필)
--   2) 비공개 링크 테이블 public.event_join_links
--        (RLS ON · 공개/anon/authenticated 정책 0개 · revoke all → 직접 REST 조회 401)
--        · 기존 events.join_url 값이 있으면 전부 이 테이블로 복사
--        · events.join_url 은 '' 로 비우고, anon/authenticated SELECT 컬럼 권한에서도 제외
--          → F12 / REST API 로는 비로그인·오픈 전에 구글폼 URL 이 절대 내려오지 않음
--   3) 새 RPC (SECURITY DEFINER · search_path 고정 · 함수 내부에서 세션/권한 검증)
--        · get_server_time()                                 → 서버 시각(now) 오프셋 계산용
--        · get_event_join_url(p_token, p_event_id)           → 로그인 세션 + 오픈 시각 검증 후에만 URL 반환
--        · admin_get_event_join_url(p_token, p_event_id)     → 회장단·부장단 전용 (수정 시 링크 다시 보기)
--        · admin_create_event / admin_update_event           → p_join_mode · p_join_open_at · p_join_url 저장
--            (events.join_url 은 '' 로만 저장, join_enabled 는 (join_mode = 'now') 로 호환 유지)
--
-- 보안 원칙
--   · 오픈 전(not_open_yet) · 비활성(disabled) · 링크 없음(no_link) 응답에는
--     'url' 키 자체가 없습니다.
--   · 비로그인(invalid_session, 28000) 은 HTTP 403 → URL 절대 못 받음.
--   · events 공개 SELECT 는 join_url 컬럼을 뺀 컬럼 목록만 허용합니다.
--     (프런트엔드 listEvents() 도 select=* 대신 명시 컬럼 목록을 씁니다)
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. events 컬럼 추가 + 기존 join_enabled 백필
-- ------------------------------------------------------------
alter table public.events add column if not exists join_open_at timestamptz null;
alter table public.events add column if not exists join_mode text not null default 'off';

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.events'::regclass and conname = 'events_join_mode_check'
  ) then
    alter table public.events
      add constraint events_join_mode_check check (join_mode in ('off', 'now', 'scheduled'));
  end if;
end $$;

update public.events
   set join_mode = 'now'
 where coalesce(join_enabled, false) = true
   and join_mode = 'off';

-- ------------------------------------------------------------
-- 2. 비공개 링크 테이블 event_join_links
-- ------------------------------------------------------------
create table if not exists public.event_join_links (
  event_id   uuid primary key references public.events(id) on delete cascade,
  join_url   text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.event_join_links enable row level security;
revoke all on public.event_join_links from public, anon, authenticated;

-- 기존 events.join_url 값 이관 (비어 있지 않은 값만)
insert into public.event_join_links(event_id, join_url, updated_at)
select e.id, btrim(e.join_url), now()
  from public.events e
 where e.join_url is not null and btrim(e.join_url) <> ''
on conflict (event_id) do update
  set join_url = excluded.join_url,
      updated_at = now();

-- events.join_url 비우기 (정본은 항상 event_join_links)
update public.events
   set join_url = ''
 where join_url is not null and join_url <> '';

-- events 공개 SELECT: join_url 컬럼 제외한 컬럼 목록만 anon/authenticated 허용
revoke all on public.events from public, anon, authenticated;
grant select (
  id, title, starts_on, date_precision, date_label, category, status, status_note,
  description, sort_order, created_at, event_time, location, join_enabled, join_mode, join_open_at
) on public.events to anon, authenticated;

-- ------------------------------------------------------------
-- 3. get_server_time() — 서버 시각 (epoch ms 포함)
-- ------------------------------------------------------------
create or replace function public.get_server_time()
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'server_now', now(),
    'epoch_ms', floor(extract(epoch from now()) * 1000)::bigint
  );
$$;

-- ------------------------------------------------------------
-- 4. get_event_join_url(p_token, p_event_id) — 로그인 + 오픈 시각 서버 검증
-- ------------------------------------------------------------
create or replace function public.get_event_join_url(p_token text, p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m   public.members;
  v_e   public.events;
  v_url text;
  v_now timestamptz := now();
begin
  -- ① 로그인 세션 필수 (비로그인·위조 토큰은 invalid_session 28000 → 403)
  v_m := public.member_from_token(p_token);

  select * into v_e from public.events where id = p_event_id;
  if not found then
    return jsonb_build_object('ok', false, 'open', false, 'reason', 'not_found', 'server_now', v_now);
  end if;

  -- ② 비활성
  if coalesce(v_e.join_mode, 'off') = 'off' then
    return jsonb_build_object('ok', false, 'open', false, 'reason', 'disabled', 'server_now', v_now);
  end if;

  -- ③ 예약 오픈: 아직 시각 전이면 URL 없이 not_open_yet
  if v_e.join_mode = 'scheduled' then
    if v_e.join_open_at is null or v_now < v_e.join_open_at then
      return jsonb_build_object(
        'ok', false, 'open', false, 'reason', 'not_open_yet',
        'server_now', v_now, 'join_open_at', v_e.join_open_at
      );
    end if;
  end if;

  -- ④ 오픈된 'now' / 오픈 시각 도래한 'scheduled' → 비공개 링크 반환
  select btrim(coalesce(l.join_url, '')) into v_url
    from public.event_join_links l
   where l.event_id = p_event_id;

  if v_url is null or v_url = '' or v_url !~* '^https?://' then
    return jsonb_build_object('ok', false, 'open', false, 'reason', 'no_link', 'server_now', v_now);
  end if;

  return jsonb_build_object(
    'ok', true, 'open', true, 'url', v_url,
    'server_now', v_now, 'join_open_at', v_e.join_open_at
  );
end;
$$;

-- ------------------------------------------------------------
-- 5. admin_get_event_join_url(p_token, p_event_id) — 회장단·부장단 전용
-- ------------------------------------------------------------
create or replace function public.admin_get_event_join_url(p_token text, p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_e    public.events;
  v_url  text;
begin
  v_exec := public.require_event_editor(p_token);
  select * into v_e from public.events where id = p_event_id;
  if not found then raise exception 'not_found'; end if;
  select coalesce(l.join_url, '') into v_url from public.event_join_links l where l.event_id = p_event_id;
  return jsonb_build_object(
    'ok', true,
    'event_id', v_e.id,
    'join_mode', coalesce(v_e.join_mode, 'off'),
    'join_open_at', v_e.join_open_at,
    'join_url', coalesce(v_url, '')
  );
end;
$$;

-- ------------------------------------------------------------
-- 6. admin_create_event / admin_update_event — 3단 참여 설정 지원
--    (기존 12개 인자 + p_join_mode · p_join_open_at 를 끝에 추가)
-- ------------------------------------------------------------
drop function if exists public.admin_create_event(text, text, text, text, text, date, text, text, text, text, boolean, text);
drop function if exists public.admin_update_event(text, uuid, text, text, text, text, date, text, text, text, text, boolean, text);

create or replace function public.admin_create_event(
  p_token text,
  p_title text,
  p_category text default '행사',
  p_status text default '예정',
  p_status_note text default null,
  p_starts_on date default null,
  p_date_label text default null,
  p_event_time text default null,
  p_location text default null,
  p_description text default null,
  p_join_enabled boolean default false,
  p_join_url text default null,
  p_join_mode text default null,
  p_join_open_at timestamptz default null
)
returns public.events
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_e public.events;
  v_title text := nullif(left(btrim(coalesce(p_title, '')), 80), '');
  v_cat text := coalesce(nullif(btrim(coalesce(p_category, '')), ''), '행사');
  v_status text := coalesce(nullif(btrim(coalesce(p_status, '')), ''), '예정');
  v_url text := nullif(btrim(coalesce(p_join_url, '')), '');
  v_mode text;
  v_open_at timestamptz := null;
  v_sort integer;
begin
  v_exec := public.require_event_editor(p_token);
  if v_title is null then raise exception 'title_required'; end if;
  if v_status not in ('예정', '준비중', '진행중', '조정중', '완료') then raise exception 'invalid_status'; end if;
  if v_cat not in ('행사', '학술', '견학', '친목') then raise exception 'invalid_category'; end if;

  v_mode := coalesce(nullif(btrim(coalesce(p_join_mode, '')), ''),
                     case when coalesce(p_join_enabled, false) then 'now' else 'off' end);
  if v_mode not in ('off', 'now', 'scheduled') then raise exception 'invalid_join_mode'; end if;
  if v_mode = 'scheduled' then
    if p_join_open_at is null then raise exception 'join_open_at_required'; end if;
    v_open_at := p_join_open_at;
  end if;
  if v_url is not null and v_url !~* '^https?://' then raise exception 'invalid_join_url'; end if;
  if v_mode <> 'off' and v_url is null then raise exception 'join_url_required'; end if;

  select coalesce(max(sort_order), 0) + 1 into v_sort from public.events;
  insert into public.events(
    title, category, status, status_note, starts_on, date_label, date_precision,
    event_time, location, description, join_enabled, join_url, join_mode, join_open_at, sort_order
  ) values (
    v_title, v_cat, v_status, nullif(btrim(coalesce(p_status_note, '')), ''),
    p_starts_on,
    coalesce(nullif(btrim(coalesce(p_date_label, '')), ''),
             case when p_starts_on is not null then to_char(p_starts_on, 'YYYY.MM.DD') else '날짜 미정' end),
    case when p_starts_on is not null then 'day' else 'month' end,
    nullif(left(btrim(coalesce(p_event_time, '')), 60), ''),
    nullif(left(btrim(coalesce(p_location, '')), 100), ''),
    nullif(btrim(coalesce(p_description, '')), ''),
    (v_mode = 'now'),
    '',                    -- events.join_url 에는 절대 실제 URL 을 저장하지 않음
    v_mode,
    v_open_at,
    v_sort
  ) returning * into v_e;

  if v_url is not null then
    insert into public.event_join_links(event_id, join_url, updated_at)
    values (v_e.id, v_url, now())
    on conflict (event_id) do update
      set join_url = excluded.join_url, updated_at = now();
  end if;

  return v_e;
end;
$$;

create or replace function public.admin_update_event(
  p_token text,
  p_event_id uuid,
  p_title text default null,
  p_category text default null,
  p_status text default null,
  p_status_note text default null,
  p_starts_on date default null,
  p_date_label text default null,
  p_event_time text default null,
  p_location text default null,
  p_description text default null,
  p_join_enabled boolean default false,
  p_join_url text default null,
  p_join_mode text default null,
  p_join_open_at timestamptz default null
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
  v_cat text := nullif(btrim(coalesce(p_category, '')), '');
  v_url text := nullif(btrim(coalesce(p_join_url, '')), '');
  v_mode text := nullif(btrim(coalesce(p_join_mode, '')), '');
  v_mode_new text;
  v_open_at timestamptz;
  v_link text;
begin
  v_exec := public.require_event_editor(p_token);
  if v_status is not null and v_status not in ('예정', '준비중', '진행중', '조정중', '완료') then
    raise exception 'invalid_status';
  end if;
  if v_cat is not null and v_cat not in ('행사', '학술', '견학', '친목') then
    raise exception 'invalid_category';
  end if;
  if v_mode is not null and v_mode not in ('off', 'now', 'scheduled') then
    raise exception 'invalid_join_mode';
  end if;
  if v_url is not null and v_url !~* '^https?://' then
    raise exception 'invalid_join_url';
  end if;

  select * into v_e from public.events where id = p_event_id;
  if not found then raise exception 'not_found'; end if;

  -- 모드 결정: 명시값(p_join_mode) > (구버전 클라이언트) p_join_enabled
  if v_mode is not null then
    v_mode_new := v_mode;
  else
    v_mode_new := case when coalesce(p_join_enabled, false) then 'now' else 'off' end;
  end if;

  -- 오픈 시각 결정
  if v_mode_new = 'scheduled' then
    v_open_at := coalesce(p_join_open_at, case when v_e.join_mode = 'scheduled' then v_e.join_open_at else null end);
    if v_open_at is null then raise exception 'join_open_at_required'; end if;
  else
    v_open_at := null;
  end if;

  update public.events
     set title = coalesce(nullif(left(btrim(coalesce(p_title, '')), 80), ''), title),
         category = coalesce(v_cat, category),
         status = coalesce(v_status, status),
         status_note = nullif(btrim(coalesce(p_status_note, '')), ''),
         starts_on = p_starts_on,
         date_label = coalesce(nullif(btrim(coalesce(p_date_label, '')), ''),
                               case when p_starts_on is not null then to_char(p_starts_on, 'YYYY.MM.DD') else date_label end),
         date_precision = case when p_starts_on is not null then 'day' else 'month' end,
         event_time = nullif(left(btrim(coalesce(p_event_time, '')), 60), ''),
         location = nullif(left(btrim(coalesce(p_location, '')), 100), ''),
         description = nullif(btrim(coalesce(p_description, '')), ''),
         join_enabled = (v_mode_new = 'now'),
         join_url = '',
         join_mode = v_mode_new,
         join_open_at = v_open_at
   where id = p_event_id
   returning * into v_e;

  -- 링크 갱신: p_join_url 이 NULL(미전달)이면 기존 링크 유지, ''이면 삭제, URL이면 저장
  if p_join_url is not null then
    if v_url is not null then
      insert into public.event_join_links(event_id, join_url, updated_at)
      values (p_event_id, v_url, now())
      on conflict (event_id) do update
        set join_url = excluded.join_url, updated_at = now();
    else
      delete from public.event_join_links where event_id = p_event_id;
    end if;
  end if;

  -- 최종 상태 검증: now / scheduled 인데 링크가 없으면 거부 (변경 전으로 롤백됨)
  if v_mode_new <> 'off' then
    select btrim(coalesce(l.join_url, '')) into v_link from public.event_join_links l where l.event_id = p_event_id;
    if v_link is null or v_link = '' then
      raise exception 'join_url_required';
    end if;
  end if;

  return v_e;
end;
$$;

-- ------------------------------------------------------------
-- 7. 실행 권한
-- ------------------------------------------------------------
revoke all on function public.get_server_time() from public, anon, authenticated;
revoke all on function public.get_event_join_url(text, uuid) from public, anon, authenticated;
revoke all on function public.admin_get_event_join_url(text, uuid) from public, anon, authenticated;
revoke all on function public.admin_create_event(text, text, text, text, text, date, text, text, text, text, boolean, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.admin_update_event(text, uuid, text, text, text, text, date, text, text, text, text, boolean, text, text, timestamptz) from public, anon, authenticated;

grant execute on function public.get_server_time() to anon, authenticated;
grant execute on function public.get_event_join_url(text, uuid) to anon, authenticated;
grant execute on function public.admin_get_event_join_url(text, uuid) to anon, authenticated;
grant execute on function public.admin_create_event(text, text, text, text, text, date, text, text, text, text, boolean, text, text, timestamptz) to anon, authenticated;
grant execute on function public.admin_update_event(text, uuid, text, text, text, text, date, text, text, text, text, boolean, text, text, timestamptz) to anon, authenticated;

commit;
