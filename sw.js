// Service worker de Sousou (version installable / PWA).
// Il met la page et ses icônes en cache pour jouer hors-ligne.
// Les pièces et la progression ne passent jamais par ici : elles restent
// dans le localStorage du navigateur, sur l'appareil.
const CACHE = 'sousou-v1';
// Paquet à plat : index.html, icônes, manifest et ce fichier vivent
// tous à la racine du site. On retrouve la racine à partir de
// l'emplacement de ce fichier (repli assets/ pour l'aperçu Muse).
const ROOT = self.location.pathname.includes('/assets/') ? '../' : './';
const ASSETS = [
  ROOT + 'index.html',
  ROOT + 'manifest.webmanifest',
  ROOT + 'icon-180.svg',
  ROOT + 'icon-192.svg',
  ROOT + 'icon-512.svg',
  ROOT + 'assets/manifest.webmanifest',
  ROOT + 'assets/icon-180.svg',
  ROOT + 'assets/icon-192.svg',
  ROOT + 'assets/icon-512.svg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(ASSETS.map((a) => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  // Réseau d'abord pour la page : les mises à jour du site apparaissent
  // tout de suite, le cache ne sert que hors-ligne.
  if (e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(ROOT + 'index.html', copy));
          return res;
        })
        .catch(() => caches.match(ROOT + 'index.html'))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
