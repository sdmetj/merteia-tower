/* 《메르테이아: 백층의 탑》 서비스 워커
   네트워크 우선 → 배포 직후 최신 코드가 바로 반영된다.
   오프라인이면 캐시로 실행. 버전 토큰을 올리면 이전 캐시를 버린다. */
const VERSION = 'merteia-v2.0.0-beta.8.15';
const SHELL = ['./', './index.html', './manifest.webmanifest', './css/ui.css?v=1.0.0-beta.8.15', './src/main.js'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL).catch(function () {}); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-store' }).then(function (res) {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
    })
  );
});
