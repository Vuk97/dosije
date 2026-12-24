/* Досије у џепу: keeps one whole edition of a page on the phone, nothing else.
   Registered once per page with the page itself as the scope (dzep.html, nadlezni.html), so the rest of the site never
   passes through here. It answers only for the files on its list; everything else, and every HEAD request, goes to the
   network untouched: izborna-tisina.js, izbori-27.html (the clock of the server) and the big files of the graph.
   An edition is saved only if every file has the hash written below at build time, so two editions cannot mix.
   Kill switch: {"radnik": false} in research/dzep.json. Then the list is null and the worker removes itself and its copies. */
'use strict';
const PECAT = /*PECAT*/{"dzep.html":{"v":"7b9e8aed390d0cf1","f":[["dzep.html","56536e8db7f210b6b231d502d2c4bacc7bcb9f755e0eb48a0bfa7b2fa7c52e01"],["dzep.css","5838c70ae76ababbfe45ac27b19d92c703aecedeeffe28e7a3322c7bbbb23623"],["dzep.js","3a5c71fcf07f581968e04dde13b17fde2ae8a0c1e8984d7c13804ea266700a69"],["pismo.js","27b49dacc57ed85b62aba8ef3da30458013b13343add1e98dc9e31987599213e"],["follow-feed.js","20514856dd54dd3be3adf353313f1968b7f00f43ebf1c392dcf95c86698f5ce1"],["dzep.webmanifest","e56e4ddfd2019126e3f4b866836a4a46e0dd0ee9b30b1d79afa07cb5966f7baf"],["assets/favicon.svg","961218fa180e08ade0619a6fd051b3179df21e99f9467d0aafe0cc3080f5d201"],["assets/dzep/ikona-192.png","423e330219be52dee331059909fb7306d91f328fd475c86e1033cda23d6b6c5d"],["dzep-data/price.json","5f82aa9feae8110eb5ff837b85cfb2d12fe761054c5ffc00522e1dfda50e9202"],["dzep-data/promene.json","9cfd76833a938880b96ee6d6e6a2e5827ab6969f8a083fca1d77d4ca104c4601"],["dzep-data/pitanja.json","03ab47f94673eb14a2f0f46e99988317ee70afdb5d8f62c7b429492a2a757739"]]},"nadlezni.html":{"v":"d059b68a91e1fbae","f":[["nadlezni.html","b558c8e82b520a8988d90485f7b704585cc412953f911c0b2a81c7fcf69b4d23"],["nadlezni-engine.js","65beec9e1f1ada00a7760dc3cf2dbf82ed4b26f395960b5d1434e515af8b490a"],["nadlezni-view.js","1b145c7ce142af198215b9799b2a0739dc0ae76de3df9c14a6714203b9729585"],["nadlezni-view.css","4f40d02f1a94d145b13c17220b0b132ea9fa7702428ac1010df7760e47810cf4"],["pismo.js","27b49dacc57ed85b62aba8ef3da30458013b13343add1e98dc9e31987599213e"],["assets/favicon.svg","961218fa180e08ade0619a6fd051b3179df21e99f9467d0aafe0cc3080f5d201"],["nadlezni-data/osnova.json","f63cc0c6655006d4894c47caf6bc64934c280699cdb0ffaab0beb960e2d26f90"]]}}/*KRAJ*/;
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
