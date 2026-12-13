const CACHE_VERSION = 'shamsna-cache-v1';
const STATIC_ASSET_CACHE = `${CACHE_VERSION}-assets`;
const FONT_CACHE = `${CACHE_VERSION}-fonts`;

const IMMUTABLE_ASSET_RE = /\/assets\/.*-[A-Za-z0-9_-]{6,}\.(js|css|webp|woff2?|svg|png|jpg|jpeg)$/;
const STATIC_MEDIA_RE = /\.(webp|avif|png|jpg|jpeg|svg|ico|woff2?|css|js)$/;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('shamsna-cache-') && k !== STATIC_ASSET_CACHE && k !== FONT_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => cached);

  return cached || networkPromise;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Never intercept backend API endpoints
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    return;
  }

  // Google Fonts: stale-while-revalidate for instant repeat loads
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, FONT_CACHE));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Hashed Vite bundles: immutable cache-first
  if (IMMUTABLE_ASSET_RE.test(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC_ASSET_CACHE));
    return;
  }

  // Static public images/icons/styles/scripts: stale-while-revalidate
  if (STATIC_MEDIA_RE.test(url.pathname) && url.pathname !== '/sw.js') {
    event.respondWith(staleWhileRevalidate(request, STATIC_ASSET_CACHE));
    return;
  }

  // HTML navigations: network-first so new deployments appear immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_ASSET_CACHE);
        return (await cache.match(request)) || Response.error();
      })
    );
  }
});
