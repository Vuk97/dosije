/* Dosije public investigation links. These are bookmarks, not evidence edges. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DosijeTrailNav = api;
}(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const PREFIX = '#/trag/v1/';
  const EMPTY = '#/trag';
  const MAX_STEPS = 8;
  const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}(?![\s\S])/;
  const KINDS = Object.freeze({
    case: id => '#/slucaj/' + id,
    person: id => '#/osoba/' + id,
    entity: id => '#/subjekt/' + id,
    source: id => '#/izvori?source=' + id
  });
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function registry(publicIds) {
    const lists = new Map();
    for (const kind of Object.keys(KINDS)) {
      const keys = publicIds && own(publicIds, kind) ? publicIds[kind] : [];
      const set = new Set();
      for (const id of Array.isArray(keys) || keys instanceof Set ? keys : []) if (typeof id === 'string' && ID.test(id)) set.add(id);
      lists.set(kind, set);
    }

    function allow(step) {
      return !!(step && typeof step.kind === 'string' && typeof step.id === 'string' &&
        ID.test(step.id) && lists.get(step.kind)?.has(step.id));
    }

    function normalize(steps) {
      if (!Array.isArray(steps) || steps.length === 0 || steps.length > MAX_STEPS) return null;
      const seen = new Set(), clean = [];
      for (const step of steps) {
        if (!allow(step)) return null;
        const {kind, id} = step, key = kind + ':' + id;
        if (seen.has(key)) return null;
        seen.add(key);
        clean.push(Object.freeze({kind, id}));
      }
      return Object.freeze(clean);
    }

    function encode(steps) {
      const clean = normalize(steps);
      return clean && PREFIX + clean.map(({kind,id}) => kind + ':' + id).join('/');
    }

    function parse(hash) {
      if (typeof hash !== 'string' || !hash.startsWith(PREFIX)) return null;
      // No URL-decoding, wildcards, search strings, arbitrary slugs or silent drops.
      if (hash.length > PREFIX.length + MAX_STEPS * 105) return null;
      const steps = hash.slice(PREFIX.length).split('/').map(token => {
        const parts = token.split(':');
        return parts.length === 2 ? {kind:parts[0],id:parts[1]} : null;
      });
      const clean = normalize(steps);
      return clean && encode(clean) === hash ? clean : null;
    }

    function href(step) {
      return allow(step) ? KINDS[step.kind](step.id) : null;
    }

    function shareUrl(steps, base) {
      const hash = encode(steps);
      if (!hash) return null;
      let url;
      try { url = new URL(base); } catch { return null; }
      if (!['http:','https:'].includes(url.protocol) || url.username || url.password) return null;
      url.search = '';
      url.hash = hash;
      return url.href;
    }

    return Object.freeze({allow, normalize, encode, parse, href, shareUrl});
  }

  // Setting the native hash yields one real Back/Forward entry. No browser state
  // keys, localStorage, query strings, private note data, analytics or requests.
  function history(win, index, onChange) {
    let last = null;
    function read() {
      const hash = win.location.hash;
      if (last === hash) return;
      last = hash;
      if (hash === EMPTY) return onChange({state:'empty',steps:null});
      if (!hash.startsWith('#/trag/')) return onChange({state:'outside', steps:null});
      const steps = index.parse(hash);
      onChange({state:steps ? 'ready' : 'unavailable', steps});
    }
    function open(steps) {
      const hash = Array.isArray(steps) && steps.length === 0 ? EMPTY : index.encode(steps);
      if (!hash) return false;
      if (win.location.hash !== hash) win.location.hash = hash;
      return true;
    }
    win.addEventListener('hashchange', read);
    win.addEventListener('popstate', read);
    read();
    return Object.freeze({open, dispose() {
      win.removeEventListener('hashchange', read);
      win.removeEventListener('popstate', read);
    }});
  }

  // Call with a user gesture. Fall back to a selectable normal text control
  // without pretending the URL reached the clipboard.
  async function copy(win, index, steps, {input, status}) {
    const url = index.shareUrl(steps, win.location.href);
    if (!url) {
      if (input) { input.value = ''; input.hidden = true; }
      if (status) status.textContent = 'Веза није доступна.';
      return 'unavailable';
    }
    try {
      if (!win.navigator?.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await win.navigator.clipboard.writeText(url);
      if (input) { input.value = ''; input.hidden = true; }
      if (status) status.textContent = 'Веза је копирана.';
      return 'copied';
    } catch {
      if (input) {
        input.hidden = false;
        input.readOnly = true;
        input.value = url;
        input.focus();
        input.select();
        if (typeof input.setSelectionRange === 'function') input.setSelectionRange(0, url.length);
      }
      if (status) status.textContent = 'Копирајте везу из поља.';
      return 'manual';
    }
  }

  function bindShare(win, index, {button, input, status, getSteps}) {
    let copying = false;
    async function onClick() {
      if (copying) return;
      copying = true;
      try { await copy(win, index, getSteps(), {input, status}); }
      finally { copying = false; }
    }
    button.addEventListener('click', onClick);
    return () => button.removeEventListener('click', onClick);
  }

  return Object.freeze({PREFIX, EMPTY, MAX_STEPS, registry, history, copy, bindShare});
}));
