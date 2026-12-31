-- ============================================================
-- HIDRA Hub v2.3.9 · 조원 찾기 '팀원 확정' 마이그레이션
-- (멱등 · idempotent — 여러 번 실행해도 안전 · 기존 데이터 보존)
-- ============================================================
-- 추가되는 것
--   1) public.post_confirmed_members — 조원 찾기 모집글에서 '팀원 확정'한 사람 (post_id, member_id)
--        · PK (post_id, member_id) · post/member FK ON DELETE CASCADE · room/confirmed_by ON DELETE SET NULL
--        · RLS ON · 정책 0 · anon/authenticated 테이블 권한 0 (세션 검증 RPC 로만 접근)
--        · AFTER INSERT/DELETE 트리거가 posts.team_current · status · auto_closed 를 자동 동기화
--          → 모집글 삭제 · 회원 삭제(admin_delete_roster) 캐스케이드에서도 인원수가 자동 보정
--   2) posts.auto_closed — '정원 도달로 자동 마감'인지 추적 (팀원 확정 취소 시 자동 재모집)
--   3) set_team_member_confirmed(p_token, p_room_id, p_confirm)
--        — 조원 찾기(kind='post') 1:1 채팅방에서만 · 모집글 작성자(오너)만 확정/취소 가능
--        — 상대는 p_room_id 의 방에서 서버가 도출 (member_id 를 받지 않음) → 제3자 확정 불가
--        — 단순 문의/미확정 사람은 +0 · 확정 버튼을 누른 사람만 +1 (이미 확정이면 멱등)
--        — 정원이 차면 team_full · 정원 도달 시 status='closed' (auto_closed=true) · 취소 시 자동 재모집
--        — 변경 시 상대에게 알림(notifications kind='system') + 채팅방 안내 메시지 1건
--        — 반환: chat_room_json (confirmed_member · me_confirmed · is_post_owner · confirmed_count ·
--                post_headcount · post_target · post_status · post_full) — PII 0건
--   4) chat_room_json 확장 — 위 팀원 확정 필드를 모든 방 응답에 추가 (post 방 외에는 기본값)
--   5) set_post_status — 수동 마감/재모집 시 auto_closed=false
--
-- 보안 원칙
--   · 세션 토큰(member_from_token) 검증 · 작성자(post_owners.owner_member_id)만 확정
--   · 방의 두 당사자 중 작성자가 아닌 쪽(peer)만 확정 대상 · 익명/DM/그룹/HOUSE/밥약/임원진/자유·이벤트 방 차단
--   · 응답 JSON 에 phone · student_id(전체 학번) · password_hash · 세션 토큰 0건
--   · member_public_json · admin_delete_roster · 기존 보호 데이터 · 익명 관련 RPC 불변
--   · 웹 푸시(Edge Function · VAPID) · 디스코드 초대 링크 · 워크플로 없음
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. posts.auto_closed — 정원 도달 자동 마감 추적
-- ------------------------------------------------------------
alter table public.posts add column if not exists auto_closed boolean not null default false;

-- ------------------------------------------------------------
-- 2. post_confirmed_members — 팀원 확정 (RLS ON · 정책 0 · 권한 0)
-- ------------------------------------------------------------
create table if not exists public.post_confirmed_members (
  post_id uuid not null references public.posts(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  room_id uuid references public.chat_rooms(id) on delete set null,
  confirmed_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (post_id, member_id)
);

create index if not exists post_confirmed_members_member_idx on public.post_confirmed_members(member_id);
create index if not exists post_confirmed_members_room_idx on public.post_confirmed_members(room_id);

alter table public.post_confirmed_members enable row level security;
revoke all on table public.post_confirmed_members from public, anon, authenticated;
-- 정책은 만들지 않는다 (0개) — SECURITY DEFINER RPC 로만 접근

-- ------------------------------------------------------------
-- 3. 트리거 — 확정 추가/삭제 → posts 인원수 · 상태 자동 동기화
-- ------------------------------------------------------------
create or replace function public.sync_post_team_on_confirm()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts p
       set team_current = least(p.team_target, p.team_current + 1),
           status = case when p.team_current + 1 >= p.team_target then 'closed' else p.status end,
           auto_closed = case when p.team_current + 1 >= p.team_target then true else p.auto_closed end
     where p.id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.posts p
       set team_current = greatest(1, p.team_current - 1),
           status = case when p.auto_closed and greatest(1, p.team_current - 1) < p.team_target then 'recruiting' else p.status end,
           auto_closed = case when p.auto_closed and greatest(1, p.team_current - 1) < p.team_target then false else p.auto_closed end
     where p.id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists post_confirmed_members_sync_team on public.post_confirmed_members;
create trigger post_confirmed_members_sync_team
  after insert or delete on public.post_confirmed_members
  for each row execute function public.sync_post_team_on_confirm();

-- ------------------------------------------------------------
-- 4. set_team_member_confirmed — 팀원 확정/취소 (작성자 전용)
-- ------------------------------------------------------------
create or replace function public.set_team_member_confirmed(p_token text, p_room_id uuid, p_confirm boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_m public.members;
  v_room public.chat_rooms;
  v_post public.posts;
  v_owner uuid;
  v_peer uuid;
  v_was boolean;
  v_now boolean;
  v_body text;
  v_title text;
  v_msg public.chat_messages;
begin
  v_m := public.member_from_token(p_token);

  select * into v_room from public.chat_rooms where id = p_room_id;
  if not found then raise exception 'not_found'; end if;
  if v_room.kind <> 'post' then raise exception 'not_post_room'; end if;
  if v_room.member_a_id is null or v_room.member_b_id is null then raise exception 'not_post_room'; end if;
  if not (v_room.member_a_id = v_m.id or v_room.member_b_id = v_m.id) then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;
  if coalesce(v_room.ref_id, '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'not_found';
  end if;

  select * into v_post from public.posts where id = v_room.ref_id::uuid for update;
  if not found then raise exception 'not_found'; end if;

  select o.owner_member_id into v_owner from public.post_owners o where o.post_id = v_post.id;
  if v_owner is null or v_owner <> v_m.id then
    raise exception 'forbidden' using errcode = 'PT403';
  end if;

  v_peer := case when v_room.member_a_id = v_m.id then v_room.member_b_id else v_room.member_a_id end;
  if v_peer is null or v_peer = v_m.id then raise exception 'no_peer'; end if;
  if not exists (select 1 from public.members m where m.id = v_peer) then raise exception 'peer_not_found'; end if;

  select exists (
    select 1 from public.post_confirmed_members cm
     where cm.post_id = v_post.id and cm.member_id = v_peer
  ) into v_was;

  if coalesce(p_confirm, false) then
    if not v_was then
      if v_post.team_current >= v_post.team_target then
        raise exception 'team_full';
      end if;
      if v_post.status <> 'recruiting' then
        raise exception 'post_closed';
      end if;
      insert into public.post_confirmed_members(post_id, member_id, room_id, confirmed_by)
      values (v_post.id, v_peer, v_room.id, v_m.id)
      on conflict (post_id, member_id) do update
        set room_id = excluded.room_id, confirmed_by = excluded.confirmed_by;
    else
      -- 이미 확정된 팀원 — 멱등 (인원수 변화 없음 · 방 연결만 최신으로)
      update public.post_confirmed_members cm
         set room_id = v_room.id, confirmed_by = v_m.id
       where cm.post_id = v_post.id and cm.member_id = v_peer;
    end if;
  else
    if v_was then
      delete from public.post_confirmed_members cm
       where cm.post_id = v_post.id and cm.member_id = v_peer;
    end if;
  end if;

  select exists (
    select 1 from public.post_confirmed_members cm
     where cm.post_id = v_post.id and cm.member_id = v_peer
  ) into v_now;

  if v_was is distinct from v_now then
    select * into v_post from public.posts where id = v_post.id;
    if v_now then
      v_body := '✅ 팀원으로 확정됐어요! (' || v_post.team_current || '/' || v_post.team_target || '명)';
      v_title := '팀원으로 확정됐어요!';
    else
      v_body := '팀원 확정이 취소됐어요. (' || v_post.team_current || '/' || v_post.team_target || '명)';
      v_title := '팀원 확정이 취소됐어요.';
    end if;

    insert into public.chat_messages(room_id, sender_id, sender_is_exec_desk, sender_label, body)
    values (v_room.id, v_m.id, false, public.chat_member_label(v_m.id), v_body)
    returning * into v_msg;

    update public.chat_rooms
       set last_message_text = left(v_body, 120),
           last_message_at = v_msg.created_at
     where id = v_room.id
     returning * into v_room;

    insert into public.chat_reads(room_id, member_id, last_read_at)
    values (v_room.id, v_m.id, now())
    on conflict (room_id, member_id) do update set last_read_at = now();

    insert into public.notifications(recipient_member_id, kind, title, body, related_post_id, is_read)
    values (v_peer, 'system', v_title,
            left(v_post.title || ' · 팀원 ' || v_post.team_current || '/' || v_post.team_target || '명', 300),
            v_post.id, false);
  end if;

  return public.chat_room_json(v_room, v_m, false);
end;
$$;

-- ------------------------------------------------------------
-- 5. chat_room_json 확장 — 팀원 확정 필드 (PII 0건)
--    · confirmed_member : 이 방의 상대가 확정됐는지 (작성자 화면 버튼 상태)
--    · me_confirmed     : 내가 확정됐는지 (지원자 화면 배지)
--    · is_post_owner    : 내가 이 모집글의 작성자인지
--    · confirmed_count · post_headcount · post_target · post_status · post_full
-- ------------------------------------------------------------
create or replace function public.chat_room_json(p_room chat_rooms, p_viewer members, p_desk_view boolean)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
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
  ) || case
    when p_room.kind = 'post' then coalesce((
      select jsonb_build_object(
        'is_post_owner', (o.owner_member_id is not null and o.owner_member_id = p_viewer.id),
        'confirmed_member', exists (
          select 1 from public.post_confirmed_members cm
           where cm.post_id = p.id
             and cm.member_id = case when p_room.member_a_id = p_viewer.id then p_room.member_b_id else p_room.member_a_id end
        ),
        'me_confirmed', exists (
          select 1 from public.post_confirmed_members cm
           where cm.post_id = p.id and cm.member_id = p_viewer.id
        ),
        'confirmed_count', (select count(*)::integer from public.post_confirmed_members cm where cm.post_id = p.id),
        'post_headcount', p.team_current,
        'post_target', p.team_target,
        'post_status', p.status,
        'post_full', (p.team_current >= p.team_target)
      )
        from public.posts p
        left join public.post_owners o on o.post_id = p.id
       where p.id = case
               when p_room.ref_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                 then p_room.ref_id::uuid
               else null end
       limit 1
    ), jsonb_build_object(
      'is_post_owner', false, 'confirmed_member', false, 'me_confirmed', false,
      'confirmed_count', 0, 'post_headcount', null, 'post_target', null, 'post_status', null, 'post_full', false
    ))
    else jsonb_build_object(
      'is_post_owner', false, 'confirmed_member', false, 'me_confirmed', false,
      'confirmed_count', 0, 'post_headcount', null, 'post_target', null, 'post_status', null, 'post_full', false
    )
  end;
$function$;

-- ------------------------------------------------------------
-- 6. set_post_status — 수동 마감/재모집 시 자동 마감 플래그 해제
-- ------------------------------------------------------------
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
    set status = case when coalesce(p_closed, false) then 'closed' else 'recruiting' end,
        auto_closed = false
    where id = p_post_id
    returning * into v_post;
  if not found then raise exception 'not_found'; end if;
  return v_post;
end;
$$;

-- ------------------------------------------------------------
-- 7. 권한
-- ------------------------------------------------------------
revoke all on function public.set_team_member_confirmed(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_team_member_confirmed(text, uuid, boolean) to anon, authenticated;

-- 내부 트리거 함수 · 내부 헬퍼 직접 호출 불가 유지
revoke all on function public.sync_post_team_on_confirm() from public, anon, authenticated;
revoke all on function public.chat_room_json(public.chat_rooms, public.members, boolean) from public, anon, authenticated;
revoke all on function public.chat_can_access(public.chat_rooms, public.members) from public, anon, authenticated;
revoke all on function public.chat_room_member_count(public.chat_rooms) from public, anon, authenticated;

-- 기존 공개 RPC 재확인 (create or replace 로 권한이 유지되지만 명시적으로 다시 확정)
grant execute on function public.list_my_chat_rooms(text) to anon, authenticated;
grant execute on function public.list_chat_messages(text, uuid, timestamptz) to anon, authenticated;
grant execute on function public.open_or_create_chat_room(text, text, text, uuid, text) to anon, authenticated;
grant execute on function public.send_chat_message(text, uuid, text) to anon, authenticated;
grant execute on function public.set_post_status(text, uuid, boolean) to anon, authenticated;

commit;

notify pgrst, 'reload schema';
