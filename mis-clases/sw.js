// Service worker de Mis Clases: guarda la app para que abra sin internet.
// Sube VERSION en cada publicación (igual que js/version.js).
const VERSION = '0.17.1';
// La DEV (/mis-clases/dev/) y la estable (/mis-clases/) viven en el mismo sitio
// y comparten las cachés: cada canal usa su propio prefijo y solo borra las suyas.
const IS_DEV = self.location.pathname.includes('/dev/');
const PREFIX = IS_DEV ? 'mis-clases-dev-' : 'mis-clases-estable-';
const CACHE = PREFIX + VERSION;
// Hasta la 0.17.0 la caché se llamaba "mis-clases-<versión>" (solo existía la DEV).
const LEGACY = /^mis-clases-\d/;
// La carpeta de la DEV está dentro del alcance de la estable: la estable no la atiende.
const DEV_PATH = new URL('./dev/', self.location).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './fonts/plus-jakarta-sans-latin-wght.woff2',
  './fonts/plus-jakarta-sans-latin-ext-wght.woff2',
  './fonts/geist-mono-latin-wght.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon.svg',
  './js/app.js',
  './js/db.js',
  './js/groq.js',
  './js/recorder.js',
  './js/session.js',
  './js/ui.js',
  './js/theme.js',
  './js/version.js',
  './js/wakelock.js',
  './js/mp4.js',
  './js/importer.js',
  './js/transcriber.js',
  './js/notes.js',
  './js/dates.js',
  './js/items.js',
  './js/ics.js',
  './js/share.js',
  './js/search.js',
  './js/exporter.js',
  './js/zip.js',
  './js/backup.js',
  './js/views/notesView.js',
  './js/views/itemCard.js',
  './js/views/pending.js',
  './js/views/search.js',
  './js/views/export.js',
  './js/views/study.js',
  './js/study.js',
  './js/health.js',
  './js/photos.js',
  './js/views/photosView.js',
  './js/askCore.js',
  './js/ask.js',
  './js/views/askView.js',
  './js/guideCore.js',
  './js/guide.js',
  './js/views/guide.js',
  './js/scheduleCore.js',
  './js/schedule.js',
  './js/sync.js',
  './js/syncCore.js',
  './js/views/schedule.js',
  './js/playback.js',
  './js/jots.js',
  './js/views/ask.js',
  './js/views/diagnostic.js',
  './js/views/import.js',
  './js/views/home.js',
  './js/views/record.js',
  './js/views/subjects.js',
  './js/views/settings.js',
  './js/views/syncCard.js',
  './js/views/classDetail.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const old = (k) => (k.startsWith(PREFIX) && k !== CACHE) || (IS_DEV && LEGACY.test(k));
    await Promise.all(keys.filter(old).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Solo archivos propios (nunca las llamadas a Groq).
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (!IS_DEV && url.pathname.startsWith(DEV_PATH)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Navegación: la app es una sola página.
    const key = req.mode === 'navigate' ? './index.html' : req;
    const hit = await cache.match(key, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch {
      return new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
