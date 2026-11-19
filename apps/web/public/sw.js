const CACHE_NAME = 'banao-buzz-enterprise-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Robust Network-First strategy with strict protocol, origin, and error boundaries
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  let url;
  try {
    url = new URL(event.request.url);
  } catch {
    return;
  }

  // Strictly ignore unsupported schemes (chrome-extension:, moz-extension:, blob:, data:)
  // This prevents TypeError: Failed to execute 'put' on 'Cache': Request scheme 'chrome-extension' is unsupported
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Only intercept same-origin requests for the PWA app shell and static assets
  if (url.origin !== self.location.origin) {
    return;
  }

  // Skip dynamic API and telemetry endpoints
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache).catch(() => {
              // Silently ignore cache storage errors (e.g. storage quota, private window)
            });
          }).catch(() => {});
        }
        return networkResponse;
      })
      .catch(async () => {
        try {
          const cachedResponse = await caches.match(event.request);
          if (cachedResponse) {
            return cachedResponse;
          }
        } catch {
          // Ignore cache read failures
        }
        return new Response('Offline - network unavailable', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain' })
        });
      })
  );
});
