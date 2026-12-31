-- ============================================================
-- HIDRA Hub v2.3.2 · HOUSE 공식 단톡방 · 그룹 채팅 · 1:1 DM 마이그레이션 (멱등 · idempotent)
-- ============================================================
-- 대상: 운영 중인 HIDRA Hub Supabase DB (v2.3.1 chat 스키마 + 데이터 보존)
-- 성격: 여러 번 실행해도 안전합니다. 기존 행(최정윤 님 "안뇽" 문의방 등)을 삭제·덮어쓰지 않습니다.
--
-- 추가되는 것
--   · chat_rooms 확장 : kind('house' | 'group' | 'dm' 추가) · house · title · created_by
--                       · member_a_id / member_b_id nullable (house·group 방은 당사자 없음)
--   · chat_room_members : 그룹 채팅 참여자 (room_id, member_id, joined_at) · RLS ON · 직접 접근 0
--   · HOUSE 공식 방 3개 시드 (ALPHA · DELTA · SIGMA, kind='house') — 없을 때만 생성
--   · 새 RPC
--       list_chattable_members(p_token, p_q)      -- 학회원 고르기 (전화번호·전체 학번 절대 미반환)
--       open_or_create_dm(p_token, p_target_member_id)
--       create_group_chat(p_token, p_title, p_member_ids)
--       list_chat_room_members(p_token, p_room_id)
--       add_chat_room_members(p_token, p_room_id, p_member_ids)
--       leave_chat_room(p_token, p_room_id)        -- 그룹 방만 · HOUSE 공식 방은 나가기 불가
--   · 기존 RPC 확장 : list_my_chat_rooms · list_chat_messages · send_chat_message · get_unread_chat_count
--                     chat_can_access · chat_room_json
--
-- HOUSE 접근 규칙 (서버 강제)
--   · 일반 학회원(부장단·일반 임원 포함) : members.house 와 일치하는 HOUSE 방만
--   · 대표/회장단 (is_owner = true 또는 exec_tier = 'president') : 3개 HOUSE 방 모두
--   · members.house 가 null 인 비회장단 회원 : HOUSE 방 없음 (목록 비어 있음)
--   · 다른 HOUSE 방 조회 · 전송 시도 → forbidden (42501 · HTTP 403)
--   · HOUSE 공식 방은 나가기(leave_chat_room) 불가
--
-- 보안 원칙
--   · 반환 JSON 에 phone · student_id(전체 학번) · password_hash · 세션 토큰을 절대 넣지 않습니다.
--     표시명은 `{YY}학번 {이름}` 만 사용합니다.
--   · 익명 게시판(anon_posts / anon_comments) 과는 연결하지 않습니다.
--   · 웹 푸시(Edge Function · VAPID) 는 건드리지 않습니다.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. chat_rooms 확장
-- ------------------------------------------------------------
alter table public.chat_rooms add column if not exists house text;
alter table public.chat_rooms add column if not exists title text not null default '';
alter table public.chat_rooms add column if not exists created_by uuid references public.members(id) on delete set null;
alter table public.chat_rooms alter column member_a_id drop not null;

do $$
begin
  if exists (
    select 1 from pg_constraint
     where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_house_chk'
  ) then
    alter table public.chat_rooms drop constraint chat_rooms_house_chk;
  end if;
end $$;
alter table public.chat_rooms
  add constraint chat_rooms_house_chk check (house is null or house in ('ALPHA', 'DELTA', 'SIGMA'));

do $$
begin
  if exists (
    select 1 from pg_constraint
     where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_kind_check'
  ) then
    alter table public.chat_rooms drop constraint chat_rooms_kind_check;
  end if;
  if exists (
    select 1 from pg_constraint
     where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_kind_peer_chk'
  ) then
    alter table public.chat_rooms drop constraint chat_rooms_kind_peer_chk;
  end if;
end $$;

alter table public.chat_rooms
  add constraint chat_rooms_kind_check
  check (kind in ('post', 'event_board', 'exec_inquiry', 'house', 'group', 'dm'));

alter table public.chat_rooms
  add constraint chat_rooms_kind_peer_chk check (
    (kind = 'exec_inquiry' and member_a_id is not null and member_b_id is null)
    or (kind in ('post', 'event_board', 'dm') and member_a_id is not null and member_b_id is not null)
    or (kind = 'house' and house is not null and title <> '' and member_a_id is null and member_b_id is null)
    or (kind = 'group' and title <> '' and member_a_id is null and member_b_id is null and created_by is not null)
  );

create unique index if not exists chat_rooms_house_uidx on public.chat_rooms(house) where kind = 'house';
create unique index if not exists chat_rooms_dm_pair_uidx
  on public.chat_rooms(least(member_a_id, member_b_id), greatest(member_a_id, member_b_id))
  where kind = 'dm';
create index if not exists chat_rooms_kind_last_idx on public.chat_rooms(kind, last_message_at desc);

-- ------------------------------------------------------------
-- 2. chat_room_members (그룹 채팅 참여자)
-- ------------------------------------------------------------
create table if not exists public.chat_room_members (
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, member_id)
);
create index if not exists chat_room_members_member_idx on public.chat_room_members(member_id);

alter table public.chat_room_members enable row level security;
revoke all on public.chat_room_members from public, anon, authenticated;

-- 기존 채팅 테이블 RLS 재확인
alter table public.chat_rooms    enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_reads    enable row level security;
revoke all on public.chat_rooms    from public, anon, authenticated;
revoke all on public.chat_messages from public, anon, authenticated;
revoke all on public.chat_reads    from public, anon, authenticated;

-- ------------------------------------------------------------
-- 3. HOUSE 공식 방 3개 시드 (멱등 · 이미 있으면 아무것도 안 함)
-- ------------------------------------------------------------
insert into public.chat_rooms (kind, house, title, ref_title, member_a_id, member_b_id, created_by)
select 'house', h.house, h.title, h.title, null, null, null
  from (
    values
      ('ALPHA', 'ALPHA 공식 단톡방'),
      ('DELTA', 'DELTA 공식 단톡방'),
      ('SIGMA', 'SIGMA 공식 단톡방')
  ) as h(house, title)
 where not exists (
   select 1 from public.chat_rooms r where r.kind = 'house' and r.house = h.house
 );

-- ------------------------------------------------------------
-- 4. 내부 헬퍼 (RPC 로 직접 노출하지 않음)
-- ------------------------------------------------------------
-- 대표/회장단 여부
create or replace function public.chat_is_top(p_member public.members)
returns boolean
language sql
immutable
as $$
  select coalesce(
    coalesce(p_member.is_owner, false)
    or coalesce(p_member.exec_tier, '') = 'president',
    false);
$$;
revoke all on function public.chat_is_top(public.members) from public, anon, authenticated;

-- 임원진 배지 (일반 회원은 빈 문자열)
create or replace function public.chat_role_badge(p_member public.members)
returns text
language sql
immutable
as $$
  select case
    when coalesce(p_member.role, 'member') <> 'executive' then ''
    when coalesce(p_member.is_owner, false) then '대표'
    when coalesce(p_member.exec_tier, '') = 'president' then '회장단'
    when coalesce(p_member.exec_tier, '') = 'lead' then '부장단'
    else '임원'
  end;
$$;
revoke all on function public.chat_role_badge(public.members) from public, anon, authenticated;

-- 방 접근 권한 (house · group · dm 확장)
create or replace function public.chat_can_access(p_room public.chat_rooms, p_member public.members)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select coalesce(case
    when p_room is null or p_member is null then false
    when p_room.kind in ('post', 'event_board', 'dm') then
      p_room.member_a_id = p_member.id or p_room.member_b_id = p_member.id
    when p_room.kind = 'exec_inquiry' then
      p_room.member_a_id = p_member.id or coalesce(p_member.role, 'member') = 'executive'
    when p_room.kind = 'house' then
      public.chat_is_top(p_member)
      or (p_room.house is not null and p_member.house is not null and p_member.house = p_room.house)
    when p_room.kind = 'group' then
      exists (
        select 1 from public.chat_room_members cm
         where cm.room_id = p_room.id and cm.member_id = p_member.id
      )
    else false
  end, false);
$$;
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;

-- 방 인원 수
create or replace function public.chat_room_member_count(p_room public.chat_rooms)
returns integer
language sql
stable
security definer
set search_path = public, extensions
as $$
  select case p_room.kind
    when 'house' then (select count(*) from public.members m where m.house = p_room.house)::integer
    when 'group' then (select count(*) from public.chat_room_members cm where cm.room_id = p_room.id)::integer
    when 'exec_inquiry' then (1 + (select count(*) from public.members m where coalesce(m.role, 'member') = 'executive'))::integer
    else 2
  end;
$$;
revoke all on function public.chat_room_member_count(public.chat_rooms) from public, anon, authenticated;

-- 학회원 카드 JSON (전화번호 · 전체 학번 · 비밀번호 해시 · 토큰 절대 미포함)
create or replace function public.chat_member_card(p_member public.members, p_viewer public.members)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', p_member.id,
    'label', public.chat_member_label(p_member.id),
    'house', coalesce(p_member.house, ''),
    'role_badge', public.chat_role_badge(p_member),
    'year_tag', coalesce(public.member_year_tag(p_member.student_id), ''),
    'is_me', (p_viewer.id is not null and p_member.id = p_viewer.id)
  );
$$;
revoke all on function public.chat_member_card(public.members, public.members) from public, anon, authenticated;

-- 방 요약 JSON (전화번호·전체 학번 절대 미포함 · house/group/dm/title/member_count 확장)
create or replace function public.chat_room_json(
  p_room public.chat_rooms, p_viewer public.members, p_desk_view boolean
)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', p_room.id,
    'kind', p_room.kind,
    'house', p_room.house,
    'title', p_room.title,
    'ref_id', p_room.ref_id,
    'ref_title', p_room.ref_title,
    'created_by', p_room.created_by,
    'last_message_text', p_room.last_message_text,
    'last_message_at', p_room.last_message_at,
    'created_at', p_room.created_at,
    'member_count', public.chat_room_member_count(p_room),
    'peer_label', case
      when p_room.kind = 'house' then coalesce(nullif(p_room.title, ''), coalesce(p_room.house, '') || ' 공식 단톡방')
      when p_room.kind = 'group' then coalesce(nullif(p_room.title, ''), '그룹 채팅')
      when p_desk_view then public.chat_member_label(p_room.member_a_id)
      when p_room.kind = 'exec_inquiry' then 'HIDRA 임원진'
      when p_room.kind = 'dm' then
        case when p_room.member_a_id = p_viewer.id
             then public.chat_member_label(p_room.member_b_id)
             else public.chat_member_label(p_room.member_a_id) end
      when p_room.member_a_id = p_viewer.id then public.chat_member_label(p_room.member_b_id)
      else public.chat_member_label(p_room.member_a_id)
    end,
    'unread_count', case
      when p_desk_view then (
        select count(*) from public.chat_messages m
          left join public.chat_reads cr
            on cr.room_id = m.room_id and cr.member_id = p_viewer.id
         where m.room_id = p_room.id
           and m.sender_is_exec_desk = false
           and m.created_at > coalesce(cr.last_read_at, 'epoch'::timestamptz)
      )
      else (
        select count(*) from public.chat_messages m
          left join public.chat_reads cr
            on cr.room_id = m.room_id and cr.member_id = p_viewer.id
         where m.room_id = p_room.id
           and m.sender_id <> p_viewer.id
           and m.created_at > coalesce(cr.last_read_at, 'epoch'::timestamptz)
      )
    end
  );
$$;
revoke all on function public.chat_room_json(public.chat_rooms, public.members, boolean) from public, anon, authenticated;

-- ------------------------------------------------------------
-- 5. list_chattable_members — 새 채팅 학회원 리스트 (본인 제외 · 안전 필드만)
--    반환: [{ id, label({YY}학번 {이름}), house, role_badge, year_tag, is_me }]
-- ------------------------------------------------------------
create or replace function public.list_chattable_members(p_token text, p_q text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_q text := lower(btrim(coalesce(p_q, '')));
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);
  select coalesce(jsonb_agg(public.chat_member_card(m, v_m) order by m.student_id nulls last, m.name), '[]'::jsonb)
    into v_out
    from public.members m
   where m.id <> v_m.id
     and (
       v_q = ''
       or lower(coalesce(m.name, '')) like '%' || v_q || '%'
       or lower(coalesce(public.member_year_tag(m.student_id), '')) like '%' || v_q || '%'
       or lower(coalesce(m.house, '')) like '%' || v_q || '%'
       or (v_q ~ '^[0-9]+$' and coalesce(m.student_id, '') like '%' || v_q || '%')
     );
  return v_out;
end;
$$;

-- ------------------------------------------------------------
-- 6. open_or_create_dm — 두 사람 사이 dm 방이 있으면 재사용 (중복 생성 금지)
-- ------------------------------------------------------------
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

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- ------------------------------------------------------------
-- 7. create_group_chat — 그룹 채팅 생성 (생성자 자동 포함 · 중복 제거 · 제목 1~40자 · 2명 이상)
-- ------------------------------------------------------------
create or replace function public.create_group_chat(
  p_token text,
  p_title text,
  p_member_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_title text := btrim(coalesce(p_title, ''));
  v_ids uuid[];
  v_n integer;
  v_room public.chat_rooms;
begin
  v_m := public.member_from_token(p_token);
  if char_length(v_title) < 1 then raise exception 'title_required'; end if;
  if char_length(v_title) > 40 then raise exception 'title_too_long'; end if;
  if p_member_ids is null then raise exception 'members_required'; end if;

  select array_agg(distinct x)
    into v_ids
    from unnest(p_member_ids) as x
   where x is not null and x <> v_m.id;

  if v_ids is null or array_length(v_ids, 1) < 2 then raise exception 'members_required'; end if;
  if array_length(v_ids, 1) > 50 then raise exception 'too_many_members'; end if;

  select count(*) into v_n from public.members m where m.id = any(v_ids);
  if v_n <> array_length(v_ids, 1) then raise exception 'peer_not_found'; end if;

  insert into public.chat_rooms(kind, title, ref_title, created_by)
  values ('group', v_title, v_title, v_m.id)
  returning * into v_room;

  insert into public.chat_room_members(room_id, member_id)
  select v_room.id, u from unnest(array_append(v_ids, v_m.id)) as u
  on conflict (room_id, member_id) do nothing;

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- ------------------------------------------------------------
-- 8. list_chat_room_members — 참여자 목록 (접근 권한 있는 방만)
-- ------------------------------------------------------------
create or replace function public.list_chat_room_members(p_token text, p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_room public.chat_rooms;
  v_out jsonb;
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;

  if v_room.kind = 'house' then
    select coalesce(jsonb_agg(public.chat_member_card(m, v_m) order by (m.id = v_m.id) desc, m.student_id nulls last, m.name), '[]'::jsonb)
      into v_out
      from public.members m
     where m.house = v_room.house;
  elsif v_room.kind = 'group' then
    select coalesce(jsonb_agg(public.chat_member_card(m, v_m) order by cm.joined_at asc, m.student_id nulls last, m.name), '[]'::jsonb)
      into v_out
      from public.chat_room_members cm
      join public.members m on m.id = cm.member_id
     where cm.room_id = p_room_id;
  elsif v_room.kind = 'exec_inquiry' then
    select coalesce(jsonb_agg(public.chat_member_card(m, v_m) order by (m.id = v_room.member_a_id) desc, m.student_id nulls last, m.name), '[]'::jsonb)
      into v_out
      from public.members m
     where m.id = v_room.member_a_id or coalesce(m.role, 'member') = 'executive';
  else
    select coalesce(jsonb_agg(public.chat_member_card(m, v_m) order by (m.id = v_m.id) desc, m.student_id nulls last, m.name), '[]'::jsonb)
      into v_out
      from public.members m
     where m.id in (v_room.member_a_id, v_room.member_b_id);
  end if;

  return v_out;
end;
$$;

-- ------------------------------------------------------------
-- 9. add_chat_room_members — 그룹 방 멤버 추가 초대 (그룹 참여자만)
-- ------------------------------------------------------------
create or replace function public.add_chat_room_members(
  p_token text,
  p_room_id uuid,
  p_member_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_room public.chat_rooms;
  v_ids uuid[];
  v_n integer;
  v_added integer;
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if v_room.kind <> 'group' then raise exception 'not_group_room'; end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;
  if p_member_ids is null then raise exception 'members_required'; end if;

  select array_agg(distinct x)
    into v_ids
    from unnest(p_member_ids) as x
   where x is not null
     and x <> v_m.id
     and not exists (select 1 from public.chat_room_members cm where cm.room_id = p_room_id and cm.member_id = x);

  if v_ids is null or array_length(v_ids, 1) < 1 then raise exception 'members_required'; end if;
  if array_length(v_ids, 1) > 50 then raise exception 'too_many_members'; end if;

  select count(*) into v_n from public.members m where m.id = any(v_ids);
  if v_n <> array_length(v_ids, 1) then raise exception 'peer_not_found'; end if;

  insert into public.chat_room_members(room_id, member_id)
  select p_room_id, u from unnest(v_ids) as u
  on conflict (room_id, member_id) do nothing;
  get diagnostics v_added = row_count;

  return jsonb_build_object(
    'added', v_added,
    'members', public.list_chat_room_members(p_token, p_room_id)
  );
end;
$$;

-- ------------------------------------------------------------
-- 10. leave_chat_room — 그룹 방 나가기 (HOUSE 공식 방 · DM · 1:1 방 나가기 불가)
-- ------------------------------------------------------------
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
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if v_room.kind = 'house' then raise exception 'house_room_locked'; end if;
  if v_room.kind <> 'group' then raise exception 'cannot_leave_room'; end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;

  delete from public.chat_room_members where room_id = p_room_id and member_id = v_m.id;
  get diagnostics v_left = row_count;

  if v_left > 0 and not exists (select 1 from public.chat_room_members where room_id = p_room_id) then
    delete from public.chat_rooms where id = p_room_id;
    return jsonb_build_object('ok', true, 'left', true, 'room_deleted', true);
  end if;
  return jsonb_build_object('ok', true, 'left', (v_left > 0), 'room_deleted', false);
end;
$$;

-- ------------------------------------------------------------
-- 11. list_my_chat_rooms — HOUSE(내 HOUSE · 회장단은 3개) + 그룹 + DM + 기존 방
--     HOUSE 공식 방은 항상 위에 고정 (ALPHA · DELTA · SIGMA 순)
-- ------------------------------------------------------------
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
        else 10 end as pin_rank,
        r.last_message_at,
        public.chat_room_json(r, v_m, false) as obj
        from public.chat_rooms r
       where (r.kind in ('post', 'event_board', 'dm', 'exec_inquiry')
              and (r.member_a_id = v_m.id or r.member_b_id = v_m.id))
          or (r.kind = 'house' and public.chat_can_access(r, v_m))
          or (r.kind = 'group'
              and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
    ) x;
  return v_out;
end;
$$;

-- ------------------------------------------------------------
-- 12. list_chat_messages — 접근 권한 서버 강제 (다른 HOUSE 방 → 403) · 읽음 처리
-- ------------------------------------------------------------
create or replace function public.list_chat_messages(
  p_token text,
  p_room_id uuid,
  p_after timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_room public.chat_rooms;
  v_msgs jsonb;
  v_desk_view boolean;
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;

  v_desk_view := (v_room.kind = 'exec_inquiry'
    and v_room.member_a_id <> v_m.id
    and coalesce(v_room.member_b_id, '00000000-0000-0000-0000-000000000000'::uuid) <> v_m.id
    and coalesce(v_m.role, 'member') = 'executive');

  insert into public.chat_reads(room_id, member_id, last_read_at)
  values (p_room_id, v_m.id, now())
  on conflict (room_id, member_id) do update set last_read_at = now();

  select coalesce(jsonb_agg(y.obj order by y.created_at asc), '[]'::jsonb) into v_msgs
    from (
      select z.created_at,
             jsonb_build_object(
               'id', z.id,
               'sender_is_exec_desk', z.sender_is_exec_desk,
               'sender_label', z.sender_label,
               'body', z.body,
               'created_at', z.created_at,
               'mine', (z.sender_id = v_m.id)
             ) as obj
        from (
          select m.id, m.sender_id, m.sender_is_exec_desk, m.sender_label, m.body, m.created_at
            from public.chat_messages m
           where m.room_id = p_room_id
             and (p_after is null or m.created_at > p_after)
           order by m.created_at desc
           limit 200
        ) z
    ) y;

  return jsonb_build_object(
    'room', public.chat_room_json(v_room, v_m, v_desk_view),
    'messages', v_msgs,
    'server_now', now()
  );
end;
$$;

-- ------------------------------------------------------------
-- 13. send_chat_message — HOUSE 방 접근권한 서버 강제 · 발신자 라벨 저장
-- ------------------------------------------------------------
create or replace function public.send_chat_message(
  p_token text,
  p_room_id uuid,
  p_body text
)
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
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;
  if length(v_body) < 1 then raise exception 'empty_message'; end if;
  if length(v_body) > 1000 then raise exception 'message_too_long'; end if;

  v_desk := (v_room.kind = 'exec_inquiry'
    and coalesce(v_m.role, 'member') = 'executive'
    and v_room.member_a_id <> v_m.id
    and coalesce(v_room.member_b_id, '00000000-0000-0000-0000-000000000000'::uuid) <> v_m.id);

  v_label := case when v_desk then 'HIDRA 임원진' else public.chat_member_label(v_m.id) end;

  insert into public.chat_messages(room_id, sender_id, sender_is_exec_desk, sender_label, body)
  values (p_room_id, v_m.id, v_desk, v_label, v_body)
  returning * into v_msg;

  update public.chat_rooms
     set last_message_text = left(v_body, 120),
         last_message_at = v_msg.created_at
   where id = p_room_id;

  insert into public.chat_reads(room_id, member_id, last_read_at)
  values (p_room_id, v_m.id, now())
  on conflict (room_id, member_id) do update set last_read_at = now();

  -- 인앱 알림 1건 (DM · 글 연결 1:1 · 임원진 문의 답장) — HOUSE · 그룹 방은 알림 대신 안 읽음 배지
  v_recipient := null;
  v_title := null;
  if v_room.kind = 'exec_inquiry' then
    if v_desk then v_recipient := v_room.member_a_id; v_title := 'HIDRA 임원진 새 메시지'; end if;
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
    'sender_label', v_msg.sender_label,
    'body', v_msg.body,
    'created_at', v_msg.created_at,
    'mine', true
  );
end;
$$;

-- ------------------------------------------------------------
-- 14. get_unread_chat_count — HOUSE(접근 가능한 방) · 그룹 · DM · 기존 방 합계
-- ------------------------------------------------------------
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
   where r.member_a_id = v_m.id
      or r.member_b_id = v_m.id
      or (r.kind = 'house' and public.chat_can_access(r, v_m))
      or (r.kind = 'group'
          and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id));
  return least(v_cnt, 2147483647)::integer;
end;
$$;

-- ------------------------------------------------------------
-- 15. 권한 (anon, authenticated 실행 허용 · 함수 내부에서 세션/권한 검증)
-- ------------------------------------------------------------
revoke all on function public.list_chattable_members(text, text) from public, anon, authenticated;
revoke all on function public.open_or_create_dm(text, uuid) from public, anon, authenticated;
revoke all on function public.create_group_chat(text, text, uuid[]) from public, anon, authenticated;
revoke all on function public.list_chat_room_members(text, uuid) from public, anon, authenticated;
revoke all on function public.add_chat_room_members(text, uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.leave_chat_room(text, uuid) from public, anon, authenticated;

grant execute on function public.list_chattable_members(text, text) to anon, authenticated;
grant execute on function public.open_or_create_dm(text, uuid) to anon, authenticated;
grant execute on function public.create_group_chat(text, text, uuid[]) to anon, authenticated;
grant execute on function public.list_chat_room_members(text, uuid) to anon, authenticated;
grant execute on function public.add_chat_room_members(text, uuid, uuid[]) to anon, authenticated;
grant execute on function public.leave_chat_room(text, uuid) to anon, authenticated;

-- 내부 헬퍼는 직접 호출 불가 유지 (SECURITY DEFINER RPC 내부에서만 사용)
revoke all on function public.chat_member_label(uuid) from public, anon, authenticated;
revoke all on function public.chat_room_member_count(public.chat_rooms) from public, anon, authenticated;
revoke all on function public.chat_member_card(public.members, public.members) from public, anon, authenticated;
revoke all on function public.chat_is_top(public.members) from public, anon, authenticated;
revoke all on function public.chat_role_badge(public.members) from public, anon, authenticated;
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;
revoke all on function public.chat_room_json(public.chat_rooms, public.members, boolean) from public, anon, authenticated;

commit;

-- PostgREST 스키마 캐시 새로고침
notify pgrst, 'reload schema';
