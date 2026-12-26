/* One choice made on „Скенер" for the page it opens: an id that Досије already has, never a word of the reader's document.
   It waits in this tab's session storage, so it stands in no address, and is taken away as it is read. This file only
   reads and removes; skener-view.js is the one place that writes. */
(function (root) {
  const KEY = 'dosije.predaja.v1', FORM = /^\?(?:problem|predmet|ko)=[a-z0-9-]{1,120}$/;
  root.DOSIJE_PREDAJA = (page) => {
    try {
      const x = JSON.parse(root.sessionStorage.getItem(KEY));
      if (!x || x.strana !== page) return '';
      root.sessionStorage.removeItem(KEY);
      return FORM.test(x.upit) ? x.upit : '';
    } catch (_) { return ''; }
  };
}(typeof window === 'undefined' ? globalThis : window));
