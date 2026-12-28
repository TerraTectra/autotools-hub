// Versioned cache for this project's static shell, not visitor inputs.
const CACHE_NAME = 'autotools-cache-v2';
const OLD_CACHE = 'autotools-cache-v1';
const OFFLINE_FILES = [
  '/autotools-hub/',
  '/autotools-hub/index.html',
  '/autotools-hub/styles.css',
  '/autotools-hub/script.js',
  '/autotools-hub/custom.js',
  '/autotools-hub/manifest.json',
  '/autotools-hub/icons/icon-192.png',
  '/autotools-hub/icons/icon-512.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(OFFLINE_FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.delete(OLD_CACHE).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search || !OFFLINE_FILES.includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (!cached) throw new Error('Offline asset unavailable');
    return cached;
  }));
});