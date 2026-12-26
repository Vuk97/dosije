/* One script switch for the standalone pages. The site keeps the reader's choice in this browser
   (dosije.workspace.v1, field „script", written by app.js); these pages follow it and offer the same
   LAT/ЋИР button. The records stay Cyrillic: only what is drawn is transliterated, and the original of
   every changed text is kept, so switching back restores it exactly. Addresses, form fields and
   anything inside translate="no" are never touched.
   It also closes the menu „Сви алати" (alati-nav.css), because it is the one script all these pages share. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_PISMO = api.mount(root);
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';
  const KEY = 'dosije.workspace.v1';
  const LOW = {а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š'};
  const CYR = /[\u0400-\u04ff]/;
  // An address is one piece up to a space, quote or bracket; a word is a run of letters.
  const PIECE = /(?:https?:\/\/|www\.)[^\s"'<>]+|[\u0400-\u04ff]+/g;
  const isUp = (c) => !!c && c !== c.toLowerCase();
  function word(w, before, after) {
    if (/^(https?:|www\.)/.test(w)) return w;
    if ([...w].some((c) => !LOW[c.toLowerCase()])) return w;      // a letter Serbian does not have: a foreign word
    let out = '';
    for (let i = 0; i < w.length; i += 1) {
      const c = w[i], t = LOW[c.toLowerCase()];
      if (!isUp(c)) { out += t; continue; }
      // ЉУБА is LJUBA, Љуба is Ljuba; a letter alone is Lj unless it stands next to another capital
      const next = w[i + 1], prev = w[i - 1];
      const shout = t.length > 1 && (next ? isUp(next) : prev ? isUp(prev) : isUp(before) || isUp(after));
      out += shout ? t.toUpperCase() : t[0].toUpperCase() + t.slice(1);
    }
    return out;
  }
  const latin = (text) => String(text).replace(PIECE, (w, at, all) => word(w, all[at - 1], all[at + w.length]));

  const ATTRS = ['placeholder', 'aria-label', 'aria-valuetext', 'title', 'alt', 'data-day'];
  // On a phone the button sits beside the site's name, so the bar does not grow by a row.
  const CSS = 'body>header .pismo{margin-left:auto;min-height:40px;min-width:48px;padding:.2rem .7rem;border:1px solid #789786;border-radius:6px;background:transparent;color:#eaf5e5;font-family:inherit;font-size:.9rem;font-weight:800;line-height:1;cursor:pointer}'
    + 'body>header .pismo:focus-visible{outline:3px solid #ffda91;outline-offset:2px}'
    + '@media(min-width:761px){body>header>nav{flex:1 1 0;min-width:0;font-size:.95rem}}'
    + '@media(max-width:760px){body>header>*{order:2}body>header>a:first-child{order:0}body>header>.pismo{order:1}body>header::after{content:"";order:1;flex-basis:100%}}';
  const SKIP = 'script,style,textarea,input,[translate="no"]';

  /* The menu closes with Escape, with a press or a tab outside it, after a choice, and when the reader comes back to the page. */
  function menu(win, bar) {
    const doc = win.document, box = bar.querySelector('details.alati-svi'), row = bar.querySelector('nav');
    const here = row && row.querySelector('[aria-current="page"]');
    if (here && row.scrollWidth > row.clientWidth) row.scrollLeft = here.offsetLeft - row.offsetLeft - 24;
    if (!box) return;
    const away = (e) => { if (box.open && !box.contains(e.target)) box.open = false; };
    doc.addEventListener('pointerdown', away);
    doc.addEventListener('focusin', away);
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary').focus(); } });
    box.addEventListener('click', (e) => { if (e.target.closest('a')) box.open = false; });
    win.addEventListener('pageshow', (e) => { if (e.persisted) box.open = false; });
  }

  function mount(win) {
    const doc = win.document;
    const store = (() => { try { return win.localStorage; } catch (_) { return null; } })();
    const forced = (() => { try { return new URLSearchParams(win.location.search).get('pismo'); } catch (_) { return null; } })();
    const saved = () => { try { return JSON.parse(store.getItem(KEY)).script === 'lat' ? 'lat' : 'cyr'; } catch (_) { return 'cyr'; } };
    let now = forced === 'lat' || forced === 'cyr' ? forced : saved(), button = null, watcher = null;
    const texts = new WeakMap(), attrs = new WeakMap();

    /* Only the one field changes. A copy this page cannot read is left as it is: it may hold the reader's work. */
    function keep() {
      try {
        const raw = store.getItem(KEY), value = raw === null ? {version: 1, saved: [], drafts: []} : JSON.parse(raw);
        if (!value || typeof value !== 'object' || value.version !== 1) return;
        value.script = now;
        store.setItem(KEY, JSON.stringify(value));
      } catch (_) { /* the choice lasts while the page is open */ }
    }
    function onText(node) {
      const old = texts.get(node), text = node.nodeValue;
      if (now === 'cyr') { if (old && old.out === text) node.nodeValue = old.src; return; }
      if (!CYR.test(text) || (node.parentElement && node.parentElement.closest(SKIP))) return;
      const out = latin(text);
      if (out !== text) { texts.set(node, {src: text, out}); node.nodeValue = out; }
    }
    function onAttr(el, name) {
      const text = el.getAttribute(name);
      if (text === null) return;
      const mine = attrs.get(el) || {}, old = mine[name];
      if (now === 'cyr') { if (old && old.out === text) el.setAttribute(name, old.src); return; }
      if (!CYR.test(text) || el.closest('[translate="no"]')) return;
      const out = latin(text);
      if (out !== text) { mine[name] = {src: text, out}; attrs.set(el, mine); el.setAttribute(name, out); }
    }
    const NAMED = ATTRS.map((a) => `[${a}]`).join(',');
    function under(node) {
      if (node.nodeType === 3) { onText(node); return; }
      if (node.nodeType !== 1) return;
      const walk = doc.createTreeWalker(node, 4), list = [];
      while (walk.nextNode()) list.push(walk.currentNode);
      list.forEach(onText);
      for (const el of [node, ...node.querySelectorAll(NAMED)]) for (const a of ATTRS) if (el.hasAttribute(a)) onAttr(el, a);
    }
    function apply() {
      if (watcher) watcher.disconnect();
      under(doc.documentElement);
      doc.documentElement.setAttribute('lang', now === 'lat' ? 'sr-Latn' : 'sr-Cyrl');
      if (button) button.textContent = now === 'lat' ? 'ЋИР' : 'LAT';
      if (now !== 'lat' || !win.MutationObserver) return;
      watcher = watcher || new win.MutationObserver((changes) => {
        for (const c of changes) {
          if (c.type === 'childList') c.addedNodes.forEach(under);
          else if (c.type === 'characterData') onText(c.target);
          else onAttr(c.target, c.attributeName);
        }
      });
      watcher.observe(doc.documentElement, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS});
    }
    function set(next, quiet) {
      now = next === 'lat' ? 'lat' : 'cyr';
      if (!quiet) keep();
      apply();
      if (win.dispatchEvent && win.Event) win.dispatchEvent(new win.Event('dosije-pismo'));
    }
    const bar = doc.querySelector('body > header');
    if (bar) {
      button = doc.createElement('button');
      button.type = 'button';
      button.setAttribute('translate', 'no');
      button.setAttribute('aria-label', 'Промени писмо / Promeni pismo');
      button.className = 'pismo';
      const style = doc.createElement('style');
      style.textContent = CSS;
      doc.head.appendChild(style);
      button.addEventListener('click', () => set(now === 'lat' ? 'cyr' : 'lat'));
      bar.appendChild(button);
      if (bar.querySelector && win.addEventListener) menu(win, bar);
    }
    apply();
    if (win.addEventListener) {
      win.addEventListener('storage', (e) => { if (e.key === KEY && !forced && saved() !== now) set(saved(), true); });
      win.addEventListener('pageshow', (e) => { if (e.persisted && !forced && saved() !== now) set(saved(), true); });
    }
    /* text(): what a copy button or a readable file should hold. apply(): for a caller that prints right after drawing. */
    return {latin, apply, set, text: (value) => (now === 'lat' ? latin(value) : String(value)), get script() { return now; }};
  }
  return {latin, mount};
});
