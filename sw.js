// Service worker: the game works without a network once it has been opened.
// Network first: when online, the newest version is always fetched (and stored); offline, the stored
// copy is used. So students never get stuck on an old version.
// GitHub Pages lets the browser reuse a file for 10 minutes without asking, which mixed new pages with old
// scripts and styles. So every request here asks the server ('no-cache'; unchanged files are not sent again).
// Bump CACHE when the list of files changes.

const CACHE = 'sailnavigator-v37';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './icons/icon-192.png', './icons/icon-512.png',
  './js/main.js', './js/config.js', './js/world-data.js', './js/maps.js', './js/lesson-world.js', './js/lesson-coast.js', './js/lesson-horizon.js', './js/lesson-number.js', './js/lesson-schema.js', './js/lesson-tools.js', './js/lesson-ships.js', './js/lesson-icons.js', './js/binoculars.js', './js/distress.js', './js/distress-picture.js', './js/lesson-call.js', './js/lesson-fire.js', './js/lessons.js', './js/lesson.js', './js/mark-picture.js', './js/light-picture.js', './js/weather.js', './js/weathermap.js', './js/toolbar.js', './js/mainmenu.js', './js/quiz.js', './js/quiz-questions.js', './js/quiz-picture.js', './js/debug.js', './js/current.js', './js/harbour.js', './js/waves.js', './js/clouds.js', './js/tasks.js', './js/i18n.js',
  './js/noise.js', './js/terrain.js', './js/boat.js', './js/marks.js', './js/meetings.js', './js/signals.js', './js/nav.js', './js/lights.js',
  './js/traffic.js', './js/colregs.js', './js/bridge.js', './js/scene.js', './js/scenery.js', './js/night.js',
  './js/sound.js', './js/hud.js', './js/input.js', './js/chart.js', './js/chart-ui.js', './js/info.js',
  './js/schema-ui.js', './js/pejling.js', './js/plotting.js',
  THREE_URL,
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: f === THREE_URL ? 'default' : 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && req.url !== THREE_URL) return;
  event.respondWith(
    (req.url === THREE_URL ? fetch(req) : fetch(req.url, { cache: 'no-cache', redirect: req.mode === 'navigate' ? 'manual' : 'follow' }))
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});
