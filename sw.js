// Red primero: los cambios llegan apenas se publican. Sin señal, usa la última copia.
const CAJA = 'vinotinto';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const mio = u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !mio) return;
  e.respondWith((async () => {
    const caja = await caches.open(CAJA);
    try {
      const r = await fetch(e.request, u.origin === location.origin ? { cache: 'no-cache' } : {});
      if (r.ok || r.type === 'opaque') e.waitUntil(caja.put(e.request, r.clone()));
      return r;
    } catch (err) {
      const r = await caja.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
      if (r) return r;
      throw err;
    }
  })());
});
