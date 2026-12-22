/* Питај Досије: page. Reads the address, asks the engine, draws the answer. Text only through textContent. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_PITAJ_VIEW = api; api.boot(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PUBLIC = 'https://vuk97.github.io/dosije/pitaj.html';
  const FIRST = 12;
  const TYPES = {funkcija: 'Ко је био на функцији', 'funkcije-osobe': 'Функције једне особе', predmet: 'Стање предмета', dogadjaji: 'Шта се десило', veza: 'Веза између два актера',
    'predmeti-aktera': 'Предмети у којима се актер појављује', krivica: 'Поступци и исходи, без пресуђивања', mediji: 'Новац са медијских конкурса', izbori: 'Избори 2026', broj: 'Бројање', 'ko-je': 'Ко је то'};
  const STATUS = {odgovor: 'Одговор из записа', izbor: 'Потребан је ваш избор', pregled: 'Питање није прочитано у целини, ово је преглед', nema: 'У записима нема', odbijeno: 'Без одговора'};
  const PICK = /^([a-z0-9]{2,12}):([A-Za-z0-9:_ -]{1,120})$/;

  /* ?q=…&izbor=lice:sinisa-mali;predmet:savamala */
  function readAddress(search) {
    let q = '', raw = '';
    try { const p = new URLSearchParams(search || ''); q = (p.get('q') || '').slice(0, 300); raw = (p.get('izbor') || '').slice(0, 600); } catch (_) { return {q: '', picks: {}}; }
    const picks = {};
    for (const part of raw.split(';')) { const m = PICK.exec(part); if (m) picks[m[1]] = m[2]; }
    return {q: q.trim(), picks};
  }
  function writeAddress(q, picks) {
    const list = Object.entries(picks || {}).map(([k, v]) => `${k}:${v}`).filter((x) => PICK.test(x));
    return `?q=${encodeURIComponent(q)}${list.length ? `&izbor=${encodeURIComponent(list.join(';'))}` : ''}`;
  }
  const day = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); return m ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : ''; };
  /* Plain text for the copy button: answer, how it was read, first records, edition and link. */
  function citation(a, link, today) {
    const out = [`Питање: ${a.q}`, `Одговор: ${a.sentence}`];
    if (a.how.length) out.push(`Како је израчунато: ${a.how.join('; ')}.`);
    a.records.slice(0, 5).forEach((r, i) => {
      if (!i) out.push('Записи:');
      const src = r.sources.map((x) => `${x.publisher ? `${x.publisher}, ` : ''}${x.title}${x.url ? ` <${x.url}>` : ''}`).slice(0, 2).join('; ');
      out.push(`- ${r.date ? `${r.date.replace(/\.$/, '')}: ` : ''}${r.text}${r.level ? ` [${r.level}]` : ''}${src ? ` Извор: ${src}` : ''}`);
    });
    if (a.total > 5) out.push(`(приказано 5 од ${a.total} записа)`);
    if (a.gaps.length) out.push(`Ограничење: ${a.gaps[0]}`);
    out.push(`Извор: Досије, „Питај Досије", издање ${day(a.edition)} ${link}${today ? ` (приступљено ${today})` : ''}`);
    return out.join('\n');
  }

  function mount(win, engine) {
    const doc = win.document;
    const $ = (id) => doc.getElementById(id);
    const form = $('pitaj-forma'), input = $('pitaj-polje'), list = $('pitaj-predlozi'), box = $('pitaj-odgovor'), examples = $('pitaj-primeri');
    if (!form || !input || !box) return null;
    const h = (tag, props, ...kids) => {
      const node = doc.createElement(tag);
      for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k === 'text') node.textContent = v; else if (k === 'on') for (const [e, f] of Object.entries(v)) node.addEventListener(e, f); else node.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : String(v)); }
      for (const kid of kids.flat()) if (kid) node.appendChild(typeof kid === 'string' ? doc.createTextNode(kid) : kid);
      return node;
    };
    const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); };
    const out = (href, text) => h('a', /^https?:/.test(href) ? {href, text, target: '_blank', rel: 'noopener noreferrer'} : {href, text});
    let turn = 0, choice = -1, items = [];
    const script = (text) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(text) : text);      // the reader's Latin or Cyrillic

    function sources(record) {
      if (!record.sources.length) return null;
      const p = h('p', {cls: 'pitaj-src'}, record.sources.length > 1 ? 'Извори: ' : 'Извор: ');
      record.sources.slice(0, 5).forEach((s, i) => {
        if (i) p.appendChild(doc.createTextNode('; '));
        p.appendChild(s.url ? out(s.url, s.title) : doc.createTextNode(s.title));
        const tail = [s.publisher, s.date].filter(Boolean).join(', ');
        if (tail) p.appendChild(doc.createTextNode(` (${tail})`));
      });
      return p;
    }
    const record = (r) => h('li', {},
      h('p', {}, r.date ? h('span', {cls: 'pitaj-date', text: r.date}) : null, r.scheduled ? ' (заказано)' : null, r.date && r.where ? ' · ' : null, r.where ? h('span', {cls: 'pitaj-muted', text: r.where}) : null),
      h('p', {text: r.text}), r.note ? h('p', {cls: 'pitaj-muted', text: r.note}) : null,
      r.level ? h('span', {cls: 'pitaj-level', text: r.level}) : null, sources(r), r.href ? h('p', {}, out(r.href, 'Отвори запис на сајту')) : null);

    function records(a) {
      const ul = h('ul', {cls: 'pitaj-records'}, a.records.slice(0, FIRST).map(record));
      const part = [h('h2', {text: a.blocks ? `Последњи датирани записи (${a.records.length})` : `Записи на којима почива (${a.total || a.records.length})`}), ul];
      if (a.records.length < a.total) part.splice(1, 0, h('p', {cls: 'pitaj-muted', text: `Приказано је ${a.records.length} од ${a.total}. Сви су на страници предмета.`}));
      if (a.records.length > FIRST) {
        let shown = FIRST;
        const more = h('button', {type: 'button', text: `Прикажи још (${a.records.length - shown})`, on: {click: () => {
          const next = a.records.slice(shown, shown + 40).map(record);
          next.forEach((n) => ul.appendChild(n)); shown += next.length;
          if (shown >= a.records.length) more.parentNode && more.parentNode.removeChild(more); else more.textContent = `Прикажи још (${a.records.length - shown})`;
        }}});
        part.push(h('p', {}, more));
      }
      return part;
    }
    const table = (t) => h('div', {cls: 'pitaj-table', tabindex: '0', role: 'region', 'aria-label': t.title}, h('table', {}, h('caption', {text: t.title}),
      h('thead', {}, h('tr', {}, t.head.map((x) => h('th', {scope: 'col', text: x})))), h('tbody', {}, t.rows.map((r) => h('tr', {}, r.map((x) => h('td', {text: x})))))));

    function link(q, picks) {
      const loc = win.location || {};
      return `${/^https?:/.test(loc.href || '') ? String(loc.href).split(/[?#]/)[0] : PUBLIC}${writeAddress(q, picks)}`;
    }
    function draw(a, picks) {
      clear(box);
      const card = h('article', {cls: `pitaj-card ${a.status}`});
      card.appendChild(h('p', {cls: 'pitaj-tag', text: [STATUS[a.status], TYPES[a.type]].filter(Boolean).join(' · ')}));
      card.appendChild(h('p', {cls: 'pitaj-sentence', text: a.sentence}));
      const options = () => a.options.length && card.appendChild(h('ul', {cls: 'pitaj-options'}, a.options.map((o) => h('li', {}, h('button', {type: 'button', on: {click: () => go(o.q, o.pick, true)}}, o.text, o.hint ? h('span', {text: o.hint}) : null)))));
      if (a.status !== 'pregled' && !a.blocks) options();
      if (a.facts) { const dl = h('dl', {cls: 'pitaj-facts'}); for (const [k, v] of a.facts) { dl.appendChild(h('dt', {text: k})); dl.appendChild(h('dd', {text: v})); } card.appendChild(dl); }
      if (a.actions && a.actions.length) card.appendChild(h('p', {cls: 'pitaj-tools'}, a.actions.map((l) => h('a', {href: l.href, text: l.text}))));
      for (const b of a.blocks || []) { card.appendChild(h('h2', {text: b.title})); card.appendChild(h('ul', {cls: 'pitaj-records'}, b.items.map((x) => h('li', {}, h('p', {}, x.href ? out(x.href, x.text) : x.text), x.note ? h('p', {cls: 'pitaj-muted', text: x.note}) : null)))); }
      for (const t of a.tables || []) card.appendChild(table(t));
      if (a.status === 'pregled' || a.blocks) options();
      if (a.records.length) records(a).forEach((n) => card.appendChild(n));
      if (a.how.length) { card.appendChild(h('h2', {text: 'Како је израчунато'})); card.appendChild(h('ul', {}, a.how.map((x) => h('li', {text: x})))); }
      if (a.gaps.length) { card.appendChild(h('h2', {text: 'Шта подаци не покривају'})); card.appendChild(h('ul', {}, a.gaps.map((x) => h('li', {text: x})))); }
      if (a.links.length) { card.appendChild(h('h2', {text: a.status === 'odbijeno' ? 'Најближе странице' : 'Даље на сајту'})); card.appendChild(h('ul', {}, a.links.map((l) => h('li', {}, out(l.href, l.text))))); }
      if (a.status === 'odgovor' || a.status === 'nema' || a.status === 'pregled') {
        const said = h('span', {cls: 'pitaj-muted', role: 'status'});
        const copy = h('button', {type: 'button', text: 'Копирај одговор са изворима', on: {click: async () => {
          const now = new Date(), text = citation(a, link(a.q, picks), `${now.getDate()}. ${now.getMonth() + 1}. ${now.getFullYear()}.`);
          said.textContent = (await toClipboard(script(text))) ? 'Копирано, са издањем и везом.' : 'Копирање није успело. Означите текст ручно.';
        }}});
        card.appendChild(h('div', {cls: 'pitaj-actions'}, copy, said));
      }
      card.appendChild(h('p', {cls: 'pitaj-muted', text: `Издање ${day(a.edition)}`}));
      box.appendChild(card);
    }
    async function toClipboard(text) {
      try { if (win.navigator && win.navigator.clipboard && win.navigator.clipboard.writeText) { await win.navigator.clipboard.writeText(text); return true; } } catch (_) { /* fall through to the older way */ }
      try {
        const area = h('textarea', {'aria-hidden': 'true', style: 'position:fixed;left:-999px'});
        area.value = text; doc.body.appendChild(area); area.select();
        const ok = doc.execCommand('copy'); doc.body.removeChild(area); return ok;
      } catch (_) { return false; }
    }
    function drawEmpty() {
      clear(box);
      box.appendChild(h('div', {cls: 'pitaj-card'}, h('p', {cls: 'pitaj-sentence', text: 'Још нема питања.'}), h('p', {text: 'Упишите питање горе или изаберите пример испод. Најбоље раде кратка питања са именом, функцијом, предметом, местом или датумом.'})));
    }
    function drawError(q, picks) {
      clear(box);
      box.appendChild(h('div', {cls: 'pitaj-card odbijeno'}, h('p', {cls: 'pitaj-sentence', text: 'Записи нису учитани.'}), h('p', {text: 'Проверите везу са интернетом, па покушајте поново. Ово није одговор на питање.'}), h('button', {type: 'button', text: 'Покушај поново', on: {click: () => show(q, picks)}})));
    }
    async function show(q, picks, focus) {
      const mine = turn += 1;
      hide();
      input.value = script(q);
      doc.title = q ? `${q} | Питај Досије` : 'Питај | Досије';
      if (!q) { drawEmpty(); return; }
      box.setAttribute('aria-busy', 'true');
      try { const a = await engine.ask(q, picks); if (mine !== turn) return; if (a.status === 'prazno') drawEmpty(); else draw(a, picks); if (focus && box.focus) box.focus({preventScroll: false}); } catch (error) { if (mine === turn) drawError(q, picks); if (win.console && win.console.error) win.console.error(error); }
      if (mine === turn) box.setAttribute('aria-busy', 'false');
    }
    function go(q, picks, focus) {
      const address = writeAddress(q, picks);
      try { if (win.history && win.history.pushState) win.history.pushState(null, '', q ? address : 'pitaj.html'); } catch (_) { /* file:// */ }
      return show(q, picks || {}, focus);
    }
    // ---- suggestions ----
    function hide() { items = []; choice = -1; if (list) { clear(list); list.hidden = true; } input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function suggest() {
      if (!list) return;
      const found = engine.suggest(input.value);
      hide();
      if (!found.length) return;
      items = found;
      found.forEach((q, i) => list.appendChild(h('li', {id: `pitaj-predlog-${i}`, role: 'option', 'aria-selected': 'false', text: q, on: {mousedown: (e) => { if (e && e.preventDefault) e.preventDefault(); go(q, {}, true); }}})));
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function move(step) {
      if (!items.length) { suggest(); if (!items.length) return; }
      choice = (choice + step + items.length + (choice < 0 && step < 0 ? 1 : 0)) % items.length;
      [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === choice ? 'true' : 'false'));
      input.setAttribute('aria-activedescendant', `pitaj-predlog-${choice}`);
    }
    input.addEventListener('input', suggest);
    input.addEventListener('blur', hide);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Escape' && items.length) { e.preventDefault(); hide(); } else if (e.key === 'Enter' && choice >= 0) { e.preventDefault(); go(items[choice], {}, true); }
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); go(input.value.trim(), {}, true); });
    if (win.addEventListener) win.addEventListener('popstate', () => { const a = readAddress(win.location.search); show(a.q, a.picks); });
    if (examples) {
      examples.appendChild(h('h2', {text: 'Примери'}));
      examples.appendChild(h('ul', {}, engine.EXAMPLES.map((q) => h('li', {}, h('a', {href: `pitaj.html${writeAddress(q)}`, text: q, on: {click: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); go(q, {}, true); }}})))));
      examples.appendChild(h('p', {cls: 'pitaj-muted', text: 'Питање се обрађује у вашем прегледачу и не шаље се никоме. Име у било ком падежу, латиница без квачица и једно погрешно слово су у реду.'}));
    }
    const first = readAddress(win.location && win.location.search);
    // the index is needed for suggestions too, so load it before the first question
    const ready = engine.init().then(() => show(first.q, first.picks), () => drawError(first.q, first.picks));
    return {ready, go, show, suggest, move};
  }
  function boot(win) {
    if (!win || !win.document || !win.DOSIJE_PITAJ || !win.fetch) return null;
    const load = (name) => {
      if (!/^[a-z]+(-[a-z0-9]+)?\.json$/.test(name)) return Promise.reject(new Error('Непознат део индекса'));
      return win.fetch(`pitaj-data/${name}`, {credentials: 'same-origin'}).then((r) => { if (!r.ok) throw new Error(`Део индекса ${name} није учитан`); return r.json(); });
    };
    // „Власт на дан": the same records must answer here, or two pages of one site contradict each other
    let table = null;
    const board = () => {
      if (!win.VlastEngine) return Promise.resolve(null);
      table = table || win.fetch('vlast-data/osnova.json', {credentials: 'same-origin'}).then((r) => { if (!r.ok) throw new Error('Табла није учитана'); return r.json(); })
        .then((data) => ({E: win.VlastEngine, base: win.VlastEngine.prepare(data)})).catch((error) => { table = null; throw error; });
      return table;
    };
    // the election silence is read from the clock of izbori-27.js; without that file nobody is shown as a candidate
    const silent = win.DOSIJE_IZBORI27 ? win.DOSIJE_IZBORI27.serverClock(win).silent : async () => true;
    return mount(win, win.DOSIJE_PITAJ.createEngine({load, board, silent}));
  }
  return {mount, boot, readAddress, writeAddress, citation};
});
