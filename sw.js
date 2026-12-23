const NAME = 'merry-go-boom-4b68acfd83', FONTS = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700&family=Figtree:wght@500;700&family=Lilita+One&display=swap';
const FILES = ['./', 'engine.js', 'scenery.js', 'crew.js', 'fx.js', 'game.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  try { // the fonts are a nicety: the game installs without them
    const css = await fetch(FONTS); await c.put(FONTS, css.clone());
    await c.addAll([...new Set([...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))]);
  } catch (err) {}
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('merry-go-boom-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => (await (await caches.open(NAME)).match(e.request, { ignoreVary: true, ignoreSearch: e.request.mode === 'navigate' })) || fetch(e.request))());
});
