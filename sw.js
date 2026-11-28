// Hors ligne : les fichiers de l'appli sont servis depuis le cache, puis mis à jour en arrière-plan.
// Une nouvelle version publiée est donc visible à la réouverture suivante.
const CACHE = 'tdbv-v3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'css/themes.css', 'css/base.css',
  'js/theme-boot.js', 'js/app.js', 'js/store.js', 'js/model.js', 'js/dates.js', 'js/weather.js',
  'js/ui/dom.js', 'js/ui/sheet.js', 'js/ui/toast.js',
  'js/sections/header.js', 'js/sections/priorities.js', 'js/sections/agenda.js', 'js/sections/timer.js',
  'js/sections/tasks.js', 'js/sections/habits.js', 'js/sections/goals.js', 'js/sections/settings.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' contourne le cache HTTP (10 min sur GitHub Pages) : la nouvelle version est vraiment neuve.
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // La météo (autre domaine) passe directement par le réseau.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const network = fetch(e.request.url, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
