// Keeps a complete copy of the game on the device, so it opens with no internet.
// The build fills in FILES (name -> content hash). It never touches localStorage, where progress lives.
const FILES = {"audio/desert-bed.mp3":"c64d47e62005","audio/desert-drums.mp3":"93534a3ea5ab","audio/desert-lead.mp3":"aeade70a9972","audio/fxmy9esy0n.mp3":"9a3f51552b5c","audio/garage-bed.mp3":"71c0ae902016","audio/garage-drums.mp3":"a80dd115a2f3","audio/garage-lead.mp3":"e898256ca62c","audio/hills-bed.mp3":"90e63ed6b167","audio/hills-drums.mp3":"5f8c69af5f5a","audio/hills-lead.mp3":"da713e35230c","audio/jungle-bed.mp3":"3eb6fe338832","audio/jungle-drums.mp3":"068a4524200e","audio/jungle-lead.mp3":"52837bd8b430","audio/moon-bed.mp3":"cb00709f3b1d","audio/moon-drums.mp3":"355ce17f864b","audio/moon-lead.mp3":"8f868175e1ab","audio/snow-bed.mp3":"2eaf8cf08ddc","audio/snow-drums.mp3":"ca997a2a1925","audio/snow-lead.mp3":"1055339d098e","icon-180.png":"3440dac7ae8a","icon-192.png":"75e752fe057c","icon-512.png":"d237be5fea90","index.html":"d2666462d63c","manifest.webmanifest":"7ead4098aabc"}, BUILD = '3a155b6983da';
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
