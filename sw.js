// Service Worker: Orbit startet auch ohne Netz (z. B. im Gym ohne Empfang).
// Strategie: zuerst das Netz (damit Updates sofort da sind), sonst die gespeicherte Kopie.
// Bei schwachem Netz nach 3,5 Sekunden die gespeicherte Kopie nehmen; das Netz aktualisiert sie im Hintergrund.
const CACHE = 'orbit-v5';
const GRUNDGERUEST = [
  './', 'index.html', 'css/style.css', 'data/uebungen.json', 'assets/favicon.png', 'assets/apple-touch-icon.png', 'manifest.webmanifest',
  'js/app.js', 'js/store.js', 'js/logic.js', 'js/seed.js', 'js/ui.js', 'js/uebungsdb.js', 'js/plan.js', 'js/scanner.js',
  'js/views/fit.js', 'js/views/fitness.js', 'js/views/plan.js', 'js/views/training.js', 'js/views/pool.js',
  'js/views/fortschritt.js', 'js/views/essen.js', 'js/views/einstellungen.js', 'js/views/home.js',
  'js/energie.js', 'js/farbe.js', 'js/titelbild.js', 'js/symbole.js', 'js/coach.js', 'js/views/coach.js', 'js/hantel.js', 'assets/icon-192.png',
  'assets/vendor/zxing-reader.js', 'assets/vendor/zxing_reader.wasm',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.all(GRUNDGERUEST.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const gespeichert = await cache.match(req, { ignoreSearch: true });
      const netz = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      if (!gespeichert) {
        const res = await netz;
        if (res) return res;
        if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
        return Response.error();
      }
      const zeitlimit = new Promise((ok) => setTimeout(() => ok(null), 3500));
      const res = await Promise.race([netz, zeitlimit]);
      return res || gespeichert;
    })()
  );
});
