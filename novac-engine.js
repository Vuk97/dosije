/* „Прати новац": rules of search, counting and joining. No drawing here; the same file runs in the test.
   Only awards of the media grant file are ever added up. Every other record stays a line of its own. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NovacEngine = api;
}(typeof self === 'undefined' ? this : self, () => {
  'use strict';
  const LATIN = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', đ: 'dj' };
  const norm = (text) => String(text || '').toLowerCase().replace(/[\u0400-\u04ffđ]/g, (c) => LATIN[c] ?? c)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const loose = (text) => text.replace(/dj/g, 'd').replace(/dz/g, 'd');      // „djordje", „đorđe" and „dorde" are one search
  const TITLE_FILES = 16;
  const SIDE = { r: 'r', m: 'm', o: 'b' };                                      // actor type -> column of the grant table
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);

  /* ---- actors ---- */
  function open(base) {
    const actors = base.actors.map(([key, name, type, grant, records, second, number, trader], n) => ({
      n, key, name, type, second, number, trader: !!trader, records,
      awards: grant ? grant[0] : 0, sum: grant ? grant[1] : 0, from: grant ? grant[2] : 0, to: grant ? grant[3] : 0,
      words: loose(norm(`${name} ${second} ${number}`)),
    }));
    const at = new Map(actors.map((a) => [a.key, a.n]));
    for (const [from, to] of Object.entries(base.alias)) at.set(from, at.get(to));
    return { base, actors, find: (key) => (at.has(key) ? actors[at.get(key)] : null) };
  }
  function search(book, text, limit = 12) {
    const words = loose(norm(text)).split(' ').filter(Boolean);
    if (!words.length || words.join('').length < 2) return [];
    const hits = [];
    for (const a of book.actors) {
      const own = ` ${a.words}`;
      let score = 0;
      for (const w of words) {
        if (own.includes(` ${w} `) || own.endsWith(` ${w}`)) score += 3;
        else if (own.includes(` ${w}`)) score += 2;
        else if (w.length > 3 && own.includes(w)) score += 1;
        else { score = 0; break; }
      }
      if (!score) continue;
      if (own.startsWith(` ${words.join(' ')}`)) score += 2;
      if (a.words === words.join(' ') || loose(norm(a.second)) === words.join(' ')) score += 4;
      if (a.type === 'o' || a.type === 'e') score += 1;
      hits.push([score, a]);
    }
    return hits.sort((x, y) => y[0] - x[0] || y[1].sum - x[1].sum || y[1].records - x[1].records || x[1].n - y[1].n).slice(0, limit).map((h) => h[1]);
  }

  /* ---- the grant table ---- */
  function load(book, grants, extra) {
    const skipped = new Set(grants.skipped);
    const ordinal = [];
    for (let n = 1; ordinal.length < grants.a.length; n += 1) if (!skipped.has(n)) ordinal.push(n);
    const place = [], fill = new Array(TITLE_FILES).fill(0);
    grants.r.forEach((r) => { const c = Math.max(r, 0) % TITLE_FILES; place.push([c, fill[c]]); fill[c] += 1; });
    return { ...book, grants, extra, ordinal, place, titles: {}, notes: new Map(grants.notes.map((x) => [x[0], x])) };
  }
  const rowsOf = (G, a) => {
    const column = SIDE[a.type] && G.grants[SIDE[a.type]];
    const out = [];
    if (column) for (let i = 0; i < column.length; i += 1) if (column[i] === a.n) out.push(i);
    return out;
  };
  const yearOf = (G, i) => G.grants.y[i] + G.base.firstYear;
  const total = (G, rows) => rows.reduce((sum, i) => sum + G.grants.a[i], 0);
  /* Sum by one column, largest first: [actor number or -1, amount, awards]. */
  function group(G, rows, column) {
    const sums = new Map();
    for (const i of rows) {
      const key = G.grants[column][i], s = sums.get(key) || [key, 0, 0];
      s[1] += G.grants.a[i]; s[2] += 1;
      sums.set(key, s);
    }
    return [...sums.values()].sort((x, y) => y[1] - x[1] || y[2] - x[2] || x[0] - y[0]);
  }
  function byYear(G, rows) {
    const years = new Map();
    for (const i of rows) {
      const y = yearOf(G, i), s = years.get(y) || [y, 0, 0];
      s[1] += G.grants.a[i]; s[2] += 1;
      years.set(y, s);
    }
    return [...years.values()].sort((x, y) => x[0] - y[0]);
  }
  /* Share of the first and of the first three recorded recipients. An award without a confirmed recipient stays in the whole. */
  function concentration(G, rows) {
    const whole = total(G, rows), who = group(G, rows, 'r').filter((x) => x[0] >= 0);
    return { whole, first: who[0] || null, one: whole && who[0] ? who[0][1] / whole : 0, three: whole ? who.slice(0, 3).reduce((s, x) => s + x[1], 0) / whole : 0, count: who.length };
  }
  /* Others with an award of the same payer in the same year. The file does not name the single call, so this is as near as it gets. */
  function together(G, a) {
    const mine = rowsOf(G, a), column = SIDE[a.type];
    const calls = new Set(mine.map((i) => G.grants.b[i] * 100 + G.grants.y[i]));
    const others = new Map();
    for (let i = 0; i < G.grants.a.length; i += 1) {
      const call = G.grants.b[i] * 100 + G.grants.y[i], who = G.grants[column][i];
      if (who < 0 || who === a.n || !calls.has(call)) continue;
      const s = others.get(who) || { n: who, calls: new Set(), sum: 0, awards: 0 };
      s.calls.add(call); s.sum += G.grants.a[i]; s.awards += 1;
      others.set(who, s);
    }
    return { calls: calls.size, list: [...others.values()].map((s) => ({ ...s, calls: s.calls.size })).sort((x, y) => y.calls - x.calls || y.sum - x.sum || x.n - y.n) };
  }

  /* ---- other records: never added up ---- */
  const recordsOf = (G, a) => G.extra.records.filter((r) => ['p', 'r', 'x'].some((s) => (r[s] || []).includes(a.n)));
  /* Lines for the drawing, split by direction, kind of amount and currency: one drawing never holds two of them.
     A body that is neither the payer nor the recipient of a record gets no line. */
  function lanes(records, n) {
    const out = new Map();
    for (const r of records) for (const a of r.a || []) {
      const out_ = (r.p || []).includes(n), in_ = (r.r || []).includes(n);
      if (!out_ && !in_) continue;
      const key = `${out_ ? 'out' : 'in'}|${a[0]}|${a[2]}`;
      if (!out.has(key)) out.set(key, { side: out_ ? 'out' : 'in', kind: a[0], currency: a[2], lines: [] });
      out.get(key).lines.push({ record: r, value: Number(a[1]), note: a[3] });
    }
    return [...out.values()].map((l) => ({ ...l, lines: l.lines.sort((x, y) => y.value - x.value) }));
  }
  const ownersOf = (G, n) => G.extra.ties.filter((t) => t[1] === n);
  const ownedBy = (G, n) => G.extra.ties.filter((t) => t[0] === n);
  /* What the actor holds, through documented ties only, with the path. */
  function reach(G, n) {
    const out = [], seen = new Set([n]);
    let step = [[n, []]];
    while (step.length) {
      const next = [];
      for (const [at, path] of step) for (const t of ownedBy(G, at)) {
        if (seen.has(t[1])) continue;
        seen.add(t[1]);
        out.push({ n: t[1], path: [...path, t] });
        next.push([t[1], [...path, t]]);
      }
      step = next;
    }
    return out;
  }

  /* ---- words ---- */
  const digits = (n, d = 1) => {
    const [whole, rest] = n.toFixed(d).split('.');
    return whole.replace(/\B(?=(\d{3})+$)/g, '.') + (rest && +rest ? `,${rest}` : '');
  };
  const exact = (value, currency) => {
    const n = Number(value), unit = { RSD: 'дин.', EUR: 'евра', USD: 'долара' }[currency] || currency;
    return `${digits(n, Number.isInteger(n) ? 0 : 2)} ${unit}`;
  };
  function short(value, currency = 'RSD') {
    const unit = { RSD: 'динара', EUR: 'евра', USD: 'долара' }[currency] || currency;
    if (value >= 999.5e6) { const n = digits(value / 1e9, 2); return `${n} ${/,/.test(n) ? 'милијарде' : plural(+n.replace(/\./g, ''), 'милијарда', 'милијарде', 'милијарди')} ${unit}`; }
    if (value >= 1e6) { const n = digits(value / 1e6); return `${n} ${/,/.test(n) ? 'милиона' : plural(+n.replace(/\./g, ''), 'милион', 'милиона', 'милиона')} ${unit}`; }
    return `${digits(value, 0)} ${unit}`;
  }
  const span = (from, to) => (from === to ? `${from}. године` : `од ${from}. до ${to}. године`);
  const awards = (n) => `${digits(n, 0)} ${plural(n, 'додела', 'доделе', 'додела')}`;
  const entries = (n) => `${n} ${plural(n, 'запис', 'записа', 'записа')}`;
  function sentence(G, a) {
    const rows = rowsOf(G, a), records = recordsOf(G, a), parts = [];
    if (rows.length) {
      const years = byYear(G, rows);
      const when = span(years[0][0], years[years.length - 1][0]);
      const many = `${awards(rows.length)} са конкурса за медије, ${when}, укупно ${short(total(G, rows))}`;
      parts.push(a.type === 'o' ? `Као орган који је расписао конкурс има у запису ${many}.`
        : a.type === 'm' ? `За медиј под овим називом у запису је ${many}.` : `У запису је ${many}.`);
    }
    if (records.length) {
      const own = records.filter((r) => r.k !== 'mention').length, told = records.length - own;
      const what = [own && `${entries(own)} о набавкама, уговорима или зајмовима`, told && `${told} ${plural(told, 'помен', 'помена', 'помена')} износа у хронологији предмета`].filter(Boolean).join(' и ');
      parts.push(`${rows.length ? 'Одвојено од тога' : 'У запису је'} ${what}. Ти износи су различите врсте и зато се не сабирају.`);
    }
    if (!parts.length && a.type === 'o' && /^opstina-/.test(a.key)) parts.push('У датотеци о конкурсима за медије овај орган има само године без иједне доделе.');
    if (!parts.length) {
      const held = reach(G, a.n).filter((x) => G.actors[x.n].awards || G.actors[x.n].records).length;
      parts.push(`База нема новчани запис на ово име. ${held ? `Има документовану везу са ${held} ${plural(held, 'организацијом која је', 'организације које су', 'организација које су')} у запису.` : ''}`);
    }
    return parts.join(' ').trim();
  }

  /* ---- table for download ---- */
  const cell = (value) => {
    const text = String(value ?? '');
    const safe = /^[=+\-@\t]/.test(text) ? `'${text}` : text;                 // a spreadsheet must not run it as a formula
    return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = (rows) => `\ufeff${rows.map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`;

  return { norm, open, search, load, rowsOf, yearOf, total, group, byYear, concentration, together, recordsOf, lanes, ownersOf, ownedBy, reach, digits, exact, short, span, awards, entries, plural, sentence, csv, TITLE_FILES };
}));
