/* CentraFocus Service Worker */
const VERSION = 'v1.0.0';
const CACHE_NAME = `centrafocus-${VERSION}`;

/* Detect base path (works for GitHub Pages subfolders) */
const BASE_PATH = new URL(self.registration.scope).pathname.replace(/\/$/, ''); // e.g., "/<user>.github.io/<repo>" -> "/<repo>"

/* List of files to precache. Add anything else you want available offline. */
const PRECACHE_URLS = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/index.html`,
  `${BASE_PATH}/manifest.json`,
  `${BASE_PATH}/service-worker.js`,
  `${BASE_PATH}/assets/5162027.jpg`,
  `${BASE_PATH}/assets/logo.png`,
  `${BASE_PATH}/assets/centrafocus.mp3`,
  // Contact icons (if you use these):
  `${BASE_PATH}/assets/icons/phone.png`,
  `${BASE_PATH}/assets/icons/whatsapp.png`,
  `${BASE_PATH}/assets/icons/telegram.png`,
  // App icons (from manifest):
  `${BASE_PATH}/assets/icons/icon-192.png`,
  `${BASE_PATH}/assets/icons/icon-256.png`,
  `${BASE_PATH}/assets/icons/icon-384.png`,
  `${BASE_PATH}/assets/icons/icon-512.png`
];

/* Install: cache app shell */
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

/* Activate: take control and clean old caches */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : undefined)));
      await self.clients.claim();
    })()
  );
});

/* Fetch: 
   - HTML navigations -> network-first with offline fallback to cached index.
   - Other same-origin requests -> cache-first. 
*/
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only handle same-origin
  const sameOrigin = new URL(req.url).origin === self.location.origin;
  if (!sameOrigin) return;

  if (req.mode === 'navigate') {
    // HTML pages: try network, else cached index
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          return fresh;
        } catch (err) {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(`${BASE_PATH}/index.html`)) || Response.error();
        }
      })()
    );
    return;
  }

  // Assets: cache-first
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        // Optionally skip caching audio if you prefer:
        if (!req.url.endsWith('.mp3')) cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        return cached || Response.error();
      }
    })()
  );
});
