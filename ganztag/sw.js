// Offline-Speicher für das Anwesenheitstool (nur Programmdateien, keine Schülerdaten)
const CACHE = 'ganztag-anwesenheit-v1';
const FILES = ['anwesenheitstool.html', 'manifest.webmanifest', 'icon-180.png',
               'icon-192.png', 'icon-512.png', 'lib/jspdf.umd.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k !== CACHE && k.startsWith('ganztag-anwesenheit-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

// HTML: erst Netz (Updates), sonst Speicher. Rest: erst Speicher.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const istSeite = req.mode === 'navigate' || req.url.endsWith('.html');
  if (istSeite) {
    e.respondWith(fetch(req).then((r) => {
      if (r.ok) { const k = r.clone(); caches.open(CACHE).then((c) => c.put(req, k)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then((r) => r || caches.match('anwesenheitstool.html'))));
  } else {
    e.respondWith(caches.match(req).then((r) => r || fetch(req)));
  }
});
