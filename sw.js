const CACHE_NAME = 'ankiti-limeira-2026-v2';
const STATIC_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './diagrams.js',
  './app.js',
  './manifest.json',
  './data/questions.json',
  './db/estudos.sqlite',
  './vendor/sql-wasm.js',
  './vendor/sql-wasm.wasm',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/img/hero-banner.jpg',
  './assets/img/topic-ti.jpg',
  './assets/img/topic-portugues.jpg',
  './assets/img/topic-matematica.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Never intercept local API sync or GitHub API calls
  if (url.pathname.startsWith('/api/') || url.hostname.includes('api.github.com')) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        // Stale-while-revalidate for static files
        fetch(event.request)
          .then((resp) => {
            if (resp && resp.ok && event.request.method === 'GET') {
              caches.open(CACHE_NAME).then((c) => c.put(event.request, resp.clone()));
            }
          })
          .catch(() => {});
        return cached;
      }
      return fetch(event.request).then((resp) => {
        if (resp && resp.ok && event.request.method === 'GET') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
        }
        return resp;
      });
    })
  );
});
