/* Offline play. Bump CACHE with every release: the page is served from the
 * cache, so players only see a new version when this file changes. */
const CACHE = 'rp-v27';
/* Voice clips are kept as they are first played, across versions. A clip's
 * name is a hash of its phrase; if clips are ever re-recorded, rename this. */
const AUDIO = 'rp-leda2';
const FILES = [
  './', './index.html', './stats.js', './voice-list.js', './quest.js', './rides.js', './manifest.json', './icon.svg',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      /* ask the server about every file: nothing stale gets in, nothing unchanged is downloaded twice */
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))
      .then(() => self.skipWaiting())
  );
});

/* All the games share one origin: clean up only our own old caches. */
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith('rp-') && k !== CACHE && k !== AUDIO)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Not tied to the page's own request: the game gives up on a slow clip after
 * a few seconds, but it still lands in the cache for the next time. */
async function clip(e) {
  const url = e.request.url;
  const cache = await caches.open(AUDIO);
  const hit = await cache.match(url);
  if (hit) return hit;
  const res = await fetch(url, { cache: 'no-cache' }); /* else the browser's own 10-minute copy of a replaced clip would stay for good */
  if (res.status === 200) e.waitUntil(cache.put(url, res.clone()).catch(() => { /* storage full */ }));
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (/\/v1\//.test(url.pathname)) return; /* the previous version has its own worker */
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;
  if (url.pathname.endsWith('.mp3')) { e.respondWith(clip(e)); return; }
  e.respondWith(
    caches.open(CACHE)
      .then((c) => c.match(req, { ignoreSearch: req.mode === 'navigate' }))
      .then((hit) => hit || fetch(req))
  );
});
