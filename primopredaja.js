/* A text or files the reader put in the box on the home page, handed to „Рентген" or „Скенер" in this browser.
   They wait in the browser's own store (IndexedDB) only while the other page opens: taken once and deleted as they are
   taken, and refused after two minutes. Nothing is sent, and nothing of it stands in an address. */
(function (root) {
  'use strict';
  const NAME = 'dosije-primopredaja', SHELF = 'jednom', WAIT = 120000, SIGN = '#iz-kutije';
  const open = () => new Promise((done, fail) => {
    const ask = root.indexedDB.open(NAME, 1);
    ask.onupgradeneeded = () => ask.result.createObjectStore(SHELF);
    ask.onsuccess = () => done(ask.result);
    ask.onerror = ask.onblocked = () => fail(ask.error || new Error('store'));
  });
  const step = async (work) => {
    const db = await open();
    try {
      return await new Promise((done, fail) => {
        const t = db.transaction(SHELF, 'readwrite'), box = {};
        work(t.objectStore(SHELF), box);
        t.oncomplete = () => done(box.value);
        t.onerror = t.onabort = () => fail(t.error || new Error('store'));
      });
    } finally { db.close(); }
  };
  /* put('skener.html', {files}) or put('rentgen.html', {tekst}); false when this browser keeps nothing */
  const put = (page, data) => step((shelf) => { shelf.clear(); shelf.put({page, at: Date.now(), data}, 'x'); }).then(() => true, () => false);
  const clear = () => step((shelf) => { shelf.clear(); }).then(() => true, () => false);
  const take = (page) => step((shelf, box) => { const got = shelf.get('x'); got.onsuccess = () => { box.value = got.result; shelf.clear(); }; })
    .then((x) => (x && x.page === page && Date.now() - x.at < WAIT ? x.data : null), () => null);
  /* For the page that receives: null unless it was opened from the box. The sign leaves the address at once. */
  function arrived(page) {
    if (root.location.hash !== SIGN) return null;
    try { root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (_) { /* the page works without it */ }
    return take(page);
  }
  root.DOSIJE_PRIMOPREDAJA = {put, take, clear, arrived, SIGN};
}(window));
