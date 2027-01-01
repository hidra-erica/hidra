/* ============================================================
   HIDRA Hub · sw.js — Service Worker (PWA offline shell)
   v2.0.0 — 일반 어플(index.html) + 임원진 어플(admin.html) 듀얼 PWA
   v2.3.14-r1 — 🐛 대회·대외활동 '마감 임박순' 정렬 수정(soon=0 이 || 5 폴백에 밀리던 문제) · ?v=2314 캐시 버스트
   v2.3.13-r1 — 🔔 시험·과제 알림받기 · 임원진 승인제(대기/반려/승인) · 개별 임원진 1:1 문의(list_exec_directory) · 수강편람 과목 선택기(erica-courses.json)
              · 채팅방 나가기 확장(1:1·조원·자유·익명·문의 · 새 메시지 오면 복귀 · HOUSE 불가) · 홈 소모임 타일 · 20초 채팅 배지 갱신
   v2.3.12-r2 — 밥약 방 참여자 시트 안내도 날짜별(미래 방은 '1/2 00:00까지 유지')로 수정
   v2.3.12-r1 — 🍚 주간 학식(오늘~+6일 날짜 칩 바 · 미래 날짜 메뉴 · 메뉴 없는 날 미리 방 열기) + 🍚 미리 밥약 채팅방(대상 날짜 다음 날 00:00 만료 · 채팅함 '미리 참여' 배지)
   v2.3.11-r1 — ⏰ 과목·교수님별 시험·과제 알림판(집단지성 공유판 · 외부인 열람) + 📅 캘린더(.ics · VALARM 하루 전·3시간 전) · 홈 라운지 슬림 진입 카드 · #deadlines
   v2.3.10-r1 — 오늘의 에리카 학식 접힘 상태 전면 개편: 지금 시간대(아침/점심/저녁) 우선 · 가로 스냅 슬라이드 1줄 슬림 카드(카드 탭 → 전체 펼침 · 같이먹어요 → 밥약 방)
   v2.3.9-r2 — 조원 찾기 채팅방 '팀원 확정' (캐시 재설치 r2: 팀원 확정 바 첫 폴링 재렌더 제거)(작성자 전용 · 확정한 사람만 모집 인원 +1 · 정원 도달 자동 마감/재모집) · 채팅방 상단 서브라인 글 제목 잘림 수정
   v2.3.8-r1 — 오늘의 에리카 학식 메뉴 글자 잘림 수정(접힌 상태 한글 메뉴 전체 줄바꿈 · 영문은 펼치기에서 · 같이먹어요 버튼 아래 우측) · 로그인 직후 익명 게시판 목록 즉시 로드
   v2.3.7-r1 — 익명 게시판 '익명 쪽지'(에타식 · 양쪽 익명 · 임원진 열람 불가) · 조원 찾기 1:1 채팅 강조 · 지원 완료 안내 · 지원서 연락처 선택 · 채팅 탭 '익명 쪽지' 칩
   v2.3.6-r3 — 행사 진행판 → 히드라 행사판 잔여 문구(달력 하단 링크 · 임원진 앱 안내) 정리 반영 · 캐시 재설치(r3)
   v2.3.6-r2 — 데모 localStorage 에 남은 옛 공부방 초대 링크(seed-zoom-*) 정리 반영 · 캐시 재설치(r2)
   v2.3.6 — 같이먹어요!(하루 소멸 밥약 채팅방) · 이달의 디공왕(주/달/학기 순위표 · 5분 자동 집계) · 히드라 행사판 이름 변경 · 🔖 저장함 칩 맨 앞 · 디스코드 초대 링크 로그인 보호
   v2.3.5 — 대회·대외활동 개인 저장(🔖) · 저장함 모아보기 · 저장 많은순(공개 저장 수) · 홈 중복 정리 · 행사 카테고리 필터
   v2.3.5-r2 — 캐시 재설치(r2): 앱 셸을 cache:'reload' 로 다시 받아 최신 app.js 반영 (로그인 시트 닫을 때 pending 취소 포함)
   v2.3.4 — 홈 배너 바로 아래 🏆 대회·대외활동 큰 바로가기 카드 (에리카 라운지는 오늘의 학식만)
   v2.3.3 — 에리카 라운지: 대회·대외활동 자동 피드(#opportunities) + 오늘의 에리카 학식
            data/*.json 은 network-first (항상 최신 JSON) · 알림 분리 · 달력 워터마크
   v2.3.2 — HOUSE 공식 단톡방 · 그룹 채팅 · 1:1 DM · + 새 채팅
   v2.3.1 — 하단 5탭 · 에타식 풀페이지 채팅함 · 행사 정시 예약 오픈(서버 시각 잠금) · 데모 샌드박스(demo.html)
   - 정적 앱 셸만 캐시합니다. (CDN 폰트/외부 요청은 건드리지 않음)
   - 페이지 이동(navigate)은 network-first → 실패 시 캐시된 해당 페이지
   - data/*.json (자동 피드 · 학식) 은 network-first → 실패 시 캐시
   - 정적 자산은 cache-first + 백그라운드 업데이트
   - 새 버전 배포 시 CACHE 이름의 버전을 올려 주세요.
============================================================ */

const CACHE = 'hidra-hub-v2.3.14-r1';
const SHELL = [
  './',
  './index.html',
  './admin.html',
  './demo.html',
  './styles.css?v=2314',
  './config.js?v=2314',
  './app.js?v=2314',
  './demo-seed.js?v=2314',
  './admin.js?v=2314',
  './manifest.json',
  './admin-manifest.json',
  './data/opportunities.json',
  './data/cafeteria.json',
  './data/erica-courses.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon-32.png',
  './assets/emblem-round.png',
  './assets/emblem-ivory.png',
  './assets/emblem-gold.png',
  './assets/emblem-navy-line.png',
  './assets/banner-opening-meeting.png',
  './assets/logo-blue.png',
  './assets/logo-white.png',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* v2.3.5-r1 — 같은 주소로 파일이 갱신되어도 확실히 새로 받도록 cache:'reload' 로 받아 넣음 */
      return Promise.all(SHELL.map(function (url) {
        return fetch(new Request(url, { cache: 'reload' })).then(function (res) {
          if (res && res.ok) return cache.put(url, res);
        }).catch(function () { /* 개별 실패는 무시하고 나머지 캐시 */ });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; /* Pretendard CDN 등은 그대로 통과 */

  /* v2.3.3 — data/*.json (대회·대외활동 자동 피드 · 오늘의 에리카 학식) 은 항상 network-first */
  if (/\/data\/[^/]+\.json$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || Response.error(); });
      })
    );
    return;
  }

  if (req.mode === 'navigate') {
    const isAdmin = /\/admin\.html$/.test(url.pathname);
    const fallback = isAdmin ? './admin.html' : './index.html';
    event.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(fallback, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match(fallback); });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
