// Keeps a complete copy of the game on the device, so it opens with no internet.
// The build fills in FILES (name -> content hash). It never touches localStorage, where progress lives.
const FILES = {"audio/candy-bed.mp3":"2ab46fcf088e","audio/candy-drums.mp3":"b79833c489fb","audio/candy-lead.mp3":"68236e39b86f","audio/desert-bed.mp3":"c64d47e62005","audio/desert-drums.mp3":"93534a3ea5ab","audio/desert-lead.mp3":"aeade70a9972","audio/fxmyae5shq.mp3":"5df141071a46","audio/galaxy-bed.mp3":"77fe51875c0d","audio/galaxy-drums.mp3":"e934ab0ead25","audio/galaxy-lead.mp3":"8c13f70742ca","audio/garage-bed.mp3":"71c0ae902016","audio/garage-drums.mp3":"a80dd115a2f3","audio/garage-lead.mp3":"e898256ca62c","audio/hills-bed.mp3":"90e63ed6b167","audio/hills-drums.mp3":"5f8c69af5f5a","audio/hills-lead.mp3":"da713e35230c","audio/jungle-bed.mp3":"3eb6fe338832","audio/jungle-drums.mp3":"068a4524200e","audio/jungle-lead.mp3":"52837bd8b430","audio/moon-bed.mp3":"cb00709f3b1d","audio/moon-drums.mp3":"355ce17f864b","audio/moon-lead.mp3":"8f868175e1ab","audio/snow-bed.mp3":"2eaf8cf08ddc","audio/snow-drums.mp3":"ca997a2a1925","audio/snow-lead.mp3":"1055339d098e","audio/spooky-bed.mp3":"60f68bc7f060","audio/spooky-drums.mp3":"2d405762739f","audio/spooky-lead.mp3":"ab7e06f10930","audio/volcano-bed.mp3":"929ca6aed529","audio/volcano-drums.mp3":"a58cffcbe40a","audio/volcano-lead.mp3":"9145c77e31b0","icon-180.png":"3440dac7ae8a","icon-192.png":"75e752fe057c","icon-512.png":"d237be5fea90","index.html":"c15e0129d27f","manifest.webmanifest":"7ead4098aabc","postcards/candy.jpg":"edb5c5c0f583","postcards/desert.jpg":"921946902039","postcards/galaxy.jpg":"68cb397c1ff5","postcards/jungle.jpg":"1b686f0b5555","postcards/moon.jpg":"cf3925473418","postcards/snow.jpg":"1f0a58f250ec","postcards/spooky.jpg":"e445f7e571b7","postcards/volcano.jpg":"bbfa8df6e3ef"}, BUILD = '85eb85d27fea';
const PREFIX = 'go-the-distance-files-', CACHE = PREFIX + BUILD; // this address shares its storage with other pages, so only touch our own
const at = (f) => new URL(f, registration.scope).href, tagged = (f) => `${at(f)}?v=${FILES[f]}`;

const right = async (f, r) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('').startsWith(FILES[f]);

addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(Object.keys(FILES).map(async (f) => {
    const kept = await caches.match(tagged(f)); // unchanged since the last update
    if (kept && (await right(f, kept))) return c.put(tagged(f), kept);
    const r = await fetch(tagged(f), { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${f} ${r.status}`);
    // Just after a release the host can still hand out an old file. Give up then: the game that is here keeps working, and the next launch tries again.
    if (!(await right(f, r))) throw new Error(`${f} is not the new one yet`);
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
