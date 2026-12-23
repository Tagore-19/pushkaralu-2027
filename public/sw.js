const SHELL_CACHE = 'pushkar-app-shell-v2';
const MAP_CACHE = 'pushkar-offline-maps-v1';

const APP_SHELL_URLS = ['/', '/index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      return cache.addAll(APP_SHELL_URLS).catch(() => undefined);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== MAP_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Serve explicitly cached offline map packages directly if offline or cached
  if (
    url.pathname.startsWith('/offline-map-') ||
    url.pathname.startsWith('/offline-pocket-map-')
  ) {
    event.respondWith(
      caches.open(MAP_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).catch(
            () =>
              new Response(
                JSON.stringify({ error: 'Offline map package not yet cached.' }),
                {
                  status: 404,
                  headers: { 'Content-Type': 'application/json' },
                }
              )
          );
        })
      )
    );
    return;
  }

  // Skip cross-origin API calls, Vite HMR, and POST/API routes
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.includes('/@vite') ||
    url.pathname.includes('hot-update')
  ) {
    return;
  }

  // Network-first with cache fallback for same-origin navigation & static assets
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(SHELL_CACHE).then((cache) => {
            cache.put(request, clone).catch(() => undefined);
          });
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const fallbackHtml = await caches.match('/index.html');
          if (fallbackHtml) return fallbackHtml;
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
  );
});
