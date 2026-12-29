/* Предмет као филм: from the cards of one case (prica-data/<id>.json) and its reviewed stage (film-data/osnova.json)
   to a timed script of scenes, and from a scene to a drawing plan. No DOM, no clock, no network: the same input gives
   the same film. No sentence about a case is written here; whole sentences of the cards are chosen, never cut inside. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_FILM = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const MONTHS = 'јануара фебруара марта априла маја јуна јула августа септембра октобра новембра децембра'.split(' ');
  const NOMINATIVE = 'јануар фебруар март април мај јун јул август септембар октобар новембар децембар'.split(' ');
  const LADDER = ['prijava', 'predistraga', 'istraga', 'optuznica', 'sudjenje', 'prvostepena', 'pravosnazno'];
  const rung = (p) => p[1] === 'pre' || LADDER.includes(p[1]);
  const OPEN = ['nejasno', 'prijava', 'predistraga', 'istraga', 'pre', 'optuznica', 'sudjenje', 'prvostepena'];
  const PACE = 21, TARGET = 66, LOW = 36, HOME = 'vuk97.github.io/dosije/';     // letters per second, seconds, seconds
  // A sentence that says this may not be left out when the sentence before it is used.
  const TURNS = /пориче|порич|пориц|негира|деманто|оспор|одбац|одбач|ослоб|укину|обустав|застар|исправ|није (?:правоснаж|утврђ|доказ)|правоснаж/i;
  const NOTE = { stage: 'Фаза у запису', final: 'Правоснажан исход у запису није потврђен.' };

  const day = (iso) => { const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(iso || ''); return !m ? '' : m[3] ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : m[2] ? `${+m[2]}. ${m[1]}.` : `${m[1]}.`; };
  const longDay = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]}. ${MONTHS[m[2] - 1]} ${m[1]}.` : day(iso); };
  const upper = (s) => s && s[0].toUpperCase() + s.slice(1);
  const lower = (s) => s && s[0].toLowerCase() + s.slice(1);
  const many = (n, one, few, more) => (n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : more);

  /* „5. марта 2014.", „март 2014.", „2014. година" -> the year, the rest and a place on the line of time */
  function when(text) {
    let m = /^(\d{1,2})\. (\S+) (\d{4})\.$/.exec(text || '');
    if (m && MONTHS.includes(m[2])) return { year: +m[3], rest: `${m[1]}. ${m[2]}`, at: +m[3] + (MONTHS.indexOf(m[2]) + (m[1] - 1) / 31) / 12 };
    m = /^(\S+) (\d{4})\.$/.exec(text || '');
    if (m && NOMINATIVE.includes(m[1])) return { year: +m[2], rest: m[1], at: +m[2] + (NOMINATIVE.indexOf(m[1]) + .5) / 12 };
    m = /^(\d{4})\. година$/.exec(text || '');
    return m ? { year: +m[1], rest: '', at: +m[1] + .5 } : null;
  }
  /* Splits only where a sentence surely ends. In doubt (after a number, an initial, an abbreviation) it does not split. */
  const SHORT = /(?:^|[\s(„])(?:бр|чл|ст|др|мр|проф|тзв|нпр|г|гђа|инж|стр|тач|итд|сл|св|о|а|д|[А-ШЂЈЉЊЋЏA-Z])\.$/;
  function sentences(text) {
    const out = []; let from = 0;
    for (const m of String(text).matchAll(/[.!?][“”"»)]*(?= [„"«(]?[А-ШЂЈЉЊЋЏA-ZŠĐČĆŽ])/g)) {
      const end = m.index + m[0].length, head = text.slice(from, end);
      if (/\d\.$/.test(head) || SHORT.test(head)) continue;
      out.push(head); from = end + 1;
    }
    if (text.slice(from)) out.push(text.slice(from));
    return out;
  }
  /* The first sentence, and the next ones while it stays short. What is left out may not turn the meaning around. */
  function opening(text, limit) {
    const all = sentences(text); let n = 1, size = all[0].length;
    while (n < all.length && size + all[n].length <= limit) { size += all[n].length + 1; n += 1; }
    return all.slice(n).some((s) => TURNS.test(s)) ? text : all.slice(0, n).join(' ');
  }

  /* --- money: one amount as equal squares ------------------------------------------------------------------------- */
  const SCALE = [['хиљад', 1e3], ['милион', 1e6], ['милијард', 1e9]];
  const COIN = [['евр', 'евра'], ['динар', 'динара'], ['долар', 'долара']];
  const dots = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  function amount(text) {
    const m = /^(\d{1,3}(?:\.\d{3})+|\d+)?(?:,(\d+))?\s*(хиљад\S*|милион\S*|милијард\S*)?\s*(\S+)$/.exec(text || '');
    const coin = m && COIN.find((c) => m[4].startsWith(c[0]));
    if (!coin || (!m[1] && !m[3])) return null;
    const value = Number(`${(m[1] || '1').replace(/\./g, '')}.${m[2] || 0}`) * (m[3] ? SCALE.find((s) => m[3].startsWith(s[0]))[1] : 1);
    let unit = null;
    for (let p = 10; p <= 1e10 && !unit; p *= 10) for (const k of [1, 2, 5]) if (!unit && value / (k * p) <= 60 && value / (k * p) >= 12) unit = k * p;
    if (!unit) return null;
    const words = unit >= 1e9 ? [unit / 1e9, 'милијарда', 'милијарде', 'милијарди'] : unit >= 1e6 ? [unit / 1e6, 'милион', 'милиона', 'милиона'] : null;
    return { value, unit, count: value / unit, says: `Један квадрат: ${words ? `${words[0]} ${many(...words)}` : dots(unit)} ${coin[1]}` };
  }

  /* --- stage ------------------------------------------------------------------------------------------------------ */
  function stageOf(story, own, meta, planning = false) {
    const procs = (meta.cases[story.i] || {}).p || [];
    const organs = story.c.find((c) => c.k === 'organi') || { w: [] };
    const verdict = (!planning && organs.outcomeDisplay ? [] : organs.w).find((t) => /забележена правоснажна/.test(t)) || '';
    const people = story.c.find((c) => c.k === 'ko');
    const say = ([name, z, note]) => {
      let label = meta.stages[z];
      if (z === 'prvostepena') label = 'Првостепена пресуда, није коначна';
      if (z === 'pravosnazno' && !verdict && note) label = note.replace(/\.$/, '');
      return (name ? `${name}: ${z === 'pravosnazno' && !verdict ? label : lower(label)}` : label);
    };
    let chip;
    if (!procs.length) chip = 'Фаза није прегледана';
    else if (procs.length === 1 && procs[0][1] === 'nema') chip = meta.stages.nema;
    else if (procs.length === 1 && procs[0][1] === 'pravosnazno' && verdict) chip = /осуђујућа/.test(verdict) ? 'Правоснажна осуђујућа пресуда' : 'Правоснажна ослобађајућа пресуда';
    else if (procs.length > 1) chip = procs.map((p) => (p[1] === 'pravosnazno' && !verdict ? say(p) : `${p[0] || 'Други део'}: ${lower(meta.stages[p[1]])}${p[1] === 'prvostepena' ? ', није коначна' : ''}`)).join('. ');
    else chip = say(procs[0]);
    const settled = procs.length > 0 && procs.every((p) => p[1] === 'pravosnazno');
    const open = procs.some((p) => OPEN.includes(p[1]));
    // Where nothing is final the film says so itself; where all is final, that a mention is still no proof.
    const innocence = !settled && (open || (people && people.o === 'sud')) ? own.sud : own.uloga;
    return { procs, chip: `${NOTE.stage}: ${chip}`, settled, open, innocence, first: procs.some((p) => p[1] === 'prvostepena') };
  }

  /* --- script ----------------------------------------------------------------------------------------------------- */
  const seconds = (n, extra = 0) => Math.round(Math.max(3, 1.3 + n / PACE + extra) * 10) / 10;
  function script(story, own, meta, { address = HOME, hits = null } = {}) {
    const st = stageOf(story, own, meta, true), narrow = (meta.cases[story.i] || {}).s || {};
    const find = (k) => { const n = story.c.findIndex((c) => c.k === k); return n < 0 ? null : [n, story.c[n]]; };
    const sources = (n, rows) => {
      const card = story.c[n], ids = rows ? rows.flatMap((k) => (narrow[`${n}.${k}`] || card.s.map((_, i) => i)).map((i) => card.s[i])) : card.s;
      return [...new Set(ids)].filter((i) => story.z[i]);
    };
    const scene = (k, id, name, more) => {
      const s = { k, id, name, stage: st.chip, note: '', head: '', text: '', rows: [], ids: [], ...more };
      const size = [s.head, s.text, ...s.rows.flatMap((r) => [r.i, r.t])].join(' ').length;
      s.dur = more.dur || seconds(size, more.extra || 0);
      return s;
    };
    const caution = (card) => (card.o ? own[card.o] : '');
    const lead = story.c[0], fixed = [], events = [], optional = [];

    fixed.push(scene('uvod', 'uvod', 'Наслов', { lock: true, head: story.t, sub: [lead.p.join(', '), lead.y].filter(Boolean).join(' · '), ids: sources(0), dur: 2.6 + story.t.length / 28 }));
    fixed.push(scene('sta', 'sta', lead.h, { head: lead.h, text: lead.r[0].t, note: caution(lead), ids: sources(0, [0]) }));

    const ko = find('ko');
    if (ko) {
      const rows = []; let size = 0;
      ko[1].r.map((r, n) => [r, n]).filter(([r], _, all) => r.t.length <= 130 || all.every(([x]) => x.t.length > 130)).forEach(([r, n]) => {
        const more = r.i.length + r.t.length;
        if (!rows.length || (rows.length < 3 && size + more <= 200)) { rows.push([r, n]); size += more; }
      });
      const left = ko[1].r.length + ko[1].v - rows.length;
      fixed.push(scene('ko', 'ko', ko[1].h, { head: ko[1].h, rows: rows.map(([r]) => ({ i: r.i, t: r.t })), more: left > 0 ? `И још ${left} у запису.` : '',
        note: st.settled ? own.uloga : caution(ko[1]), ids: sources(ko[0], rows.map((r) => r[1])) }));
    }
    story.c.forEach((card, n) => {
      if (!['pocetak', 'prelom', 'organi'].includes(card.k)) return;
      card.r.forEach((r, k) => {
        const w = when(r.d);
        if (!w) return;
        const text = opening(r.t, 90);
        events.push(scene('datum', `datum-${n}-${k}`, r.d, { head: r.d, text, when: w, note: caution(card), ids: sources(n, [k]), from: card.k, whole: r.t }));
      });
    });
    const money = find('novac');
    if (money) {
      const [n, card] = money, k = Math.max(0, card.r.findIndex((r) => amount(r.a))), r = card.r[k];
      let text = r.t || '';
      if (!text && !lead.r[0].t.includes(r.a)) {        // the sentence with this amount stands in another card
        const host = story.c.flatMap((c) => c.r).find((x) => x.t && x.t.includes(r.a));
        if (host) text = sentences(host.t).find((s) => s.includes(r.a)) || '';
      }
      const card0 = !r.t && story.c.findIndex((c) => c.r.some((x) => x.t && x.t.includes(r.a)));
      optional.push(scene('novac', 'novac', card.h, { head: card.h, sum: r.a, kind: upper(r.v) + (r.d ? ` · ${r.d}` : ''), text, figure: amount(r.a), extra: 1.6,
        note: caution(card) || (card0 ? caution(story.c[card0]) : ''), ids: sources(n, [k]) }));
    }
    const other = find('druga');
    if (other) {
      const [n, card] = other, r = card.r[0];
      fixed.push(scene('druga', 'druga', card.h, { head: card.h, by: [r.i, r.d].filter(Boolean).join(' · '), text: r.t, note: caution(card), ids: sources(n, [0]), extra: .4 }));
    }
    const organs = find('organi');
    {
      const [n, card] = organs, said = card.w.filter((t) => !(t === NOTE.final && st.procs.some((p) => p[1] === 'pravosnazno')));
      const notes = st.procs.filter((p) => p[2] && !(p[1] === 'pravosnazno' && !/забележена/.test(said.join(' ')))).map((p) => (st.procs.length > 1 && p[0] ? `${p[0]}: ${p[2]}` : p[2]));
      // „Последњи је од…" stands behind the count of steps, which the film leaves out: say what is last
      const counts = said.filter((t) => !/^У запису (?:је|су) означен/.test(t)).map((t) => t.replace(/^Последњи је /, 'Последњи забележени корак органа је ')), text = [];
      const newest = counts.filter((t) => /^(?:Последњи|Најновији)/.test(t)).pop(), since = counts.find((t) => t.startsWith('Од тада')), result = counts.find((t) => /правоснаж|окончан/i.test(t));
      for (const group of [notes.slice(0, 1), [result], [newest, since], [newest], notes.slice(1)]) {
        const add = group.filter((t) => t && !text.includes(t));
        if (add.length && (!text.length || [...text, ...add].join(' ').length <= 180)) text.push(...add);
      }
      fixed.push(scene('faza', 'faza', 'Докле је стигло', { lock: true, head: card.h, procs: st.procs.map((p) => [p[0], p[1], meta.stages[p[1]]]), words: Object.fromEntries(['pre', ...LADDER].map((z) => [z, meta.stages[z]])), text: text.join(' '), ids: sources(n, null),
        note: [st.innocence, st.first ? own.prvo : ''].filter(Boolean).join(' '), extra: 1.2 }));
    }
    const gap = find('ne-znamo');
    if (gap) {
      const [n, card] = gap, rows = []; let size = 0;
      card.r.forEach((r, k) => { if (!rows.length || size + r.t.length <= 140) { rows.push(k); size += r.t.length; } });
      fixed.push(scene('neznamo', 'neznamo', card.h, { head: card.h, rows: rows.map((k) => ({ i: '', t: card.r[k].t })), note: caution(card), ids: sources(n, rows) }));
    }
    const rest = find('sustina');
    if (rest) rest[1].r.forEach((r, k) => { if (r.t.length <= 230) optional.push(scene('sta', `jos-${k}`, rest[1].h, { head: rest[1].h, text: r.t, note: caution(rest[1]), ids: sources(rest[0], [k]) })); });

    /* The first dated entry and the last step come first, then money, then the shortest of the rest while there is time. */
    const END = 5.8, used = new Set(), sum = (list) => list.reduce((a, s) => a + s.dur, 0);
    const kept = []; let total = sum(fixed) + END;
    const take = (s, limit) => { if (s && !kept.includes(s) && total + s.dur <= limit) { kept.push(s); used.add(s.id); total += s.dur; } };
    const byDate = [...events].sort((a, b) => a.when.at - b.when.at);
    const wide = TARGET;
    optional.filter((s) => s.k === 'novac').forEach((s) => take(s, wide + 9));
    take(byDate[0], wide + 9);
    take(events.find((e) => e.from === 'organi') || byDate[byDate.length - 1], wide + 7);
    [...events].sort((a, b) => a.dur - b.dur || a.when.at - b.when.at).forEach((e) => take(e, wide));
    if (!kept.some((s) => s.k === 'datum') && events.length) take([...events].sort((a, b) => a.dur - b.dur)[0], 74);
    optional.filter((s) => s.k !== 'novac').forEach((s) => { if (total < LOW) take(s, wide); });
    const pick = (k) => [...fixed, ...kept].filter((s) => s.k === k && !s.id.startsWith('jos'));
    let scenes = [...pick('uvod'), ...pick('sta'), ...kept.filter((s) => s.id.startsWith('jos')), ...pick('ko'),
      ...pick('datum').sort((a, b) => a.when.at - b.when.at), ...pick('novac'), ...pick('druga'), ...pick('faza'), ...pick('neznamo')];
    if (hits) scenes = scenes.filter((s) => s.lock || !hits(said(s, story).join(' ')));
    const every = [...new Set(scenes.flatMap((s) => s.ids))];
    scenes.push(scene('kraj', 'kraj', 'Извори и адреса', { lock: true, head: 'Извори', ids: every, all: story.n, edition: `Издање од ${longDay(story.e)}`, note: st.innocence, address, dur: END, stage: '' }));
    // The stock phase text keeps the original selection budget. Display the qualified
    // wording only afterwards; neither source order nor typed procedure codes change.
    const display = organs[1].outcomeDisplay;
    if (display) {
      const phase = scenes.find((s) => s.k === 'faza'), visibleStage = stageOf(story, own, meta).chip;
      phase.text = display;
      phase.dur = seconds([phase.head, phase.text].join(' ').length, 1.2);
      for (const s of scenes) if (s.stage) s.stage = visibleStage;
    }
    scenes.forEach((s) => {
      s.src = s.ids.map((i) => [story.z[i][0], day(story.z[i][2]), story.z[i][1], story.z[i][3]]);
      s.source = sourceLine(s.src);
    });
    return { id: story.i, title: story.t, edition: story.e, dots: events.map((e) => e.when.at).sort((a, b) => a - b), scenes };
  }
  function publishers(src) {
    const seen = new Map();
    src.forEach(([who, at]) => { if (!seen.has(who)) seen.set(who, []); if (at && !seen.get(who).includes(at)) seen.get(who).push(at); });
    return [...seen].map(([who, dates]) => [who, dates]);
  }
  function sourceLine(src) {
    const list = src.map(([who, at]) => (at ? `${who}, ${at}` : who)).filter((x, n, all) => all.indexOf(x) === n);
    return list.length ? `${list.length === 1 ? 'Извор' : 'Извори'}: ${list.slice(0, 2).join('; ')}${list.length > 2 ? ` и још ${list.length - 2}` : ''}` : '';
  }
  /* Everything a scene shows, in reading order. */
  function said(s) {
    const own = { uvod: [s.head, s.sub], sta: [s.head, s.text], datum: [s.head, s.text], druga: [s.head, s.by, s.text],
      ko: [s.head, ...s.rows.map((r) => `${r.i}: ${r.t}`), s.more], neznamo: [s.head, ...s.rows.map((r) => r.t)],
      novac: [s.head, s.sum, s.kind, s.text, s.figure && s.figure.says], faza: [s.head, s.text],
      kraj: [s.head, ...(s.src ? publishers(s.src).map(([w, d]) => [w, d.join(' и ')].filter(Boolean).join(', ')) : []), s.edition, s.address] }[s.k];
    return [...own, s.stage, s.note, s.k === 'kraj' ? '' : s.source].filter(Boolean);
  }

  /* The scenes that are on, with their start. Letters are changed once here, so preview, file and subtitles agree. */
  function arrange(film, { off = [], speed = 1, tr = (x) => x } = {}) {
    const turn = (v, key) => (typeof v === 'string' ? (['id', 'k', 'address', 'ids', 'from'].includes(key) || /^https?:/.test(v) ? v : tr(v)) : Array.isArray(v) ? v.map((x) => (key === 'ids' || key === 'procs' ? (key === 'procs' ? x.map((y, n) => (n === 1 ? y : tr(y))) : x) : turn(x))) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, turn(x, k)])) : v);
    const scenes = film.scenes.filter((s) => s.lock || !off.includes(s.id)).map((s) => turn(s));
    let at = 0;
    scenes.forEach((s, n) => { s.dur = Math.max(1.5, s.dur / speed); s.start = at; s.n = n; s.title = s.k === 'uvod' ? '' : tr(film.title); at += s.dur; });
    const dated = scenes.filter((s) => s.k === 'datum');
    if (dated.length) {
      const low = Math.floor(Math.min(...film.dots)), high = Math.max(low + 1, +film.edition.slice(0, 4) + 1);
      dated.forEach((s, n) => { s.line = { low, high, dots: film.dots, prev: n ? dated[n - 1].when.at : low, prevYear: n ? dated[n - 1].when.year : low, first: !n, next: n < dated.length - 1 }; });
    }
    return { id: film.id, title: tr(film.title), scenes, total: at };
  }
  const sceneAt = (reel, t) => { let n = 0; while (n < reel.scenes.length - 1 && t >= reel.scenes[n + 1].start - 1e-9) n += 1; return n; };

  /* --- subtitles and plain text ----------------------------------------------------------------------------------- */
  const clock = (t, mark) => { const ms = Math.round(t * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 36e5))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1e3) % 60)}${mark}${p(ms % 1e3, 3)}`; };
  function pieces(text, limit = 84) {
    const out = [];
    for (const s of sentences(text)) { let line = ''; for (const w of s.split(' ')) { if (line && (line + ' ' + w).length > limit) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w; } if (line) out.push(line); }
    return out;
  }
  function srt(reel) {
    const cues = [];
    for (const s of reel.scenes) {
      const list = said(s).flatMap((t) => pieces(t)), size = list.reduce((a, t) => a + t.length + 12, 0); let at = s.start;
      list.forEach((t) => { const d = s.dur * (t.length + 12) / size; cues.push([at, at + d - .001, t]); at += d; });
    }
    return cues.map(([a, b, t], n) => {
      let cut = t.length <= 42 ? -1 : t.lastIndexOf(' ', Math.ceil(t.length / 2) + 4);
      if (cut < 1) cut = -1;
      return `${n + 1}\r\n${clock(a, ',')} --> ${clock(b, ',')}\r\n${cut < 0 ? t : `${t.slice(0, cut)}\r\n${t.slice(cut + 1)}`}\r\n`;
    }).join('\r\n');
  }
  function plainText(reel) {
    const out = [reel.title, ''];
    for (const s of reel.scenes) {
      out.push(`[${clock(s.start, '.').slice(3, 8)}] ${s.name}`, ...(s.k === 'kraj' ? [...s.src.map(([who, at, title, url]) => `${[who, at, title].filter(Boolean).join(', ')}\r\n${url}`), s.edition, s.address, s.note] : said(s)), '');
    }
    return out.join('\r\n');
  }

  /* --- drawing plan ------------------------------------------------------------------------------------------------ */
  // „bottom" is where the text of the foot ends: below it Instagram and TikTok put their own buttons and captions.
  const FORMATS = {
    '9x16': { W: 1080, H: 1920, x: 90, w: 900, bar: 180, top: 312, foot: 1600, web: 1722, name: 'Усправно, 9 : 16' },
    '1x1': { W: 1080, H: 1080, x: 64, w: 952, bar: 44, top: 130, foot: 980, web: 1012, name: 'Квадрат, 1 : 1' },
    '16x9': { W: 1920, H: 1080, x: 110, w: 1700, bar: 54, top: 150, foot: 980, web: 1012, name: 'Положено, 16 : 9' },
  };
  const SERIF = '"Source Serif 4", Georgia, serif', SANS = 'Manrope, system-ui, sans-serif';
  const font = { title: (s) => `800 ${s}px ${SERIF}`, text: (s) => `600 ${s}px ${SERIF}`, bold: (s) => `800 ${s}px ${SANS}`, body: (s) => `600 ${s}px ${SANS}` };
  const FONTS = [font.title(40), font.text(40), font.bold(40), font.body(40)];
  const INK = { bg: '#0f2a2b', text: '#eef1df', strong: '#ffffff', accent: '#f1c77f', soft: '#c9d8c9', line: '#54766b', chip: '#1c4440' };
  const DEEP = { ...INK, bg: '#173a37', chip: '#0f2a2b' };
  const PAPER = { bg: '#f4efdf', text: '#1c2b2a', strong: '#0f2a2b', accent: '#9a4a18', soft: '#42584f', line: '#b3b295', chip: '#e6dfc6' };
  const THEME = { uvod: INK, sta: PAPER, ko: INK, datum: DEEP, novac: INK, druga: PAPER, faza: INK, neznamo: PAPER, kraj: DEEP };

  /* „5. марта", „бр. 8" and a short word before its noun stay together at the end of a line. */
  const tie = (text) => String(text).replace(/(\d+\.) (?=[\p{Ll}\d])/gu, '$1\u00a0').replace(/(?<=[ („])([вксуоиаvksuoia]|бр\.|чл\.|br\.|čl\.) /g, '$1\u00a0').replace(/(\d) (?=(?:милион|милијард|хиљад|евр|динар|долар|дан|milion|milijard|hiljad|evr|dinar|dolar|dan))/g, '$1\u00a0');
  function wrap(measure, text, face, w) {
    const out = []; let line = '';
    for (const word of tie(text).split(' ')) { const next = line ? `${line} ${word}` : word; if (line && measure(next, face) > w) { out.push(line); line = word; } else line = next; }
    out.push(line);
    return out;
  }
  // Same number of lines, but no single word alone at the end.
  function even(measure, text, face, w) {
    const lines = wrap(measure, text, face, w); if (lines.length < 2) return lines;
    let lo = w * .55, hi = w; for (let n = 0; n < 7; n += 1) { const mid = (lo + hi) / 2; if (wrap(measure, text, face, mid).length <= lines.length) hi = mid; else lo = mid; }
    return wrap(measure, text, face, hi);
  }

  function layout(scene, format, measure) {
    const F = FORMATS[format], C = THEME[scene.k], items = [], tall = format === '9x16', wide = format === '16x9'; let over = false, order = 0;
    const small = tall ? 44 : wide ? 38 : 34, fit = (text, face, from, to, w, h, ratio, lay = wrap) => {
      for (let s = from; ; s -= 2) {
        const lines = lay(measure, text, face(s), w), step = Math.round(s * ratio);
        const ok = lines.length * step <= h && lines.every((l) => measure(l, face(s)) <= w + 1);
        if (ok || s <= to) { if (!ok) over = true; return { lines, step, size: s, face: face(s), h: lines.length * step }; }
      }
    };
    const put = (p, x, y, fill, more = {}) => { items.push({ k: 'text', lines: p.lines, x, y, step: p.step, size: p.size, face: p.face, fill, o: order++, ...more }); return y + p.h; };
    const one = (text, face, s, w, ratio = 1.3) => fit(text, face, s, Math.min(s, 26), w, Math.round(s * ratio) * 3, ratio);

    if (scene.title) {
      const room0 = F.w - (tall ? 260 : 220), p = fit(scene.title, font.body, tall ? 32 : 28, 24, room0, tall ? 90 : 70, 1.22, even), wide0 = Math.max(...p.lines.map((l) => measure(l, p.face)));
      put(p, F.x + F.w - wide0, F.bar + (tall ? 6 : 4), C.soft, { still: true });
    }

    /* foot, from the bottom up: source, caution, stage. It is there from the first moment of a scene. */
    let low = F.foot; const still = { still: true };
    if (scene.k !== 'kraj') {
      const src = one(scene.source, font.body, tall ? 32 : 28, F.w, 1.3); low -= src.h; put(src, F.x, low, C.soft, still); low -= 14;
    }
    if (scene.note) { const p = one(scene.note, font.body, tall ? 36 : 32, F.w, 1.3); low -= p.h; put(p, F.x, low, C.text, still); low -= 16; }
    if (scene.stage) {
      const p = one(scene.stage, font.bold, tall ? 38 : 34, F.w - 56, 1.28), h = p.h + 26; low -= h;
      items.push({ k: 'box', x: F.x, y: low, w: F.w, h, fill: C.chip, edge: C.accent, still: true }); put(p, F.x + 34, low + 14, C.strong, still); low -= 8;
    }
    order = 0;
    const top = F.top, bottom = low - (tall ? 40 : 24), room = bottom - top, x = F.x, w = F.w;
    const kick = (text, at = top, width = w) => { items.push({ k: 'rule', x, y: at, w: 88, h: 10, fill: C.accent, o: order++ }); return put(one(text, font.bold, tall ? 46 : 38, width, 1.25), x, at + 26, C.accent) + (tall ? 26 : 14); };
    const middle = (from, h, share = .42) => from + Math.max(0, (bottom - from - h) * share);

    if (scene.k === 'uvod') {
      const sub = scene.sub ? one(scene.sub, font.body, tall ? 46 : 38, w, 1.3) : null, gap = sub ? sub.h + 34 : 0;
      const p = fit(scene.head, font.title, tall ? 128 : wide ? 124 : 96, 54, w, room - gap - 50, 1.1, even), y = middle(top, p.h + gap + 50);
      items.push({ k: 'rule', x, y, w: 200, h: 14, fill: C.accent, o: order++ });
      const end = put(p, x, y + 44, C.strong); if (sub) put(sub, x, end + 34, C.soft);
    } else if (scene.k === 'sta') {
      const y = kick(scene.head), p = fit(scene.text, font.text, tall ? 76 : wide ? 72 : 60, small, w, bottom - y, 1.32); put(p, x, middle(y, p.h, .3), C.strong);
    } else if (scene.k === 'druga') {
      let y = kick(scene.head); if (scene.by) y = put(one(scene.by, font.bold, tall ? 42 : 36, w, 1.25), x, y, C.text) + 14;
      const p = fit(scene.text, font.text, tall ? 72 : wide ? 68 : 56, small, w, bottom - y, 1.32); put(p, x, middle(y, p.h, .3), C.strong);
    } else if (scene.k === 'ko' || scene.k === 'neznamo') {
      const y = kick(scene.head), rows = scene.rows, gap = tall ? 40 : 22, more = scene.more ? one(scene.more, font.body, tall ? 36 : 30, w, 1.3) : null, names = scene.k === 'ko';
      const cols = wide && rows.length > 1 && names ? 2 : 1, cw = cols === 2 ? (w - 80) / 2 : w, inner = cw - 40;
      const area = bottom - y - (more ? more.h + 16 : 0);
      let made, h, s = names ? (tall ? 54 : 44) : (tall ? 66 : 54);
      for (; ; s -= 2) {
        made = rows.map((r) => ({ a: r.i ? { lines: even(measure, r.i, font.title(s), inner), step: Math.round(s * 1.16), size: s, face: font.title(s) } : null, b: names ? { lines: wrap(measure, r.t, font.body(Math.round(s * .8)), inner), step: Math.round(s * 1.06), size: Math.round(s * .8), face: font.body(Math.round(s * .8)) } : { lines: wrap(measure, r.t, font.text(s), inner), step: Math.round(s * 1.32), size: s, face: font.text(s) } }));
        made.forEach((m) => { m.h = (m.a ? m.a.lines.length * m.a.step + 4 : 0) + m.b.lines.length * m.b.step; if (m.a) m.a.h = m.a.lines.length * m.a.step; m.b.h = m.b.lines.length * m.b.step; });
        const col = [0, 0]; made.forEach((m, n) => { m.c = cols === 2 ? n % 2 : 0; m.y = col[m.c]; col[m.c] += m.h + gap; }); h = Math.max(...col) - gap;
        const floor = names ? (tall ? 42 : 34) : small;
        const fits = made.every((m) => [m.a, m.b].every((p) => !p || p.lines.every((l) => measure(l, p.face) <= inner + 1)));
        if ((h <= area && fits) || s <= floor) { if (h > area || !fits) over = true; break; }
      }
      const y0 = middle(y, h + (more ? more.h + 16 : 0), .25);
      made.forEach((m) => {
        const mx = x + m.c * (cw + 80), my = y0 + m.y; items.push({ k: 'edge', x: mx, y: my + 4, w: 8, h: m.h - 4, fill: names ? C.accent : C.line, dash: !names, o: order });
        let at = my; if (m.a) at = put(m.a, mx + 40, at, C.strong) + 4; put(m.b, mx + 40, at, names ? C.text : C.strong); order += 1;
      });
      if (more) put(more, x + 40, y0 + h + 16, C.soft);
    } else if (scene.k === 'datum') {
      const left = wide ? 700 : w, big = tall ? (scene.text.length > 230 ? 230 : 330) : wide ? 300 : 170, beside = !tall && !wide, rest = scene.when.rest ? one(scene.when.rest, font.bold, tall ? 64 : 48, beside ? w - big * 2.5 : left, 1.2) : null;
      const axis = tall ? 150 : wide ? 150 : 104, head = big * .82 + (rest && !beside ? rest.h + 10 : 0), textW = wide ? w - left - 90 : w;
      const p = fit(scene.text, font.text, tall ? 66 : wide ? 62 : 48, small, textW, wide ? room : room - head - axis - 30, 1.32);
      const y = wide ? middle(top, head + axis) : middle(top, head + axis + 30 + p.h, .35);
      items.push({ k: 'year', x, y, size: big, face: font.title(big), fill: C.accent, from: scene.line.prevYear, to: scene.when.year, o: order++ });
      if (rest) put(rest, beside ? x + big * 2.5 : x, beside ? y + big * .7 - rest.h : y + big * .82, C.strong);
      items.push({ k: 'axis', x, y: y + head + axis * .42, w: left, size: tall ? 32 : 28, face: font.body(tall ? 32 : 28), fill: C.accent, line: C.line, soft: C.soft, ...scene.line, at: scene.when.at });
      put(p, wide ? x + left + 90 : x, wide ? middle(top, p.h) : y + head + axis + 30, C.strong);
    } else if (scene.k === 'novac') {
      const y = kick(scene.head), fig = scene.figure, long = scene.text.length > 200, colW = wide && scene.text ? 800 : w;
      const sum = fit(scene.sum, font.title, tall ? 150 : wide ? 110 : 100, 54, colW, tall ? (long ? 170 : 340) : wide ? 240 : 120, 1.06, even), kind = one(scene.kind, font.bold, tall ? 44 : 36, colW, 1.25);
      const says = fig ? one(fig.says, font.body, tall ? 36 : 30, colW, 1.3) : null, headH = sum.h + kind.h + 30;
      const p = scene.text ? fit(scene.text, font.text, tall ? 54 : wide ? 56 : 44, small, wide ? w - colW - 100 : w, bottom - y - (wide ? 0 : headH), 1.32) : null;
      const free = Math.min(tall ? 420 : 340, bottom - y - headH - (p && !wide ? p.h + 24 : 0) - (says ? says.h + 14 : 0)); let best = null;
      if (fig) for (let cols = 5; cols <= 30; cols += 1) { const n = Math.ceil(fig.count - 1e-9), rows = Math.ceil(n / cols), c = Math.min((colW + 10) / cols, (free + 10) / rows, 104); if (!best || c > best.c) best = { cols, rows, c, n }; }
      if (best && best.c < 26) best = null;
      const used = headH + (best ? best.rows * best.c + says.h + 14 : 0) + (p && !wide ? p.h + 24 : 0), y0 = middle(y, used, .25);
      let at = put(kind, x, put(sum, x, y0, C.accent) + 4, C.strong) + 26;
      if (best) { items.push({ k: 'grid', x, y: at, cols: best.cols, cell: best.c, n: best.n, count: fig.count, fill: C.accent, line: C.line, o: order++ }); at = put(says, x, at + best.rows * best.c + 6, C.soft) + 24; }
      if (p) put(p, wide ? x + colW + 100 : x, wide ? middle(y, p.h, .3) : at, C.text);
    } else if (scene.k === 'faza') {
      const y = kick(scene.head), on = scene.procs.filter((p) => rung(p));
      const lw = tall ? w : wide ? 800 : 500, tx = tall ? x : x + lw + (wide ? 70 : 30), tw = tall ? w : w - (tx - x);
      const text = scene.text;              // proceedings that have no step on the ladder are named in the stage line below
      if (on.length) {
        const steps = on.some((q) => q[1] === 'pre') ? ['prijava', 'predistraga', 'istraga', 'pre', ...LADDER.slice(3)] : LADDER, n = steps.length;
        const p = fit(text, font.text, tall ? 50 : wide ? 54 : 42, wide || tall ? small : 30, tw, tall ? bottom - y - n * 52 - 24 : bottom - y, 1.32);
        const gap = Math.min(tall ? 92 : 84, (bottom - y - (tall ? p.h + 24 : 0)) / n), size = Math.min(tall ? 44 : wide ? 42 : 33, gap * .62);
        const names = steps.map((z) => scene.words[z]);
        if (names.some((t) => measure(t, font.bold(size)) > lw - 74)) over = true;
        items.push({ k: 'ladder', x, y, gap, size, plain: font.body(size), face: font.bold(size), names, marks: on.map((q) => ({ at: steps.indexOf(q[1]), name: scene.procs.length > 1 ? q[0] : '' })), w: lw, accent: C.accent, line: C.line, soft: C.soft, strong: C.strong, bg: C.bg, o: order++ }); order += 5;
        put(p, tx, tall ? y + gap * n + 24 : middle(y, p.h, .3), C.text);
      } else {
        const label = scene.procs.length ? scene.procs.map((q) => `${q[0] ? `${q[0]}: ` : ''}${q[2]}`).join('. ') : 'Фаза није прегледана';
        const priorOver = over;  // header, source, caution and stage failures are independent
        let a = fit(label, font.title, tall ? 104 : 80, 40, w, (bottom - y) * .5, 1.12, even), p = fit(text, font.text, tall ? 54 : 46, wide || tall ? small : 30, w, bottom - y - a.h - 34, 1.32);
        // Only a failed portrait phase pair may jointly fit; retain the original font floors,
        // text, wrapping rules, gap and all other scene failures. Never shrink an old-green pair.
        if (tall && !priorOver && over) {
          const room = bottom - y, make = (value, face, size, ratio, lay) => {
            const f = face(size), lines = lay(measure, value, f, w), step = Math.round(size * ratio);
            return { lines, step, size, face: f, h: lines.length * step };
          }, fits = (q) => q.lines.every((line) => measure(line, q.face) <= w + 1);
          let joint = null;
          for (let size = a.size; size >= 40 && !joint; size -= 2) {
            const A = make(label, font.title, size, 1.12, even);
            if (A.h > room * .5 || !fits(A)) continue;
            for (let n = 54; n >= small; n -= 2) {
              const P = make(text, font.text, n, 1.32, wrap);
              if (A.h + P.h + 34 <= room && fits(P)) { joint = [A, P]; break; }
            }
          }
          if (joint) { [a, p] = joint; over = priorOver; }
        }
        const y0 = middle(y, a.h + p.h + 34, .3);
        put(p, x, put(a, x, y0, C.strong) + 34, C.text);
      }
    } else if (scene.k === 'kraj') {
      let y = kick(scene.head); const list = publishers(scene.src), s = tall ? 40 : 32;
      const parts = scene.address.split(/(?<=[/?&=-])/), aface = font.bold(tall ? 42 : 34), addr = [''];
      parts.forEach((t) => { if (measure(addr[addr.length - 1] + t, aface) > w) addr.push(t); else addr[addr.length - 1] += t; });
      const web = { lines: addr, step: tall ? 54 : 44, size: tall ? 42 : 34, face: aface, h: addr.length * (tall ? 54 : 44) };
      const ed = one(`${scene.edition}`, font.body, s, w, 1.3), rowsW = w, end = bottom - web.h - ed.h - 40; let shown = 0;
      for (const [who, dates] of list) {
        const extra = dates.length > 2 ? '' : dates.join(' и '), p = one([who, extra].filter(Boolean).join(', '), font.body, s, rowsW, 1.3), rest = list.length - shown - 1;
        if (y + p.h + (rest ? Math.round(s * 1.3) : 0) > end) break;
        y = put(p, x, y, C.text) + 8; shown += 1;
      }
      if (shown < list.length) y = put(one(`+ ${list.length - shown}`, font.body, s, w, 1.3), x, y, C.soft);
      if (!shown || y > end + 1) over = true;
      const y0 = tall ? Math.min(y + 110, bottom - web.h - ed.h - 14) : bottom - web.h - ed.h - 14;
      put(ed, x, y0, C.soft); put(web, x, y0 + ed.h + 14, C.accent, { address: true });
    }
    items.forEach((i) => { if (i.k === 'text' && !i.still && (i.y < top - 1 || i.y + i.step * i.lines.length > bottom + 2)) over = true; });
    if (low < top + 200) over = true;
    return { W: F.W, H: F.H, F, C, items, over, body: [top, bottom] };
  }

  /* --- search: the same rule as on the page of cards --------------------------------------------------------------- */
  const plain = (text, latin) => latin(String(text)).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function find(cases, query, latin) {
    const words = plain(query, latin).split(/[^a-z0-9]+/).filter(Boolean);
    if (words.join('').length < 2) return null;
    const at = (hay, w) => hay.includes(` ${w}`) || hay.includes(`„${w}`) || (w.length > 5 && hay.includes(` ${w.slice(0, -2)}`)), rows = [];
    for (const c of cases) {
      const title = ` ${plain(c.t, latin)}`, rest = ` ${plain([c.u, ...c.m, ...c.w].join(' '), latin)}`;
      if (words.every((w) => at(title, w) || at(rest, w))) rows.push([words.filter((w) => at(title, w)).length, c]);
    }
    return rows.sort((a, b) => b[0] - a[0] || (a[1].i < b[1].i ? -1 : 1)).map((r) => r[1]);
  }
  /* During the election silence: a case about a candidate, and one whose film would pair a candidate with the vote. */
  const held = (row, story, hits) => !!((row && row.x) || (story && (story.x || hits(JSON.stringify(story)))));

  return { HOME, FORMATS, FONTS, LADDER, day, longDay, when, sentences, opening, amount, stageOf, script, said, arrange, sceneAt, srt, plainText, wrap, layout, find, held, publishers, many };
});
