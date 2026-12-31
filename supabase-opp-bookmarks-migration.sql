-- ============================================================
-- HIDRA Hub v2.3.5 · 대회·대외활동 개인 저장(북마크) + 공개 저장 수 마이그레이션 (멱등 · idempotent)
-- ============================================================
-- 대상: 운영 중인 HIDRA Hub Supabase DB (v2.0~v2.3.4 스키마 + 데이터 보존)
-- 성격: 여러 번 실행해도 안전합니다. 기존 행을 삭제·수정하지 않습니다.
--
-- 추가되는 것
--   1) public.opportunity_bookmarks  (회원 1명이 공고 1건을 저장 = 1행)
--        · member_id  uuid not null references public.members(id) on delete cascade
--        · opp_id     text not null  (data/opportunities.json 의 안정적 id 값 그대로 · 1~128자)
--        · created_at timestamptz not null default now()
--        · primary key (member_id, opp_id)
--        · RLS ON · 정책 0개 · revoke all on public.opportunity_bookmarks from public, anon, authenticated
--          → anon/authenticated 키로 REST 직접 SELECT/INSERT/DELETE 시 401 차단 (RPC 로만 접근)
--   2) 새 RPC (SECURITY DEFINER · set search_path = public)
--        · get_opportunity_bookmark_counts()
--            → opp_id 별 저장 수 count(*)::int 만 반환. 비로그인(anon) 허용.
--              member_id · 이름 · 학번 · 전화번호 등 개인정보는 절대 포함하지 않음.
--        · get_my_opportunity_bookmarks(p_token)
--            → member_from_token(p_token) 통과 시 본인이 저장한 opp_id 배열(jsonb) 반환
--        · toggle_opportunity_bookmark(p_token, p_opp_id)
--            → 있으면 삭제, 없으면 삽입 후 { saved, count, opp_id } 반환
--              (가짜·만료 토큰 → invalid_session 28000 · HTTP 403)
--
-- 건드리지 않는 것
--   · 기존 테이블·데이터(회원 · 채팅방 · 행사 · 게시판 · [예시] 데이터)는 전혀 수정하지 않습니다.
--   · 웹 푸시(Edge Function · VAPID) 없음.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. opportunity_bookmarks 테이블
-- ------------------------------------------------------------
create table if not exists public.opportunity_bookmarks (
  member_id  uuid not null references public.members(id) on delete cascade,
  opp_id     text not null,
  created_at timestamptz not null default now(),
  primary key (member_id, opp_id),
  constraint opportunity_bookmarks_opp_id_len check (char_length(opp_id) between 1 and 128)
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.opportunity_bookmarks'::regclass
       and conname = 'opportunity_bookmarks_opp_id_len'
  ) then
    alter table public.opportunity_bookmarks
      add constraint opportunity_bookmarks_opp_id_len check (char_length(opp_id) between 1 and 128);
  end if;
end $$;

create index if not exists opportunity_bookmarks_opp_idx
  on public.opportunity_bookmarks(opp_id);
create index if not exists opportunity_bookmarks_member_idx
  on public.opportunity_bookmarks(member_id, created_at desc);

-- 보안: RLS ON + 정책 0개 + anon/authenticated 권한 전면 회수 → 직접 REST 접근 401
alter table public.opportunity_bookmarks enable row level security;
revoke all on public.opportunity_bookmarks from public, anon, authenticated;

-- ------------------------------------------------------------
-- 2. get_opportunity_bookmark_counts() — 공개 저장 수 집계 (비로그인 허용 · PII 0건)
--    반환: opp_id별 (opp_id text, count integer) 행 목록 — count(*), 회원 정보 없음
-- ------------------------------------------------------------
create or replace function public.get_opportunity_bookmark_counts()
returns table (opp_id text, count integer)
language sql
stable
security definer
set search_path = public
as $$
  select b.opp_id, (count(*)::int) as count
    from public.opportunity_bookmarks b
   group by b.opp_id
   order by 2 desc, 1 asc;
$$;

-- ------------------------------------------------------------
-- 3. get_my_opportunity_bookmarks(p_token) — 내가 저장한 opp_id 배열
-- ------------------------------------------------------------
create or replace function public.get_my_opportunity_bookmarks(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m   public.members;
  v_arr jsonb;
begin
  v_m := public.member_from_token(p_token);
  select coalesce(jsonb_agg(b.opp_id order by b.created_at desc, b.opp_id), '[]'::jsonb)
    into v_arr
    from public.opportunity_bookmarks b
   where b.member_id = v_m.id;
  return coalesce(v_arr, '[]'::jsonb);
end;
$$;

-- ------------------------------------------------------------
-- 4. toggle_opportunity_bookmark(p_token, p_opp_id) — 저장/해제 토글
--    반환: { saved: boolean, count: integer, opp_id: text }
-- ------------------------------------------------------------
create or replace function public.toggle_opportunity_bookmark(p_token text, p_opp_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m     public.members;
  v_id    text := btrim(coalesce(p_opp_id, ''));
  v_saved boolean;
  v_count integer;
  v_rows  integer;
begin
  v_m := public.member_from_token(p_token);

  if v_id = '' or char_length(v_id) > 128 then
    raise exception 'invalid_opp_id' using errcode = '22023';
  end if;

  delete from public.opportunity_bookmarks
   where member_id = v_m.id and opp_id = v_id;
  get diagnostics v_rows = row_count;

  if v_rows > 0 then
    v_saved := false;
  else
    /* 동시 요청으로 이미 생겨 있으면 on conflict do nothing → 그대로 저장된 상태 */
    insert into public.opportunity_bookmarks(member_id, opp_id)
    values (v_m.id, v_id)
    on conflict (member_id, opp_id) do nothing;
    v_saved := true;
  end if;

  select (count(*)::int) into v_count
    from public.opportunity_bookmarks
   where opp_id = v_id;

  return jsonb_build_object('saved', v_saved, 'count', coalesce(v_count, 0), 'opp_id', v_id);
end;
$$;

-- ------------------------------------------------------------
-- 5. 실행 권한 — RPC 3개만 anon/authenticated 에 열고, 테이블 직접 접근은 계속 차단
-- ------------------------------------------------------------
revoke all on function public.get_opportunity_bookmark_counts() from public, anon, authenticated;
revoke all on function public.get_my_opportunity_bookmarks(text) from public, anon, authenticated;
revoke all on function public.toggle_opportunity_bookmark(text, text) from public, anon, authenticated;

grant execute on function public.get_opportunity_bookmark_counts() to anon, authenticated;
grant execute on function public.get_my_opportunity_bookmarks(text) to anon, authenticated;
grant execute on function public.toggle_opportunity_bookmark(text, text) to anon, authenticated;

commit;
