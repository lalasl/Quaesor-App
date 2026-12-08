const CACHE = 'quaestor-v4220';
const FILES = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './fonts/instrument-sans.woff'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'qbrand').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Eerst het netwerk, altijd nagevraagd bij de server (niet uit de browsercache), zodat updates meteen binnenkomen. Zonder internet de bewaarde versie.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Icoon en manifest met het logo van de club, als de app dat al getekend heeft.
  const u = new URL(req.url);
  if (/\/(manifest\.webmanifest|icon-192\.png|icon-512\.png)$/.test(u.pathname)) {
    e.respondWith(caches.open('qbrand').then(c => c.match(u.origin + u.pathname)).then(r => r || fetch(req).catch(() => caches.match(req))));
    return;
  }
  e.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});

// Tik op een melding: open (of toon) de app.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    for (const c of l) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
