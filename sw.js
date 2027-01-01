// Fresh files when online, the last copy when offline.
const C = 'going-once-20',
  F = [
    './',
    'index.html',
    'css/style.css',
    'js/data.js',
    'js/world.js',
    'js/engine.js',
    'js/art.js',
    'js/auction.js',
    'js/season.js',
    'js/career.js',
    'js/app.js',
    'js/net.js',
    'js/settings.js',
    'js/cloud.js',
    'img/favicon.svg',
  ];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(C)
      .then((c) => c.addAll(F))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) =>
        Promise.all(k.filter((x) => x.startsWith('going-once-') && x !== C).map((x) => caches.delete(x))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  if (
    e.request.method !== 'GET' ||
    (new URL(e.request.url).origin !== location.origin && !/fonts\.g/.test(e.request.url))
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok && new URL(e.request.url).origin === location.origin) {
          const k = r.clone();
          caches.open(C).then((c) => c.put(e.request, k));
        }
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
});
