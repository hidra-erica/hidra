-- ============================================================
-- HIDRA Hub v2.3.7 · 익명 게시판 '익명 쪽지' 마이그레이션
-- (멱등 · idempotent — 여러 번 실행해도 안전 · 기존 데이터 보존)
-- ============================================================
-- 추가되는 것
--   1) public.anon_note_keys — 익명 글/댓글 ↔ 내부 member_id 매칭 키 (익명 쪽지 전용)
--        · RLS ON · 정책 0 · anon/authenticated 테이블 권한 0 (RPC 내부에서만 접근)
--        · 글 1건당 1개(post_id, comment_id is null) · 댓글 1건당 1개(comment_id)
--   2) chat_rooms 확장 — kind 'anon' · anon_post_id · anon_comment_id
--        · (anon_post_id, member_b_id) 유니크 (글 쪽지, anon_comment_id is null)
--        · (anon_comment_id, member_b_id) 유니크 (댓글 쪽지)
--        · member_a_id = 글·댓글 작성자(받는 사람) / member_b_id = 쪽지 보낸 사람 (DB 내부에만 존재)
--   3) 새 RPC
--        open_anon_note_room(p_token, p_post_id, p_comment_id default null)
--          — 로그인한 학회원만 · anon_note_keys 로 대상을 찾아 kind='anon' 방 생성/재사용
--          — 키 없음(이전 글) → note_unavailable · 본인 글 → self_note
--   4) 기존 RPC 확장
--        list_anon_posts / list_anon_comments  → jsonb + note_available · note_mine (본인 여부만)
--        create_anon_post / create_anon_comment → 작성자 매칭 키를 anon_note_keys 에 분리 저장
--        chat_can_access · chat_room_json · list_my_chat_rooms · list_chat_messages ·
--        send_chat_message · list_chat_room_members → kind='anon' 지원
--
-- 보안 원칙
--   · 익명 쪽지 방(kind='anon')의 JSON 응답에는 양쪽 모두 '익명'만 표시된다.
--     이름 · 학번 · 전공 · HOUSE · 전화번호 · member id · created_by(보낸 사람) 는 0건.
--   · 임원진(require_executive) RPC(admin_list_inquiry_chats = exec_inquiry 전용)은
--     kind='anon' 방을 절대 조회하지 못하며, anon_note_keys 테이블도 열람할 수 없다.
--   · chat_can_access(kind='anon') 는 방의 두 당사자(member_a_id / member_b_id)만 true.
--   · 반환 JSON 에 phone · student_id(전체 학번) · password_hash · 세션 토큰을 넣지 않는다.
--   · 웹 푸시(Edge Function · VAPID) · 디스코드 초대 링크 · 기존 보호 데이터는 건드리지 않는다.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. anon_note_keys — 내부 매칭 키 테이블 (RLS ON · 정책 0 · 권한 0)
-- ------------------------------------------------------------
create table if not exists public.anon_note_keys (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.anon_posts(id) on delete cascade,
  comment_id uuid references public.anon_comments(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists anon_note_keys_post_uidx
  on public.anon_note_keys(post_id) where comment_id is null;
create unique index if not exists anon_note_keys_comment_uidx
  on public.anon_note_keys(comment_id) where comment_id is not null;
create index if not exists anon_note_keys_member_idx
  on public.anon_note_keys(member_id);

alter table public.anon_note_keys enable row level security;
revoke all on table public.anon_note_keys from public, anon, authenticated;
-- 정책은 만들지 않는다 (0개) — SECURITY DEFINER RPC 로만 접근

-- ------------------------------------------------------------
-- 2. chat_rooms — kind 'anon' 확장
-- ------------------------------------------------------------
alter table public.chat_rooms add column if not exists anon_post_id uuid;
alter table public.chat_rooms add column if not exists anon_comment_id uuid;

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_anon_post_id_fkey') then
    alter table public.chat_rooms
      add constraint chat_rooms_anon_post_id_fkey
      foreign key (anon_post_id) references public.anon_posts(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_anon_comment_id_fkey') then
    alter table public.chat_rooms
      add constraint chat_rooms_anon_comment_id_fkey
      foreign key (anon_comment_id) references public.anon_comments(id) on delete cascade;
  end if;
end $$;

alter table public.chat_rooms drop constraint if exists chat_rooms_kind_check;
alter table public.chat_rooms
  add constraint chat_rooms_kind_check
  check (kind in ('post', 'event_board', 'exec_inquiry', 'house', 'group', 'dm', 'meal', 'anon'));

alter table public.chat_rooms drop constraint if exists chat_rooms_kind_peer_chk;
alter table public.chat_rooms
  add constraint chat_rooms_kind_peer_chk check (
    (kind = 'exec_inquiry' and member_a_id is not null and member_b_id is null)
    or (kind in ('post', 'event_board', 'dm') and member_a_id is not null and member_b_id is not null)
    or (kind = 'house' and house is not null and title <> '' and member_a_id is null and member_b_id is null)
    or (kind = 'group' and title <> '' and member_a_id is null and member_b_id is null and created_by is not null)
    or (kind = 'meal' and meal_date is not null and cafeteria_name is not null and cafeteria_name <> ''
        and meal_slot in ('아침', '점심', '저녁') and expires_at is not null
        and member_a_id is null and member_b_id is null)
    or (kind = 'anon' and member_a_id is not null and member_b_id is not null
        and member_a_id <> member_b_id and anon_post_id is not null)
  );

create unique index if not exists chat_rooms_anon_post_uidx
  on public.chat_rooms(anon_post_id, member_b_id) where kind = 'anon' and anon_comment_id is null;
create unique index if not exists chat_rooms_anon_comment_uidx
  on public.chat_rooms(anon_comment_id, member_b_id) where kind = 'anon' and anon_comment_id is not null;
create index if not exists chat_rooms_anon_post_idx
  on public.chat_rooms(anon_post_id) where kind = 'anon';

-- ------------------------------------------------------------
-- 3. create_anon_post · create_anon_comment — 매칭 키 분리 저장
-- ------------------------------------------------------------
create or replace function public.create_anon_post(p_token text, p_category text, p_title text, p_body text, p_is_anonymous boolean default true)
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

  -- v2.3.7 — 익명 쪽지 연결용 내부 매칭 키 (비공개 테이블 · API 비노출)
  insert into public.anon_note_keys(post_id, comment_id, member_id)
  values (v_post.id, null, v_m.id)
  on conflict do nothing;

  return v_post;
end;
$$;

create or replace function public.create_anon_comment(p_token text, p_post_id uuid, p_body text, p_is_anonymous boolean default true)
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

  -- v2.3.7 — 댓글 작성자 매칭 키 (비공개 테이블)
  insert into public.anon_note_keys(post_id, comment_id, member_id)
  values (p_post_id, v_c.id, v_m.id)
  on conflict do nothing;

  return v_c;
end;
$$;

-- ------------------------------------------------------------
-- 4. list_anon_posts · list_anon_comments — jsonb + note_available · note_mine
--    (note_mine 은 요청자 본인 여부만 — 다른 사람에게는 절대 노출되지 않음)
-- ------------------------------------------------------------
drop function if exists public.list_anon_posts(text);
create function public.list_anon_posts(p_token text)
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
           'id', p.id,
           'category', p.category,
           'title', p.title,
           'body', p.body,
           'auto_tag', p.auto_tag,
           'display_name', p.display_name,
           'is_anonymous', p.is_anonymous,
           'likes', p.likes,
           'comment_count', p.comment_count,
           'is_sample', p.is_sample,
           'created_at', p.created_at,
           'note_available', exists (select 1 from public.anon_note_keys k where k.post_id = p.id and k.comment_id is null),
           'note_mine', exists (select 1 from public.anon_note_keys k where k.post_id = p.id and k.comment_id is null and k.member_id = v_m.id)
         ) order by p.created_at desc), '[]'::jsonb)
    into v_out
    from public.anon_posts p;
  return v_out;
end;
$$;

drop function if exists public.list_anon_comments(text, uuid);
create function public.list_anon_comments(p_token text, p_post_id uuid)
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
           'id', c.id,
           'post_id', c.post_id,
           'body', c.body,
           'auto_tag', c.auto_tag,
           'display_name', c.display_name,
           'is_anonymous', c.is_anonymous,
           'is_sample', c.is_sample,
           'created_at', c.created_at,
           'note_available', exists (select 1 from public.anon_note_keys k where k.comment_id = c.id),
           'note_mine', exists (select 1 from public.anon_note_keys k where k.comment_id = c.id and k.member_id = v_m.id)
         ) order by c.created_at asc), '[]'::jsonb)
    into v_out
    from public.anon_comments c
   where c.post_id = p_post_id;
  return v_out;
end;
$$;

-- ------------------------------------------------------------
-- 5. open_anon_note_room — 익명 쪽지 방 생성/재사용 (로그인한 학회원만)
--    · 대상: 글쓴이(p_comment_id null) 또는 댓글 작성자(p_comment_id)
--    · 방: kind='anon' · member_a_id = 받는 사람(작성자) / member_b_id = 보낸 사람
--    · 응답: chat_room_json (양쪽 '익명' · member id/이름/학번 0건)
-- ------------------------------------------------------------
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

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- ------------------------------------------------------------
-- 6. chat_can_access · chat_room_json — kind 'anon' 지원
-- ------------------------------------------------------------
create or replace function public.chat_can_access(p_room public.chat_rooms, p_member public.members)
returns boolean
language sql
stable security definer
set search_path = public, extensions
as $$
  select coalesce(case
    when p_room is null or p_member is null then false
    when p_room.kind in ('post', 'event_board', 'dm', 'anon') then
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
    when p_room.kind = 'meal' then
      coalesce(p_room.expires_at, 'epoch'::timestamptz) > now()
      and exists (
        select 1 from public.chat_room_members cm
         where cm.room_id = p_room.id and cm.member_id = p_member.id
      )
    else false
  end, false);
$$;

create or replace function public.chat_room_json(p_room public.chat_rooms, p_viewer public.members, p_desk_view boolean)
returns jsonb
language sql
stable security definer
set search_path = public, extensions
as $$
  select jsonb_build_object(
    'id', p_room.id,
    'kind', p_room.kind,
    'house', p_room.house,
    'title', p_room.title,
    'ref_id', p_room.ref_id,
    'ref_title', p_room.ref_title,
    'created_by', case when p_room.kind = 'anon' then null else p_room.created_by end,
    'last_message_text', p_room.last_message_text,
    'last_message_at', p_room.last_message_at,
    'created_at', p_room.created_at,
    'meal_date', p_room.meal_date,
    'cafeteria_name', p_room.cafeteria_name,
    'meal_slot', p_room.meal_slot,
    'expires_at', p_room.expires_at,
    'expired', coalesce(p_room.kind = 'meal' and p_room.expires_at is not null and p_room.expires_at <= now(), false),
    'member_count', public.chat_room_member_count(p_room),
    'peer_label', case
      when p_room.kind = 'house' then coalesce(nullif(p_room.title, ''), coalesce(p_room.house, '') || ' 공식 단톡방')
      when p_room.kind = 'group' then coalesce(nullif(p_room.title, ''), '그룹 채팅')
      when p_room.kind = 'meal' then coalesce(nullif(p_room.title, ''),
        coalesce(p_room.cafeteria_name, '') || ' ' || coalesce(p_room.meal_slot, '') || ' 같이먹어요')
      when p_room.kind = 'anon' then '익명'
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

-- ------------------------------------------------------------
-- 7. list_my_chat_rooms · list_chat_messages · send_chat_message · list_chat_room_members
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
        when r.kind = 'meal' then 4
        else 10 end as pin_rank,
        r.last_message_at,
        public.chat_room_json(r, v_m, false) as obj
        from public.chat_rooms r
       where (r.kind in ('post', 'event_board', 'dm', 'exec_inquiry', 'anon')
              and (r.member_a_id = v_m.id or r.member_b_id = v_m.id))
          or (r.kind = 'house' and public.chat_can_access(r, v_m))
          or (r.kind = 'group'
              and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
          or (r.kind = 'meal' and r.expires_at > now()
              and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
    ) x;
  return v_out;
end;
$$;

create or replace function public.list_chat_messages(p_token text, p_room_id uuid, p_after timestamptz default null)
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
  if v_room.kind = 'meal' and coalesce(v_room.expires_at, 'epoch'::timestamptz) <= now() then
    raise exception 'meal_room_expired';
  end if;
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
               'sender_label', case when v_room.kind = 'anon' then '익명' else z.sender_label end,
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
  if v_room.kind = 'meal' and coalesce(v_room.expires_at, 'epoch'::timestamptz) <= now() then
    raise exception 'meal_room_expired';
  end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '0L000';
  end if;

  if v_room.kind = 'anon' then
    -- 익명 쪽지방: 상대는 항상 '익명' 하나로만 표시 (id · 이름 · 학번 · HOUSE 0건)
    return jsonb_build_array(
      jsonb_build_object('id', null, 'label', '익명', 'house', '', 'role_badge', '', 'year_tag', '', 'is_me', false)
    );
  elsif v_room.kind = 'house' then
    select coalesce(jsonb_agg(public.chat_member_card(m, v_m) order by (m.id = v_m.id) desc, m.student_id nulls last, m.name), '[]'::jsonb)
      into v_out
      from public.members m
     where m.house = v_room.house;
  elsif v_room.kind = 'group' or v_room.kind = 'meal' then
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
-- 8. 권한
-- ------------------------------------------------------------
revoke all on function public.list_anon_posts(text) from public, anon, authenticated;
grant execute on function public.list_anon_posts(text) to anon, authenticated;
revoke all on function public.list_anon_comments(text, uuid) from public, anon, authenticated;
grant execute on function public.list_anon_comments(text, uuid) to anon, authenticated;

revoke all on function public.create_anon_post(text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.create_anon_post(text, text, text, text, boolean) to anon, authenticated;
revoke all on function public.create_anon_comment(text, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.create_anon_comment(text, uuid, text, boolean) to anon, authenticated;

revoke all on function public.open_anon_note_room(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.open_anon_note_room(text, uuid, uuid) to anon, authenticated;

-- 기존 공개 RPC 재확인 (create or replace 로 권한이 유지되지만 명시적으로 다시 확정)
grant execute on function public.list_my_chat_rooms(text) to anon, authenticated;
grant execute on function public.list_chat_messages(text, uuid, timestamptz) to anon, authenticated;
grant execute on function public.send_chat_message(text, uuid, text) to anon, authenticated;
grant execute on function public.list_chat_room_members(text, uuid) to anon, authenticated;

-- 내부 헬퍼 직접 호출 불가 유지
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;
revoke all on function public.chat_room_member_count(public.chat_rooms) from public, anon, authenticated;
revoke all on function public.chat_room_json(public.chat_rooms, public.members, boolean) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';
