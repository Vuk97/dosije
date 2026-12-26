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
