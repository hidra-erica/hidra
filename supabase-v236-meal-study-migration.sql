-- ============================================================
-- HIDRA Hub v2.3.6 · 같이먹어요!(하루 소멸 밥약 채팅방) · 이달의 디공왕(공부 시간 순위표) 마이그레이션
-- (멱등 · idempotent — 여러 번 실행해도 안전 · 기존 데이터 보존)
-- ============================================================
-- 추가되는 것
--   1) members.discord_username  — 본인 디스코드 닉네임 연결 (대소문자 무시 매칭)
--   2) chat_rooms 확장            — kind 'meal' · meal_date · cafeteria_name · meal_slot · expires_at
--        · (meal_date, cafeteria_name, meal_slot) 유니크 (kind='meal' 부분 인덱스)
--        · expires_at <= now() 인 방은 모든 RPC 에서 제외/만료 차단
--   3) 새 RPC
--        get_meal_room_counts(p_meal_date date default null)          — anon 허용 · PII 0건 (식당·끼니·인원수만)
--        open_or_create_meal_chat(p_token, p_cafeteria_name, p_meal_slot) — 오늘 방 생성/재사용 + 자동 참여
--        get_study_leaderboard(p_period text default 'month')         — anon 허용 · 주/달/학기 순위 (연결 회원은 {YY}학번 이름 · HOUSE)
--        set_my_discord_username(p_token, p_username)                 — 본인 닉네임 저장 (빈 값 = 연결 해제)
--        discord_study_collect_request() / discord_study_collect_process() — pg_cron + pg_net 5분 자동 수집 (내부용 · 실행 권한 없음)
--   4) 기존 RPC 확장 : chat_can_access · chat_room_member_count · chat_room_json · member_public_json ·
--                     list_my_chat_rooms · list_chat_messages · send_chat_message · list_chat_room_members ·
--                     leave_chat_room · get_unread_chat_count  (kind='meal' 지원 · 만료 차단 · 밥약 방 나가기 허용)
--   5) discord_study_samples 테이블 — 5분 버킷(duration_sec 300) 단위 실제 음성 채널(channel_id) 참가자만 적립
--        · RLS ON · 정책 0 · anon/authenticated 직접 접근 0
--   6) pg_cron + pg_net — 5분마다 Discord 공개 위젯(widget.json)을 Supabase 내부에서 직접 읽어 자동 집계 (0원 · 봇 없음)
--
-- 보안 원칙
--   · 반환 JSON 에 phone · student_id(전체 학번) · password_hash · 세션 토큰을 절대 넣지 않습니다.
--   · 모든 새 테이블은 RLS ON + 정책 0 + anon/authenticated 권한 회수.
--   · 웹 푸시(Edge Function · VAPID) 는 건드리지 않습니다.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. members.discord_username
-- ------------------------------------------------------------
alter table public.members add column if not exists discord_username text;
do $$
begin
  if exists (select 1 from pg_constraint where conrelid = 'public.members'::regclass and conname = 'members_discord_username_len_chk') then
    alter table public.members drop constraint members_discord_username_len_chk;
  end if;
end $$;
alter table public.members
  add constraint members_discord_username_len_chk
  check (discord_username is null or (length(btrim(discord_username)) between 1 and 40));
create index if not exists members_discord_username_idx on public.members (lower(btrim(discord_username)));

-- ------------------------------------------------------------
-- 2. chat_rooms — 밥약 방 확장
-- ------------------------------------------------------------
alter table public.chat_rooms add column if not exists meal_date date;
alter table public.chat_rooms add column if not exists cafeteria_name text;
alter table public.chat_rooms add column if not exists meal_slot text;
alter table public.chat_rooms add column if not exists expires_at timestamptz;

do $$
begin
  if exists (select 1 from pg_constraint where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_kind_check') then
    alter table public.chat_rooms drop constraint chat_rooms_kind_check;
  end if;
  if exists (select 1 from pg_constraint where conrelid = 'public.chat_rooms'::regclass and conname = 'chat_rooms_kind_peer_chk') then
    alter table public.chat_rooms drop constraint chat_rooms_kind_peer_chk;
  end if;
end $$;

alter table public.chat_rooms
  add constraint chat_rooms_kind_check
  check (kind in ('post', 'event_board', 'exec_inquiry', 'house', 'group', 'dm', 'meal'));

alter table public.chat_rooms
  add constraint chat_rooms_kind_peer_chk check (
    (kind = 'exec_inquiry' and member_a_id is not null and member_b_id is null)
    or (kind in ('post', 'event_board', 'dm') and member_a_id is not null and member_b_id is not null)
    or (kind = 'house' and house is not null and title <> '' and member_a_id is null and member_b_id is null)
    or (kind = 'group' and title <> '' and member_a_id is null and member_b_id is null and created_by is not null)
    or (kind = 'meal' and meal_date is not null and cafeteria_name is not null and cafeteria_name <> ''
        and meal_slot in ('아침', '점심', '저녁') and expires_at is not null
        and member_a_id is null and member_b_id is null)
  );

create unique index if not exists chat_rooms_meal_uidx
  on public.chat_rooms(meal_date, cafeteria_name, meal_slot) where kind = 'meal';
create index if not exists chat_rooms_meal_expires_idx
  on public.chat_rooms(expires_at) where kind = 'meal';

-- ------------------------------------------------------------
-- 3. discord_study_samples — 5분 단위 공부 시간 샘플 (실제 음성 채널 참가자만)
-- ------------------------------------------------------------
create table if not exists public.discord_study_samples (
  discord_user_id text not null,
  discord_name text not null default '',
  channel_id text not null default '',
  channel_name text not null default '',
  sample_bucket timestamptz not null,
  sampled_at timestamptz not null default now(),
  duration_sec integer not null default 300 check (duration_sec > 0 and duration_sec <= 3600),
  primary key (discord_user_id, sample_bucket)
);
create index if not exists discord_study_samples_sampled_idx on public.discord_study_samples(sampled_at desc);
create index if not exists discord_study_samples_bucket_idx on public.discord_study_samples(sample_bucket);

alter table public.discord_study_samples enable row level security;
revoke all on public.discord_study_samples from public, anon, authenticated;

-- ------------------------------------------------------------
-- 4. 내부 헬퍼 갱신
-- ------------------------------------------------------------

-- 4-1) member_public_json — discord_username 추가 (본인 세션 응답에만)
--      ⚠️ 기존 필드(is_owner · exec_tier · sticker_slots 포함)를 절대 빠뜨리지 않는다! (v2.3.6 회귀 방지)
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
    'exec_tier', coalesce(m.exec_tier, 'staff'),
    'is_owner', coalesce(m.is_owner, false),
    'sticker_slots', coalesce(m.sticker_slots, '{}'::integer[]),
    'show_phone', m.show_phone,
    'created_at', m.created_at,
    'discord_username', coalesce(m.discord_username, '')
  ) || case when include_phone then jsonb_build_object('phone', m.phone) else '{}'::jsonb end;
$$;
revoke all on function public.member_public_json(public.members, boolean) from public, anon, authenticated;

-- 4-2) chat_can_access — meal 은 참여자 + 만료 전만 허용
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
    when p_room.kind = 'meal' then
      coalesce(p_room.expires_at, 'epoch'::timestamptz) > now()
      and exists (
        select 1 from public.chat_room_members cm
         where cm.room_id = p_room.id and cm.member_id = p_member.id
      )
    else false
  end, false);
$$;
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;

-- 4-3) chat_room_member_count — meal 은 참여 인원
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
    when 'meal' then (select count(*) from public.chat_room_members cm where cm.room_id = p_room.id)::integer
    when 'exec_inquiry' then (1 + (select count(*) from public.members m where coalesce(m.role, 'member') = 'executive'))::integer
    else 2
  end;
$$;
revoke all on function public.chat_room_member_count(public.chat_rooms) from public, anon, authenticated;

-- 4-4) chat_room_json — meal 필드(meal_date · cafeteria_name · meal_slot · expires_at · expired) 추가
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
-- 5. 밥약 채팅방 RPC
-- ------------------------------------------------------------

-- 5-1) get_meal_room_counts — anon 허용 · 오늘(KST) 밥약 방별 참여 인원만 (PII 0건)
create or replace function public.get_meal_room_counts(p_meal_date date default null)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'cafeteria_name', r.cafeteria_name,
           'meal_slot', r.meal_slot,
           'member_count', (select count(*) from public.chat_room_members cm where cm.room_id = r.id)::integer
         ) order by r.cafeteria_name, r.meal_slot), '[]'::jsonb)
    from public.chat_rooms r
   where r.kind = 'meal'
     and r.expires_at > now()
     and r.meal_date = coalesce(p_meal_date, (now() at time zone 'Asia/Seoul')::date);
$$;

-- 5-2) open_or_create_meal_chat — 오늘(KST) 방 생성/재사용 + 호출자 자동 참여
create or replace function public.open_or_create_meal_chat(
  p_token text,
  p_cafeteria_name text,
  p_meal_slot text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_caf text := btrim(coalesce(p_cafeteria_name, ''));
  v_slot text := btrim(coalesce(p_meal_slot, ''));
  v_today date := (now() at time zone 'Asia/Seoul')::date;
  v_expires timestamptz := ((v_today + 1)::timestamp at time zone 'Asia/Seoul');
  v_room public.chat_rooms;
  v_title text;
begin
  v_m := public.member_from_token(p_token);
  if v_caf = '' or length(v_caf) > 60 then raise exception 'invalid_cafeteria'; end if;
  if v_slot not in ('아침', '점심', '저녁') then raise exception 'invalid_meal_slot'; end if;

  -- 오래된 만료 밥약 방 가볍게 청소 (3일 지난 것만 · FK cascade 로 참여자·메시지·읽음도 함께 정리)
  delete from public.chat_rooms
   where kind = 'meal' and expires_at < now() - interval '3 days';

  v_title := v_caf || ' ' || v_slot || ' 같이먹어요';

  select * into v_room from public.chat_rooms r
   where r.kind = 'meal' and r.meal_date = v_today
     and r.cafeteria_name = v_caf and r.meal_slot = v_slot;

  -- 오늘 방이 있는데 만료 시각이 지났으면(드물게) 오늘 자정으로 되살림
  if found and v_room.expires_at <= now() then
    update public.chat_rooms set expires_at = v_expires where id = v_room.id returning * into v_room;
  end if;

  if not found then
    begin
      insert into public.chat_rooms(
        kind, ref_id, ref_title, member_a_id, member_b_id, title, created_by,
        meal_date, cafeteria_name, meal_slot, expires_at,
        last_message_text, last_message_at, created_at
      ) values (
        'meal', null, v_title, null, null, v_title, v_m.id,
        v_today, v_caf, v_slot, v_expires,
        '', now(), now()
      ) returning * into v_room;
    exception when unique_violation then
      select * into v_room from public.chat_rooms r
       where r.kind = 'meal' and r.meal_date = v_today
         and r.cafeteria_name = v_caf and r.meal_slot = v_slot;
    end;
  end if;

  insert into public.chat_room_members(room_id, member_id)
  values (v_room.id, v_m.id)
  on conflict (room_id, member_id) do nothing;

  select * into v_room from public.chat_rooms where id = v_room.id;
  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- 5-3) list_my_chat_rooms — 밥약 방(참여 중 · 만료 전) 포함 · 만료된 밥약 방 제외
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
       where (r.kind in ('post', 'event_board', 'dm', 'exec_inquiry')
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

-- 5-4) list_chat_messages — 만료된 밥약 방 차단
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

-- 5-5) send_chat_message — 만료된 밥약 방 차단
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

  -- 인앱 알림 1건 (DM · 글 연결 1:1 · 임원진 문의 답장) — HOUSE · 그룹 · 밥약 방은 알림 대신 안 읽음 배지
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

-- 5-6) list_chat_room_members — 밥약 방 참여자 목록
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

  if v_room.kind = 'house' then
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

-- 5-7) leave_chat_room — 그룹 방 + 밥약 방 나가기 허용 (HOUSE 공식 방 · DM · 1:1 방 나가기 불가)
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
  if v_room.kind = 'meal' and coalesce(v_room.expires_at, 'epoch'::timestamptz) <= now() then
    raise exception 'meal_room_expired';
  end if;
  if v_room.kind not in ('group', 'meal') then raise exception 'cannot_leave_room'; end if;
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

-- 5-8) get_unread_chat_count — 밥약 방(참여 · 만료 전) 포함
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
          and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id))
      or (r.kind = 'meal' and r.expires_at > now()
          and exists (select 1 from public.chat_room_members cm where cm.room_id = r.id and cm.member_id = v_m.id));
  return least(v_cnt, 2147483647)::integer;
end;
$$;

-- ------------------------------------------------------------
-- 6. 디공왕(공부 시간 순위표) RPC
-- ------------------------------------------------------------

-- 6-1) get_study_leaderboard — anon 허용 · 기간별(week/month/semester, KST) 합산 · PII 0건
--      · 연결된 회원은 `{YY}학번 {이름} · HOUSE`, 미연결은 디스코드 표시 이름만
--      · 반환: { period, label, start, end, updated_at, rows:[{rank, discord_name, linked, label, house, total_seconds}] }
create or replace function public.get_study_leaderboard(p_period text default 'month')
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_period text := lower(btrim(coalesce(p_period, 'month')));
  v_now_kst timestamp := (now() at time zone 'Asia/Seoul');
  v_start_local timestamp;
  v_end_local timestamp;
  v_label text;
  v_start timestamptz;
  v_end timestamptz;
  v_rows jsonb;
begin
  if v_period = 'week' then
    v_start_local := date_trunc('week', v_now_kst);
    v_end_local := v_start_local + interval '7 days';
    v_label := to_char(v_start_local, 'YYYY.MM.DD') || ' ~ ' || to_char(v_start_local + interval '6 days', 'MM.DD');
  elsif v_period = 'semester' then
    if extract(month from v_now_kst) >= 3 and extract(month from v_now_kst) <= 8 then
      v_start_local := date_trunc('year', v_now_kst) + interval '2 months';
      v_label := to_char(v_start_local, 'YYYY') || '-1학기';
    elsif extract(month from v_now_kst) >= 9 then
      v_start_local := date_trunc('year', v_now_kst) + interval '8 months';
      v_label := to_char(v_start_local, 'YYYY') || '-2학기';
    else
      v_start_local := date_trunc('year', v_now_kst) - interval '1 year' + interval '8 months';
      v_label := to_char(v_start_local, 'YYYY') || '-2학기';
    end if;
    v_end_local := v_start_local + interval '6 months';
  else
    v_period := 'month';
    v_start_local := date_trunc('month', v_now_kst);
    v_end_local := v_start_local + interval '1 month';
    v_label := to_char(v_start_local, 'YYYY.MM');
  end if;
  v_start := v_start_local at time zone 'Asia/Seoul';
  v_end := v_end_local at time zone 'Asia/Seoul';

  select coalesce(jsonb_agg(jsonb_build_object(
           'rank', x.rn,
           'discord_name', x.discord_name,
           'linked', x.member_id is not null,
           'label', case when x.member_id is null then null else
                      btrim(coalesce(public.member_year_tag(x.student_id) || ' ', '') || coalesce(x.name, ''))
                      || case when coalesce(x.house, '') <> '' then ' · ' || x.house else '' end end,
           'house', coalesce(x.house, ''),
           'total_seconds', x.total_seconds
         ) order by x.rn), '[]'::jsonb)
    into v_rows
    from (
      select a.discord_name, a.total_seconds, m.id as member_id, m.name, m.student_id, m.house,
             row_number() over (order by a.total_seconds desc, a.discord_name asc) as rn
        from (
          select s.discord_user_id,
                 (array_agg(s.discord_name order by s.sampled_at desc, s.discord_name))[1] as discord_name,
                 sum(s.duration_sec)::bigint as total_seconds
            from public.discord_study_samples s
           where s.sampled_at >= v_start and s.sampled_at < v_end
           group by s.discord_user_id
        ) a
        left join lateral (
          select mm.id, mm.name, mm.student_id, mm.house
            from public.members mm
           where mm.discord_username is not null
             and btrim(mm.discord_username) <> ''
             and lower(btrim(mm.discord_username)) = lower(btrim(a.discord_name))
           order by mm.id
           limit 1
        ) m on true
       order by a.total_seconds desc, a.discord_name asc
       limit 30
    ) x;

  return jsonb_build_object(
    'period', v_period,
    'label', v_label,
    'start', v_start,
    'end', least(now(), v_end),
    'updated_at', now(),
    'rows', v_rows
  );
end;
$$;

-- 6-2) set_my_discord_username — 본인 디스코드 닉네임 저장 (빈 값이면 연결 해제)
create or replace function public.set_my_discord_username(p_token text, p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_u text := btrim(coalesce(p_username, ''));
begin
  v_m := public.member_from_token(p_token);
  if left(v_u, 1) = '@' then v_u := btrim(substr(v_u, 2)); end if;
  if v_u ~ '[[:cntrl:]]' then raise exception 'invalid_username'; end if;
  if length(v_u) > 40 then raise exception 'username_too_long'; end if;
  if length(v_u) = 0 then
    update public.members set discord_username = null, updated_at = now() where id = v_m.id;
    return jsonb_build_object('discord_username', '');
  end if;
  update public.members set discord_username = v_u, updated_at = now() where id = v_m.id;
  return jsonb_build_object('discord_username', v_u);
end;
$$;

-- 6-3) discord_study_collect_request — pg_net 으로 Discord 공개 위젯 1회 요청 (5분마다 cron)
create or replace function public.discord_study_collect_request()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_url text;
  v_req bigint;
begin
  select value into v_url from public.discord_settings where key = 'widget_url';
  if v_url is null or v_url = '' then
    v_url := 'https://discord.com/api/guilds/'
          || coalesce((select value from public.discord_settings where key = 'guild_id'), '1587824117346734134')
          || '/widget.json';
  end if;
  -- 오래된 응답 행 정리
  delete from net._http_response where created < now() - interval '1 day';
  v_req := net.http_get(url := v_url, timeout_milliseconds := 10000);
  insert into public.app_settings(key, value, updated_at)
  values ('discord_study_req', jsonb_build_object('id', v_req, 'requested_at', now())::text, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return jsonb_build_object('ok', true, 'request_id', v_req);
end;
$$;

-- 6-4) discord_study_collect_process — 응답 파싱 · 음성 채널(channel_id) 참가자만 5분(300초) 적립 (멱등)
create or replace function public.discord_study_collect_process()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_state jsonb;
  v_last jsonb;
  v_req bigint;
  v_req_at timestamptz;
  v_status integer;
  v_content text;
  v_err text;
  v_j jsonb;
  v_bucket timestamptz;
  v_m jsonb;
  v_ch jsonb;
  v_ch_name text;
  v_added integer := 0;
  v_ins integer := 0;
  v_members integer := 0;
  v_voice integer := 0;
begin
  select value::jsonb into v_state from public.app_settings where key = 'discord_study_req';
  if v_state is null or v_state->>'id' is null then
    return jsonb_build_object('ok', false, 'reason', 'no_request');
  end if;
  v_req := (v_state->>'id')::bigint;
  v_req_at := coalesce((v_state->>'requested_at')::timestamptz, now());

  select value::jsonb into v_last from public.app_settings where key = 'discord_study_last';
  if v_last is not null and (v_last->>'request_id') = v_req::text then
    return v_last || jsonb_build_object('ok', true, 'cached', true);
  end if;

  select r.status_code, r.content, r.error_msg into v_status, v_content, v_err
    from net._http_response r where r.id = v_req;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'pending', 'request_id', v_req);
  end if;

  if v_status is null or v_status <> 200 or v_content is null then
    v_last := jsonb_build_object('ok', false, 'reason', 'http', 'status', v_status,
      'error', coalesce(v_err, ''), 'request_id', v_req, 'at', now());
    insert into public.app_settings(key, value, updated_at) values ('discord_study_last', v_last::text, now())
      on conflict (key) do update set value = excluded.value, updated_at = now();
    return v_last;
  end if;

  begin
    v_j := v_content::jsonb;
  exception when others then
    return jsonb_build_object('ok', false, 'reason', 'bad_json', 'request_id', v_req);
  end;

  v_bucket := to_timestamp(floor(extract(epoch from v_req_at) / 300) * 300);
  v_ch := coalesce(v_j->'channels', '[]'::jsonb);

  for v_m in select value from jsonb_array_elements(coalesce(v_j->'members', '[]'::jsonb)) loop
    v_members := v_members + 1;
    -- 실제 음성 채널에 들어가 있는 멤버(channel_id 있음)만 공부 시간 적립 (온라인만 한 사람 제외)
    if coalesce(v_m->>'channel_id', '') <> '' and coalesce(v_m->>'id', '') <> '' then
      v_voice := v_voice + 1;
      v_ch_name := '';
      select c->>'name' into v_ch_name
        from jsonb_array_elements(v_ch) c
       where c->>'id' = v_m->>'channel_id'
       limit 1;
      insert into public.discord_study_samples(
        discord_user_id, discord_name, channel_id, channel_name, sample_bucket, sampled_at, duration_sec
      ) values (
        v_m->>'id',
        left(coalesce(nullif(btrim(v_m->>'username'), ''), '공부러'), 60),
        v_m->>'channel_id',
        left(coalesce(v_ch_name, ''), 60),
        v_bucket, now(), 300
      )
      on conflict (discord_user_id, sample_bucket) do nothing;
      get diagnostics v_ins = row_count;
      v_added := v_added + v_ins;
    end if;
  end loop;

  v_last := jsonb_build_object('ok', true, 'request_id', v_req, 'status', v_status, 'at', now(),
    'bucket', v_bucket, 'online_members', v_members, 'voice_members', v_voice, 'credited', v_added);
  insert into public.app_settings(key, value, updated_at) values ('discord_study_last', v_last::text, now())
    on conflict (key) do update set value = excluded.value, updated_at = now();
  return v_last;
end;
$$;

-- ------------------------------------------------------------
-- 6-5) 보안 패치 — 비로그인 공개 RPC 에서 디스코드 초대 링크(invite_url) 완전 제거
--      get_discord_study_live() 는 이제 인원수·참여자만 반환하고 URL 은 절대 반환하지 않음
-- ------------------------------------------------------------
create or replace function public.get_discord_study_live()
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_total bigint;
  v_list jsonb;
begin
  select count(*) into v_total from public.discord_study_presence;
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'display_name', p.display_name,
      'channel_name', p.channel_name,
      'joined_at', p.joined_at,
      'minutes', greatest(0, floor(extract(epoch from (now() - p.joined_at)) / 60)::integer)
    ) order by p.joined_at asc
  ), '[]'::jsonb)
  into v_list
  from public.discord_study_presence p;

  return jsonb_build_object(
    'configured', true,
    'total_count', coalesce(v_total, 0),
    'participants', v_list,
    'updated_at', now()
  );
end;
$$;

-- 6-6) get_discord_invite_url — 로그인한 학회원에게만 실제 초대 링크 반환 (비로그인·가짜 토큰 403 invalid_session)
create or replace function public.get_discord_invite_url(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_url text;
begin
  v_m := public.member_from_token(p_token);
  select value into v_url from public.discord_settings where key = 'invite_url';
  v_url := btrim(coalesce(v_url, ''));
  if v_url <> '' and v_url !~ '^https://(discord\.gg|discord\.com/invite)/' then
    v_url := '';
  end if;
  return jsonb_build_object('invite_url', v_url);
end;
$$;

-- ------------------------------------------------------------
-- 7. 권한
-- ------------------------------------------------------------
revoke all on function public.get_discord_invite_url(text) from public, anon, authenticated;
grant execute on function public.get_discord_invite_url(text) to anon, authenticated;
revoke all on function public.get_discord_study_live() from public, anon, authenticated;
grant execute on function public.get_discord_study_live() to anon, authenticated;

revoke all on function public.get_meal_room_counts(date) from public, anon, authenticated;
revoke all on function public.open_or_create_meal_chat(text, text, text) from public, anon, authenticated;
revoke all on function public.get_study_leaderboard(text) from public, anon, authenticated;
revoke all on function public.set_my_discord_username(text, text) from public, anon, authenticated;
revoke all on function public.discord_study_collect_request() from public, anon, authenticated;
revoke all on function public.discord_study_collect_process() from public, anon, authenticated;

grant execute on function public.get_meal_room_counts(date) to anon, authenticated;
grant execute on function public.open_or_create_meal_chat(text, text, text) to anon, authenticated;
grant execute on function public.get_study_leaderboard(text) to anon, authenticated;
grant execute on function public.set_my_discord_username(text, text) to anon, authenticated;

-- 기존 공개 RPC 재확인 (create or replace 로 권한이 유지되지만 명시적으로 다시 확정)
grant execute on function public.list_my_chat_rooms(text) to anon, authenticated;
grant execute on function public.list_chat_messages(text, uuid, timestamptz) to anon, authenticated;
grant execute on function public.send_chat_message(text, uuid, text) to anon, authenticated;
grant execute on function public.list_chat_room_members(text, uuid) to anon, authenticated;
grant execute on function public.leave_chat_room(text, uuid) to anon, authenticated;
grant execute on function public.get_unread_chat_count(text) to anon, authenticated;

-- 내부 헬퍼는 직접 호출 불가 유지
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;
revoke all on function public.chat_room_member_count(public.chat_rooms) from public, anon, authenticated;
revoke all on function public.chat_room_json(public.chat_rooms, public.members, boolean) from public, anon, authenticated;
revoke all on function public.member_public_json(public.members, boolean) from public, anon, authenticated;

commit;

-- ------------------------------------------------------------
-- 8. pg_cron + pg_net — 5분마다 Discord 공개 위젯 자동 수집 (0원 · 봇 없음)
--    · 확장 설치/스케줄이 불가한 환경이면 조용히 건너뜀 (앱 기능은 그대로 동작)
-- ------------------------------------------------------------
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron install skipped: %', sqlerrm;
  end;
  begin
    create extension if not exists pg_net;
  exception when others then
    raise notice 'pg_net install skipped: %', sqlerrm;
  end;
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_extension where extname = 'pg_net') then
    begin
      perform cron.schedule('hidra-discord-study-request', '*/5 * * * *',
        'select public.discord_study_collect_request();');
      perform cron.schedule('hidra-discord-study-process', '1-59/5 * * * *',
        'select public.discord_study_collect_process();');
    exception when others then
      raise notice 'cron schedule skipped: %', sqlerrm;
    end;
  end if;
end $$;

notify pgrst, 'reload schema';
