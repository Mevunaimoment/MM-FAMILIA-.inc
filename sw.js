const CACHE = 'mm-familia-v2';
const FILES = ['./', './index.html', './manifest.json', './familia-chat.js', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => k !== CACHE && caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('firebase')) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
