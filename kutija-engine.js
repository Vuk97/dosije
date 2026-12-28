/* „Једна кутија": decides what the reader put in the box. No DOM and no network, nothing is answered here.
   Names are looked up in the index of „Рентген чланка" (rentgen-engine.js), problems with the search of „Ко је
   надлежан" (nadlezni-engine.js). The answers come from the tools themselves; see kutija.js.
   understand(text, {names, problems}) gives readings in order of trust and says which index it still needs. */
(function (root, make) {
  const node = typeof module === 'object' && module.exports;
  const api = make(() => (node ? require('./rentgen-engine.js') : root.RentgenEngine), () => (node ? require('./nadlezni-engine.js') : root.NadlezniEngine));
  if (node) module.exports = api;
  else root.KutijaEngine = api;
}(typeof self === 'undefined' ? this : self, (rentgen, nadlezni) => {
  'use strict';
  const LONG = 260, MAX = 60000;
  const KINDS = {ime: 'име или предмет', pitanje: 'питање', problem: 'проблем који треба пријавити', tekst: 'текст чланка', datum: 'датум', veza: 'адресу странице', fajl: 'документ'};
  const CYR = {а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's'};
  const fold = (text) => String(text || '').toLowerCase().replace(/đ/g, 'dj').replace(/[а-џ]/g, (c) => CYR[c] || c).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  // ---------- address ----------
  function link(text) {
    const m = /^\s*(?:[^\n]{0,160}\s)?((?:https?:\/\/|www\.)[^\s<>"']+)\s*$/i.exec(text);
    if (!m) return null;
    try {
      const u = new URL(/^www\./i.test(m[1]) ? `https://${m[1]}` : m[1]);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
      return {url: u.href, host: u.hostname.replace(/^www\./, ''), path: u.hostname.replace(/^www\.|^m\.|^amp\./, '') + u.pathname.replace(/\/(amp)?\/?$/, ''), document: /\.(pdf|docx?|jpe?g|png)$/i.test(u.pathname)};
    } catch (_) { return null; }
  }

  // ---------- day ----------
  const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septemb', 'oktob', 'novemb', 'decemb'];
  const month = (w) => MONTHS.findIndex((m) => w === m || (w.startsWith(m) && w.length <= m.length + 4) || (w.length === 3 && m.startsWith(w))) + 1;
  function day(text) {
    let y = 0, m = 0, d = 0, whole = true;
    const t = fold(text).replace(/^(?:na dan|dana|dan) /, '').replace(/ (?:godine|godina|god|g)$/, '');
    let p = /^(\d{4}) (\d{1,2}) (\d{1,2})$/.exec(t);
    if (p) [y, m, d] = [+p[1], +p[2], +p[3]];
    else if ((p = /^(\d{1,2}) (\d{1,2}) (\d{4})$/.exec(t))) [d, m, y] = [+p[1], +p[2], +p[3]];
    else if ((p = /^(\d{1,2}) ([a-z]+) (\d{4})$/.exec(t))) [d, m, y] = [+p[1], month(p[2]), +p[3]];
    else if ((p = /^([a-z]+) (\d{4})$/.exec(t))) { [d, m, y] = [1, month(p[1]), +p[2]]; whole = false; } else return null;
    const at = new Date(Date.UTC(y, m - 1, d));
    if (!m || at.getUTCMonth() !== m - 1 || at.getUTCDate() !== d) return null;
    return {iso: at.toISOString().slice(0, 10), whole};
  }

  // ---------- names ----------
  const FILLER = new Set('je i u na za od o sa s se iz da slucaj slucaju slucaja predmet predmetu afera afere aferi aferu gospodin gospodja firma firme firmi kompanija opstina opstine opstini grad grada gradu'.split(' '));
  function near(a, b, most) {      // letters added, dropped, changed or swapped
    if (Math.abs(a.length - b.length) > most) return false;
    let two = [], one = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i += 1) {
      const row = [i];
      for (let j = 1; j <= b.length; j += 1) {
        row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
      }
      two = one; one = row;
    }
    return one[b.length] <= most;
  }
  /* How well the typed words name one record: every typed word must be in the name. */
  function fit(asked, words) {
    const R = rentgen(), left = words.slice();
    let sum = 0, typo = 0, begun = false;
    for (const q of asked) {
      let best = 0, at = -1;
      left.forEach((w, i) => {
        if (!w) return;
        const v = q === w ? 1 : R.same(q, w) || R.sameWord(q, w) ? 0.98 : q.length > 3 && w.startsWith(q) ? 0.8 : q.length > 3 && w.length > 3 && q.length + w.length > 8 && near(q, w, 1) ? 0.6 : 0;
        if (v > best) { best = v; at = i; }
      });
      if (at < 0) return null;
      if (best === 0.6) typo += 1;
      if (best === 0.8) begun = true;
      sum += best; left[at] = '';
    }
    if (typo && typo === asked.length && asked.length > 1) return null;                // two guesses are no name
    return {got: sum / asked.length, part: asked.length / words.length, typo: !!typo, begun, last: !left[left.length - 1]};
  }
  const memo = new WeakMap();
  function catalog(ix) {
    let list = memo.get(ix);
    if (list) return list;
    const R = rentgen(), words = (name) => R.foldWord(name.replace(/([.\d])/g, ' $1 ')).split(/[^a-z0-9]+/).filter(Boolean);
    const plain = (name) => words(name.replace(/\([^)]*\)/g, ' ')).filter((w) => !/^(doo|ad|d|o|a)$/.test(w)), bare = (name) => (/\(([^)]+)\)/.exec(name) || [])[1];
    list = [
      ...ix.data.p.map((p) => ({k: 'a', id: p[0], name: p[1], ways: p[2].map((v) => v[0].split(' ')), twin: p[2][0][1]})),
      ...ix.data.o.map((o) => ({k: 'o', id: o[0], name: o[1], type: o[2], ways: [plain(o[1]), ...(bare(o[1]) ? [words(bare(o[1]))] : []), ...o[3].map((v) => v[0].split(' '))]})),
      ...ix.data.c.map((c) => ({k: 'p', id: c[0], name: c[1], ways: [words(c[1]).filter((w) => w.length > 1), ...c[2].map((v) => v[0].split(' '))]})),
      ...ix.data.m.map((m) => ({k: 'm', id: m[0], name: m[1], ways: [plain(m[1])], town: true})),
    ];
    memo.set(ix, list);
    return list;
  }
  function names(ix, text) {
    const all = fold(text).split(' ').filter(Boolean), some = all.filter((w) => !FILLER.has(w)), asked = some.length ? some : all;
    if (!asked.length || asked.length > 9) return [];
    const wants = /\b(predmet|slucaj|afer)/.test(fold(text)), out = [], given = asked.length === 1 && ix.given.has(asked[0]);
    for (const row of catalog(ix)) {
      let best = null;
      for (const way of row.ways) {
        const f = way.length && fit(asked, way);
        if (!f) continue;
        let score = f.got * (0.62 + 0.38 * Math.min(1, f.part));
        if (row.k === 'a' && asked.length === 1 && way.length > 1) score = f.last ? 0.9 * f.got : 0.3;      // a surname alone, or a given name alone
        if (row.k === 'p') score = f.part === 1 ? f.got : f.got * Math.min(0.8, 0.6 + 0.5 * f.part);
        if (f.typo) score *= asked.length > 1 ? 0.95 : 0.9;
        if (wants && row.k === 'p') score = Math.min(1, score + 0.15);
        if (!best || score > best.score) best = {score, typo: f.typo, begun: f.begun};
      }
      if (best && best.score > 0.45) out.push({k: row.k, id: row.id, name: row.name, type: row.type || '', twin: row.twin || 0, ...best});
    }
    if (given) out.splice(0, out.length, ...out.filter((x) => x.k === 'o' || (!x.begun && x.k !== 'p' && x.score > 0.8) || x.score >= 0.95));      // „Милош“ names nobody
    out.sort((a, b) => b.score - a.score || 'aopm'.indexOf(a.k) - 'aopm'.indexOf(b.k) || a.name.localeCompare(b.name, 'sr'));
    // a misspelled word counts only where nothing is spelled that way
    const exact = out.filter((x) => !x.typo);
    return exact.length ? exact : out;
  }
  /* One name, or several the reader has to choose from. */
  function pick(list) {
    if (!list.length) return null;
    const top = list[0], close = list.filter((x) => top.score - x.score < 0.07);
    return {score: top.score, typo: top.typo, one: close.length === 1, list: close.length === 1 ? list.slice(0, 5) : close.slice(0, 6), more: close.length};
  }

  // ---------- question and problem ----------
  const ASK = /^(?:a |i |pa )?(?:ko|kog|koga|kome|kom|ciji|cija|cije|sta|sto|kad|kada|gde|odakle|kuda|kako|koliko|koliki|kolika|koji|koja|koje|koju|kojim|zasto|zbog cega|dokle|da li|dali|je li|jel|jeli|ima li|jesu li|postoji li|who|what|when|where|how)(?: |$)/;
  const LOOK = /^(?:reci|kazi|objasni|nadji|pokazi|zanima me|spisak|lista|dokle je|docnije|sve o) /;
  // the reader speaks of something that happened to them or that somebody must do
  const TONE = [/\b(?:mi|nam|me|nas|moj\w*|nas\w*|moje) (?:ne |nije |nisu |vec |su |je )?\w+/, /\bne (?:odgovara\w*|rade|radi|resava\w*|daju|da|dolaz\w*|reaguj\w*|postupa\w*|zele|zeli|prima\w*|odnos\w*|cist\w*|iznos\w*|isplat\w*|placa\w*|vide|smem)\b/, /\bni(?:sam|smo) (?:\w+ )?(?:dobi\w*|primi\w*|dobil\w*|zadovolj\w*)/, /\b(?:cute|cuti|odbij\w*|zataska\w*|ucenjuj\w*|maltretir\w*|kasni|kasne)\b/, /\b(?:komsij\w*|sused\w*|zgrad\w* do)\b/];
  const HELP = /\b(?:kome (?:da|se|mogu|treba)|gde (?:da|mogu|se)|kako (?:da|mogu|se)) (?:\w+ ){0,2}(?:prijav\w*|zal\w*|obrat\w*|pis\w*|trazi\w*|podnes\w*|podnos\w*)|\bko je nadlez\w*|\bnadlez\w* za\b|\bprijav(?:im|iti|ljujem)\b|\bza(?:lim|liti) se\b|\bse zal(?:im|iti)\b|\bsta da radim\b|\brok za (?:zalbu|odgovor|resenje)\b/;
  function problem(P, text) {
    const t = fold(text), topic = t.replace(/\b(?:nisam|nismo|nije|nisu|jos|vec|uvek|dobi\w*|primi\w*)\b/g, ' ');       // „нисам добио“ says nothing about the matter
    const found = nadlezni().search(P, topic.trim() ? topic : t), top = found[0];
    const tone = TONE.filter((re) => re.test(t)).length, help = HELP.test(t);
    if (!top) return null;
    const size = t.split(' ').length;
    let score = help ? 0.94 : tone ? (top.sure ? 0.86 : 0.8) + 0.04 * Math.min(2, tone - 1) : top.sure ? (size === 1 ? 0.7 : 0.66) : 0.2;
    if (!help && !top.sure && top.score < 2) score -= 0.25;
    return {score, sure: top.sure, list: found.slice(0, 3).map((r) => r.card), help, tone: !!tone};
  }

  /* have: {names: prepared index of rentgen, problems: index of nadlezni}. The answer names one missing index in `need`. */
  function understand(input, have = {}) {
    const text = String(input || '').normalize('NFC').replace(/\r\n?/g, '\n').slice(0, MAX).trim(), t = fold(text);
    const done = (list, need) => ({text, need: need || '', readings: list.filter((r) => r.score > 0).sort((a, b) => b.score - a.score)});
    if (!t) return done([]);
    const url = link(text);
    if (url) return done([{kind: 'veza', score: 1, link: url}]);
    const size = t.split(' ').length, when = size <= 6 ? day(text) : null;
    if (when) return done([{kind: 'datum', score: 1, day: when}, {kind: 'pitanje', score: 0.2}]);
    const asks = ASK.test(t) || /\?\s*$/.test(text), lines = text.split('\n').filter((l) => l.trim()).length;
    const article = text.length >= LONG || (lines > 2 && size > 25);
    if (article && !(asks && text.length < 500)) return done([{kind: 'tekst', score: text.length > 500 || lines > 2 ? 1 : 0.9}, {kind: 'problem', score: 0.3, ask: true}, {kind: 'pitanje', score: 0.2}]);
    if (/^\d+$/.test(t.replace(/ /g, ''))) return done([{kind: 'pitanje', score: 0.3}]);
    if (!have.names) return done([], 'names');
    const list = asks ? [] : names(have.names, text), who = pick(list);
    const readings = [{kind: 'pitanje', score: asks ? 0.92 : LOOK.test(t) ? 0.9 : size > 3 ? 0.5 : 0.35}];
    if (who) readings.push({kind: 'ime', ...who});
    // a full name needs no second index
    if (who && who.score >= 0.95 && !who.typo && !TONE.some((re) => re.test(t))) return done(readings);
    if (!have.problems) return done(readings, 'problems');
    const p = problem(have.problems, text);
    if (p) readings.push({kind: 'problem', ...p});
    if (p && p.help) readings[0].score = Math.min(readings[0].score, 0.7);             // „Коме да се жалим?“ asks for the body, not for a record
    return done(readings);
  }
  /* The first reading, and the second one when it is nearly as likely: then both are shown in short. */
  function choose(readings) {
    const [a, b] = readings;
    if (!a) return [];
    return b && a.score < 0.95 && a.score - b.score <= 0.12 && b.score >= 0.5 ? [a, b] : [a];
  }
  /* The part of the record that holds one id; scripts/build_kutija.py cuts the parts with the same sum. */
  const PARTS = 64;
  const part = (id) => { let n = 0; for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) % 100003; return n % PARTS; };
  return {KINDS, LONG, PARTS, fold, link, day, names, pick, problem, understand, choose, part, near};
}));
