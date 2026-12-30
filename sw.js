/* ============================================================
   HIDRA Hub · sw.js — Service Worker (PWA offline shell)
   - 정적 앱 셸만 캐시합니다. (CDN 폰트/외부 요청은 건드리지 않음)
   - 페이지 이동(navigate)은 network-first → 실패 시 캐시된 index.html
   - 정적 자산은 cache-first + 백그라운드 업데이트
   - 새 버전 배포 시 CACHE 이름의 버전을 올려 주세요.
============================================================ */

const CACHE = 'hidra-hub-v1.7.1';
const SHELL = [
  './',
  './index.html',
  './styles.css?v=171',
  './config.js?v=171',
  './app.js?v=171',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon-32.png',
  './assets/emblem-round.png',
  './assets/emblem-ivory.png',
  './assets/emblem-gold.png',
  './assets/emblem-navy-line.png',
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
    event.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html');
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
