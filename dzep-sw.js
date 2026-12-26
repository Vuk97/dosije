/* Досије у џепу: keeps one whole edition of a page on the phone, nothing else.
   Registered once per page with the page itself as the scope (dzep.html, nadlezni.html), so the rest of the site never
   passes through here. It answers only for the files on its list; everything else, and every HEAD request, goes to the
   network untouched: izborna-tisina.js, izbori-27.html (the clock of the server) and the big files of the graph.
   An edition is saved only if every file has the hash written below at build time, so two editions cannot mix.
   Kill switch: {"radnik": false} in research/dzep.json. Then the list is null and the worker removes itself and its copies. */
'use strict';
const PECAT = /*PECAT*/{"dzep.html":{"v":"aeadf5a6fa7c3547","f":[["dzep.html","13eadfe52b599c911defb1dccfe35aef92c6086d65aa4dac8b45aff671a59d34"],["dzep.css","5838c70ae76ababbfe45ac27b19d92c703aecedeeffe28e7a3322c7bbbb23623"],["alati-nav.css","f030c9acde81f95f7c702fb325395ac6b41875c83f43696c552a44168c87091f"],["dzep.js","1603591540536f6d78135ef9c88c6661b9c0b381f24527c3a6308de19e66eab2"],["pismo.js","3334c719f76ae1fc72f0e5cf1a9ff16d9113da907f96bbf3d0e8290ad1737e69"],["follow-feed.js","20514856dd54dd3be3adf353313f1968b7f00f43ebf1c392dcf95c86698f5ce1"],["dzep.webmanifest","9e5379218003ae105a110f7f5fd07c7e4efd7f6c2613d87fa99ff79823b5c3c6"],["assets/favicon.svg","961218fa180e08ade0619a6fd051b3179df21e99f9467d0aafe0cc3080f5d201"],["assets/dzep/ikona-192.png","423e330219be52dee331059909fb7306d91f328fd475c86e1033cda23d6b6c5d"],["dzep-data/price.json","8f0328c55bcb99f5fcba5f9ef8dcea3ca29a46c0f2dd565a970d0f5e9cda08df"],["dzep-data/promene.json","03fe739f5ef5dc626eed18a5db0c458b0104a2b2520ce211cc3aac2e64d39c80"],["dzep-data/pitanja.json","2c16e685072e5d34736e916bf7e0239e1c26e0525bde2db481c79029a05304c7"]]},"nadlezni.html":{"v":"a3fc4f504c02cbf2","f":[["nadlezni.html","1ba90deb2c655d833fb3dbf40287934dc828852a52a33d42452f095320f1e381"],["nadlezni-engine.js","65beec9e1f1ada00a7760dc3cf2dbf82ed4b26f395960b5d1434e515af8b490a"],["nadlezni-view.js","b9a5147c5db008e40d4da16a41b2f8100766194d5ede34ee1d15fc3c41141984"],["nadlezni-view.css","4f40d02f1a94d145b13c17220b0b132ea9fa7702428ac1010df7760e47810cf4"],["alati-nav.css","f030c9acde81f95f7c702fb325395ac6b41875c83f43696c552a44168c87091f"],["pismo.js","3334c719f76ae1fc72f0e5cf1a9ff16d9113da907f96bbf3d0e8290ad1737e69"],["assets/favicon.svg","961218fa180e08ade0619a6fd051b3179df21e99f9467d0aafe0cc3080f5d201"],["nadlezni-data/osnova.json","cdf58969f146cd7258d0c2e0848fde1a15e78613c45305f120359651d57820db"]]}}/*KRAJ*/;
const PREFIX = 'dosije-dzep:';
const page = new URL(self.registration.scope).pathname.split('/').pop();
const part = PECAT && PECAT[page];
const root = new URL('./', self.location.href);
const mine = PREFIX + page + ':';
const NAME = part ? mine + part.v : '';
const list = new Map((part ? part.f : []).map(([file, sha]) => [new URL(file, root).pathname, [new URL(file, root).href, sha]]));

async function hex(buffer) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buffer))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function take([url, sha]) {
  // First as the browser has it; if that copy is of another edition, straight from the server.
  for (const cache of ['no-cache', 'reload']) {
    const r = await fetch(url, { cache, credentials: 'same-origin' });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    const body = await r.arrayBuffer();
    if (await hex(body) === sha) return [url, new Response(body, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } })];
  }
  throw new Error(`another edition: ${url}`);
}
self.addEventListener('install', (event) => {
  if (!part) { self.skipWaiting(); return; }
  event.waitUntil((async () => {
    const files = await Promise.all([...list.values()].map(take));   // all or nothing
    const cache = await caches.open(NAME);
    await Promise.all(files.map(([url, r]) => cache.put(url, r)));
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(part ? mine : PREFIX) && name !== NAME) await caches.delete(name);
    if (part) await self.clients.claim(); else await self.registration.unregister();
  })());
});
self.addEventListener('message', (event) => {
  if (event.data === 'predji') self.skipWaiting();
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url), known = url.origin === root.origin && list.get(url.pathname);
  if (!known || request.cache === 'reload') return;
  event.respondWith(caches.open(NAME).then((cache) => cache.match(known[0])).then((hit) => hit || fetch(request)));
});
