/* „Времеплов": the state of the whole record on one day. No DOM, no network; days are numbers counted from 1 January 2000.
   Offices come from vlast-engine.js, stages from scripts/build_vremeplov.py. Shared by the page and scripts/test_vremeplov.cjs. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VremeplovEngine = api;
}(typeof self === 'undefined' ? this : self, () => {
  'use strict';
  const DAY = 864e5, ZERO = Date.UTC(2000, 0, 1), LONG = 2;
  const num = (iso) => Math.round((Date.parse(`${iso}T00:00:00Z`) - ZERO) / DAY);
  const iso = (n) => new Date(ZERO + n * DAY).toISOString().slice(0, 10);
  /* 2018 | 2018-05 | 2018-05-31 -> the last day it can mean: before it nothing is shown. */
  function last(value) {
    const [y, m, d] = String(value).split('-').map(Number);
    return Math.round(((d ? Date.UTC(y, m - 1, d) : m ? Date.UTC(y, m, 0) : Date.UTC(y, 11, 31)) - ZERO) / DAY);
  }
  // The same day two years earlier, so that „over two years" is counted by the calendar.
  function yearsBack(n, years) {
    const d = new Date(ZERO + n * DAY), out = Date.UTC(d.getUTCFullYear() - years, d.getUTCMonth(), d.getUTCDate());
    return Math.round((out - ZERO) / DAY);
  }

  /* data: vremeplov-data/osnova.json; happened: vlast-data/dogadjaji.json; allow(text): false leaves a text out (election silence) */
  function prepare(data, happened, allow = () => true) {
    const end = num(data.edition), rank = Object.keys(data.stages), open = new Set(data.open);
    const say = (e) => allow(e[3], e[0]);
    const text = new Map(happened.e.map((e) => [`${e[1]}#${e[2]}`, e]));
    const cases = data.cases.filter((c) => allow(c.t, '')).map((c) => {
      const procs = c.p.map((p) => ({ name: p.n, final: p.z,
        steps: p.k.map((k) => ({ date: k[0], day: Math.min(num(k[1]), end), kind: k[2], stage: k[3], n: k[4], told: !!k[5], news: k[2] === 'stanje' })) }));
      const row = { id: c.i, title: c.t, born: Math.min(num(c.b), end), topic: c.g, procs, people: c.m || [], marks: [] };
      const days = [...new Set([row.born, ...procs.flatMap((p) => p.steps.map((s) => s.day))])].filter((d) => d >= row.born).sort((a, b) => a - b);
      row.marks = days.map((d) => mark(row, d, rank, open));
      return row;
    });
    const known = new Map(cases.map((c) => [c.id, c]));
    // Events that have passed: planned dates and dates after the edition are never shown.
    const events = happened.e.filter((e) => !e[5] && known.has(e[1]) && (data.refs[e[1]] || {})[e[2]] && say(e))
      .map((e) => ({ day: Math.min(last(e[0]), end), date: e[0], id: e[1], n: e[2], text: e[3], src: data.refs[e[1]][e[2]], low: e[0].length < 10 }))
      // What is older than the case itself is background and stays on the page of the case.
      .filter((e) => e.day >= known.get(e.id).born && num(e.date.length === 10 ? e.date : `${e.date}-01-01`.slice(0, 10)) <= end)
      .sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : a.id > b.id ? 1 : a.n - b.n));
    for (const c of cases) c.events = events.filter((e) => e.id === c.id);
    // A case without a proceeding has no step to count from: its last event stands for it.
    return { data, cases, known, events, text, end, rank, open, count: cases.length };
  }

  /* The stage of one case from a day on: the most advanced of the proceedings that have begun (as in „Судница"). */
  function mark(row, day, rank, open) {
    const now = row.procs.map((p) => {
      const past = p.steps.filter((s) => s.day <= day), tail = past[past.length - 1];
      if (!p.steps.length) return { stage: p.final, from: null, tail: null };
      if (!tail) return null;
      const real = past.filter((s) => !s.news), step = (real.length ? real : past).slice(-1)[0];
      return { stage: tail.stage, from: step.day, tail: step, name: p.name };
    }).filter(Boolean);
    const stage = now.map((x) => x.stage).sort((a, b) => rank.indexOf(b) - rank.indexOf(a))[0] || 'nema';
    // Waiting is that of the most advanced open proceeding; of two such, the one that moved last.
    const waits = now.filter((x) => open.has(x.stage) && x.tail).sort((a, b) => rank.indexOf(b.stage) - rank.indexOf(a.stage) || b.from - a.from);
    const same = now.filter((x) => x.stage === stage && x.tail).sort((a, b) => b.from - a.from)[0];
    const lead = open.has(stage) ? waits[0] || null : same || null;
    return { day, stage, open: open.has(stage), from: lead ? lead.from : null, step: lead ? lead.tail : null, name: lead ? lead.name || '' : '' };
  }

  function at(list, day) {              // the last item with .day <= day
    let lo = 0, hi = list.length - 1, found = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (list[mid].day <= day) { found = mid; lo = mid + 1; } else hi = mid - 1; }
    return found;
  }
  /* One case on one day; null before its first recorded event. from: the day waiting is counted from. */
  function caseOn(c, day) {
    if (day < c.born) return null;
    const m = c.marks[at(c.marks, day)];
    if (m.from !== null) return m;
    const e = at(c.events, day);
    return { ...m, from: e < 0 ? c.born : c.events[e].day, bare: true };
  }
  const waiting = (s, day) => s.open && !s.bare && s.from < yearsBack(day, LONG);

  function totals(base, day, only) {
    const out = { all: 0, open: 0, final: 0, still: 0, stages: {} };
    for (const c of base.cases) {
      if (only && !only.has(c.id)) continue;
      const s = caseOn(c, day);
      if (!s) continue;
      out.all += 1;
      out.stages[s.stage] = (out.stages[s.stage] || 0) + 1;
      if (s.open) out.open += 1;
      if (s.stage === 'pravosnazno') out.final += 1;
      if (waiting(s, day)) out.still += 1;
    }
    return out;
  }

  /* What is recorded for the day; without anything, the last thing recorded before it. Nothing later is ever returned as text.
     rough: records with only a month or a year, whose last possible day this is. */
  function happened(base, day, only) {
    const list = only ? base.events.filter((e) => only.has(e.id)) : base.events, exact = list.filter((e) => !e.low);
    const rough = list.filter((e) => e.low && e.day === day), i = at(exact, day), next = list[at(list, day) + 1];
    const out = { today: [], before: [], rough, next: next ? next.day : null };
    if (i < 0) return out;
    let a = i;
    while (a > 0 && exact[a - 1].day === exact[i].day) a -= 1;
    out[exact[i].day === day ? 'today' : 'before'] = exact.slice(a, i + 1);
    return out;
  }

  /* All days on which something in the record changes, for the previous and next buttons. */
  function stops(base, changes, only) {
    const days = new Set(only ? [] : changes);
    for (const e of base.events) if (!only || only.has(e.id)) days.add(e.day);
    for (const c of base.cases) if (!only || only.has(c.id)) for (const m of c.marks) days.add(m.day);
    return [...days].filter((d) => d >= 0 && d <= base.end).sort((a, b) => a - b);
  }

  /* Playing time: every day takes a little, days with records take more. Returns the moment (0..1) at which each day begins. */
  function clock(base, stopDays, weight) {
    const w = new Float64Array(base.end + 2), out = new Float64Array(base.end + 2), n = base.end + 1;
    for (const d of stopDays) w[d] += Math.sqrt(weight ? weight(d) : 1);
    let extra = 0;
    for (let d = 0; d < n; d += 1) extra += w[d];
    // Five twelfths of the time is even, the rest belongs to the days with records.
    const flat = 5 / 12 / n, k = extra ? 7 / 12 / extra : 0;
    for (let d = 0; d < n; d += 1) out[d + 1] = out[d] + flat + w[d] * k;
    return out;
  }
  function dayAt(line, t) {
    let lo = 0, hi = line.length - 2;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (line[mid] <= t) lo = mid; else hi = mid - 1; }
    return lo;
  }

  /* Cases that the record ties to a person, with the person's role in the words of the record. */
  const linked = (base, who) => new Map(base.cases.flatMap((c) => c.people.filter((p) => p[0] === who).map((p) => [c.id, p[1]])));

  /* #2012-07-27 | #2012-07-27&predmet=… | #2012-07-27&osoba=… */
  function readHash(hash, base) {
    const [day, ...rest] = String(hash || '').replace(/^#/, '').split('&');
    const out = { day: null, kind: '', id: '' };
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && iso(num(day)) === day) out.day = Math.max(0, Math.min(base.end, num(day)));
    for (const part of rest) {
      const m = /^(predmet|osoba)=([\w-]{1,160})$/.exec(part);
      if (m && (m[1] === 'predmet' ? base.known.has(m[2]) : base.data.who.includes(m[2]))) { out.kind = m[1]; out.id = m[2]; }
    }
    return out;
  }
  const writeHash = (day, filter) => `#${iso(day)}${filter && filter.id ? `&${filter.kind}=${filter.id}` : ''}`;

  /* Records per month: events of cases and headlines of the archive, for the strip under the slider. */
  function density(base) {
    const out = [];
    const count = {};
    for (const e of base.events) { const k = iso(Math.max(0, e.day)).slice(0, 7); if (e.day >= 0) count[k] = (count[k] || 0) + 1; }
    for (let y = 2000; y <= +base.data.edition.slice(0, 4); y += 1) for (let m = 1; m <= 12; m += 1) {
      const k = `${y}-${String(m).padStart(2, '0')}`;
      if (k <= base.data.edition.slice(0, 7)) out.push({ month: k, events: count[k] || 0, headlines: base.data.months[k] || 0 });
    }
    return out;
  }
  const headlineFile = (base, day) => { const d = iso(day); return +d.slice(0, 4) < base.data.byMonth ? d.slice(0, 4) : d.slice(0, 7); };

  return { LONG, num, iso, last, yearsBack, prepare, caseOn, waiting, totals, happened, stops, clock, dayAt, linked, readHash, writeHash, density, headlineFile, at };
}));
