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
