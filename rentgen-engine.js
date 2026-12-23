/* „Рентген чланка": finds recorded people, bodies, cases and municipalities in a pasted text and says what the
   record holds about them. No DOM and no network: the text is only read here, in the reader's browser.
   Folding and inflection (foldWord, forms, bases, same, sameWord, owner) are the ones of pitaj-engine.js;
   scripts/test_rentgen.cjs keeps the two copies equal. Rules and limits: docs/metod/rentgen.md. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./vlast-engine.js') : root.VlastEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RentgenEngine = api;
}(typeof self === 'undefined' ? this : self, (V) => {
  'use strict';
  const MAX_TEXT = 60000;
  // ---------- the words of pitaj-engine.js ----------
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const LAT = ['a', 'b', 'v', 'g', 'd', 'dj', 'e', 'z', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's', 't', 'c', 'u', 'f', 'h', 'c', 'c', 'dz', 's'];
  const MAP = {'č': 'c', 'ć': 'c', 'š': 's', 'ž': 'z', 'đ': 'dj', 'á': 'a', 'é': 'e', 'ö': 'o', 'ü': 'u', 'ó': 'o', 'ş': 's'};
  [...CYR].forEach((c, i) => { MAP[c] = LAT[i]; });
  const foldWord = (text) => [...String(text == null ? '' : text).toLowerCase()].map((c) => MAP[c] || c).join('');
  const ENDINGS = ['ovima', 'evima', 'ijama', 'oga', 'ega', 'omu', 'emu', 'ima', 'ama', 'om', 'em', 'og', 'eg', 'im', 'ih', 'oj', 'a', 'e', 'i', 'o', 'u'];
  const IRREGULAR = {sapc: 'sabac', tuzioc: 'tuzilac', rukovodioc: 'rukovodilac'};
  const formCache = new Map();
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
    if (formCache.size > 50000) formCache.clear();
    formCache.set(word, set);
    return set;
  }
  const bases = (word) => (word.length > 2 && /[aeiou]$/.test(word) ? [word, word.slice(0, -1)] : [word]);
  const same = (typed, stored) => !!stored && (typed === stored || bases(stored).some((b) => forms(typed).has(b)));
  function sameWord(typed, stored) {
    if (same(typed, stored)) return true;
    if (typed.length < 5 || stored.length < 5) return false;
    for (const f of forms(stored)) if (f.length > 3 && forms(typed).has(f)) return true;
    return false;
  }
  const owner = (w) => { const m = /^(.{3,}?)(ev|ov|in)(a|e|i|o|u|og|om|oj|im|ih|oga|ima)?$/.exec(w); return m ? m[1] : ''; };
  const MONTH_RE = [/^(januar(a|u|om)?)$/, /^(februar(a|u|om)?)$/, /^(mart(a|u|om)?)$/, /^(april(a|u|om)?)$/, /^(maj(a|u|em)?)$/, /^(jun(i|a|u|om)?)$/, /^(jul(i|a|u|om)?)$/, /^(avgust(a|u|om)?)$/, /^(septemb(ar|er|r|ra|ru|rom))$/, /^(okto(m)?b(ar|er|r|ra|ru|rom))$/, /^(novemb(ar|er|r|ra|ru|rom))$/, /^(decemb(ar|er|r|ra|ru|rom))$/];
  const monthOf = (w) => MONTH_RE.findIndex((re) => re.test(w)) + 1;

  // ---------- names: only endings that the declension of the stored name allows ----------
  const NAME_ENDINGS = {
    x: ['', 'a', 'u', 'om', 'em', 'e'], a: ['a', 'e', 'i', 'u', 'om', 'o'], o: ['o', 'a', 'u', 'om'], e: ['e', 'a', 'u', 'em', 'om'],
    i: ['i', 'og', 'om', 'im', 'oga', 'ome', 'em', 'a', 'u'], u: ['u'],
  };
  const PLURAL = ['i', 'ima'];
  /* '' when the word is not a form of the name, otherwise 'n' (as stored) or 'f' (another case). */
  function declined(typed, stored, last) {
    if (typed === stored) return 'n';
    if (!same(typed, stored)) return '';
    const v = /[aeiou]$/.test(stored) ? stored.slice(-1) : 'x', stem = v === 'x' ? stored : stored.slice(0, -1);
    const end = typed.startsWith(stem) ? typed.slice(stem.length) : (/(om|em|og|im|[aeiou])$/.exec(typed) || ['-'])[0];
    return NAME_ENDINGS[v].includes(end) || (last && v === 'x' && PLURAL.includes(end)) ? 'f' : '';
  }
  /* „Ивана Тасовац" is not „Иван Тасовац": both words must stand in one case, and only a name in -a may leave the surname as it is. */
  const agree = (first, last, storedFirst) => first === last || (first === 'f' && last === 'n' && /a$/.test(storedFirst));

  // ---------- text ----------
  function tokenize(text) {
    const out = [];
    let lineFrom = 0;
    for (const m of text.matchAll(/[\p{L}\d]+/gu)) {
      const raw = m[0], prev = out[out.length - 1], gap = text.slice(prev ? prev.end : 0, m.index);
      const upper = raw[0] !== raw[0].toLowerCase();
      if (gap.includes('\n')) lineFrom = prev ? prev.end : 0;
      const letters = /\p{L}/u.test(raw);
      const wrapped = /^[ \t]*\n[ \t]*$/.test(gap) && m.index - lineFrom >= 0 && prev && prev.at - prev.line > 55;
      out.push({raw, w: foldWord(raw), at: m.index, end: m.index + raw.length, gap, cap: upper, caps: upper && raw.length > 1 && raw === raw.toUpperCase(), letters,
        line: gap.includes('\n') || !prev ? m.index : prev.line,
        near: !!prev && (/^[ \u00a0\t]*[-–„“”"'’»«(]{0,2}[ \u00a0\t]*$/.test(gap) || (/^\.? $/.test(gap) && prev.raw.length === 1 && prev.cap) || wrapped),
        start: !prev || (gap.includes('\n') && !wrapped) || (/[.!?:;…][”“"'’»)\]]*\s*[„“"'»«(–-]*\s*$/.test(gap) && !(prev.raw.length === 1 && prev.cap && /^\. $/.test(gap)) && !(/^(dr|mr|prof|ing|sv|tzv|br|cl|st|god|v|d)$/.test(prev.w)))
          || /[„“”"»«]\s*$/.test(gap) || /^\s*[–—-]\s*$/.test(gap) && gap.length > 1});
    }
    return out;
  }

  // Lines that sign or credit: names there are authors, not actors.
  const CREDIT = /(^|[\n|(\[.!?/]\s*)((?:аутор|фото|извор|текст|новинар|пише|пишу|разговара|снимио|снимила|припреми|приреди|уредни|дописник|илустрациј|превод|превео|превела|видео|autor|foto|izvor|tekst|novinar|piše|pise|pišu|razgovara|snimio|snimila|pripremi|priredi|uredni|dopisnik|ilustracij|prevod|preveo|prevela|video|photo)\p{L}*(?:\s+(?:текста|чланка|теме|фотографије|teksta|članka|clanka|teme|fotografije))?\s*[:：])/giu;
  function credits(text, tokens) {
    const all = [], names = [];
    for (const m of text.matchAll(CREDIT)) {
      const from = m.index + m[1].length, line = text.indexOf('\n', from);
      const to = Math.min(line < 0 ? text.length : line, from + 90);
      const full = /[.!?]\s+\p{Lu}/u.exec(text.slice(from + m[2].length, to));
      all.push([from, full && full.index > 12 ? from + m[2].length + full.index + 1 : to]);
    }
    for (let i = 0; i < tokens.length;) {
      let j = i + 1;
      while (j < tokens.length && tokens[j].line === tokens[i].line) j += 1;
      const row = tokens.slice(i, j), words = row.filter((t) => t.letters), line = text.slice(row[0].at, row[row.length - 1].end + 3);
      const shout = words.length > 1 && words.every((t) => t.caps || t.raw.length < 3);
      row.forEach((t) => { t.shout = shout; });
      const signed = words.length >= 2 && words.length <= 6 && !/[.!?]\s*$/.test(line.replace(/\d+\.\s*$/, '')) && !/:/.test(line.replace(/\d:\d/g, ''))
        && words.every((t) => t.cap || monthOf(t.w) || /^(i|u|h|god|godine)$/.test(t.w)) && !(shout && words.length > 3);
      const role = words.length <= 9 && words.some((t) => /^(novinar|dopisni|urednik|urednic|reporter|fotoreporter)/.test(t.w)) && !words.some((t) => /^(je|su|nije|se|ce)$/.test(t.w));
      const pise = words.length <= 5 && /^(pise|pisu|autor|autorka)$/.test(words[0] ? words[0].w : '');
      if (signed || role || pise) names.push([row[0].at, row[row.length - 1].end]);
      i = j;
    }
    return {all, names};
  }

  // ---------- index ----------
  function prepare(data) {
    const first = new Map(), last = new Map(), orgs = new Map(), cases = new Map(), towns = new Map();
    const add = (map, word, value) => { for (const b of bases(word)) { if (!map.has(b)) map.set(b, []); map.get(b).push(value); } };
    data.p.forEach(([id, name, variants, solo, weak], n) => {
      const p = {n, id, name, solo: !!solo, weak: !!weak};
      variants.forEach(([words, others, shared]) => { const w = words.split(' '); const v = {p, w, others, shared: shared || null}; add(first, w[0], v); if (w.length === 2) add(first, w[1], {p, w: [w[1], w[0]], others, shared: shared || null, swapped: true}); });
      const w = variants[0][0].split(' ');
      add(last, w[w.length - 1], {p, w: w[w.length - 1], first: w[0]});
    });
    const phrases = (map, rows, make) => rows.forEach((row) => make(row).forEach(([words, mask, need]) => { const w = words.split(' '); add(map, w[0], {id: row[0], name: row[1], w, mask, need: need ? need.split(',') : null}); }));
    phrases(orgs, data.o, (row) => row[3]);
    phrases(cases, data.c, (row) => row[2]);
    data.m.forEach(([code, name, flag]) => { const w = foldWord(name.replace(/\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter(Boolean); add(towns, w[0], {id: code, name, w, flag, twin: (/\((.+)\)/.exec(name) || [])[1] || ''}); });
    return {data, first, last, orgs, cases, towns, given: new Set(data.given.split(' ')),
      person: new Map(data.p.map((p) => [p[0], p])), org: new Map(data.o.map((o) => [o[0], o])), cs: new Map(data.c.map((c) => [c[0], c])), town: new Map(data.m.map((m) => [m[0], m]))};
  }

  const STREET = /^(ulic|bulevar|trg|skol|fondacij|nagrad|stadion|gimnazij|zaduzbin|memorijal|spomenik|dvoran|bibliotek|priznanj|kej)/;
  const PRIVATE = /^(advokat|penzioner|profesor|nastavni|uciteljic|doktor|lekar|vozac|student|ucenik|ucenic|direktork|vlasni|komsij|svedok|pesnik|pevac|pevacic|glum|fudbaler|trener|igrac|golman|poljoprivredni|rezis|pisac|slikar)/;
  const OFFICE = /^(poslani|narodn|skupstin|strank|ministar|ministr|funkcioner|odborni|sekretar|vlad|opozicij|predsedni|poslanick|parlament)/;
  const ABROAD = /^(hrvatsk|crn|slovenij|madjarsk|rusij|rusk|srpske|bosn|federacij|makedonij|severn|nemack|francusk|italij|bugarsk|rumunij|grck|turk|ukrajin|kosov|albanij|austrij|kine|kinesk|velik|sjedinjen|sad|izrael|amerik|kipr|spanij|poljsk|cesk|slovack|vojvodin|ap)/;
  const VERB = /^(je|nije|se|ce|nece|su|bi|i|a|smatra|tvrdi|kaze|navodi|istice|ocenjuje|dodaje|tada|takodje|kao|ne|ocenio|rekao|izjavio|najavio|porucio|odgovorio)$/;
  /* Surnames that are also ordinary words: at the start of a sentence they count only before a verb. */
  const ORDINARY = new Set(['mali', 'loncar', 'palma', 'kralj', 'kovac', 'basic', 'krstic']);

  const TITLES = [[/^minist(ar|ra|ru|rom|re|arka|arke|arku|arki|arkom)$/, /^Министар/], [/^premijer(a|u|om|ka|ke|ku|ki|kom)?$/, /^Председник Владе/], [/^predsedni(k|ka|ku|kom|ca|ce|cu|ci|com)$/, /^Председник (Републике|Владе|Народне скупштине)/],
    [/^gradonacelni(k|ka|ku|kom|ca|ce|cu|ci|com)$/, /^Градоначелник/], [/^guverner(a|u|om|ka|ke|ku|ki|kom)?$/, /^Гувернер/]];

  function scan(ix, input) {
    const text = String(input || '').normalize('NFC').replace(/\r\n?/g, '\n').slice(0, MAX_TEXT);
    const t = tokenize(text), credit = credits(text, t);
    const inside = (list, a) => list.some(([x, y]) => a >= x && a < y);
    t.forEach((x) => { x.off = inside(credit.all, x.at); x.sign = inside(credit.names, x.at); });
    const flow = ' ' + t.filter((x) => !x.off).map((x) => x.w).join(' ');
    const holds = (need) => !need || need.some((n) => flow.includes(' ' + n));
    const look = (map, w) => { const out = []; for (const f of forms(w)) { const got = map.get(f); if (got) for (const g of got) if (!out.includes(g)) out.push(g); } return out; };
    const hits = [];

    // full names
    const names = [];
    for (let i = 0; i < t.length; i += 1) {
      if (!t[i].cap || t[i].off || t[i].sign) continue;
      let best = 0, found = [];
      for (const v of look(ix.first, t[i].w)) {
        const states = [];
        let k = i, ok = true;
        for (let n = 0; n < v.w.length && ok; n += 1) {
          if (n) { k += 1; while (t[k] && t[k].near && t[k].raw.length === 1 && t[k].cap) k += 1; }
          const x = t[k];
          if (!x || (n && !x.near) || !x.cap) { ok = false; break; }
          const s = declined(x.w, v.w[n], n === v.w.length - 1);
          if (!s) ok = false;
          states.push(s);
        }
        if (!ok) continue;
        if (v.swapped) { if (states.some((s) => s !== 'n')) continue; }
        else if (!agree(states[0], states[states.length - 1], v.w[0]) || (states.length > 2 && states[1] !== states[0] && states[1] !== states[2])) continue;
        const size = k - i + 1;
        if (size > best) { best = size; found = [v]; } else if (size === best) found.push(v);
      }
      if (!best) continue;
      const before = t[i - 1], after = t[i + best], end = t[i + best - 1];
      if (before && t[i].near && ((before.cap && before.letters && isGiven(ix, before.w) && !before.caps) || STREET.test(before.w) || (/^(imena|ime)$/.test(before.w) && t[i - 2]))) continue;
      if (after && after.near && after.cap && !after.caps && /(ic|ski|ska|ov|ova|ev)$/.test(after.w) && !/^[ ]*[„(]/.test(after.gap) && !look(ix.last, after.w).length && !end.shout) continue;
      names.push({i, k: i + best, from: t[i].at, to: end.end, found});
      i += best - 1;
    }
    // cases, bodies and municipalities are read next: they support the less known names
    phraseHits(ix.cases, 'p', hits);
    phraseHits(ix.orgs, 'o', hits);
    government();
    const sureNames = new Set(names.filter((x) => x.found.length === 1 && !doubt(x.found[0])).map((x) => x.found[0].p.id));
    const named = new Set(hits.filter((h) => h.k === 'p').map((h) => h.id));
    const full = new Map();
    for (const x of names) {
      const people = [...new Map(x.found.map((v) => [v.p.id, v])).values()], v = people[0];
      const near = t.slice(Math.max(0, x.i - 12), x.k + 12).some((y) => OFFICE.test(y.w));
      let unsure = people.length > 1 || doubt(v) ? 'imenjak' : '';
      if (!unsure && v.p.weak && !near && !backed(v.p.id)) unsure = 'slabo';
      const ids = unsure ? [...new Set([...people.map((q) => q.p.id), ...(v.shared || [])])] : [v.p.id];
      hits.push({k: 'a', id: ids[0], ids, from: x.from, to: x.to, unsure, others: v.others, full: true});
      const s = v.p.name && lastWord(ix, v.p.id);
      if (!unsure) { if (!full.has(s)) full.set(s, new Set()); full.get(s).add(v.p.id); }
      for (let n = x.i; n < x.k; n += 1) t[n].taken = true;
    }
    function doubt(v) { return v.others > 1 || !!v.shared; }
    function backed(id) { const mine = ix.links && ix.links.get(id); return !!mine && [...mine].some((c) => named.has(c) || [...sureNames].some((o) => o !== id && ix.links.get(o) && ix.links.get(o).has(c))); }

    // a surname alone; „Марко Гашић" in the text means that „Гашић" after it is not the recorded one
    const strangers = new Map();
    t.forEach((x, i) => {
      const b = t[i - 1];
      if (!x.cap || x.taken || !x.near || !b || !b.cap || b.taken || !isGiven(ix, b.w)) return;
      for (const v of look(ix.last, x.w)) if (declined(x.w, v.w, true) && !strangers.get(v.w)?.includes(i)) strangers.set(v.w, [...(strangers.get(v.w) || []), i]);
    });
    const lastFull = (surname, i) => names.filter((n) => n.i < i && n.found.some((v) => lastWord(ix, v.p.id) === surname)).reduce((m, n) => Math.max(m, n.i), -1);
    for (let i = 0; i < t.length; i += 1) {
      const x = t[i];
      if (!x.cap || x.off || x.sign || x.taken || x.w.length < 4) continue;
      const own = owner(x.w);
      const list = [...look(ix.last, x.w).filter((v) => declined(x.w, v.w, true)), ...(own.length > 4 && ix.last.get(own) ? ix.last.get(own).filter((v) => v.w === own) : [])];
      if (!list.length) continue;
      const surname = list[0].w, seen = full.get(surname);
      const pick = seen ? (seen.size === 1 ? list.find((v) => seen.has(v.p.id)) : null) : list.length === 1 && list[0].p.solo ? list[0] : titled(t[i - 1], x, list, t[i - 2]);
      if (!pick) continue;
      const other = strangers.get(surname);
      if (other && (!seen || Math.max(-1, ...other.filter((n) => n < i)) > lastFull(surname, i))) continue;
      const before = t[i - 1], after = t[i + 1];
      if (x.near && before && before.letters) {
        if (before.cap && !before.taken && isGiven(ix, before.w) && !(before.caps && !before.shout)) continue;
        if (before.cap && !before.taken && !before.start && !before.caps) continue;
        if (STREET.test(before.w) || (!seen && PRIVATE.test(before.w))) continue;
      }
      if (after && after.near && after.cap && !after.taken && !after.shout && (isGiven(ix, after.w) && !after.caps || /(ic|ski|ska)$/.test(after.w) || ORDINARY.has(surname))) continue;
      if (ORDINARY.has(surname) && (x.shout || (x.start && after && after.near && !VERB.test(after.w)))) continue;
      hits.push({k: 'a', id: pick.p.id, ids: [pick.p.id], from: x.at, to: x.end, unsure: '', others: 0, full: false});
      x.taken = true;
    }

    /* „министар Лончар", „председник Вучић": the title just before the surname names one of the recorded holders of that office. */
    function titled(before, x, list, adjective) {
      if (!before || !x.near || !ix.seats || (before.near && adjective && (ABROAD.test(adjective.w) || /^(crnogorsk|bosansk|makedonsk|slovenack|albansk|kosovsk|rumunsk|ukrajinsk|pokrajinsk|bugarsk|grck|izraelsk|bivs\w*jugosl)/.test(adjective.w)))) return null;
      const kind = TITLES.find(([re]) => re.test(before.w));
      const holders = kind ? new Set(list.flatMap((v) => ix.seats.get(v.w) || []).filter(([, title]) => kind[1].test(title)).map(([id]) => id)) : new Set();
      return holders.size === 1 ? list.find((v) => holders.has(v.p.id)) || null : null;
    }

    towns();
    const kept = resolve(hits);
    return {text, tokens: t, hits: kept, dates: dates(t, text), amounts: amounts(text, credit.all), flow};

    function phraseHits(map, kind, out) {
      for (let i = 0; i < t.length; i += 1) {
        if (t[i].off) continue;
        for (const v of look(map, t[i].w)) {
          let k = i, ok = true;
          for (let n = 0; n < v.w.length; n += 1, k += 1) {
            const x = t[k], m = v.mask[n] || 'l';
            if (!x || (n && !x.near) || !(m === 'l' ? sameWord(x.w, v.w[n]) : same(x.w, v.w[n])) || (v.w[n].length < 4 && x.w !== v.w[n] && m !== 'l')) { ok = false; break; }
            if (m === 'C' ? !x.cap : m === 'A' ? !(x.caps || (kind === 'p' && v.w[n].length > 3 && x.cap)) : false) { ok = false; break; }
          }
          if (!ok || !holds(v.need)) continue;
          const next = t[k], prev = t[i - 1], lone = v.w.length === 1;
          if (kind === 'o' && next && next.near && next.cap && ABROAD.test(next.w) || (kind === 'o' && next && next.near && /^republike$/.test(next.w) && t[k + 1] && !/^srbij/.test(t[k + 1].w))) continue;
          if (kind === 'o' && lone && prev && t[i].near && prev.cap && !prev.start && !prev.caps && v.mask !== 'A') continue;
          if (lone && v.mask === 'A' && t[i].shout && /^(tok|ems)$/.test(t[i].w)) continue;
          if (kind === 'o' && lone && v.mask === 'A' && t[i].w !== v.w[0]) continue;
          if (/^e[kx][s]?po$/.test(t[i].w) && next && ((/^20\d\d$/.test(next.w) && next.w !== '2027') || (next.w === 'u' && t[k + 1] && t[k + 1].cap && !/^(beograd|srbij|surcin)/.test(t[k + 1].w)))) continue;
          out.push({k: kind, id: v.id, from: t[i].at, to: t[k - 1].end, size: v.w.length});
        }
      }
    }
    /* „Влада" alone, only in the middle of a sentence and only when the text speaks of no other government. */
    function government() {
      const say = (x) => /^vlad(a|e|i|u|om)$/.test(x.w) && x.cap;
      const other = t.some((x, i) => say(x) && t[i + 1] && t[i + 1].near && ABROAD.test(t[i + 1].w) && t[i + 1].cap);
      if (other || !ix.org.has('vlada')) return;
      const spoken = hits.some((h) => h.id === 'vlada');
      t.forEach((x, i) => {
        const a = t[i + 1], b = t[i - 1];
        if (!say(x) || x.off || (x.start && !spoken) || x.shout || (a && a.near && a.cap && !isGiven(ix, a.w)) || (b && x.near && (b.cap || /sk(a|e|oj|u|om)$/.test(b.w)))) return;
        hits.push({k: 'o', id: 'vlada', from: x.at, to: x.end, size: 1});
      });
    }
    function towns() {
      for (let i = 0; i < t.length; i += 1) {
        const x = t[i];
        if (!x.cap || x.off || x.taken || x.shout && x.w.length < 5) continue;
        for (const v of look(ix.towns, x.w)) {
          let k = i, ok = true;
          for (let n = 0; n < v.w.length; n += 1, k += 1) {
            const y = t[k];
            if (!y || (n && !y.near) || !same(y.w, v.w[n]) || (n === 0 && !y.cap) || (v.w.length === 1 && /[aeiou]$/.test(v.w[n]) && y.w === v.w[n].slice(0, -1)) || (v.w[n].length < 4 && v.w[n] !== 'na' && !y.w.startsWith(v.w[n].slice(0, 2)))) { ok = false; break; }
            if (n && v.w[n] !== 'na' && !y.cap) { ok = false; break; }
          }
          if (!ok) continue;
          const b = t[i - 1], b2 = t[i - 2], a = t[k];
          const place = !!b && x.near && /^(opstin|grad|gradsk|varos|mest)/.test(b.w);
          if (b && x.near && !place && ((b.cap && b.letters && !b.start) || (b.cap && b.start && b.letters && !/^(u|iz|kod|za|do|od|na|i)$/.test(b.w)) || /^(fk|kk|ok|rk|zrk|kud|hotel|klub|kluba)$/.test(b.w))) continue;
          if (a && a.near && a.cap && !a.taken && k === i + 1 && (x.w === v.w[0] || v.flag) && !place) continue;
          if (a && /^["”“]?-$/.test(a.gap) && !a.cap && a.w.length > 3) continue;      // „Нови Пазар-пут" is a firm
          if (v.flag === 2 && !place) continue;
          if (v.flag === 1 && !place && (x.start || !(b && /^(u|iz|kod|za|do|od|kroz|oko|i|na|prema|izmedju)$/.test(b.w)) || (/^na$/.test(b.w)))) continue;
          if (v.twin && !flow.includes(v.twin === 'Ниш' ? ' nis ' : ' beograd') && !(v.twin === 'Ниш' && flow.includes(' nisu '))) continue;
          if (v.twin === 'Београд' && / (nis|nisa|nisu|niska|niske|niskoj) /.test(flow) && !(b2 && /^beograd/.test(b2.w))) continue;
          hits.push({k: 'm', id: v.id, from: x.at, to: t[k - 1].end, size: v.w.length});
        }
      }
    }
  }
  const lastWord = (ix, id) => { const w = ix.person.get(id)[2][0][0].split(' '); return w[w.length - 1]; };
  /* Words that are given names in the register and ordinary words of a title („председник Владе Милош…"). */
  const TITLE_WORD = /^(vlad(a|e|i|u|om)|srbij\w*|srem\w*|star\w*|nov\w*|slavonij\w*|mir|zora|nada|sloga|zvezd\w*|sreda|nedelj\w*|vojvod\w*|cara|car|kralj\w*)$/;
  const isGiven = (ix, w) => !TITLE_WORD.test(w) && (ix.given.has(w) || [...forms(w)].some((f) => f.length > 2 && (ix.given.has(f) || ix.given.has(f + 'a')) && f !== w));

  /* The longest reading of a place wins inside one kind; a town or a body inside a longer name is part of that name. */
  function resolve(hits) {
    const len = (h) => h.to - h.from, cover = (a, b) => a.from <= b.from && a.to >= b.to && len(a) > len(b);
    const list = hits.filter((h) => !hits.some((o) => o !== h && cover(o, h) && (o.k === h.k || (h.k === 'm' && (o.k === 'o' || o.k === 'p')) || (h.k === 'm' && o.k === 'a'))));
    const seen = new Set();
    return list.filter((h) => { const key = `${h.k}${h.id}@${h.from}`; if (seen.has(key)) return false; seen.add(key); return true; }).sort((a, b) => a.from - b.from || b.to - a.to);
  }

  // ---------- dates and amounts ----------
  const pad = (n) => String(n).padStart(2, '0');
  function dates(t, text) {
    const out = [];
    for (let i = 0; i < t.length; i += 1) {
      const a = t[i], b = t[i + 1], c = t[i + 2], num = (x) => x && /^\d{1,2}$/.test(x.w), year = (x) => x && /^(19|20)\d\d$/.test(x.w);
      const put = (iso, last, open) => { out.push({iso, from: a.at, to: last.end, raw: text.slice(a.at, last.end), open: !!open}); return true; };
      if (/^(19|20)\d\d$/.test(a.w) && num(b) && num(c) && b.gap === '-' && c.gap === '-' && V.isDay(`${a.w}-${b.w}-${c.w}`)) { put(`${a.w}-${b.w}-${c.w}`, c); i += 2; continue; }
      if (num(a) && b && /^\.? ?$/.test(b.gap) && monthOf(b.w)) {
        const md = `${pad(monthOf(b.w))}-${pad(a.w)}`;
        if (year(c) && /^\.?,? ?$/.test(c.gap) && V.isDay(`${c.w}-${md}`)) { put(`${c.w}-${md}`, c); i += 2; continue; }
        if (V.isDay(`2024-${md}`)) { put(md, b, true); i += 1; continue; }
      }
      if (num(a) && num(b) && year(c) && /^\s?[./]\s?$/.test(b.gap) && /^\s?[./]\s?$/.test(c.gap)) { const iso = `${c.w}-${pad(b.w)}-${pad(a.w)}`; if (V.isDay(iso)) { put(iso, c); i += 2; continue; } }
      if (monthOf(a.w) && year(b) && /^\.? $/.test(b.gap)) { put(`${b.w}-${pad(monthOf(a.w))}`, b); i += 1; }
    }
    return out;
  }
  /* The date of the article: a date standing in a short line at the top or the bottom, else the latest full date not after today. */
  function articleDate(found, today) {
    const lines = found.text.split('\n'), all = found.dates.filter((d) => d.iso.length === 10 && !d.open && d.iso <= today);
    let at = 0;
    const rows = lines.map((line) => { const row = {from: at, to: at + line.length, line: line.trim()}; at += line.length + 1; return row; }).filter((r) => r.line);
    for (const r of [...rows.slice(0, 4), ...rows.slice(4).slice(-2)]) {
      const hit = all.find((d) => d.from >= r.from && d.to <= r.to);
      if (hit && r.line.length <= 80 && rows.length > 1) return {day: hit.iso, how: 'red'};
    }
    const best = all.map((d) => d.iso).sort().pop();
    return best ? {day: best, how: 'poslednji'} : {day: today, how: 'danas'};
  }
  const MONEY = /(?:€\s?\d[\d.,]*(?:\s(?:хиљ|мил|hilj|mil)\p{L}*)?|\d[\d.,]*(?:\s?(?:хиљ|мил|hilj|mil)\p{L}*)?(?:\s(?:и по|i po))?\s?(?:€|(?:динар|евр|долар|франак|франк|dinar|evr|eur|dolar|frank|franak|дин\.|din\.|RSD|EUR|USD|рсд)\p{L}*))/giu;
  const amounts = (text, off) => [...text.matchAll(MONEY)].filter((m) => !off.some(([a, b]) => m.index >= a && m.index < b)).map((m) => ({from: m.index, to: m.index + m[0].length, raw: m[0].trim()}));

  // ---------- the record ----------
  /* Which case a less known person belongs to: the engine uses it as support for the name. */
  function connect(ix, record, board) {
    // the board of offices carries its own sources; the page cites both from one list
    if (board) for (const [id, s] of Object.entries(board.sources)) if (!record.s[id] && !/кандида|kandida/i.test(`${s[0]} ${s[3]}`)) record.s[id] = s;
    ix.links = new Map();
    for (const [id, c] of Object.entries(record.c)) for (const [who] of c.p) { if (!ix.links.has(who)) ix.links.set(who, new Set()); ix.links.get(who).add(id); }
    // who held which office, by surname: two ministers with one surname stay unread
    ix.seats = new Map();
    const mine = new Map(Object.entries(record.p).flatMap(([id, row]) => [id, ...row[5]].map((other) => [other, id])));
    for (const term of board ? board.terms : []) {
      const [other, name] = board.people[term.p], post = board.posts.find((p) => p[0] === term.o), surname = foldWord(name.replace(/\([^)]*\)/g, ' ')).trim().split(/[^a-z0-9]+/).pop();
      if (!post) continue;
      if (!ix.seats.has(surname)) ix.seats.set(surname, []);
      ix.seats.get(surname).push([mine.get(other) || other, post[2].replace(/^Министри/, 'Министар')]);
    }
    ix.record = record;
    return ix;
  }
  /* Public functions of one person on one day: the board of „Власт на дан" first, then other register rows and dated profile entries. */
  function functionsOn(record, board, id, day) {
    const [, , , rows, spans, twins] = record.p[id], out = [], mine = new Set([id, ...twins]);
    const seen = new Set();
    for (const p of board ? board.posts : []) {
      const on = V.postOn(board, p[0], day);
      for (const h of on.holders) {
        if (!mine.has(board.people[h.p][0])) continue;
        h.t.r.forEach((r) => seen.add(r[3]));
        const one = p[2].replace(/^Потпредседници/, 'Потпредседник');
        out.push({title: one, what: one, s: h.s, why: h.why, period: V.period(h.t), acting: h.t.v || '', src: [...new Set(h.t.r.flatMap((r) => r[7]))], board: true, conflict: on.state === 'sukob'});
      }
    }
    for (const [title, inst, a, b, src] of rows) {
      const term = {a: V.spanOf(a), o2: 'r', os: V.spanOf(a)[1]};
      if (b) term.b = V.spanOf(b);
      const s = V.status({cabinetPost: new Set(), snapshot: board ? board.snapshot : '9999-12-31'}, term, day);
      if (s) out.push({title: `${title}, ${inst}`, what: `${title} ${inst}`, s: s.s, why: s.why, period: V.period(term), acting: '', src});
    }
    for (const [text, a, b, src] of spans) {
      if (seen.has(a)) continue;
      const from = V.spanOf(a), to = b ? V.spanOf(b) : null;
      if (day < from[0] || (to && day > to[1])) continue;
      const loose = day < from[1] || (to && day > to[0]);
      out.push({title: text, what: text, s: loose ? 'u' : b ? 'c' : 'o', why: '', period: a === b ? `забележено ${V.srDate(a)}` : b ? `од ${V.srDate(a)} до ${V.srDate(b)}` : `од ${V.srDate(a).replace(/\.$/, '')}, престанак није забележен`, acting: '', src});
    }
    return out;
  }
  const casesOf = (record, id) => Object.entries(record.c).flatMap(([c, row]) => row.p.filter((p) => p[0] === id).map((p) => ({id: c, role: p[1]})));
  /* The newest thing on record. An institutional step gives way to a later event, so an overturned decision never stands alone. */
  const lastStep = (row) => (row.k && !(row.l && row.l[0] > row.k[0]) ? {date: row.k[0], kind: row.k[1], text: row.k[2], level: row.k[3], src: row.k[4], step: true} : row.l ? {date: row.l[0], kind: '', text: row.l[1], level: row.l[2], src: row.l[3], step: false} : null);

  /* What the page shows. `picked`: ids the reader confirmed for names that several people share. */
  function report(ix, record, board, found, day, picked = []) {
    const chosen = new Set(picked), sure = [], open = [], count = new Map(), at = new Map();
    const take = (k, id, from) => { const key = `${k}.${id}`; if (!count.has(key)) { count.set(key, 0); at.set(key, from); sure.push({k, id}); } count.set(key, count.get(key) + 1); };
    for (const h of found.hits) {
      if (h.k !== 'a') take(h.k, h.id, h.from);
      else if (!h.unsure) take('a', h.id, h.from);
      else {
        const mine = h.ids.find((i) => chosen.has(i));
        if (mine) take('a', mine, h.from);
        else if (!open.some((o) => o.ids.join() === h.ids.join())) open.push({ids: h.ids, others: h.others, unsure: h.unsure, from: h.from});
      }
    }
    // the same body named by its initials and by its full name is one id already; people keep the order of the text
    const people = sure.filter((x) => x.k === 'a').map((x) => ({id: x.id, name: ix.person.get(x.id)[1], solo: false, times: count.get(`a.${x.id}`),
      note: ix.person.get(x.id)[2][0][1] === 1, picked: chosen.has(x.id), on: functionsOn(record, board, x.id, day), cases: casesOf(record, x.id)}));
    const orgs = sure.filter((x) => x.k === 'o').map((x) => ({id: x.id, name: ix.org.get(x.id)[1], kind: ix.org.get(x.id)[2], times: count.get(`o.${x.id}`), cases: casesOf(record, x.id)}));
    const named = sure.filter((x) => x.k === 'p').map((x) => ({id: x.id, title: ix.cs.get(x.id)[1], times: count.get(`p.${x.id}`)}));
    const towns = sure.filter((x) => x.k === 'm').map((x) => ({id: x.id, name: ix.town.get(x.id)[1], times: count.get(`m.${x.id}`)}));
    const actors = [...people.map((p) => ({...p, person: true})), ...orgs];
    const pairs = [];
    actors.forEach((a, i) => actors.slice(i + 1).forEach((b) => {
      const both = a.cases.filter((c) => b.cases.some((d) => d.id === c.id)).map((c) => ({id: c.id, title: ix.cs.get(c.id)[1], a: c.role, b: b.cases.find((d) => d.id === c.id).role}));
      const ties = record.t.filter((r) => (r[0] === a.id && r[1] === b.id) || (r[0] === b.id && r[1] === a.id)).map((r) => ({from: r[0], to: r[1], label: r[2], period: r[3], level: r[4], src: r[5]}));
      if (both.length || ties.length) pairs.push({a: {id: a.id, name: a.name}, b: {id: b.id, name: b.name}, cases: both, ties, weight: (a.person ? 2 : 0) + (b.person ? 2 : 0) + Math.min(3, ties.length + both.length)});
    }));
    pairs.sort((x, y) => y.weight - x.weight);
    const inText = new Set(named.map((c) => c.id));
    const shared = [...new Set(pairs.flatMap((p) => p.cases.map((c) => c.id)))].filter((id) => !inText.has(id)).map((id) => ({id, title: ix.cs.get(id)[1], who: actors.filter((a) => a.cases.some((c) => c.id === id)).map((a) => a.name)}));
    // recorded, and not found in the text
    const missing = [], days = new Set(found.dates.map((d) => d.iso)), openDays = new Set(found.dates.filter((d) => d.open).map((d) => d.iso));
    const said = (what) => foldWord(what).split(/[^a-z0-9]+/).filter((w) => w.length > 4 && !/^(republi|srbij)/.test(w)).slice(0, 5).every((w) => found.flow.includes(' ' + w.slice(0, 5)));
    for (const p of people) for (const f of p.on) if (f.s !== 'u' && !said(f.what)) missing.push({k: 'funkcija', id: p.id, name: p.name, title: f.title, period: f.period, acting: f.acting, s: f.s, src: f.src});
    for (const c of shared.filter((c) => pairs.some((p) => p.cases.some((x) => x.id === c.id)))) missing.push({k: 'predmet', id: c.id, title: c.title, who: c.who, src: record.c[c.id].s});
    for (const c of [...named, ...shared]) {
      const s = lastStep(record.c[c.id]);
      if (s && !days.has(s.date) && !openDays.has(s.date.slice(5))) missing.push({k: 'korak', id: c.id, title: c.title, status: record.c[c.id].st, asOf: record.c[c.id].as, step: s, after: V.spanOf(s.date)[0] > day, src: s.src});
    }
    return {day, people, orgs, named, towns, open, pairs, shared, missing, sure};
  }

  // ---------- address: only ids and the date, never the text ----------
  const ID = /^[a-z0-9][a-z0-9-]{0,120}$/;
  function encode(ids, day) { return [ids.length ? 's=' + ids.map((x) => `${x.k}.${x.id}`).join(',') : '', day ? 'dan=' + day : ''].filter(Boolean).join('&'); }
  function decode(hash, ix) {
    const q = new URLSearchParams(String(hash || '').replace(/^#/, '')), map = {a: ix.person, o: ix.org, p: ix.cs, m: ix.town}, seen = new Set(), ids = [];
    for (const item of (q.get('s') || '').split(',')) {
      const m = /^([aopm])\.(.+)$/.exec(item.trim());
      if (m && ID.test(m[2]) && map[m[1]].has(m[2]) && !seen.has(item) && ids.length < 60) { seen.add(item); ids.push({k: m[1], id: m[2]}); }
    }
    return {ids, day: V.isDay(q.get('dan')) ? q.get('dan') : '', text: q.has('t') ? q.get('t').slice(0, MAX_TEXT) : '', url: /^https?:\/\//.test(q.get('u') || '') ? q.get('u').slice(0, 500) : ''};
  }
  /* A shared address carries ids: they are shown as confirmed by whoever made the link. */
  const fromIds = (ids) => ({text: '', tokens: [], dates: [], amounts: [], flow: ' ', hits: ids.map((x, n) => ({k: x.k, id: x.id, ids: [x.id], from: n, to: n, unsure: '', others: 0}))});
  /* sklopi.html takes at most twelve actors and cases; it has no page for bodies known only from the register. */
  const joinHref = (sure) => { const list = sure.filter((x) => x.k !== 'm' && !/^registry-/.test(x.id)).slice(0, 12).map((x) => `${x.k === 'p' ? 'p' : 'a'}.${encodeURIComponent(x.id)}`); return list.length ? `sklopi.html?s=${list.join(',')}` : ''; };

  return {MAX_TEXT, foldWord, forms, same, sameWord, declined, tokenize, prepare, connect, scan, articleDate, report, functionsOn, lastStep, encode, decode, fromIds, joinHref};
}));
