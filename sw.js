/* 蓝染日课 Service Worker：离线缓存 App Shell 与全部课程数据 */
var CACHE = 'jp-review-v2-v4.4.0';
var ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './data/kana.js',
  './data/extras.js',
  './data/lessons1.js',
  './data/lessons2.js',
  './data/lessons3.js',
  './data/lessons4.js',
  './data/n5_real.js',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  /* 本地数据接口永远走网络，不进 SW 缓存（GET 读 / POST 写进度文件） */
  if (url.pathname.indexOf('/api/') === 0) return;

  /* 页面导航：缓存优先，断网回退到缓存首页 */
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(function (hit) {
        if (hit) return hit;
        return fetch(req).catch(function () { return caches.match('./'); });
      })
    );
    return;
  }

  /* 静态资源：缓存优先 + 后台更新（stale-while-revalidate） */
  event.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});