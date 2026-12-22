// Keeps the app opening without a connection: newest version when online, last saved copy when not.
const CACHE = 'dayline';
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const page = await fetch('./', { cache: 'reload' });
    const html = await page.clone().text();
    await cache.put('./', page);
    await cache.addAll([...html.matchAll(/(?:src|href)="(\.?\/?[^":]+)"/g)].map((m) => m[1]));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? './' : e.request;
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) await cache.put(key, fresh.clone());
      return fresh;
    } catch {
      return (await cache.match(key, { ignoreVary: true })) ?? Response.error();
    }
  })());
});
