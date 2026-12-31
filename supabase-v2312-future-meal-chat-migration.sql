-- ============================================================
-- HIDRA Hub v2.3.12 · 🍚 주간 학식(오늘 ~ +6일) + 🍚 미리 밥약 채팅방 마이그레이션
-- (멱등 · idempotent — 여러 번 실행해도 안전 · 기존 데이터 100% 보존)
-- ============================================================
-- 바뀌는 것
--   1) open_or_create_meal_chat(p_token, p_cafeteria_name, p_meal_slot, p_meal_date date default null)
--        · 구 3인자 시그니처는 제거 (PostgREST overload 모호성 방지 · 3인자 호출은 p_meal_date default null 로 그대로 동작)
--        · p_meal_date 허용 범위: KST 오늘 ~ 오늘 + 6일 (총 7일). 벗어나면 'invalid_meal_date'
--        · 만료 시각 = (p_meal_date + 1일) 00:00 KST  → 예: 2027-01-01 방은 2027-01-02 00:00:00+09:00 까지 유지
--        · 방 제목: 오늘이면 "{식당} {끼니} 같이먹어요"
--                   미래 날짜면 "{M/D}({요일}) {식당} {끼니} 같이먹어요"  (예: 1/2(토) 창의인재원식당 점심 같이먹어요)
--        · 같은 (meal_date, cafeteria_name, meal_slot) 유니크 키를 그대로 써서
--          미리 만들어 둔 방이 당일이 되어도 같은 방 · 같은 참여자 · 같은 메시지로 이어짐
--   2) get_meal_room_counts_range(p_start_date date default null, p_days integer default 7)
--        · anon 허용 · PII 0건 (meal_date · cafeteria_name · meal_slot · member_count 만)
--        · p_days 는 1~7 로 클램프 · 만료 전(expires_at > now()) 밥약 방만 집계
--
-- 보안 원칙
--   · 반환 JSON 에 phone · student_id(전체 학번) · password_hash · 세션 토큰을 절대 넣지 않습니다.
--   · 기존 테이블 · RLS · 정책 · 다른 RPC 는 건드리지 않습니다.
--   · 웹 푸시(Edge Function · VAPID) 는 건드리지 않습니다.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 0. 구 3인자 open_or_create_meal_chat 제거 (4인자 default null 하나만 유지)
-- ------------------------------------------------------------
drop function if exists public.open_or_create_meal_chat(text, text, text);

-- ------------------------------------------------------------
-- 1. open_or_create_meal_chat — 오늘~+6일 방 생성/재사용 + 호출자 자동 참여
-- ------------------------------------------------------------
create or replace function public.open_or_create_meal_chat(
  p_token text,
  p_cafeteria_name text,
  p_meal_slot text,
  p_meal_date date default null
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
  v_target date := coalesce(p_meal_date, v_today);
  v_expires timestamptz;
  v_room public.chat_rooms;
  v_title text;
  v_prefix text := '';
begin
  v_m := public.member_from_token(p_token);
  if v_caf = '' or length(v_caf) > 60 then raise exception 'invalid_cafeteria'; end if;
  if v_slot not in ('아침', '점심', '저녁') then raise exception 'invalid_meal_slot'; end if;
  -- 오늘 포함 일주일(7일) 안의 날짜만: 오늘 ~ 오늘 + 6일
  if v_target < v_today or v_target > v_today + 6 then raise exception 'invalid_meal_date'; end if;

  -- 만료 시각 = 대상 날짜 다음 날 00:00 KST (미리 참여해도 대상 날짜 하루 종일 유지)
  v_expires := ((v_target + 1)::timestamp at time zone 'Asia/Seoul');

  -- 오래된 만료 밥약 방 가볍게 청소 (3일 지난 것만 · FK cascade 로 참여자·메시지·읽음도 함께 정리)
  delete from public.chat_rooms
   where kind = 'meal' and expires_at < now() - interval '3 days';

  if v_target = v_today then
    v_title := v_caf || ' ' || v_slot || ' 같이먹어요';
  else
    v_prefix := to_char(v_target, 'FMMM') || '/' || to_char(v_target, 'FMDD')
             || '(' || (array['일', '월', '화', '수', '목', '금', '토'])[extract(dow from v_target)::int + 1] || ') ';
    v_title := v_prefix || v_caf || ' ' || v_slot || ' 같이먹어요';
  end if;

  select * into v_room from public.chat_rooms r
   where r.kind = 'meal' and r.meal_date = v_target
     and r.cafeteria_name = v_caf and r.meal_slot = v_slot;

  -- 같은 날짜 방이 있는데 만료 시각이 지났으면(드물게) 대상 날짜 다음 자정으로 되살림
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
        v_target, v_caf, v_slot, v_expires,
        '', now(), now()
      ) returning * into v_room;
    exception when unique_violation then
      select * into v_room from public.chat_rooms r
       where r.kind = 'meal' and r.meal_date = v_target
         and r.cafeteria_name = v_caf and r.meal_slot = v_slot;
    end;
  end if;

  -- 미래 날짜 방 제목에 날짜 접두어가 없으면 정리 (같은 방 · 참여자 · 메시지는 그대로)
  if v_target <> v_today and v_room.title is distinct from v_title then
    update public.chat_rooms set title = v_title, ref_title = v_title where id = v_room.id returning * into v_room;
  end if;

  insert into public.chat_room_members(room_id, member_id)
  values (v_room.id, v_m.id)
  on conflict (room_id, member_id) do nothing;

  select * into v_room from public.chat_rooms where id = v_room.id;
  return public.chat_room_json(v_room, v_m, false);
end;
$$;

revoke all on function public.open_or_create_meal_chat(text, text, text, date) from public, anon, authenticated;
grant execute on function public.open_or_create_meal_chat(text, text, text, date) to anon, authenticated;

-- ------------------------------------------------------------
-- 2. get_meal_room_counts_range — 일주일치 밥약 방 인원수 한 번에 조회 (anon 허용 · PII 0건)
-- ------------------------------------------------------------
create or replace function public.get_meal_room_counts_range(
  p_start_date date default null,
  p_days integer default 7
)
returns jsonb
language sql
stable
security definer
set search_path = public, extensions
as $$
  with p as (
    select coalesce(p_start_date, (now() at time zone 'Asia/Seoul')::date) as start_date,
           least(greatest(coalesce(p_days, 7), 1), 7) as days
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'meal_date', x.meal_date,
           'cafeteria_name', x.cafeteria_name,
           'meal_slot', x.meal_slot,
           'member_count', x.member_count
         ) order by x.meal_date, x.cafeteria_name, x.meal_slot), '[]'::jsonb)
    from (
      select r.meal_date, r.cafeteria_name, r.meal_slot,
             (select count(*) from public.chat_room_members cm where cm.room_id = r.id)::integer as member_count
        from public.chat_rooms r, p
       where r.kind = 'meal'
         and r.expires_at > now()
         and r.meal_date >= p.start_date
         and r.meal_date < p.start_date + p.days
    ) x;
$$;

revoke all on function public.get_meal_room_counts_range(date, integer) from public, anon, authenticated;
grant execute on function public.get_meal_room_counts_range(date, integer) to anon, authenticated;

commit;
