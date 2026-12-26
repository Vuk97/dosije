(function () {
  'use strict';
  // The share address follows wherever this copy of Dosije is published (GitHub Pages,
  // a mirror or a local server), so no domain is hard-coded.
  const base = new URL('./', location.href).href;
  // Static link previews exist for sections, cases and organizations. People open by direct link.
  const previewKinds = new Set(['slucaj', 'subjekt']);
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const sections = new Set(['ljudi', 'subjekti', 'slucajevi', 'mreza', 'nalazi', 'optuzeni', 'izvori', 'hronologija', 'registar', 'istrazivanje', 'registar-imovine', 'imovina', 'javne-izjave', 'mediji', 'novac', 'poredjenje', 'tragovi', 'signali', 'revizija', 'o-projektu', 'metodologija', 'pravno', 'zasluge', 'doprinesi']);
  const validId = /^[A-Za-z0-9][A-Za-z0-9._~-]*$/;

  function urlForHash(hash) {
    const routePath = hash.replace(/^#\/?/, '').split('?')[0];
    const parts = routePath.split('/');
    const route = parts[0];
    const supported = parts.length === 1 && (!route || sections.has(route)) ||
      parts.length === 2 && (route === 'imovina' && parts[1] === 'poredjenje' ||
        ['osoba', 'subjekt', 'slucaj'].includes(route) && validId.test(parts[1]));
    if (!supported) return null;
    const direct = local || parts.length === 2 && !previewKinds.has(route) && !(route === 'imovina');
    const url = direct ? new URL(base) : new URL('share/' + (routePath || 'pocetna') + '/', base);
    const queryIndex = hash.indexOf('?');
    const query = new URLSearchParams(queryIndex === -1 ? '' : hash.slice(queryIndex + 1));
    query.delete('__dosije_route');
    if (direct) url.hash = '#/' + routePath + (query.toString() ? '?' + query : '');
    else url.search = query.toString();
    return url.href;
  }

  function mount() {
    const hash = location.hash;
    const url = urlForHash(hash);
    const main = document.querySelector('#main');
    if (!url || !main || main.querySelector('[data-preview-share]')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.previewShare = '';
    button.className = 'button secondary preview-share';
    button.textContent = 'Копирај везу за дељење';
    let click = 0;
    const current = token => token === click && location.hash === hash &&
      document.querySelector('#main') === main && main.contains(button);
    button.addEventListener('click', async () => {
      const token = ++click;
      if (!current(token)) return;
      try {
        await navigator.clipboard.writeText(url);
        if (current(token)) button.textContent = 'Веза је копирана';
      } catch (_) {
        if (!current(token)) return;
        window.prompt('Копирајте везу:', url);
        if (current(token)) button.textContent = 'Копирај везу за дељење';
      }
    });
    const intro = main.querySelector('.directory-shell-intro, .scene-intro, .page-header');
    if (intro) intro.append(button);
    else main.append(button);
  }

  window.DOSIJE_PREVIEW_SHARE = {urlForHash, mount};
}());
