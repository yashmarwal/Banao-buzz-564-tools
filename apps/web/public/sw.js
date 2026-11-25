/**
 * Banao Buzz — Progressive Web App (PWA) Service Worker
 * Versioned multi-tier caching:
 * 1. App Shell & Core Tool Engine Precaching
 * 2. Immutable Cache-First for /_next/static/ JS/CSS Chunks
 * 3. Network-First with Cache Fallback for Pages
 * 4. Offline Fallback Page for uncached navigations
 * 5. Clean update lifecycle with SKIP_WAITING support
 */

const SW_VERSION = 'banao-v1.0.2';

const CACHES = {
  shell: `banao-shell-${SW_VERSION}`,
  static: `banao-static-${SW_VERSION}`,
  pages: `banao-pages-${SW_VERSION}`,
  offline: `banao-offline-${SW_VERSION}`
};

const PRECACHE_ASSETS = [
  '/manifest.json',
  '/icon.svg',
  '/icon-192.png',
  '/icon-192-maskable.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/icon-monochrome.svg',
  '/apple-touch-icon.png',
  '/brand/mark.svg',
  '/screenshot-desktop.png',
  '/screenshot-mobile.png',
  '/og-image.png'
];

// Routes precached with their own JS/CSS chunks, so they hydrate and run offline
// (caching only the HTML leaves the page's client bundle missing and it errors).
const PRECACHE_ROUTES = [
  '/',
  '/offline',
  '/tool/mortgage-amortization-calculator',
  '/tool/miles-kilometers-converter',
  '/tool/qr-code-generator',
  '/tool/percentage-calculator'
];

async function precacheRoute(route) {
  try {
    const response = await fetch(route, { cache: 'reload' });
    if (!response || !response.ok) {
      throw new Error(`HTTP ${response ? response.status : 'no response'}`);
    }

    const html = await response.clone().text();
    const shellCache = await caches.open(CACHES.shell);
    await shellCache.put(route, response);

    // Every script/style this prerendered page needs, including shared layout chunks.
    const assetUrls = new Set();
    for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
      assetUrls.add(match[1]);
    }

    const staticCache = await caches.open(CACHES.static);
    await Promise.all(
      [...assetUrls].map((url) => staticCache.add(url).catch(() => {}))
    );
  } catch (err) {
    console.warn(`[SW] Route precache failed for ${route}:`, err);
  }
}

// Install: Precache app shell, offline pages, and the chunks they need
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHES.shell);
      await Promise.all(
        PRECACHE_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[SW] Precache failed for ${url}:`, err);
          })
        )
      );
      await Promise.all(PRECACHE_ROUTES.map(precacheRoute));
    })()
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
