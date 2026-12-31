/* ============================================================
   HIDRA Hub · sw.js — Service Worker (PWA offline shell)
   v2.0.0 — 일반 어플(index.html) + 임원진 어플(admin.html) 듀얼 PWA
   v2.3.0 — 1:1 인앱 채팅(chat_rooms · chat_messages · chat_reads)
   - 정적 앱 셸만 캐시합니다. (CDN 폰트/외부 요청은 건드리지 않음)
   - 페이지 이동(navigate)은 network-first → 실패 시 캐시된 해당 페이지
   - 정적 자산은 cache-first + 백그라운드 업데이트
   - 새 버전 배포 시 CACHE 이름의 버전을 올려 주세요.
============================================================ */

const CACHE = 'hidra-hub-v2.3.0';
const SHELL = [
  './',
  './index.html',
  './admin.html',
  './styles.css?v=230',
  './config.js?v=230',
  './app.js?v=230',
  './admin.js?v=230',
  './manifest.json',
  './admin-manifest.json',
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
      return cache.addAll(SHELL);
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
