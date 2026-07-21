/* Dawsy FitGirl — offline service worker.
   The app is a single self-contained file (fonts inlined, no external requests),
   so the whole "app shell" is just index.html plus the icons. */

const VERSION = 'dawsy-v1';
const ASSETS = [
  '/',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/manifest.webmanifest'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // Only same-origin GETs. YouTube form-check links open in a new tab and
  // must go straight to the network.
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  // Navigations: serve the cached shell instantly, refresh it in the background.
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match('/').then(cached => {
        const fresh = fetch(req)
          .then(res => {
            if (res && res.ok) caches.open(VERSION).then(c => c.put('/', res.clone()));
            return res;
          })
          .catch(() => cached);
        return cached || fresh;
      })
    );
    return;
  }

  // Everything else: stale-while-revalidate.
  e.respondWith(
    caches.match(req).then(cached => {
      const fresh = fetch(req)
        .then(res => {
          if (res && res.ok) caches.open(VERSION).then(c => c.put(req, res.clone()));
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});
