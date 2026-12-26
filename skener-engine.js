/* „Скенер": reads one document (already turned into text), finds what stands in it, joins it with the public record
   and asks neutral questions about its arithmetic and dates. No DOM and no network: everything happens in the
   reader's browser, and the same file runs in scripts/test_skener.cjs. People, bodies, cases and municipalities
   are found by rentgen-engine.js, offices by vlast-engine.js, names of the money record by novac-engine.js.
   Rules and limits: docs/metod/skener.md. */
(function (root, make) {
  const node = typeof module === 'object' && module.exports;
  const api = node ? make(require('./rentgen-engine.js'), require('./vlast-engine.js'), require('./novac-engine.js')) : make(root.RentgenEngine, root.VlastEngine, root.NovacEngine);
  if (node) module.exports = api;
  else root.SkenerEngine = api;
}(typeof self === 'undefined' ? this : self, (R, V, N) => {
  'use strict';
  const MAX_TEXT = 600000, MAX_ZIP = 60e6;

  // ---------- one plain alphabet with the way back to the document ----------
  const ONE = {'„': '"', '“': '"', '”': '"', '«': '"', '»': '"', '’': "'", '‘': "'", '–': '-', '—': '-', '−': '-', '‑': '-', '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '\t': ' ', '\r': ' ', '\f': '\n'};
  function fold(text) {
    let s = '';
    const at = [];
    for (let i = 0; i < text.length; i += 1) {
      const c = text[i];
      let f = ONE[c];
      if (f === undefined) f = c < '\u0080' ? c.toLowerCase() : R.foldWord(c);
      if (f.length === 1 && f > '\u007f') f = f.normalize('NFD')[0];
      for (const x of f) { s += x; at.push(i); }
    }
    at.push(text.length);
    return {s, at};
  }
  /* A wrapped line is one sentence: such a line end becomes a space. The length never changes, so every place stays the same. */
  function unwrap(text) {
    const lines = text.split('\n');
    let out = '';
    lines.forEach((line, i) => {
      out += line;
      if (i === lines.length - 1) return;
      const next = lines[i + 1].trimStart(), here = line.trimEnd();
      const soft = here && next && here.length > 40 && !/[:;]$/.test(here) && !/\s{3,}\S+$/.test(here)
        && (/^[\p{Ll}(„"“]/u.test(next) || (here.length > 60 && !/[.!?]$/.test(here) && /^[\p{Lu}\d]/u.test(next) && !/^\d{1,2}[.)]\s/.test(next)) || (/(?<!\p{L})(?:бр|br|ст|st|чл|čl|тач|tač|\d)\.$/iu.test(here) && /^\d/.test(next)));
      out += soft ? ' ' : '\n';
    });
    return out;
  }

  // ---------- private numbers ----------
  const digitsOf = (t) => t.replace(/\D/g, '');
  function jmbgOk(d) {
    if (!/^\d{13}$/.test(d)) return false;
    const day = +d.slice(0, 2), month = +d.slice(2, 4), y = +d.slice(4, 7);
    if (!day || day > 31 || !month || month > 12 || (y > 30 && y < 880)) return false;
    let sum = 0;
    for (let i = 0; i < 12; i += 1) sum += +d[i] * (7 - (i % 6));
    const c = 11 - (sum % 11);
    return (c > 9 ? 0 : c) === +d[12];
  }
  /* Hides personal and account numbers behind dots of the same length. When in doubt it hides: a thirteen digit number is always hidden. */
  function mask(text) {
    const {s, at} = fold(text), cut = [];
    const found = {jmbg: 0, racun: 0, isprava: 0};
    const add = (kind, from, to) => { if (cut.some(([a, b]) => from < b && to > a)) return; found[kind] += 1; cut.push([from, to]); };
    for (const m of s.matchAll(/\bjmbg\w*[^0-9\n]{0,18}([0-9ol][0-9ol .-]{9,18}[0-9ol])/g)) add('jmbg', m.index + m[0].length - m[1].length, m.index + m[0].length);
    for (const m of s.matchAll(/(?<![\d.,\/-])\d(?: ?\d){12}(?![\d\/-]|[.,]\d)/g)) add('jmbg', m.index, m.index + m[0].length);
    for (const m of s.matchAll(/\brs ?\d{2}(?: ?\d){18}(?!\d)/g)) add('racun', m.index, m.index + m[0].length);
    for (const m of s.matchAll(/(?<![\d\/.-])\d{3} ?- ?\d(?:[ -]?\d){4,13} ?- ?\d{2}(?![\d\/-])/g)) add('racun', m.index, m.index + m[0].length);
    for (const m of s.matchAll(/(?<!\d)\d{18}(?!\d)/g)) add('racun', m.index, m.index + m[0].length);
    for (const m of s.matchAll(/\b(?:racun\w*|tek\.? ?rn?\w*|ziro ?-?racun\w*)(?: (?:kod|br\w*)\b[^0-9\n]{0,60}|[^0-9\n]{0,30})(\d[\d -]{8,24}\d)/g)) add('racun', m.index + m[0].length - m[1].length, m.index + m[0].length);
    for (const m of s.matchAll(/\b(?:licn\w+ kart\w*|l\.? ?k\.?|pasos\w*|putn\w+ isprav\w*)[^0-9\n]{0,30}(\d{6,9})(?!\d)/g)) add('isprava', m.index + m[0].length - m[1].length, m.index + m[0].length);
    const out = [...text];
    if (out.length !== text.length) out.splice(0, out.length, ...text.split(''));
    for (const [a, b] of cut) for (let i = at[a]; i < at[b - 1] + 1; i += 1) if (/[\p{L}\d]/u.test(out[i])) out[i] = '•';
    return {text: out.join(''), ...found};
  }

  // ---------- company numbers ----------
  function pibOk(d) {
    if (!/^\d{9}$/.test(d)) return false;
    let p = 10;
    for (let i = 0; i < 8; i += 1) { p = (p + +d[i]) % 10 || 10; p = (p * 2) % 11; }
    return (11 - p) % 10 === +d[8];
  }
  /* The weights were checked on the 1,683 company numbers of the money record: all of them pass. */
  function mbOk(d) {
    if (!/^\d{8}$/.test(d)) return false;
    const c = 11 - [2, 7, 6, 5, 4, 3, 2].reduce((s, w, i) => s + w * +d[i], 0) % 11;
    return (c > 9 ? 0 : c) === +d[7];
  }

  // ---------- the document ----------
  function open(pages) {
    let text = '';
    const list = [];
    for (const p of pages) {
      if (text) text += '\n\n';
      const from = text.length;
      text += String(p.text || '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/\u00ad/g, '');
      list.push({n: p.n, from, to: text.length, ocr: !!p.ocr, conf: p.conf});
      if (text.length > MAX_TEXT) break;
    }
    const cut = text.length > MAX_TEXT;
    text = text.slice(0, MAX_TEXT);
    const hidden = mask(text);
    return {raw: text, text: hidden.text, hidden, pages: list, cut, ocr: list.some((p) => p.ocr), pageOf: (at) => (list.filter((p) => p.from <= at).pop() || list[0] || {n: 1}).n};
  }

  // ---------- numbers and money ----------
  const NUM = '(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d{1,3}(?: \\d{3})+(?:[,.]\\d{2})?|\\d+[,.]\\d{1,2}|\\d+)';
  const SCALE = '(?:hiljad\\w*|hilj\\.|milion\\w*|mil\\.|milijard\\w*|mlrd\\.?)';
  const CUR = '(?:rsd|dinar\\w*|din\\b\\.?|evr\\w*|eur\\b|€|usd|dolar\\w*)';
  const MONEY = new RegExp(`(?<![\\d.,/-])(?:(rsd|eur|€|usd)\\s?)?(${NUM})(?![\\d/]|[.,-]\\d)(?:\\s?(${SCALE}))?(?:\\s?(${CUR}))?`, 'g');
  function toNumber(raw) {
    let t = raw.replace(/ /g, '');
    const comma = t.lastIndexOf(','), dot = t.lastIndexOf('.');
    if (comma > dot) t = /,\d{3}$/.test(t) && dot < 0 && !/^0,/.test(t) ? t.replace(/,/g, '') : t.replace(/\./g, '').replace(',', '.');
    else if (dot > comma) t = /\.\d{3}$/.test(t) ? t.replace(/\./g, '') : t.replace(/,/g, '');
    return Number(t);
  }
  const unit = (w) => (!w ? '' : /^(rsd|din)/.test(w) ? 'RSD' : /^(evr|eur|€)/.test(w) ? 'EUR' : 'USD');
  const times = (w) => (!w ? 1 : /^hilj/.test(w) ? 1e3 : /^(milij|mlrd)/.test(w) ? 1e9 : 1e6);
  const TAX = '(?:pdv\\w*|porez\\w* na dodatu vrednost)';
  const WITHOUT = `(?:bez\\s+(?:(?:obracunat|uracunat|iskazan)\\w*\\s+)?(?:iznosa\\s+)?${TAX}|(?:plus|uvecan\\w*(?:\\s+za)?)\\s+(?:pripadajuc\\w+\\s+)?${TAX}|na koj\\w+ se obracunava\\s+${TAX})`;
  const WITH = `(?:(?<![a-z])(?:sa|s|ukljucujuci|ukljucen\\w*)\\s+(?:(?:obracunat|uracunat|iskazan|pripadajuc)\\w*\\s+)?${TAX}|${TAX}\\S*\\s+(?:je\\s+)?uracunat\\w*)`;
  const LABEL = new RegExp(`(${WITHOUT})|(${WITH})|(${TAX})`, 'g');
  const AFTER = new RegExp(`^ *(?:\\([^)\\n]{0,160}\\) *)?(?:${CUR})? *[(,]? *(?:(${WITHOUT})|(${WITH}))`);
  const ROLE = [['proc', /procenjen\w*/g], ['ugovor', /\b(ugovoren\w*|vrednost\w* ugovora|ugovor\w* vrednost\w*|ponuden\w*|cen[aeu]\b|vrednost\w* (?:radova|usluga|dobara)|dodeljuje)/g],
    ['drugo', /\b(kazn\w*|penal\w*|garancij\w*|menic\w*|avans\w*|depozit\w*|taks\w*|trosk\w*|naknad\w*|osigura\w*|najvis\w* do|jedinicn\w*|po satu|po komadu|sat|kvadrat\w*)/g]];

  function amounts(f, line) {
    const {s, at} = f, out = [];
    for (const m of s.matchAll(MONEY)) {
      const [whole, pre, num, scale, post] = m, from = m.index, to = from + whole.length;
      if (/^\s?%|^\s?odsto|^\s?posto/.test(s.slice(to, to + 7))) continue;
      let cur = unit(pre || post);
      if (!cur) { const more = new RegExp(`^\\s*\\([^)\\n]{0,200}\\)\\s*(${CUR})`).exec(s.slice(to, to + 230)); if (more) cur = unit(more[1]); }
      const grouped = /^\d{1,3}(?:[., ]\d{3})+/.test(num), dec = /[.,]\d{2}$/.test(num);
      if (!cur && !(grouped && dec)) {
        const row = s.slice(s.lastIndexOf('\n', from) + 1, from);
        if (!(grouped && /[.,]\d{3}[.,]\d{3}/.test(num) && /pdv|ukupn|svega|vrednost|cena|iznos/.test(row))) continue;
      }
      if (!cur && / /.test(num) && !dec) continue;
      const value = toNumber(num) * times(scale);
      if (!Number.isFinite(value) || value === 0) continue;
      out.push({from, to, value, cur, round: !!scale, vat: '', role: '', rate: 0});
    }
    let floor = 0;
    out.forEach((a, i) => {
      const next = out[i + 1], end = Math.min(a.to + 260, next ? next.from : s.length);
      const start = Math.max(floor, i ? out[i - 1].to : 0, a.from - 170, s.lastIndexOf('\n', a.from - 1) + 1);
      const before = s.slice(start, a.from), labels = [...before.matchAll(LABEL)], last = labels[labels.length - 1];
      const after = AFTER.exec(s.slice(a.to, end));
      const mine = after && !(next && last && s.slice(a.to + after[0].length, next.from).trim().length < 5 && !/\(/.test(after[0]));
      if (mine) { a.vat = after[1] ? 'bez' : 'sa'; floor = a.to + after[0].length; }
      else if (last) { a.vat = last[1] ? 'bez' : last[2] ? 'sa' : 'pdv'; floor = a.to; }
      const rate = a.vat === 'pdv' && /(\d{1,2})(?:[.,]0+)?\s?%/.exec(before.slice(last.index));
      if (rate) a.rate = +rate[1];
      let best = -1;
      const said = s.slice(Math.max(s.lastIndexOf('\n', a.from - 1) + 1, a.from - 170), a.from).split(/(?<=[a-z]{3})\. (?=[a-z])/).pop();
      for (const [name, re] of ROLE) for (const m of said.matchAll(re)) if (m.index > best) { best = m.index; a.role = name; }
      a.total = /\b(?:ukupn\w*|svega|zbir)\b/.test(s.slice(s.lastIndexOf('\n', a.from - 1) + 1, a.from));
    });
    return out.map((a) => ({...a, s0: a.from, from: at[a.from], to: at[a.to - 1] + 1, page: line(at[a.from])}));
  }

  // ---------- small readers ----------
  const place = (f, m, group) => {
    const from = group === undefined ? m.index : m.index + m[0].lastIndexOf(m[group]);
    const to = group === undefined ? m.index + m[0].length : from + m[group].length;
    return {from: f.at[from], to: f.at[Math.max(from, to - 1)] + 1};
  };
  function companyNumbers(f, doc) {
    const out = [];
    for (const m of f.s.matchAll(/\b(?:mat(?:icn\w*|\.)? ?br(?:oj\w*|\.)?|mb)\b[ .:\-]*(?:(?:je|firme|pravnog lica|ponudaca|narucioca|preduzeca)[ :]*)?(\d{8})(?!\d)/g)) out.push({k: 'mb', v: m[1], ok: mbOk(m[1]), ...place(f, m, 1)});
    for (const m of f.s.matchAll(/\b(?:pib\w*|poresk\w+ (?:identifikacion\w+ )?broj\w*)\b[ .:\-]*(?:(?:je|firme|br\.?|broj)[ :]*)?(\d{9})(?!\d)/g)) out.push({k: 'pib', v: m[1], ok: pibOk(m[1]), ...place(f, m, 1)});
    return out.sort((a, b) => a.from - b.from).map((x) => ({...x, page: doc.pageOf(x.from)}));
  }

  const COURT = /(?<![\p{L}\d])((?:[KКPПGГUУIИSСRР]|Кж|Кзз|Кз|Кп|Kž|Kzz|Kp|Пж|Прж|Рев|Rev|Пл|Уж|Už|Уз|Ип|Ив|Ии|Ст|St|Кт|Кти|Ктн|Кто|Кту|КТ|КТИ|КТО|KT|KTI|KTO|Кпо\d?|Кв|Kv|Гж\d?|Gž\d?|П1|P1|Прв|Су|Su|Пк|Pk|Спк|Прз|Кпп|Кпр))\.?[ \-]?(?:(?:По|Po)\d\.?\s?)?(?:бр|br)?(?:ој|oj)?\.?\s?(\d{1,5}\/(?:19|20)?\d{2})(?![\d\/])/gu;
  const REF = '((?:[a-z]{1,5}[ \\-]?)?\\d[\\da-z]*(?:(?:[-/.]| ?/ ?)[\\da-z]+)+|\\d{5,8})(?![\\d])';
  const NUMBERED = new RegExp(`\\b(jn(?:mv|vv|op)?|javn\\w+ nabavk\\w*(?: (?:male|velike) vrednosti)?|nabavk\\w*|postupk\\w+|ugovor\\w*|aneks\\w*|odluk\\w*|resenj\\w*|zakljuc\\w+|zapisnik\\w*|izvestaj\\w*|predmet\\w*|zahtev\\w*|ponud\\w*|del(?:ovodn\\w+|\\.)?)?(?: (?:pod|je))?\\s*(?:\\b(?:broj\\w*|br\\b\\.?)|(?<=\\b(?:jn|jnmv|jnvv)))\\s*:?\\s*${REF}`, 'g');
  /* Case numbers of courts and prosecutors, procurement numbers and the numbers bodies give to their acts. */
  function references(text, f, doc) {
    const out = [], taken = [];
    const put = (row) => { if (taken.some(([a, b]) => row.from < b && row.to > a)) return; taken.push([row.from, row.to]); out.push({...row, page: doc.pageOf(row.from)}); };
    for (const m of text.matchAll(COURT)) { const type = m[1]; put({k: /^[КK][ТT]|^Кт/u.test(type) ? 'tuzilac' : 'sud', v: m[0].trim(), from: m.index, to: m.index + m[0].length}); }
    for (const m of f.s.matchAll(NUMBERED)) {
      const near = f.s.slice(Math.max(0, m.index - 45), m.index);
      if (/glasnik|sl\. ?gl|glasil|telefon|tel\.?|racun|faks|parcel|k\.? ?p\.?\s*$|soba|stan\s*$|ulic/.test(near) && !m[1]) continue;
      const v = m[2].trim();
      if (/^\d{1,2}\.\d{1,2}\.(?:19|20)?\d{2}$/.test(v) || (/^\d{5,8}$/.test(v) && !/^(jn|javn|nabavk|postupk)/.test(m[1] || ''))) continue;
      if (/^\d{1,3}(?:\.\d{3})+$/.test(v)) continue;
      const w = m[1] || '';
      put({k: /^(jn|javn|nabavk)/.test(w) || /^(?:\d\d )?404-/.test(v) ? 'nabavka' : /^(ugovor|aneks)/.test(w) ? 'ugovor' : 'akt', v: '', ...place(f, m, 2)});
    }
    for (const m of f.s.matchAll(/(?<![\d./-])(?:\d{2} )?\d{2,4}-\d{1,5}(?:[\/-]\d{1,6}){0,3}\/(?:20)?\d{2}(?:-\d{1,3})?(?![\d\/])/g)) put({k: /^(\d\d )?404-/.test(m[0]) ? 'nabavka' : 'akt', v: '', ...place(f, m)});
    return out.sort((a, b) => a.from - b.from).map((x) => ({...x, v: x.v || text.slice(x.from, x.to).trim()}));
  }
  /* One number written in several ways: „ЈН бр. 49/2025", „49/25". Compared with the numbers of the record. */
  const refKey = (v) => fold(String(v || '')).s.replace(/^(?:c?jn(?:mv|vv|op)?|br|broj)[ .:]*(?:br\w*\.?)?\s*/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-20(\d\d)(?=$|-\d{1,2}$)/, '-$1');

  const LAW_END = /\s*(?:[("„,;:.\n]|\b(?:i (?:clan|cl\.)|a u vezi|u vezi|donos\w*|doneo|donela|izda\w*|zakljuc\w*|kojim|koji|kao i|od \d|propisan\w*|predviden\w*|narucilac|na (?:zahtev|predlog)|sud\b|ovaj|opstin\w+ v|grad\w* v|direktor|inspektor|je\b|su\b|te\b))/;
  function laws(text, f, doc, known) {
    const out = [], base = (known || []).map((z) => ({...z, w: key(z.ime)}));
    function key(name) { return fold(name).s.replace(/^zakon\w*/, 'z').replace(/^ustav\w*/, 'ustav').split(/[^a-z0-9]+/).filter((w) => w.length > 2).map((w) => w.slice(0, 5)).join(' '); }
    const re = /(?:\b(?:cl(?:an\w*|\.)|cl)\s*(\d{1,3}[a-z]?)\.?((?:\s*(?:,|i|do|-|st(?:av\w*|\.)|tac(?:k\w*|\.)|al\w+|u vezi sa?|cl(?:an\w*|\.)|\d{1,3}[a-z]?[.)]*)){0,22})\s*)?\b(zakon(?:a|ik\w*|om|u|)|ustav\w*|uredb\w+|pravilnik\w*)\s+((?:o|republike srbije|za)\b[^\n]{0,110})?/g;
    for (const m of f.s.matchAll(re)) {
      const law = m[3], tail = m[4] || '';
      if (!tail && !(/^ustav/.test(law) && m[1])) { if (!(/^zakonik/.test(law))) continue; }
      if (/^zakon/.test(law) && !/^(o |za )/.test(tail) && !/^zakonik/.test(law)) continue;
      const stop = LAW_END.exec(tail), name = (stop ? tail.slice(0, stop.index) : tail).trimEnd();
      if (/^zakon/.test(law) && name.split(' ').length < 2) continue;
      const start = m.index + m[0].length - tail.length - (tail ? 1 : 0) - law.length, end = tail ? m.index + m[0].length - tail.length + name.length : m.index + m[0].trimEnd().length;
      const at0 = f.at[f.s.indexOf(law, Math.max(0, start - 3))], a = f.at[m.index], b = f.at[Math.max(0, end - 1)] + 1;
      const said = text.slice(at0, b).replace(/\s+/g, ' ').trim();
      const nominative = said.replace(/^(правилник|pravilnik)(?:а|a|ом|om|у|u)(?=\s)/i, '$1').replace(/^(уредб|uredb)(?:е|e|ом|om|у|u|и|i)(?=\s)/i, (m, w) => w + (/б$/i.test(w) ? 'а' : 'a')).replace(/^(закон)(?:а|ом|у)(?=\s)/i, '$1').replace(/^(zakon)(?:a|om|u)(?=\s)/i, '$1').replace(/^(законик)(?:а|ом|у)(?=\s)/i, '$1').replace(/^(zakonik)(?:a|om|u)(?=\s)/i, '$1');
      const k = key(nominative), hit = k.length > 4 && base.find((z) => z.w === k);
      const article = m[1] ? text.slice(a, at0).replace(/\s+/g, ' ').trim().replace(/^(?:чланови|члана|чланом|члану|члан|чл\.?|članovi|člana|članom|članu|član|čl\.?|clana|clan|cl\.?)\s*/i, '') : '';
      const old = out.find((x) => x.key === k && x.article === article);
      if (old) { old.times += 1; continue; }
      out.push({key: k, name: hit ? hit.ime : nominative[0].toUpperCase() + nominative.slice(1), article, url: hit ? hit.url : '', from: a, to: b, page: doc.pageOf(a), times: 1});
    }
    return out;
  }

  const WORDS = {jedan: 1, jednog: 1, dva: 2, tri: 3, cetiri: 4, pet: 5, sest: 6, sedam: 7, osam: 8, devet: 9, deset: 10, petnaest: 15, dvadeset: 20, trideset: 30, cetrdeset: 40, sezdeset: 60, devedeset: 90};
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  function addMonths(iso, n) {
    const [y, m, d] = iso.split('-').map(Number), all = y * 12 + m - 1 + n, yy = Math.floor(all / 12), mm = (all % 12) + 1;
    return `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(d, lastDay(yy, mm))).padStart(2, '0')}`;
  }
  /* „у року од 60 дана од дана потписивања", „најкасније до 15. марта 2025." */
  function deadlines(f, doc, dates, signed) {
    const out = [];
    const re = new RegExp(`\\b(?:u roku|rok\\w*(?:\\s+[a-z]+){0,6}?\\s*(?:je|iznosi|od|:)|najkasnije(?: u roku)?)\\s*:?\\s*(?:od\\s+)?(?:najvise\\s+|najduze\\s+|najkasnije\\s+)?(\\d{1,4}|${Object.keys(WORDS).join('|')})\\s*(?:\\([^)\\n]{0,30}\\)\\s*)?(radn\\w+ |kalendarsk\\w+ )?(dan|mesec|sat|cas|nedelj|godin)\\w*([^.;\\n]{0,110})`, 'g');
    for (const m of f.s.matchAll(re)) {
      const n = +m[1] || WORDS[m[1]] || 0, u = m[3] === 'cas' ? 'sat' : m[3];
      if (!n) continue;
      const tail = m[4], from = /^\s*(?:pocev\s+)?(?:racunajuci\s+)?(?:od|nakon|posle|po)\s+(?:dana\s+|datuma\s+|momenta\s+)?([a-z]*)/.exec(tail);
      const start = from && (/^(potpis|zakljuc|sklap|stup|obostr)/.test(from[1]) ? 'potpis' : /^(prijem|dostav|uruc|dobij)/.test(from[1]) ? 'prijem' : '');
      const cutTail = tail.length - (/^\s*(?:pocev\s+|racunajuci\s+)?(?:od|nakon|posle|po)\s+(?:[a-z]+\s*){1,5}/.exec(tail) || [''])[0].length;
      const pos = {from: f.at[m.index], to: f.at[m.index + m[0].length - cutTail - 1] + 1};
      let day = '';
      if (start === 'potpis' && signed && !(m[2] && /^radn/.test(m[2]))) day = u === 'dan' ? V.addDays(signed, n) : u === 'nedelj' ? V.addDays(signed, 7 * n) : u === 'mesec' ? addMonths(signed, n) : u === 'godin' ? addMonths(signed, 12 * n) : '';
      out.push({n, unit: u, work: !!(m[2] && /^radn/.test(m[2])), start, day, computed: !!day, ...pos});
    }
    const back = new Map(f.at.map((a, i) => [a, i]));
    for (const d of dates) {
      if (d.iso.length !== 10 || d.open) continue;
      const i = back.get(d.from), before = f.s.slice(Math.max(0, i - 80), i);
      if (/(?:najkasnije (?:do|dana|sa danom)|rok\w*[^.;\n]{0,60}(?:\bdo|\bje|:)|vaz\w+ (?:do|zakljucno sa)|(?:podne|podnos|dostav|zavrs|izvrs|ponud)\w*[^.;\n]{0,50}\bdo)\s*(?:dana\s*)?$/.test(before)) out.push({n: 0, unit: '', work: false, start: '', day: d.iso, computed: false, from: d.from, to: d.to});
    }
    return out.sort((a, b) => a.from - b.from).filter((x, i, all) => !all.slice(0, i).some((y) => x.from < y.to && y.from < x.to)).map((x) => ({...x, page: doc.pageOf(x.from)}));
  }

  // ---------- kind of the document ----------
  const KINDS = [
    ['zakon', 'Закон или други пропис', /^(?:\s*(?:republika srbija|narodna skupstina)\s*)*(?:predlog\s+)?(?:zakon\w*|uredb\w+|pravilnik\w*)\b/, /sluzbenom glasniku|stupa na snagu/],
    ['sporazum', 'Споразум о зајму или гаранцији', /\b(sporazum\w* o (?:zajmu|kreditu|garanciji|finansir)|ugovor\w* o (?:zajmu|kreditu|garanciji))/, null],
    ['aneks', 'Анекс уговора', /\baneks\w*(?: (?:br|broj|ugovor|i\b|ii\b|\d)|$)/, null],
    ['okrivljuje', 'Оптужни акт', /\b(optuznic\w*|optuzni predlog|okrivljuju? se)\b/, /okrivljen|osumnjicen/],
    ['presuda', 'Судска пресуда', /\bpresud[aue]\b|p r e s u d/, /u ime naroda|sudij/],
    ['odbacaj', 'Одлука тужилаштва о пријави', /\b(odbacuje se krivicna prijava|resenje o odbacaju|odbacaj\w*)\b/, null],
    ['konkurs', 'Одлука о расподели новца на конкурсу', /\b(?:resenj|odluk)\w+\.? o (?:raspodeli|rasporedjivanju|do[dl]eli) (?:budzetskih )?sredstava/, /konkurs|projek/],
    ['dodela', 'Одлука о додели уговора', /\bodluk\w+ o (?:dodeli|izboru)\b/, /najpovoljnij|ponud/],
    ['obustava', 'Одлука о обустави набавке', /\bodluk\w+ o obustav/, /nabavk/],
    ['ocena', 'Извештај о поступку набавке', /\bizvestaj\w* o (?:postupku|strucnoj oceni|sprovedenom)/, /ponud/],
    ['poziv', 'Јавни позив или конкурсна документација', /\b(javni poziv|konkursna dokumentacija|poziv za podnosenje ponuda)\b/, /ponud/],
    ['dozvola', 'Грађевинска дозвола', /\b(gradevinsk\w+ dozvol\w+|gradjevinsk\w+ dozvol\w+|resenj\w+ o lokacijsk)/, /objek|parcel/],
    ['zapisnik', 'Записник инспекције', /\bzapisnik\w* o (?:inspekcij|kontroli|nadzoru|izvrsenom)/, /inspek/],
    ['inspekcija', 'Решење инспекције', /\b(inspektor\w*|inspekcij\w*)\b[\s\S]{0,400}\bresenj[ea]\b|\bnalaze se\b[\s\S]{0,300}inspek/, /inspek/],
    ['odgovor', 'Одговор на захтев за информације', /\b(?:odgovor na (?:vas )?zahtev|obavestenj\w* (?:po|o) zahtev\w*|zahtev\w* za (?:slobodan )?pristup informacij)/, /informacij\w* od javnog znacaja/],
    ['budzet', 'Буџет или финансијски план', /\b(odluk\w+ o (?:izmen\w+ (?:i dopun\w+ )?odluke o )?budzetu|budzet\w* (?:opstine|grada|republike)|finansijski plan|zavrsni racun)\b/, /rashod|prihod|konto|pozicij/],
    ['otkaz', 'Решење о радном односу', /\b(otkaz\w* ugovora o radu|resenj\w+ o otkazu|prestank\w* radnog odnosa)\b/, /zaposlen/],
    ['racun', 'Рачун или ситуација', /\b(faktur\w*|racun br(?:oj|\.)?(?![a-z]) ?:? ?(?=[\da-z])(?!\d{3}-\d{5})|privremena situacija|okoncana situacija|racun - otpremnica)\b/, /pib|iznos/],
    ['ugovor', 'Уговор', /\bugovor\w?\b(?! o radu)/, /ugovorn\w+ stran|zakljucuj|narucilac|izvodac|izvodjac|prodavac|kupac/],
    ['sudresenje', 'Судско решење', /\bsud\w*\b[\s\S]{0,600}\bresenj[ea]\b/, /sudij/],
    ['resenje', 'Управно решење или одлука', /\b(resenj[ea]|zakljucak|odluk[au])\b/, /pravna pouka|uputstvo o pravnom|obrazlozenj|zalb/],
  ];
  KINDS.forEach((k) => { k[2] = new RegExp(k[2].source.replace(/ (?![?*+])/g, '\\s+'), k[2].flags); });   // a title may be broken into lines
  function kindOf(f) {
    const head = f.s.slice(0, 1400).replace(/\b(?:[a-z] ){3,}[a-z]\b/g, (m) => m.replace(/ /g, '')), body = f.s;
    const lines = head.split('\n').map((l) => l.trim());
    let best = null, top = 0;
    for (const [id, name, title, more] of KINDS) {
      let score = 0;
      const here = title.exec(head);
      if (here) score += here.index < 500 ? 3 : 2;
      if (lines.some((l) => l.length < 90 && title.test(l) && l.search(title) < 12) || (here && [...head.matchAll(new RegExp(title.source, 'g'))].some((m) => { const a = head.lastIndexOf('\n', m.index - 1) + 1, b = head.indexOf('\n', m.index); return m.index - a < 12 && b - a < 90; }))) score += 3;
      if (more && more.test(body)) score += here ? 1.5 : 0.5;
      if (here && ['inspekcija', 'sudresenje'].includes(id) && lines.some((l) => /^resenj[ea]\b/.test(l))) score += 3;
      if (here && ['ugovor', 'resenje', 'sudresenje'].includes(id)) score -= 0.8;
      if (score > top) { top = score; best = [id, name]; }
    }
    return top >= 3 ? {id: best[0], name: best[1], sure: top >= 6} : {id: '', name: 'Врста документа није препозната', sure: false};
  }

  // ---------- companies named with their legal form ----------
  const FORM = '(?<!\\p{L})(?:[дd]\\.?\\s?[оo]\\.?\\s?[оo]\\.?|[аa]\\.?\\s?[дd]\\.?|[оo]\\.\\s?[дd]\\.|предузетник|preduzetnik|ПР|PR)';
  const PUB = '(?:ЈКП|ЈП|КЈП|ЈКСП|ЈВП|JKP|JP|KJP|JKSP|JVP|Јавно (?:комунално )?предузеће|Javno (?:komunalno )?preduzeće|Предузеће|Preduzeće|Привредно друштво|Privredno društvo|Фирма|Firma)';
  const CAPS = '[\\p{Lu}\\d][\\p{L}\\d&.\\-]*(?: (?:и |i |& )?[\\p{Lu}\\d][\\p{L}\\d&\\-]*){0,5}?';
  const COMPANY = new RegExp(`(?:(${PUB}) +)?(?:[„"“”«]([^„"“”«»\\n]{2,70})["“”»]|(${CAPS})) *,? *(${FORM})(?=[\\s,.;:)“”"]|$)(?: *,? *(?:(?:из|iz|са седиштем у|sa sedištem u|седиште|sedište) +)?([\\p{Lu}][\\p{L}]+(?: [\\p{Lu}][\\p{L}]+)?))?|(${PUB}) +[„"“”«]([^„"“”«»\\n]{2,70})["“”»](?: *,? *(?:(?:из|iz) +)?([\\p{Lu}][\\p{L}]+(?: [\\p{Lu}][\\p{L}]+)?))?`, 'gu');
  const legal = / (?:d ?o ?o|a ?d|o ?d|pr|preduzetnik|jkp|jp|sztr|str|agencija)(?= |$)/g;
  const CUT_NAME = /^(?:(?:izmedju|izmedu|izvodj?ac|izvodj?aca|izvodj?acem|dobavljac\w*|ponudj?ac\w*|narucilac|prodavac|kupac|kupca|firma|firme|firmi|preduzece|preduzeca|preduzecu|privredno|drustvo|drustva|drustvu|i|sa|od|ugovor|clan|broj|br) )+/;
  const nameKey = (name) => N.norm(name).replace(/dj/g, 'd').replace(CUT_NAME, '');
  function companies(text, doc, f) {
    const out = [];
    for (const m of text.matchAll(COMPANY)) {
      const raw = m[2] || m[3] || m[7], town = m[5] || m[8] || '', key = nameKey(raw || '');
      if (!key || key.length < 2 || (!m[2] && !m[7] && /^(?:clan|tacka|stav|broj|\d+)$/.test(key))) continue;
      const lead = m[0].length - m[0].trimStart().length;
      const row = {name: raw.trim(), form: m[4] || m[6] || m[1] || '', town: /^(?:Матични|Matični|ПИБ|PIB|Улица|Булевар|Bulevar|Ulica|Кога|Који|Као|МБ|MB|У|И|Са|За)(?!\p{L})/u.test(town) || /^(?:mati[cč]|pib|bulevar|ulic|maticn)/i.test(fold(town).s) ? '' : town, key, from: m.index + lead, to: m.index + m[0].trimEnd().length};
      const old = out.find((x) => x.key === key);
      if (old) { old.times += 1; old.town = old.town || row.town; old.spots.push(row.from); continue; }
      out.push({...row, times: 1, spots: [row.from], page: doc.pageOf(row.from), mb: '', pib: ''});
    }
    return out;
  }

  // ---------- the names the document gives to its signers ----------
  const CUE = /(?<!\p{L})(?:[Кк]ога заступа(?:ју)?|[Кк]оју заступа|[Кк]оје заступа|[Зз]аступа(?:ног|ну)? по|[Зз]аступник|[Дд]иректор(?:ка)?|[Пп]редседни(?:к|ца)(?: општине| комисије| већа| суда| скупштине)?|[Гг]радоначелни(?:к|ца)|[Нн]ачелни(?:к|ца)|[Мм]инистар(?:ка)?|[Ии]нспектор(?:ка)?|[Сс]удија|[Тт]ужилац|[Kk]og[a]? zastupa(?:ju)?|[Kk]oju zastupa|[Kk]oje zastupa|[Dd]irektor(?:ka)?|[Pp]redsedni(?:k|ca)(?: opštine| komisije| veća| suda| skupštine)?|[Gg]radonačelni(?:k|ca)|[Nn]ačelni(?:k|ca)|[Mm]inistar(?:ka)?|[Ii]nspektor(?:ka)?|[Ss]udija|[Tt]užilac)(?:\s\p{Ll}+){0,2}[\s,:]+(?:(?:директор(?:ка)?|direktor(?:ka)?|председник(?:ца)?|predsedni(?:k|ca)|в\.?\s?д\.?|v\.?\s?d\.?|др|dr|мр|mr|проф\.?|prof\.?)[\s,.]+){0,3}([\p{Lu}][\p{Ll}]+(?:\s\p{Lu}\.)?(?:[ \-][\p{Lu}][\p{Ll}]+){1,2})/gu;
  function signers(text, doc, hits) {
    const out = [];
    for (const m of text.matchAll(CUE)) {
      if (!/^\p{Lu}\p{Ll}/u.test(m[1]) || /^(?:Општин|Град|Комиси|Opštin|Grad|Komisi|Републи|Republi|Скупштин|Влад|Јавно|Javno|Наруч|Извођ|Понуђ|Naruč|Izvođ|Ponuđ|За |Привредн|Основн|Виш|Osnovn|Viš|Матичн|Matičn)/u.test(m[1])) continue;
      const tail = /[ \-](?:Назив|Naziv|Датум|Datum|Број|Broj|Матичн|Матични|Matični|Број|Адреса|Adresa|Потпис|Potpis)$/.exec(m[1]);
      const from = m.index + m[0].length - m[1].length, name = tail ? m[1].slice(0, tail.index) : m[1], to = from + name.length;
      if (!/[ ]/.test(name)) continue;
      if (hits.some((h) => h.k === 'a' && h.from < to && h.to > from) || out.some((x) => x.name === name)) continue;
      out.push({name, from, to, page: doc.pageOf(from)});
    }
    return out;
  }

  // ---------- reading ----------
  const SIGN = /(?:zakljucen\w*|zakljucuje se|potpisan\w*|sklopljen\w*|datum (?:potpisivanja|zakljucenja|ugovora))[^.;\n]{0,50}$/;
  const HEAD = /(?:^|\n)\s*(?:datum\w*\s*:?|dana\s*:?|dana [a-z]+ |u [a-z ]{2,30},?\s*(?:dana)?|[a-z ]{3,30},\s*(?:dana)?|od)\s*$/;
  const ACT = /\b(odluk\w*|resenj\w*|zakljuck\w*|zapisnik\w*|izvestaj\w*|ponud\w*|saglasnost\w*|zahtev\w*)\b(?:[^.;\n]|\b(?:br|sl|st|cl)\.){0,110}?\b(?:od|dana|od dana)\s*$/;
  function read(doc, sources) {
    const {ix, known} = sources, text = doc.text, flat = unwrap(text), f = fold(flat), lineF = fold(text);
    const hits = [], dates = [];
    // the reader of names takes at most 60.000 letters at once: longer documents are read by parts that end at a line
    for (let from = 0; from < flat.length;) {
      let to = Math.min(flat.length, from + R.MAX_TEXT - 1000);
      if (to < flat.length) { const cut = flat.lastIndexOf('\n', to); if (cut > from) to = cut; }
      const part = R.scan(ix, flat.slice(from, to));
      part.hits.forEach((h) => hits.push({...h, from: h.from + from, to: h.to + from}));
      part.dates.forEach((d) => dates.push({...d, from: d.from + from, to: d.to + from}));
      from = to + (to < flat.length ? 1 : 0);
    }
    const back = new Map(f.at.map((a, i) => [a, i])), kind = kindOf(lineF), isDeal = ['ugovor', 'aneks'].includes(kind.id);
    for (const d of dates) {
      d.page = doc.pageOf(d.from);
      const i = back.get(d.from), before = f.s.slice(Math.max(0, i - 140), i);
      if (/glasnik[^)\n]{0,80}$/.test(before)) d.role = 'glasnik';
      else if (SIGN.test(before) && !/(?:osnovn\w+ ugovor|ugovor\w* (?:br|od|o\b)|aneks\w* (?:br|od))[^.;\n]{0,90}$/.test(before.slice(-90).replace(/^.*?(zakljucen|potpisan|sklopljen)/, ' $1')) && !(kind.id === 'aneks' && /osnovn|ugovor/.test(before.slice(-70)) && !/(?:ovaj |ovog )?aneks/.test(before.slice(-70)))) d.role = 'potpis';
      else if (ACT.test(before)) { d.role = 'akt'; d.act = ACT.exec(before)[1]; }
      else if (HEAD.test(before) && (d.from < 1800 || d.from > text.length - 900)) d.role = 'zaglavlje';
    }
    const full = dates.filter((d) => d.iso.length === 10 && !d.open);
    const own = full.filter((d) => d.role === 'potpis').concat(full.filter((d) => d.role === 'zaglavlje'));
    const signed = isDeal && own.length ? own[0].iso : '';
    const amountRows = amounts(f, doc.pageOf), refs = references(flat, f, doc), firms = companies(flat, doc, f), numbers = companyNumbers(f, doc);
    for (const n of numbers) { // a number belongs to the last company named before it, if it is near
      const spots = firms.flatMap((c) => c.spots.map((at) => [at, c])).filter(([at]) => at < n.from && n.from - at < 320).sort((a, b) => b[0] - a[0]);
      if (spots.length && !spots[0][1][n.k]) spots[0][1][n.k] = n.v;
    }
    return {doc, flat, f, lineF, hits, dates, kind, signed, own: own.length ? own[0] : null, amounts: amountRows, refs, firms, numbers, laws: laws(flat, f, doc, known), deadlines: deadlines(f, doc, dates, signed), signers: signers(flat, doc, hits)};
  }
  /* The day of the document: its own line first, then the rule of „Рентген чланка". */
  function dayOf(r, today) {
    if (r.own && r.own.iso <= today) return {day: r.own.iso, how: r.own.role};
    const got = R.articleDate({text: r.doc.text, dates: r.dates.filter((d) => d.role !== 'glasnik' && !r.deadlines.some((x) => x.from === d.from))}, today);
    return got;
  }

  // ---------- the record ----------
  const TOWN_BREAK = /[,(]/;
  function money(base, extra) {
    const book = N.open(base), byNumber = new Map(), byName = new Map();
    const add = (k, a, town) => { if (k.length < 3) return; if (!byName.has(k)) byName.set(k, []); if (!byName.get(k).some((x) => x[0] === a)) byName.get(k).push([a, town]); };
    for (const a of book.actors) {
      if (a.number) byNumber.set(a.number, a);
      if (a.type === 'o' || a.type === 'm') continue;
      for (const name of [a.name, a.second].filter(Boolean)) {
        const n = ` ${N.norm(name.split(TOWN_BREAK).filter((x) => x.trim()).join(' '))} `.replace(/ dj/g, ' d').replace(/dj/g, 'd');
        const cut = n.search(/ (?:d ?o ?o|a ?d|pr|preduzetnik) /);
        const core = (cut > 0 ? n.slice(0, cut) : n).trim(), town = cut > 0 ? n.slice(cut).replace(legal, ' ').trim().split(' ')[0] || '' : '';
        add(core, a, town);
      }
    }
    const refs = new Map();
    extra.records.forEach((r, i) => { for (const v of [r.b, ...(String(r.t).match(/(?:Ц?ЈН|ВНД|JN)\s?(?:бр\.\s)?-?\s?[\d\/]+[\dА-ЯA-Z\/]*/g) || []).map((x) => x.replace(/^ВНД-?/, 'ВНД-'))]) if (v) { const k = refKey(v); if (!refs.has(k)) refs.set(k, []); if (!refs.get(k).includes(i)) refs.get(k).push(i); } });
    return {book, byNumber, byName, refs, extra};
  }
  const sameTown = (a, b) => { const x = N.norm(a).split(' ')[0] || '', y = N.norm(b).split(' ')[0] || ''; return x.length > 2 && y.length > 2 && x.slice(0, Math.max(3, Math.min(x.length, y.length) - 2)) === y.slice(0, Math.max(3, Math.min(x.length, y.length) - 2)); };

  const OFFICES = [
    ['министар', /\bminist(?:ar|ra|ru|rom|arka|arke)\b/, /^(?:Министар|Министри)/i], ['градоначелник', /\bgradonacelni\w+/, /^Градоначелни/i],
    ['председник општине', /\bpredsedni\w+ (?:gradske )?opstine/, /^Председни\S* (?:градске )?општине/i], ['председник Владе', /\b(?:predsedni\w+ vlade|premijer\w*)/, /^Председни\S* Владе/i],
    ['гувернер', /\bguverner\w*/, /^Гувернер/i], ['директор', /\b(?:generaln\w+ )?direktor\w*/, /директор/i],
  ];
  function officeSaid(r, h) {
    const {s, at} = r.f;
    const i = at.indexOf(h.from), j = at.indexOf(h.to);
    if (i < 0) return null;
    const before = s.slice(Math.max(0, i - 70), i).split(/[.;\n]/).pop(), after = s.slice(j < 0 ? i : j, (j < 0 ? i : j) + 60).split(/[.;\n]/)[0];
    if (/\b(bivs|tadasnj|nekadasnj|ranij|buduc|pomocnik|zamenik|savetnik|sekretar)\w*/.test(before + after.slice(0, 40))) return null;
    let best = null;
    for (const [name, re, title] of OFFICES) {
      const b = [...before.matchAll(new RegExp(re, 'g'))].pop();
      const ok = b && !/[,]\s*(?:i|a|kao|sa)\b|\d/.test(before.slice(b.index + b[0].length)) ;
      const a = new RegExp(`^\\s*,?\\s*(?:u svojstvu\\s+|kao\\s+)?(?:v\\.? ?d\\.? )?(?:${re.source.replace(/^\\b/, '')})`).test(after);
      if (ok || a) { if (!best || (b && b.index > best.at)) best = {name, title, at: b ? b.index : 0}; }
    }
    return best;
  }
  function termsOf(record, board, id, title) {
    const [, , , rows, spans, twins] = record.p[id], mine = new Set([id, ...twins]), out = [];
    for (const t of board ? board.terms : []) if (mine.has(board.people[t.p][0])) {
      const post = board.posts.find((p) => p[0] === t.o);
      if (post && title.test(post[2])) out.push({title: post[2].replace(/^Министри/, 'Министар'), from: t.a ? t.a[0] : '', to: t.b ? t.b[1] : '', loose: !t.a || (!t.b && !t.cut), period: V.period(t), src: [...new Set(t.r.flatMap((x) => x[7]))]});
    }
    for (const [name, inst, a, b, src] of rows) if (title.test(name)) out.push({title: `${name}, ${inst}`, from: V.spanOf(a)[0], to: b ? V.spanOf(b)[1] : '', loose: !b, period: V.period({a: V.spanOf(a), ...(b ? {b: V.spanOf(b)} : {o2: 'r', os: V.spanOf(a)[1]})}), src});
    for (const [name, a, b, src] of spans) if (title.test(name)) out.push({title: name, from: V.spanOf(a)[0], to: b ? V.spanOf(b)[1] : '', loose: !b, period: b ? `од ${V.srDate(a)} до ${V.srDate(b)}` : `од ${V.srDate(a)}`, src});
    return out;
  }

  const plural = N.plural, rsd = (v, cur) => N.exact(Math.round(v * 100) / 100, cur || 'RSD').replace('дин.', 'динара');
  /* What the money record holds under one name, from the small list alone. */
  function moneyLine(a) {
    const parts = [];
    if (a.awards) parts.push(`${N.awards(a.awards)} са конкурса за медије, ${N.span(a.from, a.to)}, укупно ${N.short(a.sum)}${a.type === 'o' ? ', као орган који је расписао конкурс' : ''}`);
    if (a.records) parts.push(`${N.entries(a.records)} о набавкама, уговорима или другом новцу`);
    return parts.length ? `У запису о јавном новцу: ${parts.join('; ')}. Додељен износ није доказ исплате.` : '';
  }
  const REC = {contract: 'уговор', award: 'одлука о додели', catalogue: 'каталог објављених набавки', mention: 'помен износа', estimate: 'процена', cancelled: 'обустављена набавка', loan: 'зајам', disbursement: 'исплата', commitment: 'обавеза', 'contract-cohort': 'група уговора'};

  /* Joins the document with the record. Strength 3: same number; 2: same name with a place, office or unique official name; 1: name only. */
  function match(r, sources, day) {
    const {ix, record, board, cash} = sources, out = [], at = new Map();
    const place_ = (x) => ({from: x.from, to: x.to, page: r.doc.pageOf(x.from)});
    const push = (row) => { const key = `${row.k}.${row.id}`, old = at.get(key); if (old) { old.times += 1; if (row.lvl > old.lvl || (row.other && old.lvl < 3)) Object.assign(old, {lvl: row.lvl, why: row.why, from: row.from, to: row.to, page: row.page}); if (row.money && !old.money) old.money = row.money; return old; } const made = {times: 1, ...row}; at.set(key, made); out.push(made); return made; };
    for (const h of r.hits) {
      const p = place_(h);
      if (h.k === 'a') {
        const person = ix.person.get(h.id), on = R.functionsOn(record, board, h.id, day), said = officeSaid(r, h);
        const fits = said && on.some((x) => said.title.test(x.title) && x.s !== 'u');
        const namesake = !!h.unsure || person[2][0][1] > 0 || h.others > 0;
        push({k: 'a', id: h.id, ids: h.ids, name: person[1], lvl: fits ? 2 : 1, namesake, why: fits ? `исто име и функција (${said.name}) на дан документа` : h.unsure ? 'само име, а у запису га носи више особа' : 'само име, могућ је имењак', on: h.unsure && !fits ? [] : on, cases: h.unsure && !fits ? [] : casesOf(record, h.id), ...p});
      } else if (h.k === 'o') {
        const o = ix.org.get(h.id), a = cash.book.find(h.id);
        push({k: 'o', id: h.id, name: o[1], lvl: 2, why: 'исти назив као у запису', cases: casesOf(record, h.id), money: a ? {key: a.key, text: moneyLine(a)} : null, ...p});
      } else if (h.k === 'p') push({k: 'p', id: h.id, name: ix.cs.get(h.id)[1], lvl: 2, why: 'предмет је препознат по називу', ...p});
      else {
        const a = cash.book.find(`opstina-${h.id}`), f = r.f, i = f.at.indexOf(h.from), said = /\b(?:opstin\w+|grad\w{0,2}|gradsk\w+ opstin\w+)\s*$/.test(f.s.slice(Math.max(0, i - 25), i));
        push({k: 'm', id: h.id, name: ix.town.get(h.id)[1], lvl: 2, why: said ? 'општина или град, исти назив' : 'место се помиње у документу', money: said && a && (a.awards || a.records) ? {key: a.key, text: moneyLine(a)} : null, ...p});
      }
    }
    const seen = new Set();
    const firm = (a, lvl, why, p, doc, other) => { if (seen.has(a.key) && lvl < 3) return; seen.add(a.key); const known = ix.org.has(a.key); push({k: known ? 'o' : 'f', id: a.key, name: a.second || a.name, lvl, why, cases: known ? casesOf(record, a.key) : [], money: {key: a.key, text: moneyLine(a)}, mb: a.number, said: doc, other: !!other, ...p}); };
    for (const n of r.numbers) if (n.k === 'mb' && cash.byNumber.has(n.v)) { const a = cash.byNumber.get(n.v); firm(a, 3, `исти матични број ${n.v}`, place_(n), ''); }
    for (const c of r.firms) {
      const list = cash.byName.get(c.key.replace(legal, ' ').trim()) || [];
      for (const [a, town] of list.slice(0, 6)) {
        if (c.mb && a.number && c.mb === a.number) continue;
        const other = c.mb && a.number && c.mb !== a.number && mbOk(c.mb), here = c.town && town && sameTown(c.town, town);
        if (other) firm(a, 1, `исти назив, али други матични број (${a.number} у запису), па је вероватно друга фирма`, place_(c), c.name, true);
        else firm(a, here ? 2 : 1, here ? 'исти назив и место' : town && c.town ? `исти назив, у запису друго место (${a.name})` : 'само назив, могућа је друга фирма истог имена', place_(c), c.name);
      }
    }
    // numbers of procurements: the same number means the same deal only when a party of the record stands in the document too
    const inDoc = new Set(out.flatMap((x) => [x.id, x.k === 'm' ? `opstina-${x.id}` : '']).map((id) => cash.book.find(id)).filter(Boolean).map((a) => a.n));
    for (const ref of r.refs) for (const i of cash.refs.get(refKey(ref.v)) || []) {
      const rec = cash.extra.records[i], parties = [...(rec.p || []), ...(rec.r || [])], both = parties.some((n) => inDoc.has(n));
      push({k: 'n', id: `r${i}`, name: rec.t, lvl: both ? 3 : 1, why: both ? `исти број ${ref.v} и иста страна` : `исти број ${ref.v}, али наручилац из записа није препознат у документу; исти број могу да имају и други органи`, rec, both, num: ref.v, ...place_(ref)});
    }
    // same amount and a party of that record: worth a look, not an identity
    for (const a of r.amounts) if (a.value >= 100000 && !a.round) cash.extra.records.forEach((rec, i) => {
      if (at.has(`n.r${i}`) || !(rec.a || []).some((x) => Math.abs(Number(x[1]) - a.value) < 0.5 && x[2] === (a.cur || 'RSD')) || ![...(rec.p || []), ...(rec.r || [])].some((n) => inDoc.has(n))) return;
      push({k: 'n', id: `r${i}`, name: rec.t, lvl: 1, why: 'исти износ и једна иста страна, без истог броја', rec, both: false, num: '', ...place_(a)});
    });
    // „Град Крушевац" and „Крушевац" are one line, with the money of the municipality
    for (const m of out.filter((x) => x.k === 'm')) {
      const body = out.find((x) => x.k === 'o' && new RegExp(`^(?:Град|Општина|Градска општина) ${m.name}$`).test(x.name));
      if (!body) continue;
      const a = cash.book.find(`opstina-${m.id}`);
      if (a && !body.money && (a.awards || a.records)) body.money = {key: a.key, text: moneyLine(a)};
      body.town = m.id; out.splice(out.indexOf(m), 1);
    }
    return out.sort((a, b) => b.lvl - a.lvl || 'napofm'.indexOf(a.k) - 'napofm'.indexOf(b.k) || a.from - b.from);
  }
  const casesOf = (record, id) => Object.entries(record.c).flatMap(([c, row]) => row.p.filter((p) => p[0] === id).map((p) => ({id: c, role: p[1]})));
  /* The sources of one line of the money record, as links. */
  const recordSources = (cash, rec) => (rec.s || []).map((i) => cash.extra.sources[i]).filter((s) => s && /^https?:\/\/[^\s"'<>]+$/.test(s[0]));

  // ---------- worth checking ----------
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  /* The numbers of one line of a table, right end last. */
  const CELL = /(?<![\d.,\/-])(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+[,.]\d{1,2}|\d+)(?![\d\/%]|[.,-]\d|\s?%)/g;
  function cells(line) {
    const {s, at} = fold(line), out = [];
    for (const m of s.matchAll(CELL)) out.push({v: toNumber(m[1]), raw: m[1], from: at[m.index], to: at[m.index + m[1].length - 1] + 1, money: /,\d{2}$|,\d{3}\.\d{2}$/.test(m[1]) || /^\d{1,3}([.,]\d{3})+$/.test(m[1])});
    return out;
  }
  function tables(r) {
    const text = r.doc.text, rows = [];
    let at = 0;
    for (const line of text.split('\n')) { const c = cells(line).map((x) => ({...x, from: x.from + at, to: x.to + at})); rows.push({line, at, c, m: c.filter((x) => x.money), w: fold(line).s.trim()}); rows[rows.length - 1].tab = c.length > 0 && line.length < 260 && !/\p{L}{4,}|\d/u.test(line.slice(c[c.length - 1].to - at)); at += line.length + 1; }
    const out = [];
    const SUM = /^(?:[ivx\d]+[.)]?\s+)?(?:ukupn\w*|svega|zbir|sveukupn\w*|total)\b/;
    rows.forEach((row, i) => {
      if (!SUM.test(row.w) || !row.m.length || !row.tab || /\b(?:sa|s) pdv|\bpdv\b.*%|bruto/.test(row.w.replace(/bez (?:\w+ )?pdv\w*/, ''))) return;
      const items = [];
      let gap = 0;
      for (let j = i - 1; j >= 0 && items.length < 120; j -= 1) {
        const x = rows[j];
        if (!x.w) { gap += 1; if (gap > 3) break; continue; }
        if (SUM.test(x.w) || /^(?:medjuzbir|medzbir|pdv|porez|iznos pdv|osnovica)/.test(x.w)) break;
        if (!x.m.length) { if (items.length && (gap += 1) > 2) break; if (!items.length && (gap += 1) > 1) break; continue; }
        if (!x.tab || (/[.;:]$/.test(x.w) && x.w.length > 90)) break;
        gap = 0; items.unshift(x);
      }
      if (items.length < 2) return;
      // a table that begins on the page before, or whose numbered rows are not all here, is not whole: no question about it
      const first = rows.indexOf(items[0]), page = r.doc.pages.find((p) => p.from <= items[0].at && p.to >= items[0].at);
      if (page && page.n > 1 && rows.slice(0, first).filter((x) => x.w && x.at >= page.from).length < 3) return;
      const order = rows.slice(Math.max(0, first - 2), i).map((x) => (/^(\d{1,3})\.\s/.exec(x.w) || [])[1]).filter(Boolean).map(Number);
      if (order.length >= 2 && (Math.min(...order) !== 1 || order.length !== items.length)) return;
      out.push({row, items});
    });
    return {rows, sums: out};
  }
  function checks(r, matches, sources, day, today) {
    const out = [], {record, board, cash} = sources, f = r.f, soft = r.doc.ocr;
    const tidy = (t) => t.replace(/(\d{4})\.,/g, '$1,');
    const put = (row) => out.push({...row, q: tidy(row.q), calc: tidy(row.calc), at: (row.at || []).filter(Boolean).map((x) => ({from: x.from, to: x.to, page: r.doc.pageOf(x.from)}))});
    const d = (iso) => V.srDate(iso);

    // amounts without tax, the tax and with it: groups of neighbours, each kind once
    const groups = [];
    let g = null;
    for (const a of r.amounts) {
      if (!a.vat || a.round) { if (a.round) g = null; continue; }
      if (!g || g[a.vat] || a.s0 - g.last > 420 || (g.cur && a.cur && g.cur !== a.cur) || (g.role && a.role && g.role !== a.role && (g.role === 'proc' || a.role === 'proc'))) { g = {}; groups.push(g); }
      g[a.vat] = a; g.last = a.s0; g.cur = g.cur || a.cur; g.role = g.role || a.role;
    }
    const outside = /\b(?:nije|nisu) (?:obveznik\w*|u sistemu) (?:pdv|poreza)|\boslobodjen\w* (?:od )?(?:placanja )?pdv|oslobod\w+ pdv/.test(f.s);
    for (const x of groups) {
      const cur = x.cur;
      if (x.bez && x.pdv && x.sa) {
        if (!near(x.bez.value + x.pdv.value, x.sa.value, 1.01)) put({id: 'pdv-zbir', q: 'Да ли се износ без ПДВ-а и порез слажу са износом са ПДВ-ом?', calc: `${rsd(x.bez.value, cur)} + ${rsd(x.pdv.value, cur)} = ${rsd(x.bez.value + x.pdv.value, cur)}, а у документу пише ${rsd(x.sa.value, cur)}. Разлика је ${rsd(Math.abs(x.bez.value + x.pdv.value - x.sa.value), cur)}.`, why: 'Може бити грешка у куцању, попуст урачунат само на једном месту или износ који се односи на други део посла.', at: [x.bez, x.pdv, x.sa]});
      } else if (x.bez && x.sa && !outside) {
        const {value: a} = x.bez, {value: b} = x.sa, rate = (b / a - 1) * 100, old = day < '2014-01-01';
        if (b < a) put({id: 'pdv-manji', q: 'Зашто је износ са ПДВ-ом мањи од износа без ПДВ-а?', calc: `Са ПДВ-ом пише ${rsd(b, cur)}, а без ПДВ-а ${rsd(a, cur)}.`, why: 'Износи су можда замењени при куцању или се односе на различите ставке.', at: [x.bez, x.sa]});
        else if (rate < 60 && ![20, 10, ...(old ? [18, 8] : [])].some((p) => near(a * (1 + p / 100), b, Math.max(1.01, a * 2e-6)))) put({id: 'pdv-stopa', q: 'По којој стопи је обрачунат ПДВ?', calc: `${rsd(b, cur)} је за ${N.digits(rate, 2)}% више од ${rsd(a, cur)}. Са 20% било би ${rsd(a * 1.2, cur)}, а са 10% ${rsd(a * 1.1, cur)}.`, why: 'Део набавке може имати нижу стопу или бити ослобођен пореза. Тада је укупан проценат између. Обрачун обично стоји у обрасцу понуде.', at: [x.bez, x.sa]});
      }
      if (x.bez && x.pdv && !outside) {
        const said = x.pdv.rate, a = x.bez.value, b = x.pdv.value;
        if (said && !near(a * said / 100, b, Math.max(1.01, a * 2e-6))) put({id: 'pdv-iznos', q: 'Да ли је ПДВ тачно израчунат?', calc: `${said}% од ${rsd(a, cur)} је ${rsd(a * said / 100, cur)}, а у документу пише ${rsd(b, cur)}.`, why: 'Стопа можда важи само за део ставки, или је у питању грешка у куцању.', at: [x.bez, x.pdv]});
      }
    }

    // totals of tables
    const {rows, sums} = tables(r);
    for (const {row, items} of sums) {
      const n = row.m.length;
      let good = false, best = null;
      const codes = items.map((x) => (/^(\d{2,6})\b(?![.,]\d)/.exec(x.w) || [])[1]).map((x) => (x ? x.replace(/0+$/, '') : ''));
      const top = codes.every(Boolean) && codes.some((c, i) => codes.some((e, j) => i !== j && c !== e && e.startsWith(c)));
      const used = top ? items.filter((x, i) => !codes.some((e, j) => j !== i && e !== codes[i] && codes[i].startsWith(e))) : items;
      for (let k = 1; k <= n && !good; k += 1) {
        const total = row.m[n - k], col = used.map((x) => x.m[x.m.length - k]).filter(Boolean);
        if (col.length < 2 || col.length < used.length * 0.99) continue;
        const sum = col.reduce((s, x) => s + x.v, 0);
        if (near(sum, total.v, Math.max(0.02, col.length * 0.011)) || (col.every((x) => Number.isInteger(x.v)) && near(sum, total.v, 1))) good = true;
        else if (!best) best = {total, sum, col};
      }
      // a total printed over another column of the rows is still a total that adds up
      if (!good && best) for (let k = 1; k <= 4 && !good; k += 1) { const col = used.map((x) => x.m[x.m.length - k]).filter(Boolean); if (col.length === used.length && row.m.some((t) => near(col.reduce((s, x) => s + x.v, 0), t.v, 1.01))) good = true; }
      if (!good && best && best.sum > best.total.v / 2 && best.sum < best.total.v * 2) {
        const {total, sum, col} = best;
        put({id: 'zbir', q: 'Да ли се ставке слажу са збиром?', calc: `${col.length <= 6 ? `${col.map((x) => N.digits(x.v, Number.isInteger(x.v) ? 0 : 2)).join(' + ')} = ` : `Збир ${col.length} ${plural(col.length, 'реда', 'реда', 'редова')} изнад је `}${N.digits(sum, 2)}, а у реду са збиром пише ${N.digits(total.v, 2)}. Разлика је ${N.digits(Math.abs(sum - total.v), 2)}.`, why: 'Табела може имати ред који страна није прочитала, међузбир који се не сабира, попуст или наставак на другој страни.', at: [total, ...col.slice(0, 6)]});
      }
    }
    // quantity times price: only where the other rows of the document follow the same rule
    const triple = rows.map((x) => (!x.line.includes('%') && x.c.length >= 3 && x.m.length >= 2 ? [x, ...x.c.slice(-3)] : null)).filter(Boolean);
    const fits = triple.filter(([, q, p, t]) => near(q.v * p.v, t.v, Math.max(0.02, q.v * 0.006)));
    if (fits.length >= 2) for (const [x, q, p, t] of triple) if (!fits.some((y) => y[0] === x) && triple.length - fits.length <= Math.max(1, fits.length / 2) && q.v < 1e6 && !/^(?:ukupn|svega|pdv)/.test(x.w)) put({id: 'red', q: 'Да ли је ред табеле тачно израчунат?', calc: `${N.digits(q.v, 2)} × ${N.digits(p.v, 2)} = ${N.digits(q.v * p.v, 2)}, а у реду пише ${N.digits(t.v, 2)}. Остали редови табеле следе то правило.`, why: 'Јединична цена је можда заокружена, или је у том реду урачунат попуст.', at: [q, p, t]});

    // above the estimate
    const est = r.amounts.filter((a) => a.role === 'proc' && a.vat !== 'sa' && a.vat !== 'pdv' && !a.round), price = r.amounts.filter((a) => a.role === 'ugovor' && a.vat === 'bez' && !a.round);
    if (est.length && price.length && r.kind.id !== 'obustava') {
      const top = est.reduce((a, b) => (b.value > a.value ? b : a)), over = price.filter((a) => (a.cur || 'RSD') === (top.cur || 'RSD')).reduce((a, b) => (!a || b.value > a.value ? b : a), null);
      const parts = new Set([...f.s.matchAll(/\bpartij\w* (?:br\w*\.? )?(\d+)/g)].map((m) => m[1])).size > 1;
      if (over && !parts && over.value > top.value + 0.5) put({id: 'procena', q: 'Како је прихваћена цена већа од процењене вредности?', calc: `${rsd(over.value, over.cur)} је за ${rsd(over.value - top.value, over.cur)} (${N.digits((over.value / top.value - 1) * 100, 1)}%) више од процене ${rsd(top.value, top.cur)}. Оба износа су без ПДВ-а${top.vat ? '' : ', ако је процена исказана како је уобичајено'}.`, why: 'Може бити допуштено кад наручилац образложи да цена није изнад тржишне. Образложење треба да стоји у извештају о поступку или одлуци.', at: [top, over]});
    }

    // order of dates
    const own = r.own && r.own.iso;
    if (own) {
      const later = r.dates.filter((x) => x.role === 'akt' && x.iso.length === 10 && !x.open && x.iso > own), what = {odluk: 'одлука', resenj: 'решење', zakljuc: 'закључак', zapisni: 'записник', izvesta: 'извештај', ponud: 'понуда', saglasn: 'сагласност', zahtev: 'захтев'};
      const one = later[0];
      if (one) { const w = Object.entries(what).find(([k]) => one.act.startsWith(k)); put({id: 'redosled', q: `Како документ од ${d(own)} може да се позива на акт донет после тог дана?`, calc: `Датум документа је ${d(own)}, а ${w ? w[1] : 'акт'} на који се позива носи датум ${d(one.iso)}, ${V.daysBetween(own, one.iso)} ${plural(V.daysBetween(own, one.iso), 'дан', 'дана', 'дана')} касније.`, why: 'Може бити грешка у куцању, датум завођења уместо датума потписа, или је документ касније допуњен.', at: [r.own, one]}); }
      if (own > today) put({id: 'buduci', q: 'Зашто документ носи датум који још није дошао?', calc: `На документу је ${d(own)}, а данас је ${d(today)}`, why: 'Може бити нацрт, грешка у години или дан од ког документ важи.', at: [r.own]});
    }
    for (const m of f.s.matchAll(/(?<![\d.\/-])(\d{1,2})\. ?(\d{1,2})\. ?((?:19|20)\d{2})(?!\d)/g)) {
      const [dd, mm, yy] = [+m[1], +m[2], +m[3]];
      if (dd && mm && dd <= 31 && mm <= 12 && dd > lastDay(yy, mm)) put({id: 'nema-dana', q: 'Који је датум требало да стоји?', calc: `${dd}. ${mm}. ${yy}. не постоји: тај месец је имао ${lastDay(yy, mm)} дана.`, why: 'Најчешће је грешка у куцању.', at: [place(f, m)]});
    }

    const single = /\b(?:(?:primljen|pristigl|dostavljen|podnet|prispel)\w* (?:je )?(?:samo |svega )?(?:1|jedna)\b\s*(?:\((?:jedna|1)\)\s*)?(?:blagovremen\w* |prihvatljiv\w* )?ponud\w*|broj (?:primljenih |pristiglih |podnetih )?ponuda\s*:?\s*(?:1|jedna)\b(?!\d|[.,]\d))/.exec(f.s);
    if (single) put({id: 'jedna', q: 'Зашто је стигла само једна понуда?', calc: 'Документ наводи једну понуду, па цена није упоређена са другом.', why: 'Једна понуда је допуштена и није знак неправилности. Тржиште може бити мало, а позив кратак или врло стручан. Услови из конкурсне документације показују ко је уопште могао да се јави.', at: [place(f, single)]});

    const past = r.deadlines.filter((x) => x.day && x.day < today);
    if (past.length) put({id: 'rok', q: past.length > 1 ? 'Да ли је урађено оно за шта су рокови прошли?' : 'Да ли је урађено оно за шта је рок прошао?', calc: past.slice(0, 4).map((x) => `${x.computed ? `${x.n} ${{dan: 'дана', mesec: 'месеци', nedelj: 'недеља', godin: 'година'}[x.unit]} од потписа ${d(r.signed)} је ${d(x.day)}` : `Рок ${d(x.day)}`} Прошло је ${N.digits(V.daysBetween(x.day, today), 0)} ${plural(V.daysBetween(x.day, today), 'дан', 'дана', 'дана')}.`).join(' '), why: 'Обавеза је можда испуњена на време, а рок је могао и да буде продужен анексом. Документ то сам не каже.', at: past.slice(0, 4), info: true});

    // offices: only a person whose recorded term of that very office has ended or had not begun
    const told = new Set();
    for (const h of r.hits) if (h.k === 'a' && !h.unsure && !told.has(h.id)) {
      const said = officeSaid(r, h);
      if (!said) continue;
      const sure = r.own && r.own.iso;
      if (!sure) continue;
      const terms = termsOf(record, board, h.id, said.title);
      if (!terms.length || terms.some((t) => (!t.from || t.from <= sure) && (!t.to || t.to >= sure))) continue;
      told.add(h.id);
      put({id: 'mandat', q: `Да ли је ${sources.ix.person.get(h.id)[1]} на дан документа имао или имала функцију која се наводи?`, calc: `Документ од ${d(sure)} наводи: ${said.name}. У запису је: ${terms.slice(0, 2).map((t) => `${t.title}, ${t.period}`).join('; ')}.`, why: 'Документ можда говори о ранијој или каснијој функцији, реч је о имењаку, или запис нема све мандате.', at: [h, r.own], src: [...new Set(terms.flatMap((t) => t.src))].slice(0, 3)});
    }

    for (const n of r.numbers) if (!n.ok) put({id: 'broj', q: `Да ли је ${n.k === 'mb' ? 'матични број' : 'ПИБ'} тачно преписан?`, calc: `Последња цифра броја ${n.v} је контролна и рачуна се из осталих. Овде се не слаже.`, why: soft ? 'Врло вероватно је цифра погрешно прочитана са слике. Упореди са папиром.' : 'Најчешће је једна цифра погрешно откуцана. Тачан број се види у претрази АПР-а.', at: [n]});

    for (const m of matches) if (m.k === 'n' && m.both && m.num && !(m.rec.k === 'mention')) {
      const mine = r.amounts.filter((a) => !a.round && (a.role === 'ugovor' || a.vat)), rec = (m.rec.a || []).filter((x) => ['contract', 'award'].includes(x[0]));
      if (rec.length === 1 && mine.length && !mine.some((a) => [1, 1.2, 1.1, 1 / 1.2, 1 / 1.1].some((k) => near(a.value, Number(rec[0][1]) * k, 1.5)))) put({id: 'zapis', q: 'Зашто се износ разликује од оног у јавном запису?', calc: `За број ${m.num} запис има ${rsd(Number(rec[0][1]), rec[0][2])}${rec[0][3] ? ` (${rec[0][3].split(';')[0]})` : ''}. Тог износа нема у документу. Највећи износ у документу је ${rsd(Math.max(...mine.map((a) => a.value)), mine[0].cur)}.`, why: 'Документ може бити анекс, партија или друга фаза исте набавке.', at: [m, mine.reduce((a, b) => (b.value > a.value ? b : a))]});
    }
    const said = new Set();
    return out.filter((c) => { const k = `${c.id}|${c.calc}`; if (said.has(k)) return false; said.add(k); return true; });   // bilingual documents say everything twice
  }

  // ---------- next step ----------
  const NEXT = {
    ugovor: ['trosenje-budzeta', 'namesten-tender'], aneks: ['trosenje-budzeta', 'namesten-tender'], racun: ['trosenje-budzeta'], dodela: ['namesten-tender'], konkurs: ['trosenje-budzeta'], obustava: ['namesten-tender'], ocena: ['namesten-tender'], poziv: ['namesten-tender'],
    budzet: ['trosenje-budzeta'], odgovor: ['organ-krije-dokument'], presuda: ['sud-kasni'], sudresenje: ['sud-kasni'], odbacaj: ['tuzilac-odbacio'], okrivljuje: [], otkaz: ['rad'], dozvola: ['bespravna-gradnja', 'gradjevinska-dozvola'], resenje: ['organ-cuti'], zapisnik: [], inspekcija: [],
  };
  const FIELD = [['bespravna-gradnja', /gradjevinsk\w+ inspek|gradevinsk\w+ inspek|bespravn/], ['zagadjenje', /zivotn\w+ sredin/], ['komunalni-nered', /komunaln\w+ (?:inspek|milicij)/], ['rad', /inspek\w+ rada|inspektor\w* rada/], ['skola', /prosvetn\w+ inspek/], ['pacijent', /zdravstven\w+ inspek/]];
  const ASK = {
    ugovor: 'понуде, процену вредности, анексе и доказе о плаћању', aneks: 'основни уговор, образложење измене и доказе о плаћању', racun: 'уговор на који се рачун позива и записник о пријему', konkurs: 'пријаве, оцене комисије и извештаје о утрошку', dodela: 'извештај о поступку, понуде и потписан уговор', obustava: 'образложење обуставе и нови позив',
    ocena: 'одлуку о додели и потписан уговор', poziv: 'одлуку о спровођењу набавке и процену вредности', budzet: 'извршење буџета по истим позицијама', zapisnik: 'решење донето после надзора', inspekcija: 'записник о надзору и доказ о извршењу решења', dozvola: 'локацијске услове и пројекат', odgovor: 'документ који орган није послао', odbacaj: 'број предмета и статус по приговору', okrivljuje: 'податак о фази поступка', presuda: 'податак о правноснажности', sudresenje: 'податак о правноснажности', resenje: 'акте на које се решење позива', otkaz: 'акте на које се решење позива',
  };
  function next(r, matches, sources) {
    let ids = NEXT[r.kind.id] || [];
    if (['zapisnik', 'inspekcija'].includes(r.kind.id)) { const hit = FIELD.find(([, re]) => re.test(r.f.s)); ids = hit ? [hit[0], 'organ-cuti'] : ['organ-cuti']; }
    const cases = matches.filter((m) => m.k === 'p' && sources.record.c[m.id] && sources.record.c[m.id].r).map((m) => ({id: m.id, name: m.name}));
    for (const m of matches) if (m.k === 'n' && m.both && m.rec.c !== undefined) { const c = sources.cash.extra.cases[m.rec.c]; if (c && sources.record.c[c[0]] && sources.record.c[c[0]].r && !cases.some((x) => x.id === c[0])) cases.unshift({id: c[0], name: c[1]}); }
    return {problems: ids, ask: ASK[r.kind.id] || '', cases: cases.slice(0, 2)};
  }

  /* Everything at once. `sources`: {ix, record, board, cash, known}; `trust` false: a blurred picture, so no checks. */
  function study(doc, sources, today, day, trust = true) {
    const r = read(doc, sources), auto = dayOf(r, today), on = day || auto.day;
    const matches = match(r, sources, on);
    return {...r, day: on, how: day ? 'izabran' : auto.how, matches, checks: trust ? checks(r, matches, sources, on, today) : [], next: next(r, matches, sources), trust};
  }

  // ---------- excerpts and the report ----------
  function excerpt(text, x, reach = 60) {
    let a = Math.max(0, x.from - reach), b = Math.min(text.length, x.to + reach);
    while (a > 0 && a < x.from && /[\p{L}\d•]/u.test(text[a - 1])) a += 1;
    while (b < text.length && b > x.to && /[\p{L}\d•]/u.test(text[b])) b -= 1;
    const tidy = (t) => t.replace(/\s+/g, ' ');
    return {before: `${a > 0 ? '…' : ''}${tidy(text.slice(a, x.from)).trimStart()}`, hit: tidy(text.slice(x.from, x.to)), after: `${tidy(text.slice(x.to, b)).trimEnd()}${b < text.length ? '…' : ''}`};
  }
  const STRENGTH = {3: 'Исти број', 2: 'Исти назив уз место, функцију или службено име', 1: 'Само име: могућ је имењак'};
  /* Plain lines. `text` is what may be shown: with hidden numbers, or whole when the reader asked for it. */
  function report(s, sources, text, today, extra = {}) {
    const out = ['Извештај скенера, Досије', `Прочитано ${V.srDate(today)} на уређају читаоца. Документ није послат нигде.`, ''];
    const say = (x) => { const e = excerpt(text, x, 45); return `стр. ${s.doc.pageOf(x.from)}: „${e.before}[${e.hit}]${e.after}“`; };
    out.push(`Врста: ${s.kind.name}${s.kind.id && !s.kind.sure ? ' (процена)' : ''}`, `Датум узет за проверу функција: ${V.srDate(s.day)}`);
    if (s.doc.ocr) out.push(`Текст је прочитан са слике${extra.conf ? `, процењена поузданост ${extra.conf}%` : ''}. Упореди цифре са папиром.`);
    const h = s.doc.hidden;
    const note = out.length;
    out.push('', 'ВРЕДИ ПРОВЕРИТИ', 'Питања о рачуну и датумима. Нису оптужбе.');
    if (!s.trust) out.push('Провере нису рађене јер текст са слике није поуздано прочитан.');
    else if (!s.checks.length) out.push('Ниједно од правила није нашло питање. То не значи да је документ исправан.');
    s.checks.forEach((c, i) => out.push(`${i + 1}. ${c.q}`, `   Рачун: ${c.calc}`, `   Могуће обично објашњење: ${c.why}`, ...c.at.slice(0, 3).map((x) => `   ${say(x)}`)));
    out.push('', 'ШТА ЈАВНИ ЗАПИС ЗНА', 'Помињање у запису није доказ кривице ни одговорности.');
    if (!s.matches.length) out.push('Ништа из документа није препознато у запису.');
    for (const lvl of [3, 2, 1]) {
      const rows = s.matches.filter((m) => m.lvl === lvl);
      if (rows.length) out.push('', `${STRENGTH[lvl]}`);
      for (const m of rows) {
        out.push(`- ${m.name}: ${m.why}. ${say(m)}`);
        if (m.on && m.on.length) out.push(...m.on.slice(0, 3).map((x) => `   На дан ${V.srDate(s.day)}: ${x.title}, ${x.period}`));
        if (m.money && m.money.text) out.push(`   ${m.money.text}`);
        if (m.rec) out.push(`   Запис: ${REC[m.rec.k] || 'запис'}${m.rec.d ? `, ${V.srDate(m.rec.d)}` : ''}${(m.rec.a || []).map((a) => `, ${rsd(Number(a[1]), a[2])}${a[3] ? ` (${a[3]})` : ''}`).join('')}`, ...recordSources(sources.cash, m.rec).slice(0, 2).map((x) => `   Извор: ${x[1]}, ${x[0]}`));
        if (m.cases && m.cases.length) out.push(...m.cases.slice(0, 4).map((c) => `   Предмет: ${sources.ix.cs.get(c.id)[1]}. Улога у запису: ${c.role}`));
        const src = [...new Set([...(m.on || []).flatMap((x) => x.src || []), ...(m.k === 'p' ? sources.record.c[m.id].s : [])])].map((i) => sources.record.s[i]).filter(Boolean).slice(0, 2);
        out.push(...src.map((x) => `   Извор: ${x[1] || x[0]}, ${x[3]}`));
      }
    }
    const list = (title, rows) => { if (rows.length) out.push('', title, ...rows); };
    list('БРОЈЕВИ', [...s.numbers.map((n) => `- ${n.k === 'mb' ? 'Матични број' : 'ПИБ'} ${n.v}, контролна цифра ${n.ok ? 'се слаже' : 'се не слаже'} (стр. ${n.page})`), ...s.refs.map((x) => `- ${REFS[x.k]} ${x.v} (стр. ${x.page})`)]);
    list('ИЗНОСИ', s.amounts.map((a) => `- ${rsd(a.value, a.cur)}${VAT[a.vat] ? `, ${VAT[a.vat]}` : ''}${a.role === 'proc' ? ', процењена вредност' : ''} (стр. ${a.page})`));
    list('РОКОВИ', s.deadlines.map((x) => `- ${say(x)}${x.day ? ` Датум: ${V.srDate(x.day)}` : ''}`));
    list('ПРАВНИ ОСНОВ', s.laws.map((l) => `- ${l.name}${l.article ? `, члан ${l.article}` : ''} (стр. ${l.page})`));
    if (h.jmbg || h.racun || h.isprava) { const m = mask(out.join('\n')); out.splice(note, 0, m.jmbg || m.racun || m.isprava ? 'Пажња: извештај садржи неприкривене личне бројеве или бројеве рачуна.' : 'ЈМБГ, бројеви рачуна и личних исправа нису у извештају или су сакривени тачкама.'); }
    return out;
  }
  const REFS = {nabavka: 'Број набавке', ugovor: 'Број уговора', akt: 'Број акта', sud: 'Судски број', tuzilac: 'Број тужилаштва'};
  const VAT = {bez: 'без ПДВ-а', sa: 'са ПДВ-ом', pdv: 'износ ПДВ-а'};

  // ---------- DOCX: a zip with one XML inside ----------
  async function inflate(bytes, limit) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')), reader = stream.getReader(), parts = [];
    let size = 0;
    for (;;) { const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > limit) { reader.cancel().catch(() => {}); throw new Error('prevelik'); } parts.push(value); }
    const out = new Uint8Array(size);
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }
  async function unzip(buffer, wanted) {
    const b = new Uint8Array(buffer), v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = {};
    let end = -1;
    for (let i = b.length - 22; i >= 0 && i > b.length - 65600; i -= 1) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) throw new Error('nije-zip');
    let p = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0 && p + 46 <= b.length; n -= 1) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const flags = v.getUint16(p + 8, true), how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
      if (wanted.test(name)) {
        if (flags & 1) throw new Error('zakljucan');
        const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), data = b.subarray(start, start + size);
        out[name] = how === 0 ? data : how === 8 ? await inflate(data, MAX_ZIP) : null;
      }
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"};
  const unxml = (t) => t.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) || 32) : ENT[e] ?? m));
  /* Paragraphs become lines, table rows one line with the cells apart. Deleted text and doubled drawings are left out. */
  function wordText(xml) {
    const clean = xml.replace(/<mc:Fallback[\s\S]*?<\/mc:Fallback>/g, '').replace(/<w:instrText[\s\S]*?<\/w:instrText>/g, '');
    const pages = [''];
    let cell = 0, broke = false;
    const add = (t) => { pages[pages.length - 1] += t; };
    for (const m of clean.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr|noBreakHyphen|lastRenderedPageBreak)\b([^>]*)\/>|<(\/?)w:(p|tc|tr)\b[^>]*?(\/?)>/g)) {
      if (m[1] !== undefined) { add(unxml(m[1])); broke = false; }
      else if (m[2] === 'lastRenderedPageBreak' || (m[2] === 'br' && /w:type="page"/.test(m[3]))) { if (!broke && pages[pages.length - 1].trim() && !cell) pages.push(''); broke = true; }
      else if (m[2]) add(m[2] === 'tab' ? '   ' : m[2] === 'noBreakHyphen' ? '-' : '\n');
      else if (m[5] === 'tc') { if (!m[4]) cell += 1; else { cell -= 1; add('   '); } }
      else if (m[5] === 'tr') { if (m[4]) add('\n'); }
      else if (m[4] || m[6]) add(cell ? ' ' : '\n');
    }
    return pages.map((t) => t.replace(/[ ]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
  }
  async function docx(buffer) {
    const files = await unzip(buffer, /^word\/(?:document|footnotes|header1|header2)\.xml$/), get = (n) => (files[n] ? new TextDecoder().decode(files[n]) : '');
    if (!files['word/document.xml']) throw new Error('nije-docx');
    const pages = wordText(get('word/document.xml')), head = [...new Set([get('word/header1.xml'), get('word/header2.xml')].map((x) => wordText(x).join('\n').trim()).filter(Boolean))].join('\n'), notes = wordText(get('word/footnotes.xml')).join('\n').trim();
    if (head) pages[0] = `${head}\n${pages[0]}`;
    if (notes) pages[pages.length - 1] += `\n${notes}`;
    return pages.map((text, i) => ({n: i + 1, text}));
  }
  /* UTF-8, or one of the two old Windows alphabets: the one that gives Serbian letters. */
  function plain(buffer) {
    const b = new Uint8Array(buffer);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch { /* an older alphabet */ }
    const cyr = new TextDecoder('windows-1251').decode(b), high = (cyr.match(/[А-Яа-яЂ-џ]/g) || []).length, low = (cyr.match(/[A-Za-z]/g) || []).length;
    return high > low ? cyr : new TextDecoder('windows-1250').decode(b);
  }
  /* Pieces of a PDF page become lines. Neighbours in the file that stand at one height are one line, read from left to
     right: programs often write the digits and the letters of a line apart. A wide gap becomes a column gap. */
  function pdfRows(items) {
    const rows = [];
    for (const it of items) {
      if (typeof it.str !== 'string' || !it.str) continue;
      const [, , , , x, y] = it.transform, h = it.height || Math.hypot(it.transform[2], it.transform[3]) || 10, row = rows[rows.length - 1];
      if (!it.str.trim()) { if (row && Math.abs(y - row.y) <= Math.max(2, row.h * 0.35)) row.list.push({s: ' ', x, end: x + it.width, h}); continue; }
      if (row && Math.abs(y - row.y) <= Math.max(2, Math.max(h, row.h) * 0.35)) { row.list.push({s: it.str, x, end: x + it.width, h}); row.h = Math.max(row.h, h); } else rows.push({y, h, list: [{s: it.str, x, end: x + it.width, h}]});
    }
    return rows;
  }
  /* Two fonts written one over the other: a line whose letters stand inside the reach of another piece cannot be put in order. */
  function tangled(items) {
    const rows = pdfRows(items).filter((r) => r.list.some((p) => p.s !== ' '));
    const bad = rows.filter((r) => { const l = r.list.filter((p) => p.s !== ' ').sort((a, b) => a.x - b.x); return l.some((p, i) => i && p.x < l[i - 1].end - r.h * 0.8 && p.s !== l[i - 1].s); });
    return bad.length >= 3 && bad.length > rows.length * 0.2;
  }
  function pdfLines(items) {
    const out = pdfRows(items).map(({h, list}) => {
      let line = '', end = null;
      for (const p of list.map((q, i) => [q, i]).sort((a, b) => a[0].x - b[0].x || a[1] - b[1]).map((q) => q[0])) {
        if (p.s === ' ') { if (line && !/\s$/.test(line)) line += ' '; continue; }
        const gap = end === null ? 0 : p.x - end;
        if (gap > h * 1.1) line = `${line.trimEnd()}   `;
        else if (gap > h * 0.16 && !/\s$/.test(line) && !/^\s/.test(p.s)) line += ' ';
        line += p.s; end = p.x + (p.end - p.x);
      }
      return line.trimEnd();
    }).join('\n');
    return out.replace(/(\p{Ll})[-\u00ad] *\n *(\p{Ll})/gu, '$1$2');
  }
  /* A page without readable letters is a scan (or a font without an alphabet): it goes to the reader of pictures. */
  const readable = (text) => { const t = text.replace(/\s/g, ''); return t.length >= 25 && (t.match(/[A-Za-zА-Яа-яЂ-џČĆŽŠĐčćžšđ0-9.,:;()\-\/"„“%]/g) || []).length / t.length > 0.8 && (t.match(/[A-Za-zА-Яа-яЂ-џČĆŽŠĐčćžšđ]/g) || []).length / t.length > 0.2; };

  return {MAX_TEXT, fold, unwrap, mask, jmbgOk, pibOk, mbOk, open, toNumber, amounts, refKey, kindOf, read, dayOf, money, moneyLine, match, checks, next, study, excerpt, report, recordSources, STRENGTH, REFS, VAT, REC, rsd, docx, wordText, plain, pdfLines, tangled, readable};
}));
