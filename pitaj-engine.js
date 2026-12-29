/* Питај Досије: deterministic question parser and answer builder over pitaj-data/.
   No AI and no network besides the page's own static index. Runs in the browser and in node.
   A question gets an answer only when every content word was understood; otherwise the reader is
   asked to choose or told plainly that the question cannot be answered. Method: docs/metod/pitaj.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_PITAJ = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* The direct kinds of questions are a file of their own, fetched with the first question and not with the page. */
  const KINDS = typeof module === 'object' && module.exports ? async () => require('./pitaj-vrste.js') : null;
  const NEAREST = typeof module === 'object' && module.exports ? async () => require('./pitaj-zapis.js') : null;
  const STEPS = typeof module === 'object' && module.exports ? async () => require('./pitaj-korak.js') : null;
  const GATE = typeof module === 'object' && module.exports ? async () => require('./pitaj-sigurnost.js') : null;
  const PASSAGES = typeof module === 'object' && module.exports ? async () => require('./pitaj-pasusi.js') : null;
  // ---------- text ----------
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const LAT = ['a', 'b', 'v', 'g', 'd', 'dj', 'e', 'z', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's', 't', 'c', 'u', 'f', 'h', 'c', 'c', 'dz', 's'];
  const MAP = {'č': 'c', 'ć': 'c', 'š': 's', 'ž': 'z', 'đ': 'dj', 'á': 'a', 'é': 'e', 'ö': 'o', 'ü': 'u', 'ó': 'o', 'ş': 's'};
  [...CYR].forEach((c, i) => { MAP[c] = LAT[i]; });
  const foldWord = (text) => [...String(text == null ? '' : text).toLowerCase()].map((c) => MAP[c] || c).join('');
  const words = (text) => foldWord(text).split(/[^a-z0-9]+/).filter(Boolean);

  const ENDINGS = ['ovima', 'evima', 'ijama', 'oga', 'ega', 'omu', 'emu', 'ima', 'ama', 'om', 'em', 'og', 'eg', 'im', 'ih', 'oj', 'a', 'e', 'i', 'o', 'u'];
  const IRREGULAR = {sapc: 'sabac', tuzioc: 'tuzilac', rukovodioc: 'rukovodilac'};
  const formCache = new Map();
  /* Every base a written form may come from: „Вучића" → vucic, „Крушевцу" → krusevac, „Малог" → mal. */
  function forms(word) {
    let set = formCache.get(word);
    if (set) return set;
    set = new Set([word]);
    if (!/^\d+$/.test(word)) for (const end of ENDINGS) {
      const base = word.slice(0, word.length - end.length);
      if (!word.endsWith(end) || base.length < (end.length > 1 ? 3 : 2)) continue;
      set.add(base);
      if (base.length < 3) continue;
      if (/[^aeiou][crnlmk]$/.test(base)) set.add(base.slice(0, -1) + 'a' + base.slice(-1));
      if (end === 'i' && /c$/.test(base)) set.add(base.slice(0, -1) + 'k');
      if (end === 'i' && /z$/.test(base)) set.add(base.slice(0, -1) + 'g');
      if (IRREGULAR[base]) set.add(IRREGULAR[base]);
    }
    formCache.set(word, set);
    return set;
  }
  const baseCache = new Map();
  /* Dictionary side: the word as stored and the same word without its last vowel. */
  function bases(word) {
    let list = baseCache.get(word);
    if (!list) {
      list = [word];
      if (word.length > 2 && /[aeiou]$/.test(word)) list.push(word.slice(0, -1));
      baseCache.set(word, list);
    }
    return list;
  }
  const same = (typed, stored) => !!stored && (typed === stored || bases(stored).some((b) => forms(typed).has(b)));
  /* For ordinary words both sides may be inflected („набавке", „набавкама"). */
  function sameWord(typed, stored) {
    if (same(typed, stored)) return true;
    if (typed.length < 5 || stored.length < 5) return false;
    for (const f of forms(stored)) if (f.length > 3 && forms(typed).has(f)) return true;
    return false;
  }
  /* One letter added, dropped, changed or two neighbours swapped. */
  function oneOff(a, b) {
    if (a === b) return false;
    const d = a.length - b.length;
    if (Math.abs(d) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
    if (d === 0) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return d === 1 ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  const typo = (typed, stored, least = 5) => !!stored && typed.length >= least && stored.length >= least && [...forms(typed)].some((f) => f.length >= least - 1 && f.length >= typed.length - 2 && f[0] === stored[0] && oneOff(f, stored));      // the first letter is never the wrong one: „Ужицу" is not „Ружић"

  /* Spellings that people mix: „Djukic/Dukic", „Vuchich", „Zezel". Used only when nothing matched exactly. */
  const loose = (w) => w.replace(/dj/g, 'd').replace(/ch/g, 'c').replace(/sh/g, 's').replace(/zh/g, 'z').replace(/lj/g, 'l').replace(/nj/g, 'n').replace(/w/g, 'v').replace(/y/g, 'i').replace(/x/g, 'ks').replace(/(.)\1/g, '$1');
  /* „Хркаловићева", „Весићев", „Гашићевим" → surname. */
  const owner = (w) => { const m = /^(.{3,}?)(ev|ov|in)(a|e|i|o|u|og|om|oj|im|ih|oga|ima)?$/.exec(w); return m ? m[1] : ''; };
  const alike = (typed, stored) => stored.length > 3 && typed.length > 3 && ([...forms(typed)].some((f) => f.length > 3 && bases(stored).some((b) => b.length > 3 && loose(f) === loose(b))) || (stored.length > 4 && owner(typed) === stored));

  // ---------- numbers and dates ----------
  const MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const MONTH_LOC = ['јануару', 'фебруару', 'марту', 'априлу', 'мају', 'јуну', 'јулу', 'августу', 'септембру', 'октобру', 'новембру', 'децембру'];
  const MONTH_RE = [/^(januar(a|u|om)?)$/, /^(februar(a|u|om)?)$/, /^(mart(a|u|om)?)$/, /^(april(a|u|om)?)$/, /^(maj(a|u|em)?)$/, /^(jun(i|a|u|om)?)$/, /^(jul(i|a|u|om)?)$/, /^(avgust(a|u|om)?)$/, /^(septemb(ar|er|r|ra|ru|rom))$/, /^(okto(m)?b(ar|er|r|ra|ru|rom))$/, /^(novemb(ar|er|r|ra|ru|rom))$/, /^(decemb(ar|er|r|ra|ru|rom))$/];
  const monthOf = (w) => MONTH_RE.findIndex((re) => re.test(w)) + 1;
  const SHORT_MONTH = {jan: 1, feb: 2, mar: 3, apr: 4, avg: 8, sep: 9, sept: 9, okt: 10, nov: 11, dec: 12};
  const pad = (n) => String(n).padStart(2, '0');
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lo = (d) => { d = String(d); return d.length === 4 ? d + '0101' : d.length === 6 ? d + '01' : d; };
  const hi = (d) => { d = String(d); return d.length === 4 ? d + '1231' : d.length === 6 ? d + pad(lastDay(+d.slice(0, 4), +d.slice(4))) : d; };
  const showDate = (d) => {
    d = String(d || '');
    if (d.length === 4) return `${d}.`;
    if (d.length === 6) return `${MONTHS[+d.slice(4) - 1]} ${d.slice(0, 4)}.`;
    return d.length === 8 ? `${+d.slice(6)}. ${+d.slice(4, 6)}. ${d.slice(0, 4)}.` : '';
  };
  const plainDay = (iso) => String(iso || '').replace(/-/g, '');
  const ONES = {prv: 1, drug: 2, trec: 3, cetvrt: 4, pet: 5, sest: 6, sedm: 7, osm: 8, devet: 9, deset: 10, jedanaest: 11, dvanaest: 12, trinaest: 13, cetrnaest: 14, petnaest: 15, sesnaest: 16, sedamnaest: 17, osamnaest: 18, devetnaest: 19};
  const TENS = {dvadeset: 20, devedeset: 90, osamdeset: 80};
  const ordinal = (w) => { const m = w && /^(.+?)(oj|og|om|a|e|i|u)?$/.exec(w); return m ? m[1] : ''; };

  // ---------- small helpers ----------
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many; };
  const count = (n, one, few, many) => `${number(n)} ${plural(n, one, few, many)}`;
  const number = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const percent = (a, b) => (b ? (100 * a / b).toFixed(1).replace('.', ',') + ' %' : '–');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const cases = (n) => count(n, 'предмет', 'предмета', 'предмета');
  const LEVELS = {c: 'чињеница по извору', n: 'приписани навод', s: 'спорно', z: 'закључак', h: 'сумња', u: 'ниво није посебно уписан'};
  const OUTCOME = {
    UNKNOWN: 'правни исход није утврђен у прегледаним изворима', NOT_APPLICABLE: 'правни исход се не води (запис није кривични предмет)',
    CONVICTED_FINAL: 'правноснажна осуда у предмету', ACQUITTED_FINAL: 'правноснажно ослобађање у предмету',
    DISMISSED: 'поступак обустављен или пријава одбачена',
  };
  const NOT_VERDICT = 'Оптужница, истрага и притвор нису пресуда. Првостепена пресуда није коначна.';
  const STOP = new Set(('u na za se su je i li da a o sa s iz kod koji koja koje kojim kojima kojoj kog koga kome ko sta sto kako bio bila bilo bili bile jeste sve molim te vas me mi '
    + 'reci recite kazi kazite pokazi pokazite prikazi navedi ima imao imala imali imaju neki neka neko nekog godine godini godina godinu taj ta to tog ovaj ova ovo '
    + 'osobe zanima dosije dosijeu srbiji srbije tacno zapravo inace svi koliko ceo cela ikada ikad jos uvek trenutno tada bih biti po od pod bazi cega cemu mu joj njega nju zna znate zna poznato vezi hteo onaj onog onom onoj onu onim onih').split(' '));

  function tokenize(text) {
    const clean = String(text || '').slice(0, 400)
      .replace(/([\p{L}]{2,})-(а|у|е|и|ом|ем|ов|ова|ове|a|u|e|i|om|em|ov|ova|ove)(?![\p{L}])/gu, '$1')
      .replace(/(^|[^\p{L}])\p{Lu}\.(?=\s*\p{Lu}\p{Ll}{2})/gu, '$1 ')      // „Драган Ј. Вучићевић"
      .replace(/(\d)-?(те|тој|ој|те|a|e|te|oj|toj|а|е|ih|их|ta|та)(?![\p{L}])/gu, '$1');
    return [...clean.matchAll(/[\p{L}\d]*\p{L}[\p{L}\d]*|\d+/gu)].map((m) => ({raw: m[0], w: foldWord(m[0]).replace(/^(pot|)predsjed/, '$1predsed').replace(/^gdje$/, 'gde').replace(/^uhicen/, 'uhapsen'), at: m.index, end: m.index + m[0].length, used: false, clean}))
      // „Нови Сад" and „Стари Град" are places, not „now" and „city"
      .map((x, i, all) => { const before = all[i - 1] ? all[i - 1].w : ''; if (/^sad[au]?$/.test(x.w) && /^nov(i|og|om)$/.test(before)) x.w = 'sadom'; if (/^grad[au]?$/.test(x.w) && /^star(i|og|om)$/.test(before)) x.w = 'gradom'; return x; });
  }

  /* Everyday wording brought to the words the reader below knows. Each rule replaces a run of words; the
     original spelling stays in `raw`, so messages still quote what the reader typed. */
  const REWRITE = [
    [[/^(kovid\w*|covid\w*|koron[aeu]|koronavirus\w*)$/], 'pandemije'], [[/^(za|zbog|oko|o)$/, /^(nesto|bilo|ista|icega)$/, /^sta$/], ''], [[/^(za|zbog|oko|o)$/, /^(nesto|ista|icega)$/], ''],
    [[/^(ko|koja|koji)$/, /^je$/, /^(ta |ona )?(zena|osoba|covek|coek|lik)$/, /^(koja|koji|sto)$/, /^je$/], 'ko je'], [[/^(sta|sto)$/, /^je$/, /^(uradi[ol]a?|zgresi[ol]a?|skrivi[ol]a?)$/], ''],
    [[/^nov(i|a|og|om|oj|u|e)$/, /^(minist\w+|direktor\w*|guverner\w*|gradonacelni\w+|povereni\w+)$/], '$2'], [[/^bilo$/, /^(sta|nesto|ista)$/, /^od$/, /^(toga|tog|svega)$/], ''], [[/^(kolko|kolk|kolilko|kolik)$/], 'koliko'], [[/^(jel|jeli|jelda|jl)$/], 'je li'], [[/^je$/, /^l$/], 'je li'], [[/^jesu$/, /^li$/], ''], [[/^dal$/], 'da li'], [[/^dali$/, /^(je|su|se|ima)$/], 'da li $2'], [[/^(jer)$/, /^je$/], 'da li je'],
    [[/^(sta|sto)$/, /^(bi|bese|bejase)$/, /^(na|sa|s)$/], 'sta je $3'], [[/^(sta|sto)$/, /^(bi|bese)$/], 'sta je'], [[/^ste$/, /^sa$/], 'sta je sa'],
    [[/^sef\w*$/, /^drzave$/], 'predsednik republike'], [[/^sef\w*$/, /^vlade$/], 'premijer'], [[/^(sef\w*|minist\w+)$/, /^diplomatije$/], 'ministar spoljnih poslova'], [[/^minist\w+$/, /^inostranih$/, /^poslova$/], 'ministar spoljnih poslova'],
    [[/^(glav\w+|prv\w+)$/, /^(covek\w*|coek|zena|ljud\w*)$/, /^u$/], 'celnik'], [[/^(glav\w+|prv\w+)$/, /^(covek\w*|coek|zena|ljud\w*)$/], 'celnik'],
    [[/^gde$/, /^je$/, /^sve$/, /^(radio|radila)$/], 'funkcije'], [[/^(sta|sto)$/, /^je$/, /^(radio|radila)$/], 'funkcije'], [[/^gde$/, /^(je|sve)$/, /^(radio|radila)$/], 'funkcije'], [[/^(sta|sto)$/, /^je$/, /^sve$/, /^(radio|radila)$/], 'funkcije'],
    [[/^(karijer\w*|biografij\w*|cv|pozicij\w*|polozaji|zaduzenj\w*)$/], 'funkcije'], [[/^cime$/, /^se$/, /^bavi\w*$/], 'ko je'], [[/^(sta|sto)$/, /^radi$/], 'ko je'], [[/^o$/, /^cemu$/, /^se$/, /^radi(lo)?$/], ''], [[/^podign\w*$/, /^optuznic\w*$/], 'optuznica'], [[/^optuznic\w*$/, /^podign\w*$/], 'optuznica'], [[/^na$/, /^slobodi$/], 'zatvoru'],
    [[/^(informacij\w*|info|podac\w*|podatk\w*|podatak|detalj\w*|nesto|vise|interesuje|trazim|ukratko|generalno)$/, /^(o|oko|za|u)$/], ''],
    [[/^(najnovij\w*|poslednj\w*|najskorij\w*|skorasnj\w*|zadnj\w*)$/, /^(dogadjaj\w*|vest\w*|desavanj\w*|promen\w*|razvoj\w*|novost\w*|informacij\w*)$/], 'novosti'], [[/^(sta|sto)$/, /^(ima|je|se)$/, /^(novo|nova|novog)$/], 'novosti'], [[/^najnovij\w*$/, /^(o|oko|iz|za|sa|s)$/], 'novosti'], [[/^(novost|novosti|vest|vesti)$/, /^(o|oko|iz|danas|od)$/], 'novosti'],
  ];
  function rewrite(t, rules = REWRITE) {
    const out = [];
    for (let i = 0; i < t.length;) {
      const rule = rules.find(([re]) => re.every((r, k) => t[i + k] && r.test(t[i + k].w)));
      if (!rule) { out.push(t[i]); i += 1; continue; }
      const run = t.slice(i, i + rule[0].length), to = rule[1].replace(/\$(\d)/g, (_, k) => run[k - 1].w).split(' ').filter(Boolean);
      const raw = run.map((x) => x.raw).join(' ');
      to.forEach((w, k) => out.push(Object.assign({}, run[Math.min(k, run.length - 1)], {w, raw: to.length === run.length ? run[k].raw : raw, at: run[Math.min(k, run.length - 1)].at + (k >= run.length ? (k - run.length + 1) / 16 : 0)})));
      i += run.length;
    }
    return out;
  }

  /* Election silence. While it lasts nobody is shown as a candidate: the case of the vote and every line about a
     candidacy leave the data before the engine reads them, and a question about the vote gets the voting page. */
  const VOTE_CASE = /^Избори за председника/, CANDIDACY = /кандида|председничк\S* избор|избор\S* за председника/i;
  const VOTING = /\bkandid|\bpredsednick\w* (izbor|kampanj|trk)|\bizbor\w* za predsedni|\bza kog\w*\b|\bglasa(m|ti|mo|nje|nja|nju|cu|cemo)\b|\bbirack\w* mest|\bglasack|\bko ce\b|\b(kad|kada) (su|ce) (\w+ )?izbor|\bizborn\w* tisin/;
  const VOTING_PAGE = {text: 'Како се гласа 27. децембра', href: 'izbori-27.html'};
  function withoutCandidates(name, data) {
    const trim = (role) => String(role || '').split(';').map((x) => x.trim()).filter((x) => x && !CANDIDACY.test(x)).join('; ');
    const entities = (rows) => rows.map((row) => (CANDIDACY.test(row[3]) ? Object.assign([...row], {3: trim(row[3]) || 'Јавна личност'}) : row));
    if (name === 'osnova.json' && data.v === 1) return Object.assign({}, data, {c: data.c.filter((row) => !VOTE_CASE.test(row[1])), e: entities(data.e)});
    if (name === 'upiti.json') return Object.assign({}, data, {e: entities(data.e)});
    const pool = (s) => Object.fromEntries(Object.entries(s || {}).filter(([, row]) => !/кандида|kandida/i.test(`${row[0]} ${row[3]}`)));
    if (name === 'profili.json') return Object.assign({}, data, {s: pool(data.s), e: Object.fromEntries(Object.entries(data.e).map(([id, rows]) => [id, rows.filter((e) => !CANDIDACY.test(e[1]))]))});
    if (/^predmeti-/.test(name)) return Object.assign({}, data, {s: pool(data.s), c: Object.fromEntries(Object.entries(data.c).map(([id, body]) => [id, Object.assign({}, body, {ev: body.ev.filter((e) => String(e[0]) < '20260927' || !CANDIDACY.test(e[1])), ul: body.ul.map((r) => (CANDIDACY.test(r) ? trim(r) || 'Јавна личност' : r)), sum: String(body.sum || '').split(/(?<=[.!?])\s+/).filter((x) => !CANDIDACY.test(x)).join(' ')})]))});
    return data;
  }
  /* options.silent: () => Promise<boolean>, true during the election silence and whenever the time is not certain. */
  function createEngine(options) {
    if (!options.silent) return oneEngine(options);
    const seen = new Map(), load = (name) => { if (!seen.has(name)) seen.set(name, Promise.resolve().then(() => options.load(name)).catch((error) => { seen.delete(name); throw error; })); return seen.get(name); };
    const open = oneEngine(Object.assign({}, options, {load, silent: null}));
    const quiet = oneEngine(Object.assign({}, options, {load, silent: null, quiet: true}));
    let now = quiet;
    const pickOne = async () => { now = (await options.silent()) ? quiet : open; return now; };
    return Object.assign({}, open, {bootstrap: async () => { await Promise.all([open.bootstrap(), quiet.bootstrap()]); await pickOne(); },
      init: async () => { await Promise.all([open.init(), quiet.init()]); await pickOne(); return now.info(); },
      ask: async (question, picks) => (await pickOne()).ask(question, picks), follow: async (question, prev) => (await pickOne()).follow(question, prev), suggest: (...args) => now.suggest(...args),
      suggestAsync: async (...args) => (await pickOne()).suggestAsync(...args), info: () => now.info()});
  }
  const isDigest = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const compareKeys = (a, b) => {
    const x = [...a], y = [...b];
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      const diff = x[i].codePointAt(0) - y[i].codePointAt(0);
      if (diff) return diff;
    }
    return x.length - y.length;
  };
  function canonical(value) {
    if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'number' && Number.isSafeInteger(value)) return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') return '{' + Object.keys(value).sort(compareKeys).map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
    throw new Error('Непознат облик индекса');
  }
  async function contentDigest(value) {
    const raw = canonical(value);
    if (typeof module === 'object' && module.exports) return require('node:crypto').createHash('sha256').update(raw, 'utf8').digest('hex');
    if (!globalThis.crypto?.subtle || typeof TextEncoder !== 'function') throw new Error('Провера индекса није доступна');
    return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  const validDay = (x) => x === 0 || typeof x === 'string';
  function validCaseRow(row, entityCount) {
    return Array.isArray(row) && row.length === 12 && typeof row[0] === 'string' && !!row[0] &&
      typeof row[1] === 'string' && !!row[1] && [2, 3, 4, 6, 10].every((i) => typeof row[i] === 'string') && validDay(row[5]) &&
      Array.isArray(row[7]) && row[7].every((e) => Array.isArray(e) && e.length === 2 && validDay(e[0]) && [0, 1].includes(e[1])) &&
      Array.isArray(row[8]) && new Set(row[8]).size === row[8].length && row[8].every((i) => Number.isSafeInteger(i) && i >= 0 && i < entityCount) &&
      Array.isArray(row[9]) && row[9].every((v) => typeof v === 'string') && Number.isSafeInteger(row[11]) && row[11] >= 0;
  }
  function oneEngine(options) {
    const fetchJson = options.load;
    const cache = new Map(), expectedDigests = new Map();
    const pin = (name, digest) => {
      if (!isDigest(digest) || expectedDigests.has(name) && expectedDigests.get(name) !== digest) throw new Error('Непознат облик индекса');
      expectedDigests.set(name, digest);
    };
    const load = (name) => {
      if (!cache.has(name)) cache.set(name, Promise.resolve().then(() => fetchJson(name)).then(async (raw) => {
        if (expectedDigests.has(name) && await contentDigest(raw) !== expectedDigests.get(name)) throw new Error('Део индекса не одговара издању');
        if (caseFiles && /^predmeti-[0-9]+\.json$/.test(name)) {
          const n = +name.slice(9, -5), ids = detailRosters.get(n);
          if (!raw || raw.n !== n || !ids || !raw.c || Object.keys(raw.c).length !== ids.size || Object.keys(raw.c).some((id) => !ids.has(id))) throw new Error('Предмет није учитан');
        }
        if (name === 'mesta.json') {
          if (caseFiles) { if (raw?.v !== 2) throw new Error('Непознат облик индекса места'); return readPlaces(raw); }
          if (raw?.v === 2) throw new Error('Непознат облик индекса места');
        }
        return options.quiet ? withoutCandidates(name, raw) : raw;
      }).catch((error) => { cache.delete(name); throw error; }));
      return cache.get(name);
    };
    async function readPlaces(manifest) {
      if (Object.keys(manifest).sort().join(',') !== 'parts,places,refs,root,v' ||
          !['parts', 'places', 'refs'].every((k) => Number.isSafeInteger(manifest[k]) && manifest[k] >= 0) ||
          manifest.parts > manifest.refs || manifest.places > manifest.refs ||
          (!!manifest.parts !== !!manifest.refs) || (!!manifest.places !== !!manifest.refs) || (manifest.parts ? !isDigest(manifest.root) : manifest.root !== null)) throw new Error('Непознат облик индекса места');
      const out = new Map(); let count = 0, next = manifest.root;
      for (let n = 0; n < manifest.parts; n++) {
        const name = `mesta-${n}.json`; pin(name, next);
        const part = await load(name);
        if (!part || part.n !== n || Object.keys(part).sort().join(',') !== 'n,next,rows' || !Array.isArray(part.rows) || !part.rows.length || (n + 1 < manifest.parts ? !isDigest(part.next) : part.next !== null)) throw new Error('Непознат облик индекса места');
        next = part.next;
        for (const row of part.rows) {
          if (!Array.isArray(row) || row.length !== 3 || typeof row[0] !== 'string' || !row[0] || ![0, 1].includes(row[1]) || typeof row[2] !== 'string' || !caseFiles.has(row[2])) throw new Error('Непознат облик индекса места');
          const [name, role, id] = row;
          if (!out.has(name)) out.set(name, {lists: [[], []], seen: new Set()});
          const group = out.get(name);
          if (group.seen.has(id)) throw new Error('Дупли запис у индексу места');
          group.seen.add(id); group.lists[role].push(id);
          if (++count > manifest.refs) throw new Error('Непознат облик индекса места');
        }
      }
      if (count !== manifest.refs || out.size !== manifest.places) throw new Error('Непознат облик индекса места');
      return Object.fromEntries([...out].map(([name, {lists}]) => [name, options.quiet ? lists.map((ids) => ids.filter((id) => visibleCaseIds.has(id))) : lists]));
    }
    let D = null, opening = null; // complete lazy query index
    let caseFiles = null, detailRosters = null, visibleCaseIds = null; // raw exact cases/shards, null for legacy v1
    let entities = [];       // {id,name,kind,role,n:[words],aliases:[[words]]}
    let caseList = [];
    let offices = [];
    let given = new Set(), firstNames = given, placeWords = new Set(), surnames = new Set();
    const base = options.site || 'index.html';

    async function bootstrap() {
      const header = await load('osnova.json');
      if (!header || ![1, 2].includes(header.v)) throw new Error('Непознат облик индекса');
      if (header.v === 2) {
        if (Object.keys(header).sort().join(',') !== 'edition,querySHA256,snapshot,v') throw new Error('Непознат облик индекса');
        pin('upiti.json', header.querySHA256);
      }
      return header;
    }
    async function init() {
      if (D) return D;
      if (!opening) opening = initialize().catch((error) => { opening = null; throw error; });
      return opening;
    }
    async function initialize() {
      const header = await bootstrap();
      let data = header, routes = null, rosters = null;
      if (header.v === 2) {
        const index = await load('upiti.json');
        if (!index || index.v !== 1 || index.edition !== header.edition || index.snapshot !== header.snapshot || !Array.isArray(index.e) ||
            !['catalogs', 'caseCount', 'detailShards'].every((k) => Number.isSafeInteger(index[k]) && index[k] >= 0) ||
            index.catalogs > index.caseCount || index.detailShards > index.caseCount ||
            (!!index.catalogs !== !!index.caseCount) || (!!index.detailShards !== !!index.caseCount) || (index.catalogs ? !isDigest(index.catalogRoot) : index.catalogRoot !== null) || !isDigest(index.placesSHA256)) throw new Error('Непознат облик индекса');
        const rows = []; let rawCount = 0, next = index.catalogRoot; routes = new Map(); rosters = new Map();
        pin('mesta.json', index.placesSHA256);
        for (let n = 0; n < index.catalogs; n++) {
          const name = `case-catalog-${n}.json`; pin(name, next);
          const part = await load(name);
          if (!part || part.n !== n || Object.keys(part).sort().join(',') !== 'n,next,rows' ||
              !Array.isArray(part.rows) || !part.rows.length || (n + 1 < index.catalogs ? !isDigest(part.next) : part.next !== null)) throw new Error('Непознат облик индекса');
          next = part.next; rawCount += part.rows.length;
          if (rawCount > index.caseCount) throw new Error('Непознат облик индекса');
          for (const item of part.rows) {
            if (!Array.isArray(item) || item.length !== 3 || !validCaseRow(item[0], index.e.length) || routes.has(item[0][0]) || !Number.isSafeInteger(item[1]) || item[1] < 0 || item[1] >= index.detailShards || !isDigest(item[2])) throw new Error('Непознат облик индекса');
            const [row, n, digest] = item;
            pin(`predmeti-${n}.json`, digest);
            routes.set(row[0], n);
            if (!rosters.has(n)) rosters.set(n, new Set());
            rosters.get(n).add(row[0]);
            if (!options.quiet || !VOTE_CASE.test(row[1])) rows.push(row);
          }
        }
        if (rawCount !== index.caseCount || rosters.size !== index.detailShards) throw new Error('Непознат облик индекса');
        const {catalogs, caseCount, detailShards, catalogRoot, placesSHA256, ...rest} = index;
        data = {...rest, c: rows};
      }
      caseFiles = routes; detailRosters = rosters; visibleCaseIds = new Set(data.c.map((row) => row[0]));
      entities = data.e.map((row, i) => {
        const [id, name, kind, role, aliases] = row;
        const legal = /(^|\s)(д\.?\s?о\.?\s?о\.?|а\.?\s?д\.?|ј\.?\s?п\.?|a\.?\s?d\.?|d\.?\s?o\.?\s?o\.?)(?=[\s,]|$)/i;
        const plain = name.replace(/\([^)]*\)/g, ' ').replace(/[„“”"«»]/g, ' ').trim();
        const short = kind === 'p' ? plain : plain.replace(legal, ' ');
        const skip = /^(doo|ad|jp|jkp|ood|ltd|llc|inc|corp|limited|d|o)$/;
        const main = words(short.replace(/,.*$/, '')).filter((w) => !skip.test(w));
        const list = [];
        if (kind !== 'p') {
          list.push(main);
          const cut = legal.exec(plain);
          if (cut && cut.index > 2) list.push(words(plain.slice(0, cut.index)));      // „Инкоп д.о.о. Ћуприја" is also „Инкоп"
          for (const m of name.matchAll(/\(([^)]{2,14})\)/g)) list.push(words(m[1]));
          const noCountry = main.join(' ').replace(/ (republike srbije|srbije|srbija|beograd|a d|d o o)$/, '').split(' ');
          if (noCountry.length !== main.length && noCountry.length > 1) list.push(noCountry);
        }
        for (const a of aliases) list.push(words(a));
        return {i, id, name, kind, role, n: words(short).filter((w) => w.length > 1), aliases: list.filter((a) => a.length && a.join('').length > 1)};
      });
      given = new Set([...(data.given || '').split(' '), ...entities.filter((e) => e.kind === 'p' && e.n.length > 1).map((e) => e.n[0])]);
      firstNames = given;
      placeWords = new Set(data.places.flatMap((p) => words(p[1])).filter((w) => w.length > 3));
      surnames = new Set(entities.filter((e) => e.kind === 'p' && e.n.length > 1).map((e) => e.n[e.n.length - 1]).filter((w) => w.length > 3 && w !== 'kralj'));
      const towns = new Set(data.places.map((p) => words(p[1])).filter((n) => n.length === 1).map((n) => n[0]));
      surnames.forEach((w) => { if (!towns.has(w)) placeWords.delete(w); });      // „Мали" is a surname first, then Мали Зворник
      caseList = data.c.map((row, i) => {
        const [id, title, subtitle, category, status, asOf, outcome, events, who, aliases, rare = '', requests = 0] = row, people = who.map((n) => [n]);      // the recorded roles come with the case file
        // names inside the title („Јадар", „ПИО", „Беч") and the short head before a colon identify a case; common words do not
        const head = title.split(':'), named = [...title.matchAll(/(^|[^\p{L}])(\p{Lu}[\p{L}\d]+)/gu)].filter((m) => m.index > 0 || (head.length > 1 && words(head[0]).length <= 3) || /^(\p{Lu}{2}|[A-Z])/u.test(m[2])).flatMap((m) => words(m[2]));
        return {i, rare: rare.split(' ').filter(Boolean), requests, proper: new Set([...aliases.flatMap(words), ...named, ...(head.length > 1 && words(head[0]).length <= 3 ? words(head[0]) : [])].filter((w) => w.length > 2 && !STOP.has(w))), id, title, subtitle, category, status, asOf, outcome, events, people, aliases: [words(title), ...aliases.map(words)],
          vocab: [...new Set([...words(title), ...aliases.flatMap(words)])],
          wide: [...new Set([...words(subtitle), ...words(category), ...people.flatMap(([n]) => words(entities[n].name))])]};
      });
      offices = data.offices.map(([key, label, w, kind, one, rows]) => ({key, label, w: w.split(' '), kind, one, rows}));
      D = data;
      return D;
    }

    // ---------- links and sources ----------
    const caseHref = (id, pos) => `${base}#/slucaj/${encodeURIComponent(id)}${pos == null ? '' : `?dogadjaj=${pos}`}`;
    const actorHref = (e) => `${base}#/${e.kind === 'p' ? 'osoba' : 'subjekt'}/${encodeURIComponent(e.id)}`;
    const askHref = (c) => `trazi.html?predmet=${encodeURIComponent(c.id)}`;
    const joinHref = (c, list) => (c ? `sklopi.html?predmet=${encodeURIComponent(c.id)}` : `sklopi.html?s=${list.map((e) => `a.${encodeURIComponent(e.id)}`).join(',')}`);
    const caseActions = (c) => [...(c.requests ? [{text: `Затражи документ (${count(c.requests, 'спреман захтев', 'спремна захтева', 'спремних захтева')})`, href: askHref(c)}] : []), {text: 'Склопи досије', href: joinHref(c)}];
    const actorActions = (list) => [{text: list.length > 1 ? 'Склопи досије о њима' : 'Склопи досије', href: joinHref(null, list)}];
    const registerHref = (n) => `${base}#/registar-imovine/person/${n}`;
    const source = (row) => ({title: row[0] || 'Извор', publisher: row[1] || '', date: row[2] ? showDate(plainDay(row[2])) : '', url: /^https?:\/\/[^\s"'<>]+$/.test(row[3] || '') ? row[3] : ''});
    const pick = (pool, ids) => (ids || []).filter((id) => pool[id]).map((id) => source(pool[id]));
    const mirror = (n, slug, name) => ({title: `Имовина и функције: ${name}`, publisher: 'Imovina funkcionera (огледало регистра Агенције)', date: showDate(plainDay(D.snapshot)),
      url: `https://imovina-funkcionera.online/funkcioner/${n}-${slug || words(name.replace(/\([^)]*\)/g, ' ')).join('-')}`});

    // ---------- question state ----------
    /* „Шеф БИА", „ко води Звездару", „први човек Србијагаса": which office is meant depends on what follows. */
    function leads(t) {
      const i = t.findIndex((x, k) => /^(sef(a|u|om|ica|ice)?|celni\w+|lider\w*|vodj[aeiu]|vodi|vodio|vodila|rukovodi\w*|upravlja\w*|celu)$/.test(x.w) || (/^vlasti$/.test(x.w) && k > 0 && t[k - 1].w === 'na'));
      if (i < 0) return t;
      const rest = t.slice(i + 1).filter((x) => !STOP.has(x.w) && !/^\d/.test(x.w) && !monthOf(x.w) && !/^(grad\w*|opstin\w*|danas|sada?)$/.test(x.w));
      if (!rest.length || rest.some((x) => Object.values(TITLES).some((re) => re.test(x.w)) || /^(ministarstv|skupstin|vlad)/.test(x.w))) return t;
      const fits = (o) => rest.every((x) => o.w.some((w) => sameWord(x.w, w)));
      const heads = offices.filter((o) => o.kind === 'h' && o.one && fits(o));
      const whole = (kind) => offices.filter((o) => o.kind === kind && fits(o) && o.w.every((w) => rest.some((x) => sameWord(x.w, w))));
      const g = whole('g'), m = whole('o');
      const to = heads.length === 1 ? (/^guverner/.test(heads[0].w[0]) ? 'guverner' : heads[0].w[0]) : heads.length ? '' : g.length ? 'gradonacelnik' : m.length ? 'predsednik opstine' : '';
      if (!to || !Object.values(TITLES).some((re) => re.test(to.split(' ')[0]))) return t;
      const past = /^(vodio|vodila|rukovodio|rukovodila|upravljao|upravljala)$/.test(t[i].w);
      const from = i && /^(celu|vlasti)$/.test(t[i].w) && t[i - 1].w === 'na' ? i - 1 : i;
      if (/^grad\w*$/.test(t[i + 1]?.w || '')) t = t.filter((_, k) => k !== i + 1);
      const add = [...(past ? ['bio'] : []), ...to.split(' ')].map((w, k) => Object.assign({}, t[i], {w, at: t[i].at + k / 16}));
      return [...t.slice(0, from), ...add, ...t.slice(i + 1)];
    }
    function start(question, picks) {
      const t = tokenize(question);
      return {q: String(question || '').trim(), t: leads(rewrite(t)), picks: picks || {}, how: [], notes: []};
    }
    const free = (s) => s.t.filter((x) => !x.used);
    const content = (s) => s.t.filter((x) => !x.used && !STOP.has(x.w));
    const eat = (list) => list.forEach((x) => { x.used = true; });
    const has = (s, re) => s.t.some((x) => re.test(x.w));
    const eatRe = (s, re) => { let n = 0; s.t.forEach((x) => { if (!x.used && re.test(x.w)) { x.used = true; n += 1; } }); return n; };
    const quoted = (list) => [...new Set(list.map((x) => `„${x.raw}"`))].join(', ');
    const phrase = (s) => s.t.map((x) => x.w).join(' ');

    function readTime(s) {
      const t = s.t, points = [], today = plainDay(D.edition), year = +today.slice(0, 4);
      const isYear = (x) => x && /^(19|20)\d\d$/.test(x.w) && +x.w >= 1990 && +x.w <= 2035;
      const spelled = (i) => {
        // „две хиљаде деветнаесте", „хиљаду деветсто деведесет девете"
        let at = i, n = 0;
        if (/^dvehiljade$/.test(t[at]?.w)) { n = 2000; at += 1; } else if (/^(dve|dvije)$/.test(t[at]?.w) && /^(hiljade|iljade|hiljada)$/.test(t[at + 1]?.w)) { n = 2000; at += 2; } else if (/^(hiljadu|hiljade)$/.test(t[at]?.w) && /^(devetsto|devetstote)$/.test(t[at + 1]?.w)) { n = 1900; at += 2; }
        if (!n) return null;
        const ten = ordinal(t[at]?.w), one = ordinal(t[at + 1]?.w);
        if (TENS[ten] && ONES[one] < 10) return {len: at + 2 - i, y: n + TENS[ten] + ONES[one]};
        if (TENS[ten]) return {len: at + 1 - i, y: n + TENS[ten]};
        if (ONES[ten]) return {len: at + 1 - i, y: n + ONES[ten]};
        return n === 2000 ? {len: at - i, y: 2000} : null;
      };
      const yearAt = (i) => (isYear(t[i]) ? {len: 1, y: +t[i].w} : spelled(i));
      for (let i = 0; i < t.length; i += 1) {
        if (t[i].used) continue;
        const num = /^\d{1,2}$/.test(t[i].w) ? +t[i].w : 0;
        const m = monthOf(t[i].w);
        let hit = null;
        if (isYear(t[i]) && /^\d\d$/.test(t[i + 1]?.w) && /^\d\d$/.test(t[i + 2]?.w) && +t[i + 1].w <= 12 && s.t[0].clean.slice(t[i].end, t[i + 1].at) === '-') hit = {len: 3, d: t[i].w + t[i + 1].w + t[i + 2].w};
        else if (num && monthOf(t[i + 1]?.w || '') && yearAt(i + 2)) { const y = yearAt(i + 2); hit = {len: 2 + y.len, d: `${y.y}${pad(monthOf(t[i + 1].w))}${pad(num)}`}; }
        else if (num && monthOf(t[i + 1]?.w || '') && /^\d\d$/.test(t[i + 2]?.w || '') && +t[i + 2].w >= 10 && +t[i + 2].w <= 27) hit = {len: 3, d: `20${t[i + 2].w}${pad(monthOf(t[i + 1].w))}${pad(num)}`};
        else if (num && num <= 31 && /^\d{1,2}$/.test(t[i + 1]?.w) && +t[i + 1].w <= 12 && /^\d\d$/.test(t[i + 2]?.w || '') && +t[i + 2].w <= 27 && /^[.\/-]\s*\d{1,2}[.\/-]\s*$/.test(s.t[0].clean.slice(t[i].end, t[i + 2].at))) hit = {len: 3, d: `20${t[i + 2].w}${pad(t[i + 1].w)}${pad(num)}`};
        else if (num && num <= 12 && isYear(t[i + 1]) && /^\s*[.\/-]\s*$/.test(s.t[0].clean.slice(t[i].end, t[i + 1].at))) hit = {len: 2, d: `${t[i + 1].w}${pad(num)}`};
        else if (isYear(t[i]) && /^(0\d|1[0-2])$/.test(t[i + 1]?.w || '') && /^[-\/]$/.test(s.t[0].clean.slice(t[i].end, t[i + 1].at))) hit = {len: 2, d: `${t[i].w}${t[i + 1].w}`};
        else if (SHORT_MONTH[t[i].w] && yearAt(i + 1)) { const y = yearAt(i + 1); hit = {len: 1 + y.len, d: `${y.y}${pad(SHORT_MONTH[t[i].w])}`}; }
        else if (num && /^\d{1,2}$/.test(t[i + 1]?.w) && +t[i + 1].w <= 12 && isYear(t[i + 2])) hit = {len: 3, d: `${t[i + 2].w}${pad(t[i + 1].w)}${pad(num)}`};
        else if (m && yearAt(i + 1)) { const y = yearAt(i + 1); hit = {len: 1 + y.len, d: `${y.y}${pad(m)}`}; }
        // „у марту 19": the year in two digits, unless the number counts something („у марту 19 људи")
        else if ((m || SHORT_MONTH[t[i].w]) && /^\d\d$/.test(t[i + 1]?.w || '') && +t[i + 1].w >= 10 && +t[i + 1].w <= year % 100 && !/^\s*[.%]\s*\S/.test(s.t[0].clean.slice(t[i + 1].end)) && !/^(ljud|osob|radni|put|mili|evr|din|dan|firm|kuc|stan|zen|muskar|dec|poslani|opstin|novinar|student|policaj|posto|procen|hiljad|sat|cas|minut|predmet|clan)/.test(t[i + 2]?.w || '')) hit = {len: 2, d: `20${t[i + 1].w}${pad(m || SHORT_MONTH[t[i].w])}`};
        else if (m && /^(ove|prosle|prethodne)$/.test(t[i + 1]?.w) && /^godin/.test(t[i + 2]?.w || '')) hit = {len: 3, d: `${t[i + 1].w === 'ove' ? year : year - 1}${pad(m)}`};
        else if (yearAt(i)) { const y = yearAt(i); hit = {len: y.len, d: String(y.y)}; }
        else if (m && i && /^(u|tokom)$/.test(t[i - 1].w) && /u$/.test(t[i].w)) { t[i].used = true; s.monthOnly = m; continue; }
        if (!hit) continue;
        if (hit.d.length === 8 && (+hit.d.slice(6) < 1 || +hit.d.slice(6) > lastDay(+hit.d.slice(0, 4), +hit.d.slice(4, 6)))) continue;
        points.push({d: hit.d, i, len: hit.len, before: t[i - 1]?.w || ''});
        i += hit.len - 1;
      }
      const markPoint = (p) => eat(t.slice(p.i, p.i + p.len));
      const near = (p) => t[p.i - 1];
      let time = null;
      if (points.length >= 2) {
        const [a, b] = points, mid = t.slice(a.i + a.len, b.i).map((x) => x.w).filter((w) => !/^godin/.test(w));
        const gap = s.t[0].clean.slice(t[a.i + a.len - 1].end, t[b.i].at).trim();
        const ranged = (/^(od|izmedju)$/.test(a.before) && /^(do|i)$/.test(mid.join(' '))) || /^[-–—]$/.test(gap) || (mid.join(' ') === 'do');
        if (ranged && points.length === 2 && lo(a.d) <= hi(b.d)) {
          time = {a: lo(a.d), b: hi(b.d), text: `од ${showDate(a.d)} до ${showDate(b.d)}`, range: true};
          markPoint(a); markPoint(b);
          t.slice(Math.max(0, a.i - 1), b.i + b.len).forEach((x) => { if (/^(od|do|i|izmedju|godin.*)$/.test(x.w)) x.used = true; });
        } else s.manyDates = true;
      } else if (points.length) {
        const p = points[0], prev = near(p)?.w;
        markPoint(p);
        if (p.d.length === 8 && prev === 'do' && /^\d{1,2}$/.test(t[p.i - 2]?.w || '') && t[p.i - 3]?.w === 'od') {
          const from = p.d.slice(0, 6) + pad(+t[p.i - 2].w);
          eat(t.slice(p.i - 3, p.i));
          time = {a: from, b: p.d, text: `од ${showDate(from)} до ${showDate(p.d)}`, range: true};
        } else if (prev === 'od' || (prev === 'posle' && p.d.length === 4) || prev === 'nakon') { near(p).used = true; time = {a: prev === 'od' ? lo(p.d) : String(+hi(p.d) + 1), b: today, text: `${prev === 'od' ? 'од' : 'после'} ${showDate(p.d)}`, range: true}; }
        else if (prev === 'do' || (prev === 'pre' && p.d.length <= 8)) { near(p).used = true; time = {a: '19000101', b: prev === 'do' ? hi(p.d) : String(+lo(p.d) - 1), text: `${prev === 'do' ? 'до' : 'пре'} ${showDate(p.d)}`, range: true}; }
        else if (p.d.length < 8 && /^(krajem|kraju|kraj|pocetkom|pocetku|pocetak|sredinom|sredini)$/.test(prev || '')) {
          near(p).used = true;
          const part = prev[0] === 'k' ? 2 : prev[0] === 'p' ? 0 : 1, y = p.d.slice(0, 4), m = p.d.slice(4);
          const [a, b] = m ? [[`${p.d}01`, `${p.d}10`], [`${p.d}11`, `${p.d}20`], [`${p.d}21`, hi(p.d)]][part] : [[`${y}0101`, `${y}0331`], [`${y}0501`, `${y}0831`], [`${y}1001`, `${y}1231`]][part];
          const label = ['почетак', 'средина', 'крај'][part];
          time = {a, b, text: `${label} ${m ? `месеца, ${MONTHS[+m - 1]} ${y}.` : `${y}.`} (узето од ${showDate(a)} до ${showDate(b)})`, range: true};
        } else if (p.d.length === 4 && /^(leti|leto|letu|zimi|prolece|prolecu|proleca|leta|jesen|jeseni)$/.test(prev || '') && !/^zim/.test(prev)) {
          near(p).used = true;
          const [a, b, label] = /^pro/.test(prev) ? ['0301', '0531', 'пролеће'] : /^jes/.test(prev) ? ['0901', '1130', 'јесен'] : ['0601', '0831', 'лето'];
          time = {a: p.d + a, b: p.d + b, text: `${label} ${p.d}. (${showDate(p.d + a)} – ${showDate(p.d + b)})`, range: true};
        } else time = {a: lo(p.d), b: hi(p.d), d: p.d, text: p.d.length === 6 ? `${MONTHS[+p.d.slice(4) - 1]} ${p.d.slice(0, 4)}.` : showDate(p.d)};
      } else {
        const text = ` ${phrase(s)} `;
        const rel = (re, value, label, exact) => { if (!time && re.test(text)) { time = {a: lo(value), b: hi(value), d: value, text: label, now: exact}; eatRe(s, /^(danas|sada|sad|trenutn.*|sadasnj.*|aktueln.*|ove|ovog|prosle|proslog|prethodne|godine|godini|meseca|mesecu|ovom|proslom|dana)$/); } };
        const m = +today.slice(4, 6), py = m === 1 ? year - 1 : year, pm = m === 1 ? 12 : m - 1;
        rel(/ (ove|ovoj) godin/, String(year), `ова година (${year}.)`);
        rel(/ (prosle|prethodne|prosloj) godin/, String(year - 1), `прошла година (${year - 1}.)`);
        rel(/ (ovog|ovom) mesec/, `${year}${pad(m)}`, `овај месец (${MONTHS[m - 1]} ${year}.)`);
        rel(/ (proslog|proslom) mesec/, `${py}${pad(pm)}`, `прошли месец (${MONTHS[pm - 1]} ${py}.)`);
        const back = (n) => { const d = new Date(Date.UTC(year, m - 1, +today.slice(6) - n)); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`; };
        const span = (re, days, label, words2) => { const hit = !time && re.exec(text); if (!hit) return; const n = typeof days === 'function' ? days(hit) : days; time = {a: back(n), b: today, text: label(hit, back(n)), range: true}; eatRe(s, words2); };
        const RECENT = /^(poslednj\w*|zadnj\w*|proteklih|proslih|prosle|ove|nedelj\w*|dan|dana|mesec\w*|\d{1,2}|nekoliko|par)$/;
        span(/ (poslednjih|zadnjih|proteklih|proslih) (\d{1,2}) (dan\w*|nedelj\w*|mesec\w*)/, (h) => Math.min(3650, +h[2] * (/^d/.test(h[3]) ? 1 : /^n/.test(h[3]) ? 7 : 30)), (h, a) => `последњих ${h[2]} ${/^d/.test(h[3]) ? 'дана' : /^n/.test(h[3]) ? 'недеља' : 'месеци'} до издања (од ${showDate(a)})`, RECENT);
        span(/ (poslednjih|zadnjih|proteklih) (mesec dana|nekoliko dana|par dana|nedelju dana) | (prosle|ove) nedelje /, (h) => (/mesec/.test(h[0]) ? 30 : /nedelj/.test(h[0]) ? 7 : 7), (h, a) => `од ${showDate(a)} до дана издања (${showDate(today)})`, RECENT);
        if (!time && / (juce|jucer) /.test(text)) { time = {a: back(1), b: back(1), d: back(1), text: `дан пре издања (${showDate(back(1))})`}; eatRe(s, /^juce\w*$/); }
        if (!s.media) rel(/ (danas|sada|sad|trenutn\w*|sadasnj\w*|aktueln\w*) /, today, `дан издања (${showDate(today)})`, true);
      }
      if (!time) time = landmark(s);
      s.time = time;
      if (time) { eatRe(s, /^(godin[aeiu]|god|g|tokom|mesec[aiu]?)$/); if (!time.now) eatRe(s, /^(danas)$/); }
      return time;
    }

    /* „Кад је пала надстрешница", „у време атентата на Ђинђића": a day only when that case has it on record. */
    const LANDMARKS = [
      [/ (kad|kada|tokom|vreme|trenutku|dan|dana|pada|padu|posle|nakon|pre) (\w+ ){0,3}(pal[aeo]|srusi\w*|pada|padu|rusenj\w*) (\w+ )?nadstresnic\w*/, 'novi-sad-station-canopy-collapse', '20241101', 'пад надстрешнице', /^(kad|kada|tokom|vreme|trenutku|dan|dana|je|se|pal[aeo]|srusi\w*|pad|pada|padu|rusenj\w*|nadstresnic\w*|posle|nakon|pre)$/],
      [/ (kad|kada|tokom|vreme|trenutku|dan|dana|posle|nakon|pre) (\w+ ){0,3}(ubijen|ubistv\w*|atentat\w*) (\w+ ){0,2}djindjic\w*/, 'djindjic-assassination-zemun-group', '20030312', 'убиство Зорана Ђинђића', /^(kad|kada|tokom|vreme|trenutku|dan|dana|je|na|ubijen|ubistv\w*|atentat\w*|zoran\w*|djindjic\w*|premijer\w*|posle|nakon|pre)$/],
    ];
    function landmark(s) {
      const text = ` ${phrase(s)} `;
      if (!/^ (\w+ )?(ko|koji|koja) /.test(text) && !Object.values(TITLES).some((re) => has(s, re))) return null;
      for (const [re, id, d, label, used] of LANDMARKS) {
        const m = re.exec(text), c = m && caseList.find((x) => x.id === id);
        if (!c || !c.events.some(([x]) => String(x) === d)) continue;
        const i = text.slice(0, m.index).trim().split(' ').filter(Boolean).length;
        s.t.slice(i).forEach((x) => { if (used.test(x.w) || /^(u|za)$/.test(x.w)) x.used = true; });
        if (/^(posle|nakon)$/.test(m[1])) return {a: String(+d + 1), b: plainDay(D.edition), text: `после ${showDate(d)} (${label})`, range: true};
        if (m[1] === 'pre') return {a: '19000101', b: String(+d - 1), text: `пре ${showDate(d)} (${label})`, range: true};
        return {a: d, b: d, d, text: `${showDate(d)} (${label})`};
      }
      return null;
    }

    // ---------- finding people, organisations and cases ----------
    const actorsById = () => { const m = new Map(entities.map((e) => [e.id, e])); return m; };
    function matchName(parts, name) {
      // every typed word is a different word of the name
      const left = [...name];
      let exact = true;
      for (const p of parts) {
        let k = left.findIndex((n) => n === p.w);
        if (k < 0) { k = left.findIndex((n) => same(p.w, n)); exact = false; }
        if (k < 0) return 0;
        left.splice(k, 1);
      }
      return exact ? 2 : 1;
    }
    const best = (list) => { const top = Math.max(0, ...list.map((x) => x.q)); return list.filter((x) => x.q === top).map((x) => x.e); };

    /* „Милан Стаматовић" is not the member of parliament Стаматовић: a surname alone counts only when no given name stands by it. */
    function besideFirstName(t, i) {
      return [t[i - 1], t[i + 1]].some((x) => x && !x.used && !STOP.has(x.w) && x.w.length > 2 && !/^\d/.test(x.w) && !CASE_WORDS.test(x.w)
        && !placeWords.has(x.w) && ([...forms(x.w)].some((f) => given.has(f)) || entities.some((e) => e.kind === 'p' && e.n.length > 1 && same(x.w, e.n[0]))));
    }
    /* „Мали Зворник", „Стари Град": two words of one place name, not a surname. */
    function besidePlace(t, i) {
      return D.places.some((p) => { const n = words(p[1]).filter((w) => !/^(gradska|opstina)$/.test(w)); return n.length > 1 && n.some((w, k) => same(t[i].w, w) && ((t[i + 1] && n[k + 1] && same(t[i + 1].w, n[k + 1])) || (t[i - 1] && n[k - 1] && same(t[i - 1].w, n[k - 1])))); });
    }
    const isTown = (w) => D.places.some((p) => words(p[1]).some((v) => v.length > 3 && !surnames.has(v) && sameWord(w, v)));
    const inTown = (t, i) => /^(u|iz)$/.test(t[i - 1]?.w || '') && [...forms(t[i].w)].some((f) => placeWords.has(f) || D.places.some((p) => words(p[1]).length === 1 && words(p[1])[0] === f));      // „у Лесковцу" is a town
    /* Curated actors in the unused words, longest match first. */
    /* An unidentified participant known only by a nickname („Долар") is never the reading of a sum or of a misspelt word. */
    const NAMELESS = (e) => /неидентификован|псеудоним/i.test(`${e.name} ${e.role}`);
    function findActors(s, {people = true, others = true} = {}) {
      const found = [];
      const t = s.t, sum = t.some((x) => /^(milion\w*|milijard\w*|hiljad\w*|koliko|\d+)$/.test(x.w));
      const open = (i, len) => { for (let k = i; k < i + len; k += 1) if (!t[k] || t[k].used || (len === 1 && STOP.has(t[k].w))) return false; return true; };
      for (let len = 6; len >= 1; len -= 1) for (let i = 0; i + len <= t.length; i += 1) {
        if (!open(i, len)) continue;
        const span = t.slice(i, i + len);
        let list = [];
        if (people && len >= 2 && len <= 4 && !span.some((x) => STOP.has(x.w) && x.w.length < 3)) {
          list = entities.filter((e) => e.kind === 'p' && e.n.length >= 2).map((e) => ({e, q: matchName(span, e.n)})).filter((x) => x.q);
        }
        if (others || people) for (const e of entities) {
          if (e.kind === 'p' ? !people : !others) continue;
          for (const a of e.aliases) if (a.length === len && a.every((w, k) => same(span[k].w, w) && (w.length > 3 || span[k].w.length - w.length < 3)) && !(len === 1 && STOP.has(span[0].w))) { list.push({e, q: a.every((w, k) => w === span[k].w) ? 2 : 1}); break; }
        }
        if (!list.length && people && len === 1 && span[0].w.length > 2 && !/^(kralj\w*|knez\w*|car|cara|ban|bana|pop|popa|kovac\w*)$/.test(span[0].w) && !placeWords.has(span[0].w) && !inTown(t, i) && !besideFirstName(t, i) && !besidePlace(t, i)) {
          list = entities.filter((e) => e.kind === 'p' && e.n.length >= 2 && !/^mp-/.test(e.id) && same(span[0].w, e.n[e.n.length - 1])).map((e) => ({e, q: 1, last: true}));
          if (!list.length) list = entities.filter((e) => /^mp-/.test(e.id) && same(span[0].w, e.n[e.n.length - 1])).map((e) => ({e, q: 1, last: true}));
        }
        if (!list.length) continue;
        if (sum) list = list.filter(({e}) => !NAMELESS(e));
        if (!list.length) continue;
        const surname = list[0].last === true;
        const seen = new Set();
        const ents = lettered(span, best(list).filter((e) => !seen.has(e.id) && seen.add(e.id)));
        eat(span);
        // two words of a three-part name may be another person: the reader confirms
        const partial = !surname && ents.length === 1 && ents[0].kind === 'p' && len < ents[0].n.length && !ents[0].aliases.some((a) => a.length === len && a.every((w, k) => same(span[k].w, w)));
        found.push({i, len, span, ents, surname, partial});
      }
      return found.sort((a, b) => a.i - b.i);
    }
    /* „Шарић" and „Сарић" look the same only to somebody who types without the marks; with them the reader has already chosen. */
    function lettered(span, ents) {
      if (ents.length < 2 || !span.some((x) => /[а-шђјљњћџšđčćž]/i.test(x.raw))) return ents;
      const cyr = (v) => String(v).toLowerCase().replace(/dž/g, 'џ').replace(/lj/g, 'љ').replace(/nj/g, 'њ').replace(/[a-zšđčćž]/g, (c) => ({a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', 'đ': 'ђ', e: 'е', 'ž': 'ж', z: 'з', i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', 'ć': 'ћ', u: 'у', f: 'ф', h: 'х', c: 'ц', 'č': 'ч', 'š': 'ш'}[c] || c));
      const fits = (e) => span.every((x) => { const w = cyr(x.raw); return cyr(e.name).split(/[\s-]+/).some((v) => { const n = Math.min(w.length, v.length) - (w.length === v.length ? 0 : 1); return n > 1 && w.slice(0, n) === v.slice(0, n); }); });
      const left = ents.filter(fits); return left.length ? left : ents;
    }
    /* Second pass with one wrong letter; only for words nothing else explained. */
    function findTypos(s) {
      const found = [], t = s.t;
      for (let i = 0; i + 1 < t.length; i += 1) {
        if (t[i].used || t[i + 1].used) continue;
        const [a, b] = [t[i].w, t[i + 1].w];
        const list = entities.filter((e) => e.kind === 'p' && e.n.length >= 2 && [[a, b], [b, a]].some(([x, y]) => (same(x, e.n[0]) && typo(y, e.n[e.n.length - 1], 4)) || (typo(x, e.n[0], 4) && same(y, e.n[e.n.length - 1])) || (alike(x, e.n[0]) || same(x, e.n[0])) && (alike(y, e.n[e.n.length - 1]) || same(y, e.n[e.n.length - 1]))));
        if (list.length) { eat([t[i], t[i + 1]]); found.push({i, len: 2, span: [t[i], t[i + 1]], ents: list, typo: true}); }
      }
      // a word that names a case („Барич") is not a surname with a wrong letter
      const ofCase = (w) => caseList.some((c) => c.vocab.some((v) => v.length > 3 && sameWord(w, v)));
      t.forEach((x, i) => {
        if (x.used || STOP.has(x.w) || x.w.length < 5 || ofCase(x.w) || isTown(x.w) || inTown(t, i) || besideFirstName(t, i) || besidePlace(t, i)) return;
        let list = entities.filter((e) => e.kind === 'p' && !/^mp-/.test(e.id) && e.n.length >= 2 && alike(x.w, e.n[e.n.length - 1]));
        if (!list.length) list = entities.filter((e) => e.kind === 'p' && !/^mp-/.test(e.id) && e.n.length >= 2 && typo(x.w, e.n[e.n.length - 1]));
        list = list.filter((e) => !NAMELESS(e));
        if (list.length) { eat([x]); found.push({i, len: 1, span: [x], ents: list, typo: true, surname: true}); }
      });
      return found;
    }
    /* People who exist only in the register mirror: needs the first letter of a surname. */
    async function findRegister(span, fuzzy) {
      const letters = [...new Set(span.map((x) => x.w[0]))].filter((c) => D.letters.includes(c));
      const out = [];
      for (const letter of letters) for (const [k, row] of (await load(`lica-${letter}.json`)).entries()) {
        const n = words(row[1].replace(/\([^)]*\)/g, ' '));
        let q = matchName(span, n);
        if (!q && fuzzy && span.length > 1 && n.length > 1) {
          const [a, b] = [span[0].w, span[span.length - 1].w];
          if ((same(a, n[0]) && typo(b, n[n.length - 1])) || (typo(a, n[0]) && same(b, n[n.length - 1]))) q = 0.5;
        }
        if (q) out.push({ref: `${letter}${k}`, q, n, id: row[0], name: row[1], slug: row[2], rows: row[3], profile: row[4] || ''});
      }
      const top = Math.max(0, ...out.map((x) => x.q));
      const seen = new Set();
      return out.filter((x) => x.q === top && !seen.has(x.id) && seen.add(x.id));
    }

    /* „Шарићев" and „Шарићевој" name the same person as „Шарић". */
    const owners = new Map();
    const ownerOf = (w) => { if (!owners.has(w)) { const o = owner(w); owners.set(w, o && surnames.has(o) ? o : ''); } return owners.get(w); };
    const caseWord = (a, b) => sameWord(a, b) || (!!(ownerOf(a) || ownerOf(b)) && same(ownerOf(a) || a, ownerOf(b) || b));
    const CASE_WORDS = /^(predmet\w*|slucaj\w*|afer\w*|istrag\w*|sudjenj\w*|postup\w*|proces\w*|optuznic\w*|presud\w*|dogadjaj\w*)$/;
    function findCases(list, {fuzzy = false} = {}) {
      const typed = list.map((x) => x.w).filter((w, i, all) => w !== 'vodi' || all.some((v) => /^beograd/.test(v)));      // „води“ alone is a verb, not „Београд на води“
      if (!typed.some((w) => w.length > 2 && !/^\d+$/.test(w))) return {hits: [], sure: false};
      const eq = fuzzy ? (a, b) => caseWord(a, b) || typo(a, b) : caseWord;
      const whole = caseList.filter((c) => c.aliases.some((a) => { const body = a.filter((w) => !STOP.has(w) && !CASE_WORDS.test(w)); return body.length && typed.every((w) => a.some((v) => eq(w, v))) && body.every((v) => typed.some((w) => eq(w, v))); }));
      if (whole.length) {
        const rest = caseList.filter((c) => !whole.includes(c) && typed.every((w) => c.vocab.some((v) => eq(w, v))));
        // „Савамала" names three cases; an own alias or a full title wins over a word inside another title
        return {hits: whole, sure: whole.length === 1, others: rest, whole: true};
      }
      const inTitle = caseList.filter((c) => typed.every((w) => c.vocab.some((v) => eq(w, v))));
      // „Савамала рушење", „Zijin Бор": the name fits several cases and only the word for an act, or the title alone, singles one out
      const names = typed.filter((w) => !SOFT.test(w) && !TALK.test(w));
      const fit = (c, list) => list.every((w) => c.vocab.some((v) => eq(w, v)) || c.wide.some((v) => eq(w, v)));
      if (inTitle.length === 1 && names.length && names.length <= 2 && [...inTitle[0].proper].some((v) => names.some((w) => eq(w, v)))) {
        const more = caseList.filter((c) => c !== inTitle[0] && names.every((w) => [...c.proper].some((v) => eq(w, v))) || (c !== inTitle[0] && names.length === 2 && names.every((w) => [...inTitle[0].proper].some((v) => eq(w, v))) && names.some((w) => [...c.proper].some((v) => eq(w, v))) && fit(c, names)));
        if (more.length) return {hits: [inTitle[0], ...more], sure: false};
      }
      if (inTitle.length) return {hits: inTitle, sure: inTitle.length === 1 && !fuzzy && (typed.length > 1 || [...inTitle[0].proper].some((v) => eq(typed[0], v)))};      // one common word („опозиција") only offers the case
      const wide = caseList.filter((c) => typed.every((w) => c.vocab.some((v) => eq(w, v)) || c.wide.some((v) => eq(w, v))));
      return {hits: wide, sure: false};
    }
    const nearCases = (list) => {
      const typed = list.map((x) => x.w).filter((w) => w.length > 3 && !CASE_WORDS.test(w));
      return caseList.map((c) => ({c, n: typed.filter((w) => c.vocab.some((v) => sameWord(w, v)) || c.wide.some((v) => sameWord(w, v))).length})).filter((x) => x.n).sort((a, b) => b.n - a.n || a.c.i - b.c.i).slice(0, 4).map((x) => x.c);
    };

    // ---------- answers ----------
    function answer(s, type, status, sentence, more) {
      return Object.assign({q: s.q, type, status, sentence: sentence.replace(/([^.])\.\.(?!\.)/g, '$1.').replace(/ {2,}/g, ' '), how: s.how.slice(), records: [], total: 0, gaps: [], links: [], options: [], key: {}, edition: D.edition, lead: '', note: '', at: s.time && !s.time.now && s.time.d ? (s.time.d.length === 8 ? showDate(s.time.d) : s.time.d.length === 6 ? `${MONTHS[+s.time.d.slice(4) - 1]} ${s.time.d.slice(0, 4)}` : s.time.d) : ''}, more || {});
    }
    function choose(s, type, slot, sentence, options, more) {
      return answer(s, type, 'izbor', sentence, Object.assign({options: options.map((o) => ({text: o.text, hint: o.hint || '', pick: Object.assign({}, s.picks, {[slot]: String(o.value)}), q: o.q || s.q}))}, more || {}));
    }
    function refuse(s, reason, sentence, more) {
      const rest = s.t.filter((x) => !STOP.has(x.w));
      const links = nearCases(rest).map((c) => ({text: `Предмет: ${c.title}`, href: caseHref(c.id)}));
      for (const e of entities) if (links.length < 6 && rest.some((x) => x.w.length > 3 && e.kind === 'p' && !/^mp-/.test(e.id) && same(x.w, e.n[e.n.length - 1]))) links.push({text: `Профил: ${e.name}`, href: actorHref(e)});
      links.push({text: 'Претрага целог сајта', href: `${base}#/pretraga`});
      return answer(s, reason, 'odbijeno', sentence, Object.assign({links}, more || {}));
    }
    const unread = (s, list) => refuse(s, 'nerazumljivo', `Нисам сигуран да разумем питање: не знам шта у њему значи ${quoted(list)}. Зато не дајем одговор.`, {
      options: list.length < 4 && s.t.filter((x) => !STOP.has(x.w)).length > list.length ? [{text: `Одговори без ${list.length === 1 ? 'те речи' : 'тих речи'}`, hint: s.t.filter((x) => !list.includes(x)).map((x) => x.raw).join(' '), pick: {}, q: s.t.filter((x) => !list.includes(x)).map((x) => x.raw).join(' ')}] : []});

    function choosePerson(s, slot, span, ents, type, extra) {
      const named = quoted(span.span || span);
      const list = [...ents.map((e) => ({text: e.name, hint: e.role, value: e.id})), ...(extra || []).map((r) => ({text: r.name, hint: r.hint || 'запис у огледалу регистра функционера', value: `r${r.id}`}))];
      if (list.length === 1) return choose(s, type, slot, `Најближе имену ${named} је овај запис, али се име не поклапа у целини. Мислите ли на ту особу?`, list);
      const more = list.length > 12 ? ` Приказано је првих 12 од ${list.length}; упишите и име и презиме.` : '';
      return choose(s, type, slot, `Више записа одговара имену ${named}. ${ents.length && ents.every((e) => e.kind !== 'p') ? 'Записи нису спојени, па изаберите један.' : 'Исто име није иста особа, па их не спајам. На кога мислите?'}${more}`, list.slice(0, 12));
    }
    async function registerHints(list) {
      const inst = await load('ustanove.json');
      return list.map((r) => Object.assign({hint: `регистар: ${r.rows.slice(-2).map(([t, i]) => `${inst.t[t]} / ${inst.i[i]}`).join(' · ')}`}, r));
    }
    async function registerById(id) {
      for (const letter of D.letters) for (const row of await load(`lica-${letter}.json`)) if (row[0] === id) return {id: row[0], name: row[1], slug: row[2], rows: row[3], profile: row[4] || ''};
      return null;
    }

    /* One person out of the question: {actor} | {register} | {ask} | null. */
    async function resolvePerson(s, slot, type, opts) {
      const r = await lookupPerson(s, slot, type, opts || {});
      // never offer a choice of people while part of the question is still not understood
      return r && r.ask && r.ask.status === 'izbor' && content(s).length ? {ask: unread(s, content(s))} : r;
    }
    async function lookupPerson(s, slot, type, {needRegister = false}) {
      const picked = s.picks[slot];
      let spans = findActors(s, {people: true, others: false});
      if (!spans.length) {
        const rest = content(s).filter((x) => x.w.length > 2 && !/^\d+$/.test(x.w));
        const runs = [];
        for (const x of rest) { const last = runs[runs.length - 1]; if (last && s.t.indexOf(last[last.length - 1]) === s.t.indexOf(x) - 1) last.push(x); else runs.push([x]); }
        const span = runs.sort((a, b) => b.length - a.length)[0];
        if (span && span.length <= 4) {
          let hits = await findRegister(span);
          if (hits.length) {
            eat(span);
            if (picked) { const one = hits.find((r) => `r${r.id}` === picked); if (one) { s.how.push(`Особа: ${one.name} (ваш избор, запис регистра ${one.id})`); return {register: one}; } }
            if (hits.length === 1 && span.length > 1) { s.how.push(`Особа: ${hits[0].name} (само у огледалу регистра функционера)`); return {register: hits[0]}; }
            const shown = await registerHints(hits.slice(0, 13));
            return {ask: choosePerson(s, slot, span, [], type, hits.length > 13 ? [...shown, ...hits.slice(13)] : shown)};
          }
          spans = findTypos(s);
          if (!spans.length && span.length > 1) {
            hits = await findRegister(span, true);
            if (hits.length) {
              eat(span);
              const one = picked && hits.find((r) => `r${r.id}` === picked);
              if (one) { s.how.push(`Особа: ${one.name} (ваш избор)`); return {register: one}; }
              return {ask: choose(s, type, slot, `Не налазим име ${quoted(span)} међу профилима са записима ни међу уписаним функцијама. Сајт има и профиле без уписане функције, које овде не претражујем; за њих је претрага сајта. Најближе име:`, (await registerHints(hits.slice(0, 8))).map((r) => ({text: r.name, hint: r.hint, value: `r${r.id}`})), {links: [{text: 'Претрага целог сајта', href: `${base}#/pretraga`}]})};
            }
          }
        }
      }
      if (!spans.length) return null;
      if (spans.length > 1) return {many: spans};
      const span = spans[0];
      if (span.len === 1 && span.surname && !span.typo) {
        // „Видоје Петровић": the word beside the surname may be a given name that only the register knows
        const at = s.t.indexOf(span.span[0]), by = [s.t[at - 1], s.t[at + 1]].filter((x) => x && !x.used && !STOP.has(x.w) && x.w.length > 2 && !/^\d/.test(x.w));
        let from = at, to = at;
        const near = (x) => x && by.length && !x.used && !STOP.has(x.w) && x.w.length > 2 && !/^\d/.test(x.w);
        while (near(s.t[from - 1])) from -= 1;
        while (near(s.t[to + 1])) to += 1;
        const run = to - from > 1 && to - from < 4 ? [s.t.slice(from, to + 1)] : [];
        for (const both of [...run, ...by.map((x) => [x, span.span[0]])]) {
          const hits = await findRegister(both);
          if (!hits.length) continue;
          eat(both);
          const one = hits.length === 1 ? hits[0] : picked && hits.find((r) => `r${r.id}` === picked);
          if (one) { s.how.push(`Особа: ${one.name} (само у огледалу регистра функционера)`); return {register: one}; }
          return {ask: choosePerson(s, slot, both, [], type, await registerHints(hits.slice(0, 13)))};
        }
      }
      let ents = span.ents;
      if (picked) {
        const one = ents.find((e) => e.id === picked);
        if (one) { s.how.push(`Особа: ${one.name} (ваш избор)`); return {actor: one}; }
        if (/^r\d+$/.test(picked)) { const r = await registerById(+picked.slice(1)); if (r && matchName(span.span, words(r.name.replace(/\([^)]*\)/g, ' ')))) { s.how.push(`Особа: ${r.name} (ваш избор, запис регистра ${r.id})`); return {register: r}; } }
      }
      let twins = [];
      if (needRegister && !span.surname && !span.typo) {
        const reg = ents.length === 1 ? D.reg[ents[0].id] : 0;
        twins = (await findRegister(span.span)).filter((r) => r.id !== reg && r.n.length === words(ents[0].name).length);
      }
      if (ents.length > 1 || span.partial) return {ask: choosePerson(s, slot, span, ents, type, twins.length ? await registerHints(twins.slice(0, 6)) : [])};
      const e = ents[0];
      if (twins.length && !(D.of[e.id] && D.of[e.id].length) && !D.reg[e.id]) return {ask: choosePerson(s, slot, span, ents, type, await registerHints(twins.slice(0, 8)))};
      // a bare name or a question of guilt decides nothing between namesakes: ask, even when one of them is better known
      if (twins.length && (type === 'krivica' || type === 'ko-je') && !picked) return {ask: choosePerson(s, slot, span, ents, type, await registerHints(twins.slice(0, 12)))};
      if (twins.length) s.notes.push(`У огледалу регистра постоји још ${count(twins.length, 'запис', 'записа', 'записа')} са истим именом (${twins.slice(0, 3).map((r) => `бр. ${r.id}`).join(', ')}). Нису спојени са овом особом.`);
      s.how.push(`Особа: ${e.name}${span.typo ? ` (написано ${quoted(span.span)}, прочитано као ово име)` : span.surname ? ` (само презиме ${quoted(span.span)}; једини профил на сајту са тим презименом)` : ''}`);
      return {actor: e, span};
    }

    // ---------- offices ----------
    const rowName = (r) => r[2];
    const TERM = 40000;      // four years in YYYYMMDD arithmetic
    function officeRows(head, time) {
      /* row: [profile, register number, name, from, to, seen days, sources, note, kind r|p|o] */
      const today = plainDay(D.edition), snap = plainDay(D.snapshot);
      const starts = head.one ? head.r.filter((r) => r[3] && r[8] !== 'o').map((r) => [lo(r[3]), r[0] || r[1]]) : [];
      return head.r.map((r) => {
        const out = {r, name: rowName(r), from: r[3], to: r[4], open: false};
        if (r[8] === 'o') {
          const seen = (r[5] || []).filter((d) => !time || (lo(d) <= time.b && hi(d) >= time.a));
          return Object.assign(out, {seen, hit: seen.length > 0, only: true});
        }
        const open = !r[4];
        const next = open ? starts.filter(([d, who]) => d > lo(r[3]) && who !== (r[0] || r[1])).map(([d]) => d).sort()[0] : '';
        const end = r[4] ? hi(r[4]) : next || (r[8] === 'r' ? snap : today);
        Object.assign(out, {open, next, hit: !time || (lo(r[3]) <= time.b && end >= time.a)});
        if (time && open && !next && r[8] === 'r' && time.a > snap) Object.assign(out, {hit: true, stale: true});
        if (time && open && next && time.a >= next) out.hit = false;
        // An open row is evidence for one term of office at most, not for every later year.
        if (time && open && !head.perm && out.hit && +time.a - +lo(r[3]) > TERM) Object.assign(out, {hit: false, weak: true, stale: false});
        if (time && r[4] && String(r[4]).length < 8 && out.hit && time.a > lo(r[4])) out.vague = true;
        if (time && String(r[3]).length < 8 && out.hit && time.b < hi(r[3])) out.vague = true;
        return out;
      });
    }
    function period(x) {
      if (x.only) return `забележено ${x.seen && x.seen.length ? x.seen.map(showDate).join(', ') : (x.r[5] || []).map(showDate).join(', ')}`;
      if (!x.from) return `до ${showDate(x.to)}`;
      if (x.to) return `${showDate(x.from)} – ${showDate(x.to)}`;
      return `од ${showDate(x.from)}, крај није уписан`;
    }
    /* Consecutive terms of one person read as one period in the sentence; the records below keep them apart. */
    function periods(list) {
      const out = [], solid = list.filter((x) => !x.only && x.from).sort((a, b) => (lo(a.from) < lo(b.from) ? -1 : 1));
      for (const x of solid) {
        const cur = out[out.length - 1];
        if (cur && (!cur.to || lo(x.from) <= String(+hi(cur.to) + 1))) { if (cur.to && (!x.to || hi(x.to) > hi(cur.to))) cur.to = x.to; } else out.push({from: x.from, to: x.to, r: x.r});
      }
      const rest = list.filter((x) => x.only || !x.from);
      return [...out, ...(out.length ? rest.filter((x) => x.only && (x.seen || x.r[5] || []).some((d) => !out.some((o) => lo(d) >= lo(o.from) && (!o.to || hi(d) <= hi(o.to))))) : rest)].map((x) => period(x)).join('; ');
    }
    function officeRecord(x, head, F) {
      const r = x.r;
      const sources = r[6].map((id) => (/^r\d+$/.test(id) ? mirror(+id.slice(1), F.slug[id.slice(1)], r[2]) : F.s[id] ? source(F.s[id]) : null)).filter(Boolean);
      const actor = r[0] && entities.find((e) => e.id === r[0]);
      return {date: period(x), text: `${r[2]}: ${head.label}${r[7] && !/према профилу/.test(r[7]) ? ` (${r[7]})` : ''}`, level: LEVELS.c + (r[8] === 'r' ? ', према огледалу регистра (оригинал није посебно проверен)' : ''), sources, href: actor ? actorHref(actor) : registerHref(r[1])};
    }
    const OFFICE_GAPS = ['Уписани су само мандати који постоје у огледалу регистра функционера или на профилу са извором. Претходни и привремени носиоци могу да недостају.'];

    async function officeAnswer(s, office) {
      if (options.board) options.board().catch(() => null);      // asked for early, used in withBoard
      const F = await load('funkcije.json');
      const head = Object.assign({key: office.key}, F.heads[office.key], {label: office.label});
      s.how.push(`Функција: ${office.label}`, `Време: ${s.time ? s.time.text : 'није наведено, приказани су сви записи'}`);
      if (s.beside) return neighbour(s, head, F, s.beside.side, s.beside.who);
      return withBoard(s, office, holders(s, head, F, {key: {office: office.key}}));
    }
    /* „Власт на дан" keeps more terms of the key posts than the register mirror used above, and knows recorded ends.
       The two pages must not contradict each other: where the board names somebody this list lacks, or says that the
       term has ended, the board's records are the answer. */
    async function withBoard(s, office, plain) {
      const got = options.board ? await options.board().catch(() => null) : null;
      if (!got || !got.base.post[office.key]) return plain;
      const {E, base: B} = got, iso = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
      const today = plainDay(D.edition), time = s.time || (s.present ? {a: today, b: today, text: `дан издања (${showDate(today)})`} : null);
      if (!time || time.a > plainDay(B.edition) || time.b < plainDay(E.MIN)) return plain;
      const a = iso(time.a < plainDay(E.MIN) ? plainDay(E.MIN) : time.a), b = iso(time.b > plainDay(B.edition) ? plainDay(B.edition) : time.b), single = a === b;
      const board = {text: single ? 'Цела табла за тај дан' : 'Табла „Власт на дан"', href: `vlast.html?dan=${a}${single ? '' : `&uporedi=${b}`}`};
      const linked = (r) => Object.assign(r, {links: [...r.links, board]});
      const inPlain = new Set(plain.status === 'odgovor' ? plain.key.ids || [] : []);
      const label = cap(office.label), when = time.text.replace(/\.$/, ''), found = new Map();
      let last = null;
      const step = Math.max(1, Math.floor(E.daysBetween(a, b) / 120));
      for (let d = a; ; d = E.addDays(d, step)) {
        if (d > b) d = b;
        last = E.postOn(B, office.key, d);
        for (const h of last.holders) { const k = `${h.p}:${E.startOf(h.t)[0]}`, old = found.get(k); if (!old || (old.s === 'u' && h.s !== 'u')) found.set(k, h); }
        if (d === b) break;
      }
      const all = [...found.values()], firm = all.filter((h) => h.s !== 'u'), idOf = (h) => B.people[h.p][0];
      const ended = single && last.state === 'prazno';
      const linkTo = (id) => `${base}#/osoba/${encodeURIComponent(id)}`;
      if (!ended && !all.length && plain.status === 'nema' && !inPlain.size) {      // nobody that day: the last one before it is named, with his days
        const past = B.terms.filter((t) => t.o === office.key && E.startOf(t)[0] && E.startOf(t)[0] <= b).sort((p, q) => (E.startOf(p)[0] < E.startOf(q)[0] ? 1 : -1))[0];
        if (past) return linked(Object.assign(plain, {sentence: `У траженом времену (${when}) није уписан носилац функције „${office.label}". Последњи пре тога: ${B.people[past.p][1]} (${E.period(past)}).`, how: [...plain.how, 'Табла „Власт на дан"'], links: [...plain.links, {text: `Профил: ${B.people[past.p][1]}`, href: linkTo(B.people[past.p][0])}]}));
      }
      if (!ended && !all.length) return linked(plain);
      if (!ended && inPlain.size && firm.every((h) => inPlain.has(idOf(h)))) return linked(plain);
      if (!ended && !firm.length && plain.status === 'odgovor') return linked(plain);
      const say = (h) => `${B.people[h.p][1]}${h.t.v ? `, ${h.t.v === 'po' ? 'председник привременог органа' : 'вршилац дужности'}` : ''} (${E.period(h.t)})`;
      const cited = (ids) => ids.map((i) => (B.sources[i] ? source(B.sources[i]) : null)).filter(Boolean);
      const use = firm.length ? firm : all;
      const records = ended
        ? [{date: showDate(plainDay(last.vacant.d)), text: `${B.people[last.vacant.p][1]}: ${last.vacant.t}`, level: LEVELS.c, sources: cited(last.vacant.s), href: linkTo(B.people[last.vacant.p][0])}]
        : use.map((h) => ({date: E.period(h.t), text: `${B.people[h.p][1]}: ${h.t.r[0][1]}${h.t.r[0][2] ? `, ${h.t.r[0][2]}` : ''}`, level: LEVELS[h.t.r[0][6]] || LEVELS.u,
          sources: cited([...new Set(h.t.r.flatMap((r) => [...r[7], ...(r[10] ? r[10][1] : [])]))]), href: linkTo(idOf(h))}));
      const names = ended ? [] : [...new Set(use.map((h) => B.people[h.p][1]))];
      const people = ended ? [last.vacant.p] : [...new Set(use.map((h) => h.p))];
      const more = {records, total: records.length, gaps: [...OFFICE_GAPS], key: {office: office.key, names}, links: [...people.map((p) => ({text: `Профил: ${B.people[p][1]}`, href: linkTo(B.people[p][0])})), board]};
      s.how = [`Функција: ${office.label}`, `Време: ${time.text}`, 'Записи табле „Власт на дан", која за ову функцију има више мандата'];
      if (ended) return answer(s, 'funkcija', 'odgovor', `${label}, ${when}: ${last.vacant.k === 't' ? 'нема изабраног носиоца, забележена су привремена овлашћења' : 'мандат је престао, а новог носиоца записи не наводе'}. ${records[0].text}`, more);
      if (!firm.length) return answer(s, 'funkcija', 'nema', `Нема поузданог записа о томе ко је био ${office.label} у траженом времену (${when}). Могуће је, али није потврђено за то време: ${use.map(say).join('; ')}.`, more);
      if (firm.some((h) => !h.t.b)) more.gaps.push('„Престанак није забележен" значи да запис нема датум престанка. То није потврда да мандат и данас траје.');
      const lead = `${label}, ${when}: `;
      if (single && last.state === 'sukob') return answer(s, 'funkcija', 'odgovor', `${lead}записи се не слажу и наводе две особе за исти дан. ${use.map(say).join('; ')}.`, more);
      if (single && last.state === 'smena') return answer(s, 'funkcija', 'odgovor', `${lead}тог дана је функција прешла на другу особу. ${use.filter((h) => !h.out).map(say).join('; ')}; до тада ${use.filter((h) => h.out).map(say).join('; ')}.`, more);
      const known = new Set(use.map(idOf));
      if (inPlain.size && [...inPlain].some((id) => !known.has(id))) {
        // each list holds somebody the other does not: say both, and where each comes from
        const extra = use.filter((h) => !inPlain.has(idOf(h)));
        return linked(Object.assign(plain, {sentence: `${plain.sentence} Табла „Власт на дан" за то време наводи и: ${extra.map(say).join('; ')}.`, records: [...plain.records, ...records.filter((_, i) => extra.includes(use[i]))], total: plain.total + extra.length,
          key: Object.assign(plain.key, {names: [...new Set([...plain.key.names, ...extra.map((h) => B.people[h.p][1])])]})}));
      }
      if (!single) more.gaps.push('Записи не морају да покрију цео тражени период.');
      return answer(s, 'funkcija', 'odgovor', `${lead}${use.map(say).join('; ')}.`, more);
    }
    /* „Ко је био X пре Y": the neighbour in the record, but only when no gap stands between the two. */
    function neighbour(s, head, F, side, who) {
      const mine = (r) => (who.actor ? r[0] === who.actor.id : String(r[1]) === String(who.register.id));
      const name = who.actor ? who.actor.name : who.register.name, all = officeRows(head, null).filter((x) => !x.only && x.from).sort((a, b) => (lo(a.from) < lo(b.from) ? -1 : 1));
      // somebody who held the office twice has a „before" and an „after" for each time; the last time that has one is meant, and it is said
      const times = all.reduce((list, x, i) => { if (mine(x.r)) { if (i && mine(all[i - 1].r) && list.length) list[list.length - 1].push(x); else list.push([x]); } return list; }, []);
      const own = (side === 'posle' && times.length > 1 && !times[times.length - 1][times[times.length - 1].length - 1].to ? times[times.length - 2] : times[times.length - 1]) || [];
      const twice = times.length > 1 ? ` Та особа је на функцији била више пута; рачунат је мандат који почиње ${showDate(own[0].from)}` : '';
      s.how.push(`Функција: ${head.label}`, `Питање: ко је био ${side === 'pre' ? 'пре' : 'после'} особе ${name}`);
      const key = {office: head.key, names: []}, gaps = [...OFFICE_GAPS];
      if (!own.length || !head.one) return answer(s, 'funkcija', 'nema', `У записима ${name} нема мандат са датумом на функцији „${head.label}", па не могу да кажем ко је био ${side === 'pre' ? 'пре' : 'после'}.`, {gaps, key});
      const edge = side === 'pre' ? lo(own[0].from) : own[own.length - 1].to ? hi(own[own.length - 1].to) : '';
      const others = all.filter((x) => !mine(x.r)), x = side === 'pre' ? others.filter((o) => lo(o.from) < edge).pop() : others.find((o) => lo(o.from) >= lo(own[own.length - 1].from));
      if (!x) return answer(s, 'funkcija', 'nema', `У записима за функцију „${head.label}" нема никога ${side === 'pre' ? 'пре' : 'после'} особе ${name}. То је граница записа, не доказ да никога није било.`, {gaps, key, records: own.map((o) => officeRecord(o, head, F)), total: own.length});
      const days = (d) => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)) / 864e5;
      const hole = side === 'pre' ? !x.to || days(edge) - days(hi(x.to)) > 45 : !edge || days(lo(x.from)) - days(edge) > 45;
      const list = [x, ...own], records = list.map((o) => officeRecord(o, head, F));
      const links = list.filter((o, i) => o.r[0] && list.findIndex((v) => v.r[0] === o.r[0]) === i).map((o) => ({text: `Профил: ${o.name}`, href: actorHref(entities.find((e) => e.id === o.r[0]))}));
      if (hole) return answer(s, 'funkcija', 'nema', `Између записа постоји празнина, па не тврдим ко је био непосредно ${side === 'pre' ? 'пре' : 'после'} особе ${name}. Најближи запис за функцију „${head.label}": ${x.name} (${period(x)}).${twice}`, {gaps, key, records, total: records.length, links});
      return answer(s, 'funkcija', 'odgovor', `${cap(head.label)}, ${side === 'pre' ? 'пре' : 'после'} особе ${name}: ${x.name} (${period(x)}).${twice}`, {gaps, key: Object.assign(key, {names: [x.name]}), records, total: records.length, links});
    }
    function holders(s, head, F, extra) {
      let guessed = false;
      if (!s.time && s.present) {
        const d = plainDay(D.edition), now = {a: d, b: d, d, text: `дан издања (${showDate(d)})`, now: true};
        if (officeRows(head, now).some((x) => x.hit)) { s.time = now; guessed = true; s.how.pop(); s.how.push('Време: није наведено, па је узет дан издања; ранији носиоци су на списку испод'); }
      }
      const time = s.time, rows = officeRows(head, time), hits = rows.filter((x) => x.hit);
      const links = [];
      if (head.kind === 'g' || head.k === 'g' || head.k === 'o') { const p = D.places.find((x) => words(x[1]).join(' ').replace(/^gradska opstina /, '') === head.w); if (p) links.push({text: `Општина: ${p[1]}`, href: `${base}#/opstina/${p[0]}`}); }
      const seenActors = new Set();
      for (const x of hits) if (x.r[0] && !seenActors.has(x.r[0])) { seenActors.add(x.r[0]); links.push({text: `Профил: ${x.name}`, href: actorHref(entities.find((e) => e.id === x.r[0]))}); }
      const label = cap(head.label), when = time ? time.text : '';
      const key = Object.assign({names: [...new Set(hits.map((x) => x.name))], ids: hits.some((x) => x.stale) ? [] : [...new Set(hits.map((x) => x.r[0] || `registry-person-${x.r[1]}`))]}, extra && extra.key);
      if (!hits.length) {
        if (!rows.length) return answer(s, 'funkcija', 'nema', `У записима нема ниједног носиоца функције „${head.label}".`, {gaps: OFFICE_GAPS, links, key});
        const before = rows.filter((x) => hi(x.to || (x.only ? (x.r[5] || []).slice(-1)[0] : x.next || x.from) || 0) < time.a).slice(-1), after = rows.filter((x) => lo(x.from || (x.r[5] || [])[0] || x.to) > time.b).slice(0, 1);
        const around = rows.filter((x) => x.only && x.r[5].length > 1 && hi(x.r[5][0]) < time.a && lo(x.r[5].slice(-1)[0]) > time.b);
        const close = [...new Set([...rows.filter((x) => x.weak).slice(-1), ...around, ...before, ...after])];
        return answer(s, 'funkcija', 'nema', `Нема записа о томе ко је био ${head.label} у траженом времену (${when.replace(/\.$/, '')}). ${close.length ? `Најближи записи: ${close.map((x) => `${x.name} (${period(x)})`).join('; ')}.` : ''} ${close.some((x) => x.weak) ? 'Упис без краја стар више од четири године не узимам као доказ да је мандат још трајао. ' : ''}Не попуњавам празнину претпоставком.`, {
          records: close.map((x) => officeRecord(x, head, F)), total: close.length, gaps: OFFICE_GAPS, links: close.filter((x) => x.r[0]).map((x) => ({text: `Профил: ${x.name}`, href: actorHref(entities.find((e) => e.id === x.r[0]))})), key});
      }
      const people = new Map();
      for (const x of hits) { if (!people.has(x.name + (x.r[0] || x.r[1]))) people.set(x.name + (x.r[0] || x.r[1]), []); people.get(x.name + (x.r[0] || x.r[1])).push(x); }
      const parts = [...people.values()].map((list) => {
        const solid = list.filter((x) => !x.only), use = solid.length ? solid : list;
        const roles = [...new Set(use.map((x) => x.r[7]).filter((n) => /вршилац|привременог/.test(n)))];
        return `${list[0].name}${roles.length ? `, ${roles.join(', ')}` : ''} (${periods(use)})`;
      });
      const stale = hits.some((x) => x.stale), only = hits.every((x) => x.only), unclosed = hits.some((x) => x.open && !x.stale && !x.next);
      let sentence = `${label}${when ? `, ${when.replace(/\.$/, '')}` : ''}: ${parts.join('; ')}.`;
      if (stale) sentence = `Последњи запис за функцију „${head.label}": ${parts.join('; ')}. Огледало регистра је прочитано ${showDate(plainDay(D.snapshot))} и после тог дана не потврђује ко је на функцији.`;
      else if (only) sentence += ' Извори потврђују функцију само на наведене дане, не цео мандат.';
      else if (time && people.size > 1 && head.one) sentence += ' У том периоду функција је прелазила са једне особе на другу.';
      const gaps = [...OFFICE_GAPS];
      if (unclosed) gaps.push('„Крај није уписан" значи да запис нема датум престанка. То није потврда да мандат и данас траје.');
      if (hits.some((x) => x.vague)) gaps.push('За део записа зна се само месец или година, па тачан дан смене није познат.');
      if (time && head.one) {
        const covered = hits.filter((x) => !x.only).map((x) => [lo(x.from), x.to ? hi(x.to) : x.next || plainDay(D.edition)]).sort();
        let edge = time.a, hole = false;
        for (const [a, b] of covered) { if (a > edge && +a - +edge > 40) hole = true; if (b > edge) edge = b; }
        if (edge < time.b && +time.b - +edge > 40 && edge < plainDay(D.edition) && !stale) hole = true;
        if (hole) gaps.unshift('Записи не покривају цео тражени период. За остатак нема податка.');
      }
      if (guessed) hits.push(...officeRows(head, null).filter((x) => !hits.some((h) => h.r === x.r)).reverse());
      return answer(s, 'funkcija', 'odgovor', sentence, {records: hits.map((x) => officeRecord(x, head, F)), total: hits.length, gaps: [...gaps, ...s.notes], links, key});
    }

    const OPT = (o) => ({text: cap(o.label), value: o.key});
    const DIRECT = {'srbije': 'predsednik-republike', 'republike': 'predsednik-republike', 'republike srbije': 'predsednik-republike', 'srbije republike': 'predsednik-republike', 'drzave': 'predsednik-republike',
      'vlade': 'predsednik-vlade', 'vlade srbije': 'predsednik-vlade', 'srpske vlade': 'predsednik-vlade', 'vlade republike srbije': 'predsednik-vlade',
      'skupstine': 'predsednik-skupstine', 'narodne skupstine': 'predsednik-skupstine', 'skupstine srbije': 'predsednik-skupstine', 'narodne skupstine srbije': 'predsednik-skupstine', 'narodne skupstine republike srbije': 'predsednik-skupstine'};
    const COMPLEX = /^(zamenik\w*|zamenic\w*|pomocnik\w*|pomocnic\w*|savetnik\w*|savetnic\w*|sekretar\w*|clan\w*|sef\w*|portparol\w*|kabinet\w*)$/;
    const TITLES = {
      ministar: /^minist(ar|ra|ru|re|ri|rom|arka|arke|arku|arki|arkom)$/, premijer: /^premijer(a|u|ka|ke|ku|ki|om|kom)?$/, grad: /^gradonacelni(k|ka|ku|ci|ce|ca|cu|kom|com)$/,
      predsednik: /^predsedni(k|ka|ku|ci|ce|ca|cu|kom|com)$/, potpredsednik: /^potpredsedni(k|ka|ku|ci|ce|ca|cu|kom|com)$/, guverner: /^guverner(a|u|ka|ke|ku|ki|om)?$/, viceguverner: /^viceguverner(a|u|ka|ke|ku|ki|om)?$/,
      direktor: /^direktor(a|u|ka|ke|ku|ki|om)?$/, zastitnik: /^(zastitnik(a|u)?|ombudsman(a|u)?)$/, poverenik: /^povereni(k|ka|ku|ca|ce|cu|com|kom)$/, tuzilac: /^(tuzil(ac|ca|cu)|tuzioc[aue]?)$/,
    };
    /* {office} | {ask} | {generic:true} | {bad} | null, from the unused words. */
    function findOffice(s, type) {
      const list = content(s);
      const pickKey = s.picks.funkcija;
      const kind = Object.keys(TITLES).find((k) => list.some((x) => TITLES[k].test(x.w)));
      const lead = has(s, /^(celu|vodio|vodila|vodi)$/) && list.some((x) => /^ministarstv/.test(x.w));
      const ran = !kind && !lead && /\b(vodi|vodio|vodila|na celu)\b/.test(phrase(s));
      if (ran) {
        const verbs = list.filter((x) => /^(vodi|vodio|vodila|celu)$/.test(x.w)), org = list.filter((x) => !verbs.includes(x));
        const words1 = org.map((x) => x.w).join(' ');
        const fixed = /^(vlad[aeiu]|premijer\w*)$/.test(words1) ? 'predsednik-vlade' : /^(narodn\w+ )?skupstin[aeiu]$/.test(words1) ? 'predsednik-skupstine' : /^mup$/.test(words1) ? 'm:mup' : /^(nbs|narodn\w+ bank\w+( srbije)?)$/.test(words1) ? 'guverner' : '';
        const hits = fixed ? offices.filter((o) => o.key === fixed) : org.length ? offices.filter((o) => o.kind === 'h' && o.one && o.w.includes('direktor') && org.every((x) => o.w.some((w) => sameWord(x.w, w)))) : [];
        if (hits.length !== 1) return {bad: org.length ? org : verbs};
        eat([...verbs, ...org, ...s.t.filter((x) => /^(srbij[eu])$/.test(x.w))]);
        return {office: hits[0]};
      }
      if (!kind && !lead) return list.some((x) => COMPLEX.test(x.w)) ? {generic: true} : null;
      if (list.some((x) => COMPLEX.test(x.w))) return {generic: true};
      const titleTokens = list.filter((x) => (lead ? /^(ministarstv\w*|celu|vodio|vodila|vodi)$/ : TITLES[kind]).test(x.w));
      const extra = s.t.filter((x) => !x.used && /^(srbij[eiu]|srpsk\w+)$/.test(x.w));
      const rest = list.filter((x) => !titleTokens.includes(x));
      const done = (office) => { eat([...titleTokens, ...rest, ...extra]); return {office}; };
      const chosen = pickKey && offices.find((o) => o.key === pickKey);
      const inWords = (o, xs) => xs.every((x) => o.w.some((w) => sameWord(x.w, w)));
      const ask = (sentence, options) => {
        if (chosen && options.includes(chosen)) { s.how.push('Функцију сте изабрали са понуђеног списка'); return done(chosen); }
        return {ask: choose(s, 'funkcija', 'funkcija', sentence, options.slice(0, 30).map(OPT))};
      };
      const of = (k) => offices.filter((o) => o.kind === k);
      if (kind === 'ministar' || lead) {
        const core = rest.filter((x) => !/^(vlad[aeiu]|republik[aeiu]|srbij\w+)$/.test(x.w));
        if (!core.length) return ask('Министара има више. Који ресор вас занима?', of('m'));
        if (core.length === 1 && core[0].w === 'unutrasnjih') { const mup = of('m').find((o) => o.key === 'm:mup'); if (mup) return done(mup); }      // „министар унутрашњих": the genitive plural stands only in „унутрашњих послова"
        const full = of('m').filter((o) => inWords(o, core));
        if (full.length === 1) return done(full[0]);
        if (full.length) return ask(`${quoted(core)} одговара за више ресора. На који мислите?`, full);
        const part = of('m').filter((o) => core.some((x) => o.w.some((w) => w.length > 3 && sameWord(x.w, w))));
        const near = of('m').filter((o) => core.every((x) => o.w.some((w) => sameWord(x.w, w) || typo(x.w, w))));
        if (near.length === 1) { s.how.push(`Реч ${quoted(core)} прочитана је као „${near[0].label}" (разлика у једном слову)`); return done(near[0]); }
        if (part.length && part.length * 2 >= core.length && core.every((x) => of('m').some((o) => o.w.some((w) => w.length > 3 && sameWord(x.w, w))))) return ask(`${quoted(core)} помиње више ресора. На који мислите?`, part);
        return {bad: core.filter((x) => !of('m').some((o) => o.w.some((w) => sameWord(x.w, w))))};
      }
      const placeWords = rest.filter((x) => !/^(grad|grada|gradu|gradske|gradska|opstin[aeiu]|sluzben\w*)$/.test(x.w));
      const placeHead = (k) => { const eq = (a, b) => sameWord(a, b); const all = of(k).filter((o) => placeWords.length && placeWords.every((x) => o.w.some((w) => eq(x.w, w)))); const whole = all.filter((o) => o.w.every((w) => placeWords.some((x) => eq(x.w, w)))); return whole.length ? whole : all; };
      const knownPlace = () => D.places.filter((p) => { const n = words(p[1].replace(/^Градска општина/, '')); return placeWords.length && placeWords.every((x) => n.some((w) => sameWord(x.w, w))) && n.length <= placeWords.length + 1; });
      if (kind === 'grad') {
        if (!placeWords.length) return ask('Који град вас занима?', of('g'));
        const g = placeHead('g');
        if (g.length === 1) return done(g[0]);
        if (g.length) return ask('Више градова одговара том имену.', g);
        const o = placeHead('o');
        if (o.length) return ask(`За ${quoted(placeWords)} постоји функција председника општине, не градоначелника. Мислите ли на њу?`, o);
        const close = of('g').filter((x) => placeWords.length === x.w.length && placeWords.every((p) => x.w.some((w) => sameWord(p.w, w) || typo(p.w, w))));
        if (close.length === 1) { s.how.push(`Место ${quoted(placeWords)} прочитано је као ${close[0].label.split(', ')[1]} (разлика у једном слову)`); return done(close[0]); }
        const p = knownPlace();
        if (p.length) { eat([...titleTokens, ...rest]); return {none: `градоначелник, ${p[0][1]}`}; }
        return {bad: placeWords};
      }
      if (kind === 'premijer') { if (rest.length && !rest.every((x) => /^(srbije|srbiji|vlade|republike)$/.test(x.w))) return {bad: rest}; return done(offices.find((o) => o.key === 'predsednik-vlade')); }
      const joined = [...rest, ...extra].sort((a, b) => a.at - b.at).map((x) => x.w).join(' ');
      if (kind === 'predsednik' && DIRECT[joined]) {
        if (joined === 'skupstine') s.notes.push('Питање само каже „скупштине"; узета је Народна скупштина, а не градске и општинске скупштине.');
        return done(offices.find((o) => o.key === DIRECT[joined]));
      }
      if (kind === 'predsednik' && !rest.length) return ask('Председника има више. На коју функцију мислите?', offices.filter((o) => ['predsednik-republike', 'predsednik-vlade', 'predsednik-skupstine', 'predsednik-apv'].includes(o.key)));
      if (kind === 'potpredsednik' && ['', 'vlade', 'vlade srbije', 'vlade republike srbije', 'srbije'].includes(joined)) return joined ? done(offices.find((o) => o.key === 'potpredsednik-vlade')) : ask('На коју функцију мислите?', offices.filter((o) => /^potpredsednik/.test(o.key)));
      if (kind === 'direktor' && !rest.length) return {bad: titleTokens, why: 'Директора има на хиљаде. Допишите установу или предузеће, на пример „директор Србијагаса".'};
      const word = {predsednik: 'predsednik', potpredsednik: 'potpredsednik', guverner: 'guverner', viceguverner: 'viceguverner', direktor: 'direktor', zastitnik: 'zastitnik', poverenik: 'poverenik', tuzilac: 'tuzilac'}[kind];
      const own = offices.filter((o) => o.kind === 'h' && o.w.includes(word) && inWords(o, [...rest, ...extra]));
      if (kind === 'guverner' && !rest.length) return done(offices.find((o) => o.key === 'guverner'));
      if (kind === 'zastitnik' && (!rest.length || rest.every((x) => /^gradjan/.test(x.w)))) return done(offices.find((o) => o.key === 'ombudsman'));
      if (kind === 'poverenik' && !rest.length) return done(offices.find((o) => o.key === 'poverenik'));
      if (own.length === 1 && rest.length) return done(own[0]);
      const bare = rest.length ? own.filter((o) => o.w.every((w) => w === word || w === 'srbije' || rest.some((x) => sameWord(x.w, w)))) : []; if (bare.length === 1) return done(bare[0]);
      if (kind === 'predsednik') {
        const local = placeHead('o');
        if (own.length > 1 && !local.length) {
          const spec = own.filter((o) => rest.length && o.w.filter((w) => !/^(republike|srbije|predsednik|vlade)$/.test(w)).some((w) => rest.some((x) => sameWord(x.w, w))));
          if (spec.length === 1) return done(spec[0]);
          return ask('Више функција одговара питању. На коју мислите?', spec.length ? spec : own);
        }
        if (!rest.some((x) => /^(skupstin|odbor|sud|savet|komisij|uprav|nadzor|organ)/.test(x.w))) {
          if (local.length === 1) return done(local[0]);
          if (local.length) return ask('Више општина одговара том имену. На коју мислите?', local);
          const g = placeHead('g');
          if (g.length) return ask(`${quoted(placeWords)} је град, па на челу има градоначелника. Мислите ли на њега?`, g);
          const p = knownPlace();
          if (p.length) { eat([...titleTokens, ...rest]); return {none: `председник општине, ${p[0][1]}`}; }
        }
      } else if (own.length > 1) return ask('Више функција одговара питању. На коју мислите?', own);
      return {generic: true};
    }

    const EXPAND = {vjt: 'vise javno tuzilastvo', ojt: 'osnovno javno tuzilastvo', rik: 'republicka izborna komisija', apr: 'agencija za privredne registre', rfzo: 'republicki fond za zdravstveno osiguranje', dri: 'drzavna revizorska institucija', mup: 'ministarstvo unutrasnjih poslova', posta: 'posta srbije'};
    /* Any other office in the register mirror: title words plus institution words. */
    async function registerOffice(s, type) {
      const inst = await load('ustanove.json');
      const typed = s.t.filter((x) => !x.used && (!STOP.has(x.w) || /^(srbij[eiu])$/.test(x.w)));
      const acting = (w) => /^(v|d|f|vd|vf|generalni|generalnog|generalna)$/.test(w);
      const groups = new Map();
      inst.t.forEach((title, k) => {
        const parts = words(title).filter((w) => !acting(w));
        const used = parts.map((w) => typed.find((x) => sameWord(x.w, w) || (w === 'direktora' && /^direktor/.test(x.w)) || (/^gradonacelnik/.test(w) && /^gradonacelni/.test(x.w)) || (/^predsednik/.test(w) && /^predsedni[ck]/.test(x.w))));
        if (!parts.length || used.some((x) => !x)) return;
        const id = [...new Set(used.map((x) => x.at))].sort((a, b) => a - b).join();
        if (new Set(used).size !== parts.length) return;
        if (!groups.has(id)) groups.set(id, {used: [...new Set(used)], titles: []});
        groups.get(id).titles.push(k);
      });
      if (!groups.size) return null;
      const need = (list) => list.flatMap((x) => (EXPAND[x.w] ? EXPAND[x.w].split(' ') : [x.w]));
      const noise = /^(jp|jkp|ju|ad|doo|d|o|a|beograd|srbije|republike|grad|opstina|j|p|gradska|zdravstvena|ustanova|javno|preduzece|ddor|os)$/;
      const plainFor = (needed) => (x) => x.w.every((v) => noise.test(v) || needed.some((w) => sameWord(w, v)));
      const titleOf = (g) => { const names = g.titles.map((k) => inst.t[k]); return names.find((n) => !/^в\.? ?[дф]/i.test(n)) || names[0].replace(/^(в\.? ?д\.?|в\.? ?ф\.?)\s*/i, ''); };
      let withRows = [], group = null, plain = null, title = '', first = null;
      // the longest title first; „директор Дирекције" gives way to „директор" when only the latter has rows there
      for (const g of [...groups.values()].sort((a, b) => b.used.length - a.used.length)) {
        const rest = typed.filter((x) => !g.used.includes(x) && !acting(x.w));
        const name = titleOf(g), needed = need(rest), isPlain = plainFor(needed);
        if (!rest.length) { first = first || {ask: refuse(s, 'nejasno', `Функцију „${name}" у регистру обавља много људи. Допишите установу или место, па питајте поново.`)}; continue; }
        let list = inst.i.map((n, k) => ({k, name: n, w: words(n)})).filter((x) => needed.every((w) => x.w.some((v) => sameWord(w, v))));
        if (!list.length) { first = first || {bad: rest}; continue; }
        if (list.length > 60 && list.some(isPlain)) list = list.filter(isPlain);
        if (list.length > 60) { first = first || {ask: refuse(s, 'nejasno', `Установа ${quoted(rest)} није довољно одређена: одговара јој ${list.length} назива у регистру.`)}; continue; }
        const hits = [];
        for (const x of list) { const rows = ((await load(`red-${x.k % D.groups[2]}.json`))[x.k] || []).filter((r) => g.titles.includes(r[1])); if (rows.length) hits.push(Object.assign(x, {rows})); }
        if (hits.length) { withRows = hits; group = g; plain = isPlain; title = name; eat([...g.used, ...rest]); break; }
        if (!first || !first.none) first = {none: `${name} / ${(list.filter(isPlain)[0] || list[0]).name}`, used: [...g.used, ...rest]};
      }
      if (!group) { if (first.used) eat(first.used); return first; }
      let chosen = withRows.length === 1 ? withRows[0] : null;
      if (!chosen && s.picks.ustanova) chosen = withRows.find((x) => String(x.k) === s.picks.ustanova);
      if (!chosen) {
        const exact = withRows.filter(plain);
        if (exact.length === 1) chosen = exact[0];
      }
      if (!chosen) return {ask: choose(s, 'funkcija', 'ustanova', `Више установа у регистру одговара питању. На коју мислите?`, withRows.slice(0, 14).map((x) => ({text: x.name, hint: `${count(x.rows.length, 'упис', 'уписа', 'уписа')} за ту функцију`, value: x.k})))};
      const rows = [];
      const now = chosen.rows.filter((r) => !s.time || (lo(r[2]) <= s.time.b && (!r[3] || hi(r[3]) >= s.time.a)));
      const wanted = now.length ? now : chosen.rows;
      if (wanted.length > 40) return {ask: refuse(s, 'previse', `За „${title}" у установи ${chosen.name} има ${count(wanted.length, 'упис', 'уписа', 'уписа')} у регистру. То је списак, а не један одговор. Додајте име особе или отворите регистар.`, {links: [{text: 'Регистар функционера', href: `${base}#/registar-imovine`}]})};
      const slug = {};
      for (const [ref, t, a, b] of chosen.rows.length > 40 ? wanted : chosen.rows) {
        const p = (await load(`lica-${ref[0]}.json`))[+ref.slice(1)];
        slug[p[0]] = p[2];
        const act = /^в\.? ?[дф]/i.test(inst.t[t]) ? 'вршилац дужности' : '';
        rows.push([p[4] || '', p[0], p[1], a, b, 0, [`r${p[0]}`], act, 'r']);
      }
      const many = /^(clan|sudij|zamenik|pomocnik|odbornik|poslanik|savetnik|narodni|drzavni|posebni)/.test(words(title)[0]);
      const head = {key: `u${chosen.k}`, label: `${title.toLowerCase()} / ${chosen.name}`, one: many ? 0 : 1, perm: /^(sudij|tuzil|pravobranil)/.test(words(title)[0]), r: rows.sort((x, y) => (lo(x[3]) < lo(y[3]) ? -1 : 1)), k: 'u', w: ''};
      s.how.push(`Функција: ${head.label}`, `Време: ${s.time ? s.time.text : 'није наведено, приказани су сви записи'}`);
      return {answer: holders(s, head, {slug, s: {}}, {key: {office: head.key, inst: chosen.name}})};
    }

    async function personOffices(who) {
      /* every recorded office of one person, register rows and profile entries, without doubles */
      const F = await load('funkcije.json'), out = [];
      const id = who.actor ? who.actor.id : who.register.profile || '', reg = who.actor ? D.reg[id] : who.register.id;
      const headRows = [];
      for (const [key, h] of Object.entries(F.heads)) for (const r of h.r) if ((id && r[0] === id) || (reg && String(r[1]) === String(reg))) headRows.push({key, head: Object.assign({key}, h, {label: h.l}), r});
      const mine = who.register || (reg ? await registerById(reg) : null);
      if (mine) {
        const inst = await load('ustanove.json');
        for (const [t, i, a, b] of mine.rows) {
          const twin = headRows.find((x) => x.r[8] === 'r' && x.r[3] === a && !x.done && (x.r[4] === b || !b));
          const isTwin = twin && (/^(министар|градоначелник|председник|први|потпредседник|гувернер|директор|в\.?д|генерални|заштитник)/i.test(inst.t[t]));
          if (isTwin) twin.done = true;
          const r = isTwin ? twin.r : [id, mine.id, mine.name, a, b, 0, [`r${mine.id}`], '', 'r'];
          const closed = !b && !isTwin && headRows.find((x) => x.r[8] === 'p' && x.r[4] && lo(x.r[3] || 0) <= lo(a) && hi(x.r[4]) >= lo(a) && titleLike(x.head.label, inst.t[t], inst.i[i]));
          if (closed) continue;
          out.push({key: isTwin ? twin.key : '', label: isTwin ? twin.head.label : `${/^[А-Ш][а-ш]/.test(inst.t[t]) ? inst.t[t].charAt(0).toLowerCase() + inst.t[t].slice(1) : inst.t[t]} / ${inst.i[i]}`, x: {r, name: r[2], from: r[3], to: r[4], open: !r[4]}});
        }
        F.slug[mine.id] = mine.slug;
      }
      for (const h of headRows) if (h.r[8] !== 'r' || !mine) out.push({key: h.key, label: h.head.label, x: h.r[8] === 'o' ? {r: h.r, name: h.r[2], only: true, seen: h.r[5]} : {r: h.r, name: h.r[2], from: h.r[3], to: h.r[4], open: !h.r[4]}});
      if (who.actor && /^mp-|^(dragan-djilas|aleksandar-cupic|nikola-selakovic)/.test(id)) {
        const P = await load('profili.json');
        const m = (P.e[id] || []).find((e) => /Потврђен.* посланички мандат у 15/.test(e[1]));
        if (m) out.push({key: 'poslanik', label: 'народни посланик, 15. сазив', x: {r: [id, 0, who.actor.name, m[0], 0, 0, [], '', 'p'], name: who.actor.name, from: m[0], to: 0, open: true}, src: pick(P.s, m[2])});
      }
      const at = (o) => String(o.x.from ? lo(o.x.from) : lo((o.x.r[5] || [o.x.to || '9999'])[0]));
      return {F, list: out.sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : a.label < b.label ? -1 : 1))};
    }
    function titleLike(label, title, inst) {
      const a = words(label)[0], b = words(title)[0];
      return a.slice(0, 8) === b.slice(0, 8) && words(label).slice(1).some((w) => w.length > 4 && words(`${title} ${inst}`).some((v) => sameWord(w, v)));
    }
    async function answerOffices(s, who, office) {
      const name = who.actor ? who.actor.name : who.register.name;
      const {F, list} = await personOffices(who);
      let rows = list;
      if (office) { rows = rows.filter((o) => o.key === office.key); s.how.push(`Функција: ${office.label}`); }
      const all = rows.length;
      if (s.time) { s.how.push(`Време: ${s.time.text}`); const heads = rows; rows = heads.filter((o) => officeRows({one: 0, perm: /^судија/i.test(o.label), r: [o.x.r]}, s.time)[0].hit); }
      const href = who.actor ? actorHref(who.actor) : registerHref(who.register.id);
      const links = [{text: who.actor ? `Профил: ${name}` : `Регистар: ${name}`, href}];
      if (who.actor && D.reg[who.actor.id]) links.push({text: 'Пријаве имовине и функције у регистру', href: registerHref(D.reg[who.actor.id])});
      const gaps = ['Ово су само функције уписане на профилу или у огледалу регистра функционера. Старији мандати често нису уписани, па списак није цела каријера.', ...s.notes];
      const key = {person: who.actor ? who.actor.id : `r${who.register.id}`, offices: [...new Set(rows.map((o) => o.key || o.label))], n: rows.length};
      const described = who.actor && !office && who.actor.role ? ` На профилу стоји опис: „${who.actor.role.replace(/[.\s]+$/, '')}".` : '';
      const twins = who.register ? ((await load('imenjaci.json'))[words(name.replace(/\([^)]*\)/g, ' ')).join(' ')] || 1) - 1 : 0;
      const others = twins ? ` Исто име у регистру ${twins % 10 === 1 && twins % 100 !== 11 ? 'носи' : 'носе'} још ${count(twins, 'особа', 'особе', 'особа')}; ово је запис само једне од њих.` : '';
      if (!rows.length && office && who.actor) {
        // an office the index has no term for may still be written on the profile: quote it, never deny it
        const P = await load('profili.json'), need = words(office.label).filter((w) => w.length > 4 && !/^(republike|srbije|poslova)$/.test(w));
        const told = (P.e[who.actor.id] || []).filter((e) => need.length && need.every((w) => words(e[1]).some((v) => sameWord(w, v) || v.slice(0, 8) === w.slice(0, 8))));
        if (told.length) return answer(s, 'funkcije-osobe', 'pregled', `${name}: међу мандатима нема периода за функцију „${office.label}"${s.time ? ` за време ${s.time.text.replace(/\.$/, '')}` : ''}, али је профил помиње. Прочитајте записе испод.`, {records: told.map(([d, body, ids, end]) => ({date: end ? `${showDate(d)} – ${showDate(end)}` : showDate(d), text: body, level: LEVELS.u, sources: pick(P.s, ids), href, where: 'Профил'})), total: told.length, gaps, links, key});
      }
      if (!rows.length) return answer(s, 'funkcije-osobe', 'nema', `${name}: ${office ? `у записима нема функције „${office.label}"` : 'нема ниједног уписаног мандата са датумом'}${s.time ? ` за време ${s.time.text.replace(/\.$/, '')}` : ''}${all && s.time ? ', али постоје записи за друго време' : ''}.${described}`, {gaps, links, key});
      const groups = new Map();
      for (const o of rows) { if (!groups.has(o.label)) groups.set(o.label, []); groups.get(o.label).push(o); }
      const parts = [...groups].map(([label, os]) => `${label} (${periods(os.map((o) => o.x))})`);
      const shown = parts.slice(0, 6);
      const sentence = `${name}${s.time ? `, ${s.time.text.replace(/\.$/, '')}` : ''}: ${shown.join('; ')}${parts.length > shown.length ? `; и још ${parts.length - shown.length}, на списку испод` : ''}.${others}`;
      return answer(s, 'funkcije-osobe', 'odgovor', sentence, {note: others.trim(), records: rows.map((o) => { const rec = officeRecord(o.x, {label: o.label}, F); if (o.src) rec.sources = o.src; rec.href = href; rec.text = `${o.label}${o.x.r[7] && !/према профилу/.test(o.x.r[7]) ? ` (${o.x.r[7]})` : ''}`; return rec; }), total: rows.length, gaps, links, key});
    }

    // ---------- cases and events ----------
    const caseFile = async (c) => { const n = caseFiles ? caseFiles.get(c.id) : caseGroup(c.id); if (!Number.isSafeInteger(n)) throw new Error('Предмет није учитан'); const g = await load(`predmeti-${n}.json`); if (caseFiles && (!g || g.n !== n || !Object.prototype.hasOwnProperty.call(g.c || {}, c.id))) throw new Error('Предмет није учитан'); g.c[c.id].ul.forEach((role, i) => { c.people[i][1] = role; }); return {body: g.c[c.id], s: g.s}; };
    function caseGroup(id) { let n = 0; [...id].forEach((ch, i) => { n += ch.codePointAt(0) * (i + 7); }); return n % D.groups[0]; }
    function eventRecord(e, c, pool) {
      const [date, text, ids, scheduled, level, , pos] = e;
      return {date: showDate(date), text, level: LEVELS[level], scheduled: !!scheduled, sources: pick(pool, ids), href: caseHref(c.id, pos), where: c.title};
    }
    /* The latest dated point about the proceedings of a case (flag of build_pitaj.py). For one person: the latest that names that person or
       nobody else of the accused; `other` is a later one that is only about somebody else. An event named first on the same day wins. */
    const ON_TRIAL = /осумњич|оптуж|окривљ|осуђен|ухапш|притвор|терет|кажњен/i;
    function lastStep(c, body, n) {
      const today = plainDay(D.edition), all = body.ev.map((e, i) => ({e, i})).filter(({e}) => !e[3] && e[7] && lo(e[0]) <= today && !/кандида|председничк\S* избор|избор\S* за председника/i.test(e[1]));
      const mine = (e) => n !== undefined && e[5].includes(n), order = (a, b) => hi(b.e[0]) - hi(a.e[0]) || (mine(b.e) ? 1 : 0) - (mine(a.e) ? 1 : 0) || b.i - a.i;
      all.sort(order);
      const accused = c.people.filter(([k, r]) => k !== n && ON_TRIAL.test(r)).map(([k]) => k), own = n === undefined ? all : all.filter(({e}) => mine(e) || !e[5].some((k) => accused.includes(k)));
      return {step: own.length ? own[0].e : null, named: own.length > 0 && mine(own[0].e), other: all.length && own.length && hi(all[0].e[0]) > hi(own[0].e[0]) ? all[0].e : all.length && !own.length ? all[0].e : null};
    }
    async function resolveCase(s, type, list) {
      const picked = s.picks.predmet && caseList.find((c) => c.id === s.picks.predmet);
      const typed = list || content(s).filter((x) => !CASE_WORDS.test(x.w));
      let r = findCases(typed);
      let fuzzy = false;
      if (!r.hits.length) { r = findCases(typed, {fuzzy: true}); fuzzy = true; }
      if (!r.hits.length) return null;
      eat(typed); eatRe(s, CASE_WORDS);
      if (picked && [...r.hits, ...(r.others || [])].includes(picked)) { s.how.push(`Предмет: ${picked.title} (ваш избор)`); return {c: picked}; }
      const dated = !r.sure && !fuzzy && r.hits.length > 1 && s.time && s.time.d && s.time.d.length === 4 ? r.hits.filter((c) => words(c.title).includes(s.time.d)) : [];
      if (dated.length === 1) { s.time = null; s.how.push(`Предмет: ${dated[0].title} (једини међу сличнима са том годином у наслову)`); return {c: dated[0]}; }
      if (!r.sure) return {ask: choose(s, type, 'predmet', r.hits.length === 1 ? `Најближи предмет речима ${quoted(typed)} је овај. Мислите ли на њега?` : `Више предмета одговара речима ${quoted(typed)}. На који мислите?`, r.hits.slice(0, 12).map((c) => ({text: c.title, hint: c.status, value: c.id})))};
      const c = r.hits[0];
      if (r.others && r.others.length) s.notes.push(`Исте речи носе и други предмети: ${r.others.slice(0, 4).map((x) => `„${x.title}"`).join(', ')}.`);
      s.how.push(`Предмет: ${c.title}${fuzzy ? ` (написано ${quoted(typed)}, разлика у једном слову)` : ''}`);
      return {c};
    }
    /* „надстрешница оптужница": dated points of the case that mention the asked word. */
    const FOCUS = {optuzn: /оптуж|оптуж|терет/i, presud: /пресу|осуђ|осуд|ослоб|казн/i, sudj: /суђењ|рочишт|претрес|суд /i, hapsen: /ухапш|хапш|привед|притвор/i, istrag: /истраг|истраж|тужилашт/i, ugovor: /уговор|анекс/i, nabavk: /набав|тендер|понуд/i, tender: /набав|тендер|понуд/i, zalb: /жалб|апелац/i, revizij: /ревиз/i, svedo: /сведо/i, vestac: /вештач/i, odgovor: /оптуж|осумњич|терет|пресу/i, krivicn: /кривичн/i};
    const focusOf = (t) => { for (const x of t) for (const [k, re] of Object.entries(FOCUS)) if (x.w.startsWith(k)) return {raw: x.raw, re}; return null; };
    async function answerCase(s, c, partial, guilt) {
      const {body, s: pool} = await caseFile(c);
      const focus = focusOf(s.t.filter((x) => !c.proper.has(x.w)));
      const past = body.ev.filter((e) => !e[3] && lo(e[0]) <= plainDay(D.edition)), last = lastStep(c, body).step || past[past.length - 1];
      const ahead = body.ev.filter((e) => e[3] && hi(e[0]) >= plainDay(D.edition));
      s.how.push('Питање: стање предмета');
      const sentence = `${c.title}: ${c.status}${/[.!?]$/.test(c.status) ? '' : '.'} Стање на дан ${showDate(c.asOf) || 'није уписано'}. ${past.length ? `Последња забележена тачка: ${showDate(past[past.length - 1][0])}` : 'Нема датираних тачака.'}`;
      const about = focus ? past.filter((e) => focus.re.test(e[1])) : [];
      const words3 = focus && past.length && (about.length || !focus.re.test(`${c.status} ${c.title}`)) ? ` На реч „${focus.raw}" ${about.length ? `${plural(about.length, 'се односи', 'се односе', 'се односи')} ${count(about.length, 'тачка', 'тачке', 'тачака')}; последња је ${showDate(about[about.length - 1][0])}` : 'у датираним тачкама нема ничега; то не значи да се није десило.'}` : '';
      const chosen = [...new Set([...about.slice(-6).reverse(), ...past.slice(-6).reverse()])].slice(0, 9);
      const records = [...chosen, ...ahead].map((e) => eventRecord(e, c, pool));
      if (focus) s.how.push(`Прво су тачке које помињу „${focus.raw}" или исту радњу другим речима, затим најновије`);
      // Who is guilty: say first that the site does not decide guilt, and what the recorded outcome is
      if (guilt) s.how.push('Питање о кривици: прочитано као „шта записи кажу о поступку и исходу"');
      const intro = partial ? `${partial} ` : guilt ? `Сајт не утврђује кривицу; то чини само правноснажна пресуда. ${cap(OUTCOME[c.outcome])}. ` : '';
      return answer(s, partial ? 'pregled' : 'predmet', partial ? 'pregled' : 'odgovor', `${intro}${sentence}${words3 ? `${/\.$/.test(sentence) ? '' : '.'}${words3}` : ''}`, {lead: `${partial ? 'Одговор на то питање нисам нашао у запису. Стање предмета ' : ''}${partial ? `„${c.title}"` : c.title}: ${c.status.replace(/[.\s]+$/, '')}${c.asOf ? ` (стање на дан ${showDate(c.asOf)})` : ''}.`, note: guilt ? `Сајт не утврђује кривицу; то чини само правноснажна пресуда. ${cap(OUTCOME[c.outcome])}.` : '',
        records, total: body.ev.length, actions: caseActions(c), facts: [['Стање', c.status], ['На дан', showDate(c.asOf) || 'није уписано'], [last && last[7] ? 'Последњи запис о поступку' : 'Последњи запис', last ? `${showDate(last[0])} ${last[1]}` : 'нема датираних тачака'], ...(ahead.length ? [['Заказано', ahead.map((e) => `${showDate(e[0])} ${e[1]}`).join(' ')]] : []), ['Правни исход', cap(OUTCOME[c.outcome])], ['Шта је непознато', body.unk || 'није посебно уписано']],
        gaps: [NOT_VERDICT, 'Стање важи за дан који је уписан. Каснији кораци могу да недостају.', ...s.notes], links: [{text: 'Цео предмет, са свим тачкама и учесницима', href: caseHref(c.id)}, {text: 'Сви предмети', href: `${base}#/slucajevi`}], key: {case: c.id, outcome: c.outcome, asOf: c.asOf, last: last ? last[0] : ''}});
    }
    async function answerEvents(s, {c, who}) {
      const time = s.time, today = plainDay(D.edition);
      const inside = (d) => !time || (lo(d) >= time.a && hi(d) <= time.b);
      const maybe = (d) => !!time && !inside(d) && lo(d) <= time.b && hi(d) >= time.a;
      s.how.push('Питање: датирани догађаји', `Време: ${time ? time.text : 'није наведено, приказан је цео распон'}`);
      const pool = c ? [c] : who ? caseList.filter((x) => x.people.some(([n]) => n === who.i)) : caseList;
      const need = pool.filter((x) => x.events.some(([d]) => inside(d) || maybe(d)));
      const rows = [];
      let other = 0, wide = 0;
      for (const x of need) {
        const {body, s: src} = await caseFile(x);
        for (const e of body.ev) if (inside(e[0]) || maybe(e[0])) {
          if (who && !e[5].includes(who.i)) { if (inside(e[0])) other += 1; continue; }
          if (!inside(e[0])) { wide += 1; continue; }
          rows.push([lo(e[0]), e[0], eventRecord(e, x, src)]);
        }
      }
      if (who) {
        const P = await load('profili.json');
        for (const [d, text, ids] of P.e[who.id] || []) if (inside(d) && !rows.some((r) => r[1] === d && r[2].text === text)) rows.push([lo(d), d, {date: showDate(d), text, level: LEVELS.u, sources: pick(P.s, ids), href: actorHref(who), where: `Профил: ${who.name}`}]);
      }
      rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1].length - b[1].length));
      if (s.newest) rows.reverse();
      const subject = c ? `У предмету „${c.title}"` : who ? `Уз име ${who.name}` : 'На сајту';
      const when = time ? ` ${/^(од|после|пре) /.test(time.text) ? 'за време' : 'за'} ${time.text.replace(/\.$/, '')}` : '';
      const key = {n: rows.length, cases: [...new Set(rows.map((r) => r[2].where))], case: c && c.id, person: who && who.id};
      const links = [];
      if (c) links.push({text: 'Цео предмет', href: caseHref(c.id)});
      if (who) links.push({text: `Профил: ${who.name}`, href: actorHref(who)});
      if (time) links.push({text: `Година ${time.a.slice(0, 4)} на сајту`, href: `${base}#/godine/${time.a.slice(0, 4) > '1990' ? time.a.slice(0, 4) : time.b.slice(0, 4)}`});
      const gaps = ['Ово су само тачке уписане у предмете и профиле на сајту, не све вести из тог времена.'];
      if (time && time.b > today) gaps.push('Тражено време траје и после дана овог издања.');
      if (wide) gaps.push(`За ${count(wide, 'тачку', 'тачке', 'тачака')} извор даје само годину или месец, па не знамо да ли припада траженом времену. Није убројано.`);
      if (other) gaps.push(`У предметима у којима се појављује ${who.name} има још ${count(other, 'тачка', 'тачке', 'тачака')} из тог времена које то име не помињу. Нису убројане.`);
      // „ЕКСПО 2027": the year belongs to the name of the case, not to the question
      if (!rows.length && c && time && time.d && time.d.length === 4 && c.title.includes(time.d)) return answerCase(s, c);
      if (!rows.length) return answer(s, 'dogadjaji', 'nema', `${subject} нема забележених догађаја${when}. То не значи да се ништа није десило.`, {gaps: [...gaps, ...s.notes], links, key});
      const names = key.cases.length;
      const sched = rows.filter((r) => r[2].scheduled).length;
      const sentence = `${subject} ${plural(rows.length, 'је забележена', 'су забележене', 'је забележено')} ${count(rows.length, 'тачка', 'тачке', 'тачака')}${when}${!c && names > 1 ? `, у ${count(names, 'запису', 'записа', 'записа')}` : ''}${sched ? ` (${sched} ${plural(sched, 'заказана', 'заказане', 'заказаних')})` : ''}.`;
      const seen = rows.filter((r) => !r[2].scheduled), fresh = seen.length && (s.newest || who) ? seen.reduce((p, q) => (q[0] > p[0] ? q : p)) : null;
      const lead = fresh ? `${who ? `Последње забележено уз име ${who.name}${when}` : 'Најновије на сајту'}: ${fresh[2].date.replace(/\.$/, '')}. ${fresh[2].text}` : rows.length === 1 ? `${rows[0][2].date.replace(/\.$/, '')}: ${rows[0][2].text}` : seen.length ? `${sentence} Последња: ${seen[seen.length - 1][2].date.replace(/\.$/, '')}: ${seen[seen.length - 1][2].text}` : '';
      return answer(s, 'dogadjaji', 'odgovor', sentence, {lead, records: rows.map((r) => r[2]), total: rows.length, gaps: [...gaps, ...s.notes], links, key});
    }
    const casesOf = (e) => caseList.filter((c) => c.people.some(([n]) => n === e.i));
    const roleIn = (c, e) => c.people.find(([n]) => n === e.i)[1];
    /* A surname in a case title is a lead for the reader, never a recorded role. */
    const titledCases = (e, own) => { const last = e.n[e.n.length - 1]; return e.kind === 'p' && last.length > 3 ? caseList.filter((c) => !own.includes(c) && words(c.title).some((w) => caseWord(last, w))) : []; };
    const titledNote = (list) => `Презиме стоји у наслову ${count(list.length, 'предмета', 'предмета', 'предмета')} у ${list.length === 1 ? 'коме' : 'којима'} овај профил нема уписану улогу: ${list.slice(0, 3).map((c) => `„${c.title}"`).join(', ')}. Исто презиме није доказ да је реч о истој особи.`;
    async function answerCasesOf(s, e, guilt) {
      let list = casesOf(e);
      if (!s.about && s.near) s.about = s.near.filter((c) => list.includes(c)).sort((p, q) => (lo(q.asOf || 0) > lo(p.asOf || 0) ? 1 : -1))[0] || s.near[0];
      if (s.about) { list = [...list.filter((c) => c === s.about), ...list.filter((c) => c !== s.about)]; s.notes.unshift(list[0] === s.about ? `Предмет из питања, „${s.about.title}", стоји први.` : `${e.name} нема уписану улогу у предмету из питања, „${s.about.title}".`); }
      if (s.time) { s.how.push(`Време: ${s.time.text} (предмет има бар једну тачку у том времену)`); list = list.filter((c) => c.events.some(([d]) => lo(d) <= s.time.b && hi(d) >= s.time.a)); }
      s.how.push(guilt ? 'Питање о кривици: прочитано као „шта записи кажу о поступцима и исходима"' : 'Питање: у којим предметима се актер појављује');
      const records = [];
      for (const c of list) {
        const {body, s: pool} = await caseFile(c);
        records.push({date: showDate(c.asOf), text: `${c.title}. Улога у запису: ${roleIn(c, e)}`, level: guilt ? cap(OUTCOME[c.outcome]) : '', note: guilt ? `Стање предмета: ${c.status}` : c.status, sources: pick(pool, body.src).slice(0, guilt ? 3 : 2), href: caseHref(c.id)});
      }
      const titled = titledCases(e, casesOf(e));
      const links = [{text: `Профил: ${e.name}`, href: actorHref(e)}, ...titled.slice(0, 4).map((c) => ({text: `Предмет: ${c.title}`, href: caseHref(c.id)})), {text: 'Сви предмети', href: `${base}#/slucajevi`}];
      if (titled.length) s.notes.push(titledNote(titled));
      const actions = [...actorActions([e]), ...list.filter((c) => c.requests).slice(0, 2).map((c) => ({text: `Затражи документ: ${c.title}`, href: askHref(c)}))];
      const key = {person: e.id, cases: list.map((c) => c.id), n: list.length};
      const gaps = ['Појављивање у предмету није исто што и оптужба: улога може бити сведок, оштећени, орган или коментатор.', ...(guilt ? [NOT_VERDICT, 'Исход је исход целог предмета и не мора да се односи на ову особу. Поступци којих нема на сајту овде се не виде.'] : ['Списак покрива само предмете обрађене на сајту.']), ...s.notes];
      const head = guilt ? 'Сајт не утврђује кривицу; то чини само правноснажна пресуда. ' : '';
      /* The first line about guilt says only what is recorded: the role and the state of the proceedings. „No final conviction" is
         said only when no case of theirs ends in one; where one does, the recorded role is quoted and decides nothing by itself. */
      const brief = (c) => `${roleIn(c, e).replace(/[.\s]+$/, '')}; стање предмета „${c.title}": ${c.status.replace(/[.\s]+$/, '')}`;
      const last = list.slice().sort((p, q) => (p === s.about ? -1 : q === s.about ? 1 : lo(q.asOf || 0) > lo(p.asOf || 0) ? 1 : -1)), final = list.filter((c) => c.outcome === 'CONVICTED_FINAL');
      const lead = !list.length ? '' : !guilt ? `${e.name} има уписану улогу у ${count(list.length, 'предмету', 'предмета', 'предмета')}: ${last.slice(0, 3).map((c) => `„${c.title}"`).join(', ')}${list.length > 3 ? ' и други' : ''}.`
        : list.length === 1 ? `${e.name}: ${brief(list[0])}.` : final.length ? `${e.name} се појављује у ${count(list.length, 'предмету', 'предмета', 'предмета')}; у ${final.length === 1 ? 'једном постоји' : `${final.length} постоји`} правноснажна осуда, а улога у њему је: ${roleIn(final[0], e).replace(/[.\s]+$/, '')}.`
          : `${e.name} се појављује у ${count(list.length, 'предмету', 'предмета', 'предмета')}, без иједне уписане правноснажне осуде; ${s.about && list.includes(s.about) ? 'у предмету из питања' : 'најновије'}: ${brief(last[0])}.`;
      if (!list.length) return answer(s, guilt ? 'krivica' : 'predmeti-aktera', 'nema', `${head}${e.name}: у предметима на сајту нема уписане улоге${s.time ? ` за ${s.time.text.replace(/\.$/, '')}` : ''}.${titled.length ? ` ${titledNote(titled)}` : ''}${guilt ? ' То није ни потврда ни порицање.' : ''}`, {links, key, gaps, actions});
      return answer(s, guilt ? 'krivica' : 'predmeti-aktera', 'odgovor', `${head}${e.name} има уписану улогу у ${count(list.length, 'предмету', 'предмета', 'предмета')} на сајту. ${guilt ? 'Уз сваки стоје улога, стање и исход како су забележени.' : 'Уз сваки стоји забележена улога.'}`, {lead, note: guilt ? 'Сајт не утврђује кривицу; то чини само правноснажна пресуда. Улога у предмету може бити и сведок, оштећени или орган.' : 'Појављивање у предмету није исто што и оптужба.', records, total: list.length, gaps, links, key, actions});
    }
    async function answerLink(s, a, b) {
      let n = 0; const key = [a.id, b.id].sort().join('~');
      [...key].forEach((ch, i) => { n += ch.codePointAt(0) * (i + 7); });
      const g = await load(`veze-${n % D.groups[1]}.json`);
      const ties = g.t.filter((t) => (t[1] === a.i && t[2] === b.i) || (t[1] === b.i && t[2] === a.i));
      const shared = caseList.filter((c) => c.people.some(([x]) => x === a.i) && c.people.some(([x]) => x === b.i));
      s.how.push(`Питање: шта у записима спаја „${a.name}" и „${b.name}"`);
      const records = ties.map((t) => ({date: t[4], text: `${entities[t[1]].name} → ${entities[t[2]].name}: ${t[3]}${t[6] && t[6] !== t[3] ? `. ${t[6]}` : ''}`, level: LEVELS[t[5]], sources: pick(g.s, t[7]), href: `${base}#/veza/${encodeURIComponent(a.id)}~${encodeURIComponent(b.id)}`, where: 'Непосредна веза'}));
      for (const c of shared) { const {body, s: pool} = await caseFile(c); records.push({date: showDate(c.asOf), text: `${c.title}. ${a.name}: ${roleIn(c, a)} ${b.name}: ${roleIn(c, b)}`, level: 'заједнички предмет, није доказ међусобног односа', sources: pick(pool, body.src).slice(0, 2), href: caseHref(c.id), where: 'Заједнички предмет'}); }
      const links = [{text: 'Дужи пут између њих, корак по корак', href: `${base}#/veza/${encodeURIComponent(a.id)}~${encodeURIComponent(b.id)}`}, {text: `Профил: ${a.name}`, href: actorHref(a)}, {text: `Профил: ${b.name}`, href: actorHref(b)}];
      const k = {a: a.id, b: b.id, ties: ties.length, shared: shared.map((c) => c.id)};
      const gaps = ['Рачунају се само уписане везе са извором и заједнички предмети. Заједнички предмет не значи да су сарађивали.', 'Дужи ланци преко трећих особа и фирми нису овде, већ на страници „Веза".', ...s.notes];
      if (!records.length) return answer(s, 'veza', 'nema', `У записима нема непосредне везе ни заједничког предмета за: ${a.name} и ${b.name}. То не значи да веза не постоји.`, {actions: actorActions([a, b]), links, key: k, gaps});
      const sentence = `${a.name} и ${b.name}: ${ties.length ? `${count(ties.length, 'непосредна забележена веза', 'непосредне забележене везе', 'непосредних забележених веза')}` : 'нема непосредне забележене везе'}, ${shared.length ? count(shared.length, 'заједнички предмет', 'заједничка предмета', 'заједничких предмета') : 'нема заједничких предмета'}.`;
      const t0 = ties[0], lead = t0 ? `${entities[t0[1]].name} → ${entities[t0[2]].name}: ${t0[3].replace(/[.\s]+$/, '')}${t0[4] ? ` (${String(t0[4]).replace(/[.\s]+$/, '')})` : ''}${LEVELS[t0[5]] && t0[5] !== 'c' ? `, ${LEVELS[t0[5]]}` : ''}.` : `${a.name} и ${b.name}: у записима нема непосредне везе, али ${shared.length === 1 ? 'деле предмет' : `деле ${count(shared.length, 'предмет', 'предмета', 'предмета')}, први је`} „${shared[0].title}".`;
      return answer(s, 'veza', 'odgovor', sentence, {lead, note: 'Заједнички предмет не значи да су сарађивали.', actions: actorActions([a, b]), records, total: records.length, gaps, links, key: k});
    }
    /* Overview of one actor: description, offices, cases with the recorded role, last dated points. Used for „ко је X" and,
       with `partial`, when the actor is known but the rest of the question is not: then the status says so. */
    async function answerWho(s, who, partial) {
      const type = partial ? 'pregled' : 'ko-je', status = partial ? 'pregled' : 'odgovor', intro = partial ? `${partial} ` : '';
      if (who.register) {
        const a = await answerOffices(s, who);
        return partial ? Object.assign(a, {type, status, sentence: `${intro}${a.sentence}`}) : a;
      }
      const e = who.actor, P = await load('profili.json'), list = casesOf(e).slice().sort((x, y) => (lo(y.asOf || 0) > lo(x.asOf || 0) ? 1 : -1));
      s.how.push(partial ? 'Питање није прочитано у целини, па је приказан преглед актера' : 'Питање: ко је то');
      const kindName = {p: 'особа', f: 'фирма', s: 'странка', i: 'установа или организација', l: 'изборна листа', g: 'посланичка група'};
      const rows = (P.e[e.id] || []).map(([d, text, ids, end]) => [lo(d), {date: end ? `${showDate(d)} – ${showDate(end)}` : showDate(d), text, level: LEVELS.u, sources: pick(P.s, ids), href: actorHref(e), where: 'Профил'}]);
      for (const c of list) {
        const {body, s: pool} = await caseFile(c);
        for (const v of body.ev) if (v[5].includes(e.i) && !v[3] && lo(v[0]) <= plainDay(D.edition)) rows.push([lo(v[0]), eventRecord(v, c, pool)]);
      }
      rows.sort((x, y) => (x[0] > y[0] ? -1 : x[0] < y[0] ? 1 : 0));
      const blocks = [], options = [];
      if (e.kind === 'p' && ((D.of[e.id] || []).length || D.reg[e.id])) {
        const mine = (await personOffices({actor: e})).list.slice().reverse();
        if (mine.length) blocks.push({title: `Функције у записима (${mine.length})`, items: mine.slice(0, 5).map((o) => ({text: cap(o.label), note: period(o.x)}))});
        options.push({text: 'Све забележене функције, са изворима', q: `Функције: ${e.name}`});
      }
      if (list.length) blocks.push({title: `Предмети у којима има уписану улогу (${list.length})`, items: list.slice(0, 6).map((c) => ({text: c.title, note: `Улога у запису: ${roleIn(c, e)} Стање: ${c.status}`, href: caseHref(c.id)}))});
      if (list.length) options.push({text: `У којим предметима се појављује (${list.length})`, q: `У којим предметима се појављује ${e.name}`});
      const titled = titledCases(e, list);
      if (titled.length) s.notes.push(titledNote(titled));
      const actions = [...actorActions([e]), ...list.filter((c) => c.requests).slice(0, 2).map((c) => ({text: `Затражи документ: ${c.title}`, href: askHref(c)}))];
      return answer(s, type, status, `${intro}${e.name} (${kindName[e.kind]}): ${e.role.replace(/[.\s]+$/, '')}. ${list.length ? `Има уписану улогу у ${count(list.length, 'предмету', 'предмета', 'предмета')} на сајту.` : 'Нема уписану улогу у предметима на сајту.'}`, {
        lead: `${partial ? 'Одговор на то питање нисам нашао у запису. ' : ''}${e.name}: ${e.role.replace(/[.\s]+$/, '')}.`,
        records: rows.slice(0, 8).map((r) => r[1]), total: Math.min(8, rows.length), blocks, actions, gaps: ['Опис је онај који стоји на профилу и важи за време у ком је писан.', ...(list.length ? ['Улога у предмету није исто што и оптужба: може бити сведок, оштећени, орган или коментатор.'] : []), ...s.notes],
        links: [{text: `Профил: ${e.name}`, href: actorHref(e)}, ...titled.slice(0, 3).map((c) => ({text: `Предмет: ${c.title}`, href: caseHref(c.id)}))], options: options.map((o) => Object.assign({hint: '', pick: {}}, o)), key: {person: e.id, cases: list.map((c) => c.id)}});
    }

    // ---------- counts ----------
    async function answerCount(s) {
      const events = has(s, /^dogadjaj|^tack/);
      eatRe(s, /^(koliko|predmet\w*|slucaj\w*|afer\w*|dogadjaj\w*|tack\w*|broj|ukupno|nalazi|sajtu|evidentiran\w*|zabelezen\w*|upisan\w*|obradjen\w*|postoji|vodi|osobe?|oblast\w*|tem[aeiu]|poce\w*|odnos[ei]|odnosi)$/);
      let outcome = '';
      const text = phrase(s);
      if (/\b(nema|nemaju|bez|nepoznat\w*|neutvrdjen\w*|nije) (\w+ )?(\w+ )?(ishod|ishoda|epilog\w*|presud\w*)|ishod (je )?nepoznat/.test(text)) { outcome = 'UNKNOWN'; eatRe(s, /^(nema|nemaju|bez|nepoznat\w*|neutvrdjen\w*|nije|ishod\w*|epilog\w*|pravn\w*|poznat\w*|utvrdjen\w*|presud\w*|jos)$/); if (/presud/.test(text)) s.notes.push('Питање каже „пресуда"; рачунат је правни исход предмета, а он обухвата и ослобађање и обуставу.'); }
      else if (/pravnosnazn\w* (osud|osudj|presud)|pravosnazn\w* (osud|osudj|presud)|osudjujuc/.test(text)) { outcome = 'CONVICTED_FINAL'; eatRe(s, /^(prav[no]*snazn\w*|osud\w*|osudj\w*|presud\w*|zavrsen\w*|okoncan\w*)$/); if (/pravn?osnazn\w* presud/.test(text)) { outcome = 'FINAL'; } }
      else if (/oslobadj|oslobodj/.test(text)) { outcome = 'ACQUITTED_FINAL'; eatRe(s, /^(prav[no]*snazn\w*|oslob\w*|presud\w*|zavrsen\w*|okoncan\w*)$/); }
      else if (/obustavljen|odbacen/.test(text)) { outcome = 'DISMISSED'; eatRe(s, /^(obustavljen\w*|odbacen\w*|je|zavrsen\w*)$/); }
      const spans = findActors(s, {people: true, others: true});
      let e = null;
      if (spans.length === 1) {
        if ((spans[0].ents.length > 1 || spans[0].partial) && !s.picks.lice) return choosePerson(s, 'lice', spans[0], spans[0].ents, 'broj');
        e = spans[0].ents.find((x) => x.id === s.picks.lice) || spans[0].ents[0];
        eatRe(s, /^(pojavljuje|pominje|ucestvuje|ucesnik\w*|spominje)$/);
      }
      let category = null;
      const left = content(s);
      if (left.length) {
        const cats = [...new Set(caseList.map((c) => c.category))].filter((c) => left.every((x) => words(c).some((w) => sameWord(x.w, w))));
        const whole = cats.filter((c) => words(c).length === left.length);
        if (whole.length === 1) cats.splice(0, cats.length, whole[0]);
        if (cats.length === 1 && words(cats[0]).filter((w) => w.length > 3).length <= left.length + 1) { category = cats[0]; eat(left); } else return unread(s, left);
      }
      let list = caseList;
      const parts = [];
      if (outcome) { list = list.filter((c) => (outcome === 'FINAL' ? /_FINAL$/.test(c.outcome) : c.outcome === outcome)); parts.push(outcome === 'FINAL' ? 'исход је правноснажан (осуда или ослобађање)' : OUTCOME[outcome]); }
      if (e) { list = list.filter((c) => c.people.some(([n]) => n === e.i)); parts.push(`међу учесницима је ${e.name}`); }
      if (category) { list = list.filter((c) => c.category === category); parts.push(`област је „${category}"`); }
      const time = s.time, inside = (d) => lo(d) >= time.a && hi(d) <= time.b;
      if (events) {
        if (outcome || category || e) return unread(s, s.t.filter((x) => x.w.length > 3).slice(0, 2));
        const n = caseList.reduce((sum, c) => sum + c.events.filter(([d]) => !time || inside(d)).length, 0), inCases = caseList.filter((c) => c.events.some(([d]) => !time || inside(d))).length;
        s.how.push(`Бројање: датиране тачке у предметима${time ? `, ${time.text}` : ''}`);
        return answer(s, 'broj', 'odgovor', `${time ? `За ${time.text.replace(/\.$/, '')}` : 'Укупно'}: ${count(n, 'датирана тачка', 'датиране тачке', 'датираних тачака')} у ${count(inCases, 'предмету', 'предмета', 'предмета')}.`, {gaps: ['Број говори колико је тачака уписано на сајт, не колико се догађаја стварно десило.'], links: [{text: 'Хронологија', href: `${base}#/hronologija`}], key: {n, cases: inCases}});
      }
      let first = null, any = null;
      if (time) { any = list.filter((c) => c.events.some(([d]) => inside(d))); first = list.filter((c) => c.events.length && inside(c.events[0][0])); }
      const shown = first || list;
      s.how.push(`Бројање: предмети${parts.length ? ` у којима ${parts.join(' и ')}` : ''}`);
      if (time) s.how.push(`Време: ${time.text}. „Из" тог времена значи да је најранија уписана тачка предмета тада`);
      const sentence = time ? `${cases(first.length)} ${plural(first.length, 'почиње', 'почињу', 'почиње')} у том времену (${time.text.replace(/\.$/, '')}) по најранијој уписаној тачки. Бар једну тачку из тог времена има ${cases(any.length)}.` : `${cases(list.length)} од укупно ${caseList.length}${parts.length ? `: ${parts.join('; ')}` : ' на сајту'}.`;
      const gaps = ['Броје се само предмети обрађени на сајту, а не сви предмети у Србији.'];
      if (outcome === 'UNKNOWN') gaps.push(`Још ${cases(caseList.filter((c) => c.outcome === 'NOT_APPLICABLE').length)} нема правни исход јер нису судски предмети; нису убројани.`);
      if (time) gaps.push('Година је година најраније уписане тачке. Сам догађај или поступак могао је почети раније.');
      return answer(s, 'broj', 'odgovor', sentence, {records: shown.slice().sort((a, b) => (a.title < b.title ? -1 : 1)).map((c) => ({date: c.events.length ? showDate(c.events[0][0]) : '', text: c.title, level: cap(OUTCOME[c.outcome]), note: c.status, sources: [], href: caseHref(c.id)})), total: shown.length, gaps: [...gaps, ...s.notes], links: [{text: 'Сви предмети', href: `${base}#/slucajevi`}], key: {n: shown.length, any: any ? any.length : null, outcome, person: e && e.id}});
    }

    // ---------- media money ----------
    const rsd = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2).replace('.', ',')} млрд РСД` : n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} мил. РСД` : `${number(n)} РСД`);
    async function answerMedia(s) {
      if (!D.has.mediji) return refuse(s, 'nema-podataka', 'Подаци о медијским конкурсима нису део овог издања.');
      const M = await load('konkursi.json');
      eatRe(s, /^(koliko|javn\w*|novac|novc\w{1,2}|para|pare|parama|dinar\w*|konkurs\w*|sredst\w*|projekt\w*|medij|mediji|medija|mediju|medije|medijima|medijsk\w*|sufinansiranj\w*|dobi\w*|dobij\w*|dodeli\w*|dodelj\w*|dala|dao|dalo|dali|daje|daju|gradov\w*|izdvoji\w*|izdvaj\w*|potrosi\w*|budzet\w*|opstin\w*|grad|gradu|grada|sadrzaj\w*|ukupno|novca|isplati\w*|drzav\w*)$/);
      const most = has(s, /^dobi/) && has(s, /^najvise$/) ? eatRe(s, /^najvise$/) : 0;
      // „Данас" is a newspaper here, not a day
      const left = s.t.filter((x) => !x.used && (!STOP.has(x.w) || x.w === 'danas') && !/^(srbij\w)$/.test(x.w));
      const placeOf = (list) => M.bodies.map((b, i) => ({i, b, w: words(b[0])})).filter((x) => list.length && list.every((t) => x.w.some((w) => sameWord(t.w, w))) && (x.w.length <= list.length || list.length > 1));
      const tv = (w) => (w === 'tv' ? 'televizija' : w);
      const outletOf = (raw) => { const list = raw.map((t) => (/^hepi(ja|ju|jem)?$/.test(t.w) ? Object.assign({}, t, {w: 'happy'}) : t)); const clean = (w) => w.filter((v) => !/^(rs|com|net|info|internet|portal|tv|televizija|radio|rtv|dnevni|list|nedeljnik|www)$/.test(v)); return M.outlets.map((o, i) => ({i, o, w: words(o).map(tv)})).filter((x) => x.w.length && list.length && list.every((t) => x.w.some((w) => same(tv(t.w), w)))).map((x) => Object.assign(x, {full: x.w.length === list.length, core: clean(x.w).length === clean(list.map((t) => t.w)).length})); };
      let body = null, outlet = null, rest = left;
      const splits = [];
      for (let k = 0; k <= left.length; k += 1) splits.push([left.slice(0, k), left.slice(k)], [left.slice(k), left.slice(0, k)]);
      const solved = [];
      for (const [p, o] of splits) {
        const ps = p.length ? placeOf(p) : [null], os = o.length ? outletOf(o) : [null];
        if (ps.length && os.length) solved.push({ps, os, p, o});
      }
      if (left.length) {
        if (!solved.length) return unread(s, left);
        solved.sort((x, y) => (x.o.length - y.o.length) || (x.ps.length + x.os.length - y.ps.length - y.os.length));
        const asked = has(s, /^(medij|televiz|radio|tv|portal|list|novin)/) && false;
        const named = left.length > 1 && left.some((x) => /^(tv|televizij\w*|radi[oj]\w*|rtv|portal\w*|novin\w*)$/.test(x.w)) ? solved.find((x) => !x.p.length && x.os.some((o) => o && o.full)) : null;
        const plan = named || solved[asked ? solved.length - 1 : 0];
        rest = [];
        let ps = plan.ps.filter(Boolean), os = plan.os.filter(Boolean);
        const wholeP = ps.filter((x) => x.w.length === plan.p.length);
        if (wholeP.length === 1) ps = wholeP;
        const full = os.filter((x) => x.full);
        const pickedP = ps.find((x) => String(x.i) === s.picks.mesto), pickedO = os.find((x) => String(x.i) === s.picks.medij);
        if (pickedP) ps = [pickedP];
        if (pickedO) os = [pickedO];
        else if (full.length === 1) { if (os.length > 1) s.notes.push(`Датотека сличне називе води одвојено (${os.filter((x) => x !== full[0]).slice(0, 5).map((x) => `„${x.o}"`).join(', ')}${os.length > 6 ? ' и друге' : ''}). Нису сабрани.`); os = full; }
        if (ps.length > 1) return choose(s, 'mediji', 'mesto', 'Више органа одговара том имену. На који мислите?', ps.slice(0, 12).map((x) => ({text: x.b[1], value: x.i})));
        if (os.length > 1) return choose(s, 'mediji', 'medij', `Датотека има више назива који одговарају речима ${quoted(plan.o)}. Не сабирам их, јер исти назив не мора бити исти медиј.`, os.slice(0, 14).map((x) => ({text: x.o, value: x.i})));
        body = ps[0] || null; outlet = os[0] || null;
        eat(left);
      }
      const time = s.time, years = [];
      for (let y = 2015; y <= 2022; y += 1) if (!time || (time.a <= `${y}1231` && time.b >= `${y}0101`)) years.push(String(y));
      const link = body ? `${base}#/konkursi?organ=${encodeURIComponent(body.b[0])}` : outlet ? `${base}#/konkursi?medij=${encodeURIComponent(outlet.o)}` : `${base}#/konkursi`;
      const links = [{text: 'Сви редови датотеке на страници „Конкурси"', href: link}];
      const gaps = ['Датотека покрива 2015–2022. За касније године нема података.', 'Додељен новац није исто што и исплаћен. Додела на конкурсу није знак неправилности.', 'Други јавни новац за медије (реклама, набавке, порески репрограми) није овде.', ...s.notes];
      const what = [body ? `орган: ${body.b[1]}` : 'сви органи', outlet ? `медиј: ${outlet.o}` : 'сви медији'];
      s.how.push(`Медијски конкурси, ${what.join(', ')}`, `Време: ${time ? time.text : 'све године у датотеци, 2015–2022'}`);
      if (time && time.d && time.d.length > 4) return refuse(s, 'nema-podataka', 'Датотека о медијским конкурсима има само годину, не и месец или дан. Питајте за целу годину.', {links});
      if (!years.length) return answer(s, 'mediji', 'nema', `За ${time.text.replace(/\.$/, '')} нема података: датотека о медијским конкурсима покрива 2015–2022.`, {gaps, links, key: {rsd: 0}});
      const perYear = new Map(years.map((y) => [y, [0, 0]])), split = new Map();
      for (const [b, ys] of Object.entries(M.rows)) if (!body || +b === body.i) for (const y of years) for (const [o, sum, n = 1] of ys[y] || []) if (!outlet || o === outlet.i) {
        const cell = perYear.get(y); cell[0] += sum; cell[1] += n;
        const k = body || most ? o : +b; split.set(k, (split.get(k) || 0) + sum);
      }
      const unnamed = body || most ? [...split].filter(([k]) => /^(Produkcija|)$/.test(M.outlets[k])).reduce((x, [k, v]) => { split.delete(k); return x + v; }, 0) : 0;
      if (unnamed) gaps.push(`${rsd(unnamed)} датотека води без назива медија или само као „Produkcija", па то није рангирано уз медије.`);
      const top = [...split].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 8);
      const naming = (k) => (body || most ? M.outlets[k] || 'без назива медија' : M.bodies[k][1]);
      const total = [...perYear.values()].reduce((x, y) => x + y[0], 0), awards = [...perYear.values()].reduce((x, y) => x + y[1], 0);
      const src = M.src.map(source);
      const key = {rsd: total, awards, top: most && top.length ? naming(top[0][0]) : undefined, body: body ? body.b[0] : '', outlet: outlet ? outlet.o : ''};
      const subject = `${outlet ? `За медиј „${outlet.o}"` : 'За медијске пројекте'}${body ? `, орган ${body.b[1]}` : ''}`;
      const span = years.length === 1 ? `${years[0]}. године` : `у периоду ${years[0]}–${years[years.length - 1]}`;
      /* A small competition sum must not read as all the public money of an outlet: name the cases that hold its name. */
      const own = outlet ? words(outlet.o).filter((w) => w.length > 2 && !/^(com|net|info|internet|portal|televizij\w*|radio|rtv|dnevni|list|nedeljnik|www|media|medij\w*|nov[aei]|novin\w*|prv[aei]|drug[aei]|danas|vreme\w*|politik\w*|novosti|glas\w*|srb\w*|grad\w*|beograd\w*|kopernikus|centar|studio)$/.test(w)) : [];
      const about = own.length ? caseList.filter((c) => { const t = words(c.title); return own.every((w) => t.some((v) => sameWord(v, w) || sameWord(w, v))); }).slice(0, 5) : [];
      const other = outlet ? ` То није збир свег јавног новца за тај медиј.${about.length ? ` Сајт има и ${about.length === 1 ? 'предмет' : 'предмете'} са тим именом у наслову: ${about.map((c) => `„${c.title}"`).join('; ')}. Оно што пише у тим предметима није у овом збиру.` : ''}` : '';
      links.push(...about.map((c) => ({text: `Предмет: ${c.title}`, href: caseHref(c.id)})));
      if (!awards) return answer(s, 'mediji', 'nema', `${subject}: датотека нема ниједан ред ${span}.${other}`, {gaps, links, key});
      return answer(s, 'mediji', 'odgovor', `${subject} ${span} на медијским конкурсима додељено је ${rsd(total)}${total >= 1e6 ? ` (${number(total)} РСД)` : ''} у ${count(awards, 'реду', 'реда', 'редова')} датотеке.${other}${most && !outlet && top.length ? ` Највише је забележено за назив „${naming(top[0][0])}", ${rsd(top[0][1])}.` : ''}`, {
        tables: [...(years.length > 1 ? [{title: 'По годинама', head: ['Година', 'Додељено', 'Редова'], rows: [...perYear].filter(([, v]) => v[1]).map(([y, v]) => [y, rsd(v[0]), number(v[1])])}] : []), ...(body && outlet ? [] : [{title: body || most ? 'Медији са највише додељеног новца' : 'Органи који су доделили највише', head: [body || most ? 'Медиј' : 'Орган', 'Додељено', 'Удео'], rows: top.map(([k, v]) => [naming(k), rsd(v), percent(v, total)])}])],
        records: [{date: span, text: `${M.title} ${M.status}`, level: LEVELS.c + ' (навод датотеке, није проверено према решењима)', sources: src, href: link}], total: 1, gaps, links, key});
    }

    // ---------- elections ----------
    const LISTS = [[1, 'vucic aleksandar sns naprednjaci ujedinjena'], [2, 'dacic ivica sps socijalisti stabilnosti'], [3, 'studentska studentske studentsku studenti studenata pobedjuju'], [4, 'ljajic rasim ljudski'], [5, 'svm pastor balint madjara vojvodjanskih savez'], [6, 'zukorlic usame spp'], [7, 'ruska brikssu slobodan nikolic'], [8, 'autenticna desnica jovanovic milos ndss'], [9, 'evropska tepic marinika ponos ssp'], [10, 'sda sandzaka cuvari'], [11, 'karic bogoljub bk'], [12, 'liberalno zelena'], [16, 'gajic vladimir alternativa narodna'], [17, 'albanska koalicija']];
    async function answerElection(s) {
      if (!D.has.izbori) return refuse(s, 'nema-podataka', 'Изборни подаци нису део овог издања.');
      const wrong = s.t.find((x, i) => !/^opstin/.test(s.t[i + 1]?.w || '') && /^(lokaln\w*|predsednick\w*|pokrajinsk\w*|gradsk\w*|beogradsk\w*|referendum\w*)$/.test(x.w));
      if (wrong && /^predsednick/.test(wrong.w)) return refuse(s, 'nema-podataka', 'Званични резултати гласања за председника Републике 27. децембра 2026. су на посебној страници. По општинама сајт има само изборе за народне посланике 2026.', {links: [{text: 'Резултати гласања 27. децембра', href: VOTING_PAGE.href}, {text: 'Избори 2026', href: `${base}#/izbori`}]});
      if (wrong) return refuse(s, 'nema-podataka', `Сајт има резултате по општинама само за изборе за народне посланике 2026. Питање помиње ${quoted([wrong])}, а за то нема података.`, {links: [{text: 'Избори 2026', href: `${base}#/izbori`}]});
      if (s.time && s.time.a.slice(0, 4) !== '2026') return refuse(s, 'nema-podataka', `За изборе ${s.time.text.replace(/\.$/, '')} нема података. Сајт има само резултате избора за народне посланике 2026.`, {links: [{text: 'Избори 2026', href: `${base}#/izbori`}]});
      const I = await load('izbori.json');
      const turnout = has(s, /^(izlaznost|izaslo|izasao|glasalo|glasao)$/);
      eatRe(s, /^(izbor\w*|izlaznost\w*|izaslo|glasov\w*|glasa\w*|glasa?|pobedi\w*|pobednik\w*|rezultat\w*|parlamentarn\w*|poslanick\w*|narodn\w*|poslanik\w*|koliko|kolika|osvojil\w*|osvoji\w*|dobil\w*|dobio|list[aeiu]|procen\w*|opstin\w*|gradsk\w*|grad|gradu|grada|vanredn\w*|rik|najvise|prvi|prva|bil[aeio]|cel\w{1,3}|ljud[ei]|gradjan\w*|birac\w*|stranka|srbij[aeiu]|drzav\w*|zemlj\w*|ukupn\w*|republi\w*)$/);
      const left = content(s);
      let listNo = 0;
      const places = I.rows.map((r) => ({r, w: words(r[1].replace(/^(Град|Градска општина)\s+/, ''))}));
      const sums = {beograd: ['Београд (збир 17 градских општина)', (r) => r[2] === 'RS11/00'], nis: ['Ниш (збир пет градских општина)', (r) => /^Градска општина (Медијана|Нишка Бања|Палилула \(Ниш\)|Пантелеј|Црвени крст)$/.test(r[1])], inostranstvo: ['Иностранство', (r) => r[0] === '33000']};
      const tryPlace = (list) => {
        if (list.length === 1) for (const [k, v] of Object.entries(sums)) if (same(list[0].w, k)) return [{sum: v}];
        const m = places.filter((p) => list.every((x) => p.w.some((w) => sameWord(x.w, w))));
        const whole = m.filter((p) => p.w.length === list.length);
        return whole.length ? whole : m;
      };
      const tryList = (list) => LISTS.filter(([, w]) => list.every((x) => w.split(' ').some((v) => sameWord(x.w, v) || sameWord(x.w.replace(/(ev|ov|in)(a|e|u|o|oj|om)?$/, ''), v)))).map(([n]) => n);
      let place = null;
      if (left.length) {
        const plans = [];
        for (let k = 0; k <= left.length; k += 1) for (const [p, l] of [[left.slice(0, k), left.slice(k)], [left.slice(k), left.slice(0, k)]]) {
          const ps = p.length ? tryPlace(p) : [null], ls = l.length ? tryList(l) : [0];
          if (ps.length && ls.length) plans.push({ps, ls, p, l});
        }
        if (!plans.length) return unread(s, left);
        plans.sort((x, y) => x.l.length - y.l.length || x.ps.length - y.ps.length);
        const plan = plans[0];
        if (plan.ls.length > 1) return choose(s, 'izbori', 'lista', 'Више листа одговара том имену. На коју мислите?', plan.ls.map((n) => ({text: I.lists[n - 1][1], value: n})));
        listNo = plan.ls[0];
        let ps = plan.ps.filter(Boolean);
        const picked = ps.find((x) => x.r && x.r[0] === s.picks.mesto);
        if (picked) ps = [picked];
        if (ps.length > 1) return choose(s, 'izbori', 'mesto', `Више места одговара имену ${quoted(plan.p)}. На које мислите?`, ps.slice(0, 12).map((x) => ({text: x.r[1], hint: x.r[2], value: x.r[0]})));
        place = ps[0] || null;
        eat(left);
      }
      const src = I.src.map(source);
      let name = 'Цела Србија и иностранство', row = null, code = '';
      if (place) {
        const rows = place.sum ? I.rows.filter(place.sum[1]) : [place.r];
        name = place.sum ? place.sum[0] : place.r[1];
        code = place.sum ? '' : place.r[0];
        row = rows.reduce((a, r) => ({st: a.st + r[3], reg: a.reg + r[4], vot: a.vot + r[5], val: a.val + r[6], v: a.v.map((n, i) => n + r[8][i])}), {st: 0, reg: 0, vot: 0, val: 0, v: I.lists.map(() => 0)});
      } else row = {st: I.totals.stations, reg: I.totals.registered, vot: I.totals.voted, val: I.totals.valid, v: I.lists.map((l) => l[2])};
      const order = I.lists.map((l, i) => ({no: l[0], name: l[1], v: row.v[i]})).sort((a, b) => b.v - a.v || a.no - b.no);
      const first = order[0], asked = listNo ? order.find((x) => x.no === listNo) : null;
      const pretty = (x) => `листа ${x.no}, ${x.name.replace(/\s*\(.*$/, '').replace(/[„“”"]/g, '').trim()}`;
      s.how.push(`Избори за народне посланике 2026, место: ${name}`, listNo ? `Листа: ${pretty(asked)}` : turnout ? 'Питање: излазност' : 'Питање: резултат по листама');
      const tie = order[1] && order[1].v === first.v;
      const sentence = turnout && !listNo ? `${name}: гласало је ${number(row.vot)} од ${number(row.reg)} уписаних бирача, односно ${percent(row.vot, row.reg)}.`
        : asked ? `${name}: ${pretty(asked)} има ${number(asked.v)} гласова, ${percent(asked.v, row.val)} важећих листића.`
          : `${name}: највише гласова има ${tie ? `изједначено ${pretty(first)} и ${pretty(order[1])}` : pretty(first)}, ${number(first.v)} (${percent(first.v, row.val)} важећих листића).`;
      const links = [{text: 'Резултати по бирачким местима', href: `${base}#/izbori?lista=${listNo || first.no}${code ? `&opstina=${code}` : ''}`}];
      if (code && !/^(33000|55001)$/.test(code)) links.push({text: `Општина: ${name}`, href: `${base}#/opstina/${code}`});
      const gaps = [I.status, 'Удели су од важећих листића. Ово су избори за Народну скупштину, не локални избори.'];
      if (/Ужице|Пожаревац|Врање/.test(name)) gaps.push('РИК градске општине у саставу града води посебно; овде је само ред који носи назив града.');
      return answer(s, 'izbori', 'odgovor', sentence, {tables: [{title: 'Листе по броју гласова', head: ['Листа', 'Гласова', 'Удео'], rows: order.filter((x, i) => i < 8 || x === asked).map((x) => [`${x.no}. ${x.name.replace(/\s*\(.*$/, '')}`, number(x.v), percent(x.v, row.val)])}],
        records: [{date: '2026.', text: `${I.title} Уписаних ${number(row.reg)}, гласало ${number(row.vot)} (${percent(row.vot, row.reg)}), важећих ${number(row.val)}, бирачких места ${number(row.st)}.`, level: LEVELS.c, sources: src, href: links[0].href}], total: 1, gaps: [...gaps, ...s.notes], links, key: {place: name, code, list: listNo || first.no, votes: asked ? asked.v : first.v, voted: row.vot, turnout: percent(row.vot, row.reg)}});
    }

    // ---------- routing ----------
    const GUILT = /^(kriv|kriva|krivi|krivac|krivce|krivic\w*|kriminalac|kriminalc\w*|kriminalk\w*|lopov\w*|korumpiran\w*|osudj\w*|osudjen\w*|uhapsen\w*|optuzen\w*|okrivljen\w*|osumnjicen\w*|ubic\w*|mafijas\w*|robij\w*|zatvor\w*|pritvor\w*|lopovluk\w*|krao|krade|ukrao|kaznjen\w*|pusten\w*)$/;
    const PRIVATE = /^(adres\w*|telefon\w*|jmbg|zena|zene|zenu|supru\w*|muz|muza|deca|dece|decu|dete|cerk\w*|cerka|sin|sina|sinova|brat|brata|sestr\w*|otac|oca|majk\w*|roditelj\w*|rodjen\w*|bolest\w*|bolestan|bolesna|zivi|stanuje|razved\w*|ljubavnic\w*|ljubavnik\w*|porodic\w*|unuk\w*|kum|kuma|kumov\w*|gej|homoseksual\w*|lezbejk\w*|strejt|seksualn\w*|trudn[aeu]|alkoholicar\w*|narkoman\w*|vencan\w*|udat[aeu]|ozenjen\w*)$/;
    const OPINION = /^(zasto|dobar|dobra|los|losa|loseg|sposobn\w*|posten\w*|bolji|bolja|gori|ce|cemo|cete|najgor\w*|najbolj\w*|najkorumpiran\w*|najvec\w*|najmocnij\w*|najbogatij\w*|mislis|mislite|misljenj\w*|treba|trebalo|glasati|glasam|hoce|hocel?|predvidj\w*|verovatno|najopasnij\w*|najsumnjiv\w*|sumnjiv\w*)$/;

    // ---------- second reading ----------
    /* Words people put next to a case or a name without changing which record is meant. */
    const TALK = /^(presud\w*|optuzn\w*|sudjenj\w*|sudi|sude|sudsk\w*|sud|sudu|istrag\w*|postup\w*|proces\w*|hapsenj\w*|uhapsen\w*|afer\w*|slucaj\w*|predmet\w*|skandal\w*|pric[aeiu]|rociste|rocist\w*|kad|kada|datum\w*|ko|sta|sto|gde|koliko|dokle|dokad|otkad|stig\w*|stal[aeo]|stao|doslo|novo|novost\w*|najnovij\w*|poslednj\w*|zadnj\w*|vest\w*|kraj|kraju|kraja|zavrs\w*|gotov\w*|ishod\w*|epilog\w*|status\w*|stanj\w*|faz\w*|informacij\w*|info|detalj\w*|vise|oko|povodom|vezano|vezi|odgovor\w*|odgovara\w*|kriv\w*|desil\w*|desava\w*|dogod\w*|dogadj\w*|bese|zasto|zna|znamo|nesto|neka|neki|vez[aeu]|poznato|pocel\w*|pocinj\w*|traje|trajal\w*|ceo|cela|cel\w*|danas|sada|sad|trenutn\w*|jel|ima|bilo|dal|gradi|poce[ot]\w*|prv\w*|glavn\w*|ukratko|objasni\w*|rezime\w*|tok|zbog|umesan\w*|optuzen\w*|osumnjicen\w*|okrivljen\w*|krivicn\w*|prijav\w*|korupcij\w*|javn\w*|drzav\w*|protiv|cega|cemu|doo|ad|jp|jkp)$/;
    /* Names of an act that say what is asked about a case, not which case it is. Missing from the record: said in a note. */
    const SOFT = /^(put|puta|putu|putev\w*|autoput\w*|smen\w*|rusenj\w*|kupovin\w*|kupoprodaj\w*|prodaj\w*|izgradnj\w*|gradnj\w*|radov\w*|nabavk\w*|ugovor\w*|tender\w*|novac|novca|cen[aeu]|kosta\w*|poskup\w*|kredit\w*|zajam|dug|napad\w*|pretnj\w*|dokument\w*|izvestaj\w*|snim\w*|svedo\w*|odluk\w*|resenj\w*|kazn\w*|zatvor\w*|zalb\w*)$/;
    const LINKWORD = /^(vez[aeiu]|vezu|povezan\w*|povezanost\w*|povezuj\w*|odnos\w*|kakv\w*|izmedju|zajedno|zajednick\w*|saradnj\w*|saradj\w*|poznaj\w*|spaja|medjusobn\w*|ima|imaju|jedn\w*|drug\w*|sta|sto|kontakt\w*)$/;
    /* Every case against every typed word: 3 for a title or alias word, 2 for the category, subtitle or a participant,
       1 for a rare word of the case's own text; rarer words weigh more. */
    function scoreCases(all) {
      const typed = all.filter((x) => x.w !== 'vodi' || all.some((v) => /^beograd/.test(v.w)));
      const eq = (w, v) => caseWord(w, v) || (w.length > 3 && v.length > 3 && w.length < 7 && placeWords.has(w) && [...forms(w)].some((f) => f.length > 2 && forms(v).has(f)));
      const level = (c, w) => (c.vocab.some((v) => !STOP.has(v) && eq(w, v)) ? 3 : c.wide.some((v) => !STOP.has(v) && eq(w, v)) ? 2 : c.rare.some((v) => sameWord(w, v)) ? 1 : 0);
      const table = typed.map((x) => {
        let row = caseList.map((c) => level(c, x.w)), slip = false;
        if (!row.some(Boolean) && x.w.length > 5) { row = caseList.map((c) => ([...c.proper].some((v) => typo(x.w, v) || alike(x.w, v)) ? 2.5 : 0)); slip = row.some(Boolean); }
        const df = row.filter(Boolean).length;
        return {x, row, slip, weight: df ? Math.log(1 + caseList.length / df) : 0};
      });
      const loner = (w) => given.has(w) || [...forms(w)].some((f) => placeWords.has(f) || given.has(f));      // a first name or a town alone does not name a case
      const strong = (c, k) => table[k].slip ? table[k].row[c.i] > 0 : [...c.proper].some((v) => eq(table[k].x.w, v));
      return caseList.map((c) => {
        const hit = table.filter((t) => t.row[c.i]);
        return {c, score: hit.reduce((n, t) => n + t.row[c.i] * t.weight, 0), core: hit.filter((t) => !SOFT.test(t.x.w)).reduce((n, t) => n + t.row[c.i] * t.weight, 0), hit: hit.map((t) => t.x), slip: hit.filter((t) => t.slip).map((t) => t.x), missing: table.filter((t) => !t.row[c.i] && !SOFT.test(t.x.w)).map((t) => t.x), soft: table.filter((t) => !t.row[c.i] && SOFT.test(t.x.w)).map((t) => t.x),
          sharp: hit.some((t) => t.row[c.i] >= 2.5 && strong(c, table.indexOf(t)) && !loner(t.x.w)),
          firm: hit.some((t) => t.row[c.i] >= 2.5 && strong(c, table.indexOf(t))) || hit.filter((t) => t.row[c.i] >= 2.5).length > 1};
      }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.c.i - b.c.i);
    }
    /* {c, full, slip, missing} when one case stands clearly above the rest, otherwise {near: [...]} or null. */
    function clearCase(typed) {
      const list = typed.filter((x) => !TALK.test(x.w));
      if (!list.length) return null;
      const all = scoreCases(list);
      if (!all.length || all[0].missing.some((x) => [...forms(x.w)].some((f) => given.has(f) || placeWords.has(f)))) return null;      // „Јована Шарић", „власт у Чачку": an unmatched first name or town means something else
      const top = all[0], next = all[1];
      // „напад", „уговор" must not decide alone which of several equal cases is meant
      const rival = all.filter((x) => x !== top && x.core * 1.25 >= top.core && top.core > 0);
      if (rival.length) return {near: [top, ...rival], firm: top.firm, full: !top.missing.length, part: top.sharp && top.hit.length >= top.missing.length};
      if (!next || top.score > next.score * 1.25 || (top.score >= next.score && !top.missing.length && next.missing.length)) {
        return top.firm ? {c: top.c, sharp: top.sharp, full: !top.missing.length, slip: top.slip, missing: top.missing, soft: top.soft, hit: top.hit} : {near: [top], firm: false};
      }
      const tied = all.filter((x) => x.score * 1.25 >= top.score);
      return {near: tied, firm: top.firm, full: !top.missing.length, part: top.sharp && top.hit.length >= top.missing.length};
    }
    const NO_ANSWER = (list) => `На ово питање немам одговор у записима${list.length ? `: не знам шта значи ${quoted(list)}` : ''}. Ево шта сајт има о ономе што сам препознао.`;
    /* Runs only after the strict reading gave up. A full reading becomes an answer; a part of one becomes an overview that says so. */
    async function secondReading(question, picks, first) {
      const s = start(question, picks);
      const heads = s.t.some((x) => Object.values(TITLES).some((re) => re.test(x.w)) || /^ministarstv/.test(x.w));
      readTime(s);
      if (s.manyDates || s.monthOnly) return null;
      const time = s.time;
      const list = s.t.filter((x) => !x.used && !STOP.has(x.w));
      if (!list.length || list.length > 20 || list.some((x) => /^\d{3,}$/.test(x.w))) return null;
      // a town or an outlet beside „медији", or the full name of an outlet: „РТВ Belle Amie"
      if (D.has.mediji) {
        const M = await load('konkursi.json'), w = list.map((x) => x.w), full = w.length > 1 && M.outlets.some((o) => words(o).join(' ') === w.join(' '));
        if (full || s.t.some((x) => /^(medij|mediji|medija|medijima|medijsk\w*)$/.test(x.w))) { const m = start(question, picks); m.media = true; readTime(m); const a = await answerMedia(m); if (a.status !== 'odbijeno') return a; }
      }
      // „ана", „ко је Ивица": a given name alone fits many people, also when one case title happens to hold it
      if (list.length === 1 && !s.picks.lice && !s.picks.predmet && given.has(list[0].w) && !surnames.has(list[0].w)) return refuse(s, 'samo-ime', `${quoted(list)} је само име, а исто име има више људи. Допишите презиме.`);
      const probe = {t: s.t.map((x) => Object.assign({}, x)), picks: s.picks};
      let spans = findActors(probe, {people: true, others: true});
      if (!spans.length || spans.every((f) => f.ents[0].kind !== 'p')) spans = [...spans, ...findTypos(probe)].sort((a, b) => a.i - b.i);
      for (const f of spans.filter((x) => x.typo && x.len === 1 && !x.ents.some((e) => alike(x.span[0].w, e.n[e.n.length - 1])))) if ((await findRegister(f.span)).length) f.gone = true;      // „Лучић" is a real surname, not „Вучић"
      spans = spans.filter((f) => !f.gone);
      const people = spans.filter((f) => f.ents[0].kind === 'p');
      const inSpans = (fs) => new Set(fs.flatMap((f) => f.span.map((x) => x.at)));
      const outside = (fs) => { const at = inSpans(fs); return list.filter((x) => !at.has(x.at)); };
      const only = (f) => f.ents.find((e) => e.id === s.picks.lice) || (f.ents.length === 1 && !f.partial ? f.ents[0] : null);
      const nameOf = (f, e) => `${e.name}${f.typo ? ` (написано ${quoted(f.span)})` : f.surname ? ` (само презиме ${quoted(f.span)})` : ''}`;
      if (time && !time.now && (time.d || '').length >= 6 && list.every((x) => [...forms(x.w)].some((f) => placeWords.has(f)) || /^sadom$/.test(x.w))) {
        s.time = time;
        const a = await answerEvents(s, {});
        return a.status === 'odgovor' ? Object.assign(a, {type: 'pregled', status: 'pregled', sentence: `Догађаје не могу да издвојим по месту (${quoted(list)}), па су приказани сви за тај датум. ${a.sentence}`}) : null;
      }
      const found = clearCase(list);
      const caseAnswer = async (r) => {
        eat(s.t);
        s.how.push(`Предмет: ${r.c.title} (препознат по речима ${quoted(r.hit)}${r.slip.length ? `; ${quoted(r.slip)} прочитано уз једно другачије слово` : ''})`);
        if (r.soft && r.soft.length) s.notes.unshift(`Реч ${quoted(r.soft)} не стоји у запису овог предмета, па одговор говори о предмету у целини.`);
        const newYear = time && time.d && time.d.length === 4 && r.c.events.length && String(r.c.events[0][0]).slice(0, 4) === time.d;
        s.time = time && !time.now && !newYear && !s.t.some((x) => /^novosti$/.test(x.w)) ? time : null;
        if (s.time) return answerEvents(s, {c: r.c});
        return answerCase(s, r.c, r.full ? '' : NO_ANSWER(r.missing));
      };
      if (people.length === 1 && only(people[0]) && s.t.some((x) => /^imovin/.test(x.w)) && D.reg[only(people[0]).id]) {
        const e = only(people[0]), a = await answerWho(s, {actor: e}, 'Пријаве имовине не претварам у одговор овде; оне су на страници регистра, веза је испод.');
        a.links.unshift({text: `Пријаве имовине: ${e.name}`, href: registerHref(D.reg[e.id])});
        return a;
      }
      // „директор Телекома": the organisation is known, its head is not
      if (heads) {
        const org = spans.length === 1 && /^[fi]$/.test(spans[0].ents[0].kind) ? only(spans[0]) : null, left = org ? outside(spans).filter((x) => !TALK.test(x.w) && !Object.values(TITLES).some((re) => re.test(x.w))) : [];
        if (org && !left.length && !time) return answerWho(s, {actor: org}, 'Ко је на челу ове организације није у записима.');
        if (!people.length && !(found && found.c && found.full && found.sharp)) return null;
      }
      // two actors
      if (spans.length === 2) {
        const left = outside(spans).filter((x) => !LINKWORD.test(x.w));
        if (!left.length && (has(s, /^(vez[aeu]|povezan\w*|odnos\w*|izmedju|saradnj\w*|saradj\w*|poznaj\w*|spaja|kontakt\w*)$/) || / (i|sa|s) /.test(` ${phrase(s)} `))) {
          const pair = [];
          for (const [k, f] of spans.entries()) {
            const e = f.ents.find((x) => x.id === s.picks[`lice${k + 1}`]) || (f.ents.length === 1 && !f.partial ? f.ents[0] : null);
            if (!e) return choosePerson(s, `lice${k + 1}`, f, f.ents, 'veza');
            s.how.push(`${k + 1}. актер: ${nameOf(f, e)}`);
            pair.push(e);
          }
          return pair[0].id === pair[1].id ? null : answerLink(s, pair[0], pair[1]);
        }
      }
      // one case settles the whole question: „хотел југославија рушење", „табаковић плагијат"
      const nameOnly = people.length === 1 && !outside(people).filter((x) => !TALK.test(x.w)).length;
      if (found && found.c && found.full && !nameOnly) return caseAnswer(found);
      if (people.length === 1) {
        const f = people[0], left = outside([f]).filter((x) => !TALK.test(x.w)), e = only(f);
        if (!e) return first.status === 'izbor' ? null : choosePerson(s, 'lice', f, f.ents, 'ko-je');
        if (f.surname || f.len === 1) for (const x of left) if (Math.abs(s.t.findIndex((y) => y.at === x.at) - f.i) === 1 && !SOFT.test(x.w)) {
          if ((await findRegister([x, f.span[0]])).length) return null;
          // any other word beside a bare surname may be a first name we do not know: the reader confirms
          if (!s.picks.lice && !words(e.role).some((w) => sameWord(x.w, w)) && !(found && found.c && found.full)) return choose(s, 'ko-je', 'lice', `Не знам шта значи ${quoted([x])}. Ако је то име, реч је о другој особи. Мислите ли на овај профил?`, [{text: e.name, hint: e.role, value: e.id}]);
        }
        s.how.push(`Особа: ${nameOf(f, e)}`);
        const described = words(e.role), unknown = left.filter((x) => !described.some((w) => sameWord(x.w, w)));
        if (!unknown.length && !time) {
          if (s.t.some((x) => /^(predmet|slucaj|afer|skandal|postup|istrag|optuz|prijav|sudjenj|proces|hapsenj|presud)/.test(x.w))) { eat(s.t); return answerCasesOf(s, e, s.t.some((x) => /^(optuz|prijav|sudjenj|hapsenj|presud)/.test(x.w))); }
          eat(s.t);
          return answerWho(s, {actor: e});
        }
        if (found && found.c && found.sharp && (found.full || found.c.people.some(([n]) => n === e.i) || words(found.c.title).some((w) => caseWord(e.n[e.n.length - 1], w))) && found.hit.some((x) => !inSpans([f]).has(x.at))) { s.how = []; return caseAnswer(found); }
        if (first.status === 'izbor') return null;
        return answerWho(s, {actor: e}, NO_ANSWER(unknown));
      }
      if (people.length > 1) return null;
      if (!(found && found.c && found.full)) for (let i = 0; i + 1 < s.t.length; i += 1) {
        const pair = s.t.slice(i, i + 2);
        if (!pair.every((x) => list.includes(x) && x.w.length > 2 && !TALK.test(x.w)) || !pair.some((x) => [...forms(x.w)].some((f) => given.has(f)))) continue;
        const hits = await findRegister(pair);
        if (hits.length !== 1) continue;
        const left = list.filter((x) => !pair.includes(x) && !TALK.test(x.w) && !(spans.length === 1 && spans[0].span.some((y) => y.at === x.at)));
        s.how.push(`Особа: ${hits[0].name} (само у огледалу регистра функционера)`);
        s.time = null;
        return answerWho(s, {register: hits[0]}, NO_ANSWER(left));
      }
      if (found && found.c && !found.full && first.status !== 'izbor') return found.sharp && found.hit.length >= found.missing.length ? caseAnswer(found) : null;
      if (spans.length === 1 && first.status !== 'izbor') {
        const e = only(spans[0]), left = outside(spans).filter((x) => !TALK.test(x.w));
        if (e && left.length <= 2 && !time) { s.how.push(`Актер: ${nameOf(spans[0], e)}`); return answerWho(s, {actor: e}, left.length ? NO_ANSWER(left) : ''); }
      }
      if (found && found.near && found.near.length > 1 && found.firm && (found.full || found.part) && first.status !== 'izbor') {
        return choose(s, 'predmet', 'predmet', found.full ? `Више предмета одговара речима ${quoted(list)}. На који мислите?` : `Не разумем реч ${quoted(found.near[0].missing)}, а остало помиње више предмета. На који мислите?`, found.near.slice(0, 8).map((x) => ({text: x.c.title, hint: x.c.status, value: x.c.id, q: `предмет ${x.c.title}`})));
      }
      return null;
    }

    /* The step of the proceedings, the victim, a stretch of time, „нови министар": pitaj-korak.js looks first and, when everything else
       gives up, once more with everyday words put into the words of the record. Without that file the older readings answer alone. */
    let depth = 0;
    /* The silence covers the vote, not every sentence with the word „glasanje": a question about a crime case („upravnik Zabele, mito,
       glasanje") is read without that word. No candidate may stand in the question or anywhere in the answer; otherwise the old refusal stays. */
    const ON_BALLOT = /дачић|карић|саичић|\bdacic|\bkaric|\bsaicic|кандида|\bkandid/i, CRIME = /\b(mit[aou]|podmi\w*|pritis\w*|uhaps\w*|optuz\w*|pritvor\w*|istrag\w*|osudj\w*|presud\w*|kupovin\w*|krivicn\w*|zatvor\w*)\b/;
    async function besideTheVote(question) {
      const said = words(question).join(' '); if (!VOTING.test(said) || !/\bglasanj/.test(said)) return null;
      const rest = said.replace(/\b((u|na|za|oko|zbog|pred|posle|pre|tokom) )?glasanj\w*\b/g, ' ').replace(/ {2,}/g, ' ').trim();
      if (VOTING.test(rest) || ON_BALLOT.test(rest) || !CRIME.test(rest) || /\b(izbor\w*|predsedni\w*|nedelj\w*|decemb\w*|glas\w*|ko|koga|kome)\b|\d/.test(rest) || rest.split(' ').filter((w) => w.length > 2 && !STOP.has(w)).length < 2) return null;
      const a = await answerTo(rest, {}); if (a.status !== 'odgovor' || !a.key || !a.key.case) return null;
      a.q = question; a.note = `${a.note ? `${a.note} ` : ''}Реч „гласање" није коришћена: траје изборна тишина.`;
      return ON_BALLOT.test(JSON.stringify(a)) ? null : a;
    }
    async function ask(question, picks) {
      depth += 1;
      try { const a = (options.quiet && depth === 1 && await besideTheVote(question)) || await answerTo(question, picks); return depth === 1 ? await beside(question, await sure(question, step && step.finish ? await step.finish(question, a) : a, picks)) : a; } finally { depth -= 1; }
    }
    /* The last gate: does the shown answer cover what was asked (pitaj-sigurnost.js). If that file does not load, the answer stands as it is. */
    async function sure(question, a, picks) {
      const load1 = options.sure || GATE; if (!load1 || !(options.nearest || NEAREST)) return a;
      try { if (!near) near = (await (options.nearest || NEAREST)())(helpers); if (!last) last = (await load1())(helpers, near); const b = await last.gate(question, a, picks); if (b.sigurnost && b.sigurnost.nivo !== 'puno' && !(b.offers && b.offers.length)) b.offers = await kinds.offers(question, b); return b; } catch (error) { if (typeof console !== 'undefined') console.error(error); return a; }
    }
    /* No safe answer: `pasusi` holds the nearest passages of the record (pitaj-pasusi.js). Every other field stays as it was. */
    async function beside(question, a) {
      const load1 = options.passages || PASSAGES; if (!load1 || !near || !last || options.quiet && VOTING.test(phrase(start(question, {})))) return a;
      try { if (!text1) text1 = (await load1())(helpers, near, last); if (await text1.stranger(question, a)) { const lead = 'Нисам нашао запис о особи са тим именом и презименом. Исто презиме није иста особа.'; Object.assign(a, {type: 'nerazumljivo', status: 'odbijeno', lead, sentence: lead, context: '', note: '', records: [], total: 0, key: {}, najblize: false, sigurnost: {nivo: 'slabo'}, offers: a.offers && a.offers.length ? a.offers : await kinds.offers(question, a)}); } const found = await text1.find(question, a); if (found) a.pasusi = found; } catch (error) { if (typeof console !== 'undefined') console.error(error); }
      return a;
    }
    async function answerTo(question, picks) {
      await init();
      const steps = options.steps || STEPS;
      if (steps && !step) { try { step = (await steps())(helpers); } catch (error) { if (typeof console !== 'undefined') console.error(error); } }
      const vote = options.quiet && VOTING.test(phrase(start(question, {})));
      if (!step || vote) return settle(question, picks);
      if (!kinds) kinds = (await (options.kinds || KINDS)())(helpers);
      const sharp = await step.before(question, picks);
      if (sharp) { if (/^(nema|pregled|odbijeno)$/.test(sharp.status) && !sharp.uputstvo && !sharp.offers) sharp.offers = await kinds.offers(question, sharp); return sharp; }
      return step.after(question, picks, await settle(question, picks));
    }
    async function settle(question, picks) {
      await init();
      if (!kinds) kinds = (await (options.kinds || KINDS)())(helpers);
      // „кад је било…" must not be answered by the state of a case as if that were the day
      const said = phrase(start(question, {})), place = /^(a |e )?gde\b(?! (je )?(stig|dosl|zapel))/.test(said), doer = /^(a |e )?ko (je|ga|su|ih) (\w+ )?(smeni\w*|imenova\w*|postavi\w*|izabra\w*|naredi\w*|dozvoli\w*|odobri\w*|potpisa\w*|finansira\w*)\b/.test(said) || /^(a |e )?ko (je|su) (sad\w* |bio |bila )?(predsedni\w*|direktor\w*|minist\w*|gradonacelni\w*)\b/.test(said), sum = /\bkoliko\b/.test(said);
      const dayless = (v) => (v.type === 'predmet' && v.status === 'odgovor' && v.key.asOf !== undefined && (place || doer || sum || !/\b(sudjenj|rocist|izbor|presud)/.test(said) && /^(a |e )?(kad|kada)\b|\b(kad|kada)( je| su)?( to)?( bil[aoi]| bio)?$/.test(said))
        ? Object.assign(v, {type: 'pregled', status: 'pregled', sentence: `${NO_ANSWER([])} ${v.sentence}`, lead: `${place ? 'То место' : doer ? 'Име које тражите' : sum ? 'Тај број' : 'Тај датум'} нисам нашао у запису. ${v.lead || v.sentence}`}) : v);
      const quiet = options.quiet && VOTING.test(said), sharp = quiet ? null : await kinds.exactly(question, picks);
      if (sharp) { delete sharp.done; if (sharp.status !== 'odgovor') sharp.offers = sharp.status === 'izbor' ? sharp.offers : await kinds.offers(question, sharp); return sharp; }
      let a = dayless(await read(question, picks));
      // the strict readings gave up: weigh the evidence once more, more loosely; the vote stays out of it
      const gaveUp = a.status === 'pregled' || a.status === 'izbor' || a.status === 'odbijeno' && /^(nerazumljivo|nejasno)$/.test(a.type);
      if (gaveUp && !VOTING.test(phrase(start(question, picks))) && !a.links.some((l) => l.href === VOTING_PAGE.href)) a = dayless((await kinds.loosely(question, picks, a)) || a);
      // the nearest sentences of the record, or „да ли мислите на…"; if that file does not load, the answer above stands
      const nearest = options.nearest || NEAREST;
      if (nearest) { try { if (!near) near = (await nearest())(helpers); a = await near.improve(question, picks, a); } catch (error) { if (typeof console !== 'undefined') console.error(error); } }
      if (!quiet) { a = await kinds.checked(question, picks, a); delete a.done; }
      // never a bare „no": the three nearest things the record does answer, except about the vote and private life
      if (/^(odbijeno|nema|pregled)$/.test(a.status) && !/^(tisina|privatno|predugo)$/.test(a.type) && !a.links.some((l) => l.href === VOTING_PAGE.href)) a.offers = await kinds.offers(question, a);
      return a;
    }
    /* „Колико је …" must not be answered by the state of a case as if that were the number. */
    const noNumber = (a) => (a.type === 'predmet' && a.status === 'odgovor' && /^(koliko|kolika|koliki|kolike)\b/.test(phrase(start(a.q, {}))) ? Object.assign(a, {type: 'pregled', status: 'pregled', sentence: `${NO_ANSWER([])} ${a.sentence}`, lead: `Тај број нисам нашао у запису. ${a.lead || a.sentence}`}) : a);
    async function read(question, picks) {
      const vote = options.quiet && VOTING.test(phrase(start(question, picks)));
      const direct = vote ? null : await kinds.ask(question, picks);
      if (direct) return direct;
      const first = await firstReading(question, picks);
      const gaveUp = first.status === 'odbijeno' && /^(nerazumljivo|nejasno)$/.test(first.type) || first.status === 'izbor' && first.type === 'predmet' && !(picks && picks.predmet);
      if (first.type === 'funkcija' && first.status === 'nema' && !/Власт на дан/.test(first.how.join()) || first.type === 'ko-je' && /\b(na celu|vodi)\b/.test(words(question).join(' '))) { const now = await kinds.rescue(question, picks); if (now) return now; }
      if (!gaveUp || /\b(glasov[aei]|izlaznost)\b/.test(phrase(start(question, picks)))) return first;      // a list that is not on record must not become a person with the same surname
      return (await kinds.rescue(question, picks)) || noNumber((await secondReading(question, picks, first)) || first);
    }
    let kinds = null, near = null, step = null, last = null, text1 = null;
    const helpers = {quiet: !!options.quiet, STOP, VOTING_PAGE, LEVELS, base, words, sameWord, same, showDate, lo, hi, plainDay, number, count, plural, cap, start, readTime, findActors, findOffice, clearCase, scoreCases, casesOf, caseFile, lastStep, eventRecord, caseHref, actorHref, caseActions,
      pick, quoted, answer, refuse, landmark, choosePerson, answerWho, answerCase, answerCasesOf, answerEvents, personOffices, officeRecord, period, load, first: firstReading, again: (q, p) => read(q, p), settle: (q, p) => settle(q, p), settleAll: (q, p) => ask(q, p), plain: (w) => kinds.plain(w), typo, findTypos, everyday: (w) => (step && step.everyday ? step.everyday(w) : []), D: () => D, entities: () => entities, caseList: () => caseList, offices: () => offices,
      rewrite, isName: (w) => [...forms(w)].some((f) => given.has(f) || surnames.has(f) || (f !== w && f.length > 1 && w.length < 7 && given.has(`${f}a`))), isPlace: (w) => [...forms(w)].some((f) => placeWords.has(f)), isGiven: (w) => [...forms(w)].some((f) => firstNames.has(f) || (f !== w && f.length > 2 && firstNames.has(`${f}a`))), isSurname: (w) => [...forms(w)].some((f) => surnames.has(f)),
      findRegister, isTitle: (w) => Object.values(TITLES).some((re) => re.test(w)), isMonth: (w) => monthOf(w) > 0, isVote: (c) => VOTE_CASE.test(c.title), opinionOrPrivate: (s) => s.t.some((t, i) => OPINION.test(t.w) && !(t.w === 'gori' && /^crn/.test(s.t[i - 1]?.w || '')) || PRIVATE.test(t.w))};
    async function firstReading(question, picks) {
      await init();
      const s = start(question, picks);
      if (!s.t.length) return answer(s, 'prazno', 'prazno', '');
      if (s.q.length > 300) return refuse(s, 'predugo', 'Питање је предугачко. Скратите га на једну реченицу.');
      // a word of a case title that stands whole in the question („културног добра") is a name there, not an opinion
      const raw = ` ${words(question).join(' ')} `, titled = caseList.find((c) => c.aliases[0].length > 3 && raw.includes(` ${c.aliases[0].join(' ')} `));
      const opinion = s.t.filter((x, i) => OPINION.test(x.w) && !(x.w === 'gori' && /^crn/.test(s.t[i - 1]?.w || '')) && !(titled && titled.aliases[0].includes(x.w)));
      const age = /\bkoliko (\w+ ){0,2}godina (\w+ )?ima\b|\bkoliko ima (\w+ )?godina\b|\bkoliko je (\w+ )?star[ai]?\b/.test(phrase(s));
      const personal = age ? s.t.filter((x) => /^(godin\w*|star[ai]?)$/.test(x.w)) : s.t.filter((x) => PRIVATE.test(x.w) && !(/^porodic/.test(x.w) && s.t.some((y) => TITLES.ministar.test(y.w) || /^ministarstv/.test(y.w))));
      const text = phrase(s);
      if (options.quiet && VOTING.test(text)) return refuse(s, 'tisina', 'Траје изборна тишина, до недеље 27. децембра у 20.00. До тада овде нема одговора о кандидатима, само податак где, када и како се гласа.', {links: [VOTING_PAGE]});
      const newsy = /desil|dogodil|desava|desav/.test(text), dated = /\b(19|20)\d\d\b/.test(text);
      const media = has(s, /^konkurs/) || (has(s, /^(tv|medij|mediji|medija|mediju|medije|medijima|medijsk\w*|televizij\w*|radi[oj]\w*|portal\w*|novin\w*)$/) && has(s, /^(nov(ac|ca|cu)|par[ae]|dinar|sredst|sufinansir|budzet|dodelj|dodeli|dobi|daje$|daju$|dao$|dala$|dalo$|izdvaj|izdvoj)/)) || (has(s, /^(nov(ac|ca)|para|pare|dinara|sredst\w*)$/) && has(s, /^dobi/) && !has(s, /^(glas|izbor)/));
      if (/\bkandidat\w* za predsednik\w*/.test(text)) { const c = caseList.find((x) => /^Избори за председника/.test(x.title)); if (c && !dated) { eat(s.t); return answerCase(s, c); } }
      const stateWord = /\b(dokle|status|faza|fazi|ishod|epilog)\b/.test(text) || /\b(sta|sto) (je|se) (\w+ )?(sa|s|bilo sa|desava sa|zbiva sa)\b/.test(text) && !(newsy && dated) || /\bkako (je|se) (zavrsi|okoncan)/.test(text) || /\b(da li je|je li) (zavrsen|okoncan|gotov)/.test(text) || /\b(sta je novo|sta se zna)\b/.test(text);
      const vote = has(s, /^(izlaznost\w*|izbor(i|a|e|ima|u|nim|ni|ne)|glasov[aei]|glasalo|birac\w*|rezultat\w*)$/) && !stateWord && !(has(s, /^(pritis|kupovin|nepraviln|migracij|prijav)/));
      if (!opinion.length && has(s, /^najvise$/) && s.t.some((x) => GUILT.test(x.w))) opinion.push(...s.t.filter((x) => x.w === 'najvise'));
      // a full case title inside the question settles which case it is, whatever other words the title holds
      {
        const said = words(s.q).join(' ');
        const titled = caseList.filter((c) => c.aliases[0].length > 1 && ` ${said} `.includes(` ${c.aliases[0].join(' ')} `)).sort((a, b) => b.aliases[0].length - a.aliases[0].length)[0];
        if (titled) {
          const rest = ` ${said} `.replace(` ${titled.aliases[0].join(' ')} `, ' ').split(' ').filter((w) => w && !STOP.has(w) && !CASE_WORDS.test(w) && !/^(dokle|stig\w*|status\w*|faz\w*|ishod\w*|epilog\w*|zavrs\w*|okoncan\w*|novo|desava|zbiva|kakav|stanje)$/.test(w));
          if (!rest.length) { s.how.push(`Предмет: ${titled.title} (цео наслов је у питању)`); return answerCase(s, titled); }
        }
      }
      if (/\b(lokaln|pokrajinsk|gradsk|beogradsk)\w* izbor/.test(text) && /\bkad/.test(text)) return refuse(s, 'nema-podataka', 'Сајт нема датум локалних или покрајинских избора.', {links: [{text: 'Избори 2026', href: `${base}#/izbori`}]});
      if (/\bkad(a)? (su |ce |ce biti |se odrzavaju |se glasa |je |biti )?(\w+ )?(izbor|glasanj)/.test(text) && !dated) {
        const c = caseList.find((x) => x.events.some(([d, ahead]) => ahead && String(d) >= plainDay(D.edition)) && /^Избори за/.test(x.title)) || (/predsednick/.test(text) && caseList.find((x) => VOTE_CASE.test(x.title)));
        if (c) { eat(s.t); return answerCase(s, c); }
      }
      if (/\bza kog\w*\b.*\bglasa/.test(text)) return refuse(s, 'procena', 'Досије не даје препоруку за гласање. Где, када и како се гласа пише на посебној страници.', {links: [VOTING_PAGE]});
      if (opinion.length) return refuse(s, 'procena', `Питање тражи процену, разлог или предвиђање (${quoted(opinion)}). Овде се одговара само оним што је записано уз датум и извор.`);
      if (personal.length && !stateWord) return refuse(s, 'privatno', `Питање се тиче приватног живота (${quoted(personal)}). Сајт води само јавне функције, предмете и везе са извором.`);
      s.media = media && !stateWord;
      readTime(s);
      if (s.manyDates) return refuse(s, 'vreme', 'У питању има више датума, а није јасно како су повезани. Напишите један датум или распон „од … до …".');
      if (s.monthOnly === 10 && vote && !newsy) s.monthOnly = 0;      // the only vote on record was held in October 2026
      if (s.monthOnly) {
        const years = [...new Set(caseList.flatMap((c) => c.events.map(([d]) => d)).filter((d) => d.length >= 6 && +d.slice(4, 6) === s.monthOnly).map((d) => d.slice(0, 4)))].sort().reverse().slice(0, 8);
        const tok = s.t.find((x) => x.used && monthOf(x.w) === s.monthOnly);
        return answer(s, 'vreme', 'izbor', `Које године? Питање помиње само месец (${MONTHS[s.monthOnly - 1]}).`, {options: years.map((y) => ({text: `${cap(MONTHS[s.monthOnly - 1])} ${y}.`, hint: '', pick: s.picks, q: s.q.replace(tok.raw, `${tok.raw} ${y}`)}))});
      }
      const eatVerbs = () => eatRe(s, /^(desil\w*|dogodil\w*|desava\w*|dogadja\w*|dogadjaj\w*|zbil\w*|zbiva\w*|novo|bitn\w*|vazn\w*|vezano)$/);

      if (media && !stateWord) { return answerMedia(s); }
      if (vote && !newsy) return answerElection(s);
      if (has(s, /^pobedi/) && !newsy) return answerElection(s);
      if (has(s, /^koliko$/) && (has(s, /^(predmet|slucaj|afer|dogadjaj|tack)/) || /prav[no]*snazn\w* (presud|osud)|oslobadjajuc\w* presud|osudjujuc\w* presud/.test(text)) || /^broj (predmet|slucaj|afer|dogadjaj)/.test(text)) return answerCount(s);
      if (has(s, /^(koliko|kolika|koliki)$/) && has(s, /^(dobi\w*|osvoji\w*|procen\w*)$/) && !s.time) {
        const a = await answerElection(start(question, picks));
        if (a.status === 'odgovor' && a.key.list && a.how.some((x) => /^Листа/.test(x))) return a;
      }
      if (has(s, /^(koliko|kolika|koliki)$/)) return refuse(s, 'nerazumljivo', 'Умем да бројим предмете и догађаје на сајту, гласове и излазност 2026. и новац са медијских конкурса 2015–2022. Ово питање не могу да сведем на једно од тога.');

      const linking = has(s, /^(povezan\w*|povezuj\w*|spaja|zajednick\w*)$/) || /\b(veza|veze|vezu|odnos|odnosi|odnosu) (\w+ )?(izmedju|sa|s|ima|imaju)\b/.test(text) || /\bkakv\w* (je |su )?(vez|odnos)/.test(text) || /^vez[aeu] /.test(text) || /\bvez[aeu] \w+ (\w+ )?i \w+/.test(text) || (/\bizmedju\b/.test(text) && /\bvez/.test(text));
      if (linking) {
        eatRe(s, /^(povezan\w*|povezuj\w*|spaja|zajednick\w*|vez[aeiu]|odnos\w*|izmedju|kakv\w*|postoji|medjusobn\w*|ima|imaju|jedn\w*|drug\w*)$/);
        let spans = findActors(s, {people: true, others: true});
        if (spans.length < 2) spans = [...spans, ...findTypos(s)].sort((a, b) => a.i - b.i);
        const left = content(s);
        if (spans.length !== 2 || left.length) {
          if (spans.length === 2 || left.length) return left.length ? refuse(s, 'nerazumljivo', `Не налазим међу профилима: ${quoted(left)}. За питање о вези оба актера морају имати профил на сајту.`) : unread(s, left);
          return refuse(s, 'nerazumljivo', spans.length > 2 ? 'Питање помиње више од два актера. Питајте за по два.' : 'За питање о вези треба навести два имена која имају профил на сајту.');
        }
        const pair = [];
        for (const [k, span] of spans.entries()) {
          const slot = `lice${k + 1}`, one = span.ents.find((e) => e.id === s.picks[slot]);
          if (!one && (span.ents.length > 1 || span.partial)) return choosePerson(s, slot, span, span.ents, 'veza');
          const e = one || span.ents[0];
          s.how.push(`${k + 1}. актер: ${e.name}${span.typo ? ` (написано ${quoted(span.span)}, прочитано као ово име)` : span.surname ? ` (само презиме ${quoted(span.span)})` : ''}`);
          pair.push(e);
        }
        if (pair[0].id === pair[1].id) return refuse(s, 'nerazumljivo', 'Оба имена воде на исти профил, па нема шта да се повеже.');
        return answerLink(s, pair[0], pair[1]);
      }

      const caseQuestion = /\bkojim (\w+ )?(predmet|slucaj|afer|postup)/.test(text) || /\bkoj[ie] (su )?(predmet|slucajev|afer)/.test(text) || (has(s, /^(gde|cemu|pojavljuje|pominje|ucestvuje|umesan\w*|spominje)$/) && !newsy) || /^(predmeti|slucajevi|afere)\b|\b(predmeti|slucajevi|afere)$/.test(text);
      const guilty = s.t.filter((x) => GUILT.test(x.w));
      const beenYear = /\bsta je (\w+ ){1,3}(bio|bila)\b/.test(text) && findActors({t: s.t.map((x) => Object.assign({}, x)), picks: s.picks}, {people: true, others: false}).length === 1;
      const officeQuestion = beenYear || /\b(od|do) (kad|kada)\b/.test(text) && Object.values(TITLES).some((re) => has(s, re)) || (/\bna vlasti\b/.test(text) && !/^(\w+ )?ko\b/.test(text)) || has(s, /^(funkcij\w*|polozaj\w*|duznost\w*|mandat\w*)$/) || /\bsta je (sve )?(bio|bila)\b/.test(text) || /\b(kada|od kada|do kada|kad|dokad|otkad) (je )?(\w+ ){0,3}(bio|bila|postao|postala|izabran\w*|imenovan\w*|smenjen\w*|razresen\w*)\b/.test(text);
      const holderWord = Object.values(TITLES).some((re) => has(s, re)) || has(s, COMPLEX) || has(s, /^(sudij\w*|tuzila\w*|tuzioc\w*|tuzitelj\w*|nacelni\w*|ambasador\w*|konzul\w*|odborni\w*|dekan\w*|rektor\w*|pravobranil\w*)$/) || /^(\w+ )?ko (je |sada |trenutno )?(\w+ )?(na celu|vodi|vodio|vodila)\b/.test(text);

      // events
      if (has(s, /^novosti$/)) {
        const list = content(s).filter((x) => x.w !== 'novosti');
        if (!list.length) {
          eatRe(s, /^novosti$/);
          if (!s.time) { const today = plainDay(D.edition), d = new Date(Date.UTC(+today.slice(0, 4), +today.slice(4, 6) - 1, +today.slice(6) - 30)), a = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`; s.time = {a, b: today, text: `последњих 30 дана (од ${showDate(a)})`, range: true}; }
          s.newest = true;
          return answerEvents(s, {});
        }
        s.t.forEach((x) => { if (x.w === 'novosti') x.used = true; });
        const c = await resolveCase(s, 'predmet', list.filter((x) => !CASE_WORDS.test(x.w)));
        if (c) return c.ask || answerCase(s, c.c);
        const r = await resolvePerson(s, 'lice', 'dogadjaji');
        if (r && r.ask) return r.ask;
        if (r && r.actor && !content(s).length) { s.newest = true; return answerEvents(s, {who: r.actor}); }
        return unread(s, list);
      }
      if (newsy && (dated || !/\b(desava|desavalo|zbiva) (se )?(sa|s)\b/.test(text)) || has(s, /^(dogadjaj\w*|hronologij\w*)$/)) {
        eatVerbs(); eatRe(s, /^(hronologij\w*|predmet\w*|slucaj\w*|afer\w*)$/);
        const list = content(s);
        if (!list.length) return s.time ? answerEvents(s, {}) : refuse(s, 'nejasno', 'Допишите месец, годину, предмет или име, на пример „Шта се десило у новембру 2024".');
        const spanS = {t: s.t.map((x) => Object.assign({}, x)), picks: s.picks};
        const actors = findActors(spanS, {people: true, others: false});
        const direct = findCases(list);
        const byName = actors.length === 1 && !content(spanS).length && !direct.whole;
        if (direct.hits.length && !byName && (direct.sure || !actors.length)) { const r = await resolveCase(s, 'dogadjaji', list); if (r.ask) return r.ask; return answerEvents(s, {c: r.c}); }
        const r = await resolvePerson(s, 'lice', 'dogadjaji');
        if (r && r.ask) return r.ask;
        if (r && r.actor && !content(s).length) return answerEvents(s, {who: r.actor});
        if (r && r.register) return refuse(s, 'nema-podataka', `${r.register.name} постоји само у регистру функционера. За такве записе сајт не води догађаје.`, {links: [{text: `Регистар: ${r.register.name}`, href: registerHref(r.register.id)}]});
        s.t.forEach((x) => { if (list.includes(x)) x.used = false; });
        const c = await resolveCase(s, 'dogadjaji', list);
        if (c) return c.ask || answerEvents(s, {c: c.c});
        return unread(s, list);
      }
      // guilt
      if (guilty.length) {
        if (/^(\w+ )?ko (je|su|sve)\b/.test(text)) {
          // „Ко је осуђен за …" asks about the case; a name in it may be the victim
          const about = s.t.filter((x) => !x.used && !STOP.has(x.w) && !GUILT.test(x.w)), hit = about.length > 1 ? clearCase(about) : null;
          if (hit && hit.c && hit.full) { eat(s.t); return answerCase(s, hit.c, '', true); }
        }
        const copy = {t: s.t.map((x) => Object.assign({}, x)), picks: s.picks};
        eat(guilty); eatRe(s, /^(pravnosnazn\w*|pravosnazn\w*|iko|ikad\w*|bez|sudjen\w*|predmet\w*|slucaj\w*|afer\w*|zbog)$/);
        const keep = s.t.map((x) => x.used);
        const beside = findActors({t: s.t.map((x) => Object.assign({}, x))}, {people: true, others: false});
        if (beside.length === 1) {
          const at = new Set(beside[0].span.map((x) => x.at)), more = content(s).filter((x) => !at.has(x.at)), hit = more.length ? clearCase(more) : null;
          if (hit && hit.full && (hit.c || (beside[0].ents.length === 1 && hit.near.length > 1))) { eat(more); s.about = hit.c; s.near = hit.c ? null : hit.near.map((x) => x.c); }
        }
        const r = await resolvePerson(s, 'lice', 'krivica', {needRegister: true});
        if (r && r.ask) return r.ask;
        if (r && r.many) return refuse(s, 'nejasno', 'Питање помиње више особа. Питајте за једну по једну.');
        if (r && !content(s).length) {
          if (r.actor) return answerCasesOf(s, r.actor, true);
          return answer(s, 'krivica', 'nema', `Сајт не утврђује кривицу; то чини само правноснажна пресуда. ${r.register.name} постоји само у регистру функционера, без уписане улоге у предметима на сајту. То није ни потврда ни порицање.`, {links: [{text: `Регистар: ${r.register.name}`, href: registerHref(r.register.id)}], gaps: [NOT_VERDICT], key: {person: `r${r.register.id}`, cases: []}});
        }
        s.t.forEach((x, i) => { x.used = keep[i]; });
        s.how = [];
        const list = content(s);
        const c = list.length ? await resolveCase(s, 'predmet', list) : null;
        if (c) return c.ask || answerCase(s, c.c, '', true);
        void copy;
        return list.length ? unread(s, list) : refuse(s, 'nejasno', 'Допишите име особе или предмет.');
      }
      // role of one actor in one named case
      if ((caseQuestion || has(s, /^(ulog\w*|umesan\w*|ucestv\w*)$/)) && has(s, /^(ulog\w*|umesan\w*|ucestv\w*)$/)) {
        const copy = {t: s.t.map((x) => Object.assign({}, x)), picks: s.picks};
        eatRe(copy, /^(ulog\w*|umesan\w*|ucestv\w*|imao|imala|kakv\w*|igra\w*)$/);
        const actors = findActors(copy, {people: true, others: false}), rest = content(copy).filter((x) => !CASE_WORDS.test(x.w));
        const found = actors.length === 1 && rest.length ? findCases(rest) : {hits: []};
        if (found.hits.length) {
          const span = actors[0], e = span.ents.find((x) => x.id === s.picks.lice) || (span.ents.length === 1 && !span.partial && span.ents[0]);
          if (!e) return choosePerson(s, 'lice', span, span.ents, 'predmeti-aktera');
          const c = found.hits.find((x) => x.id === s.picks.predmet) || (found.sure && found.hits[0]);
          if (!c) return choose(s, 'predmeti-aktera', 'predmet', 'Више предмета одговара питању. На који мислите?', found.hits.slice(0, 12).map((x) => ({text: x.title, hint: x.status, value: x.id})));
          s.how.push(`Питање: уписана улога у једном предмету`, `Особа: ${e.name}`, `Предмет: ${c.title}`);
          const inside = c.people.some(([n]) => n === e.i), file = await caseFile(c);
          return answer(s, 'predmeti-aktera', inside ? 'odgovor' : 'nema', inside ? `${e.name} у предмету „${c.title}" има уписану улогу: ${roleIn(c, e)}` : `${e.name} нема уписану улогу у предмету „${c.title}". То не значи да се то име не помиње у изворима.`, {
            records: inside ? [{date: showDate(c.asOf), text: `${c.title}. Улога у запису: ${roleIn(c, e)}`, level: '', note: c.status, sources: pick(file.s, file.body.src).slice(0, 3), href: caseHref(c.id)}] : [], total: inside ? 1 : 0,
            gaps: ['Улога је опис из записа. Може бити сведок, оштећени, орган или коментатор, и није оцена кривице.', NOT_VERDICT], links: [{text: 'Цео предмет', href: caseHref(c.id)}, {text: `Профил: ${e.name}`, href: actorHref(e)}], key: {person: e.id, case: c.id, cases: inside ? [c.id] : []}});
        }
      }
      // which cases an actor is in
      if (caseQuestion) {
        eatRe(s, /^(predmet\w*|slucaj\w*|afer\w*|postup\w*|pojavljuj\w*|pominj\w*|ucestvuj\w*|spominj\w*|umesan\w*|ucesni\w*|gde|cemu|svim?|nalazi|ulog\w*|sudsk\w*|sajtu|vezan\w*)$/);
        let spans = findActors(s, {people: true, others: true});
        if (!spans.length) spans = findTypos(s);
        const left = content(s);
        if (spans.length === 1 && !left.length) {
          const span = spans[0], e = span.ents.find((x) => x.id === s.picks.lice) || (span.ents.length === 1 && !span.partial && span.ents[0]);
          if (!e) return choosePerson(s, 'lice', span, span.ents, 'predmeti-aktera');
          s.how.push(`Актер: ${e.name}${span.typo ? ` (написано ${quoted(span.span)}, прочитано као ово име)` : span.surname ? ` (само презиме ${quoted(span.span)}; једини профил на сајту са тим презименом)` : ''}`);
          return answerCasesOf(s, e, false);
        }
        if (spans.length > 1 && !left.length) return refuse(s, 'nejasno', 'Питање помиње више актера. Питајте „Како су повезани … и …".');
        if (left.length) return refuse(s, 'nerazumljivo', `Не налазим профил за ${quoted(left)}. Питање о предметима ради за актере који имају профил на сајту.`);
        return refuse(s, 'nejasno', 'Допишите име особе или организације.');
      }
      // state of a case
      if (stateWord || (has(s, /^(predmet|slucaj|afera|aferu|aferi|aferom|predmetu|slucaju|predmetom|slucajem)$/) && !holderWord && !officeQuestion)) {
        eatRe(s, /^(dokle|stig\w*|status\w*|faz\w*|ishod\w*|epilog\w*|zavrsen\w*|zavrsi\w*|okoncan\w*|gotov\w*|novo|desava|zbiva|zna|kakav|kakvo|stanje|stanj\w*|pravn\w*|kojoj|sada|stoji|sad|trenutn\w*|dosl[aeio]|dosao|protiv)$/);
        const list = content(s).filter((x) => !CASE_WORDS.test(x.w));
        if (list.length) {
          const copy = {t: s.t.map((x) => Object.assign({}, x)), picks: s.picks};
          const byName = findActors(copy, {people: true, others: false}).length === 1 && !content(copy).some((x) => !CASE_WORDS.test(x.w)) && !findCases(list).whole;
          const r = byName ? null : await resolveCase(s, 'predmet', list);
          if (r) { if (r.ask) return r.ask; if (s.time && !s.time.now) return answerEvents(s, {c: r.c}); return answerCase(s, r.c); }
          if (byName) eatRe(s, CASE_WORDS);
          const p = await resolvePerson(s, 'lice', 'ko-je');
          if (p && p.actor && !content(s).length) {
            const own = casesOf(p.actor);
            if (own.length !== 1) return answerCasesOf(s, p.actor, false);
            s.how.push(`Предмет: ${own[0].title} (једини на сајту у коме се та особа појављује)`);
            return answerCase(s, own[0]);
          }
          if (p && p.ask) return p.ask;
          // „нема предмета" would deny a case that is there under other words: the cases that hold most of the words are named instead
          const hits = caseList.map((c) => ({c, n: list.reduce((n, x) => n + (c.aliases[0].some((w) => sameWord(x.w, w)) ? 2 : c.vocab.some((w) => sameWord(x.w, w)) ? 1 : 0), 0)})).filter((v) => v.n > 1).sort((p, q) => q.n - p.n).filter((v, _, l) => v.n >= l[0].n - 0.5).slice(0, 3).map((v) => v.c);
          return refuse(s, 'nerazumljivo', `Нисам нашао предмет који садржи све речи: ${quoted(list)}. ${hits.length ? `Најближе је: ${hits.map((c) => `„${c.title}"`).join('; ')}.` : 'То не значи да предмета нема; покушајте другим речима.'}`, hits.length ? {options: hits.map((c) => ({text: c.title, hint: c.status, pick: {}, q: `Докле је стигао предмет „${c.title}"?`}))} : {});
        }
        return refuse(s, 'nejasno', 'Допишите који предмет вас занима.');
      }
      // offices of a person
      if (officeQuestion || holderWord) {
        const before = s.t.map((x) => x.used);
        const titleHidden = s.t.filter((x) => Object.values(TITLES).some((re) => re.test(x.w)));
        eat(titleHidden);
        const personSpan = findActors(s, {people: true, others: false});
        s.t.forEach((x, i) => { x.used = before[i]; });
        const asksWho = /\b(ko|koga) (je|su|vodi|bio|bila)\b|^ko\b/.test(text);
        if ((officeQuestion && !asksWho) || (personSpan.length && !asksWho && !/^(ministar|predsednik|gradonacelnik|direktor)/.test(text))) {
          eatRe(s, /^(funkcij\w*|polozaj\w*|duznost\w*|mandat\w*|kada|kad|dokad|otkad|do|od|obavlja\w*|vrsi\w*|drza\w*|javn\w*|vlasti|sve|lista|spisak|cime|bavi\w*|postao|postala|izabran\w*|imenovan\w*|smenjen\w*|razresen\w*|trajao|traje|nalazi\w*)$/);
          let office = null;
          if (titleHidden.length && personSpan.length) {
            const inSpan = new Set(personSpan.flatMap((p) => p.span.map((x) => s.t.findIndex((y) => y.at === x.at))));
            const sub = {t: s.t.map((x, i) => Object.assign({}, x, {used: x.used || inSpan.has(i)})), picks: s.picks, q: s.q, how: s.how, notes: s.notes};
            const o = findOffice(sub, 'funkcije-osobe');
            // „Да ли је Тадић био председник": of several offices take the one this person is recorded in
            const mine = o && o.ask && personSpan.length === 1 && personSpan[0].ents.length === 1 ? o.ask.options.map((x) => x.pick.funkcija).filter((k) => (D.of[personSpan[0].ents[0].id] || []).includes(k)) : [];
            if (mine.length === 1) { o.office = offices.find((x) => x.key === mine[0]); o.ask = null; eat(sub.t.filter((x) => titleHidden.some((y) => y.at === x.at))); }
            if (o && o.ask) return o.ask;
            if (!o || !o.office) return unread(s, titleHidden);
            office = o.office;
            sub.t.forEach((x, i) => { if (x.used && !inSpan.has(i)) s.t[i].used = true; });
          }
          // „кад је Стефановић био министар полиције": of several people with that surname one is recorded in this office
          if (office && !s.picks.lice && personSpan.length === 1 && personSpan[0].ents.length > 1) {
            const held = personSpan[0].ents.filter((e) => (D.of[e.id] || []).includes(office.key));
            if (held.length === 1) { s.picks = Object.assign({}, s.picks, {lice: held[0].id}); s.notes.push(`Више особа на сајту има то презиме; на тој функцији је у записима само ${held[0].name}.`); }
          }
          const r = await resolvePerson(s, 'lice', 'funkcije-osobe', {needRegister: true});
          if (r && r.ask) return r.ask;
          if (r && r.many) return refuse(s, 'nejasno', 'Питање помиње више особа. Питајте за једну по једну.');
          const left = content(s);
          if (r && !left.length) return answerOffices(s, r, office);
          if (!r) return left.length ? refuse(s, 'nerazumljivo', `У профилима и регистру не налазим особу ${quoted(left)}.`) : refuse(s, 'nejasno', 'Допишите име и презиме особе.');
          return unread(s, left);
        }
        // who held an office
        const side = s.t.find((x) => !x.used && /^(pre|posle|nakon|nasledi\w*|zameni\w*)$/.test(x.w));
        if (side && !s.time) {
          // the holders of the asked office first: „градоначелник Ниша пре Павловића" needs no other Павловић
          const at = s.t.indexOf(side), who = s.t.slice(at + 1).filter((x) => !x.used && !STOP.has(x.w)), head = {t: s.t.map((x, i) => Object.assign({}, x, {used: x.used || i >= at || /^(bio|bila)$/.test(x.w)})), picks: {}, q: s.q, how: [], notes: []};
          const o = who.length && who.length < 4 && /^(pre|posle|nakon)$/.test(side.w) ? findOffice(head, 'funkcija') : null;
          if (o && o.office) {
            const rows = (await load('funkcije.json')).heads[o.office.key].r, ids = new Map(rows.filter((r) => { const n = words(r[2].replace(/\([^)]*\)/g, ' ')); return matchName(who, n); }).map((r) => [r[0] || r[1], r]));
            if (ids.size === 1) {
              const r = [...ids.values()][0];
              eat(who); side.used = true;
              s.beside = {side: side.w === 'pre' ? 'pre' : 'posle', who: r[0] ? {actor: entities.find((e) => e.id === r[0])} : {register: {id: r[1], name: r[2]}}};
            }
          }
        }
        if (side && !s.beside && !s.time && personSpan.length === 1 && personSpan[0].i > s.t.indexOf(side) - (/^(nasl|zam)/.test(side.w) ? 9 : 0)) {
          const hidden = s.t.filter((x) => titleHidden.includes(x) || (!x.used && x.at < side.at && !personSpan[0].span.some((y) => y.at === x.at)));
          const was = hidden.map((x) => x.used); eat(hidden); side.used = true; eatRe(s, /^(njega|nje|mandat\w*)$/);
          const r = await resolvePerson(s, 'lice', 'funkcija', {needRegister: true});
          hidden.forEach((x, i) => { x.used = was[i]; });
          if (r && r.ask) return r.ask;
          if (r && (r.actor || r.register)) s.beside = {side: side.w === 'pre' || (/^(nasl|zam)/.test(side.w) && /\bkoga\b/.test(text)) ? 'pre' : 'posle', who: r};
        }
        s.present = !s.time && !has(s, /^(bio|bila|bili|bile|sve|svi|lista|spisak|bivs\w*|nekadasnj\w*|raniji|ranije|prethodn\w*|istorij\w*|redom)$/);
        eatRe(s, /^(bivs\w*|nekadasnj\w*|raniji|ranije|istorij\w*|redom|lista|spisak|svi|nosioca)$/);
        eatRe(s, /^(funkcij\w*|polozaj\w*|duznost\w*|mandat\w*|bio|bila|obavlja\w*|vrsi\w*|doba|vreme|vremenu|nosilac|nosioci|mest[ou])$/);
        if (!s.time && !has(s, /^(bio|bila|bili|sve|bile)$/) && /\bko (je|su|vodi)\b|^ko (direktor|gradonacelnik|predsednik|guverner)\b/.test(text)) { const d = plainDay(D.edition); s.time = {a: d, b: d, d, text: `дан издања (${showDate(d)})`, now: true}; }
        const o = findOffice(s, 'funkcija');
        if (o && o.ask) return o.ask;
        if (o && o.none) return answer(s, 'funkcija', 'nema', `У записима нема ниједног носиоца за „${o.none}".`, {gaps: OFFICE_GAPS, key: {names: []}, links: [{text: 'Регистар функционера', href: `${base}#/registar-imovine`}]});
        if (o && o.office) { const left = content(s); return left.length ? unread(s, left) : officeAnswer(s, o.office); }
        if (o && o.bad) return o.why ? refuse(s, 'nejasno', o.why) : refuse(s, 'nerazumljivo', `Не познајем функцију или место у питању: ${quoted(o.bad.length ? o.bad : content(s))}.`);
        const g = await registerOffice(s, 'funkcija');
        if (g && g.ask) return g.ask;
        if (g && g.answer) return g.answer;
        if (g && g.none) return answer(s, 'funkcija', 'nema', `У огледалу регистра нема уписа за „${g.none}".`, {gaps: OFFICE_GAPS, key: {names: []}, links: [{text: 'Регистар функционера', href: `${base}#/registar-imovine`}]});
        return refuse(s, 'nerazumljivo', `Не налазим ту функцију или установу: ${quoted((g && g.bad) || content(s))}.`);
      }
      // bare name or case
      const list = content(s);
      if (!list.length) return s.time ? answerEvents(s, {}) : refuse(s, 'nejasno', 'Питање нема имена, предмета, функције ни времена. Погледајте примере испод.');
      const probe = {t: s.t.map((x) => Object.assign({}, x)), picks: s.picks};
      const spans = findActors(probe, {people: true, others: true});
      const direct = findCases(list);
      const whole = spans.length === 1 && !content(probe).length;
      if (whole && !direct.whole && !s.time && /^(sta|sto|ko) je\b/.test(text) && spans[0].ents.length === 1 && spans[0].ents[0].kind !== 'p') { eat(list); s.how.push(`Актер: ${spans[0].ents[0].name}`); return answerWho(s, {actor: spans[0].ents[0]}); }
      if (direct.hits.length && direct.sure && !(whole && spans[0].ents[0].kind === 'p')) { const r = await resolveCase(s, 'predmet', list); if (r.ask) return r.ask; return s.time && !(s.time.d && s.time.d.length === 4 && `${r.c.id} ${r.c.title}`.includes(s.time.d)) ? answerEvents(s, {c: r.c}) : answerCase(s, r.c); }
      if (whole) {
        const span = spans[0], e = span.ents.find((x) => x.id === s.picks.lice) || (span.ents.length === 1 && !span.partial && span.ents[0]);
        if (!e && !/^r/.test(s.picks.lice || '')) return choosePerson(s, 'lice', span, span.ents, 'ko-je');
        if (e && e.kind !== 'p') { eat(list); s.how.push(`Актер: ${e.name}`); return s.time ? unread(s, s.t.filter((x) => /^\d{4}$/.test(x.w))) : answerWho(s, {actor: e}); }
      }
      if (direct.hits.length && !whole) { const r = await resolveCase(s, 'predmet', list); return r.ask || answerCase(s, r.c); }
      const r = await resolvePerson(s, 'lice', 'ko-je', {needRegister: true});
      if (r && r.ask) return r.ask;
      if (r && r.many && !content(s).length) return refuse(s, 'nejasno', 'Питање помиње више имена. Ако вас занима веза, питајте „Како су повезани … и …".');
      if (r && !content(s).length) {
        if (!s.time) return answerWho(s, r);
        if (!r.actor) return answerOffices(s, r);
        // no dated event in that time does not mean nothing is recorded: the office held then is
        const how = s.how.slice(), notes = s.notes.slice(), events = await answerEvents(s, {who: r.actor});
        if (events.status !== 'nema') return events;
        s.how = how; s.notes = notes;
        const held = await answerOffices(s, r);
        return held.status === 'odgovor' ? held : events;
      }
      s.t.forEach((x) => { if (list.includes(x)) x.used = false; });
      const c = await resolveCase(s, 'predmet', list);
      if (c) return c.ask || answerCase(s, c.c);
      return unread(s, list);
    }

    const EXAMPLES = [
      'Ко је био министар одбране 2019?', 'Које функције је имао Синиша Мали?', 'Докле је стигао предмет надстрешница?', 'Шта се десило у новембру 2024?',
      'Како су повезани Горан Весић и Томислав Момировић?', 'У којим предметима се појављује Братислав Гашић?', 'Колико новца за медије је дао Ниш 2021?', 'Колика је била излазност у Новом Саду?',
      'Колико предмета нема исход?', 'Ко је био градоначелник Београда у марту 2015?', 'Да ли је Предраг Колувија осуђен?', 'Шта се десило у предмету Јовањица 2024?', 'Ко је био директор БИА 2021?', 'Колико предмета је из 2024?',
    ];
    /* Suggestions use the lazy query index, never the detail shards. */
    function suggest(text, limit = 7) {
      if (!D) return [];
      const list = words(text), out = [];
      const add = (q) => { if (out.length < limit && !out.includes(q)) out.push(q); };
      if (!list.length) return [];
      const joined = list.join(' ');
      for (const q of EXAMPLES) if (joined.length > 1 && words(q).join(' ').startsWith(joined)) add(q);
      const tail = list.filter((w) => !STOP.has(w) && w.length > 1).slice(-2);
      if (!tail.some((w) => w.length > 2)) return out;
      const starts = (w, v) => v.startsWith(w) || (w.length > 4 && same(w, v));
      const score = (name) => (tail.every((w) => name.some((v) => starts(w, v))) ? 2 : tail[tail.length - 1].length > 2 && name.some((v) => starts(tail[tail.length - 1], v)) ? 1 : 0);
      const people = entities.filter((e) => e.kind === 'p' && e.n.length > 1).map((e) => ({e, k: score(e.n), c: casesOf(e).length, o: (D.of[e.id] || []).length})).filter((x) => x.k).sort((a, b) => b.k - a.k || b.o + b.c - a.o - a.c || (a.e.name < b.e.name ? -1 : 1));
      const hits = caseList.map((c) => ({c, k: score(c.vocab)})).filter((x) => x.k).sort((a, b) => b.k - a.k || a.c.title.length - b.c.title.length);
      const heads = offices.filter((o) => o.kind !== 'o' && o.rows).map((o) => ({o, k: score([...words(o.label), ...o.w])})).filter((x) => x.k === 2);
      for (const {o} of heads.slice(0, 3)) add(`Ко је био ${o.label.replace(', ', ' ')}?`);
      for (const {e, c, o} of people.slice(0, 3)) { if (o) add(`Функције: ${e.name}`); if (c) add(`У којим предметима се појављује ${e.name}?`); if (!o && !c) add(`Ко је ${e.name}?`); }
      for (const {c} of hits.slice(0, 3)) add(`Докле је стигао предмет „${c.title}"?`);
      return out;
    }
    return {bootstrap, init, ask, suggest, suggestAsync: async (text, limit) => { if (!words(text).length) return []; await init(); return suggest(text, limit); }, EXAMPLES, info: () => D, follow: async (question, prev) => { await init(); if (!kinds) kinds = (await (options.kinds || KINDS)())(helpers); const nearest = options.nearest || NEAREST; if (nearest && !near) { try { near = (await nearest())(helpers); } catch (_) { /* the older rule below still works */ } } return (near && await near.carry(question, prev).catch(() => '')) || kinds.follow(question, prev); }};
  }

  return {createEngine, words, forms, same, sameWord, typo, foldWord, showDate, LEVELS};
});
