// Keeps a complete copy of the game on the device, so it opens with no internet.
// The build fills in FILES (name -> content hash). It never touches localStorage, where progress lives.
const FILES = __FILES__, BUILD = '__BUILD__';
const PREFIX = 'go-the-distance-files-', CACHE = PREFIX + BUILD; // this address shares its storage with other pages, so only touch our own
const at = (f) => new URL(f, registration.scope).href, tagged = (f) => `${at(f)}?v=${FILES[f]}`;

addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(Object.keys(FILES).map(async (f) => {
    const kept = await caches.match(tagged(f)); // unchanged since the last update
    if (kept) return c.put(tagged(f), kept);
    const r = await fetch(tagged(f), { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${f} ${r.status}`);
    await c.put(tagged(f), r);
  }));
  await skipWaiting(); // the open page keeps running; the next launch is the new game
})()));
addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), root = registration.scope;
  if (e.request.method !== 'GET' || !u.href.startsWith(root)) return;
  const f = u.href.slice(root.length).split(/[?#]/)[0] || 'index.html';
  if (!Object.hasOwn(FILES, f)) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(tagged(f))) || fetch(e.request))());
});
