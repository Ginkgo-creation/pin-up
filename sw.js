/* Permite usar la app sin internet.
   Al publicar una nueva versión, cambiar el número de VERSION. */
const VERSION = 'pinup-v10';
const LECTOR = 'pinup-lector-v1'; // lector de capturas: se guarda aparte y no se borra en cada versión
const ARCHIVOS = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'excel.js',
  'manifest.webmanifest',
  'icons/pinup-192.png',
  'icons/pinup-512.png',
  'icons/pinup-180.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== VERSION && k !== LECTOR).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Primero la copia guardada (rápido y sin internet); se actualiza en segundo plano.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Archivos del lector (no cambian): primero la copia guardada
  if (new URL(e.request.url).pathname.includes('/ocr/')) {
    e.respondWith(caches.open(LECTOR).then((cache) => cache.match(e.request, { ignoreSearch: true }).then((g) => g || fetch(e.request).then((resp) => { if (resp.ok) cache.put(e.request, resp.clone()); return resp; }))));
    return;
  }
  e.respondWith(
    caches.open(VERSION).then((cache) =>
      cache.match(e.request, { ignoreSearch: true }).then((guardado) => {
        const red = fetch(e.request)
          .then((resp) => { if (resp.ok) cache.put(e.request, resp.clone()); return resp; })
          .catch(() => guardado);
        return guardado || red;
      })
    )
  );
});
