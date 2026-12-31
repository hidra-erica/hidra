-- ============================================================
-- HIDRA Hub v2.3.0 · 1:1 인앱 채팅 마이그레이션 (멱등 · idempotent)
-- ============================================================
-- 대상: 운영 중인 HIDRA Hub Supabase DB (v2.0~v2.2 스키마 + 데이터 보존)
-- 성격: 여러 번 실행해도 안전합니다. 기존 행을 삭제·덮어쓰지 않습니다.
--
-- 추가되는 테이블 (전부 RLS ON · anon/authenticated/public 직접 접근 0)
--   · chat_rooms    : 1:1 채팅방 (post / event_board / exec_inquiry)
--   · chat_messages : 채팅 메시지 (텍스트 전용 · 1~1,000자)
--   · chat_reads    : 방별 마지막 읽은 시각 (안 읽음 계산)
--
-- 변경되는 것
--   · notifications.kind CHECK 에 'chat' 추가 (기존 application/reset/system 유지)
--   · create_event_board_post : 연락 수단을 "선택(비공개 참고 메모)"으로 완화
--       (contact_value 가 비어 있으면 event_board_contacts 행을 만들지 않음)
--
-- 새 RPC (anon, authenticated 실행 허용 · 함수 내부에서 세션/권한 검증)
--   · open_or_create_chat_room(p_token, p_kind, p_ref_id, p_peer_member_id, p_ref_title)
--   · list_my_chat_rooms(p_token)
--   · list_chat_messages(p_token, p_room_id, p_after)
--   · send_chat_message(p_token, p_room_id, p_body)
--   · get_unread_chat_count(p_token)
--   · admin_list_inquiry_chats(p_token)        -- require_executive
--   · list_post_owners(p_token)               -- 조원 찾기 글 작성자(member uuid) 매핑
--
-- 보안 원칙
--   · 반환 JSON 에 phone · student_id(전체 학번) 를 절대 넣지 않습니다.
--     표시명은 `{YY}학번 {이름}` 또는 `HIDRA 임원진` 만 사용합니다.
--   · 익명 게시판(anon_posts / anon_comments) 과는 연결하지 않습니다.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. 테이블 3종 (멱등)
-- ------------------------------------------------------------
create table if not exists public.chat_rooms (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('post', 'event_board', 'exec_inquiry')),
  ref_id text,
  ref_title text not null default '',
  member_a_id uuid not null references public.members(id) on delete cascade,
  member_b_id uuid references public.members(id) on delete cascade,
  last_message_text text not null default '',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_kind_peer_chk'
  ) then
    alter table public.chat_rooms
      add constraint chat_rooms_kind_peer_chk check (
        (kind = 'exec_inquiry' and member_b_id is null)
        or (kind in ('post', 'event_board') and member_b_id is not null)
      );
  end if;
end $$;

create index if not exists chat_rooms_member_a_idx on public.chat_rooms(member_a_id, last_message_at desc);
create index if not exists chat_rooms_member_b_idx on public.chat_rooms(member_b_id, last_message_at desc);
create index if not exists chat_rooms_kind_idx     on public.chat_rooms(kind, last_message_at desc);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null references public.members(id) on delete cascade,
  sender_is_exec_desk boolean not null default false,
  sender_label text not null default '',
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_room_created_idx on public.chat_messages(room_id, created_at asc);

create table if not exists public.chat_reads (
  room_id uuid not null references public.chat_rooms(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (room_id, member_id)
);

-- ------------------------------------------------------------
-- 2. RLS · 직접 접근 전면 차단
-- ------------------------------------------------------------
alter table public.chat_rooms    enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_reads    enable row level security;

revoke all on public.chat_rooms    from public, anon, authenticated;
revoke all on public.chat_messages from public, anon, authenticated;
revoke all on public.chat_reads    from public, anon, authenticated;

-- ------------------------------------------------------------
-- 3. notifications.kind CHECK 에 'chat' 추가
-- ------------------------------------------------------------
do $$
declare
  v_con record;
begin
  for v_con in
    select con.conname
      from pg_constraint con
     where con.conrelid = 'public.notifications'::regclass
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%kind%'
  loop
    execute format('alter table public.notifications drop constraint %I', v_con.conname);
  end loop;
end $$;
alter table public.notifications
  add constraint notifications_kind_check
  check (kind in ('application', 'reset', 'system', 'chat'));

-- ------------------------------------------------------------
-- 4. 내부 헬퍼 (RPC 로 직접 노출하지 않음)
-- ------------------------------------------------------------
-- 표시명: `{YY}학번 {이름}` (학번 앞 두 자리만 · 전체 학번/전화번호 미포함)
create or replace function public.chat_member_label(p_member_id uuid)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select case
    when m.id is null then '학회원'
    else coalesce(
      nullif(public.member_year_tag(m.student_id), '') ||
      case when coalesce(public.member_year_tag(m.student_id), '') <> '' then ' ' else '' end ||
      coalesce(nullif(btrim(m.name), ''), '학회원'),
      '학회원')
  end
  from (select 1) one_row
  left join public.members m on m.id = p_member_id;
$$;
revoke all on function public.chat_member_label(uuid) from public, anon, authenticated;

-- 방 접근 권한: 당사자(member_a / member_b) 또는 exec_inquiry 문의방의 임원진
create or replace function public.chat_can_access(p_room public.chat_rooms, p_member public.members)
returns boolean
language sql
immutable
as $$
  select coalesce(
    p_room.member_a_id = p_member.id
    or p_room.member_b_id = p_member.id
    or (p_room.kind = 'exec_inquiry' and coalesce(p_member.role, 'member') = 'executive'),
    false);
$$;
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;

-- 방 요약 JSON (전화번호·전체 학번 절대 미포함)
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
    'ref_id', p_room.ref_id,
    'ref_title', p_room.ref_title,
    'last_message_text', p_room.last_message_text,
    'last_message_at', p_room.last_message_at,
    'created_at', p_room.created_at,
    'peer_label', case
      when p_desk_view then public.chat_member_label(p_room.member_a_id)
      when p_room.kind = 'exec_inquiry' then 'HIDRA 임원진'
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
-- 5. open_or_create_chat_room
--    · post / event_board : p_peer_member_id 필수 · 실제 글 작성자와 일치해야 함 · 본인 금지
--    · exec_inquiry       : 회원별 활성 문의방 1개 재사용 (제목은 최신 내용으로 갱신)
-- ------------------------------------------------------------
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

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- ------------------------------------------------------------
-- 6. list_my_chat_rooms — 내가 당사자인 방만 (최근 메시지 순) + unread_count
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
  select coalesce(jsonb_agg(x.obj order by x.last_message_at desc), '[]'::jsonb) into v_out
    from (
      select r.last_message_at, public.chat_room_json(r, v_m, false) as obj
        from public.chat_rooms r
       where r.member_a_id = v_m.id or r.member_b_id = v_m.id
    ) x;
  return v_out;
end;
$$;

-- ------------------------------------------------------------
-- 7. list_chat_messages — 당사자 또는 (exec_inquiry 한정) 임원진만 · 읽음 처리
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
    raise exception 'forbidden' using errcode = '42501';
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
-- 8. send_chat_message — 1~1,000자 · 방 요약 갱신 · 읽음 처리 · 상대 알림 1건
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
begin
  v_m := public.member_from_token(p_token);
  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if not public.chat_can_access(v_room, v_m) then
    raise exception 'forbidden' using errcode = '42501';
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

  -- 상대방에게 인앱 알림 1건 (임원진 문의방에서 회원이 보낸 경우는 공용 데스크라 생략)
  if v_desk then
    v_recipient := v_room.member_a_id;
  elsif v_room.member_a_id = v_m.id then
    v_recipient := v_room.member_b_id;
  else
    v_recipient := v_room.member_a_id;
  end if;

  if v_recipient is not null and v_recipient <> v_m.id then
    insert into public.notifications(recipient_member_id, kind, title, body, is_read)
    values (
      v_recipient,
      'chat',
      case when v_desk then 'HIDRA 임원진 새 메시지' else '새 1:1 채팅 메시지' end,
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
-- 9. get_unread_chat_count — 내가 당사자인 방들의 안 읽은 메시지 합계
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
   where r.member_a_id = v_m.id or r.member_b_id = v_m.id;
  return least(v_cnt, 2147483647)::integer;
end;
$$;

-- ------------------------------------------------------------
-- 10. admin_list_inquiry_chats — 임원진 전용 (require_executive)
--     exec_inquiry 방 전체 · 학회원 표시명 `{YY}학번 {이름}` · 임원진 기준 unread
-- ------------------------------------------------------------
create or replace function public.admin_list_inquiry_chats(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_exec public.members;
  v_out jsonb;
begin
  v_exec := public.require_executive(p_token);
  select coalesce(jsonb_agg(x.obj order by x.last_message_at desc), '[]'::jsonb) into v_out
    from (
      select r.last_message_at, public.chat_room_json(r, v_exec, true) as obj
        from public.chat_rooms r
       where r.kind = 'exec_inquiry'
    ) x;
  return v_out;
end;
$$;

-- ------------------------------------------------------------
-- 11. list_post_owners — 로그인한 학회원에게 조원 찾기 글 작성자(member uuid)만 매핑
-- ------------------------------------------------------------
create or replace function public.list_post_owners(p_token text)
returns table(post_id uuid, owner_member_id uuid)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
begin
  v_m := public.member_from_token(p_token);
  return query
    select o.post_id, o.owner_member_id
      from public.post_owners o
     where o.owner_member_id is not null;
end;
$$;

-- ------------------------------------------------------------
-- 12. create_event_board_post — 연락 수단 "선택(비공개 참고 메모)" 으로 완화
--     (비어 있으면 event_board_contacts 행 없음 · 나머지 검증/응답은 기존과 동일)
-- ------------------------------------------------------------
create or replace function public.create_event_board_post(
  p_token text,
  p_tag text,
  p_title text,
  p_body text,
  p_contact_type text,
  p_contact_value text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_p public.event_board_posts;
  v_type text := coalesce(nullif(btrim(coalesce(p_contact_type, '')), ''), '기타');
  v_value text := left(btrim(coalesce(p_contact_value, '')), 120);
  v_year text := null;
  v_has_contact boolean := false;
begin
  v_m := public.member_from_token(p_token);
  v_year := public.member_year_tag(v_m.student_id);
  if p_tag is null or p_tag not in ('족보·자료', '밥약', '자유·나눔', '기타') then raise exception 'invalid_tag'; end if;
  if p_title is null or length(btrim(p_title)) < 2 then raise exception 'invalid_title'; end if;
  if length(btrim(coalesce(p_body, ''))) > 1500 then raise exception 'body_too_long'; end if;

  v_has_contact := (v_value <> '');
  if v_has_contact then
    if v_type not in ('오픈카톡', '카톡 ID', '전화번호', '인스타', '기타') then raise exception 'invalid_contact_type'; end if;
    if length(v_value) < 2 then raise exception 'invalid_contact'; end if;
  end if;

  insert into public.event_board_posts(tag, title, body, author_name, author_year, author_member_id, status, is_sample)
  values (p_tag, left(btrim(p_title), 80), btrim(coalesce(p_body, '')), left(v_m.name, 20), v_year, v_m.id, 'open', false)
  returning * into v_p;

  if v_has_contact then
    insert into public.event_board_contacts(post_id, contact_type, contact_value)
    values (v_p.id, v_type, v_value)
    on conflict (post_id) do update set contact_type = excluded.contact_type, contact_value = excluded.contact_value;
  end if;

  return jsonb_build_object('id', v_p.id, 'tag', v_p.tag, 'title', v_p.title, 'status', v_p.status,
                            'author_name', v_p.author_name, 'author_year', coalesce(v_p.author_year, ''),
                            'created_at', v_p.created_at);
end;
$$;

-- ------------------------------------------------------------
-- 13. 권한 (anon, authenticated 실행 허용 · 내부에서 세션/권한 검증)
-- ------------------------------------------------------------
revoke all on function public.open_or_create_chat_room(text, text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.list_my_chat_rooms(text) from public, anon, authenticated;
revoke all on function public.list_chat_messages(text, uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.send_chat_message(text, uuid, text) from public, anon, authenticated;
revoke all on function public.get_unread_chat_count(text) from public, anon, authenticated;
revoke all on function public.admin_list_inquiry_chats(text) from public, anon, authenticated;
revoke all on function public.list_post_owners(text) from public, anon, authenticated;
revoke all on function public.create_event_board_post(text, text, text, text, text, text) from public, anon, authenticated;

grant execute on function public.open_or_create_chat_room(text, text, text, uuid, text) to anon, authenticated;
grant execute on function public.list_my_chat_rooms(text) to anon, authenticated;
grant execute on function public.list_chat_messages(text, uuid, timestamptz) to anon, authenticated;
grant execute on function public.send_chat_message(text, uuid, text) to anon, authenticated;
grant execute on function public.get_unread_chat_count(text) to anon, authenticated;
grant execute on function public.admin_list_inquiry_chats(text) to anon, authenticated;
grant execute on function public.list_post_owners(text) to anon, authenticated;
grant execute on function public.create_event_board_post(text, text, text, text, text, text) to anon, authenticated;

commit;

-- PostgREST 스키마 캐시 새로고침
notify pgrst, 'reload schema';
