/* The page of the extension: the trial runs the very reader that is in the package (dodatak-fajlovi/citac.js) on the
   article of this page. The record is fetched only when the reader presses the button. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id), button = $('dd-pokreni'), say = (text) => { $('dd-poruka').textContent = text; };
  const json = (name) => fetch(name).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
  let ready = null, pending = false;
  const load = () => (ready = ready || Promise.all([
    new Promise((done, fail) => { const s = document.createElement('script'); s.src = 'dodatak-fajlovi/citac.js'; s.onload = done; s.onerror = fail; document.head.append(s); }),
    json('rentgen-data/osnova.json'), json('rentgen-data/zapis.json'), json('vlast-data/osnova.json'),
  ]).then(([, osnova, zapis, vlast]) => ({osnova, zapis, vlast})).catch((error) => { ready = null; throw error; }));
  function state() {
    const open = Boolean(self.DOSIJE_DODATAK && self.DOSIJE_DODATAK.otvoren());
    document.body.classList.toggle('dd-otvoren', open);
    button.textContent = open ? 'Уклони налаз' : 'Прочитај овај чланак';
  }
  button.addEventListener('click', async () => {
    if (pending) return;
    pending = true;
    button.setAttribute('aria-disabled', 'true');
    try {
      say('Учитавање записа…');
      let podaci;
      try { podaci = await load(); } catch { say('Запис није учитан. Провери везу са интернетом и покушај поново.'); return; }
      const open = self.DOSIJE_DODATAK.prebaci({podaci, deo: $('dd-clanak')});
      state();
      say(open ? 'Налаз је отворен. Притисни подвучену реч или ред у панелу.' : 'Налаз је уклоњен.');
    } finally {
      pending = false;
      button.removeAttribute('aria-disabled');
    }
  });
  // The panel has its own button for closing.
  new MutationObserver(state).observe(document.documentElement, {childList: true});
  const link = $('dd-dugme');
  link.setAttribute('href', self.RentgenView.bookmarklet(new URL('rentgen.html', location.href).href.split(/[?#]/)[0]));
  link.addEventListener('click', (e) => { e.preventDefault(); say(''); link.focus(); });
})();
