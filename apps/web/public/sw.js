/**
 * Banao Buzz — Progressive Web App (PWA) Service Worker
 * Versioned multi-tier caching:
 * 1. App Shell & Core Tool Engine Precaching
 * 2. Immutable Cache-First for /_next/static/ JS/CSS Chunks
 * 3. Network-First with Cache Fallback for Pages
 * 4. Offline Fallback Page for uncached navigations
 * 5. Clean update lifecycle with SKIP_WAITING support
 */

const SW_VERSION = 'banao-v1.0.0';

const CACHES = {
  shell: `banao-shell-${SW_VERSION}`,
  static: `banao-static-${SW_VERSION}`,
  pages: `banao-pages-${SW_VERSION}`,
  offline: `banao-offline-${SW_VERSION}`
};

const PRECACHE_ASSETS = [
  '/',
  '/offline',
  '/manifest.json',
  '/icon.svg',
  '/icon-192.png',
  '/icon-192-maskable.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/icon-monochrome.svg',
  '/screenshot-desktop.png',
  '/screenshot-mobile.png',
  '/og-image.png',
  '/tool/mortgage-amortization-calculator',
  '/tool/unit-converter',
  '/tool/qr-code-generator',
  '/tool/percentage-calculator'
];

// Install: Precache app shell and offline pages
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHES.shell).then(async (cache) => {
      // Precache all assets; don't fail entire install if an individual non-critical page fails
      await Promise.all(
        PRECACHE_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[SW] Precache failed for ${url}:`, err);
          })
        )
      );
    })
  );
  // Do not automatically skipWaiting if user has active session; wait for user confirmation or banner trigger
});

// Activate: Purge stale caches from previous versions
self.addEventListener('activate', (event) => {
  const currentCacheList = Object.values(CACHES);
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (!currentCacheList.includes(key)) {
            console.log(`[SW] Purging outdated cache: ${key}`);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Update prompt listener
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Fetch event router
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // 1. Only intercept same-origin HTTP/HTTPS requests
  if (!url.protocol.startsWith('http') || url.origin !== self.location.origin) {
    return;
  }

  // 2. Ignore dynamic API calls & telemetry
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 3. Navigation requests (HTML Pages): Network-First -> Cache -> /offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHES.pages).then((cache) => {
              cache.put(req, copy).catch(() => {});
            });
          }
          return response;
        })
        .catch(async () => {
          // Attempt to serve from page cache
          const cachedPage = await caches.match(req);
          if (cachedPage) {
            return cachedPage;
          }
          // Fall back to the precached offline shell
          const offlinePage = await caches.match('/offline');
          if (offlinePage) {
            return offlinePage;
          }
          return new Response('Offline — Page not available', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({ 'Content-Type': 'text/plain' })
          });
        })
    );
    return;
  }

  // 4. Immutable Next.js static assets (/_next/static/*): Cache-First
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const copy = networkRes.clone();
            caches.open(CACHES.static).then((cache) => {
              cache.put(req, copy).catch(() => {});
            });
          }
          return networkRes;
        });
      })
    );
    return;
  }

  // 5. Static public assets (images, icons, fonts): Stale-While-Revalidate
  const isPublicAsset = /\.(png|svg|ico|jpg|jpeg|webp|woff2|woff|ttf|css)$/i.test(url.pathname);
  if (isPublicAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              const copy = networkRes.clone();
              caches.open(CACHES.static).then((cache) => {
                cache.put(req, copy).catch(() => {});
              });
            }
            return networkRes;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }
});
