/* „Истражни сто": what ties the pinned records together. No DOM and no network; shared by the page and scripts/test_sto.cjs.
   Everything goes by record id. A tie is a recorded relation with a source or a recorded role in a case, nothing else. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./sklopi-core.js') : root.DOSIJE_SKLOPI);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_STO = api;
}(typeof self === 'undefined' ? this : self, (C) => {
  'use strict';
  const MAX = 8, ID = /^(?:p:)?[a-z0-9][a-z0-9-]{0,120}$/;
  const uniq = (a) => [...new Set(a)];
  const isCase = (id) => id.startsWith('p:');
  const shardOf = (id) => (isCase(id) ? `p/${id.slice(2)}.json` : `a/${id}.json`);
  const LEVELS = { FACT: 'документовано по извору', ALLEGATION: 'приписано извору', DISPUTED: 'спорно', ZAPIS: 'улога у запису предмета' };
  // The best level of several ties between the same two records decides how the line looks.
  const STRENGTH = ['FACT', 'ZAPIS', 'ALLEGATION', 'DISPUTED'];
  // The document that would settle a tie of each kind.
  const PAPER = {
    own: 'извод из Агенције за привредне регистре са датумима уписа и брисања',
    mgmt: 'одлука о именовању и разрешењу, или извод из Агенције за привредне регистре',
    office: 'решење или одлука о избору и престанку функције, са датумима',
    contract: 'потписан уговор са анексима и одлука о додели',
    member: 'одлука или списак чланова са датумом приступања и престанка',
    family: 'овде не тражимо документ о породици, веза остаје само како је извор наводи',
    legal: 'оптужни акт, пресуда или одговор тужилаштва',
    other: 'документ органа или фирме на који се извор позива',
    case: 'оптужни акт, пресуда или одлука у којој је улога наведена',
  };

  /* ---- address: #zapisi=aleksandar-vulin,p:jovanjica ---- */
  function decode(hash) {
    const text = String(hash || '').replace(/^#/, '');
    let raw = '';
    for (const part of text.split('&')) if (part.startsWith('zapisi=')) { try { raw = decodeURIComponent(part.slice(7)); } catch { raw = ''; } }
    return uniq(raw.split(',').filter((x) => ID.test(x)));
  }
  const encode = (pins) => (pins.length ? `#zapisi=${pins.join(',')}` : '');

  function graph(data) {
    const at = new Map(data.nodes.map((n, i) => [n, i])), near = data.nodes.map(() => new Map());
    const edges = data.e.map((r, i) => ({ i, a: data.nodes[r[0]], b: data.nodes[r[1]], level: data.levels[r[2]], kind: data.kinds[r[3]], mode: data.modes[r[4]], from: r[5], to: r[6], tie: r[7], sources: r[8] }));
    for (const e of edges) {
      const x = at.get(e.a), y = at.get(e.b);
      for (const [p, q] of [[x, y], [y, x]]) near[p].set(q, [...(near[p].get(q) || []), e]);
    }
    const has = (id) => at.has(id), offered = (id) => has(id) && data.offer[at.get(id)] === '1';
    const nbr = (id) => (has(id) ? near[at.get(id)] : new Map());
    const degree = (id) => nbr(id).size, duty = new Set(data.duty), many = new Set(data.wide), wide = (id) => duty.has(id) || many.has(id);
    const between = (a, b) => nbr(a).get(at.get(b)) || [];
    return { data, at, edges, has, offered, nbr, degree, wide, duty, between, name: (i) => data.nodes[i] };
  }
  const best = (edges) => edges.reduce((m, e) => (STRENGTH.indexOf(e.level) < STRENGTH.indexOf(m) ? e.level : m), 'DISPUTED');
  const cost = (G, edges) => ({ FACT: 0, ZAPIS: 0.5, ALLEGATION: 1, DISPUTED: 2 })[best(edges)] + (edges.some((e) => e.mode !== 'u' || e.kind === 'case') ? 0 : 0.3);

  /* Everything recorded between two pins: the direct tie, every shared record, and, only when neither exists
     (or the shared record is a wide body), the shortest paths of three ties. A path never passes through a wide
     body: one with very many ties, or a court, prosecutor or auditor that deals with everyone by duty. */
  function between(G, a, b, most = 3) {
    const direct = G.between(a, b), shared = [], paths = [];
    const A = G.nbr(a), B = G.nbr(b), ia = G.at.get(a), ib = G.at.get(b);
    for (const [n, ea] of A) if (n !== ib && B.has(n)) shared.push({ id: G.name(n), ea, eb: B.get(n), wide: G.wide(G.name(n)) });
    shared.sort((x, y) => x.wide - y.wide || G.degree(x.id) - G.degree(y.id) || (x.id < y.id ? -1 : 1));
    let found = 0;
    if (!direct.length && !shared.some((s) => !s.wide)) {
      for (const [x, e1] of A) {
        if (x === ib || G.wide(G.name(x))) continue;
        for (const [y, e2] of G.nbr(G.name(x))) {
          if (y === ia || y === ib || G.wide(G.name(y)) || !B.has(y)) continue;
          found += 1;
          paths.push({ ids: [a, G.name(x), G.name(y), b], edges: [e1, e2, B.get(y)] });
        }
      }
      for (const p of paths) p.cost = p.edges.reduce((n, e) => n + cost(G, e), 0) + Math.log2(G.degree(p.ids[1])) / 4 + Math.log2(G.degree(p.ids[2])) / 4;
      paths.sort((x, y) => x.cost - y.cost || (x.ids.join() < y.ids.join() ? -1 : 1));
    }
    return { a, b, direct, shared, paths: paths.slice(0, most), found };
  }
  function pairs(G, pins) {
    const out = [];
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) out.push(between(G, pins[i], pins[j]));
    return out;
  }
  const tied = (p) => p.direct.length > 0 || p.shared.length > 0 || p.paths.length > 0;

  /* Lines of the board: one per two records, with all the ties between them. */
  function lines(all) {
    const map = new Map();
    const add = (x, y, edges) => { const [a, b] = x < y ? [x, y] : [y, x]; if (!map.has(`${a}|${b}`)) map.set(`${a}|${b}`, { key: `${a}|${b}`, a, b, edges, level: best(edges) }); };
    for (const p of all) {
      if (p.direct.length) add(p.a, p.b, p.direct);
      for (const s of p.shared) { add(p.a, s.id, s.ea); add(p.b, s.id, s.eb); }
      for (const w of p.paths) w.edges.forEach((e, i) => add(w.ids[i], w.ids[i + 1], e));
    }
    return [...map.values()];
  }
  /* Which „Склопи досије" shards hold the texts and the sources: one end of every line is enough, the pinned one if there is one. */
  function shards(pins, all) {
    const want = new Set(pins.map(shardOf));
    for (const l of lines(all)) {
      const own = l.edges.some((e) => e.kind === 'case') ? (isCase(l.a) ? l.a : l.b) : [l.a, l.b].find((x) => pins.includes(x)) || l.a;
      want.add(shardOf(own));
    }
    return [...want];
  }
  /* The full record of a tie. Null while its shard is missing: then the page says so and shows no text. */
  function detail(e, get, words = {}) {
    const sr = (x) => String(words[x] || x || '').replace(/(?<!\d)\d{4}-\d\d-\d\d(?!\d)/g, (d) => C.parseDate(d)?.o || d);      // relations recorded in English have a Serbian wording in the main data
    if (e.kind === 'case') {
      const s = get(shardOf(e.b)), p = s && (s.u || []).find((x) => x.id === e.a);
      if (!p) return null;
      return { t: sr(p.u), ps: p.ps || '', o: '', pt: '', level: e.level, r: s.ceka ? 'ceka' : '', src: refs(s, p.s && p.s.length ? p.s : s.s), whole: !(p.s && p.s.length) };
    }
    for (const id of [e.a, e.b]) {
      const s = get(shardOf(id)), t = s && (s.v || []).find((x) => x.id === e.tie);
      if (t) return { t: sr(t.t).replace(/^функција према регистру: /, ''), ps: '', o: sr(t.o), pt: sr(t.pt), level: e.level, r: t.r || '', src: refs(s, t.s), whole: false };
    }
    return null;
  }
  const refs = (shard, ids) => (ids || []).filter((i) => shard.i[i]).map((i) => ({ id: i, title: shard.i[i][0], publisher: shard.i[i][1], url: C.safeUrl(shard.i[i][2]), published: shard.i[i][3], checked: shard.i[i][4] })).filter((s) => s.url);

  /* ---- „Исто време, исто место" ---- */
  /* Two sources: offices by the same register record (sklopi-core sameBody) and the reviewed terms of „Власт на дан",
     where every member of the Government sits in one body. Only days that both records surely cover count as certain. */
  const CABINET = 'Влада Републике Србије';
  function terms(vlast, id) {
    const p = vlast.people.findIndex((x) => x[0] === id);
    if (p < 0) return [];
    const post = new Map(vlast.posts.map((x) => [x[0], x]));
    return vlast.terms.filter((t) => t.p === p && t.a).map((t) => {
      const [key, group, title, single] = post.get(t.o);
      const cabinet = group === 'vlada' || key === 'potpredsednik-vlade' || key === 'predsednik-vlade';
      const src = uniq(t.r.flatMap((r) => r[7] || [])).filter((s) => vlast.sources[s]);
      return { id, key, title: (t.v === 'vd' ? 'Вршилац дужности: ' : t.v === 'po' ? 'По овлашћењу: ' : '') + title, body: cabinet ? CABINET : single ? '' : title, lo: t.a[1], since: t.a[0], hi: t.b ? t.b[0] : '', open: !t.b,
        src: src.map((s) => ({ id: s, title: vlast.sources[s][0], publisher: vlast.sources[s][1], published: vlast.sources[s][2], url: C.safeUrl(vlast.sources[s][3]) })).filter((s) => s.url) };
    });
  }
  const day = (v) => C.parseDate(v)?.o || v;
  function together(pins, get, vlast) {
    const people = pins.map((id) => get(shardOf(id))).filter((s) => s && s.tip === 'person');
    const out = [], done = new Set();
    if (vlast) {
      const all = people.map((p) => ({ p, t: terms(vlast, p.id) }));
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const spans = [];
        for (const x of all[i].t) for (const y of all[j].t) {
          if (!x.body || x.body !== y.body) continue;
          const lo = x.lo > y.lo ? x.lo : y.lo, ends = [x, y].filter((t) => !t.open).map((t) => t.hi), hi = ends.sort()[0] || '';
          if (hi && hi <= lo) continue;                                     // a handover, not time spent together
          spans.push({ lo, hi, sure: !x.open && !y.open, x, y });
        }
        // A span with an open end is shown only when nothing certain starts at the same time.
        const keep = spans.filter((s) => s.sure || !spans.some((q) => q.sure && q.lo <= s.lo && (!s.hi || q.hi >= s.lo))).sort((a, b) => (a.lo < b.lo ? -1 : 1));
        if (!keep.length) continue;
        done.add([all[i].p.id, all[j].p.id].sort().join());
        const merged = [];
        for (const s of keep) {
          const last = merged[merged.length - 1];
          if (last && last.sure && s.sure && s.lo <= next(last.hi)) { if (s.hi > last.hi) last.hi = s.hi; last.parts.push(s); } else merged.push({ ...s, parts: [s] });
        }
        for (const m of merged) out.push({ body: m.x.body, ids: [all[i].p.id, all[j].p.id], a: m.lo, b: m.hi, sure: m.sure,
          when: m.sure ? `од ${day(m.lo)} до ${day(m.hi)}` : m.hi ? `од ${day(m.lo)}, најдаље до ${day(m.hi)}; за једну функцију крај није забележен` : `од ${day(m.lo)}; крај није забележен ни за једну функцију`,
          who: [0, 1].map((k) => ({ name: all[k ? j : i].p.ime, posts: uniq(m.parts.map((s) => (k ? s.y : s.x)).map((t) => `${t.title}, ${t.open ? `од ${day(t.since)}, крај није забележен` : `${day(t.since)} – ${day(t.hi)}`}`)) })),
          src: byId(m.parts.flatMap((s) => [...s.x.src, ...s.y.src])) });
      }
    }
    for (const r of C.sameBody(people)) {
      const who = r.ko.map((k) => ({ name: k.ime, posts: [`${k.funkcija}, ${k.period}`] })), ids = uniq(who.map((w) => people.find((p) => p.ime === w.name)?.id));
      if (r.telo === CABINET && done.has([...ids].sort().join())) continue;
      out.push({ body: r.telo, ids, a: '', b: '', sure: !/провере/.test(r.kada), when: r.kada, who, src: byId(people.flatMap((p) => refs(p, r.s))) });
    }
    return out;
  }
  const next = (d) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const byId = (list) => [...new Map(list.map((s) => [s.url, s])).values()];

  /* ---- one timeline of all pins ---- */
  function timeline(pins, all, get, names, words) {
    const rows = new Map();
    const put = (key, row, pin) => { const old = rows.get(key); if (old) old.pins = uniq([...old.pins, pin]); else rows.set(key, { ...row, key, pins: [pin] }); };
    for (const pin of pins) {
      const s = get(shardOf(pin));
      if (!s) continue;
      if (isCase(pin)) {
        for (const z of s.z || []) if (z.d) put(`z${z.id}`, { d: z.d, dt: z.dt || '', kind: z.st || (z.k === 'odgovor' ? 'одговор' : 'догађај у предмету'), text: z.ko ? `${z.ko}: ${z.t}` : z.t, note: z.nap || (z.nj ? 'најављено, није потврђено да се догодило' : ''), src: refs(s, z.s) }, pin);
        continue;
      }
      for (const z of s.z || []) put(`z${z.id}`, { d: z.d, dt: z.dt || '', kind: z.k === 'funkcija' ? 'функција' : 'запис у профилу', text: z.t, note: '', src: refs(s, z.s) }, pin);
      for (const f of s.f || []) {
        const text = f.o === pin ? `${f.t}, ${f.bn}` : `${f.on}: ${f.t}, ${f.bn}`;
        if (f.o !== pin && !pins.includes(f.o)) continue;                   // a body does not bring everyone who ever sat in it
        const seen = !f.d && !f.dt && (f.dd || f.vid);
        const d = f.d || f.dt || f.dd || f.vid;
        if (d) put(`f${f.id}`, { d, dt: f.d && f.dt ? f.dt : '', kind: 'функција', text, note: seen ? (f.dd ? 'датум догађаја' : 'забележено тог дана, почетак није утврђен') : f.d && !f.dt ? 'престанак није забележен' : !f.d ? 'датум престанка, почетак није забележен' : '', src: refs(s, f.s) }, pin);
      }
    }
    for (const l of lines(all)) for (const e of l.edges) {
      if (e.mode === 'u' || e.kind === 'case') continue;
      const own = [e.a, e.b].filter((x) => pins.includes(x)), t = detail(e, get, words);
      if (!own.length || !t) continue;
      if (e.kind === 'office' || e.kind === 'member' || e.kind === 'mgmt') { // already there as an office of the same person
        const s = get(shardOf(e.a)), f = s && (s.f || []).some((o) => o.b === e.b && o.t.toLowerCase() === t.t.toLowerCase());
        if (f) continue;
      }
      for (const pin of own) put(`v${e.tie}`, { d: e.from || e.to, dt: e.mode === 'c' && e.from !== e.to ? e.to : '', kind: 'веза', text: `${names(e.a)} и ${names(e.b)}: ${t.t}`, note: e.mode === 'e' ? 'познат је само крај' : t.pt && e.mode === 'p' ? `извор: ${t.pt}` : '', level: e.level, src: t.src }, pin);
    }
    return [...rows.values()].map((r) => ({ ...r, w: C.when({ d: r.d, dt: r.dt }) })).filter((r) => r.w.a).sort((x, y) => C.compareWhen(x.w, y.w) || (x.key < y.key ? -1 : 1));
  }
  /* Days between two neighbouring records of different pins; only between exact days and only when they are close. */
  function gap(x, y, limit = 45) {
    if (!x || !y || x.pins.some((p) => y.pins.includes(p))) return null;
    const exact = (r) => /^\d{4}-\d\d-\d\d$/.test(r.d);
    if (!exact(x) || !exact(y)) return null;
    const n = Math.round((Date.parse(y.d) - Date.parse(x.d)) / 864e5);
    return n >= 0 && n <= limit ? n : null;
  }

  /* ---- „Шта не знамо" ---- */
  function holes(G, pins, all, get, names, words = G.data.sr) {
    const out = { alone: [], open: [], single: [], undated: [], claims: [] };
    for (const p of pins) if (pins.length > 1 && !all.some((x) => (x.a === p || x.b === p) && tied(x))) out.alone.push({ id: p });
    for (const p of pins.filter(isCase)) {
      const id = p.slice(2), ph = G.data.phase[id], s = get(shardOf(p));
      if (ph && (ph[0] === 'pravosnazno' || (ph[0] === 'bezpresude' && !ph[1]))) continue;
      out.open.push({ id: p, stage: ph ? G.data.stages[ph[0]] : '', none: !!ph && ph[0] === 'nema', known: s ? s.nz || '' : '', ask: G.data.ask.includes(id) });
    }
    for (const l of lines(all)) for (const e of l.edges) {
      const t = detail(e, get, words);
      if (!t) continue;
      const row = { e, names: [names(e.a), names(e.b)], t, paper: PAPER[e.kind], ask: e.kind === 'case' && G.data.ask.includes(e.b.slice(2)) ? e.b.slice(2) : '' };
      const origins = uniq(t.src.map((s) => s.publisher || s.url)).length;
      if (e.kind !== 'case' && e.kind !== 'family' && origins < 2) out.single.push(row);
      if (e.kind !== 'case' && e.kind !== 'family' && e.mode === 'u') out.undated.push(row);
      if (e.level === 'DISPUTED') out.claims.push(row);
    }
    return out;
  }

  return { MAX, LEVELS, PAPER, isCase, shardOf, decode, encode, graph, between, pairs, tied, lines, shards, detail, refs, terms, together, timeline, gap, holes, best, uniq };
}));
