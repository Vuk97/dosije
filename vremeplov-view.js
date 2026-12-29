/* „Времеплов" (vremeplov.html): one day in, the whole record out. The rules are in vremeplov-engine.js and vlast-engine.js.
   Three parts: the scene (where each case stands, as numbers), the painting of it on a canvas, and the page. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
}(typeof self === 'undefined' ? this : self, () => {
  'use strict';
  const YEAR = 365.25, PLAY = 75, WEEK = 7;                       // seconds for the whole way at 1×; days of headlines
  const OF = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const LANES = [['prijava', 'Пријава или провера', ['prijava'], 1], ['pre', 'Истрага, пре оптужнице', ['predistraga', 'istraga', 'pre'], 1], ['optuznica', 'Оптужница', ['optuznica'], 1],
    ['sudjenje', 'Суђење', ['sudjenje'], 1], ['prvostepena', 'Првостепена пресуда, није коначна', ['prvostepena'], 1], ['nejasno', 'Фаза није јасна из записа', ['nejasno'], 1],
    ['pravosnazno', 'Правоснажно', ['pravosnazno'], 0], ['bezpresude', 'Одбачено, обустављено, застарело', ['bezpresude'], 0], ['drugi', 'Други поступци', ['drugi'], 0], ['nema', 'Без поступка у запису', ['nema'], 0]];
  const LANE_OF = Object.fromEntries(LANES.flatMap((l, i) => l[2].map((z) => [z, i])));
  const KEY = [['predsednik-republike', 'Председник Републике'], ['predsednik-vlade', 'Председник Владе'], ['m:mup', 'Унутрашњи послови'], ['m:pravda', 'Правда'],
    ['predsednik-skupstine', 'Председник Скупштине'], ['vjt', 'Врховни тужилац'], ['m:finansije', 'Финансије'], ['m:gradjevina', 'Грађевина и саобраћај'], ['tok', 'Тужилац за организовани криминал'], ['bia', 'Директор БИА']];
  const LOW = [4, 4, 3, 3, 3, 2, 3, 2, 3, 4];                   // rows a lane may take on a phone
  const TICKS = [[1, '1 година'], [2, '2 године'], [5, '5'], [10, '10'], [15, '15']];
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const count = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);
  /* 2016 | 2016-05 | 2016-05-31 -> words, with no invented day */
  function when(value) {
    const [y, m, d] = String(value).split('-').map(Number);
    return d ? `${d}. ${OF[m - 1]} ${y}.` : m ? `${OF[m - 1]} ${y}.` : `${y}. година`;
  }
  function long(days) {
    if (days < 60) return count(days, 'дан', 'дана', 'дана');
    const months = Math.floor(days / (YEAR / 12)), y = Math.floor(months / 12), m = months % 12;
    const Y = y ? count(y, 'година', 'године', 'година') : '', M = m ? count(m, 'месец', 'месеца', 'месеци') : '';
    return [Y, M].filter(Boolean).join(' и ');
  }

  /* While the election silence lasts, nothing about the presidential vote and no candidate beside an election. The canvas and the
     picture are not covered by izborna-tisina.js, so the records themselves are left out here. */
  const VOTE = /председничк\S* (?:избор|кампањ|кандидат|трк)|избор\S* за председника (?:Републике|Србије|државе)|расп\S+ (?:председничке )?избор/iu;
  const allowIn = (T, silent) => (text, date) => !silent || !T || !(T.hits(text, true) || (date >= '2026-11' && VOTE.test(text)) || (date >= '2026-09' && T.named(text) && /избор|кандид|лист/iu.test(text)));

  /* ---------- the scene: every case is a dot, its lane is the stage, its place across is the time since the last step ---------- */
  function scene(base, E) {
    let most = 1;
    for (const c of base.cases) {
      const days = [...c.marks.map((m) => m.day), ...(c.marks.some((m) => m.from !== null) ? [] : c.events.map((e) => e.day)), base.end].sort((a, b) => a - b);
      for (let i = 1; i < days.length; i += 1) most = Math.max(most, (days[i] - days[i - 1]) / YEAR);
    }
    most = Math.ceil(most);
    const share = (years) => Math.sqrt(Math.min(Math.max(years, 0), most) / most);
    function put(day, L) {                               // rows are filled from the top; a dot never covers another one in its row
      const lanes = LANES.map(() => []);
      base.cases.forEach((c, i) => {
        const s = E.caseOn(c, day);
        if (s) { const n = LANE_OF[s.stage], years = (day - s.from) / YEAR; lanes[n].push({ i, s, years, x: L.x(n, years) }); }
      });
      return lanes.map((dots) => {
        const free = [];
        dots.sort((a, b) => a.x - b.x || a.i - b.i);
        for (const d of dots) { let r = free.findIndex((x) => x + L.d <= d.x); if (r < 0) { r = free.length; free.push(0); } free[r] = d.x; d.row = r; }
        return { dots, rows: free.length };
      });
    }
    const days = [];
    for (let d = 0; d <= base.end; d += d > base.end - 800 ? 6 : 40) days.push(d);
    days.push(base.end);
    /* Wide: open cases on the left, finished ones on the right. Narrow: one under the other, and a crowded lane draws its rows closer. */
    function layout(W, d) {
      const two = W >= 700, L = { W, d, two, r: d * 0.41, pad: Math.max(6, d * 0.7), top: 24, name: two ? 21 : 16 }, gap = 26;
      const split = Math.round((W - gap) * 0.6), box = (open) => (!two ? [0, W] : open ? [0, split] : [split + gap, W - split - gap]);
      L.lanes = LANES.map(([key, title, , open]) => ({ key, title, open, x: box(open)[0], w: box(open)[1] }));
      L.x = (lane, years) => L.lanes[lane].x + L.pad + share(years) * (L.lanes[lane].w - 2 * L.pad);
      const rows = LANES.map(() => 1);
      for (const day of days) put(day, L).forEach((l, i) => { rows[i] = Math.max(rows[i], l.rows); });
      let y = L.top, tall = 0;
      L.lanes.forEach((lane, i) => {
        if (i && lane.open !== L.lanes[i - 1].open) { tall = y; y = two ? L.top : y + 24; }
        lane.rows = two ? rows[i] : Math.min(rows[i], LOW[i]);
        lane.y = y; lane.h = L.name + lane.rows * d + d * 0.4;
        y += lane.h + (two ? 3 : 2);
      });
      // Two columns end on the same line.
      if (two) [[true, tall], [false, y]].forEach(([open, end]) => { const mine = L.lanes.filter((l) => !!l.open === open), more = (Math.max(tall, y) - end) / mine.length; mine.forEach((l, i) => { l.y += more * i; l.h += more; }); });
      L.H = Math.ceil(Math.max(tall, y) + 1);
      L.y = (lane, row, all) => { const l = L.lanes[lane]; return l.y + L.name + (row + 0.5) * Math.min(d, l.rows * d / Math.max(all, 1)); };
      return L;
    }
    return { most, layout, put };
  }

  /* ---------- painting ---------- */
  const FONT = (size, weight = 400) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", "DejaVu Sans", sans-serif`;
  const SERIF = (size, weight = 900) => `${weight} ${size}px Georgia, "Times New Roman", serif`;
  function ground(ctx, L, P, tr, size = 12) {
    ctx.clearRect(0, 0, L.W, L.H);
    ctx.textBaseline = 'alphabetic';
    for (const open of [1, 0]) {
      const at = L.lanes.findIndex((l) => l.open === open), mine = L.lanes.filter((l) => l.open === open), first = mine[0], end = mine[mine.length - 1], foot = end.y + end.h, right = first.x + first.w, old = L.x(at, 2);
      for (const l of mine) {
        ctx.fillStyle = P.lane; ctx.fillRect(l.x, l.y, l.w, l.h);
        if (open) { ctx.fillStyle = P['lane-old']; ctx.fillRect(old, l.y, right - old, l.h); }
        ctx.fillStyle = P[`z-${l.key}`]; ctx.fillRect(l.x, l.y, 3, l.h);
      }
      ctx.font = FONT(size); let edge = first.x;
      const head = open ? (L.two ? 'нов корак' : '') : L.two ? 'завршено и друго' : 'Завршено и друго, од последњег корака';
      if (head) { ctx.textAlign = 'left'; ctx.fillStyle = P.soft; ctx.fillText(tr(head), first.x + 2, first.y - 8); edge += ctx.measureText(tr(head)).width + 10; }
      const near = first.w < 700 ? (n) => `${n} г.` : null, gone = open ? L.x(at, 2) - ctx.measureText(tr(near ? near(2) : TICKS[1][1])).width / 2 - 4 : Infinity;
      for (const [y, text] of TICKS) {
        const x = L.x(at, y);
        if (x > right - 10) continue;
        const two = open && y === 2;
        ctx.fillStyle = two ? P.alarm : P.line; ctx.fillRect(Math.round(x), first.y - 4, two ? 2 : 1, foot - first.y + 4);
        const label = tr(y > 2 || near ? `${y} г.` : text), w = ctx.measureText(label).width;
        if (x - w / 2 < edge && !two || y === 1 && x + w / 2 > gone) continue;   // the two-year mark is never the one left out
        ctx.fillStyle = two ? P.alarm : P.soft; ctx.textAlign = 'center'; ctx.fillText(label, x, first.y - 8); edge = x + w / 2 + 6;
      }
    }
    ctx.textAlign = 'left';
  }
  function names(ctx, L, P, tr, counts, size = 12) {
    L.lanes.forEach((l, i) => {
      ctx.font = FONT(size, 700); ctx.textAlign = 'left'; ctx.strokeStyle = P.lane; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      const name = tr(l.title); ctx.strokeText(name, l.x + 9, l.y + size + 1); ctx.fillStyle = P.ink; ctx.fillText(name, l.x + 9, l.y + size + 1);
      const w = ctx.measureText(name).width;
      ctx.fillStyle = P[`z-${l.key}`]; ctx.font = FONT(size + 1, 800); ctx.strokeText(String(counts[i]), l.x + 9 + w + 8, l.y + size + 1); ctx.fillText(String(counts[i]), l.x + 9 + w + 8, l.y + size + 1);
    });
  }
  function dot(ctx, x, y, r, color, hollow, alpha) {
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(x, y, hollow ? r - 0.8 : r, 0, 6.2832);
    if (hollow) { ctx.lineWidth = Math.max(1.5, r * 0.32); ctx.strokeStyle = color; ctx.stroke(); } else { ctx.fillStyle = color; ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  // The longer without a step, the paler; never so pale that it cannot be seen.
  const pale = (years) => Math.max(0.5, 1 - years / 16);

  /* The strip under the slider: how much the record holds for each month. Four heights, and hatching where there is nothing. */
  const level = (n) => (n > 49 ? 4 : n > 9 ? 3 : n > 2 ? 2 : n ? 1 : 0);
  function strip(ctx, W, H, base, months, E, P, over) {
    ctx.clearRect(0, 0, W, H);
    const pad = 8, x = (day) => pad + day / base.end * (W - 2 * pad), foot = 15, top = 11, body = H - foot - top;
    months.forEach((m) => {
      const a = x(Math.max(0, E.num(`${m.month}-01`))), b = x(Math.min(base.end, E.last(m.month))), k = level(m.events + m.headlines);
      if (!k) {
        ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a, top + body); ctx.lineTo(b + 0.5, top + body - Math.min(9, body)); ctx.stroke();
        return;
      }
      ctx.fillStyle = P.soft; const h = body * k / 4; ctx.fillRect(a, top + body - h, Math.max(1, b - a - (W > 700 ? 0.8 : 0.3)), h);
    });
    ctx.fillStyle = P.line; ctx.fillRect(pad, top + body, W - 2 * pad, 1);
    ctx.font = FONT(12); ctx.fillStyle = P.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const years = +base.data.edition.slice(0, 4) - 2000, step = W / years > 40 ? 1 : W / years > 22 ? 2 : 5;
    for (let y = 0; y <= years; y += 1) {
      const at = x(E.num(`${2000 + y}-01-01`));
      ctx.fillRect(Math.round(at), top + body, 1, y % step ? 3 : 5);
      if (y % step === 0 && at < W - 14) ctx.fillText(String(2000 + y), Math.max(16, at), H - 1);
    }
    for (const [day] of base.data.turning) { const at = x(E.num(day)); ctx.fillStyle = P.accent; ctx.beginPath(); ctx.moveTo(at - 4, 1); ctx.lineTo(at + 4, 1); ctx.lineTo(at, 8); ctx.fill(); }
    if (over) over(ctx, x, top, body);
    return x;
  }

  function lines(ctx, text, width, most) {
    const out = [''];
    for (const word of text.split(/\s+/)) {
      const next = out[out.length - 1] ? `${out[out.length - 1]} ${word}` : word;
      if (ctx.measureText(next).width <= width || !out[out.length - 1]) out[out.length - 1] = next;
      else if (out.length === most) { out[most - 1] = `${out[most - 1].replace(/[,;:.]?$/, '')}…`; return out; } else out.push(word);
    }
    return out;
  }

  /* ---------- the page ---------- */
  /* The whole-case scene is drawn only after every authored role has been recovered.
     The header has a fixed role list; each next file is content-addressed and bounded. */
  const PART_ROLES = ['cases', 'people', 'who', 'refs', 'sources', 'before'], MAP_ROLES = new Set(['people', 'refs']);
  const SHA = /^[0-9a-f]{64}$/, PART_BYTES = 100000, beforeVlast = new WeakMap(), companionPins = new WeakMap();
  const BASE_KEYS = ['v','edition','from','byMonth','stages','open','kinds','turning','outlets','months','held'];
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const sameKeys = (x, keys) => object(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
  const validDate = x => {
    if (typeof x !== 'string' || !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(x)) return false;
    const day = x.length === 4 ? x+'-01-01' : x.length === 7 ? x+'-01' : x, ms = Date.parse(day+'T00:00:00Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === day;
  };
  const ordinal = n => Number.isSafeInteger(n) && n >= 0;
  const eventKey = (id,n) => JSON.stringify([id,n]);
  function needPart(ok) { if (!ok) throw new Error('vremeplov: incomplete or malformed base'); }
  async function loadBase(fetcher, crypto = globalThis.crypto, Decoder = TextDecoder) {
    const res = await fetcher('vremeplov-data/osnova.json');
    if (!res.ok) throw new Error('vremeplov-data/osnova.json');
    const header = await res.json();
    needPart(header && typeof header === 'object' && !Array.isArray(header));
    if (header.v === 1) { // a genuinely old complete edition
      needPart(!Object.hasOwn(header, 'parts') && !Object.hasOwn(header,'companions') && PART_ROLES.filter(r => r !== 'before').every(r => MAP_ROLES.has(r) ? header[r] && typeof header[r] === 'object' && !Array.isArray(header[r]) : Array.isArray(header[r])));
      return header;
    }
    const { parts, companions, ...base } = header;
    needPart(header.v === 2 && sameKeys(header,[...BASE_KEYS,'parts','companions']) && sameKeys(companions,['happened','board'])
      && Object.values(companions).every(h=>typeof h==='string'&&SHA.test(h)) && validDate(header.edition) && header.edition.length === 10
      && validDate(base.from) && base.from.length === 10 && Number.isSafeInteger(base.byMonth)
      && object(base.stages) && Object.keys(base.stages).length > 0 && Object.values(base.stages).every(x=>typeof x==='string')
      && Array.isArray(base.open) && base.open.every(x=>Object.hasOwn(base.stages,x)) && new Set(base.open).size===base.open.length
      && object(base.kinds) && Object.keys(base.kinds).length > 0 && Object.values(base.kinds).every(x=>typeof x==='string')
      && Array.isArray(base.outlets) && base.outlets.every(x=>typeof x==='string') && object(base.months)
      && Object.values(base.months).every(ordinal) && typeof base.held==='boolean'
      && parts && typeof parts === 'object' && !Array.isArray(parts) && Object.keys(parts).length === PART_ROLES.length
      && PART_ROLES.every(r => Object.hasOwn(parts, r) && !Object.hasOwn(base, r)) && crypto?.subtle);
    const seen = new Set();
    const loaded = await Promise.all(PART_ROLES.map(async role => {
      const spec = parts[role]; needPart(spec && Object.keys(spec).length === 2 && Object.hasOwn(spec, 'first') && Object.hasOwn(spec, 'count')
        && Number.isSafeInteger(spec.count) && spec.count >= 0 && (spec.count === 0 ? spec.first === null : typeof spec.first === 'string' && SHA.test(spec.first)));
      let h = spec.first, rows = [];
      while (h !== null) {
        needPart(typeof h === 'string' && SHA.test(h) && !seen.has(h)); seen.add(h);
        const res = await fetcher(`vremeplov-data/part-${h}.json`);
        needPart(res.ok);
        const raw = await res.arrayBuffer(); needPart(raw.byteLength <= PART_BYTES);
        const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), b => b.toString(16).padStart(2, '0')).join('');
        needPart(digest === h);
        const row = JSON.parse(new Decoder('utf-8', { fatal: true }).decode(raw));
        needPart(row && Object.keys(row).length === 6 && row.v === 2 && row.edition === header.edition && row.role === role && row.offset === rows.length
          && Array.isArray(row.rows) && row.rows.length > 0 && rows.length + row.rows.length <= spec.count && Object.hasOwn(row, 'next'));
        for (const item of row.rows) rows.push(item);
        h = row.next;
      }
      needPart(rows.length === spec.count);
      if (MAP_ROLES.has(role)) {
        needPart(rows.every(r => Array.isArray(r) && r.length === 2 && typeof r[0] === 'string' && r[0].length)
          && new Set(rows.map(r => r[0])).size === rows.length);
        return Object.fromEntries(rows);
      }
      return rows;
    }));
    PART_ROLES.forEach((r, i) => { if (r === 'before') beforeVlast.set(base, loaded[i]); else base[r] = loaded[i]; });
    base.v = 1;
    companionPins.set(base, companions);
    // Do not silently turn missing or crosswired cases, source indices, or person roles into unknowns.
    const validId = x => typeof x === 'string' && x.length > 0;
    const knownStage = x => typeof x==='string' && Object.hasOwn(base.stages,x);
    const knownKind = x => typeof x==='string' && Object.hasOwn(base.kinds,x);
    const stepOk = s=>Array.isArray(s)&&s.length===6&&validDate(s[0])&&validDate(s[1])&&s[1].length===10
      && knownKind(s[2])&&knownStage(s[3])&&ordinal(s[4])&&[0,1].includes(s[5]);
    const procOk = p=>sameKeys(p,['n','z','k'])&&typeof p.n==='string'&&knownStage(p.z)&&Array.isArray(p.k)&&p.k.every(stepOk);
    needPart(base.cases.every(c => sameKeys(c,Object.hasOwn(c||{},'m')?['i','t','b','g','p','m']:['i','t','b','g','p'])
      && validId(c.i)&&typeof c.t==='string'&&validDate(c.b)&&c.b.length===10&&typeof c.g==='string'&&Array.isArray(c.p)&&c.p.every(procOk)) && new Set(base.cases.map(c => c.i)).size === base.cases.length
      && base.who.every(validId) && new Set(base.who).size === base.who.length);
    const ids = new Set(base.cases.map(c => c.i)), people = new Set(base.who);
    const cited = x => Array.isArray(x) && x.length > 0 && x.every(i => Number.isSafeInteger(i) && i >= 0 && i < base.sources.length);
    const https = x=>{try{const u=new URL(x);return typeof x==='string'&&x.startsWith('https://')&&u.protocol==='https:'&&!!u.hostname}catch{return false}};
    needPart(base.sources.every(s => Array.isArray(s) && s.length === 3 && typeof s[0]==='string'&&typeof s[1]==='string'&&https(s[2]))
      && Object.keys(base.people).every(id => people.has(id) && typeof base.people[id] === 'string')
      && base.cases.every(c => !Object.hasOwn(c, 'm') || Array.isArray(c.m) && c.m.every(p => Array.isArray(p) && p.length === 2 && people.has(p[0]) && typeof p[1] === 'string'))
      && Object.entries(base.refs).every(([id, r]) => ids.has(id) && r && typeof r === 'object' && !Array.isArray(r) && Object.entries(r).every(([n, x]) => /^(0|[1-9]\d*)$/.test(n) && cited(x)))
      && Array.isArray(base.turning) && base.turning.every(r => Array.isArray(r)&&r.length===3&&validDate(r[0])&&typeof r[1]==='string'&&cited(r[2])));
    const before = beforeVlast.get(base);
    needPart(before.every(r=>Array.isArray(r)&&r.length===3&&ids.has(r[0])&&ordinal(r[1])&&validDate(r[2])&&r[2]<'1999-12'
      && Object.hasOwn(base.refs[r[0]]||{},String(r[1])))&&new Set(before.map(r=>eventKey(r[0],r[1]))).size===before.length);
    return base;
  }

  function validateEvents(base, happened) {
    // V1 was a complete legacy transport. V2 carries exact pre-Vlast source roles separately.
    if (!beforeVlast.has(base)) return;
    needPart(happened && Array.isArray(happened.e));
    const events = new Set();
    for (const row of happened.e) {
      needPart(Array.isArray(row)&&typeof row[1]==='string'&&ordinal(row[2]));
      const key=eventKey(row[1],row[2]);needPart(!events.has(key));events.add(key);
    }
    const before=new Set(beforeVlast.get(base).map(r=>eventKey(r[0],r[1])));
    const missing=new Set();
    for (const [id,refs] of Object.entries(base.refs)) for (const n of Object.keys(refs)){
      const key=eventKey(id,Number(n));if (!events.has(key))missing.add(key);
    }
    needPart(missing.size===before.size&&[...missing].every(k=>before.has(k)));
    for(const c of base.cases)for(const p of c.p)for(const step of p.k)needPart(events.has(eventKey(c.i,step[4])));
  }

  // The two other files already used by this reader are part of the same emitted edition.
  // Fetch concurrently; on V2 verify their exact raw bytes before parse or prepare.
  async function loadEdition(fetcher, crypto=globalThis.crypto, Decoder=TextDecoder) {
    const raw = async name=>{const r=await fetcher(name);if(!r.ok)throw new Error(name);return r.arrayBuffer()};
    const [data,happenedRaw,boardRaw] = await Promise.all([loadBase(fetcher,crypto,Decoder),
      raw('vlast-data/dogadjaji.json'),raw('vlast-data/osnova.json')]);
    const pins=companionPins.get(data);
    if(pins){
      needPart(crypto?.subtle);
      const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      const [h,b]=await Promise.all([digest(happenedRaw),digest(boardRaw)]);
      needPart(h===pins.happened&&b===pins.board);
    }
    const decoder=new Decoder('utf-8',{fatal:true}), happened=JSON.parse(decoder.decode(happenedRaw)), seats=JSON.parse(decoder.decode(boardRaw));
    validateEvents(data,happened);
    if(pins)needPart(seats&&seats.edition===data.edition);
    return [data,happened,seats];
  }

  function start(win) {
    const doc = win.document, E = win.VremeplovEngine, V = win.VlastEngine, T = win.DOSIJE_TISINA;
    const $ = (id) => doc.getElementById(id), tr = (s) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(s) : s);
    const calm = win.matchMedia('(prefers-reduced-motion: reduce)');
    const quiet = () => !!(T && T.quiet()), allow = (text, date) => allowIn(T, quiet())(text, date);
    let raw, base, board, stage, months, stops, line, wasQuiet;
    let day = 0, filter = { kind: '', id: '' }, only = null, playing = false, spot = 0, frame = 0, lastTick = 0, settle = 0, tickerAt = 0, pickedHold = '';
    let P = {}, L = null, ctx, back, plain, dots = [], counts = LANES.map(() => 0), labels = [], sctx, dirtyStrip = true, stripX = null, stripBox = [0, 0], written = 0, sback = null;

    const colors = () => { const css = win.getComputedStyle(doc.documentElement), out = {}; for (const k of ['bg', 'deep', 'ink', 'soft', 'line', 'card', 'accent', 'accent-ink', 'alarm', 'done', 'flap', 'flap-ink', 'lane', 'lane-old', ...LANES.map((l) => `z-${l[0]}`)]) out[k] = css.getPropertyValue(`--${k}`).trim(); return out; };
    const nameOf = (id) => { const row = raw.board.people.find((p) => p[0] === id); return row ? row[1] : raw.data.people[id] || id; };
    const source = (i) => { const s = base.data.sources[i]; return `<a href="${esc(s[2])}" target="_blank" rel="noopener">${esc(s[0])}${s[1] ? `, ${esc(when(s[1]))}` : ''}</a>`; };
    const sources = (list) => `<small>${list.map(source).join(' · ')}</small>`;
    const caseButton = (id, text) => `<button type="button" class="vp-kao-veza" data-predmet="${esc(id)}">${esc(text)}</button>`;

    function prepare() {
      wasQuiet = quiet();
      base = E.prepare(raw.data, raw.happened, allow);
      stage = scene(base, E); months = E.density(base);
      dots = base.cases.map(() => ({ on: false, x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0, lane: -1, t: 0, fx: 0, fy: 0 }));
      setFilter(filter, true);
    }
    const officeDays = (who) => { const p = who && raw.board.people.findIndex((x) => x[0] === who); return [...new Set(board.terms.filter((t) => !who || t.p === p).flatMap((t) => (t.a ? [t.a, t.b] : t.seen)).filter((w) => w && w[0] === w[1]).map((w) => E.num(w[0])))]; };
    function setFilter(next, silent) {
      filter = next.id && (next.kind === 'predmet' ? base.known.has(next.id) : next.kind === 'osoba') ? next : { kind: '', id: '' };
      only = filter.kind === 'predmet' ? new Set([filter.id]) : filter.kind === 'osoba' ? new Set(E.linked(base, filter.id).keys()) : null;
      const all = E.stops(base, V.changes(board).map(E.num));
      stops = only ? [...new Set([...E.stops(base, [], only), ...(filter.kind === 'osoba' ? officeDays(filter.id) : [])])].filter((d) => d >= 0 && d <= base.end).sort((a, b) => a - b) : all;
      const heavy = {};
      for (const e of base.events) heavy[e.day] = (heavy[e.day] || 0) + 1;
      line = E.clock(base, all, (d) => heavy[d] || 1);
      spot = line[day]; dirtyStrip = true;
      if (!silent) { go(day, true); $('vp-filter').hidden = !filter.id; }
    }

    /* sizes */
    function measure() {
      P = colors();
      const canvas = $('vp-platno'), W = canvas.parentElement.clientWidth, ratio = Math.min(2, win.devicePixelRatio || 1);
      const room = W < 560 ? 8.6 : W < 700 ? 11 : 13;
      L = stage.layout(W, room);
      canvas.width = W * ratio; canvas.height = L.H * ratio; canvas.style.height = `${L.H}px`;
      ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const layer = () => { const c = doc.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0); return c; };
      plain = layer(); back = layer(); ground(plain.getContext('2d'), L, P, tr);
      const s = $('vp-gustina'), box = s.parentElement; stripBox = [box.clientWidth, box.clientHeight]; s.width = box.clientWidth * ratio; s.height = box.clientHeight * ratio;
      sctx = s.getContext('2d'); sctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      dirtyStrip = true;
    }

    /* targets of the dots for the day */
    function aim(jump) {
      const now = win.performance.now(), seen = new Set();
      stage.put(day, L).forEach((lane, n) => {
        counts[n] = lane.dots.length;
        for (const d of lane.dots) {
          const o = dots[d.i], y = L.y(n, d.row, lane.rows), dim = only && !only.has(base.cases[d.i].id);
          seen.add(d.i);
          if (!o.on) { o.on = true; o.x = d.x; o.y = y; o.a = 0; o.t = jump ? 0 : now; o.fresh = 1; } else if (o.lane !== n) {
            o.t = jump ? 0 : now; o.fx = o.x; o.fy = o.y; o.fresh = 0; o.trail = playing;
            if (playing && !dim && !calm.matches) labels.push({ i: d.i, t: now });
          } else if (d.x < o.tx - 6 && !jump) { o.t = now; o.fresh = 1; }
          o.tx = d.x; o.ty = y; o.lane = n; o.ta = dim ? 0.13 : pale(d.years); o.hollow = d.s.open && E.waiting(d.s, day); o.years = d.years; o.s = d.s; o.dim = dim;
        }
      });
      dots.forEach((o, i) => { if (!seen.has(i)) { o.on = false; o.lane = -1; } });
      if (calm.matches || jump === 'still') for (const o of dots) { o.x = o.tx; o.y = o.ty; o.a = o.ta; o.t = 0; }
    }
    /* one frame of the big canvas; returns true while something still moves */
    function paint(dt) {
      const now = win.performance.now(), k = 1 - Math.exp(-dt / 95), most = L.W < 560 ? 1 : 3;
      let moving = false;
      if (back.said !== counts.join()) {                  // lanes, names and counts are drawn again only when a count changes
        back.said = counts.join();
        const b = back.getContext('2d'); b.clearRect(0, 0, L.W, L.H); b.drawImage(plain, 0, 0, L.W, L.H); names(b, L, P, tr, counts);
      }
      ctx.clearRect(0, 0, L.W, L.H); ctx.drawImage(back, 0, 0, L.W, L.H);
      for (const pass of [1, 0]) for (const o of dots) {
        if (!o.on || (o.dim ? 1 : 0) !== pass) continue;
        const dx = o.tx - o.x, dy = o.ty - o.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.4 || Math.abs(o.ta - o.a) > 0.02) { o.x += dx * k; o.y += dy * k; o.a += (o.ta - o.a) * k; moving = true; } else { o.x = o.tx; o.y = o.ty; o.a = o.ta; }
        const color = P[`z-${LANES[o.lane][0]}`], age = o.t ? (now - o.t) / 1100 : 1;
        if (age < 1 && !o.dim) {
          moving = true;
          if (!o.fresh && o.trail) { ctx.globalAlpha = 0.75 * (1 - age); ctx.strokeStyle = color; ctx.lineWidth = L.r * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(o.fx, o.fy); ctx.quadraticCurveTo(o.fx - 18, (o.fy + o.y) / 2, o.x, o.y); ctx.stroke(); }
          ctx.globalAlpha = 0.9 * (1 - age); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, L.r + age * L.d * 1.5, 0, 6.2832); ctx.stroke();
        } else o.t = age < 1 ? o.t : 0;
        dot(ctx, o.x, o.y, L.r, color, o.hollow, o.a);
      }
      const picked = filter.kind === 'predmet' ? base.cases.findIndex((c) => c.id === filter.id) : -1;
      if (picked >= 0 && dots[picked].on) { const o = dots[picked]; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, L.r + 4, 0, 6.2832); ctx.stroke(); tag(o, base.cases[picked].title); }
      else if (only && only.size && only.size < 6) [...only].forEach((id) => { const i = base.cases.findIndex((c) => c.id === id); if (i >= 0 && dots[i].on) { const o = dots[i]; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(o.x, o.y, L.r + 3, 0, 6.2832); ctx.stroke(); } });
      labels = labels.filter((l) => now - l.t < 1700).slice(-most);
      if (labels.length && picked < 0) { moving = true; for (const l of labels) if (dots[l.i].on) tag(dots[l.i], base.cases[l.i].title); }
      return moving;
    }
    function tag(o, text) {
      ctx.font = FONT(12.5, 700);
      const t = cut(tr(text), L.W < 560 ? 34 : 60), w = ctx.measureText(t).width + 12, x = Math.max(2, Math.min(L.W - w - 2, o.x + L.r + 7 + w > L.W ? o.x - L.r - 7 - w : o.x + L.r + 7)), y = Math.max(2, o.y - 10);
      ctx.fillStyle = P.flap; ctx.fillRect(x, y, w, 20); ctx.fillStyle = P['flap-ink']; ctx.textAlign = 'left'; ctx.fillText(t, x + 6, y + 14.5);
    }

    function paintStrip() {
      const canvas = $('vp-gustina'), [W, H] = stripBox;       // measured once: asking the page for sizes at every frame makes it lay itself out again
      if (dirtyStrip) {
        stripX = strip(sctx, W, H, base, months, E, P, (c, x, top, body) => {
          if (filter.kind === 'osoba') {               // the person's offices as a band, paler where the record is not sure
            const p = raw.board.people.findIndex((q) => q[0] === filter.id), mine = board.terms.filter((t) => t.p === p);
            for (const m of months) { const mid = `${m.month}-15`; let best = 0; for (const t of mine) { const s = V.status(board, t, mid); if (s) best = Math.max(best, s.s === 'u' ? 1 : 2); } if (best) { c.globalAlpha = best === 2 ? 0.45 : 0.2; c.fillStyle = P.accent; const a = x(E.num(`${m.month}-01`)); c.fillRect(a, top, x(E.last(m.month)) - a + 0.6, body); c.globalAlpha = 1; } }
          }
          if (only) { c.fillStyle = P.alarm; for (const e of base.events) if (only.has(e.id) && e.day >= 0) c.fillRect(x(e.day) - 1, top, 2, body); }
        });
        sback = doc.createElement('canvas'); sback.width = canvas.width; sback.height = canvas.height; sback.getContext('2d').drawImage(canvas, 0, 0);
        dirtyStrip = false;
      } else { sctx.clearRect(0, 0, W, H); sctx.drawImage(sback, 0, 0, W, H); }
      const x = stripX(day);
      sctx.fillStyle = P.bg; sctx.globalAlpha = 0.55; sctx.fillRect(x, 9, W - x, H - 25); sctx.globalAlpha = 1;
      sctx.fillStyle = P.accent; sctx.fillRect(x - 1.5, 4, 3, H - 18); sctx.beginPath(); sctx.arc(x, H / 2 - 2, 8, 0, 6.2832); sctx.fill(); sctx.fillStyle = P['accent-ink']; sctx.fillRect(x - 3, H / 2 - 5, 1.5, 6); sctx.fillRect(x + 1.5, H / 2 - 5, 1.5, 6);
    }

    /* what one post says on the day, in one line */
    function holder(row) {
      if (row.state === 'nema') return { name: 'нема у запису', off: 1 };
      if (row.state === 'prazno') return { name: 'упражњено', off: 1 };
      if (row.state === 'sukob') return { name: 'записи се не слажу', off: 1 };
      const h = row.holders[0], many = row.holders.filter((x) => !x.out);
      const short = (x) => raw.board.people[x.p][1].replace(/^(\S)\S*\s+/, '$1.\u00a0');
      if (row.maybe && row.maybe.length) return { name: many.length === 1 && row.maybe.length === 1 ? `${short(h)} или ${short(row.maybe[0])}` : 'није сигурно ко', p: h.p, unsure: 1 };   // the records of two terms overlap
      if (row.state === 'ima' && h.t.b && h.t.b[1] === E.iso(day)) {        // the last day of a term, while the next one began in that month
        const next = board.by[row.key].find((t) => t.p !== h.p && t.a && (V.status(board, t, E.iso(day)) || {}).s === 'u');
        if (next) return { name: `${short(h)} или ${short(next)}`, p: h.p, unsure: 1 };
      }
      if (row.state === 'nesigurno' && many.length === 2) return { name: many.map(short).join(' или '), p: h.p, unsure: 1 };
      const own = (x) => `${raw.board.people[x.p][1]}${x.t.v === 'vd' ? ', в.\u00a0д.' : ''}`;
      if (row.state === 'nesigurno') return { name: many.length > 1 ? 'није сигурно ко' : own(h), p: h.p, unsure: 1 };
      return { name: own(h), p: h.p, since: h.t };
    }
    function flaps(still) {
      const iso = E.iso(day), who = filter.kind === 'osoba' ? raw.board.people.findIndex((p) => p[0] === filter.id) : -1, list = $('vp-tabla');
      const rows = KEY.map(([key, name]) => [key, name]);
      if (who >= 0) for (const [key, , name] of board.posts) if (!rows.some((r) => r[0] === key) && V.postOn(board, key, iso).holders.some((h) => h.p === who && !h.out)) rows.unshift([key, name]);
      const keys = rows.map((r) => r[0]).join();
      if (list.dataset.keys !== keys) {
        list.dataset.keys = keys;
        list.innerHTML = rows.map(([key, name]) => `<li data-post="${esc(key)}"><small>${esc(name)}</small><span class="ime"><span class="novo"></span></span></li>`).join('');
        still = true;
      }
      rows.forEach(([key], n) => {
        const li = list.children[n], h = holder(V.postOn(board, key, iso)), span = li.lastElementChild;
        li.classList.toggle('moja', who >= 0 && h.p === who); li.classList.toggle('sumnja', !!h.unsure);
        if (li.dataset.ko === h.name) return;
        const old = li.dataset.ko;
        li.dataset.ko = h.name;
        span.innerHTML = `${old && !still ? `<span class="staro" aria-hidden="true">${esc(old)}</span>` : ''}<span class="novo${h.off ? ' prazno' : ''}">${esc(h.name)}</span>`;
        li.classList.remove('nov');
        if (old && !still) { void li.offsetWidth; li.classList.add('nov'); win.clearTimeout(li.timer); li.timer = win.setTimeout(() => li.classList.remove('nov'), 1600); }
      });
      $('vp-sumnja').hidden = !list.querySelector('.sumnja');
    }
    /* the Government of the day, from the same turning points as „Власт на дан" */
    function frameText(iso) {
      const past = base.data.turning.filter((t) => t[0] <= iso && /^(?:Прва |Друга |Трећа )?Влада/.test(t[1])).pop();
      const y = iso.slice(0, 4), year = months.filter((m) => m.month.slice(0, 4) === y).reduce((a, m) => [a[0] + m.events, a[1] + m.headlines], [0, 0]);
      const vote = base.data.turning.find((t) => t[0] === iso);
      const amount = `У ${y}. запис има ${year[0] ? count(year[0], 'догађај', 'догађаја', 'догађаја') : 'нула догађаја'} и ${year[1] ? count(year[1], 'наслов', 'наслова', 'наслова') : 'ниједан наслов'}.`;
      return { gov: vote ? `${vote[1]}.` : past ? `${past[1]}, од ${+past[0].slice(8)}. ${+past[0].slice(5, 7)}. ${past[0].slice(0, 4)}.` : 'Прва прекретница у запису је 7. 7. 2008.', amount, thin: year[0] + year[1] < 20 };
    }

    function light(still) {                               // everything that follows the slider at every frame
      const iso = E.iso(day), [y, m, d] = iso.split('-').map(Number), t = E.totals(base, day);
      $('vp-dm').textContent = `${d}. ${OF[m - 1]}`; $('vp-god').textContent = `${y}.`;
      $('vp-otv').textContent = t.open; $('vp-pra').textContent = t.final; $('vp-sto').textContent = t.still;
      const f = frameText(iso);
      $('vp-okvir').textContent = f.gov; $('vp-gust').textContent = `${f.amount}${f.thin ? ' Редак запис, не мирна година.' : ''}`;
      flaps(still); ticker(still);
      const range = $('vp-klizac'); if (+range.value !== day) range.value = day;
      paintStrip();
      return t;
    }
    function ticker(still) {
      const h = E.happened(base, day, only), list = h.today.length ? h.today : h.before, now = win.performance.now();
      const key = list.length ? `${list[0].id}#${list[0].n}` : 'nema';
      if (key === pickedHold || (!still && playing && now - tickerAt < 900)) return;
      pickedHold = key; tickerAt = now;
      const e = list[0];
      $('vp-vest').innerHTML = e ? `<p><time>${esc(when(e.date))}</time> ${esc(cut(e.text, 330))}</p>` : '<p class="vp-soft">Пре овог дана у запису нема догађаја.</p>';
    }

    /* what is written out only when the slider rests */
    function rest() {
      if (quiet() !== wasQuiet) { prepare(); measure(); go(day, 'still'); return; }
      const iso = E.iso(day), t = E.totals(base, day), h = E.happened(base, day, only);
      $('vp-klizac').setAttribute('aria-valuetext', tr(`${when(iso)} Отворених предмета ${t.open}, стоји дуже од две године ${t.still}, правоснажно ${t.final}. ${h.today[0] ? cut(h.today[0].text, 180) : ''}`));
      $('vp-datum').value = iso;
      const at = E.writeHash(day, filter);
      if (win.location.hash !== at) win.history.replaceState(null, '', at);
      const row = (e) => `<li>${caseButton(e.id, base.known.get(e.id).title)}<p>${esc(e.text)}${e.low ? ` <span class="vp-soft">Извор даје само ${e.date.length === 4 ? 'годину' : 'месец'}: ${esc(when(e.date))}</span>` : ''}</p>${sources(e.src)}</li>`;
      const turn = base.data.turning.find((x) => x[0] === iso);
      $('vp-d-n').textContent = h.today.length || turn ? 'Тог дана' : 'Последње пре тог дана';
      const list = h.today.length ? h.today : turn ? [] : h.before;
      const rough = h.rough.length ? `<details${h.today.length ? '' : ' open'}><summary>Без тачног дана, до овог датума: ${h.rough.length}</summary><ul>${h.rough.map(row).join('')}</ul></details>` : '';
      $('vp-d').innerHTML = `${turn ? `<p><b>${esc(turn[1])}</b>${h.today.length ? '' : ` ${sources(turn[2])}`}</p>` : ''}${!h.today.length && !turn && h.before[0] ? `<p class="vp-soft">За ${esc(when(iso))} нема записа${only ? ' о овоме што пратиш' : ''}. Последње је забележено ${esc(long(day - h.before[0].day))} раније, ${esc(when(h.before[0].date))}</p>` : ''}
        ${list.length ? `<ul>${list.slice(0, 5).map(row).join('')}</ul>` : ''}${list.length > 5 ? `<details><summary>Још ${list.length - 5}</summary><ul>${list.slice(5).map(row).join('')}</ul></details>` : ''}
        ${rough}${h.next === null ? '<p class="vp-soft">После овог дана нема новијих догађаја у запису.</p>' : `<p><button type="button" class="vp-kao-veza" data-dan="${h.next}">Следеће у запису: ${esc(when(E.iso(h.next)))}</button></p>`}`;
      if (filter.id) panel(iso);
      if ($('vp-tekst').open) asText();
      headlines();
    }

    const loaded = new Map();
    const getFile = (name) => { if (!loaded.has(name)) loaded.set(name, win.fetch(`vremeplov-data/naslovi-${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { loaded.delete(name); throw e; })); return loaded.get(name); };
    async function headlines() {
      const asked = day, from = Math.max(0, day - WEEK + 1), box = $('vp-n'), have = Object.keys(base.data.months);
      const files = [...new Set([from, day].map((d) => E.headlineFile(base, d)))].filter((f) => have.some((m) => m.startsWith(f)));
      let rows = [];
      try { rows = (await Promise.all(files.map(getFile))).flat(); } catch { if (asked === day) box.innerHTML = '<p>Наслови се тренутно не учитавају. Провери везу па помери клизач.</p>'; return; }
      if (asked !== day || playing) return;
      const a = E.iso(from), b = E.iso(day), who = filter.kind === 'osoba' ? base.data.who.indexOf(filter.id) : -1;
      rows = rows.filter((r) => r[0] >= a && r[0] <= b && allow(r[2], r[0]) && (who < 0 || (r[4] || []).includes(who))).reverse();
      const outlet = (r) => base.data.outlets[r[1]] || new URL(r[3]).hostname.replace(/^www\./, '');
      // One headline of every outlet first, so that a loud one does not fill the list.
      const seen = {}, order = rows.map((r, i) => [(seen[r[1]] = (seen[r[1]] || 0) + 1), i, r]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]);
      const item = (r) => `<li><a href="${esc(r[3])}" target="_blank" rel="noopener">${esc(r[2])}</a><small>${esc(outlet(r))}, ${esc(when(r[0]))}</small></li>`;
      const newest = have[have.length - 1];
      box.innerHTML = rows.length ? `<p class="vp-soft">${count(rows.length, 'наслов', 'наслова', 'наслова')} у архиви за седам дана до овог дана${who >= 0 ? ', само они који помињу особу коју пратиш' : ''}.</p><ul>${order.slice(0, 6).map(item).join('')}</ul>${order.length > 6 ? `<details><summary>Прикажи још ${Math.min(order.length - 6, 60)}</summary><ul>${order.slice(6, 66).map(item).join('')}</ul></details>` : ''}`
        : `<p>За седам дана до овог дана архива нема наслова${who >= 0 ? ' који помиње особу коју пратиш' : ''}. ${iso7(b, newest)}</p>`;
    }
    const iso7 = (b, newest) => (b.slice(0, 7) > newest ? `Архива наслова је последњи пут пуњена у ${OF[+newest.slice(5) - 1].replace(/ар$/, 'ру')} ${newest.slice(0, 4)}.` : 'То не значи да се ништа није писало, него да овде није сачувано.');

    const stageText = (c, s) => `<span class="vp-znak" style="--z:var(--z-${LANES[LANE_OF[s.stage]][0]})">${esc(base.data.stages[s.stage])}</span>${s.name ? ` ${esc(s.name)}` : ''}`;
    const waitText = (s) => (s.open && !s.bare ? (day === s.from ? 'Корак је забележен тог дана.' : `Без новог корака ${long(day - s.from)}.`) : s.bare ? `Последња вест о предмету пре ${long(day - s.from)}.` : `Од последњег корака ${long(day - s.from)}.`);
    function panel(iso) {
      const box = $('vp-filter'), off = '<button type="button" data-prekini>Прикажи све</button>';
      box.hidden = false;
      if (filter.kind === 'predmet') {
        const c = base.known.get(filter.id), s = E.caseOn(c, day), past = c.events.filter((e) => e.day <= day).reverse();
        box.innerHTML = `<div class="glava"><h2>${esc(c.title)}</h2>${off}</div>
          ${s ? `<p>${stageText(c, s)} ${esc(waitText(s))}</p>` : `<p>Тог дана предмет још није постојао у запису. Први догађај је ${esc(when(E.iso(c.born)))}</p>`}
          ${past.length ? `<ol>${past.slice(0, 4).map((e) => `<li><b>${esc(when(e.date))}</b> ${esc(e.text)}${sources(e.src)}</li>`).join('')}</ol>${past.length > 4 ? `<details><summary>Ранији догађаји (${past.length - 4})</summary><ol>${past.slice(4).map((e) => `<li><b>${esc(when(e.date))}</b> ${esc(e.text)}${sources(e.src)}</li>`).join('')}</ol></details>` : ''}` : ''}
          ${c.people.length ? `<p>Ко се помиње: ${c.people.filter((p) => allow(p[1], '2026-12')).map((p) => `<button type="button" class="vp-kao-veza" data-osoba="${esc(p[0])}">${esc(nameOf(p[0]))}</button>`).join(', ')}</p>` : ''}
          <p class="vp-veze"><a href="index.html#/slucaj/${encodeURIComponent(c.id)}">Цео предмет</a><a href="sudnica.html?predmet=${encodeURIComponent(c.id)}">У Судници</a></p>`;
        return;
      }
      const n = raw.board.people.findIndex((p) => p[0] === filter.id), mine = board.terms.filter((t) => t.p === n && V.startOf(t)[0] <= iso), links = E.linked(base, filter.id);
      const rows = base.cases.filter((c) => links.has(c.id)), now = rows.filter((c) => c.born <= day);
      box.innerHTML = `<div class="glava"><h2>${esc(nameOf(filter.id))}</h2>${off}</div>
        ${mine.length ? `<p>Функције до овог дана:</p><ul>${mine.map((t) => { const s = V.status(board, t, iso); return `<li class="${s ? 'sad' : 'bude'}">${esc(board.post[t.o][2])}${t.v === 'vd' ? ', в. д.' : ''}, ${esc(V.period(t))}${s ? ' (на овај дан)' : ''}</li>`; }).join('')}</ul>` : '<p>До овог дана нема забележене функције са списка који пратимо.</p>'}
        <p>${now.length ? `Предмети у којима запис до овог дана помиње ову особу, и како.` : 'До овог дана нема предмета у којем запис помиње ову особу.'}${rows.length > now.length ? ` Још ${count(rows.length - now.length, 'предмет се појављује', 'предмета се појављују', 'предмета се појављује')} касније.` : ''}</p>
        ${now.length ? `<ul>${now.map((c) => { const role = links.get(c.id); return `<li>${caseButton(c.id, c.title)}<br>${stageText(c, E.caseOn(c, day))}${role && allow(role, '2026-12') ? `<small>Улога у запису: ${esc(role)}</small>` : ''}</li>`; }).join('')}</ul>` : ''}
        <p class="vp-soft">Помињање није оптужба. Веза постоји само ако је у запису.</p>
        <p class="vp-veze"><a href="index.html#/osoba/${encodeURIComponent(filter.id)}">Профил особе</a></p>`;
    }

    function asText() {
      const iso = E.iso(day), t = E.totals(base, day), group = Object.fromEntries(raw.board.groups), out = [`<p>${esc(when(iso))} Отворених предмета: ${t.open}. Стоји дуже од две године: ${t.still}. Правоснажно: ${t.final}. Укупно у запису до тог дана: ${t.all}.</p>`];
      for (const [g, name] of Object.entries(group)) {
        const rows = board.posts.filter((p) => p[1] === g).map((p) => [p, V.postOn(board, p[0], iso)]);
        const text = ([p, r]) => (p[3] || r.state !== 'ima' ? `${holder(r).name}${holder(r).unsure ? ', запис за тај дан није сигуран' : ''}` : r.holders.map((h) => raw.board.people[h.p][1]).join(', '));
        out.push(`<h3>${esc(name)}</h3><ul>${rows.map((r) => `<li><b>${esc(r[0][2])}:</b> ${esc(text(r))}</li>`).join('')}</ul>`);
      }
      const by = LANES.map(() => []);
      for (const c of base.cases) { const s = E.caseOn(c, day); if (s) by[LANE_OF[s.stage]].push([c, s]); }
      by.forEach((list, n) => { if (list.length) out.push(`<h3>${esc(LANES[n][1])} (${list.length})</h3><ul>${list.sort((a, b) => a[1].from - b[1].from).map(([c, s]) => `<li>${caseButton(c.id, c.title)}<small>${LANES[n][2].length > 1 ? `${esc(base.data.stages[s.stage])}. ` : ''}${esc(waitText(s))}</small></li>`).join('')}</ul>`); });
      $('vp-t').innerHTML = out.join('');
    }

    /* moving */
    function go(next, jump) {
      day = Math.max(0, Math.min(base.end, Math.round(next)));
      if (!playing) spot = line[day];
      aim(jump); light(!!jump || !playing);
      if (!playing) { win.clearTimeout(settle); settle = win.setTimeout(rest, jump ? 0 : 160); }
      wake();
    }
    function wake() { if (!frame) { lastTick = win.performance.now(); frame = win.requestAnimationFrame(tick); } }
    function tick(now) {
      frame = 0;
      const dt = Math.min(100, Math.max(0, now - lastTick)); lastTick = now;
      if (playing) {
        const before = day;
        if (calm.matches) {                               // no motion: the same way in quarter-year steps
          stepWait += dt * speed();
          if (stepWait > 700) { stepWait = 0; const d = E.iso(day + 1).split('-').map(Number); day = Math.min(base.end, E.last(`${d[0]}-${String(Math.ceil(d[1] / 3) * 3).padStart(2, '0')}`)); }
        } else { spot = Math.min(1, spot + dt / 1000 / PLAY * speed()); day = Math.min(base.end, E.dayAt(line, spot)); }
        if (day !== before) aim();
        // The dots move at every frame, the words and numbers thirty times a second.
        if (day >= base.end) pause(); else if (now - written > 30) { written = now; light(false); }
      }
      const moving = paint(dt);
      if (playing || moving) { frame = win.requestAnimationFrame(tick); }
    }
    let stepWait = 0;
    const speed = () => +$('vp-brzina').value;
    function sign() {
      const b = $('vp-pusti');
      b.innerHTML = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5H10v14H6.5zM14 5h3.5v14H14z"/></svg><span>Заустави</span>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg><span>Пусти</span>';
    }
    function play() {
      if (day >= base.end) { day = filter.id && stops.length ? Math.max(0, stops[0] - 30) : 0; aim(true); light(true); }
      playing = true; spot = line[day]; stepWait = 0; labels = []; win.clearTimeout(settle); sign();
      const top = $('vp-scena').getBoundingClientRect().top;
      if (top < -120 || top > (win.innerWidth < 700 ? 20 : win.innerHeight / 2))   // on a phone the menu makes room for the picture
        $('vp-scena').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
      wake();
    }
    function pause() { if (!playing) return; playing = false; sign(); pickedHold = ''; light(true); win.clearTimeout(settle); settle = win.setTimeout(rest, 60); wake(); }
    const toggle = () => (playing ? pause() : play());
    function step(way) { pause(); const i = E.at(stops.map((d) => ({ day: d })), way > 0 ? day : day - 1), to = stops[way > 0 ? i + 1 : i]; if (to === undefined) say(way > 0 ? 'После овог дана нема новијег записа.' : 'Пре овог дана нема старијег записа.'); else go(to); }
    function year(way) { pause(); go(E.yearsBack(day, -way)); }
    let sayTimer = 0;
    function say(text) { $('vp-poruka').textContent = text; win.clearTimeout(sayTimer); sayTimer = win.setTimeout(() => { $('vp-poruka').textContent = ''; }, 6000); }
    function follow(kind, id, focus) { pause(); setFilter({ kind, id }); if (focus) $('vp-filter').focus({ preventScroll: true }), $('vp-filter').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
    function clear() { setFilter({ kind: '', id: '' }); $('vp-filter').hidden = true; $('vp-q').value = ''; $('vp-q').focus({ preventScroll: true }); }

    /* the picture of the day: the same drawing on a sheet of 1080 × 1350 */
    function picture() {
      pause();
      const iso = E.iso(day), box = $('vp-kartica'), t = E.totals(base, day), h = E.happened(base, day, only), W = 1080, M = 48, size = W - 2 * M;
      box.innerHTML = '<h2 id="vp-kartica-n">Слика овог дана</h2><canvas width="1080" height="1350" role="img"></canvas><div class="vp-dugmad"><button type="button" data-k="salji" hidden>Подели</button><button type="button" data-k="cuvaj">Преузми слику</button><button type="button" data-k="veza">Копирај везу</button><button type="button" data-k="zatvori">Затвори</button></div><p role="status"></p>';
      const canvas = box.querySelector('canvas'), c = canvas.getContext('2d'), note = box.querySelector('[role=status]');
      canvas.setAttribute('aria-label', tr(`${when(iso)} Отворено ${t.open}, стоји дуже од две године ${t.still}, правоснажно ${t.final}.`));
      c.fillStyle = P.bg; c.fillRect(0, 0, W, 1350);
      c.fillStyle = P.ink; c.font = SERIF(34); const brand = tr('Досије.'); c.fillText(brand, M, 62); const bw = c.measureText(brand).width; c.font = FONT(24); c.fillStyle = P.soft; c.fillText(tr('Времеплов: стање у запису на дан'), M + bw + 16, 60);
      const [y, m, d] = iso.split('-').map(Number);
      c.fillStyle = P.ink; c.font = SERIF(150); c.fillText(`${y}.`, M - 6, 200); const yw = c.measureText(`${y}.`).width; c.font = SERIF(52, 700); c.fillText(tr(`${d}. ${OF[m - 1]}`), M + yw + 18, 126);
      const numbers = [[t.open, 'отворено', P.ink], [t.still, 'стоји преко 2 г.', P.alarm], [t.final, 'правоснажно', P.done]];
      const nx = M + yw + 18, nw = (W - M - nx) / 3; c.textAlign = 'left';
      numbers.forEach(([n, text, color], i) => { c.fillStyle = color; c.font = SERIF(46); c.fillText(String(n), nx + i * nw, 178); c.fillStyle = P.soft; c.font = FONT(19); c.fillText(tr(text), nx + i * nw, 203); });
      KEY.slice(0, 6).forEach(([key, name], i) => {
        const w = (size - 16) / 3, x = M + (i % 3) * (w + 8), top = 226 + Math.floor(i / 3) * 78;
        c.fillStyle = P.flap; c.fillRect(x, top, w, 70); c.fillStyle = '#b9c8b9'; c.font = FONT(18); c.fillText(tr(name), x + 12, top + 25);
        c.fillStyle = P['flap-ink']; c.font = FONT(23, 700); c.fillText(lines(c, tr(((x) => `${x.name}${x.unsure ? ' (?)' : ''}`)(holder(V.postOn(board, key, iso)))), w - 20, 1)[0], x + 12, top + 54);
      });
      let D = 19, S = stage.layout(size, D);
      while (S.H > 770 && D > 9) { D -= 1; S = stage.layout(size, D); }
      const sheet = doc.createElement('canvas'); sheet.width = size; sheet.height = S.H;
      const q = sheet.getContext('2d'); ground(q, S, P, tr, 16);
      const lanes = stage.put(day, S); names(q, S, P, tr, lanes.map((l) => l.dots.length), 16);
      lanes.forEach((l, n) => l.dots.forEach((o) => { const dim = only && !only.has(base.cases[o.i].id), px = o.x, py = S.y(n, o.row, l.rows) + 1; dot(q, px, py, S.r, P[`z-${LANES[n][0]}`], E.waiting(o.s, day), dim ? 0.15 : pale(o.years)); if (only && !dim) { q.strokeStyle = P.ink; q.lineWidth = 2; q.beginPath(); q.arc(px, py, S.r + 4, 0, 6.2832); q.stroke(); } }));
      c.drawImage(sheet, M, 400);
      let ty = 400 + S.H + 34; const e = (h.today.length ? h.today : h.before)[0], left = 1350 - 70 - ty;
      const head = filter.kind === 'predmet' ? base.known.get(filter.id).title : filter.kind === 'osoba' ? `${nameOf(filter.id)}: истакнути су предмети у којима запис помиње ову особу. Помињање није оптужба.` : '';
      if (head) { c.fillStyle = P.accent; c.font = FONT(22, 700); for (const l of lines(c, tr(head), size, 2)) { c.fillText(l, M, ty); ty += 28; } }
      if (e && left > 60) { const src = base.data.sources[e.src[0]], big = left > 190 ? 28 : 23, step = big * 1.32; c.fillStyle = P.ink; c.font = FONT(big); for (const l of lines(c, tr(`${when(e.date)} ${e.text} (${src[0]})`), size, Math.max(1, Math.min(5, Math.floor(left / step))))) { c.fillText(l, M, ty); ty += step; } }
      const link = win.location.href.split('#')[0] + E.writeHash(day, filter);
      c.fillStyle = P.soft; c.font = FONT(19); c.fillText(tr('Круг је један предмет. Даље десно: дуже без новог корака. Оптужба није пресуда.'), M, 1350 - 50);
      c.fillStyle = P.accent; c.fillText(lines(c, link.replace(/^https?:\/\//, ''), size, 1)[0], M, 1350 - 22);
      let file = null;
      canvas.toBlob((blob) => { if (!blob) return; file = new win.File([blob], `vremeplov-${iso}.png`, { type: 'image/png' }); try { box.querySelector('[data-k=salji]').hidden = !win.navigator.canShare?.({ files: [file] }); } catch { /* saving stays */ } }, 'image/png');
      box.onclick = async (ev) => {
        const k = ev.target.closest('[data-k]')?.dataset.k;
        if (k === 'zatvori' || ev.target === box) box.close();
        else if (k === 'veza') copy(link, note);
        else if (k === 'cuvaj' && file) { const a = doc.createElement('a'); a.href = win.URL.createObjectURL(file); a.download = file.name; a.click(); win.setTimeout(() => win.URL.revokeObjectURL(a.href), 5000); note.textContent = 'Слика је преузета.'; }
        else if (k === 'salji' && file) { try { await win.navigator.share({ files: [file], text: link }); } catch (err) { if (err.name !== 'AbortError') note.textContent = 'Дељење није успело. Преузми слику.'; } }
      };
      box.showModal();
    }
    async function copy(link, note) { const put = (x) => { if (note) note.textContent = x; else say(x); }; try { await win.navigator.clipboard.writeText(link); put('Веза је копирана.'); } catch { put(link); } }

    /* search */
    const fold = (s) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.latin(s) : s).toLowerCase().replace(/dž/g, 'dz').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'dj');
    let index = null;
    function find() {
      const q = fold($('vp-q').value.trim()), box = $('vp-nadjeno');
      index ||= [...base.data.who.map((id) => { const n = nameOf(id); return { kind: 'osoba', id, name: n, key: fold(n), small: 'особа', n: E.linked(base, id).size }; }), ...base.cases.map((c) => ({ kind: 'predmet', id: c.id, name: c.title, key: fold(c.title), small: 'предмет', n: 0 }))];
      if (q.length < 2) { box.hidden = true; return; }
      const words = q.split(/\s+/), hit = index.filter((x) => words.every((w) => x.key.includes(w))).sort((a, b) => (b.key.startsWith(q) ? 1 : 0) - (a.key.startsWith(q) ? 1 : 0) || b.n - a.n).slice(0, 12);
      box.innerHTML = hit.length ? hit.map((x) => `<li><button type="button" data-${x.kind}="${esc(x.id)}">${esc(x.name)}<small>${x.small}</small></button></li>`).join('') : '<li><p>Нема таквог предмета ни особе у овом приказу.</p></li>';
      box.hidden = false;
    }

    function nearest(ev) {
      const r = $('vp-platno').getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      let best = -1, far = ev.pointerType === 'mouse' ? 14 : 24;
      dots.forEach((o, i) => { if (!o.on) return; const d = Math.hypot(o.x - x, o.y - y); if (d < far) { far = d; best = i; } });
      return best;
    }

    function wire() {
      $('vp-klizac').max = base.end;
      $('vp-klizac').addEventListener('input', (e) => { pause(); go(+e.target.value); });
      $('vp-klizac').addEventListener('keydown', (e) => {
        if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); year(e.key === 'PageUp' ? -1 : 1); }
      });
      $('vp-pusti').addEventListener('click', toggle); $('vp-nazad').addEventListener('click', () => step(-1)); $('vp-napred').addEventListener('click', () => step(1));
      $('vp-datum').max = base.data.edition;
      $('vp-datum').addEventListener('change', (e) => { const v = e.target.value; if (!/^\d{4}-\d\d-\d\d$/.test(v)) return; pause(); if (v < '2000-01-01' || v > base.data.edition) say(`Запис на овој страни иде од 1. јануара 2000. до ${when(base.data.edition)}`); go(E.num(v)); });
      $('vp-prekretnica').insertAdjacentHTML('beforeend', base.data.turning.map((t) => `<option value="${t[0]}">${esc(`${+t[0].slice(8)}. ${+t[0].slice(5, 7)}. ${t[0].slice(0, 4)}. ${t[1]}`)}</option>`).join(''));
      $('vp-prekretnica').addEventListener('change', (e) => { if (!e.target.value) return; pause(); go(E.num(e.target.value)); e.target.value = ''; });
      $('vp-slika').addEventListener('click', picture); $('vp-veza').addEventListener('click', () => copy(win.location.href.split('#')[0] + E.writeHash(day, filter)));
      $('vp-q').addEventListener('input', find); $('vp-q').addEventListener('focus', find);
      $('vp-q').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('vp-nadjeno').hidden = true; else if (e.key === 'ArrowDown' || e.key === 'Enter') { const b = $('vp-nadjeno').querySelector('button'); if (b && !$('vp-nadjeno').hidden) { e.preventDefault(); if (e.key === 'Enter') b.click(); else b.focus(); } } });
      $('vp-nadjeno').addEventListener('keydown', (e) => { const at = e.target.closest('li'), to = e.key === 'ArrowDown' ? at.nextElementSibling : e.key === 'ArrowUp' ? at.previousElementSibling : null; if (to) { e.preventDefault(); to.querySelector('button').focus(); } else if (e.key === 'Escape' || e.key === 'ArrowUp') { e.preventDefault(); $('vp-q').focus(); if (e.key === 'Escape') $('vp-nadjeno').hidden = true; } });
      $('vp-tekst').addEventListener('toggle', () => { if ($('vp-tekst').open) asText(); });
      doc.addEventListener('click', (e) => {
        const b = e.target.closest('[data-predmet],[data-osoba],[data-dan],[data-prekini]');
        if (!e.target.closest('.vp-trazi') || b) $('vp-nadjeno').hidden = true;
        if (!b) return;
        if (b.dataset.predmet) follow('predmet', b.dataset.predmet, true);
        else if (b.dataset.osoba) follow('osoba', b.dataset.osoba, true);
        else if (b.dataset.dan) go(+b.dataset.dan);
        else clear();
      });
      const canvas = $('vp-platno'), cloud = $('vp-oblak');
      canvas.addEventListener('click', (e) => { const i = nearest(e); cloud.hidden = true; if (i >= 0) follow('predmet', base.cases[i].id, true); else if (filter.id) { setFilter({ kind: '', id: '' }); $('vp-filter').hidden = true; } });
      canvas.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || playing) { cloud.hidden = true; return; }
        const i = nearest(e); if (i < 0) { cloud.hidden = true; return; }
        const o = dots[i]; cloud.innerHTML = `<b>${esc(base.cases[i].title)}</b><br>${esc(base.data.stages[o.s.stage])}. ${esc(waitText(o.s))}`; cloud.hidden = false;
        cloud.style.left = `${Math.max(0, Math.min(L.W - 262, o.x + 12))}px`; cloud.style.top = `${o.y + 14}px`;
      });
      canvas.addEventListener('pointerleave', () => { cloud.hidden = true; });
      doc.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || doc.querySelector('dialog[open]')) return;
        const on = doc.activeElement, slider = on === $('vp-klizac'), free = !on || on === doc.body;
        if (!slider && !free && !($('vp-pult').contains(on) && on.tagName !== 'SELECT')) return;
        if (e.key === ' ' && (slider || free)) { e.preventDefault(); toggle(); }
        else if (e.key === '.' || e.key === ',') { e.preventDefault(); step(e.key === '.' ? 1 : -1); }
        else if (!slider && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); pause(); go(day + (e.key === 'ArrowRight' ? 1 : -1)); }
      });
      win.addEventListener('hashchange', () => { const h = E.readHash(win.location.hash, base); pause(); if (h.day !== null) day = h.day; setFilter({ kind: h.kind, id: h.id }); });
      doc.addEventListener('visibilitychange', () => { if (doc.hidden) pause(); });
      let wide = win.innerWidth, wait = 0;
      win.addEventListener('resize', () => { if (win.innerWidth === wide) return; wide = win.innerWidth; win.clearTimeout(wait); wait = win.setTimeout(redraw, 120); });
      win.matchMedia('(prefers-color-scheme: light)').addEventListener('change', redraw);
      new win.MutationObserver(redraw).observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    function redraw() { measure(); aim('still'); paintStrip(); paint(0); }

    (async () => {
      try {
        const [data, happened, seats] = await loadEdition(win.fetch.bind(win), win.crypto, win.TextDecoder);
        raw = { data, happened, board: seats }; board = V.prepare(seats);
        prepare();
        const h = E.readHash(win.location.hash, base);
        day = h.day === null ? base.end : h.day;
        filter = { kind: h.kind, id: h.id };
        setFilter(filter, true); measure(); wire();
        go(day, 'still');
        if (T && T.ready) Promise.resolve(T.ready()).then(() => { if (quiet() !== wasQuiet) { prepare(); measure(); go(day, 'still'); } });
        win.DOSIJE_VREMEPLOV = { get day() { return E.iso(day); }, get playing() { return playing; }, get base() { return base; }, get dots() { return dots; }, go: (iso) => go(E.num(iso)), play, pause };
      } catch (err) {
        $('vp-okvir').textContent = 'Подаци нису учитани. Провери везу и освежи страну.';
        $('vp-pult').hidden = true;
        win.console.error(err);
      }
    })();
  }
  return { start, loadBase, loadEdition, validateEvents, scene, level, long, when, allowIn, LANES, KEY };
}));
