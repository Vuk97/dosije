/* „Склопи досије": the page. State lives in the address (after #, so it never reaches a server)
   and in this browser. The reader's „Радни сто" is only read, never written. */
((root, factory) => {
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./sklopi-core.js') : root.DOSIJE_SKLOPI, node ? require('./sklopi-izvoz.js') : root.DOSIJE_SKLOPI_IZVOZ);
  if (node) module.exports = api;
  else api.mount(root);
})(globalThis, (C, X) => {
  'use strict';
  const STORE = 'dosije.sklopi.v1', DESK = 'dosije.workspace.v1', DIR = 'sklopi-podaci/';
  const { esc } = C;

  /* Shard loader: few requests at a time, each file once. A failed file is reported, not hidden. */
  function loader(fetchImpl, version) {
    const shards = new Map(), flights = new Map();
    const get = p => {
      // Another selection may already have settled this shard since this round was queued.
      if (shards.has(p)) return Promise.resolve();
      if (flights.has(p)) return flights.get(p);
      const flight = Promise.resolve().then(async () => {
        try { const r = await fetchImpl(`${DIR}${p}?v=${encodeURIComponent(version)}`); shards.set(p, r.ok ? await r.json() : null); } catch { shards.set(p, null); }
      }).finally(() => { flights.delete(p); });
      flights.set(p, flight);
      return flight;
    };
    const ensure = async state => {
      for (let round = 0; round < 3; round++) {
        const want = C.needed(state, shards);
        if (!want.length) return;
        for (let i = 0; i < want.length; i += 6) await Promise.all(want.slice(i, i + 6).map(get));
      }
    };
    const retry = () => { for (const [k, v] of shards) if (!v) shards.delete(k); };
    return { shards, ensure, retry };
  }

  function mount(win) {
    const doc = win.document, el = id => doc.getElementById(id);
    const store = (() => { try { return win.localStorage; } catch { return null; } })();
    const read = key => { try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; } };
    const base = (() => { try { const u = new URL('.', win.location.href); return /^https?:$/.test(u.protocol) ? u.href : 'https://vuk97.github.io/dosije/'; } catch { return 'https://vuk97.github.io/dosije/'; } })();
    let mine = { v: 1, rows: {}, dossiers: {}, last: '' };
    let state = C.empty(), linkNotes = {}, rows = [], byKey = new Map(), index = null, data = null, dossier = null, turn = 0, written = '';

    const say = text => { const s = el('sk-status'); if (s) s.textContent = text; };
    const indexError = 'Подаци нису могли да се учитају. Проверите везу и поново отворите страницу.';
    let indexFlight = null, searchTurn = 0;
    // The blank reader has no catalogue dependency. Every real intent shares the
    // exact same full directory and existing shard loader; no partial results.
    const wantsSearch = q => C.fold(q).split(' ').filter(Boolean).join('').length >= 2;
    function ensureIndex() {
      if (data) return Promise.resolve(true);
      if (indexFlight) return indexFlight;
      indexFlight = (async () => {
        try {
          const r = await win.fetch(`${DIR}indeks.json`, { cache: 'no-cache' });
          if (!r.ok) throw new Error(String(r.status));
          const value = await r.json();
          if (value?.v !== 1 || typeof value.izdanje !== 'string' || !value.izdanje.trim() || typeof value.datum !== 'string' || !value.datum.trim() ||
              !Array.isArray(value.akteri) || !Array.isArray(value.predmeti)) throw new Error('index');
          // Match the existing typed address/shard identity contract. Validate the
          // complete directory before exposing it: no skipped or collapsed rows.
          const routeId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,120}$/.test(id) && !id.startsWith('registry-');
          const meaningful = text => typeof text === 'string' && !!text.trim();
          const cases = new Set(), actors = new Set();
          for (const row of value.predmeti) {
            if (!Array.isArray(row) || row.length !== 3 || !routeId(row[0]) || cases.has(row[0]) ||
                !meaningful(row[1]) || typeof row[2] !== 'string') throw new Error('index case identity');
            cases.add(row[0]);
          }
          for (const row of value.akteri) {
            if (!Array.isArray(row) || ![4, 5].includes(row.length) || !routeId(row[0]) || actors.has(row[0]) ||
                !meaningful(row[1]) || !meaningful(row[2]) || typeof row[3] !== 'string' ||
                (row.length === 5 && (!Array.isArray(row[4]) || row[4].some(a => typeof a !== 'string')))) throw new Error('index actor identity');
            actors.add(row[0]);
          }
          const nextRows = C.searchable(value), nextByKey = new Map(nextRows.map(r => [r.k + r.id, r]));
          const nextData = loader((...x) => win.fetch(...x), value.izdanje);
          index = value; rows = nextRows; byKey = nextByKey; data = nextData;
          return true;
        } catch { return false; }
      })().finally(() => { indexFlight = null; });
      return indexFlight;
    }
    const key = () => state.s.map(x => `${x.k}.${x.id}`).sort().join(',');
    const save = () => { try { store.setItem(STORE, JSON.stringify(mine)); return true; } catch { return false; } };
    function loadMine() {
      const old = read(STORE);
      if (!old || typeof old !== 'object') return;
      const dossiers = {};
      for (const [k, v] of Object.entries(old.dossiers || {})) if (typeof v === 'string') dossiers[k] = v.slice(0, C.NOTE_MAX);
      mine = { v: 1, rows: C.cleanNotes(old.rows), dossiers, last: typeof old.last === 'string' ? old.last : '' };
    }
    const withNotes = () => ({ ...state, notes: { ...mine.rows, ...(mine.dossiers[key()] ? { _: mine.dossiers[key()] } : {}) } });
    /* The link takes only notes of rows that are in the dossier now. */
    function shareState() {
      const all = withNotes(), here = new Set(['_']);
      if (dossier) [...dossier.redovi, ...dossier.spaja.predmeti, ...dossier.spaja.veze, ...dossier.spaja.tela, ...dossier.neznamo].forEach(r => here.add(r.id));
      return { ...all, notes: Object.fromEntries(Object.entries(all.notes).filter(([k]) => here.has(k))) };
    }

    function drawChips() {
      el('sk-chips').innerHTML = state.s.map(x => {
        const r = byKey.get(x.k + x.id), name = r ? r.ime : x.id;
        const cast = x.k === 'p' && data?.shards.get(C.path(x));
        const others = cast ? new Set((cast.u || []).map(p => p.id).filter(id => !state.s.some(s => s.k === 'a' && s.id === id))).size : 0;
        return `<li><b>${esc(name)}</b> <small>${esc(r ? C.TYPES[r.tip] || r.tip : 'није у овом издању')}</small>${others ? ` <button type="button" data-act="ucesnici" data-id="${esc(x.id)}">Додај све учеснике (${others})</button>` : ''} ` +
          `<button type="button" data-act="ukloni" data-k="${x.k}" data-id="${esc(x.id)}" aria-label="Уклони: ${esc(name)}">×</button></li>`;
      }).join('') || '<li class="sk-muted">Још ништа није изабрано.</li>';
    }
    const hit = r => `<li><button type="button" data-act="dodaj" data-k="${r.k}" data-id="${esc(r.id)}"${state.s.some(x => C.same(x, r)) ? ' disabled' : ''}><b>${esc(r.ime)}</b> <small>${esc(C.TYPES[r.tip] || r.tip)}${r.opis ? ` · ${esc(r.opis)}` : ''}</small></button></li>`;
    function drawHits() {
      const q = el('sk-q').value, found = index ? C.search(rows, q) : [];
      el('sk-hits').innerHTML = found.map(hit).join('') || (C.fold(q).length > 1 ? '<li class="sk-muted">Нема уређеног профила ни предмета за тај упит. Службена лица која постоје само у регистру овде се не могу изабрати.</li>' : '');
    }
    async function requestHits() {
      const me = ++searchTurn, q = el('sk-q').value;
      if (index || !wantsSearch(q)) { drawHits(); return; }
      el('sk-hits').innerHTML = '<li class="sk-muted" role="status">Учитавање списка…</li>';
      const ok = await ensureIndex();
      if (me !== searchTurn || el('sk-q').value !== q) return;
      if (ok) drawHits();
      else el('sk-hits').innerHTML = '<li class="sk-muted" role="status">' + esc(indexError) + '</li>';
    }
    function drawShare() {
      const inLink = el('sk-notes').checked, own = shareState(), code = C.encode(own, { notes: inLink });
      const url = `${base}sklopi.html#${code}`;
      el('sk-link').value = url;
      el('sk-linknote').textContent = [inLink && Object.keys(own.notes).length ? `Веза садржи ваших бележака: ${Object.keys(own.notes).length}.` : '', url.length > 2000 ? `Веза има ${url.length} знакова; неки програми за поруке секу дугачке везе.` : ''].filter(Boolean).join(' ');
      el('sk-iframe').value = X.iframe(base, state, win.DOSIJE_PISMO?.script);
    }
    function compute() {
      // During the election silence (izborna-tisina.js) the text and the files are put together without the candidacies.
      const still = win.DOSIJE_TISINA?.quiet?.();
      const shards = still ? new Map([...data.shards].map(([name, shard]) => [name, win.DOSIJE_TISINA.without(shard)])) : data.shards;
      dossier = C.assemble(withNotes(), shards, { izdanje: index.izdanje, datum: index.datum, base, veza: `${base}sklopi.html#${C.encode(state)}`, linkNotes });
    }
    function draw(focus) {
      drawChips();
      const some = state.s.length > 0;
      el('sk-filter').hidden = !some;
      el('sk-share').hidden = !some;
      el('sk-last').hidden = some || !mine.last;
      if (el('sk-go')) el('sk-go').hidden = !some;
      el('sk-od').value = state.od; el('sk-do').value = state.do; el('sk-samo').checked = state.samo;
      el('sk-pr').checked = state.pr; el('sk-pr-box').hidden = !state.s.some(x => x.k === 'p');
      el('sk-kinds').innerHTML = Object.entries(C.KINDS).map(([k, name]) => `<label class="sk-check"><input type="checkbox" data-kind="${k}"${state.v.includes(k) ? ' checked' : ''}> ${name}</label>`).join('');
      if (!some) { dossier = null; linkNotes = {}; el('izlaz').innerHTML = ''; say('Почните претрагом. Предмет можете да додате са свим учесницима.'); return; }
      compute();
      el('izlaz').innerHTML = X.render(dossier, { live: true });
      drawShare();
      say(`Записа у хронологији: ${dossier.redovi.length}. Извора: ${dossier.izvori.length}.${dossier.nedostaje.length ? ' Део података није учитан, па је досије непотпун. Поново учитајте страницу.' : ''}`);
      if (focus) { const target = doc.querySelector(focus) || el('sk-hronologija'); if (target && target.focus) target.focus(); }
    }
    function writeAddress() {
      if (state.s.length) { mine.last = C.encode(state); save(); }
      // Notes that came with the address stay in it, so a reload does not lose them. The reader's own never enter it here.
      written = C.encode({ ...state, notes: linkNotes }, { notes: true });
      try { win.history.replaceState(null, '', written ? '#' + written : win.location.pathname + (win.location.search || '')); } catch { /* the page works without it */ }
    }
    async function update(focus) {
      const me = ++turn;
      if (state.s.length && !data) {
        say('Учитавање списка…');
        const ok = await ensureIndex();
        if (me !== turn) return;
        if (!ok) { say(indexError); return; }
      }
      writeAddress();
      drawChips();
      if (data && C.needed(state, data.shards).length) { say('Учитавање записа…'); await data.ensure(state); }
      await win.DOSIJE_TISINA?.ready?.();
      if (me === turn) draw(focus);
    }
    function add(list) {
      let left = 0, added = 0;
      for (const x of list) {
        if (!byKey.has(x.k + x.id) || state.s.some(s => C.same(s, x))) continue;
        if (state.s.length >= C.MAX) { left++; continue; }
        state.s.push({ k: x.k, id: x.id }); added++;
      }
      return { left, added };
    }
    const after = ({ left }) => { if (left) say(`Досије прима највише ${C.MAX} изабраних. Није додато: ${left}.`); };

    function importDesk() {
      const saved = read(DESK)?.saved, box = el('sk-uvoz');
      const known = [...new Set(Array.isArray(saved) ? saved.filter(x => typeof x === 'string') : [])].map(id => byKey.get('p' + id) || byKey.get('a' + id)).filter(Boolean);
      const other = (Array.isArray(saved) ? new Set(saved).size : 0) - known.length;
      box.innerHTML = known.length
        ? `<p>На радном столу је ставки које могу у досије: ${known.length}.${other ? ` Осталих: ${other}.` : ''} Радни сто се не мења.</p><ul class="sk-hits">${known.map(hit).join('')}</ul><p class="sk-actions"><button type="button" data-act="uvezi-sve">Додај све, до ${C.MAX}</button></p>`
        : '<p>На радном столу у овом прегледачу нема сачуваних профила ни предмета.</p>';
      box.known = known;
    }
    async function copy(id) {
      const field = el(id);
      try { await win.navigator.clipboard.writeText(field.value); say('Копирано.'); }
      catch { if (field.select) field.select(); say('Копирање није дозвољено. Текст је означен, копирајте га ручно.'); }
    }
    const MAKE = { md: [X.markdown, 'text/markdown'], html: [X.html, 'text/html'], csv: [X.csv, 'text/csv'], json: [X.json, 'application/json'] };
    /* A file may carry the notes in its link only when the reader ticked the box. */
    function forExport() { return { ...dossier, veza: el('sk-notes').checked ? el('sk-link').value : dossier.veza }; }
    function download(as) {
      const [make, type] = MAKE[as];
      const url = win.URL.createObjectURL(new win.Blob([as === 'md' || as === 'html' ? inScript(make(forExport())) : make(forExport())], { type: `${type};charset=utf-8` }));
      const link = doc.createElement('a');
      link.href = url;
      link.download = `dosije-${state.s.slice(0, 3).map(x => x.id.slice(0, 40)).join('_')}-${String(index.izdanje).replace(/[^a-z0-9-]/gi, '')}.${as}`;
      doc.body.appendChild(link); link.click(); link.remove();
      win.setTimeout(() => win.URL.revokeObjectURL(url), 2000);
      say('Датотека је припремљена.');
    }
    /* Readable files follow the reader's script; CSV and JSON are data and stay as recorded. */
    const inScript = text => (win.DOSIJE_PISMO?.script === 'lat' ? win.DOSIJE_PISMO.text(text).replace('<html lang="sr-Cyrl">', '<html lang="sr-Latn">') : text);
    const printable = () => { if (dossier) { compute(); el('sk-print').innerHTML = X.render(forExport()).replace(/ id="/g, ' data-id="'); win.DOSIJE_PISMO?.apply(); } };

    async function act(t) {
      const { act: what, id, k } = t.dataset;
      if (what === 'dodaj') { const r = add([{ k, id }]); el('sk-q').value = ''; drawHits(); el('sk-q').focus(); await update(); after(r); }
      else if (what === 'ukloni') { state.s = state.s.filter(x => !(x.k === k && x.id === id)); await update(); el('sk-q').focus(); }
      else if (what === 'ucesnici') {
        const r = add((data.shards.get(`p/${id}.json`)?.u || []).map(p => ({ k: 'a', id: p.id })));
        state.pr = true; await update('#sk-izabrani');
        say(`Додато учесника: ${r.added}. Приказани су догађаји само из изабраних предмета; то можете да промените у филтеру.${r.left ? ` Није додато: ${r.left}, јер досије прима највише ${C.MAX}.` : ''}`);
      }
      else if (what === 'radni-sto') {
        if (!data) {
          el('sk-uvoz').textContent = 'Учитавање списка…';
          if (!await ensureIndex()) { el('sk-uvoz').textContent = indexError; return; }
        }
        importDesk();
      }
      else if (what === 'uvezi-sve') { const r = add(el('sk-uvoz').known || []); await update('#sk-izabrani'); after(r); }
      else if (what === 'poslednji') { state = { ...C.decode(mine.last), notes: {} }; await update('#sk-naslov'); }
      else if (what === 'skr') {
        const next = t.closest('li')?.nextElementSibling?.querySelector?.('[data-act="skr"]')?.dataset.id;
        state.skr = [...new Set([...state.skr, id])];
        await update(next ? `[data-act="skr"][data-id="${next}"]` : '#sk-hronologija');
      }
      else if (what === 'vrati') { state.skr = state.skr.filter(x => x !== id); await update(`[data-act="skr"][data-id="${id}"]`); }
      else if (what === 'vrati-sve') { state.skr = []; await update('#sk-hronologija'); }
      else if (what === 'izvor') { const s = el('izvor-' + t.dataset.n); if (s) { s.scrollIntoView(); s.focus(); } }
      else if (what === 'kopiraj') await copy(t.dataset.from);
      else if (what === 'stampa') { printable(); win.print(); }
      else if (what === 'izvoz') { compute(); download(t.dataset.as); }
    }
    function onClick(e) {
      const t = e.target?.closest?.('[data-act]');
      if (!t || (!data && !['radni-sto', 'poslednji'].includes(t.dataset.act))) return undefined;
      if (e.preventDefault && t.dataset.act === 'izvor') e.preventDefault();
      return act(t);
    }
    async function onChange(e) {
      const t = e.target;
      if (!t || !data) return;
      if (t.dataset?.note) {
        const text = t.value.slice(0, C.NOTE_MAX), id = t.dataset.note, box = id === '_' ? mine.dossiers : mine.rows, slot = id === '_' ? key() : id;
        if (text.trim()) box[slot] = text; else delete box[slot];
        const ok = save();
        compute(); drawShare();
        say(ok ? 'Белешка је сачувана у овом прегледачу.' : 'Прегледач не дозвољава чување. Белешка важи док је страница отворена.');
      } else if (t.dataset?.kind) {
        state.v = Object.keys(C.KINDS).filter(k => (k === t.dataset.kind ? t.checked : state.v.includes(k)));
        await update(`[data-kind="${t.dataset.kind}"]`);
      } else if (t.id === 'sk-samo') { state.samo = t.checked; await update('#sk-samo'); }
      else if (t.id === 'sk-pr') { state.pr = t.checked; await update('#sk-pr'); }
      else if (t.id === 'sk-notes') drawShare();
    }
    async function onFilter(e) {
      e.preventDefault();
      const next = C.decode(`od=${encodeURIComponent(el('sk-od').value.trim())}&do=${encodeURIComponent(el('sk-do').value.trim())}`);
      const bad = (el('sk-od').value.trim() && !next.od) || (el('sk-do').value.trim() && !next.do);
      const turned = next.od && next.do && C.parseDate(next.od).a > C.parseDate(next.do).b;
      if (bad || turned) { say(turned ? 'Почетак периода је после краја.' : 'Датум упишите као 2019, 2019-05 или 2019-05-01.'); return; }
      state.od = next.od; state.do = next.do;
      await update();
    }
    async function fromAddress() {
      const text = (win.location.hash || '').length > 1 ? win.location.hash : win.location.search || '';
      if (text.replace(/^#/, '') === written && written) return;
      const next = C.decode(text);
      if (!next.s.length && state.s.length) return; // an in-page anchor, not a selection
      linkNotes = next.notes;
      state = { ...next, notes: {} };
      await update();
    }

    async function start() {
      loadMine();
      el('sk-q').addEventListener('input', requestHits);
      el('sklopi').addEventListener('click', onClick);
      el('sklopi').addEventListener('change', onChange);
      el('sk-filter').addEventListener('submit', onFilter);
      for (const x of [el('sk-skip'), el('sk-go')]) x?.addEventListener('click', e => { e.preventDefault(); el('izlaz').scrollIntoView?.(); el('izlaz').focus(); });
      win.addEventListener('dosije-pismo', () => { if (dossier) drawShare(); });
      win.addEventListener('hashchange', fromAddress);
      win.addEventListener('beforeprint', printable);
      win.addEventListener('afterprint', () => { el('sk-print').innerHTML = ''; });
      const address = fromAddress();
      if (el('sk-q').value) await Promise.all([address, requestHits()]);
      else await address;
    }
    return { ready: start(), onClick, onChange, onFilter, get dossier() { return dossier; }, get state() { return state; } };
  }
  return { mount, loader };
});
