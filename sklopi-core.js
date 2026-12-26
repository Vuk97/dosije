/* „Склопи досије": pure logic shared by sklopi.html and ugradi.html. No DOM, no fetch, no storage.
   Input: the search index and the shards from scripts/build_sklopi.py. Output: one plain
   dossier object that the page, the embed and every export render. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_SKLOPI = api;
})(globalThis, () => {
  'use strict';
  const MAX = 12;
  const NOTE_MAX = 1000;
  const CAUTION = 'Присуство у бази не значи кривицу. Оптужница није пресуда, а првостепена пресуда није коначна.';
  const KINDS = {
    dogadjaj: 'Догађај у предмету', organ: 'Корак органа', funkcija: 'Функција', profil: 'Запис из профила', odgovor: 'Одговор прозваних',
  };
  const LEVELS = { FACT: 'чињеница по извору', ALLEGATION: 'приписани навод', DISPUTED: 'спорно', ZAPIS: 'запис по извору' };
  const REVIEW = { ceka: 'чека уредничку проверу', registar: 'према приказу регистра, оригинал није независно проверен' };
  const TYPES = {
    person: 'особа', party: 'странка', institution: 'институција', company: 'предузеће', platform: 'платформа', media: 'медиј',
    parliamentary_group: 'посланичка група', electoral_list: 'изборна листа', predmet: 'предмет',
  };
  const ID = /^[a-z0-9][a-z0-9-]{0,120}$/;
  const RID = /^[a-z0-9][a-z0-9-]{0,140}$/;

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const safeUrl = v => {
    try { const u = new URL(String(v)); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; }
  };
  const uniq = list => [...new Set(list)];
  const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  /* ---- search: Latin, Cyrillic and no diacritics land on one key ---- */
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const LAT = ['a', 'b', 'v', 'g', 'd', 'dj', 'e', 'z', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's', 't', 'c', 'u', 'f', 'h', 'c', 'c', 'dz', 's'];
  const MAP = new Map([...CYR].map((c, i) => [c, LAT[i]]));
  MAP.set('đ', 'dj');
  function fold(text) {
    let out = '';
    for (const c of String(text ?? '').toLowerCase().normalize('NFC')) {
      out += MAP.get(c) ?? c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return out.replace(/[^a-z0-9]+/g, ' ').trim();
  }
  /* Readers also type „Vucic Djordje" as „Dorde"; a second, looser key accepts d for dj. */
  const loose = key => key.replace(/dj/g, 'd');
  function searchable(index) {
    const rows = [
      ...index.predmeti.map(([id, ime, opis]) => ({ k: 'p', id, ime, tip: 'predmet', opis })),
      ...index.akteri.map(([id, tip, ime, opis, alias]) => ({ k: 'a', id, ime, tip, opis, alias })),
    ];
    return rows.map(r => ({ ...r, key: fold([r.ime, ...(r.alias || [])].join(' ')), more: fold(r.opis) }));
  }
  function search(rows, query, limit = 12) {
    const words = fold(query).split(' ').filter(Boolean);
    if (!words.length || words.join('').length < 2) return [];
    const starts = (key, w) => (' ' + key).includes(' ' + w);
    const scored = [];
    for (const r of rows) {
      const rate = w => (starts(r.key, w) || starts(loose(r.key), loose(w)) ? 0 : w.length > 2 && r.key.includes(w) ? 1 : w.length > 2 && starts(r.more, w) ? 2 : 9);
      const worst = Math.max(...words.map(rate));
      if (worst < 9) scored.push([worst ? worst : loose(fold(r.ime)) === loose(words.join(' ')) ? -2 : r.key.startsWith(words.join(' ')) ? -1 : 0, r]);
    }
    // Order is by quality of the match, then by name: never by number of cases. A whole name comes before a longer name
    // that starts with it, so „Ивица Дачић" is the person and not the electoral list named after him.
    return scored.sort((a, b) => a[0] - b[0] || byText(a[1].key, b[1].key) || byText(a[1].id, b[1].id)).slice(0, limit).map(x => x[1]);
  }

  /* ---- dates: a year stays a year ---- */
  const MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const pad = n => String(n).padStart(2, '0');
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  function parseDate(value) {
    const text = String(value ?? '').trim();
    let m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text))) {
      if (+m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > lastDay(+m[1], +m[2])) return null;
      return { a: text, b: text, p: 'dan', o: `${+m[3]}. ${+m[2]}. ${m[1]}.` };
    }
    if ((m = /^(\d{4})-(\d{2})$/.exec(text)) && +m[2] >= 1 && +m[2] <= 12) return { a: `${text}-01`, b: `${text}-${pad(lastDay(+m[1], +m[2]))}`, p: 'mesec', o: `${MONTHS[+m[2] - 1]} ${m[1]}.` };
    if (/^\d{4}$/.test(text)) return { a: `${text}-01-01`, b: `${text}-12-31`, p: 'godina', o: `${text}.` };
    if ((m = /^(\d{4})-Q([1-4])$/.exec(text))) {
      const q = +m[2];
      return { a: `${m[1]}-${pad(q * 3 - 2)}-01`, b: `${m[1]}-${pad(q * 3)}-${pad(lastDay(+m[1], q * 3))}`, p: 'kvartal', o: `${q}. квартал ${m[1]}.` };
    }
    if ((m = /^(\d{4})-(\d{4})$/.exec(text)) || (m = /^(\d{4}(?:-\d{2}-\d{2})?)\/(\d{4}(?:-\d{2}-\d{2})?)$/.exec(text))) {
      const x = parseDate(m[1]), y = parseDate(m[2]);
      return x && y && x.a <= y.b ? { a: x.a, b: y.b, p: 'raspon', o: `${x.o} – ${y.o}` } : null;
    }
    return null;
  }
  const PRECISION = { dan: '', mesec: 'познат је само месец', godina: 'позната је само година', kvartal: 'познат је само квартал', raspon: 'извор наводи раздобље' };
  /* A record or an office: position on the axis, honest label and what is not known. */
  function when(row) {
    const start = parseDate(row.d || row.dd), end = parseDate(row.dt);
    if (row.dt || row.otvoren) {
      const label = start && end ? `${start.o} – ${end.o}` : start ? `од ${start.o}, крај није наведен` : end ? `до ${end.o}, почетак није наведен` : 'датум није наведен';
      const at = start || end;
      return { a: at ? at.a : '', b: end ? end.b : at ? '9999-12-31' : '', w: at ? at.b : '', p: at ? at.p : '', o: label, n: '' };
    }
    if (!start) return { a: '', b: '', w: '', p: '', o: 'датум није наведен', n: '' };
    return { a: start.a, b: start.b, w: start.b, p: start.p, o: start.o, n: PRECISION[start.p] };
  }
  /* Earlier first; on the same first day the less precise date goes first, because it may be earlier. Undated last. */
  function compareWhen(x, y) {
    if (!x.a || !y.a) return x.a ? -1 : y.a ? 1 : 0;
    return byText(x.a, y.a) || byText(y.w, x.w);
  }
  /* Days on which the office surely lasted. With no recorded end only the recorded start is sure. */
  function core(office) {
    const start = parseDate(office.d), end = parseDate(office.dt);
    if (!start || (office.dt && !end)) return null;
    const lo = start.b, hi = end ? end.a : start.b;
    return lo <= hi ? { lo, hi } : null;
  }
  const covers = (office, w) => { const c = core(office); return !!(c && office.dt && w.a && c.lo <= w.a && w.b <= c.hi); };

  /* ---- selection in the address ---- */
  const empty = () => ({ s: [], od: '', do: '', v: Object.keys(KINDS), samo: false, pr: false, skr: [], notes: {} });
  const encodeNotes = notes => {
    const bytes = new TextEncoder().encode(JSON.stringify(notes));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  function cleanNotes(value) {
    const out = {};
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [k, v] of Object.entries(value).slice(0, 300)) if ((k === '_' || RID.test(k)) && typeof v === 'string' && v.trim()) out[k] = v.slice(0, NOTE_MAX);
    }
    return out;
  }
  function decodeNotes(text) {
    try { return cleanNotes(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); } catch { return {}; }
  }
  const cleanDay = v => { const d = parseDate(v); return d && d.p !== 'raspon' && d.p !== 'kvartal' ? String(v) : ''; };
  function encode(state, { notes = false } = {}) {
    const parts = [];
    if (state.s.length) parts.push('s=' + state.s.map(x => `${x.k}.${x.id}`).join(','));
    if (state.od) parts.push('od=' + state.od);
    if (state.do) parts.push('do=' + state.do);
    if (state.v.length !== Object.keys(KINDS).length) parts.push('v=' + (Object.keys(KINDS).filter(k => state.v.includes(k)).join(',') || '0'));
    if (state.samo) parts.push('samo=1');
    if (state.pr) parts.push('pr=1');
    if (state.skr.length) parts.push('skr=' + [...state.skr].sort().join('.'));
    const kept = cleanNotes(state.notes);
    if (notes && Object.keys(kept).length) parts.push('b=' + encodeNotes(kept));
    return parts.join('&');
  }
  function decode(text) {
    const q = new URLSearchParams(String(text || '').replace(/^[#?]/, ''));
    const state = empty(), seen = new Set();
    const add = (k, id) => { if (ID.test(id) && !id.startsWith('registry-') && !seen.has(k + id) && state.s.length < MAX) { seen.add(k + id); state.s.push({ k, id }); } };
    for (const item of (q.get('s') || '').split(',')) { const m = /^([ap])\.(.+)$/.exec(item.trim()); if (m) add(m[1], m[2]); }
    if (q.get('predmet')) add('p', q.get('predmet'));
    state.od = cleanDay(q.get('od'));
    state.do = cleanDay(q.get('do'));
    if (q.has('v')) state.v = Object.keys(KINDS).filter(k => q.get('v').split(',').includes(k));
    state.samo = q.get('samo') === '1';
    state.pr = q.get('pr') === '1';
    state.skr = uniq((q.get('skr') || '').split('.').filter(x => RID.test(x))).slice(0, 500);
    if (q.get('b')) state.notes = decodeNotes(q.get('b'));
    return state;
  }
  const same = (x, y) => x.k === y.k && x.id === y.id;

  /* ---- shards ---- */
  const path = x => `${x.k}/${x.id}.json`;
  /* Files still needed: the chosen subjects, then every case in which a chosen actor has a recorded role. */
  function needed(state, shards) {
    const want = state.s.map(path);
    for (const x of state.s) if (x.k === 'a') for (const r of shards.get(path(x))?.sl || []) want.push(`p/${r.p}.json`);
    return uniq(want).filter(p => !shards.has(p));
  }

  function assemble(state, shards, { izdanje = '', datum = '', base = '', veza = '', linkNotes = {} } = {}) {
    const chosen = state.s.filter(x => shards.get(path(x)));
    const missing = needed(state, shards).concat(state.s.filter(x => shards.has(path(x)) && !shards.get(path(x))).map(path),
      uniq(chosen.filter(x => x.k === 'a').flatMap(x => (shards.get(path(x)).sl || []).map(r => `p/${r.p}.json`))).filter(p => shards.has(p) && !shards.get(p)));
    const actors = chosen.filter(x => x.k === 'a').map(x => shards.get(path(x)));
    const picked = new Set(actors.map(a => a.id));
    const chosenCases = new Set(chosen.filter(x => x.k === 'p').map(x => x.id));
    const caseIds = uniq([...chosenCases, ...actors.flatMap(a => (a.sl || []).map(r => r.p))]).filter(id => shards.get(`p/${id}.json`));
    const cases = new Map(caseIds.map(id => [id, shards.get(`p/${id}.json`)]));
    const names = new Map([...actors.map(a => ['a' + a.id, a.ime]), ...[...cases].map(([id, c]) => ['p' + id, c.ime])]);
    const sources = new Map(), sourceRows = new Map(), conflictingIds = new Set(), urlIds = new Map();
    for (const shard of [...actors, ...cases.values()]) for (const [id, s] of Object.entries(shard.i || {})) {
      sources.set(id, s); // Existing bibliography selection and URL numbering remain unchanged.
      const rowKey = JSON.stringify(s);
      if (sourceRows.has(id) && sourceRows.get(id) !== rowKey) conflictingIds.add(id);
      sourceRows.set(id, rowKey);
      const url = safeUrl(s?.[2]);
      if (url) { if (!urlIds.has(url)) urlIds.set(url, new Set()); urlIds.get(url).add(id); }
    }
    // ID is an exact recorded identity, not an inferred URL alias or new route.
    const sourceIdentity = (id, s, url) => RID.test(id) && Array.isArray(s) && s.length === 5 &&
      s.every(v => typeof v === 'string') && s[2] === url && !conflictingIds.has(id) &&
      urlIds.get(url)?.size === 1 ? { sourceId: id } : {};
    const hidden = new Set(state.skr);
    const onlyChosen = state.pr && chosenCases.size > 0;
    const link = x => (x.k === 'p' ? `${base}index.html#/slucaj/${x.id}` : `${base}index.html#/${x.tip === 'person' ? 'osoba' : 'subjekt'}/${x.id}`);

    /* bibliography: numbered in order of first use; one address is one entry */
    const izvori = [], numbers = new Map();
    const cite = ids => uniq((ids || []).map(id => {
      const s = sources.get(id), url = s && safeUrl(s[2]);
      if (!url) return 0;
      if (!numbers.has(url)) { numbers.set(url, izvori.length + 1); izvori.push({ n: izvori.length + 1, naslov: s[0] || url, izdavac: s[1], url, datum: s[3], provereno: s[4], ...sourceIdentity(id, s, url) }); }
      return numbers.get(url);
    }).filter(Boolean)).sort((a, b) => a - b);

    /* merge: one record, one row, however many chosen subjects bring it */
    const rows = new Map();
    const put = (r, extra) => {
      const old = rows.get(r.id);
      if (!old) { rows.set(r.id, { ...r, s: [...(r.s || [])], direct: new Set(extra.direct), via: new Set(extra.via || []), cs: uniq(extra.cs || []) }); return; }
      extra.direct.forEach(x => old.direct.add(x));
      (extra.via || []).forEach(x => old.via.add(x));
      old.cs = uniq([...old.cs, ...(extra.cs || [])]);
      old.s = uniq([...old.s, ...(r.s || [])]);
    };
    for (const [id, c] of cases) {
      const cast = uniq((c.u || []).map(p => p.id)).filter(i => picked.has(i));
      for (const r of c.z || []) {
        const named = (r.n || []).filter(i => picked.has(i));
        put(r, { direct: [...(chosenCases.has(id) ? ['p' + id] : []), ...named.map(i => 'a' + i)], via: cast.filter(i => !named.includes(i)).map(i => 'a' + i), cs: [id] });
      }
    }
    for (const a of actors) {
      for (const r of a.z || []) put(r, { direct: ['a' + a.id] });
      for (const o of a.f || []) {
        if (!o.d && !o.dt && !o.dd) continue;
        const text = a.tip === 'person' ? `${o.t}, ${o.bn}` : `${o.on}: ${o.t}, ${o.bn}`;
        put({ ...o, t: text, k: 'funkcija', otvoren: !!(o.d && !o.dt) }, { direct: [o.o, o.b].filter(i => picked.has(i)).map(i => 'a' + i) });
      }
    }
    const all = [...rows.values()].map(r => ({ ...r, w: when(r) }))
      .sort((x, y) => compareWhen(x.w, y.w) || byText(x.id, y.id));
    const from = state.od ? parseDate(state.od).a : '', to = state.do ? parseDate(state.do).b : '';
    const inPeriod = w => (!from && !to) || (!!w.a && (!to || w.a <= to) && (!from || w.b >= from));
    const matching = all.filter(r => state.v.includes(r.k) && inPeriod(r.w) && (!state.samo || r.direct.size)
      && (!onlyChosen || !r.cs.length || r.cs.some(id => chosenCases.has(id))));
    const sakriveno = [];
    const visible = (id, o, tekst) => { if (!hidden.has(id)) return true; sakriveno.push({ id, datum: o, tekst }); return false; };
    const kept = matching.filter(r => visible(r.id, r.w.o, r.t));
    const note = id => ({ beleska: state.notes[id] || '', izLinka: linkNotes[id] || '' });

    const predmeti = chosen.map(x => {
      const d = shards.get(path(x));
      if (x.k === 'a') return { k: 'a', id: x.id, ime: d.ime, tip: TYPES[d.tip] || d.tip, opis: d.opis || '', url: link({ k: 'a', id: x.id, tip: d.tip }), br: [], uloga: (d.sl || []).length };
      return { k: 'p', id: x.id, ime: d.ime, tip: TYPES.predmet, opis: d.status || '', na: parseDate(d.na)?.o || '', ishod: d.ishod || '', ceka: !!d.ceka,
        url: link(x), br: cite(d.s), ucesnika: (d.u || []).length, bez: d.bez || 0 };
    });

    const redovi = kept.map(r => {
      const direct = [...r.direct].sort(), via = [...r.via].filter(x => !r.direct.has(x)).sort();
      return {
        id: r.id, datum: r.d || r.dd || r.dt || '', do: r.dt || '', oznaka: r.w.o, tacnost: r.w.p, napomenaDatuma: [r.w.n, r.nap].filter(Boolean).join('; '),
        tekst: r.ko ? `${r.ko}: ${r.t}` : r.t, k: r.k, vrsta: KINDS[r.k], nivo: LEVELS[r.l] || LEVELS.ZAPIS, provera: REVIEW[r.r] || '', korak: r.st || '',
        najava: !!r.nj, predmeti: r.cs.map(id => ({ id, ime: names.get('p' + id), url: link({ k: 'p', id }) })),
        tice: direct.map(x => names.get(x)), uloge: via.map(x => ({ ime: names.get(x), uloga: uniq(r.cs.flatMap(c => (cases.get(c).u || []).filter(p => 'a' + p.id === x).map(p => p.u))).join('; ') })),
        zajednicki: direct.length > 1 ? 'neposredno' : direct.length + via.length > 1 ? 'predmet' : '', br: cite(r.s), ...note(r.id),
      };
    });

    /* what connects them: only what is recorded */
    const zPredmeti = [];
    for (const [id, c] of [...cases].sort((x, y) => byText(x[0], y[0]))) {
      const inside = (c.u || []).filter(p => picked.has(p.id));
      const who = uniq(inside.map(p => p.id));
      if (who.length + (chosenCases.has(id) ? 1 : 0) < 2) continue;
      if (!visible('z-' + id, '', `Заједнички предмет: ${c.ime}`)) continue;
      zPredmeti.push({ id: 'z-' + id, ime: c.ime, url: link({ k: 'p', id }), status: c.status || '', na: parseDate(c.na)?.o || '', ceka: !!c.ceka,
        izabran: chosenCases.has(id), uloge: inside.map(p => ({ ime: p.ime, uloga: p.u, pravno: p.ps || '' })),
        br: cite(uniq([...inside.flatMap(p => p.s || []), ...(c.s || [])])), ...note('z-' + id) });
    }
    const ties = new Map();
    for (const a of actors) for (const t of a.v || []) if (picked.has(t.a) && picked.has(t.b)) ties.set(t.id, t);
    const veze = [...ties.values()].sort((x, y) => byText(x.id, y.id))
      .filter(t => visible(t.id, t.pt || '', `${names.get('a' + t.a)}, ${names.get('a' + t.b)}: ${t.t}`))
      .map(t => ({ id: t.id, od: names.get('a' + t.a), ka: names.get('a' + t.b), tekst: t.t, opis: t.o || '', period: t.pt || 'период није наведен',
        nivo: LEVELS[t.l] || LEVELS.ZAPIS, provera: REVIEW[t.r] || '', br: cite(t.s), ...note(t.id) }));
    const tela = sameBody(actors.filter(a => a.tip === 'person')).filter(b => visible(b.id, b.kada, `${b.telo}: ${b.ko.map(x => x.ime).join(', ')}`))
      .map(({ s, ...b }) => ({ ...b, br: cite(s), ...note(b.id) }));

    /* offices on the day of an event: chosen people with a role in that case, and the offices recorded for its bodies */
    const funkcije = [];
    for (const r of kept) {
      if (!r.cs.length || r.nj || !['dogadjaj', 'organ'].includes(r.k)) continue;
      const held = new Map();
      for (const id of r.cs) {
        const c = cases.get(id);
        for (const o of (c.f || {})[r.id] || []) held.set(o.id, o);
        for (const a of actors) {
          if (a.tip !== 'person' || !(c.u || []).some(p => p.id === a.id)) continue;
          for (const o of a.f || []) if (covers(o, r.w)) held.set(o.id, o);
          for (const z of a.z || []) {
            if (z.k === 'funkcija' && covers(z, r.w) && !(a.f || []).some(o => o.d === z.d && o.dt === z.dt)) held.set(z.id, { ...z, o: a.id, on: a.ime, bn: '' });
          }
        }
      }
      if (!held.size) continue;
      funkcije.push({ red: r.id, oznaka: r.w.o, tekst: r.t, predmet: names.get('p' + r.cs[0]),
        ko: [...held.values()].sort((x, y) => byText(x.on, y.on) || byText(x.id, y.id))
          .map(o => ({ ime: o.on, funkcija: o.bn ? `${o.t}, ${o.bn}` : o.t, period: when(o).o, izabran: picked.has(o.o), br: cite(o.s) })) });
    }

    const neznamo = [...cases].filter(([id, c]) => c.nz && (chosenCases.has(id) || zPredmeti.some(z => z.id === 'z-' + id)))
      .sort((x, y) => byText(x[0], y[0])).filter(([id, c]) => visible('n-' + id, '', `Отворено: ${c.ime}`))
      .map(([id, c]) => ({ id: 'n-' + id, ime: c.ime, url: link({ k: 'p', id }), tekst: c.nz, na: parseDate(c.na)?.o || '', br: cite(c.s), ...note('n-' + id) }));

    /* offices that carry no usable period stay visible as such */
    const bezPerioda = actors.filter(a => a.tip === 'person').flatMap(a => (a.f || []).filter(o => !o.d && !o.dt && !o.dd)
      .filter(o => visible(o.id, '', `${a.ime}: ${o.t}, ${o.bn}`))
      .map(o => ({ id: o.id, ime: a.ime, funkcija: `${o.t}, ${o.bn}`, period: o.vid ? `забележено ${parseDate(o.vid)?.o || o.vid} Почетак и крај нису утврђени.` : o.pt || 'период није наведен',
        provera: REVIEW[o.r] || '', br: cite(o.s) })));

    const known = new Set([...rows.keys(), ...ties.keys(), ...[...cases.keys()].flatMap(id => ['z-' + id, 'n-' + id]), ...sakriveno.map(x => x.id)]);
    const filteri = [];
    if (state.od || state.do) filteri.push(`период ${state.od ? 'од ' + parseDate(state.od).o : ''}${state.od && state.do ? ' ' : ''}${state.do ? 'до ' + parseDate(state.do).o : ''}`);
    if (state.v.length !== Object.keys(KINDS).length) filteri.push('врсте записа: ' + (state.v.map(k => KINDS[k].toLowerCase()).join(', ') || 'ниједна'));
    if (state.samo) filteri.push('само записи који изричито наводе изабране');
    if (onlyChosen) filteri.push('догађаји само из изабраних предмета');
    return {
      izdanje, datum, veza, napomena: CAUTION, predmeti, redovi, ukupno: all.length, izdvojeno: matching.length,
      spaja: { predmeti: zPredmeti, veze, tela }, funkcije, bezPerioda, neznamo, izvori, sakriveno, filteri,
      nestalo: state.skr.filter(id => !known.has(id)).length, nedostaje: uniq(missing), ...note('_'),
    };
  }

  const shortHash = text => { let h = 2166136261; for (const c of text) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  /* Same body at the same time. Sure overlap only: open-ended offices count on their first day alone. */
  function sameBody(people) {
    const out = [];
    const bodies = uniq(people.flatMap(p => (p.f || []).map(o => o.b))).sort();
    for (const b of bodies) {
      const held = people.flatMap(p => (p.f || []).filter(o => o.b === b).map(o => ({ ...o, on: p.ime, c: core(o) })));
      const days = new Map();
      for (const o of held) if (o.vid) days.set(o.vid, [...(days.get(o.vid) || []), o]);
      for (const [day, list] of [...days].sort((x, y) => byText(x[0], y[0]))) {
        if (new Set(list.map(o => o.o)).size > 1) out.push({ id: 't-' + shortHash([b, day, ...list.map(o => o.id)].join()), telo: list[0].bn, kada: `забележени на исти дан провере, ${parseDate(day)?.o || day}`,
          ko: list.map(o => ({ ime: o.on, funkcija: o.t, period: 'почетак и крај нису утврђени' })), s: uniq(list.flatMap(o => o.s)) });
      }
      for (let i = 0; i < held.length; i++) for (let j = i + 1; j < held.length; j++) {
        const x = held[i], y = held[j];
        if (x.o === y.o || !x.c || !y.c) continue;
        const lo = x.c.lo > y.c.lo ? x.c.lo : y.c.lo, hi = x.c.hi < y.c.hi ? x.c.hi : y.c.hi;
        if (lo > hi) continue;
        // One office ends on the day the other starts: a handover, not time spent together.
        if (lo === hi && [x, y].some(o => o.dt && o.c.hi === lo)) continue;
        out.push({ id: 't-' + shortHash([b, x.id, y.id].sort().join()), telo: x.bn, kada: lo === hi ? `сигурно на дан ${parseDate(lo).o}` : `сигурно од ${parseDate(lo).o} до ${parseDate(hi).o}`,
          ko: [x, y].map(o => ({ ime: o.on, funkcija: o.t, period: when({ ...o, otvoren: !o.dt }).o })), s: uniq([...x.s, ...y.s]) });
      }
    }
    return out;
  }

  return { MAX, NOTE_MAX, CAUTION, KINDS, LEVELS, TYPES, esc, safeUrl, fold, searchable, search, parseDate, when, compareWhen, core, empty, encode, decode, cleanNotes, same, path, needed, assemble, sameBody };
});
