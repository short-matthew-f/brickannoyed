const CACHE = 'brickannoyed-0ddd7d5775e2'
const FILES = [
  './',
  'index.html',
  'app.js',
  'game.js',
  'abilities.js',
  'effects.js',
  'badges.js',
  'worlds.js',
  'scenery.js',
  'draw.js',
  'art.js',
  'sky.js',
  'style.css',
  'jersey.woff2',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(
        FILES.map((path) => new Request(path + '?v=' + CACHE.slice(-12), { cache: 'reload' })),
      )
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const key of await caches.keys()) {
        if (key.startsWith('brickannoyed-') && key !== CACHE) await caches.delete(key)
      }
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith(
    caches
      .open(CACHE)
      .then(async (cache) => (await cache.match(req, { ignoreSearch: true })) || fetch(req)),
  )
})
