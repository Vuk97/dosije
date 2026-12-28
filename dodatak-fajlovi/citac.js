/* Досије уз вест. Made by scripts/build_dodatak.py from the files named below. */
(() => {
if (self.DOSIJE_DODATAK) return;
const files = {
"izborna-tisina.js"(module, exports, require) {
/* Election silence, on every page: while it lasts nothing on the page pairs a presidential candidate with the vote.
   Loaded in <head>, before the page draws anything. What it hides comes back by itself when the silence ends.
   A second round needs its window at the end of SILENCE here and in izbori-27.js (a test keeps the two equal), nowhere else:
   scripts/tisina_izdanje.cjs, which cleans the files no script can cover, and the texts below read it from here. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_TISINA = api; api.page = api.start(root); }
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const SILENCE = [{ from: '2026-12-25T00:00:00+01:00', to: '2026-12-27T20:00:00+01:00' }];
  const CASE = 'izbori-za-predsednika-republike-2026';
  const PEOPLE = ['ivica-dacic', 'bogoljub-karic', 'registry-person-35967'];
  const windows = SILENCE.map(w => ({ from: Date.parse(w.from), to: Date.parse(w.to) }));
  const LAST = Math.max(...windows.map(w => w.to));
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const END = SILENCE.at(-1).to.replace(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d).*$/, (_, y, m, d, h, min) => `${+d}. ${MONTHS[m - 1]} у ${h}.${min}`);
  const LINE = `Сакривено током изборне тишине, до ${END}.`;
  // An edition is cleaned while a silence lasts and from a day before it, because its files stay up when the silence starts.
  const editionQuiet = ms => !Number.isFinite(ms) || windows.some(w => ms >= w.from - 864e5 && ms < w.to);
  const isSilent = ms => !Number.isFinite(ms) || windows.some(w => ms >= w.from && ms < w.to);
  const nextChange = ms => { const l = windows.flatMap(w => [w.from, w.to]).filter(t => t > ms); return l.length ? Math.min(...l) : null; };

  /* One pattern for Cyrillic, Latin with and without diacritics, and web addresses:
     a letter stands for all its forms, 1 = ђ/đ/dj, 3 = њ/nj, _ = any separator,
     * = the rest of the word, 4 = a case ending, 5 = end of the word, ~ = a short gap. */
  const FORMS = { a: 'aа', b: 'bб', c: 'cčćцчћ', d: 'dд', e: 'eе', f: 'fф', g: 'gг', h: 'hх', i: 'iи', j: 'jј', k: 'kк', l: 'lл', m: 'mм', n: 'nн', o: 'oо', p: 'pп', r: 'rр', s: 'sšсш', t: 'tт', u: 'uу', v: 'vв', z: 'zžзж' };
  const OTHER = { 1: '(?:đ|ђ|dj|d)', 3: '(?:nj|њ)', _: '[^\\p{L}\\d]{1,8}', '*': '\\p{L}*', 4: '\\p{L}{0,3}(?!\\p{L})', 5: '(?!\\p{L})', '~': '[^]{0,60}?' };
  const source = p => p.replace(/[a-z1345_*~]/g, c => OTHER[c] || `[${FORMS[c]}]`);
  const rx = (list, flags = 'iu') => new RegExp(`(?:^|[^\\p{L}])(?:${list.map(source).join('|')})`, flags);

  const NAME = rx(['(?:saicic|dacic|karic)4']);
  // These say it even without a name: the case, the roles in it and the acts of the commission about the candidates.
  const VOTE = ['izbor*_za_predsednika_republike_(?:27|2026)', 'kandidat*_za_predsednika_(?:republik|srbij)*', 'kandidat*_na_izborima_za_predsednika',
    'kandidatur*~rik5', 'rik5~kandidatur*', 'proglasen*_kandidatur*', 'redosled*_kandidat*', 'list*_(?:od|sa|s)_tri_kandidat*'];
  // On the profile of a candidate, or beside the name.
  const ELECTION = ['predsednick*_(?:izbor|kandidat|kampa3|trk)*', 'izbor*_za_predsednika_(?:republik|srbij|drzav)*', 'glasack*_listic*', 'predsednicki_izbori_2026'];
  const ANY = ['kandid*', 'candida*', 'presidential*', 'nema_predaje', 'studenti_ponovo_pobe1uj*'];
  const KEY = rx(VOTE), STRONG = rx([...VOTE, ...ELECTION]), PAIR = rx([...ELECTION, ...ANY]);
  // Asked in a search box: then the bare names would be the answer.
  const QUESTION = rx([...VOTE, ...ELECTION, 'kandid*', 'izbor*']);
  // The short description of a candidate ends with the candidacy; the rest of it stays.
  const TAIL = new RegExp(`(?:[;,]|^)\\s*(?:${source('kandidat_za_predsednika_republike_na_izborima')}(?:\\s+27\\.(?:\\s*${source('dec')}\\p{L}*\\.?(?:\\s*2026)?)?)?[.…]*|${source('kandidat_za_pred*')}(?:\\s+[\\p{L}]+){0,3}\\s*\\d*\\.?…)`, 'iu');
  const QUICK = /канди|kandi|candi|избор|izbor|листић|listi[cć]|предаје|predaje|presidential|дачић|карић|саичић|da[cč]i[cć]|kari[cć]|sai[cč]i[cć]/i;

  const plain = text => { try { return /%[0-9a-f]{2}/i.test(text) ? decodeURIComponent(text) : text; } catch { return text; } };
  function hits(value, about = false) {
    const text = plain(String(value || ''));
    if (!QUICK.test(text)) return false;
    return text.includes(CASE) || KEY.test(text) || (about && STRONG.test(text)) || (NAME.test(text) && PAIR.test(text));
  }
  const named = text => NAME.test(text), question = text => QUESTION.test(plain(String(text || '').replace(/\+/g, ' ')));
  const strip = text => TAIL.test(text) ? text.replace(TAIL, m => /^[;,]/.test(m) && /[.…]$/.test(m) ? '.' : '') : text;
  // Records without what must not be shown: for pages that make a file out of the data. A value that is left out is undefined.
  function without(v) {
    if (typeof v === 'string') return hits(v) ? undefined : strip(v);
    if (Array.isArray(v)) { const whole = v.some(x => typeof x === 'string' && hits(strip(x))); return whole ? undefined : v.map(without).filter(x => x !== undefined); }
    if (!v || typeof v !== 'object') return v;
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      const y = typeof x === 'string' ? (hits(strip(x)) ? undefined : strip(x)) : without(x);
      if (y !== undefined) out[k] = y; else if (typeof x === 'string') return undefined;
    }
    return out;
  }
  const about = address => PEOPLE.some(id => plain(address).includes(id));

  function start(win) {
    const doc = win.document, page = doc.documentElement;
    const home = doc.currentScript ? doc.currentScript.src.replace(/izborna-tisina\.js.*$/, '') : '';
    const MEMO = 'dosije-tisina-prosla';
    if (/\/izbori-27\.html$/.test(win.location.pathname)) return null;            // has its own, stricter rule
    try { if (Number(win.localStorage.getItem(MEMO)) >= LAST) return null; } catch { /* no storage */ }

    /* The server's Date header decides, not the visitor's clock. It is asked for only when there is something to hide.
       Without an answer everything stays hidden. */
    const clock = { offset: 0, slack: 1000, sure: false };
    const now = () => win.Date.now() + clock.offset;
    const silent = () => !clock.sure || isSilent(now()) || isSilent(now() + clock.slack);
    let asking = null, timer = 0, on = false, watcher = null;
    function ask() {
      return asking ||= (async () => {
        let verified = false;
        try {
          const sent = win.Date.now();
          const target = new URL(home + 'izbori-27.html', win.location.href);
          if (target.origin !== new URL(win.location.href).origin) throw new Error('foreign clock');
          const r = await win.fetch(target.href, { method: 'HEAD', cache: 'no-store', redirect: 'error' });
          if (r.ok !== true || r.redirected !== false || r.url !== target.href) throw new Error('unverified clock response');
          const server = Date.parse(r.headers.get('date') || '');
          if (Number.isFinite(server)) { clock.offset = server - win.Date.now(); clock.slack = 1000 + Math.max(0, win.Date.now() - sent); clock.sure = verified = true; }
        } catch { /* offline: stay hidden */ }
        // An already hidden page needs a fresh server observation before reveal.
        if (!verified && on) clock.sure = false;
        asking = null;
        decide();
      })();
    }
    function decide() {
      win.clearTimeout(timer);
      if (!clock.sure) timer = win.setTimeout(ask, 60000);
      else if (silent()) timer = win.setTimeout(ask, Math.min(600000, Math.max(1, (nextChange(now()) || 0) - now())));
      else {
        const next = nextChange(now());
        if (next === null) { try { win.localStorage.setItem(MEMO, String(LAST)); } catch { /* no storage */ } }
        else timer = win.setTimeout(() => { if (silent()) quiet(); ask(); }, Math.max(250, Math.min(next - now() - clock.slack, 3600000)));
        reveal();
      }
      if (clock.sure) route();
    }

    /* The case itself opens the page on how to vote. Until the time is known, nothing of it is drawn. */
    const onCase = () => plain(win.location.href).includes(CASE);
    function route() {
      if (!onCase()) { page.removeAttribute('data-tisina-cela'); return; }
      if (clock.sure && !silent()) { page.removeAttribute('data-tisina-cela'); return; }
      page.setAttribute('data-tisina-cela', '');
      if (clock.sure) win.location.replace(home + 'izbori-27.html');
      else ask().then(() => { if (!clock.sure && onCase()) win.location.replace(home + 'izbori-27.html'); });
    }

    const changed = new Map();                                                   // node or element -> what was there before
    const size = el => (el.textContent || '').length;
    const ITEM = 'li,tr,dd,article,option,blockquote,figure,[role=listitem],[role=option],[role=row]';
    const INLINE = /^(?:a|abbr|b|bdi|button|cite|code|em|h[1-6]|i|label|mark|q|s|small|span|strong|sub|sup|time|u)$/i;
    function itemOf(el) {
      if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
        const g = el.closest('g');
        return g && size(g) <= 400 ? g : el.closest('text,a') || el;
      }
      for (let c = el.closest(ITEM); c; c = c.parentElement && c.parentElement.closest(ITEM)) {
        if (size(c) <= 1500 && !c.querySelector('h1')) return c;
        if (size(c) > 1500) break;
      }
      const p = el.closest('p');
      if (p && size(p) <= 1500) return p;
      const link = el.closest('a,button');
      if (link && size(link) <= 1500 && !INLINE.test(link.parentElement?.tagName || '')) return link;
      let c = el;
      while (INLINE.test(c.tagName) && c.parentElement && c.parentElement !== doc.body && size(c.parentElement) <= 900 && !c.parentElement.querySelector('h1')) c = c.parentElement;
      return c;
    }
    // Neighbouring elements have no space between them in textContent, and a highlighted word is cut in two: both readings count.
    function spaced(el) { const w = doc.createTreeWalker(el, 4), out = []; while (w.nextNode()) out.push(w.currentNode.data); return out.join(' '); }
    const bad = el => {
      if (el.querySelector && el.querySelector('a[href*="izbori-27.html"]')) return false;
      const own = about(win.location.href);
      if (asked() && named(spaced(el))) return true;
      return hits(spaced(el), own) || hits(el.textContent, own) || linked(el);
    };
    const asked = () => question((/[?&](?:q|upit)=([^&]*)/.exec(win.location.href) || [])[1])
      || [...doc.querySelectorAll('input[type=search],input[role=combobox],input[name=q]')].some(i => question(i.value));
    const linked = el => [el, ...(el.querySelectorAll ? el.querySelectorAll('[href]') : [])].some(a => { const h = a.getAttribute && a.getAttribute('href'); return h && address(h); });
    const address = h => !/izbori-27\.html/.test(h) && hits(h, about(win.location.href));

    function hide(el) {
      if (!el || el === doc.body || el === page || el.closest('[data-tisina]')) return;
      el.setAttribute('data-tisina', '');
      if (/^option$/i.test(el.tagName)) { el.setAttribute('data-tisina-o', el.disabled ? '1' : ''); el.disabled = true; }
      const box = el.parentElement;
      if (!box || box === doc.body || !/^(?:li|tr|article|p|div|section|details)$/i.test(el.tagName) && !(/^a$/i.test(el.tagName) && /^section$/i.test(box.tagName))) return;
      const rest = [...box.children].filter(c => !c.hasAttribute('data-tisina') && !/^(?:script|style|template|h[1-6]|header|summary)$/i.test(c.tagName) && (c.textContent || '').trim());
      if (rest.length || box.querySelector(':scope > .tisina-red')) return;
      const note = doc.createElement(/^(?:li|tr)$/i.test(el.tagName) ? el.tagName : 'p');
      note.className = 'tisina-red';
      if (/^tr$/i.test(el.tagName)) { const td = doc.createElement('td'); td.colSpan = 20; td.textContent = LINE; note.append(td); } else note.textContent = LINE;
      box.append(note);
    }
    function keep(node, name, value) { if (!changed.has(node)) changed.set(node, {}); const o = changed.get(node); if (!(name in o)) o[name] = value; }

    const ATTRS = ['title', 'aria-label', 'alt', 'placeholder', 'content', 'label'];
    let found = false;
    const ours = node => node.parentElement && QUICK.test(node.data) && !node.parentElement.closest('script,style,template,noscript,textarea');
    // First the candidacy goes out of every short description, then what is left is judged.
    function shorten(node) {
      const cut = ours(node) ? strip(node.data) : node.data;
      if (cut !== node.data) { found = true; keep(node, '#', node.data); changed.get(node).now = cut; node.data = cut; }
    }
    function text(node) {
      if (!ours(node)) return;
      const el = node.parentElement;
      if (/^title$/i.test(el.tagName) && el.parentElement === doc.head) {
        if (hits(node.data)) { found = true; keep(node, '#', node.data); changed.get(node).now = 'Досије'; node.data = 'Досије'; }
        return;
      }
      if (!QUICK.test(node.data) || el.closest('[data-tisina]')) return;
      // The smallest piece first: in a long text only the sentence's own block goes.
      const item = itemOf(el);
      if (bad(item)) { found = true; hide(item); }
    }
    function attributes(el) {
      for (const name of ATTRS) {
        const v = el.getAttribute(name);
        if (!v || !QUICK.test(v)) continue;
        const cut = strip(v);
        if (cut !== v) { found = true; keep(el, name, v); el.setAttribute(name, cut); }
        if (!hits(cut, about(win.location.href) && !/^meta$/i.test(el.tagName))) continue;
        found = true;
        keep(el, name, v); el.removeAttribute(name);                             // the text itself is judged on its own
      }
      const h = el.getAttribute('href');
      if (h && QUICK.test(h) && address(h) && !/^link$/i.test(el.tagName)) { found = true; hide(itemOf(el)); }
    }
    const SELECT = ATTRS.map(a => `[${a}]`).join() + ',[href]';
    function scan(rootNode) {
      if (rootNode.nodeType === 3) { shorten(rootNode); return text(rootNode); }
      if (rootNode.nodeType !== 1 && rootNode.nodeType !== 9) return;
      const top = rootNode.nodeType === 9 ? page : rootNode;
      if (QUICK.test(top.textContent)) {
        const walk = doc.createTreeWalker(top, 4), nodes = [];
        while (walk.nextNode()) if (QUICK.test(walk.currentNode.data)) nodes.push(walk.currentNode);
        nodes.forEach(shorten); nodes.forEach(text);
        // Highlighting can cut a word in two; then only the whole item says it.
        for (const m of top.querySelectorAll('mark')) if (!m.closest('[data-tisina]')) { const i = itemOf(m); if (bad(i)) { found = true; hide(i); } }
      }
      if (top.matches(SELECT)) attributes(top);
      top.querySelectorAll(SELECT).forEach(attributes);
    }
    function look(list) {
      const again = new Set();
      for (const m of list) {
        const t = m.target.nodeType === 3 ? m.target.parentElement : m.target;
        // A hidden element that the page has filled with something else is judged again.
        const was = t && t.closest && t.closest('[data-tisina]');
        if (was && m.attributeName !== 'data-tisina') { show(was); again.add(was); continue; }
        if (m.type === 'childList') m.addedNodes.forEach(n => again.add(n)); else again.add(m.target);
      }
      for (const n of again) if (n.nodeType === 3 && n.isConnected) shorten(n);
      for (const n of again) if (n.isConnected) scan(n);
      if (found && !clock.sure) ask();
      watcher.takeRecords();
    }
    function show(el) {
      el.removeAttribute('data-tisina');
      if (el.hasAttribute('data-tisina-o')) { el.disabled = el.getAttribute('data-tisina-o') === '1'; el.removeAttribute('data-tisina-o'); }
      const note = el.parentElement && el.parentElement.querySelector(':scope > .tisina-red');
      if (note) note.remove();
    }
    const showAll = () => { doc.querySelectorAll('[data-tisina]').forEach(show); doc.querySelectorAll('.tisina-red').forEach(n => n.remove()); };
    function reveal() {
      if (watcher) watcher.disconnect();
      on = false;
      showAll();
      for (const [node, was] of changed) for (const name of Object.keys(was)) {
        if (name === '#') { if (node.data === was.now) node.data = was['#']; } else if (name !== 'now') node.setAttribute(name, was[name]);
      }
      changed.clear(); found = false;
    }
    function quiet() {
      if (on) return;
      on = true;
      if (!doc.getElementById('tisina-stil')) {
        const s = doc.createElement('style'); s.id = 'tisina-stil';
        s.textContent = '[data-tisina]{display:none!important}[data-tisina-cela] body{visibility:hidden!important}.tisina-red{font-size:.9em;opacity:.85;list-style:none}';
        (doc.head || page).append(s);
      }
      watcher ||= new win.MutationObserver(look);
      watcher.observe(doc, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'href'] });
      scan(doc);
      if (found && !clock.sure) ask();
      watcher.takeRecords();
    }
    win.addEventListener('hashchange', () => {
      route();
      if (on) { showAll(); scan(doc); watcher.takeRecords(); if (found && !clock.sure) ask(); }
    }, true);
    const wake = () => { if (!doc.hidden && (clock.sure || found)) { if (!on && silent()) quiet(); ask(); } };
    doc.addEventListener('visibilitychange', wake);
    win.addEventListener('pageshow', e => { if (e.persisted) wake(); });
    win.addEventListener('online', wake);
    quiet();
    route();
    return { ask, clock, silent };
  }

  return { SILENCE, CASE, PEOPLE, LINE, END, LAST, isSilent, editionQuiet, nextChange, hits, named, strip, question, without, about, start,
    /* Before the time is known the answer is yes. */
    quiet() { return !!this.page && this.page.silent(); }, ready() { return this.page && !this.page.clock.sure ? this.page.ask() : undefined; } };
});

},
"pismo.js"(module, exports, require) {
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

},
"vlast-engine.js"(module, exports, require) {
/* „Власт на дан": rules that turn recorded terms into the board of one day. No DOM, no network.
   Shared by the page, the coverage table in build_vlast.py and scripts/test_vlast.cjs. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VlastEngine = api;
}(typeof self === 'undefined' ? this : self, () => {
  'use strict';
  const MIN = '2000-01-01';
  const OPEN_YEARS = { r: 4, p: 1 };      // how long an entry without an end still counts: register, profile
  const pad = (n) => String(n).padStart(2, '0');
  const isDay = (v) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return false;
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === v;
  };
  const addDays = (day, n) => { const d = new Date(`${day}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const addYears = (day, n) => { const y = +day.slice(0, 4) + n, rest = day.slice(4); return isDay(y + rest) ? y + rest : `${y}-02-28`; };
  const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
  const spanOf = (value) => {
    const p = String(value || '').split('-');
    if (p.length === 3) return [value, value];
    if (p.length === 2) return [`${value}-01`, `${value}-${pad(new Date(Date.UTC(+p[0], +p[1], 0)).getUTCDate())}`];
    return [`${value}-01-01`, `${value}-12-31`];
  };
  /* 2018 | 2018-05 | 2018-05-31 -> readable, with no invented precision */
  const srDate = (value) => {
    const p = String(value || '').split('-');
    return p.length === 3 ? `${+p[2]}. ${+p[1]}. ${p[0]}.` : p.length === 2 ? `${+p[1]}. ${p[0]}.` : `${p[0]}.`;
  };
  const startOf = (t) => t.a || t.seen[0];
  /* The date as the record gives it: the narrowest record that holds the edge of the term. */
  function edge(t, which) {
    const w = which === 'a' ? t.a : t.b;
    if (!w) return '';
    if (w[0] === w[1]) return srDate(w[0]);
    if (which === 'a' ? t.ad : t.bd) return `${srDate(w[0])} или ${srDate(w[1])}`;
    const exact = [w[0].slice(0, 7), w[0].slice(0, 4)].find((v) => { const s = spanOf(v); return s[0] === w[0] && s[1] === w[1]; });
    return exact ? srDate(exact) : `између ${srDate(w[0])} и ${srDate(w[1])}`;
  }
  function period(t) {
    if (t.seen) return `забележено само: ${t.seen.map((w) => srDate(w[0] === w[1] ? w[0] : w[0].slice(0, 4))).join(', ')}`;
    return t.b ? `од ${edge(t, 'a')} до ${edge(t, 'b')}` : `од ${edge(t, 'a').replace(/\.$/, '')}, престанак није забележен`;
  }

  function prepare(base) {
    const cabinetPost = new Set(base.posts.filter((p) => p[1] === 'vlada' || p[0] === 'potpredsednik-vlade' || p[0] === 'predsednik-vlade').map((p) => p[0]));
    const by = {};
    for (const p of base.posts) by[p[0]] = [];
    for (const t of base.terms) by[t.o].push(t);
    for (const [key, , , single] of base.posts) {
      for (const t of by[key]) {
        if (!t.o_done && t.a && !t.b) {
          // An entry without an end stops counting when the next recorded holder, or a new Government, begins.
          const since = t.os || t.a[1];
          const own = by[key].filter((x) => x !== t && x.p === t.p);
          const later = by[key].filter((x) => x !== t && startOf(x)[0] > since && (x.p === t.p ? x.a : single)).map(startOf);
          if (cabinetPost.has(key)) later.push(...base.cabinets.filter((c) => c[0] > since));
          later.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : 1));
          t.cut = later[0] || null;
          // the last later day on which the same person is recorded in the same post
          t.again = own.map((x) => (x.seen ? x.seen[x.seen.length - 1][0] : x.a[0])).filter((d) => d > since).sort().pop() || '';
          t.o_done = 1;
        }
      }
    }
    return Object.assign({}, base, { by, cabinetPost, post: Object.fromEntries(base.posts.map((p) => [p[0], p])) });
  }

  /* c: the day is inside a recorded term; o: the term has begun and no end is recorded; u: uncertain, with the reason; null: not then */
  function status(base, t, day) {
    if (t.seen) {
      const hit = t.seen.find((w) => w[0] <= day && day <= w[1]);
      if (hit) return hit[0] === hit[1] ? { s: 'c', why: 'dan' } : { s: 'u', why: 'samo-godina', at: hit };
      return t.seen[0][1] < day && day < t.seen[t.seen.length - 1][0] ? { s: 'u', why: 'izmedju' } : null;
    }
    if (day < t.a[0]) return null;
    if (t.b) {
      if (day > t.b[1]) return null;
      if (day < t.a[1]) return { s: 'u', why: t.ad ? 'pocetak-razlika' : 'pocetak', at: t.a };
      if (day > t.b[0]) return { s: 'u', why: t.bd ? 'kraj-razlika' : 'kraj', at: t.b };
      return { s: 'c', why: '' };
    }
    if (t.cut && day >= t.cut[1]) return null;
    if (day < t.a[1]) return { s: 'u', why: t.ad ? 'pocetak-razlika' : 'pocetak', at: t.a };
    if (t.cut && day > t.cut[0]) return { s: 'u', why: 'sledeci', at: t.cut };
    if (t.cs && day <= t.cs) return { s: 'c', why: '' };
    if (t.k0 === undefined) { const n = OPEN_YEARS[t.o2 || 'r']; t.k0 = addYears(t.os || t.a[1], n); t.k1 = addYears(t.os || t.a[1], 2 * n); }
    if (day > t.k0) return day < t.again ? { s: 'u', why: 'izmedju' } : day > t.k1 ? null : { s: 'u', why: 'star-upis' };
    if ((t.o2 || 'r') === 'r' && day > base.snapshot) {
      if (base.cabinetPost.has(t.o) && base.cabinetSeen) return day <= base.cabinetSeen[0] ? { s: 'o', why: 'vlada' } : { s: 'u', why: 'posle-vlade' };
      return { s: 'u', why: 'posle-snimka' };
    }
    return { s: 'o', why: '' };
  }

  const RANK = { c: 0, o: 1, u: 2 };

  /* One post on one day. state: ima, smena, sukob, nesigurno, prazno, nema */
  function postOn(base, key, day) {
    const terms = base.by[key], single = base.post[key][3];
    const best = new Map();
    for (const t of terms) {
      const s = status(base, t, day);
      if (!s) continue;
      const row = { t, p: t.p, s: s.s, why: s.why, at: s.at };
      const old = best.get(t.p);
      if (!old || RANK[row.s] < RANK[old.s] || (RANK[row.s] === RANK[old.s] && startOf(t)[0] >= startOf(old.t)[0])) best.set(t.p, row);
    }
    let rows = [...best.values()].sort((x, y) => RANK[x.s] - RANK[y.s] || (startOf(x.t)[0] < startOf(y.t)[0] ? -1 : 1) || x.p - y.p);
    const notes = (base.vacant || []).filter((v) => v.o === key && v.d <= day);
    const note = notes.length ? notes[notes.length - 1] : null;
    const out = { key, state: 'nema', holders: [], maybe: [], prev: null, next: null, vacant: null };
    if (single) {
      const firm = rows.filter((r) => r.s !== 'u');
      if (firm.length > 1) {
        // A hand-over day belongs to both; anything else is a contradiction between records.
        const ends = firm.filter((r) => r.t.b && r.t.b[0] === day), stay = firm.filter((r) => !(r.t.b && r.t.b[0] === day));
        if (ends.length && stay.length === 1 && stay[0].t.a && stay[0].t.a[1] === day) {
          out.state = 'smena';
          out.holders = [stay[0], ...ends.map((r) => Object.assign(r, { out: 1 }))];
        } else {
          out.state = 'sukob';
          out.holders = firm;
        }
      } else if (firm.length) {
        out.state = 'ima';
        out.holders = firm;
        if (firm[0].s === 'o') out.maybe = rows.filter((r) => r.s === 'u');
      } else if (rows.length) {
        out.state = 'nesigurno';
        out.holders = rows;
      }
    } else if (rows.length) {
      out.state = rows.some((r) => r.s !== 'u') ? 'ima' : 'nesigurno';
      out.holders = rows.sort((x, y) => (startOf(x.t)[0] < startOf(y.t)[0] ? -1 : startOf(x.t)[0] > startOf(y.t)[0] ? 1 : x.p - y.p));
    }
    if (single && note && !(out.holders.some((r) => r.s !== 'u' && startOf(r.t)[0] >= note.d))
        && !terms.some((t) => startOf(t)[0] > note.d && startOf(t)[0] <= day)) {
      out.vacant = note;
      if (day > note.d || !out.holders.length) { out.state = 'prazno'; out.holders = []; out.maybe = []; }
    }
    const now = new Set(out.holders.map((r) => r.p));
    if (single) {
      const edge = (t) => (t.b ? t.b[1] : t.seen ? t.seen[t.seen.length - 1][1] : startOf(t)[1]);
      for (const t of terms) {
        if (now.has(t.p)) continue;
        if (startOf(t)[0] <= day && (!out.prev || startOf(t)[0] >= startOf(out.prev)[0]) && (t.cut || edge(t) <= day)) out.prev = t;
        if (startOf(t)[0] > day && !out.next) out.next = t;
      }
    }
    return out;
  }

  const board = (base, day) => base.posts.map((p) => postOn(base, p[0], day));

  /* Two days: only the same recorded person id counts as the same person. */
  function compare(base, a, b) {
    const A = board(base, a), B = board(base, b);
    const where = (rows) => {
      const map = new Map();
      for (const row of rows) for (const h of row.holders) { if (h.out) continue; if (!map.has(h.p)) map.set(h.p, []); map.get(h.p).push({ key: row.key, s: h.s }); }
      return map;
    };
    const inA = where(A), inB = where(B), empty = new Set();
    const known = (rows) => new Set(rows.filter((r) => r.holders.length || r.state === 'prazno').map((r) => r.key));
    const kA = known(A), kB = known(B);
    const out = { stayed: [], moved: [], left: [], came: [], unknown: [], posts: [] };
    base.posts.forEach(([key], n) => {
      out.posts.push({ key, a: A[n], b: B[n] });
      if (kA.has(key) !== kB.has(key) || (!kA.has(key) && !kB.has(key))) { empty.add(key); if (kA.has(key) !== kB.has(key)) out.unknown.push({ key, missing: kA.has(key) ? 'b' : 'a' }); }
    });
    const unsure = (list) => list.every((x) => x.s === 'u');
    for (const [p, was] of inA) {
      const is = inB.get(p) || [];
      const keep = was.filter((x) => is.some((y) => y.key === x.key)), lost = was.filter((x) => !keep.some((y) => y.key === x.key));
      const gained = is.filter((x) => !was.some((y) => y.key === x.key));
      const row = { p, was: was.map((x) => x.key), is: is.map((x) => x.key), u: unsure(was) || (is.length > 0 && unsure(is)) };
      if (keep.length) out.stayed.push(Object.assign(row, { is: keep.map((x) => x.key), lost: lost.map((x) => x.key), gained: gained.map((x) => x.key) }));
      else if (is.length) out.moved.push(row);
      else if (was.some((x) => kB.has(x.key))) out.left.push(row);      // the post is recorded on the other day, with somebody else
    }
    for (const [p, is] of inB) if (!inA.has(p) && is.some((x) => kA.has(x.key))) out.came.push({ p, was: [], is: is.map((x) => x.key), u: unsure(is) });
    return out;
  }

  /* Days on which the holder of a single post changes, for the previous/next buttons. */
  function changes(base) {
    const days = new Set();
    for (const t of base.terms) if (t.a && t.a[0] === t.a[1] && t.a[0] >= MIN && t.a[0] <= base.edition) days.add(t.a[0]);
    return [...days].sort();
  }

  function eventsAround(list, day, reach) {
    const from = addDays(day, -reach), to = addDays(day, reach);
    return {
      from, to,
      exact: list.filter((e) => e[0].length === 10 && e[0] >= from && e[0] <= to),
      month: list.filter((e) => e[0].length === 7 && e[0] === day.slice(0, 7)),
    };
  }

  function coverage(base, from) {
    const out = {};
    let total = 0;
    for (const [key] of base.posts) out[key] = [0, 0, 0, 0];      // certain, open, uncertain, said vacant
    for (let day = from; day <= base.edition; day = addDays(day, 1)) {
      total += 1;
      for (const [key] of base.posts) {
        const row = postOn(base, key, day);
        const best = row.holders.reduce((a, h) => Math.min(a, RANK[h.s]), 9);
        if (best < 3) out[key][best] += 1;
        else if (row.state === 'prazno') out[key][3] += 1;
      }
    }
    return { from, to: base.edition, days: total, posts: out };
  }

  return { MIN, isDay, addDays, addYears, daysBetween, spanOf, srDate, startOf, edge, period, prepare, status, postOn, board, compare, changes, eventsAround, coverage };
}));

},
"rentgen-engine.js"(module, exports, require) {
/* „Рентген чланка": finds recorded people, bodies, cases and municipalities in a pasted text and says what the
   record holds about them. No DOM and no network: the text is only read here, in the reader's browser.
   Folding and inflection (foldWord, forms, bases, same, sameWord, owner) are the ones of pitaj-engine.js;
   scripts/test_rentgen.cjs keeps the two copies equal. Rules and limits: docs/metod/rentgen.md. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./vlast-engine.js') : root.VlastEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RentgenEngine = api;
}(typeof self === 'undefined' ? this : self, (V) => {
  'use strict';
  const MAX_TEXT = 60000;
  // ---------- the words of pitaj-engine.js ----------
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const LAT = ['a', 'b', 'v', 'g', 'd', 'dj', 'e', 'z', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's', 't', 'c', 'u', 'f', 'h', 'c', 'c', 'dz', 's'];
  const MAP = {'č': 'c', 'ć': 'c', 'š': 's', 'ž': 'z', 'đ': 'dj', 'á': 'a', 'é': 'e', 'ö': 'o', 'ü': 'u', 'ó': 'o', 'ş': 's'};
  [...CYR].forEach((c, i) => { MAP[c] = LAT[i]; });
  const foldWord = (text) => [...String(text == null ? '' : text).toLowerCase()].map((c) => MAP[c] || c).join('');
  const ENDINGS = ['ovima', 'evima', 'ijama', 'oga', 'ega', 'omu', 'emu', 'ima', 'ama', 'om', 'em', 'og', 'eg', 'im', 'ih', 'oj', 'a', 'e', 'i', 'o', 'u'];
  const IRREGULAR = {sapc: 'sabac', tuzioc: 'tuzilac', rukovodioc: 'rukovodilac'};
  const formCache = new Map();
  function forms(word) {
    let set = formCache.get(word);
    if (set) return set;
    set = new Set([word]);
    if (!/^\d+$/.test(word)) for (const end of ENDINGS) {
      const base = word.slice(0, word.length - end.length);
      if (!word.endsWith(end) || base.length < (end.length > 1 ? 3 : 2)) continue;
      set.add(base);
      if (base.length < 3) continue;
      if (/[^aeiou][crnlmk]$/.test(base)) set.add(base.slice(0, -1) + 'a' + base.slice(-1));
      if (end === 'i' && /c$/.test(base)) set.add(base.slice(0, -1) + 'k');
      if (end === 'i' && /z$/.test(base)) set.add(base.slice(0, -1) + 'g');
      if (IRREGULAR[base]) set.add(IRREGULAR[base]);
    }
    if (formCache.size > 50000) formCache.clear();
    formCache.set(word, set);
    return set;
  }
  const bases = (word) => (word.length > 2 && /[aeiou]$/.test(word) ? [word, word.slice(0, -1)] : [word]);
  const same = (typed, stored) => !!stored && (typed === stored || bases(stored).some((b) => forms(typed).has(b)));
  function sameWord(typed, stored) {
    if (same(typed, stored)) return true;
    if (typed.length < 5 || stored.length < 5) return false;
    for (const f of forms(stored)) if (f.length > 3 && forms(typed).has(f)) return true;
    return false;
  }
  const owner = (w) => { const m = /^(.{3,}?)(ev|ov|in)(a|e|i|o|u|og|om|oj|im|ih|oga|ima)?$/.exec(w); return m ? m[1] : ''; };
  const MONTH_RE = [/^(januar(a|u|om)?)$/, /^(februar(a|u|om)?)$/, /^(mart(a|u|om)?)$/, /^(april(a|u|om)?)$/, /^(maj(a|u|em)?)$/, /^(jun(i|a|u|om)?)$/, /^(jul(i|a|u|om)?)$/, /^(avgust(a|u|om)?)$/, /^(septemb(ar|er|r|ra|ru|rom))$/, /^(okto(m)?b(ar|er|r|ra|ru|rom))$/, /^(novemb(ar|er|r|ra|ru|rom))$/, /^(decemb(ar|er|r|ra|ru|rom))$/];
  const monthOf = (w) => MONTH_RE.findIndex((re) => re.test(w)) + 1;

  // ---------- names: only endings that the declension of the stored name allows ----------
  const NAME_ENDINGS = {
    x: ['', 'a', 'u', 'om', 'em', 'e'], a: ['a', 'e', 'i', 'u', 'om', 'o'], o: ['o', 'a', 'u', 'om'], e: ['e', 'a', 'u', 'em', 'om'],
    i: ['i', 'og', 'om', 'im', 'oga', 'ome', 'em', 'a', 'u'], u: ['u'],
  };
  const PLURAL = ['i', 'ima'];
  /* '' when the word is not a form of the name, otherwise 'n' (as stored) or 'f' (another case). */
  function declined(typed, stored, last) {
    if (typed === stored) return 'n';
    if (!same(typed, stored)) return '';
    const v = /[aeiou]$/.test(stored) ? stored.slice(-1) : 'x', stem = v === 'x' ? stored : stored.slice(0, -1);
    const end = typed.startsWith(stem) ? typed.slice(stem.length) : (/(om|em|og|im|[aeiou])$/.exec(typed) || ['-'])[0];
    return NAME_ENDINGS[v].includes(end) || (last && v === 'x' && PLURAL.includes(end)) ? 'f' : '';
  }
  /* „Ивана Тасовац" is not „Иван Тасовац": both words must stand in one case, and only a name in -a may leave the surname as it is. */
  const agree = (first, last, storedFirst) => first === last || (first === 'f' && last === 'n' && /a$/.test(storedFirst));

  // ---------- text ----------
  function tokenize(text) {
    const out = [];
    let lineFrom = 0;
    for (const m of text.matchAll(/[\p{L}\d]+/gu)) {
      const raw = m[0], prev = out[out.length - 1], gap = text.slice(prev ? prev.end : 0, m.index);
      const upper = raw[0] !== raw[0].toLowerCase();
      if (gap.includes('\n')) lineFrom = prev ? prev.end : 0;
      const letters = /\p{L}/u.test(raw);
      const wrapped = /^[ \t]*\n[ \t]*$/.test(gap) && m.index - lineFrom >= 0 && prev && prev.at - prev.line > 55;
      out.push({raw, w: foldWord(raw), at: m.index, end: m.index + raw.length, gap, cap: upper, caps: upper && raw.length > 1 && raw === raw.toUpperCase(), letters,
        line: gap.includes('\n') || !prev ? m.index : prev.line,
        near: !!prev && (/^[ \u00a0\t]*[-–„“”"'’»«(]{0,2}[ \u00a0\t]*$/.test(gap) || (/^\.? $/.test(gap) && prev.raw.length === 1 && prev.cap) || wrapped),
        start: !prev || (gap.includes('\n') && !wrapped) || (/[.!?:;…][”“"'’»)\]]*\s*[„“"'»«(–-]*\s*$/.test(gap) && !(prev.raw.length === 1 && prev.cap && /^\. $/.test(gap)) && !(/^(dr|mr|prof|ing|sv|tzv|br|cl|st|god|v|d)$/.test(prev.w)))
          || /[„“”"»«]\s*$/.test(gap) || /^\s*[–—-]\s*$/.test(gap) && gap.length > 1});
    }
    return out;
  }

  // Lines that sign or credit: names there are authors, not actors.
  const CREDIT = /(^|[\n|(\[.!?/]\s*)((?:аутор|фото|извор|текст|новинар|пише|пишу|разговара|снимио|снимила|припреми|приреди|уредни|дописник|илустрациј|превод|превео|превела|видео|autor|foto|izvor|tekst|novinar|piše|pise|pišu|razgovara|snimio|snimila|pripremi|priredi|uredni|dopisnik|ilustracij|prevod|preveo|prevela|video|photo)\p{L}*(?:\s+(?:текста|чланка|теме|фотографије|teksta|članka|clanka|teme|fotografije))?\s*[:：])/giu;
  function credits(text, tokens) {
    const all = [], names = [];
    for (const m of text.matchAll(CREDIT)) {
      const from = m.index + m[1].length, line = text.indexOf('\n', from);
      const to = Math.min(line < 0 ? text.length : line, from + 90);
      const full = /[.!?]\s+\p{Lu}/u.exec(text.slice(from + m[2].length, to));
      all.push([from, full && full.index > 12 ? from + m[2].length + full.index + 1 : to]);
    }
    for (let i = 0; i < tokens.length;) {
      let j = i + 1;
      while (j < tokens.length && tokens[j].line === tokens[i].line) j += 1;
      const row = tokens.slice(i, j), words = row.filter((t) => t.letters), line = text.slice(row[0].at, row[row.length - 1].end + 3);
      const shout = words.length > 1 && words.every((t) => t.caps || t.raw.length < 3);
      row.forEach((t) => { t.shout = shout; });
      const signed = words.length >= 2 && words.length <= 6 && !/[.!?]\s*$/.test(line.replace(/\d+\.\s*$/, '')) && !/:/.test(line.replace(/\d:\d/g, ''))
        && words.every((t) => t.cap || monthOf(t.w) || /^(i|u|h|god|godine)$/.test(t.w)) && !(shout && words.length > 3);
      const role = words.length <= 9 && words.some((t) => /^(novinar|dopisni|urednik|urednic|reporter|fotoreporter)/.test(t.w)) && !words.some((t) => /^(je|su|nije|se|ce)$/.test(t.w));
      const pise = words.length <= 5 && /^(pise|pisu|autor|autorka)$/.test(words[0] ? words[0].w : '');
      if (signed || role || pise) names.push([row[0].at, row[row.length - 1].end]);
      i = j;
    }
    return {all, names};
  }

  // ---------- index ----------
  function prepare(data) {
    const first = new Map(), last = new Map(), orgs = new Map(), cases = new Map(), towns = new Map();
    const add = (map, word, value) => { for (const b of bases(word)) { if (!map.has(b)) map.set(b, []); map.get(b).push(value); } };
    data.p.forEach(([id, name, variants, solo, weak], n) => {
      const p = {n, id, name, solo: !!solo, weak: !!weak};
      variants.forEach(([words, others, shared]) => { const w = words.split(' '); const v = {p, w, others, shared: shared || null}; add(first, w[0], v); if (w.length === 2) add(first, w[1], {p, w: [w[1], w[0]], others, shared: shared || null, swapped: true}); });
      const w = variants[0][0].split(' ');
      add(last, w[w.length - 1], {p, w: w[w.length - 1], first: w[0]});
    });
    const phrases = (map, rows, make) => rows.forEach((row) => make(row).forEach(([words, mask, need]) => { const w = words.split(' '); add(map, w[0], {id: row[0], name: row[1], w, mask, need: need ? need.split(',') : null}); }));
    phrases(orgs, data.o, (row) => row[3]);
    phrases(cases, data.c, (row) => row[2]);
    data.m.forEach(([code, name, flag]) => { const w = foldWord(name.replace(/\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter(Boolean); add(towns, w[0], {id: code, name, w, flag, twin: (/\((.+)\)/.exec(name) || [])[1] || ''}); });
    return {data, first, last, orgs, cases, towns, given: new Set(data.given.split(' ')),
      person: new Map(data.p.map((p) => [p[0], p])), org: new Map(data.o.map((o) => [o[0], o])), cs: new Map(data.c.map((c) => [c[0], c])), town: new Map(data.m.map((m) => [m[0], m]))};
  }

  const STREET = /^(ulic|bulevar|trg|skol|fondacij|nagrad|stadion|gimnazij|zaduzbin|memorijal|spomenik|dvoran|bibliotek|priznanj|kej)/;
  const PRIVATE = /^(advokat|penzioner|profesor|nastavni|uciteljic|doktor|lekar|vozac|student|ucenik|ucenic|direktork|vlasni|komsij|svedok|pesnik|pevac|pevacic|glum|fudbaler|trener|igrac|golman|poljoprivredni|rezis|pisac|slikar)/;
  const OFFICE = /^(poslani|narodn|skupstin|strank|ministar|ministr|funkcioner|odborni|sekretar|vlad|opozicij|predsedni|poslanick|parlament)/;
  const ABROAD = /^(hrvatsk|crn|slovenij|madjarsk|rusij|rusk|srpske|bosn|federacij|makedonij|severn|nemack|francusk|italij|bugarsk|rumunij|grck|turk|ukrajin|kosov|albanij|austrij|kine|kinesk|velik|sjedinjen|sad|izrael|amerik|kipr|spanij|poljsk|cesk|slovack|vojvodin|ap)/;
  const VERB = /^(je|nije|se|ce|nece|su|bi|i|a|smatra|tvrdi|kaze|navodi|istice|ocenjuje|dodaje|tada|takodje|kao|ne|ocenio|rekao|izjavio|najavio|porucio|odgovorio)$/;
  /* Surnames that are also ordinary words: at the start of a sentence they count only before a verb. */
  const ORDINARY = new Set(['mali', 'loncar', 'palma', 'kralj', 'kovac', 'basic', 'krstic']);

  const TITLES = [[/^minist(ar|ra|ru|rom|re|arka|arke|arku|arki|arkom)$/, /^Министар/], [/^premijer(a|u|om|ka|ke|ku|ki|kom)?$/, /^Председник Владе/], [/^predsedni(k|ka|ku|kom|ca|ce|cu|ci|com)$/, /^Председник (Републике|Владе|Народне скупштине)/],
    [/^gradonacelni(k|ka|ku|kom|ca|ce|cu|ci|com)$/, /^Градоначелник/], [/^guverner(a|u|om|ka|ke|ku|ki|kom)?$/, /^Гувернер/]];

  function scan(ix, input) {
    const text = String(input || '').normalize('NFC').replace(/\r\n?/g, '\n').slice(0, MAX_TEXT);
    const t = tokenize(text), credit = credits(text, t);
    const inside = (list, a) => list.some(([x, y]) => a >= x && a < y);
    t.forEach((x) => { x.off = inside(credit.all, x.at); x.sign = inside(credit.names, x.at); });
    const flow = ' ' + t.filter((x) => !x.off).map((x) => x.w).join(' ');
    const holds = (need) => !need || need.some((n) => flow.includes(' ' + n));
    const look = (map, w) => { const out = []; for (const f of forms(w)) { const got = map.get(f); if (got) for (const g of got) if (!out.includes(g)) out.push(g); } return out; };
    const hits = [];

    // full names
    const names = [];
    for (let i = 0; i < t.length; i += 1) {
      if (!t[i].cap || t[i].off || t[i].sign) continue;
      let best = 0, found = [];
      for (const v of look(ix.first, t[i].w)) {
        const states = [];
        let k = i, ok = true;
        for (let n = 0; n < v.w.length && ok; n += 1) {
          if (n) { k += 1; while (t[k] && t[k].near && t[k].raw.length === 1 && t[k].cap) k += 1; }
          const x = t[k];
          if (!x || (n && !x.near) || !x.cap) { ok = false; break; }
          const s = declined(x.w, v.w[n], n === v.w.length - 1);
          if (!s) ok = false;
          states.push(s);
        }
        if (!ok) continue;
        if (v.swapped) { if (states.some((s) => s !== 'n')) continue; }
        else if (!agree(states[0], states[states.length - 1], v.w[0]) || (states.length > 2 && states[1] !== states[0] && states[1] !== states[2])) continue;
        const size = k - i + 1;
        if (size > best) { best = size; found = [v]; } else if (size === best) found.push(v);
      }
      if (!best) continue;
      const before = t[i - 1], after = t[i + best], end = t[i + best - 1];
      if (before && t[i].near && ((before.cap && before.letters && isGiven(ix, before.w) && !before.caps) || STREET.test(before.w) || (/^(imena|ime)$/.test(before.w) && t[i - 2]))) continue;
      if (after && after.near && after.cap && !after.caps && /(ic|ski|ska|ov|ova|ev)$/.test(after.w) && !/^[ ]*[„(]/.test(after.gap) && !look(ix.last, after.w).length && !end.shout) continue;
      names.push({i, k: i + best, from: t[i].at, to: end.end, found});
      i += best - 1;
    }
    // cases, bodies and municipalities are read next: they support the less known names
    phraseHits(ix.cases, 'p', hits);
    phraseHits(ix.orgs, 'o', hits);
    government();
    const sureNames = new Set(names.filter((x) => x.found.length === 1 && !doubt(x.found[0])).map((x) => x.found[0].p.id));
    const named = new Set(hits.filter((h) => h.k === 'p').map((h) => h.id));
    const full = new Map();
    for (const x of names) {
      const people = [...new Map(x.found.map((v) => [v.p.id, v])).values()], v = people[0];
      const near = t.slice(Math.max(0, x.i - 12), x.k + 12).some((y) => OFFICE.test(y.w));
      let unsure = people.length > 1 || doubt(v) ? 'imenjak' : '';
      if (!unsure && v.p.weak && !near && !backed(v.p.id)) unsure = 'slabo';
      const ids = unsure ? [...new Set([...people.map((q) => q.p.id), ...(v.shared || [])])] : [v.p.id];
      hits.push({k: 'a', id: ids[0], ids, from: x.from, to: x.to, unsure, others: v.others, full: true});
      const s = v.p.name && lastWord(ix, v.p.id);
      if (!unsure) { if (!full.has(s)) full.set(s, new Set()); full.get(s).add(v.p.id); }
      for (let n = x.i; n < x.k; n += 1) t[n].taken = true;
    }
    function doubt(v) { return v.others > 1 || !!v.shared; }
    function backed(id) { const mine = ix.links && ix.links.get(id); return !!mine && [...mine].some((c) => named.has(c) || [...sureNames].some((o) => o !== id && ix.links.get(o) && ix.links.get(o).has(c))); }

    // a surname alone; „Марко Гашић" in the text means that „Гашић" after it is not the recorded one
    const strangers = new Map();
    t.forEach((x, i) => {
      const b = t[i - 1];
      if (!x.cap || x.taken || !x.near || !b || !b.cap || b.taken || !isGiven(ix, b.w)) return;
      for (const v of look(ix.last, x.w)) if (declined(x.w, v.w, true) && !strangers.get(v.w)?.includes(i)) strangers.set(v.w, [...(strangers.get(v.w) || []), i]);
    });
    const lastFull = (surname, i) => names.filter((n) => n.i < i && n.found.some((v) => lastWord(ix, v.p.id) === surname)).reduce((m, n) => Math.max(m, n.i), -1);
    for (let i = 0; i < t.length; i += 1) {
      const x = t[i];
      if (!x.cap || x.off || x.sign || x.taken || x.w.length < 4) continue;
      const own = owner(x.w);
      const list = [...look(ix.last, x.w).filter((v) => declined(x.w, v.w, true)), ...(own.length > 4 && ix.last.get(own) ? ix.last.get(own).filter((v) => v.w === own) : [])];
      if (!list.length) continue;
      const surname = list[0].w, seen = full.get(surname);
      const pick = seen ? (seen.size === 1 ? list.find((v) => seen.has(v.p.id)) : null) : list.length === 1 && list[0].p.solo ? list[0] : titled(t[i - 1], x, list, t[i - 2]);
      if (!pick) continue;
      const other = strangers.get(surname);
      if (other && (!seen || Math.max(-1, ...other.filter((n) => n < i)) > lastFull(surname, i))) continue;
      const before = t[i - 1], after = t[i + 1];
      if (x.near && before && before.letters) {
        if (before.cap && !before.taken && isGiven(ix, before.w) && !(before.caps && !before.shout)) continue;
        if (before.cap && !before.taken && !before.start && !before.caps) continue;
        if (STREET.test(before.w) || (!seen && PRIVATE.test(before.w))) continue;
      }
      if (after && after.near && after.cap && !after.taken && !after.shout && (isGiven(ix, after.w) && !after.caps || /(ic|ski|ska)$/.test(after.w) || ORDINARY.has(surname))) continue;
      if (ORDINARY.has(surname) && (x.shout || (x.start && after && after.near && !VERB.test(after.w)))) continue;
      hits.push({k: 'a', id: pick.p.id, ids: [pick.p.id], from: x.at, to: x.end, unsure: '', others: 0, full: false});
      x.taken = true;
    }

    /* „министар Лончар", „председник Вучић": the title just before the surname names one of the recorded holders of that office. */
    function titled(before, x, list, adjective) {
      if (!before || !x.near || !ix.seats || (before.near && adjective && (ABROAD.test(adjective.w) || /^(crnogorsk|bosansk|makedonsk|slovenack|albansk|kosovsk|rumunsk|ukrajinsk|pokrajinsk|bugarsk|grck|izraelsk|bivs\w*jugosl)/.test(adjective.w)))) return null;
      const kind = TITLES.find(([re]) => re.test(before.w));
      const holders = kind ? new Set(list.flatMap((v) => ix.seats.get(v.w) || []).filter(([, title]) => kind[1].test(title)).map(([id]) => id)) : new Set();
      return holders.size === 1 ? list.find((v) => holders.has(v.p.id)) || null : null;
    }

    towns();
    const kept = resolve(hits);
    return {text, tokens: t, hits: kept, dates: dates(t, text), amounts: amounts(text, credit.all), flow};

    function phraseHits(map, kind, out) {
      for (let i = 0; i < t.length; i += 1) {
        if (t[i].off) continue;
        for (const v of look(map, t[i].w)) {
          let k = i, ok = true;
          for (let n = 0; n < v.w.length; n += 1, k += 1) {
            const x = t[k], m = v.mask[n] || 'l';
            if (!x || (n && !x.near) || !(m === 'l' ? sameWord(x.w, v.w[n]) : same(x.w, v.w[n])) || (v.w[n].length < 4 && x.w !== v.w[n] && m !== 'l')) { ok = false; break; }
            if (m === 'C' ? !x.cap : m === 'A' ? !(x.caps || (kind === 'p' && v.w[n].length > 3 && x.cap)) : false) { ok = false; break; }
          }
          if (!ok || !holds(v.need)) continue;
          const next = t[k], prev = t[i - 1], lone = v.w.length === 1;
          if (kind === 'o' && next && next.near && next.cap && ABROAD.test(next.w) || (kind === 'o' && next && next.near && /^republike$/.test(next.w) && t[k + 1] && !/^srbij/.test(t[k + 1].w))) continue;
          if (kind === 'o' && lone && prev && t[i].near && prev.cap && !prev.start && !prev.caps && v.mask !== 'A') continue;
          if (lone && v.mask === 'A' && t[i].shout && /^(tok|ems)$/.test(t[i].w)) continue;
          if (kind === 'o' && lone && v.mask === 'A' && t[i].w !== v.w[0]) continue;
          if (/^e[kx][s]?po$/.test(t[i].w) && next && ((/^20\d\d$/.test(next.w) && next.w !== '2027') || (next.w === 'u' && t[k + 1] && t[k + 1].cap && !/^(beograd|srbij|surcin)/.test(t[k + 1].w)))) continue;
          out.push({k: kind, id: v.id, from: t[i].at, to: t[k - 1].end, size: v.w.length});
        }
      }
    }
    /* „Влада" alone, only in the middle of a sentence and only when the text speaks of no other government. */
    function government() {
      const say = (x) => /^vlad(a|e|i|u|om)$/.test(x.w) && x.cap;
      const other = t.some((x, i) => say(x) && t[i + 1] && t[i + 1].near && ABROAD.test(t[i + 1].w) && t[i + 1].cap);
      if (other || !ix.org.has('vlada')) return;
      const spoken = hits.some((h) => h.id === 'vlada');
      t.forEach((x, i) => {
        const a = t[i + 1], b = t[i - 1];
        if (!say(x) || x.off || (x.start && !spoken) || x.shout || (a && a.near && a.cap && !isGiven(ix, a.w)) || (b && x.near && (b.cap || /sk(a|e|oj|u|om)$/.test(b.w)))) return;
        hits.push({k: 'o', id: 'vlada', from: x.at, to: x.end, size: 1});
      });
    }
    function towns() {
      for (let i = 0; i < t.length; i += 1) {
        const x = t[i];
        if (!x.cap || x.off || x.taken || x.shout && x.w.length < 5) continue;
        for (const v of look(ix.towns, x.w)) {
          let k = i, ok = true;
          for (let n = 0; n < v.w.length; n += 1, k += 1) {
            const y = t[k];
            if (!y || (n && !y.near) || !same(y.w, v.w[n]) || (n === 0 && !y.cap) || (v.w.length === 1 && /[aeiou]$/.test(v.w[n]) && y.w === v.w[n].slice(0, -1)) || (v.w[n].length < 4 && v.w[n] !== 'na' && !y.w.startsWith(v.w[n].slice(0, 2)))) { ok = false; break; }
            if (n && v.w[n] !== 'na' && !y.cap) { ok = false; break; }
          }
          if (!ok) continue;
          const b = t[i - 1], b2 = t[i - 2], a = t[k];
          const place = !!b && x.near && /^(opstin|grad|gradsk|varos|mest)/.test(b.w);
          if (b && x.near && !place && ((b.cap && b.letters && !b.start) || (b.cap && b.start && b.letters && !/^(u|iz|kod|za|do|od|na|i)$/.test(b.w)) || /^(fk|kk|ok|rk|zrk|kud|hotel|klub|kluba)$/.test(b.w))) continue;
          if (a && a.near && a.cap && !a.taken && k === i + 1 && (x.w === v.w[0] || v.flag) && !place) continue;
          if (a && /^["”“]?-$/.test(a.gap) && !a.cap && a.w.length > 3) continue;      // „Нови Пазар-пут" is a firm
          if (v.flag === 2 && !place) continue;
          if (v.flag === 1 && !place && (x.start || !(b && /^(u|iz|kod|za|do|od|kroz|oko|i|na|prema|izmedju)$/.test(b.w)) || (/^na$/.test(b.w)))) continue;
          if (v.twin && !flow.includes(v.twin === 'Ниш' ? ' nis ' : ' beograd') && !(v.twin === 'Ниш' && flow.includes(' nisu '))) continue;
          if (v.twin === 'Београд' && / (nis|nisa|nisu|niska|niske|niskoj) /.test(flow) && !(b2 && /^beograd/.test(b2.w))) continue;
          hits.push({k: 'm', id: v.id, from: x.at, to: t[k - 1].end, size: v.w.length});
        }
      }
    }
  }
  const lastWord = (ix, id) => { const w = ix.person.get(id)[2][0][0].split(' '); return w[w.length - 1]; };
  /* Words that are given names in the register and ordinary words of a title („председник Владе Милош…"). */
  const TITLE_WORD = /^(vlad(a|e|i|u|om)|srbij\w*|srem\w*|star\w*|nov\w*|slavonij\w*|mir|zora|nada|sloga|zvezd\w*|sreda|nedelj\w*|vojvod\w*|cara|car|kralj\w*)$/;
  const isGiven = (ix, w) => !TITLE_WORD.test(w) && (ix.given.has(w) || [...forms(w)].some((f) => f.length > 2 && (ix.given.has(f) || ix.given.has(f + 'a')) && f !== w));

  /* The longest reading of a place wins inside one kind; a town or a body inside a longer name is part of that name. */
  function resolve(hits) {
    const len = (h) => h.to - h.from, cover = (a, b) => a.from <= b.from && a.to >= b.to && len(a) > len(b);
    const list = hits.filter((h) => !hits.some((o) => o !== h && cover(o, h) && (o.k === h.k || (h.k === 'm' && (o.k === 'o' || o.k === 'p')) || (h.k === 'm' && o.k === 'a'))));
    const seen = new Set();
    return list.filter((h) => { const key = `${h.k}${h.id}@${h.from}`; if (seen.has(key)) return false; seen.add(key); return true; }).sort((a, b) => a.from - b.from || b.to - a.to);
  }

  // ---------- dates and amounts ----------
  const pad = (n) => String(n).padStart(2, '0');
  function dates(t, text) {
    const out = [];
    for (let i = 0; i < t.length; i += 1) {
      const a = t[i], b = t[i + 1], c = t[i + 2], num = (x) => x && /^\d{1,2}$/.test(x.w), year = (x) => x && /^(19|20)\d\d$/.test(x.w);
      const put = (iso, last, open) => { out.push({iso, from: a.at, to: last.end, raw: text.slice(a.at, last.end), open: !!open}); return true; };
      if (/^(19|20)\d\d$/.test(a.w) && num(b) && num(c) && b.gap === '-' && c.gap === '-' && V.isDay(`${a.w}-${b.w}-${c.w}`)) { put(`${a.w}-${b.w}-${c.w}`, c); i += 2; continue; }
      if (num(a) && b && /^\.? ?$/.test(b.gap) && monthOf(b.w)) {
        const md = `${pad(monthOf(b.w))}-${pad(a.w)}`;
        if (year(c) && /^\.?,? ?$/.test(c.gap) && V.isDay(`${c.w}-${md}`)) { put(`${c.w}-${md}`, c); i += 2; continue; }
        if (V.isDay(`2024-${md}`)) { put(md, b, true); i += 1; continue; }
      }
      if (num(a) && num(b) && year(c) && /^\s?[./]\s?$/.test(b.gap) && /^\s?[./]\s?$/.test(c.gap)) { const iso = `${c.w}-${pad(b.w)}-${pad(a.w)}`; if (V.isDay(iso)) { put(iso, c); i += 2; continue; } }
      if (monthOf(a.w) && year(b) && /^\.? $/.test(b.gap)) { put(`${b.w}-${pad(monthOf(a.w))}`, b); i += 1; }
    }
    return out;
  }
  /* The date of the article: a date standing in a short line at the top or the bottom, else the latest full date not after today. */
  function articleDate(found, today) {
    const lines = found.text.split('\n'), all = found.dates.filter((d) => d.iso.length === 10 && !d.open && d.iso <= today);
    let at = 0;
    const rows = lines.map((line) => { const row = {from: at, to: at + line.length, line: line.trim()}; at += line.length + 1; return row; }).filter((r) => r.line);
    for (const r of [...rows.slice(0, 4), ...rows.slice(4).slice(-2)]) {
      const hit = all.find((d) => d.from >= r.from && d.to <= r.to);
      if (hit && r.line.length <= 80 && rows.length > 1) return {day: hit.iso, how: 'red'};
    }
    const best = all.map((d) => d.iso).sort().pop();
    return best ? {day: best, how: 'poslednji'} : {day: today, how: 'danas'};
  }
  const MONEY = /(?:€\s?\d[\d.,]*(?:\s(?:хиљ|мил|hilj|mil)\p{L}*)?|\d[\d.,]*(?:\s?(?:хиљ|мил|hilj|mil)\p{L}*)?(?:\s(?:и по|i po))?\s?(?:€|(?:динар|евр|долар|франак|франк|dinar|evr|eur|dolar|frank|franak|дин\.|din\.|RSD|EUR|USD|рсд)\p{L}*))/giu;
  const amounts = (text, off) => [...text.matchAll(MONEY)].filter((m) => !off.some(([a, b]) => m.index >= a && m.index < b)).map((m) => ({from: m.index, to: m.index + m[0].length, raw: m[0].trim()}));

  // ---------- the record ----------
  /* Which case a less known person belongs to: the engine uses it as support for the name. */
  function connect(ix, record, board) {
    // the board of offices carries its own sources; the page cites both from one list
    if (board) for (const [id, s] of Object.entries(board.sources)) if (!record.s[id] && !/кандида|kandida/i.test(`${s[0]} ${s[3]}`)) record.s[id] = s;
    ix.links = new Map();
    for (const [id, c] of Object.entries(record.c)) for (const [who] of c.p) { if (!ix.links.has(who)) ix.links.set(who, new Set()); ix.links.get(who).add(id); }
    // who held which office, by surname: two ministers with one surname stay unread
    ix.seats = new Map();
    const mine = new Map(Object.entries(record.p).flatMap(([id, row]) => [id, ...row[5]].map((other) => [other, id])));
    for (const term of board ? board.terms : []) {
      const [other, name] = board.people[term.p], post = board.posts.find((p) => p[0] === term.o), surname = foldWord(name.replace(/\([^)]*\)/g, ' ')).trim().split(/[^a-z0-9]+/).pop();
      if (!post) continue;
      if (!ix.seats.has(surname)) ix.seats.set(surname, []);
      ix.seats.get(surname).push([mine.get(other) || other, post[2].replace(/^Министри/, 'Министар')]);
    }
    ix.record = record;
    return ix;
  }
  /* Public functions of one person on one day: the board of „Власт на дан" first, then other register rows and dated profile entries. */
  function functionsOn(record, board, id, day) {
    const [, , , rows, spans, twins] = record.p[id], out = [], mine = new Set([id, ...twins]);
    const seen = new Set();
    for (const p of board ? board.posts : []) {
      const on = V.postOn(board, p[0], day);
      for (const h of on.holders) {
        if (!mine.has(board.people[h.p][0])) continue;
        h.t.r.forEach((r) => seen.add(r[3]));
        const one = p[2].replace(/^Потпредседници/, 'Потпредседник');
        out.push({title: one, what: one, s: h.s, why: h.why, period: V.period(h.t), acting: h.t.v || '', src: [...new Set(h.t.r.flatMap((r) => r[7]))], board: true, conflict: on.state === 'sukob'});
      }
    }
    for (const [title, inst, a, b, src] of rows) {
      const term = {a: V.spanOf(a), o2: 'r', os: V.spanOf(a)[1]};
      if (b) term.b = V.spanOf(b);
      const s = V.status({cabinetPost: new Set(), snapshot: board ? board.snapshot : '9999-12-31'}, term, day);
      if (s) out.push({title: `${title}, ${inst}`, what: `${title} ${inst}`, s: s.s, why: s.why, period: V.period(term), acting: '', src});
    }
    for (const [text, a, b, src] of spans) {
      if (seen.has(a)) continue;
      const from = V.spanOf(a), to = b ? V.spanOf(b) : null;
      if (day < from[0] || (to && day > to[1])) continue;
      const loose = day < from[1] || (to && day > to[0]);
      out.push({title: text, what: text, s: loose ? 'u' : b ? 'c' : 'o', why: '', period: a === b ? `забележено ${V.srDate(a)}` : b ? `од ${V.srDate(a)} до ${V.srDate(b)}` : `од ${V.srDate(a).replace(/\.$/, '')}, престанак није забележен`, acting: '', src});
    }
    return out;
  }
  const casesOf = (record, id) => Object.entries(record.c).flatMap(([c, row]) => row.p.filter((p) => p[0] === id).map((p) => ({id: c, role: p[1]})));
  /* The newest thing on record. An institutional step gives way to a later event, so an overturned decision never stands alone. */
  const lastStep = (row) => (row.k && !(row.l && row.l[0] > row.k[0]) ? {date: row.k[0], kind: row.k[1], text: row.k[2], level: row.k[3], src: row.k[4], step: true} : row.l ? {date: row.l[0], kind: '', text: row.l[1], level: row.l[2], src: row.l[3], step: false} : null);

  /* What the page shows. `picked`: ids the reader confirmed for names that several people share. */
  function report(ix, record, board, found, day, picked = []) {
    const chosen = new Set(picked), sure = [], open = [], count = new Map(), at = new Map();
    const take = (k, id, from) => { const key = `${k}.${id}`; if (!count.has(key)) { count.set(key, 0); at.set(key, from); sure.push({k, id}); } count.set(key, count.get(key) + 1); };
    for (const h of found.hits) {
      if (h.k !== 'a') take(h.k, h.id, h.from);
      else if (!h.unsure) take('a', h.id, h.from);
      else {
        const mine = h.ids.find((i) => chosen.has(i));
        if (mine) take('a', mine, h.from);
        else if (!open.some((o) => o.ids.join() === h.ids.join())) open.push({ids: h.ids, others: h.others, unsure: h.unsure, from: h.from});
      }
    }
    // the same body named by its initials and by its full name is one id already; people keep the order of the text
    const people = sure.filter((x) => x.k === 'a').map((x) => ({id: x.id, name: ix.person.get(x.id)[1], solo: false, times: count.get(`a.${x.id}`),
      note: ix.person.get(x.id)[2][0][1] === 1, picked: chosen.has(x.id), on: functionsOn(record, board, x.id, day), cases: casesOf(record, x.id)}));
    const orgs = sure.filter((x) => x.k === 'o').map((x) => ({id: x.id, name: ix.org.get(x.id)[1], kind: ix.org.get(x.id)[2], times: count.get(`o.${x.id}`), cases: casesOf(record, x.id)}));
    const named = sure.filter((x) => x.k === 'p').map((x) => ({id: x.id, title: ix.cs.get(x.id)[1], times: count.get(`p.${x.id}`)}));
    const towns = sure.filter((x) => x.k === 'm').map((x) => ({id: x.id, name: ix.town.get(x.id)[1], times: count.get(`m.${x.id}`)}));
    const actors = [...people.map((p) => ({...p, person: true})), ...orgs];
    const pairs = [];
    actors.forEach((a, i) => actors.slice(i + 1).forEach((b) => {
      const both = a.cases.filter((c) => b.cases.some((d) => d.id === c.id)).map((c) => ({id: c.id, title: ix.cs.get(c.id)[1], a: c.role, b: b.cases.find((d) => d.id === c.id).role}));
      const ties = record.t.filter((r) => (r[0] === a.id && r[1] === b.id) || (r[0] === b.id && r[1] === a.id)).map((r) => ({from: r[0], to: r[1], label: r[2], period: r[3], level: r[4], src: r[5]}));
      if (both.length || ties.length) pairs.push({a: {id: a.id, name: a.name}, b: {id: b.id, name: b.name}, cases: both, ties, weight: (a.person ? 2 : 0) + (b.person ? 2 : 0) + Math.min(3, ties.length + both.length)});
    }));
    pairs.sort((x, y) => y.weight - x.weight);
    const inText = new Set(named.map((c) => c.id));
    const shared = [...new Set(pairs.flatMap((p) => p.cases.map((c) => c.id)))].filter((id) => !inText.has(id)).map((id) => ({id, title: ix.cs.get(id)[1], who: actors.filter((a) => a.cases.some((c) => c.id === id)).map((a) => a.name)}));
    // recorded, and not found in the text
    const missing = [], days = new Set(found.dates.map((d) => d.iso)), openDays = new Set(found.dates.filter((d) => d.open).map((d) => d.iso));
    const said = (what) => foldWord(what).split(/[^a-z0-9]+/).filter((w) => w.length > 4 && !/^(republi|srbij)/.test(w)).slice(0, 5).every((w) => found.flow.includes(' ' + w.slice(0, 5)));
    for (const p of people) for (const f of p.on) if (f.s !== 'u' && !said(f.what)) missing.push({k: 'funkcija', id: p.id, name: p.name, title: f.title, period: f.period, acting: f.acting, s: f.s, src: f.src});
    for (const c of shared.filter((c) => pairs.some((p) => p.cases.some((x) => x.id === c.id)))) missing.push({k: 'predmet', id: c.id, title: c.title, who: c.who, src: record.c[c.id].s});
    for (const c of [...named, ...shared]) {
      const s = lastStep(record.c[c.id]);
      if (s && !days.has(s.date) && !openDays.has(s.date.slice(5))) missing.push({k: 'korak', id: c.id, title: c.title, status: record.c[c.id].st, asOf: record.c[c.id].as, step: s, after: V.spanOf(s.date)[0] > day, src: s.src});
    }
    return {day, people, orgs, named, towns, open, pairs, shared, missing, sure};
  }

  // ---------- address: only ids and the date, never the text ----------
  const ID = /^[a-z0-9][a-z0-9-]{0,120}$/;
  function encode(ids, day) { return [ids.length ? 's=' + ids.map((x) => `${x.k}.${x.id}`).join(',') : '', day ? 'dan=' + day : ''].filter(Boolean).join('&'); }
  function decode(hash, ix) {
    const q = new URLSearchParams(String(hash || '').replace(/^#/, '')), map = {a: ix.person, o: ix.org, p: ix.cs, m: ix.town}, seen = new Set(), ids = [];
    for (const item of (q.get('s') || '').split(',')) {
      const m = /^([aopm])\.(.+)$/.exec(item.trim());
      if (m && ID.test(m[2]) && map[m[1]].has(m[2]) && !seen.has(item) && ids.length < 60) { seen.add(item); ids.push({k: m[1], id: m[2]}); }
    }
    return {ids, day: V.isDay(q.get('dan')) ? q.get('dan') : ''};
  }
  /* A shared address carries ids: they are shown as confirmed by whoever made the link. */
  const fromIds = (ids) => ({text: '', tokens: [], dates: [], amounts: [], flow: ' ', hits: ids.map((x, n) => ({k: x.k, id: x.id, ids: [x.id], from: n, to: n, unsure: '', others: 0}))});
  /* sklopi.html takes at most twelve actors and cases; it has no page for bodies known only from the register. */
  const joinHref = (sure) => { const list = sure.filter((x) => x.k !== 'm' && !/^registry-/.test(x.id)).slice(0, 12).map((x) => `${x.k === 'p' ? 'p' : 'a'}.${encodeURIComponent(x.id)}`); return list.length ? `sklopi.html?s=${list.join(',')}` : ''; };

  return {MAX_TEXT, foldWord, forms, same, sameWord, declined, tokenize, prepare, connect, scan, articleDate, report, functionsOn, lastStep, encode, decode, fromIds, joinHref};
}));

},
"rentgen-view.js"(module, exports, require) {
/* „Рентген чланка": the page. Recognition and the record are in rentgen-engine.js; here only drawing and the address.
   The text lives in the textarea and in memory. It is never stored, sent or written into the address.
   From another page or app it comes only as a message (take), and is read only after the reader has seen what came. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./rentgen-engine.js') : root.RentgenEngine, typeof module === 'object' && module.exports ? require('./vlast-engine.js') : root.VlastEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.RentgenView = api; api.mount(root); }
}(typeof self === 'undefined' ? this : self, (E, V) => {
  'use strict';
  const EXAMPLES = [
    'Оптужница за тринаест лица\n17. септембар 2025.\n\nВише јавно тужилаштво у Новом Саду подигло је измењену оптужницу против тринаест лица због пада надстрешнице на Железничкој станици. Међу окривљенима су некадашњи министар Горан Весић и Анита Димоски.\n\nНадстрешница се срушила 1. новембра 2024. године и усмртила 16 особа. Оптужница је раније враћана на допуну истраге. О потврђивању оптужнице одлучује суд. Кривица није утврђена ни Весићу ни осталима.',
    'Istraga o nabavkama EPS-a\n13. 2. 2025.\n\nViše javno tužilaštvo u Beogradu saopštilo je da je pokrenulo istragu protiv 15 lica zbog sumnji u zloupotrebu nabavki EPS-a od 2018. do 2021. godine. Među osumnjičenima je Milorad Grčić.\n\nIstraga nije presuda. Grčić i ostali osumnjičeni imaju pravo da iznesu odbranu. Državna revizorska institucija ranije je proveravala poslovanje javnih preduzeća.',
  ];
  const KIND = {a: 'особа', o: 'установа', p: 'предмет', m: 'општина'};
  const LEVEL = {c: 'чињеница по извору', n: 'приписани навод', s: 'спорно', z: 'закључак', h: 'сумња', u: 'ниво није уписан'};
  const STEP = {complaint: 'пријава', investigation: 'истражна радња', indictment: 'радња у вези с оптужницом', hearing: 'судска процесна радња', ruling: 'судска одлука', closure: 'обустава или одбацивање'};
  const OUTCOME = {UNKNOWN: 'Правни исход није утврђен у прегледаним изворима.', NOT_APPLICABLE: '', CONVICTED_FINAL: 'Правноснажна осуда у предмету.', ACQUITTED_FINAL: 'Правноснажно ослобађање у предмету.', DISMISSED: 'Поступак обустављен или пријава одбачена.'};
  const ACTING = {vd: 'вршилац дужности', po: 'председник привременог органа'};
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const dot = (v) => (/[.!?…]$/.test(v) ? v : `${v}.`);
  const low = (v) => (/^\p{Lu}\p{Ll}/u.test(v) ? v[0].toLowerCase() + v.slice(1) : v);
  const site = (k, id) => `index.html#/${{a: 'osoba', o: 'subjekt', p: 'slucaj', m: 'opstina'}[k]}/${encodeURIComponent(id)}`;

  function draw(record) {
    const cite = (ids, all = false) => {
      const rows = [...new Set(ids || [])].map((i) => record.s[i]).filter((s) => s && /^https?:\/\/[^\s"'<>]+$/.test(s[3]));
      // Compact mentions keep their existing three-source limit; the full case
      // card also exposes the remaining explicitly projected case citations.
      const shown = rows.slice(0, 3);
      if (all) for (const s of rows.slice(3)) {
        try { const url = new URL(s[3]); if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !s[3].includes('\\')) shown.push(s); } catch (_) {}
      }
      return shown.length ? ` <span class="rg-src">Извор: ${shown.map((s) => `<a href="${esc(s[3])}" target="_blank" rel="noopener noreferrer" title="${esc(s[0])}">${esc(s[1] || 'извор')}${s[2] ? `, ${V.srDate(s[2])}` : ''}</a>`).join('; ')}</span>` : '';
    };
    const state = (f) => (f.why === 'posle-snimka' || f.why === 'posle-vlade' ? 'последње познато стање' : f.conflict ? 'записи се разликују' : f.s === 'c' ? 'потврђено записом' : f.s === 'o' ? 'престанак није забележен' : 'несигурно за тај дан');
    const func = (f) => `<li><b>${esc(f.title)}</b>${f.acting ? `, ${ACTING[f.acting]}` : ''}<br><span class="rg-muted">${esc(f.period)}</span> <span class="rg-tag ${f.s}">${state(f)}</span>${cite(f.src)}</li>`;
    const caseLink = (id, title) => `<a href="${site('p', id)}">${esc(title)}</a>`;
    const step = (s) => `<b>${V.srDate(s.date)}</b> ${s.kind ? `${STEP[s.kind] || ''}${s.text ? ': ' : '.'}` : ''}${s.text ? esc(dot(s.text)) : ''}${s.level && s.level !== 'c' && s.level !== 'u' ? ` <span class="rg-tag">${LEVEL[s.level]}</span>` : ''}${cite(s.src)}`;
    return {cite, func, caseLink, step};
  }

  /* One card: person, body, case or municipality. */
  function card(ix, record, board, k, id, day, extra = {}) {
    const d = draw(record), many = (rows, make, n) => `<ul class="rg-list">${rows.slice(0, n).map(make).join('')}</ul>${rows.length > n ? `<details><summary>Још ${rows.length - n}</summary><ul class="rg-list">${rows.slice(n).map(make).join('')}</ul></details>` : ''}`;
    const inCases = (rows) => (rows.length ? many(rows, (c) => { const s = E.lastStep(record.c[c.id]); return `<li>${d.caseLink(c.id, ix.cs.get(c.id)[1])}<br>Улога у запису: ${esc(dot(c.role))}${record.c[c.id].st ? `<br><span class="rg-muted">Стање:</span> ${esc(dot(record.c[c.id].st))}` : ''}${s ? `<br><span class="rg-muted">${s.step ? 'Последњи институционални корак' : 'Последњи забележен догађај'}:</span> ${d.step(s)}` : ''}</li>`; }, 4) : '<p class="rg-muted">Досије нема предмет у ком се појављује.</p>');
    const casesOf = (who) => Object.entries(record.c).flatMap(([c, row]) => row.p.filter((p) => p[0] === who).map((p) => ({id: c, role: p[1]})));
    if (k === 'a') {
      const p = ix.person.get(id), r = record.p[id], on = E.functionsOn(record, board, id, day);
      return `<p class="rg-kicker">Особа</p><h3>${esc(p[1])}</h3>${r[0] ? `<p>${esc(dot(r[0]))}${r[1] ? ` <span class="rg-muted">Стање на дан ${V.srDate(r[1])}</span>` : ''}</p>` : ''}
        <h4>Функције на дан ${V.srDate(day)}</h4>${!board ? '<p class="rg-muted">Табла функција није учитана.</p>' : on.length ? `<ul class="rg-list">${on.map(d.func).join('')}</ul>` : '<p class="rg-muted">За тај дан није забележена јавна функција. То не значи да је није било.</p>'}
        <h4>Предмети</h4>${inCases(casesOf(id))}
        ${extra.picked ? '<p class="rg-note">Потврдио си да је реч о овој особи. Текст то сам не каже.</p>' : ''}${p[2][0][1] === 1 ? '<p class="rg-note">У регистру функционера постоји и запис са истим именом. Није потврђено да је то иста особа, па његови подаци нису додати.</p>' : ''}
        <p><a class="rg-link" href="${site('a', id)}">Отвори профил</a></p>`;
    }
    if (k === 'o') { const o = ix.org.get(id), r = record.o[id]; return `<p class="rg-kicker">${{s: 'Странка', f: 'Фирма'}[o[2]] || 'Установа'}</p><h3>${esc(o[1])}</h3>${r[0] ? `<p>${esc(dot(r[0]))}</p>` : ''}<h4>Предмети</h4>${inCases(casesOf(id))}<p><a class="rg-link" href="${site('o', id)}">Отвори запис</a></p>`; }
    if (k === 'p') {
      const c = ix.cs.get(id), r = record.c[id], s = E.lastStep(r);
      return `<p class="rg-kicker">Предмет</p><h3>${esc(c[1])}</h3><p><b>Стање:</b> ${esc(dot(r.st || 'није уписано'))}${r.as ? ` <span class="rg-muted">На дан ${V.srDate(r.as)}</span>` : ''} ${OUTCOME[r.o] || ''}</p>
        ${s ? `<h4>${s.step ? 'Последњи институционални корак' : 'Последњи забележен догађај'}</h4><p>${d.step(s)}</p>` : ''}${r.p.length ? `<h4>Актери и улоге у запису</h4>${many(r.p, ([who, role]) => { const p = ix.person.get(who) || ix.org.get(who); return `<li><a href="${site(ix.person.has(who) ? 'a' : 'o', who)}">${esc(p[1])}</a>: ${esc(dot(role))}</li>`; }, 6)}` : ''}
        <p>${d.cite(r.s, true)}</p><p class="rg-acts"><a class="rg-link" href="${site('p', id)}">Отвори предмет</a>${r.r ? `<a class="rg-link" href="trazi.html?predmet=${encodeURIComponent(id)}">Затражи документ</a>` : ''}</p>`;
    }
    const m = ix.town.get(id);
    return `<p class="rg-kicker">Општина или град</p><h3>${esc(m[1])}</h3><p>Досије има страну ове општине са регистрима и записима.</p><p><a class="rg-link" href="${site('m', id)}">Отвори страну општине</a></p>`;
  }

  /* The text back, with marks. Where a name stands inside a longer phrase, the shorter mark wins on its own letters. */
  function marked(text, hits, open) {
    const cuts = [...new Set([0, text.length, ...hits.flatMap((h) => [h.from, h.to]), ...[...text.matchAll(/\n+/g)].flatMap((m) => [m.index, m.index + m[0].length])])].sort((a, b) => a - b);
    let out = '<p>', prev = -1;
    for (let i = 0; i + 1 < cuts.length; i += 1) {
      const [a, b] = [cuts[i], cuts[i + 1]], piece = text.slice(a, b);
      if (/^\n+$/.test(piece)) { if (prev >= 0) out += '</mark>'; prev = -1; out += '</p><p>'; continue; }
      const on = hits.map((h, n) => [h, n]).filter(([h]) => h.from <= a && h.to >= b).sort((x, y) => (x[0].to - x[0].from) - (y[0].to - y[0].from));
      const n = on.length ? on[0][1] : -1;
      if (n !== prev) {
        if (prev >= 0) out += '</mark>';
        if (n >= 0) { const h = hits[n]; out += `<mark class="rg-m ${h.k}${open(h) ? ' q' : ''}" role="button" tabindex="0" data-h="${n}">`; }
        prev = n;
      }
      out += esc(piece);
    }
    return `${out}${prev >= 0 ? '</mark>' : ''}</p>`.replace(/<p>\s*<\/p>/g, '');
  }

  function summary(ix, r) {
    const parts = [[r.people.length, 'особа', 'особе', 'особа'], [r.orgs.length, 'установа', 'установе', 'установа'], [r.named.length, 'предмет', 'предмета', 'предмета'], [r.towns.length, 'општина', 'општине', 'општина']].filter((x) => x[0]).map(([n, a, b, c]) => `${n} ${plural(n, a, b, c)}`);
    const n = r.pairs.length, both = r.pairs.filter((p) => p.cases.length).length;
    return `<p class="rg-big">${parts.length ? `Препознато: ${parts.join(', ')}.` : 'Ниједно име из овог текста није препознато у запису.'}${n ? ` У запису је ${n} ${plural(n, 'повезан пар', 'повезана пара', 'повезаних парова')}${both ? `, од тога ${both} кроз исти предмет` : ''}.` : ''}${r.open.length ? ` За ${r.open.length} ${plural(r.open.length, 'име', 'имена', 'имена')} треба твоја потврда.` : ''}</p>`;
  }
  const more = (rows, n, name) => (rows.length <= n ? rows.join('') : `${rows.slice(0, n).join('')}<li class="rg-more"><details><summary>Прикажи још ${rows.length - n} ${name}</summary><ul class="rg-list">${rows.slice(n).join('')}</ul></details></li>`);

  function page(ix, record, board, found, r, shared) {
    const d = draw(record), out = [summary(ix, r)];
    const chip = (k, id, name, times) => `<button type="button" class="rg-chip ${k}" data-k="${k}" data-id="${esc(id)}">${esc(name)}${times > 1 ? ` <small>×${times}</small>` : ''}</button>`;
    const chips = [...r.people.map((p) => chip('a', p.id, p.name, p.times)), ...r.named.map((c) => chip('p', c.id, c.title, c.times)), ...r.orgs.map((o) => chip('o', o.id, o.name, o.times)), ...r.towns.map((m) => chip('m', m.id, m.name, m.times))];
    if (chips.length) out.push(`<div class="rg-chips" role="group" aria-label="Препознато, отвори картицу">${chips.join('')}</div>`);
    if (r.open.length) out.push(`<section class="rg-open" aria-label="Нејасна имена"><h2>О коме је реч?</h2><ul class="rg-list">${r.open.map((o) => {
      const who = o.ids.map((i) => ix.person.get(i));
      const why = o.unsure === 'imenjak' ? `Више особа са овим именом.${o.others ? ` У регистру функционера ${plural(o.others, 'је', 'су', 'је')} још ${o.others} ${plural(o.others, 'запис', 'записа', 'записа')} са истим именом.` : ''}` : 'Име је често, а текст не каже да је реч о особи из записа.';
      return `<li><b>${esc(who[0][1])}</b>. ${why} Подаци се не приказују док не потврдиш.<div class="rg-acts">${who.map((p) => `<button type="button" data-potvrdi="${esc(p[0])}">Реч је о: ${esc(p[1])}${record.p[p[0]][0] ? `, ${esc(low(record.p[p[0]][0]).slice(0, 90))}` : ''}</button>`).join('')}</div></li>`;
    }).join('')}</ul></section>`);
    const join = E.joinHref(r.sure), cases = [...r.named, ...r.shared].filter((c) => record.c[c.id].r);
    if (r.sure.length) out.push(`<div class="rg-acts rg-do">${join ? `<a class="rg-link" href="${join}">Склопи досије о њима</a>` : ''}${cases.slice(0, 2).map((c) => `<a class="rg-link" href="trazi.html?predmet=${encodeURIComponent(c.id)}">Затражи документ${cases.length > 1 ? `: ${esc(c.title.length > 44 ? c.title.slice(0, 42).replace(/\s\S*$/, '') + '…' : c.title)}` : ''}</a>`).join('')}<button type="button" data-radi="veza">Копирај везу</button><button type="button" data-radi="izvori">Копирај изворе</button><button type="button" data-radi="stampa">Одштампај</button></div><p class="rg-muted">Веза садржи само ознаке препознатих и датум. Текста у њој нема.</p>`);

    const miss = r.missing.map((m) => (m.k === 'funkcija' ? `<li><b>${esc(m.name)}</b> на дан ${V.srDate(r.day)}: ${esc(dot(low(m.title) + (m.acting ? `, ${ACTING[m.acting]}` : '')))} <span class="rg-muted">${esc(m.period)}</span>${d.cite(m.src)}</li>`
      : m.k === 'predmet' ? `<li>${esc(m.who.slice(0, 4).join(', '))}: ${m.who.length > 4 ? 'и други ' : ''}у истом предмету ${d.caseLink(m.id, m.title)}.${d.cite(m.src)}</li>`
        : `<li>${d.caseLink(m.id, m.title)}: ${m.step.step ? 'последњи институционални корак' : 'последњи забележен догађај'}${m.after ? ', после датума чланка' : ''}. ${d.step(m.step)}${m.status ? `<br><span class="rg-muted">Стање у запису${m.asOf ? `, ${V.srDate(m.asOf)}` : ''}:</span> ${esc(dot(m.status))}` : ''}</li>`));
    out.push(`<section class="rg-miss"><h2>Шта у тексту не пише</h2>${shared ? '<p>Отворен је списак без текста, па овде стоји све што запис има о њима.</p>' : miss.length ? '<p>У запису постоји, у налепљеном тексту није нађено. То није замерка чланку.</p>' : ''}${miss.length ? `<ul class="rg-list">${more(miss, 7, plural(miss.length - 7, 'запис', 'записа', 'записа'))}</ul>` : '<p class="rg-muted">Нема записа који би овде стајао.</p>'}</section>`);

    if (r.pairs.length) {
      const pairs = r.pairs.map((p) => `<li><b>${esc(p.a.name)}</b> и <b>${esc(p.b.name)}</b><ul>${p.cases.map((c) => `<li>Исти предмет: ${d.caseLink(c.id, c.title)}. <span class="rg-muted">${esc(p.a.name)}: ${esc(dot(low(c.a)))} ${esc(p.b.name)}: ${esc(dot(low(c.b)))}</span>${d.cite(record.c[c.id].s.slice(0, 2))}</li>`).join('')}${p.ties.slice(0, 4).map((t) => `<li>Забележена веза: ${esc(dot(t.label))}${t.period ? ` <span class="rg-muted">${esc(dot(t.period))}</span>` : ''} <span class="rg-tag">${LEVEL[t.level]}</span>${d.cite(t.src)}</li>`).join('')}</ul></li>`);
      out.push(`<section><h2>Ко је с ким у запису</h2><p class="rg-muted">Исти предмет или веза значи само да запис помиње обоје. Улоге се разликују.</p><ul class="rg-list rg-pairs">${more(pairs, 5, plural(pairs.length - 5, 'пар', 'пара', 'парова'))}</ul></section>`);
    }
    if (!shared) {
      const sure = new Set(r.sure.map((x) => `${x.k}.${x.id}`));
      out.push(`<section><h2>Текст са ознакама</h2><p class="rg-legend">${Object.entries(KIND).map(([k, v]) => `<span class="rg-m ${k}">${v}</span>`).join(' ')} <span class="rg-m a q">нејасно име</span></p><div id="rg-obelezen" class="rg-text" translate="no">${marked(found.text, found.hits, (h) => h.unsure && !h.ids.some((i) => sure.has(`a.${i}`)))}</div></section>`);
      const uniq = (rows) => [...new Set(rows)];
      const a = uniq(found.amounts.map((x) => x.raw)), t = uniq(found.dates.map((x) => x.raw));
      if (a.length || t.length) out.push(`<section><h2>Износи и датуми у тексту</h2><p class="rg-muted">Пописани онако како су написани. Нису проверавани.</p><dl class="rg-facts" translate="no">${a.length ? `<dt>Износи</dt><dd>${a.map(esc).join('; ')}</dd>` : ''}${t.length ? `<dt>Датуми</dt><dd>${t.map(esc).join('; ')}</dd>` : ''}</dl></section>`);
    }
    return out.join('');
  }

  /* Sources of everything the page has shown, numbered, as plain text. */
  function bibliography(record, r, today, url) {
    const ids = [...r.people.flatMap((p) => p.on.flatMap((f) => f.src)), ...r.pairs.flatMap((p) => [...p.ties.flatMap((t) => t.src), ...p.cases.flatMap((c) => record.c[c.id].s.slice(0, 2))]), ...r.missing.flatMap((m) => m.src), ...r.named.flatMap((c) => record.c[c.id].s)];
    const seen = new Set(), rows = url ? [`Чланак: ${url}`] : [];
    for (const i of ids) { const s = record.s[i]; if (!s || !s[3] || seen.has(s[3])) continue; seen.add(s[3]); rows.push(`${seen.size}. ${s[0]}${s[1] ? `. ${s[1]}` : ''}${s[2] ? `, ${V.srDate(s[2])}` : '.'} ${s[3]}`); }
    return `Извори, Досије, преузето ${V.srDate(today)}\n${rows.join('\n')}`;
  }

  /* The button for the bookmarks bar. It opens this page and, when the page says it is listening, hands the text over in a
     message to this site alone. Nothing of the text or of the address of the news goes into a URL. */
  function bookmarklet(base) {
    const run = function (B) { let s = String(getSelection()), d = document, day = ''; if (s.trim().length < 40) { let box = d.body, most = 0; d.querySelectorAll('article,[itemprop=articleBody],main').forEach((e) => { let n = 0; e.querySelectorAll('p').forEach((p) => { n += p.innerText.length; }); if (n > most) { most = n; box = e; } }); const rows = [...box.querySelectorAll('h1,h2,h3,p,li')].map((e) => e.innerText.trim()).filter((x) => x.length > 3), h = d.querySelector('h1'); if (h && !rows.includes(h.innerText.trim())) rows.unshift(h.innerText.trim()); s = rows.join('\n\n'); } const m = d.querySelector('meta[property="article:published_time"]'), t = d.querySelector('time[datetime]'); day = ((m && m.content) || (t && t.getAttribute('datetime')) || '').slice(0, 10); const O = new URL(B).origin, w = open(B + '#prima'); if (!w) return; const hear = function (e) { if (e.source !== w || e.origin !== O || e.data !== 'dosije-cekam') return; removeEventListener('message', hear); w.postMessage({dosije: 1, tekst: s.slice(0, 60000), dan: day, adresa: location.origin + location.pathname}, O); }; addEventListener('message', hear); };
    return `javascript:(${run.toString().replace(/\s+/g, ' ')})(${JSON.stringify(base)})`.replace(/%/g, '%25');
  }

  /* A message from another window or from the share worker: only the known fields, only strings, within the size. */
  const LINKS = /(?:https?:\/\/|www\.)\S+/gi;
  function take(data, today) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.tekst !== 'string') return {error: 'oblik'};
    if (data.tekst.length > E.MAX_TEXT) return {error: 'velicina'};
    for (const key of ['dan', 'adresa', 'naslov']) if (data[key] !== undefined && (typeof data[key] !== 'string' || data[key].length > 2000)) return {error: 'oblik'};
    const clean = (v) => v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
    const text = clean(data.tekst), title = clean(data.naslov || ''), words = text.replace(LINKS, ' ').replace(/\s+/g, ' ').trim();
    if (!text && !title && !data.adresa) return {error: 'prazno'};
    let url = '';
    try { const u = new URL(data.adresa || (text.match(LINKS) || [''])[0]); if (/^https?:$/.test(u.protocol) && u.href.length <= 500) url = u.origin + u.pathname; } catch { /* no address */ }
    const day = V.isDay(data.dan) && data.dan >= '2000-01-01' && data.dan <= today ? data.dan : '';
    const full = title && words.length >= 200 && !text.startsWith(title) ? `${title}\n\n${text}` : text;
    return {text: words ? full.slice(0, E.MAX_TEXT) : title, day, url, few: words.length < 200};
  }

  function mount(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    if (!$('rg-forma')) return null;
    const today = new Date(win.Date.now()).toLocaleDateString('sv-SE', {timeZone: 'Europe/Belgrade'});
    const box = $('rg-tekst'), dan = $('rg-dan'), nalaz = $('rg-nalaz'), karta = $('rg-karta');
    let ix = null, record = null, board = null, found = null, last = null, picked = [], shared = false, url = '', back = null, ready = null, typed = false, arrived = null;
    // The newest reader action owns any result, focus, source URL and status after loading.
    let readGeneration = 0, pendingRead = null;
    dan.max = today; dan.value = today;
    let told = false;
    const say = (text) => { told = true; $('rg-poruka').textContent = text; };
    const get = (name) => win.fetch(name).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
    const first = get('rentgen-data/osnova.json').then((data) => { ix = E.prepare(data); if (!told) say('Спремно. Налепи текст или пробај пример.'); });
    const load = () => { ready = ready || Promise.all([first, get('rentgen-data/zapis.json'), get('vlast-data/osnova.json').catch(() => null)]).then(([, z, v]) => { board = v ? V.prepare(v) : null; record = z; E.connect(ix, z, board); }).catch((error) => { ready = null; throw error; }); return ready; };
    const fail = () => say('Запис није учитан. Провери везу са интернетом и покушај поново.');
    first.catch(() => { if (!readGeneration) fail(); });
    box.addEventListener('focus', () => load().catch(() => {}), {once: true});

    const keep = () => { const address = found && last ? E.encode(last.sure, last.day) : ''; try { win.history.replaceState(null, '', address ? `#${address}` : win.location.pathname + win.location.search); } catch { /* the page works without it */ } };
    function show(focus) {
      last = E.report(ix, record, board, found, dan.value || today, picked);
      nalaz.innerHTML = page(ix, record, board, found, last, shared);
      nalaz.hidden = false;
      close();
      keep();
      say(shared ? 'Отворен је дељени списак. Текст чланка није део везе.' : `Прочитано ${found.tokens.length} ${plural(found.tokens.length, 'реч', 'речи', 'речи')}.`);
      if (focus) { nalaz.focus({preventScroll: true}); nalaz.scrollIntoView({block: 'start'}); }
    }
    async function read(day, articleUrl) {
      const generation = ++readGeneration;
      if (!box.value.trim()) { say('Прво налепи текст.'); box.focus(); return; }
      pendingRead = generation;
      say('Читање текста…');
      try { await load(); } catch { if (generation === readGeneration) { pendingRead = null; fail(); } return; }
      if (generation !== readGeneration) return;
      pendingRead = null;
      if (articleUrl !== undefined) url = articleUrl;
      picked = []; shared = false;
      found = E.scan(ix, box.value);
      const auto = day && day <= today ? {day, how: 'stranica'} : E.articleDate(found, today);
      if (!typed) dan.value = auto.day;
      $('rg-dan-kako').textContent = typed ? 'Датум си изабрао сам.' : {red: 'Датум је прочитан из реда на почетку или на крају текста. Провери га.', poslednji: 'Узет је најкаснији пун датум у тексту. Провери га, чланак може бити новији.', danas: 'У тексту нема пуног датума, па је узет данашњи. Промени га ако је чланак старији.', stranica: 'Датум је преузет са странице чланка.'}[auto.how];
      show(true);
    }
    function clear() {
      ++readGeneration;
      box.value = ''; found = null; last = null; picked = []; typed = false; url = ''; shared = false;
      nalaz.innerHTML = ''; nalaz.hidden = true; $('rg-stampa').innerHTML = ''; drop(); close(); dan.value = today; keep();
      $('rg-dan-kako').textContent = 'Датум се чита из текста. Можеш да га промениш.';
      say('Текст је обрисан.'); box.focus();
    }
    function close() { if (karta.hidden) return; karta.hidden = true; karta.innerHTML = ''; if (back && doc.contains(back)) back.focus({preventScroll: true}); back = null; }
    function openCard(html, from) {
      karta.innerHTML = `<div class="rg-sheet-top"><button type="button" class="rg-x" data-radi="zatvori">Затвори</button></div>${html}`;
      back = from; karta.hidden = false; karta.scrollTop = 0; karta.focus({preventScroll: true});
    }
    function press(el) {
      if (el.dataset.h !== undefined) {
        const h = found.hits[+el.dataset.h], mine = h.k === 'a' && h.unsure ? h.ids.find((i) => picked.includes(i)) : h.id;
        if (!mine) { const open = nalaz.querySelector('.rg-open'); if (open) { open.scrollIntoView({block: 'center'}); (open.querySelector(`[data-potvrdi="${h.ids[0]}"]`) || open).focus({preventScroll: true}); } return; }
        openCard(card(ix, record, board, h.k, mine, last.day, {picked: picked.includes(mine)}), el);
      } else openCard(card(ix, record, board, el.dataset.k, el.dataset.id, last.day, {picked: picked.includes(el.dataset.id)}), el);
    }
    async function copy(text, done) {
      try { await win.navigator.clipboard.writeText(text); say(done); } catch {
        openCard(`<h3>Копирај ручно</h3><textarea class="rg-copy" readonly rows="8" aria-label="Текст за копирање">${esc(text)}</textarea>`, doc.activeElement); karta.querySelector('textarea').select();
      }
    }
    function print() {
      $('rg-stampa').innerHTML = `<h2>Картице препознатих</h2>${last.sure.filter((x) => x.k !== 'm').map((x) => `<article>${card(ix, record, board, x.k, x.id, last.day, {})}</article>`).join('')}`;
      nalaz.querySelectorAll('details').forEach((x) => { x.open = true; });
      win.print();
    }

    $('rg-forma').addEventListener('submit', (e) => { e.preventDefault(); read(''); });
    $('rg-obrisi').addEventListener('click', clear);
    dan.addEventListener('change', () => { typed = !!dan.value; if (found && dan.value && V.isDay(dan.value) && dan.value <= today) { $('rg-dan-kako').textContent = 'Датум си изабрао сам.'; show(false); } });
    doc.querySelectorAll('[data-primer]').forEach((b) => b.addEventListener('click', () => { typed = false; url = ''; box.value = EXAMPLES[+b.dataset.primer]; read(''); }));
    box.addEventListener('input', () => {
      if (pendingRead === readGeneration) say('Текст је промењен. Покрени читање када будеш спреман.');
      ++readGeneration; typed = false; url = '';
    });
    doc.addEventListener('click', (e) => {
      const el = e.target.closest('[data-h],[data-k],[data-radi],[data-potvrdi]');
      if (!el) return;
      if (el.dataset.potvrdi) { picked.push(el.dataset.potvrdi); show(false); nalaz.focus({preventScroll: true}); say('Потврђено. Подаци су додати у налаз.'); return; }
      const act = el.dataset.radi;
      if (!act) press(el);
      else if (act === 'zatvori') close();
      else if (act === 'veza') copy(`${win.location.href.split('#')[0]}#${E.encode(last.sure, last.day)}`, 'Веза је копирана. Садржи само ознаке и датум, без текста.');
      else if (act === 'izvori') copy(bibliography(record, last, today, url), 'Извори су копирани.');
      else if (act === 'stampa') print();
    });
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('mark[data-h]')) { e.preventDefault(); press(e.target); }
    });
    const code = bookmarklet(new URL('rentgen.html', win.location.href).href.split(/[?#]/)[0]);
    $('rg-dugme').setAttribute('href', code);
    $('rg-dugme').addEventListener('click', (e) => { e.preventDefault(); say('Ово дугме превуци на траку са обележивачима, па га кликни на страници вести.'); });
    $('rg-dugme-kopiraj').addEventListener('click', () => copy(code, 'Код дугмета је копиран.'));

    /* What came from another window or app. It is shown first, as plain text; reading starts on the reader's word. */
    const drop = () => { arrived = null; const b = $('rg-stiglo'); if (b) { b.hidden = true; $('rg-stiglo-tekst').textContent = ''; } };
    function arrive(data, from) {
      const got = take(data, today), b = $('rg-stiglo');
      if (got.error) { say({oblik: 'Стигла је порука коју ова страна не разуме. Ништа није преузето. Копирај текст и налепи га.', velicina: 'Текст је предугачак и није преузет. Означи само део, копирај га и налепи.', prazno: 'Није стигао никакав текст. Копирај чланак и налепи га овде.'}[got.error]); return; }
      arrived = got;
      $('rg-stiglo-n').textContent = got.few ? 'Није стигао текст чланка' : 'Стигао је текст';
      $('rg-stiglo-ko').textContent = got.few ? `${from} Стигла је само веза или кратак текст. Ова страна не може да отвори други сајт и прочита га уместо тебе. Отвори чланак, означи текст, изабери „Копирај“, па га налепи у поље испод.` : `${from} Дужина: ${got.text.length.toLocaleString('sr-RS')} знакова. Погледај почетак, па одлучи.`;
      $('rg-stiglo-tekst').textContent = got.text.length > 700 ? `${got.text.slice(0, 700)}…` : got.text;
      $('rg-stiglo-tekst').hidden = !got.text;
      $('rg-stiglo-da').hidden = !got.text;
      $('rg-stiglo-da').textContent = got.few ? 'Ипак прочитај ово' : 'Прочитај';
      b.hidden = false; b.focus({preventScroll: true}); b.scrollIntoView({block: 'start'});
      say('');
    }
    $('rg-stiglo-da').addEventListener('click', async () => { const a = arrived; if (!a) return; drop(); typed = false; box.value = a.text; await read(a.day, a.url); });
    $('rg-stiglo-ne').addEventListener('click', () => { drop(); say('Стигли текст је одбачен.'); box.focus(); });
    /* Opened by the button on a news page: one message, only from the window that opened this one. */
    function listen() {
      const from = win.opener;
      if (!from) { say('Сајт са ког долазиш не дозвољава предају текста. Копирај чланак и налепи га овде.'); return; }
      const end = () => { win.removeEventListener('message', hear); win.clearTimeout(timer); try { win.opener = null; } catch { /* keep going */ } };
      const hear = (e) => { if (e.source !== from) return; end(); let host = ''; try { host = new URL(e.origin).host; } catch { /* a local file */ } arrive(e.data && e.data.dosije === 1 ? e.data : null, host ? `Послао га је сајт ${host}.` : 'Послала га је страна коју си отворио.'); };
      const timer = win.setTimeout(() => { end(); say('Текст није стигао. Копирај чланак и налепи га овде.'); }, 10000);
      win.addEventListener('message', hear);
      say('Чека се текст са странице…');
      from.postMessage('dosije-cekam', '*');                                      // says only that this page is ready
    }
    /* „Подели" on the phone: podela-sw.js holds the text and gives it once. */
    async function fetchShared() {
      say('Преузима се подељени текст…');
      let got = null;
      try {
        const reg = await win.navigator.serviceWorker.getRegistration('podela'), channel = new win.MessageChannel();
        got = await new Promise((done) => { channel.port1.onmessage = (e) => done(e.data); reg.active.postMessage('dosije-daj', [channel.port2]); win.setTimeout(() => done(null), 5000); });
      } catch { /* no worker */ }
      if (got) arrive(got, 'Поделио си га из друге апликације.'); else say('Подељени текст више није ту. Подели га поново или га налепи.');
    }

    /* The box on the home page (primopredaja.js): the reader already asked for this text to be read. */
    async function fromBox() {
      const got = await win.DOSIJE_PRIMOPREDAJA.arrived('rentgen.html');
      if (!got || typeof got.tekst !== 'string' || !got.tekst.trim()) { say('Текст са почетне стране више није ту. Налепи га овде.'); box.focus(); return; }
      typed = false; box.value = got.tekst.slice(0, E.MAX_TEXT);
      await read('');
    }

    async function fromAddress() {
      const hash = win.location.hash;
      if (win.DOSIJE_PRIMOPREDAJA && hash === win.DOSIJE_PRIMOPREDAJA.SIGN) { await fromBox(); return; }
      if (hash === '#prima' || hash === '#podeljeno') { try { win.history.replaceState(null, '', win.location.pathname + win.location.search); } catch { /* keep going */ } (hash === '#prima' ? listen : fetchShared)(); return; }
      if (!/[#&]s=/.test(hash)) return;
      const generation = ++readGeneration, current = () => generation === readGeneration && win.location.hash === hash;
      try { await first; } catch { if (current()) fail(); return; }
      if (!current()) return;
      const a = E.decode(hash, ix);
      if (!a.ids.length) { say('Ова веза не садржи ниједан познат запис.'); return; }
      try { await load(); } catch { if (current()) fail(); return; }
      if (!current()) return;
      url = ''; box.value = ''; picked = []; shared = true; found = E.fromIds(a.ids); typed = true; dan.value = a.day && a.day <= today ? a.day : today;
      show(false);
    }
    win.addEventListener('hashchange', fromAddress);
    const started = fromAddress();
    return {started};
  }
  return {EXAMPLES, card, marked, page, bibliography, bookmarklet, take, mount};
}));

},
"panel.js"(module, exports, require) {
/* „Досије уз вест": reads the open article, marks what the record knows and shows a side panel.
   Runs in the page only after the reader's click. Recognition and the cards are the ones of rentgen.html; here are only
   finding the article, the marks and the panel. The page is untrusted: its text is only text, its properties are read
   through the browser's own getters (a form or an image can take over names on document), and nothing is written into it
   except one closed element with the panel. Method and limits: docs/metod/dodatak.md. */
'use strict';
const T = require('izborna-tisina.js'), P = require('pismo.js'), V = require('vlast-engine.js'), E = require('rentgen-engine.js'), R = require('rentgen-view.js');
const BASE = 'https://vuk97.github.io/dosije/';
const win = self, doc = win.document;
const own = (type, name) => { let p = win[type].prototype; while (p && !Object.getOwnPropertyDescriptor(p, name)) p = Object.getPrototypeOf(p); const g = Object.getOwnPropertyDescriptor(p, name).get; return (o) => g.call(o); };
const call = (type, name) => { const f = win[type].prototype[name]; return (o, ...a) => f.apply(o, a); };
const bodyOf = own('Document', 'body'), pageOf = own('Document', 'documentElement'), upOf = own('Node', 'parentElement'), nameOf = own('Element', 'localName'), textOf = own('Node', 'textContent'),
  one = call('Document', 'querySelector'), all = call('Document', 'querySelectorAll'), under = call('Element', 'querySelectorAll'), attr = call('Element', 'getAttribute'), holds = call('Node', 'contains'), near = call('Element', 'closest'),
  create = call('Document', 'createElement'), walkerOf = call('Document', 'createTreeWalker'), rangeOf = call('Document', 'createRange'), add = call('Element', 'append');
const seen = win.Element.prototype.checkVisibility ? call('Element', 'checkVisibility') : () => true;

// ---------- the article ----------
const INLINE = new Set('a abbr acronym b bdi bdo big cite code data del dfn em font i ins kbd label mark q s samp small span strong sub sup time tt u var wbr'.split(' '));
const SKIP = new Set('script style noscript template textarea input select option button svg math canvas video audio iframe object embed nav footer aside dialog dosije-dodatak'.split(' '));
const ROLE = /^(navigation|complementary|contentinfo|search|dialog|alert|menu)$/;
const EXTRA = /(^|[-_ ])(comments?|komentari?|related|povezan[ea]?|share|social|promo|newsletter|sidebar|cookies?|reklam[ae]?|oglasi?|banner|tags?|breadcrumbs?|najcitanije|preporuka|izdvajamo|disqus)([-_ ]|$)/i;
const MAX_NODES = 60000;

const skipped = (el) => { const name = nameOf(el); if (SKIP.has(name)) return true; const role = attr(el, 'role'); return (role && ROLE.test(role)) || attr(el, 'hidden') !== null || attr(el, 'contenteditable') === 'true'; };
function pieces(root, drop) {
  /* Every text node under root that belongs to running text, with its nearest block. */
  const out = [], block = new Map(), off = new Map();
  const isOff = (el) => {
    if (!el || el === root) return false;
    if (!off.has(el)) { const chain = []; let e = el; while (e && e !== root && !off.has(e)) { chain.push(e); e = upOf(e); } let v = e && e !== root ? off.get(e) : false; while (chain.length) { const c = chain.pop(); v = v || skipped(c) || Boolean(drop && drop(c)); off.set(c, v); } }
    return off.get(el);
  };
  const blockOf = (el) => { if (!block.has(el)) { let e = el; while (e !== root && INLINE.has(nameOf(e)) && upOf(e)) e = upOf(e); block.set(el, e); } return block.get(el); };
  const walk = walkerOf(doc, root, 5);                                            // elements and text: <br> ends a line
  let n = 0;
  while (walk.nextNode() && n < MAX_NODES) {
    const node = walk.currentNode; n += 1;
    if (node.nodeType === 1) { if (nameOf(node) === 'br' && out.length) out[out.length - 1].br = true; continue; }
    const up = upOf(node);
    if (!node.data.trim() && !out.length) continue;
    if (up && !isOff(up)) out.push({node, up, block: blockOf(up)});
  }
  return out;
}
const linkOf = (el, stop) => { for (let e = el; e && e !== stop; e = upOf(e)) if (nameOf(e) === 'a') return true; return nameOf(stop) === 'a'; };
function articleRoot() {
  const body = bodyOf(doc), blocks = new Map(), score = new Map();
  for (const p of pieces(body)) {
    const b = blocks.get(p.block) || {len: 0, link: 0}, n = p.node.data.trim().length;
    b.len += n; if (n && linkOf(p.up, p.block)) b.link += n;
    blocks.set(p.block, b);
  }
  const good = [...blocks].filter(([el, b]) => b.len >= 60 && b.link / b.len < 0.4 && seen(el));
  for (const [el, b] of good) { let e = el === body ? el : upOf(el); for (const share of [1, 0.5, 0.25]) { if (!e) break; score.set(e, (score.get(e) || 0) + b.len * share); e = upOf(e); } }
  let best = body, most = 0;
  for (const [el, n] of score) if (n > most && el !== pageOf(doc)) { most = n; best = el; }
  const named = near(best, '[itemprop="articleBody"],[property="articleBody"]') || near(best, 'article');
  if (named) return named;
  // Paragraphs split into several boxes: one step up as long as it adds text of the same kind and not a whole page.
  const inside = (el) => good.reduce((n, [b, x]) => n + (holds(el, b) ? x.len : 0), 0);
  for (let up = upOf(best); up && up !== body && best !== body; up = upOf(up)) { const a = inside(best), b = inside(up); if (b <= a * 1.25 || b > a * 4) break; best = up; }
  return best;
}
/* Text for the engine and, for every character of it, where on the page it stands. */
function collect(list) {
  const at = [], off = [], nodes = [];
  let text = '', last = null, br = false;
  const put = (s, n, o) => { for (let k = 0; k < s.length; k += 1) { at.push(n); off.push(o); } text += s; };
  for (const p of list) {
    if (text.length > E.MAX_TEXT) break;
    const n = nodes.push(p.node) - 1, from = p.from || 0, to = p.to === undefined ? p.node.data.length : p.to;
    if (last && last !== p.block || br) { if (text && !text.endsWith('\n')) { if (text.endsWith(' ')) { text = text.slice(0, -1); at.pop(); off.pop(); } put('\n\n', n, from); } }
    last = p.block; br = Boolean(p.br);
    for (const m of p.node.data.slice(from, to).matchAll(/\s+|[\u00ad\u200b-\u200f\u2060\ufeff]+|[^\s]\p{M}*/gu)) {
      if (/^[\u00ad\u200b-\u200f\u2060\ufeff]/.test(m[0])) continue;
      if (/^\s/.test(m[0])) { if (text && !/\s$/.test(text)) put(' ', n, from + m.index); } else put(m[0].normalize('NFC'), n, from + m.index);
    }
  }
  const cut = text.length > E.MAX_TEXT;
  return {text: text.slice(0, E.MAX_TEXT), at, off, nodes, cut};
}
function chosen() {
  /* What the reader has selected, if it is more than a word or two. */
  const s = win.getSelection && win.getSelection();
  if (!s || !s.rangeCount || String(s).trim().length < 40) return null;
  const r = s.getRangeAt(0), top = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : upOf(r.commonAncestorContainer);
  if (!top || near(top, 'dosije-dodatak')) return null;
  return pieces(top).filter((p) => r.intersectsNode(p.node)).map((p) => ({...p, from: p.node === r.startContainer ? r.startOffset : 0, to: p.node === r.endContainer ? r.endOffset : p.node.data.length}));
}
function readPage(root) {
  const mine = !root && chosen();
  if (mine && mine.length) return {...collect(mine), picked: true};
  const box = root || articleRoot(), size = textOf(box).length;
  const list = pieces(box, (el) => EXTRA.test(`${attr(el, 'class') || ''} ${attr(el, 'id') || ''}`) && textOf(el).length < size * 0.4);
  const sum = new Map();                                                         // boxes made of links are lists of other articles
  for (const p of list) { const b = sum.get(p.block) || {len: 0, link: 0}, n = p.node.data.trim().length; b.len += n; if (n && linkOf(p.up, p.block)) b.link += n; sum.set(p.block, b); }
  const keep = list.filter((p) => { const b = sum.get(p.block); return !b.len || b.link / b.len < 0.7 || /^h[1-6]$/.test(nameOf(p.block)); });
  const title = root ? null : [...all(doc, 'h1')].find((h) => !holds(box, h) && seen(h) && textOf(h).trim().length > 15);
  return {...collect([...(title ? pieces(title).map((p) => ({...p, block: title})) : []), ...keep]), picked: false};
}
function pageDay(root) {
  const good = (v) => { const d = String(v || '').trim().slice(0, 10); return V.isDay(d) && d >= '2000-01-01' && d <= today() ? d : ''; };
  if (!root) {
    for (const q of ['meta[property="article:published_time"]', 'meta[itemprop="datePublished"]', 'meta[name="date"]']) { const m = one(doc, q); const d = m && good(attr(m, 'content')); if (d) return d; }
    for (const s of [...all(doc, 'script[type="application/ld+json"]')].slice(0, 20)) { const d = good((/"datePublished"\s*:\s*"([^"]{10,40})"/.exec(textOf(s).slice(0, 200000)) || [])[1]); if (d) return d; }
  }
  const t = root ? under(root, 'time[datetime]')[0] : one(doc, 'article time[datetime],main time[datetime],time[datetime]');
  return t ? good(attr(t, 'datetime')) : '';
}
const today = () => new Date(win.Date.now()).toLocaleDateString('sv-SE', {timeZone: 'Europe/Belgrade'});

// ---------- the record ----------
/* While the election silence lasts, the three people are not in the record at all: not marked, not listed, not named in a
   case, a tie or a source. The article itself may speak of the vote, and nothing of ours may stand beside it. */
function silenced(data) {
  const gone = new Set(T.PEOPLE), bad = (v) => T.named(JSON.stringify(v)) || T.hits(JSON.stringify(v)), {osnova: o, zapis: z, vlast: b} = data;
  const cases = Object.fromEntries(Object.entries(z.c).filter(([id, c]) => !bad([id, c.st])).map(([id, c]) => [id, {...c, p: c.p.filter(([who, role]) => !gone.has(who) && !bad(role)), l: bad(c.l) ? 0 : c.l, k: bad(c.k) ? 0 : c.k}]));
  const people = o.p.filter((p) => !gone.has(p[0]) && !bad(p[1])).map(([id, name, forms, ...rest]) => [id, name, forms.map((f) => { const same = (f[2] || []).filter((x) => !gone.has(x)); return same.length ? [f[0], f[1], same] : [f[0], f[1]]; }), ...rest]);
  const c = o.c.filter((x) => cases[x[0]] && !bad(x[1])), there = new Set(c.map((x) => x[0])), clean = (rows) => Object.fromEntries(Object.entries(rows).filter(([, s]) => !bad(s)));
  return {...data, osnova: {...o, p: people, c, o: o.o.filter((x) => !bad(x[1]))},
    zapis: {...z, c: Object.fromEntries(Object.entries(cases).filter(([id]) => there.has(id))), p: Object.fromEntries(Object.entries(z.p).map(([id, r]) => [id, bad(r[0]) ? ['', ...r.slice(1)] : r])), t: z.t.filter((t) => !gone.has(t[0]) && !gone.has(t[1]) && !bad(t)), s: clean(z.s)},
    vlast: {...b, sources: clean(b.sources)}};
}
const quiet = () => T.isSilent(win.Date.now());
let ready = null;
function record(data) {
  const now = quiet();
  if (!ready || ready.now !== now || ready.data !== data) {
    const d = now ? silenced(data) : {...data, zapis: {...data.zapis, s: {...data.zapis.s}}}, ix = E.prepare(d.osnova), board = V.prepare(d.vlast);
    E.connect(ix, d.zapis, board);
    const seats = new Set(board.terms.map((t) => board.people[t.p][0]));
    const office = new Set(Object.entries(d.zapis.p).filter(([id, r]) => r[3].length || r[4].length || [id, ...r[5]].some((x) => seats.has(x))).map(([id]) => id));
    ready = {now, data, ix, rec: d.zapis, board, office, edition: d.osnova.edition};
  }
  return ready;
}
/* Whom the record ties to a case the article speaks of, and the engine has not found in the text. A surname standing
   anywhere in the text, or an unclear name, counts as found: better silent than wrong. */
function absent(k, r, found, caseId) {
  const here = new Set([...r.sure.map((x) => x.id), ...r.open.flatMap((o) => o.ids)]), words = [...new Set(found.tokens.map((t) => t.w))].filter((w) => w.length > 2);
  const said = (w) => words.some((x) => E.sameWord(x, w));
  const rows = new Map();
  for (const [who, role] of k.rec.c[caseId].p) {
    if (here.has(who) || rows.has(who)) continue;
    const p = k.ix.person.get(who), o = k.ix.org.get(who), name = p || o;
    if (!name) continue;
    if (p) { if (said(p[2][0][0].split(' ').pop())) continue; }
    else { const main = E.foldWord(name[1]).split(/[^a-z0-9]+/).filter((w) => w.length > 4 && !/^(srbij|republi|drustv|javn)/.test(w)); if (main.length && main.every(said) || (o[3] || []).some(([f]) => f.split(' ').every(said))) continue; }
    // people without a recorded public function are only counted: the article may have its reasons for leaving them out
    rows.set(who, {id: who, k: p ? 'a' : 'o', name: name[1], role, shown: !p || k.office.has(who)});
  }
  return [...rows.values()].sort((a, b) => b.shown - a.shown || (a.k === b.k ? 0 : a.k === 'o' ? -1 : 1));
}

// ---------- drawing ----------
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const plural = (n, one1, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one1 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const dot = (v) => (/[.!?…]$/.test(v) ? v : `${v}.`);
const short = (v, n) => (v.length > n ? `${v.slice(0, n).replace(/\s\S*$/, '')}…` : v);
const ACTING = {vd: ', вршилац дужности', po: ', председник привременог органа'};
const CSS = `:host{all:initial!important;position:fixed!important;inset:0 0 0 auto!important;width:min(390px,100vw)!important;height:auto!important;display:block!important;visibility:visible!important;opacity:1!important;transform:none!important;filter:none!important;clip-path:none!important;pointer-events:auto!important;z-index:2147483647!important;margin:0!important;padding:0!important;border:0!important}
@media(max-width:620px){:host{inset:auto 0 0 0!important;width:100vw!important;height:62vh!important}}
@media print{:host{display:none!important}}
*{box-sizing:border-box}
.d{--b:#fbfaf4;--p:#fff;--t:#173a34;--s:#4a6158;--l:#c9d3c6;--a:#8a3f14;--w:#fbecd2;--h:#173a37;color-scheme:light;height:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--b);color:var(--t);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left;direction:ltr;box-shadow:0 0 24px rgba(0,0,0,.35);overflow-wrap:anywhere}
@media(prefers-color-scheme:dark){.d{--b:#0f2a2b;--p:#143433;--t:#eef1df;--s:#c4d4c5;--l:#54766b;--a:#f1c77f;--w:#3a3020;color-scheme:dark}}
.top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:.4rem;padding:.4rem .8rem;background:var(--h);color:#fff}
.top b{flex:1;font:900 1.35rem/1 Georgia,serif;letter-spacing:-.05em}.top b i{color:#e58d62;font-style:normal}
button{min-height:40px;padding:.3rem .8rem;border:1px solid var(--a);border-radius:8px;background:transparent;color:var(--a);font:inherit;font-weight:700;text-align:left;cursor:pointer}
.top button{min-height:44px;border-color:#789786;color:#eaf5e5}
:focus-visible{outline:3px solid #e58d62;outline-offset:1px}.d:focus{outline:none}
.in{padding:.7rem .8rem 1.4rem}
h2{margin:1.1rem 0 .3rem;font:800 1.12rem/1.25 Georgia,serif}h3{margin:.2rem 0;font:800 1.05rem/1.3 Georgia,serif}h4{margin:.8rem 0 .2rem;font-size:.95rem}
p{margin:.35rem 0}.m,.rg-muted,.rg-src{color:var(--s);font-size:.88rem}.big{font-weight:700;font-size:1.02rem}
a{color:var(--a)}ul{margin:.2rem 0;padding-left:1.1rem}li{margin:.3rem 0}
label{display:block;font-size:.88rem;color:var(--s)}input{min-height:40px;padding:.3rem .5rem;border:1px solid var(--l);border-radius:8px;background:var(--p);color:var(--t);font:inherit}
.w,.rg-note{padding:.5rem .65rem;border-left:4px solid #c98a2b;background:var(--w)}
.r{margin:.4rem 0;border:1px solid var(--l);border-left:5px solid var(--l);border-radius:8px;background:var(--p)}
.r.a{border-left-color:#c2602f}.r.o{border-left-color:#2f8a78}.r.p{border-left-color:#b5862a}.r.m{border-left-color:#5b86b8}
.r>summary{padding:.5rem .65rem;cursor:pointer;min-height:44px}.r>summary b{font-size:1rem}.r>summary span{display:block;font-size:.88rem;color:var(--s)}
.r>div{padding:0 .65rem .6rem}.r .rg-kicker,.r h3{display:none}
.rg-tag{display:inline-block;padding:0 .4rem;border:1px solid var(--l);border-radius:10px;font-size:.78rem}.rg-acts{display:flex;flex-wrap:wrap;gap:.5rem .9rem}
details details summary{min-height:32px;cursor:pointer;color:var(--a)}.b{display:flex;flex-wrap:wrap;gap:.4rem;margin:.4rem 0}`;

let view = null;                                                                 // one open panel at a time

function close() {
  if (!view) return;
  for (const k of 'aopmq') if (win.CSS && win.CSS.highlights) win.CSS.highlights.delete(`dosije-${k}`);
  win.removeEventListener('click', view.onText);
  win.clearTimeout(view.timer);
  view.host.remove();
  const back = view.back;
  view = null;
  if (back && back.isConnected && back.focus) back.focus({preventScroll: true});
}
function rangeFor(h) {
  const s = view.src, a = h.from, b = h.to - 1;
  if (!s.nodes[s.at[a]] || !s.nodes[s.at[b]]) return null;
  const r = rangeOf(doc), end = s.nodes[s.at[b]];
  try { r.setStart(s.nodes[s.at[a]], s.off[a]); r.setEnd(end, Math.min(end.data.length, s.off[b] + 1)); } catch { return null; }     // the page has changed its text since
  return r;
}
function paint() {
  if (!win.CSS || !win.CSS.highlights || !win.Highlight) return;
  const sets = {a: [], o: [], p: [], m: [], q: []}, sure = new Set(view.r.sure.map((x) => `${x.k}.${x.id}`));
  view.ranges = view.found.hits.map((h) => { const r = rangeFor(h); if (r) sets[h.k === 'a' && h.unsure && !h.ids.some((i) => sure.has(`a.${i}`)) ? 'q' : h.k].push(r); return r; });
  for (const [k, list] of Object.entries(sets)) { const set = new win.Highlight(); list.forEach((r) => set.add(r)); win.CSS.highlights.set(`dosije-${k}`, set); }
}
function html(node, text) {
  let safe = text;                                                               // every value in it went through esc()
  if (win.trustedTypes) { try { view.policy = view.policy || win.trustedTypes.createPolicy('dosije-dodatak', {createHTML: (s) => s}); safe = view.policy.createHTML(text); } catch { /* the page allows no policy of ours: try plain */ } }
  node.innerHTML = safe;
}
function draw(focus) {
  const v = view, k = v.k, found = v.found, r = v.r = E.report(k.ix, k.rec, k.board, found, v.day, v.picked);
  const openNow = new Set([...v.box.querySelectorAll('details.r[open]')].map((x) => x.dataset.key));
  const row = (kind, id, title, times, line) => `<details class="r ${kind}" data-key="${esc(`${kind}.${id}`)}"${openNow.has(`${kind}.${id}`) ? ' open' : ''}><summary><b>${esc(title)}</b>${times > 1 ? ` <small>×${times}</small>` : ''}${line ? `<span>${line}</span>` : ''}</summary><div></div></details>`;
  const office = (on) => { const f = on.find((x) => x.s !== 'u'); return f ? esc(short(`${f.title}${ACTING[f.acting] || ''}`, 130)) + (f.why === 'posle-snimka' || f.why === 'posle-vlade' ? ' (последње познато стање)' : f.conflict ? ' (записи се разликују)' : f.s === 'o' ? ' (престанак није забележен)' : '') : 'За тај дан није забележена јавна функција'; };
  const caseLine = (id) => { const c = k.rec.c[id], s = E.lastStep(c); return `${esc(short(dot(c.st || 'Стање није уписано'), 170))}${s ? ` Последње у запису: ${esc(V.srDate(s.date))}` : ''}`; };
  const cases = (n) => (n ? `. Предмета у запису: ${n}` : '');
  const count = [[r.people.length, 'особа', 'особе', 'особа'], [r.orgs.length, 'установа', 'установе', 'установа'], [r.named.length, 'предмет', 'предмета', 'предмета'], [r.towns.length, 'општина', 'општине', 'општина']].filter((x) => x[0]).map(([n, a, b, c]) => `${n} ${plural(n, a, b, c)}`);
  const what = v.src.picked ? 'означеном тексту' : 'чланку', out = [];
  out.push(`<p class="m" role="status">${v.src.picked ? 'Прочитан је само означени текст' : 'Прочитан је текст чланка'}: ${found.tokens.length} ${plural(found.tokens.length, 'реч', 'речи', 'речи')}.${v.src.cut ? ` Страна је дуга, па је прочитано првих ${E.MAX_TEXT / 1000}.000 знакова.` : ''}</p>`);
  if (!v.src.picked && found.tokens.length < 30) out.push('<p class="w">Није нађен текст чланка. Означи текст мишем, па поново притисни дугме додатка.</p>');
  out.push(`<label for="dan">Датум чланка</label><input id="dan" type="date" min="2000-01-01" max="${today()}" value="${esc(v.day)}"> <span class="m">${{sajt: 'Прочитан са странице.', red: 'Прочитан из текста.', poslednji: 'Најкаснији датум у тексту. Провери га.', danas: 'Датум није нађен, узет је данашњи. Промени га ако је вест старија.', ti: 'Изабрао си га сам.'}[v.how]}</span>`);
  out.push(`<p class="big">${count.length ? `Препознато: ${count.join(', ')}.` : 'Ниједно име из овог текста није препознато у запису. То не значи ништа о људима у њему.'}</p>`);
  if (k.now && T.named(v.src.text)) out.push(`<p class="w">${esc(T.LINE)}</p>`);
  if (r.open.length) out.push(`<h2>О коме је реч?</h2>${r.open.map((o) => { const who = o.ids.map((i) => k.ix.person.get(i)).filter(Boolean); return `<div class="w"><b>${esc(who[0][1])}</b>. ${o.unsure === 'imenjak' ? `Више особа има ово име.${o.others ? ` У регистру функционера ${plural(o.others, 'је', 'су', 'је')} још ${o.others} ${plural(o.others, 'запис', 'записа', 'записа')} са истим именом.` : ''}` : 'Име је често, а текст не каже да је реч о особи из записа.'} Подаци се не приказују док не потврдиш.<div class="b">${who.map((p) => `<button type="button" data-ja="${esc(p[0])}">Реч је о: ${esc(p[1])}${k.rec.p[p[0]][0] ? `, ${esc(short(k.rec.p[p[0]][0], 80))}` : ''}</button>`).join('')}</div></div>`; }).join('')}`);
  if (r.people.length) out.push(`<h2>Људи, на дан ${V.srDate(v.day)}</h2>${r.people.map((p) => row('a', p.id, p.name, p.times, office(p.on) + cases(p.cases.length))).join('')}`);
  if (r.named.length) out.push(`<h2>Предмети</h2>${r.named.map((c) => row('p', c.id, c.title, c.times, caseLine(c.id))).join('')}`);
  if (r.shared.length) out.push(`<h2>Предмети које деле</h2><p class="m">Препознати се заједно појављују у овим предметима. Улоге се разликују, а ${v.src.picked ? 'означени текст' : 'чланак'} можда говори о нечем другом.</p>${r.shared.slice(0, 6).map((c) => row('p', c.id, c.title, 1, `${esc(c.who.slice(0, 4).join(', '))}. ${caseLine(c.id)}`)).join('')}${r.shared.length > 6 ? `<p class="m">И још ${r.shared.length - 6}.</p>` : ''}`);
  if (r.orgs.length) out.push(`<h2>Установе, фирме и странке</h2>${r.orgs.map((o) => row('o', o.id, o.name, o.times, o.cases.length ? `Предмета у запису: ${o.cases.length}` : '')).join('')}`);
  if (r.towns.length) out.push(`<h2>Општине и градови</h2>${r.towns.map((m) => row('m', m.id, m.name, m.times, '')).join('')}`);
  const lacks = v.src.cut ? [] : r.named.map((c) => [c, absent(k, r, found, c.id)]).filter(([, list]) => list.some((x) => x.shown));
  if (lacks.length) out.push(`<h2>Ко још стоји у запису</h2><p class="m">Уз ове предмете Досије бележи и следеће, а у ${what} их није нашао. То није замерка аутору. Улога у предмету није доказ кривице.</p>${lacks.slice(0, 4).map(([c, list]) => `<h4>${esc(c.title)}</h4><ul>${list.filter((x) => x.shown).slice(0, 6).map((x) => `<li><a href="index.html#/${x.k === 'a' ? 'osoba' : 'subjekt'}/${encodeURIComponent(x.id)}">${esc(x.name)}</a>: ${esc(dot(short(x.role, 160)))}</li>`).join('')}</ul>${list.length > Math.min(6, list.filter((x) => x.shown).length) ? `<p class="m">И још ${list.length - Math.min(6, list.filter((x) => x.shown).length)} на <a href="index.html#/slucaj/${encodeURIComponent(c.id)}">страни предмета</a>.</p>` : ''}`).join('')}`);
  const age = Math.round((Date.parse(today()) - Date.parse(k.edition)) / 864e5);
  out.push(`<h2>Пре него што закључиш</h2><p class="m">Исто име није иста особа. Функција, веза или улога у предмету није доказ кривице ни одговорности. Ко није обележен, о њему Досије можда само нема запис. Препознавање може да погреши.</p><p class="m">Запис од ${V.srDate(k.edition)}${age > 45 ? `, стар ${age} ${plural(age, 'дан', 'дана', 'дана')}. <a href="dodatak.html">Преузми новији</a>.` : ''} Текст и адреса ове стране не шаљу се никуда.</p>`);
  html(v.box, out.join(''));
  for (const x of openNow) { const el = [...v.box.querySelectorAll('details.r')].find((e) => e.dataset.key === x); if (el) fill(el); }
  finish(v.root);
  paint();
  if (focus) { const el = v.box.querySelector(focus); if (el) el.focus({preventScroll: true}); }
}
/* The card is made when its row is opened. */
function fill(el) {
  const box = el.lastElementChild, k = view.k, [kind, id] = [el.dataset.key[0], el.dataset.key.slice(2)];
  if (box.firstChild) return;
  const there = view.found.hits.some((h) => (h.id === id || (h.ids || []).includes(id)) && h.k === kind);
  html(box, `${there ? '<div class="b"><button type="button" data-gde>Покажи у тексту</button></div>' : ''}${R.card(k.ix, k.rec, k.board, kind, id, view.day, {picked: view.picked.includes(id)})}`);
  finish(box);
}
function finish(root) {
  for (const a of root.querySelectorAll('a[href]')) { a.href = new win.URL(a.getAttribute('href'), BASE).href; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  if (view.latin) { const w = walkerOf(doc, root, 4); while (w.nextNode()) if (nameOf(upOf(w.currentNode) || view.host) !== 'style') w.currentNode.data = P.latin(w.currentNode.data); }
}
function show(key) {
  const list = view.found.hits.map((h, n) => [h, view.ranges && view.ranges[n]]).filter(([h, r]) => r && h.k === key[0] && (h.id === key.slice(2) || (h.ids || []).includes(key.slice(2))));
  if (!list.length) return;
  const n = (view.turn[key] = ((view.turn[key] ?? -1) + 1) % list.length), box = list[n][1].getBoundingClientRect();
  win.scrollTo({top: win.scrollY + box.top - win.innerHeight * 0.25, behavior: win.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
}
function press(e) {
  const el = e.target.closest && e.target.closest('button');
  if (!el) return;
  if (el.dataset.x !== undefined) close();
  else if (el.dataset.pismo !== undefined) { view.latin = !view.latin; bar(); draw(); view.root.querySelector('[data-pismo]').focus(); }
  else if (el.dataset.ja) { view.picked.push(el.dataset.ja); draw(`details[data-key="a.${win.CSS.escape(el.dataset.ja)}"] summary`); }
  else if (el.dataset.gde !== undefined) show(el.closest('details.r').dataset.key);
}
function bar() { html(view.top, `<b>Досије<i>.</i></b><button type="button" data-pismo aria-label="Промени писмо / Promeni pismo">${view.latin ? 'ЋИР' : 'LAT'}</button><button type="button" data-x>Затвори</button>`); if (view.latin) { view.top.firstChild.firstChild.data = 'Dosije'; view.top.lastChild.firstChild.data = 'Zatvori'; } }

/* Opens the panel. `deo`: read only this element (the trial on dodatak.html). */
function open({podaci, deo}) {
  close();
  const k = record(podaci), src = readPage(deo), found = E.scan(k.ix, src.text), day = pageDay(deo), auto = day ? {day, how: 'sajt'} : E.articleDate(found, today());
  const cyr = (src.text.match(/[\u0400-\u04ff]/g) || []).length, host = create(doc, 'dosije-dodatak'), root = host.attachShadow({mode: 'closed'}), frame = create(doc, 'div'), top = create(doc, 'div'), box = create(doc, 'div');
  try { const sheet = new win.CSSStyleSheet(); sheet.replaceSync(CSS); root.adoptedStyleSheets = [sheet]; } catch { const s = create(doc, 'style'); s.textContent = CSS; root.append(s); }
  frame.className = 'd'; frame.tabIndex = -1; frame.setAttribute('role', 'complementary'); frame.setAttribute('aria-label', 'Досије уз вест'); top.className = 'top'; box.className = 'in';
  frame.append(top, box); root.append(frame);
  host.setAttribute('translate', 'no');
  view = {k, src, found, day: auto.day, how: auto.how, picked: [], turn: {}, host, root, box, top, latin: src.text.length > 0 && cyr < src.text.length * 0.2, back: win.document.activeElement, ranges: null};
  for (const type of ['click', 'keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel', 'input', 'change']) frame.addEventListener(type, (e) => e.stopPropagation(), {passive: true});
  box.addEventListener('toggle', (e) => { if (e.target.open && e.target.matches('details.r')) fill(e.target); }, true);
  frame.addEventListener('click', press);
  frame.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  box.addEventListener('change', (e) => { if (e.target.id === 'dan' && V.isDay(e.target.value) && e.target.value <= today() && e.target.value >= '2000-01-01') { view.day = e.target.value; view.how = 'ti'; draw('#dan'); } });
  // A click on marked words opens their row; a link stays a link.
  view.onText = (e) => {
    if (!view || e.defaultPrevented || !e.isTrusted || !(e.target instanceof win.Element) || e.target === view.host || near(e.target, 'a,button,input,select,textarea,label')) return;
    const c = doc.caretPositionFromPoint ? doc.caretPositionFromPoint(e.clientX, e.clientY) : null, old = !c && doc.caretRangeFromPoint ? doc.caretRangeFromPoint(e.clientX, e.clientY) : null;
    const node = c ? c.offsetNode : old && old.startContainer, at = c ? c.offset : old && old.startOffset;
    if (!node) return;
    const hit = view.found.hits.filter((h, n) => { const r = view.ranges && view.ranges[n]; return r && !r.collapsed && r.isPointInRange(node, at); }).sort((a, b) => (a.to - a.from) - (b.to - b.from))[0];
    if (!hit) return;
    const id = hit.k === 'a' && hit.unsure ? hit.ids.find((i) => view.picked.includes(i)) : hit.id;
    const el = id ? [...view.box.querySelectorAll('details.r')].find((x) => x.dataset.key === `${hit.k}.${id}`) : view.box.querySelector('[data-ja]');
    if (!el) return;
    if (id) { el.open = true; fill(el); }
    el.scrollIntoView({block: 'start'}); view.root.firstElementChild.scrollTop -= 60;
  };
  win.addEventListener('click', view.onText);
  add(pageOf(doc), host);
  bar(); draw();
  frame.focus({preventScroll: true});
  // The silence begins or ends while the panel is open.
  const next = T.nextChange(win.Date.now());
  if (next) { const wait = () => { view.timer = win.setTimeout(() => (win.Date.now() < next ? wait() : open({podaci, deo})), Math.min(next - win.Date.now() + 50, 2e9)); }; wait(); }
  return true;
}
module.exports = {otvori: open, zatvori: close, prebaci: (what) => (view ? (close(), false) : open(what)), otvoren: () => Boolean(view)};
/* For the tests only: the extension's world and this module are out of the page's reach. */
module.exports.proba = {readPage, pageDay, silenced, absent, koren: () => view && view.root, stanje: () => view};

}
}, made = {};
const require = (path) => { const name = path.replace(/^\.\//, ''); if (!made[name]) { const module = {exports: {}}; made[name] = module; files[name].call(undefined, module, module.exports, require); } return made[name].exports; };
self.DOSIJE_DODATAK = require('panel.js');
})();
