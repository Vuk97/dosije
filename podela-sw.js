/* „Подели" from another app on the phone: takes the shared text and hands it to rentgen.html.
   The phone sends it as a POST to ./podela, an address that does not exist on the server; this worker answers it, so the
   text never leaves the phone and never stands in an address. It waits only in the memory of this worker, at most a minute,
   and is given once. Registered by dzep.js apart from the worker that keeps the pages, because sharing must be caught
   also when the reader has turned the offline copies off. Handles nothing but its own address. */
'use strict';
const root = new URL('./', self.location.href), PAGE = new URL('rentgen.html', root).href, MOST = 60000, WAIT = 60000;
let waiting = null, release = () => {};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const part = (form, name, most) => { const v = form.get(name); return typeof v === 'string' ? v.slice(0, most) : ''; };
async function take(event) {
  try {
    const form = await event.request.formData();
    waiting = { tekst: part(form, 'tekst', MOST), naslov: part(form, 'naslov', 500), adresa: part(form, 'adresa', 500) };
  } catch { waiting = { tekst: '', naslov: '', adresa: '' }; }
  // The page itself needs the connection. Asked before the text is handed on, so the reader does not end on an error.
  if (!await fetch(PAGE, { method: 'HEAD' }).then((r) => r.ok, () => false)) {
    waiting = null;
    return new Response('<!doctype html><html lang="sr-Cyrl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Нема интернета</title><body style="font:18px/1.5 system-ui;margin:2rem;background:#0f2a2b;color:#eef1df"><h1>Нема интернета</h1><p>Рентген чланка ради само кад имаш везу. Текст није сачуван. Подели га поново кад се повежеш.</p><p><a style="color:#f1c77f" href="dzep.html">Отвори Досије у џепу</a></p>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  return Response.redirect(`${PAGE}#podeljeno`, 303);
}
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== root.origin || url.pathname !== `${root.pathname}podela`) return;
  if (event.request.method !== 'POST') { event.respondWith(Response.redirect(PAGE, 303)); return; }
  release();
  const kept = new Promise((done) => { const timer = setTimeout(() => { waiting = null; done(); }, WAIT); release = () => { clearTimeout(timer); done(); }; });
  event.respondWith(take(event));
  event.waitUntil(kept);                                                         // the browser must not stop the worker before the page asks
});
self.addEventListener('message', (event) => {
  const port = event.ports[0], from = event.source && event.source.url ? event.source.url.split(/[?#]/)[0] : '';
  if (event.data !== 'dosije-daj' || !port || from !== PAGE) return;
  port.postMessage(waiting);
  waiting = null;
  release();
});
