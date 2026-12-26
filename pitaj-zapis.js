/* Питај Досије: what to do when no exact reading fits. Used after pitaj-engine.js and pitaj-vrste.js, never instead of them.
   1. „Најближе што запис каже": up to four sentences copied from the record, chosen by how much of the question they cover.
   2. „Нисам сигуран. Да ли мислите на…": two to four things to tap when the words point to more than one.
   3. A last check of an exact answer: if a sentence of the record covers the question much better, that sentence is shown instead.
   Nothing here writes a claim of its own: every sentence shown is a line of the record, with its date and source. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DOSIJE_PITAJ_ZAPIS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VOTE = /кандида|председничк\S* избор|избор\S* за председника/i;
  /* Words that mean the same thing in a question and in a record (both without diacritics). General language, not questions. */
  const SAME = [
    'uhaps|uapsi|hapse|priveden|privodj|privel|lisic', 'pritvor|zatvor|robij|iza resetaka|cuza|apsan', 'osudj|osudi|osuda|osudu|osudu|osude|presud|kazn|kriv', 'oslobod|oslobadj', 'optuz|teret|okrivlj|sumnj|osumnj|tuzi|tuzb|tuzen|prijav', 'istrag|istraz', 'tuzi|tuzb|tuzen|tuzil|parnic|spor',
    'pogin|mrtv|stradal|usmrt|umrl|zrtv|smrt|preminu|zivot', 'ubi|ubis|atentat|usmrt|likvid', 'povred|ranjen|povredj', 'napad|napa|pretuk|tuk|udari|bat', 'puca|pucn|oruzan|sukob|napad', 'ekspl|raznel|bum', 'srus|urus|obrus|pala|pad|pao|rusi|rusen',
    'par|pare|novac|novc|evr|dinar|dolar|iznos|milion|milijard|suma|cifr|vredn|vredan|vredi|cen|kost|plati|placen|isplat|kredit|zajm', 'stet|gubit', 'plati|placen|isplat|uplat|da|dal|dao|dodel|izdvoj', 'dobi|dodelj|dodel|pripa', 'kazn|globa|plati',
    'ostavk|odstup|povuk', 'smenj|smeni|razres|prestan|otpust', 'imenov|postavlj|postavi|izabran|izbor', 'kupi|kupov|kupac|prodaj|proda|preuz|stek|sticanj|akvizic', 'vlasni|vlasnist|udel|osnivac|gazd|drzi|suvlasn', 'ugovor|posao|pogodb|sporazum|angazov', 'tender|nabavk|konkurs|ponud|javn nabavk', 'ponist|obustav|propa|otkaz|ukin',
    'gradi|izgrad|radov|izvodj|izvodjac', 'dozvol|licenc', 'oduz|uze', 'firm|kompanij|preduzec|drustv', 'vakcin|h1n1|grip', 'koron|kovid|covid|pandemij|virus', 'doktorat|disertacij|plagij|prepis', 'aerodrom|vansi|vinci|koncesij', 'voz|pruga|pruge|zeleznic', 'auto|vozil|vozio|vozac|automobil', 'tramvaj|gsp', 'metro|metroa',
    'stan|stanov|apartman|nekretnin', 'vil|kuc|nekretnin', 'smec|otpad|deponij', 'studen', 'protest|skup|demonstr|blokad', 'zvucn|top|sonicn', 'policij|mup|pandur|zandarm', 'sudij|sud|sudjen|rocist|suden', 'mandat|poslanick', 'glasov|glasa', 'vrac|vrati', 'razlog|zbog|jer', 'odakle|porekl|pozajm|poklon|tetk', 'novinar|redakcij', 'pretnj|preti|zapretio',
    'drog|kokain|narko|marihuan|kanabis', 'svedo|svedok', 'pisa|poruk|prepisk|skaj|sky|sms', 'prisluski|prislusn|snima', 'bugarsk|sofij', 'amerik|sad|ofac|trezor', 'sankcij|crn list|zabran', 'spaljen|zapali|paljenj|pozar|gore', 'fabrik|pogon|baruta', 'radni|zaposlen', 'dete|deca|dece|deci|skolarin', 'penzij|pio', 'lek|farmac', 'mask|respirator|oprem|medicinsk', 'struj|elektr|energ',
  ].map((g) => g.split('|'));
  /* Words that ask or fill and say nothing about the subject. */
  const ASK = /^(ko|sta|sto|kad|kada|gde|kako|zasto|zbog|cega|cime|koliko|kolko|kolika|koliki|koliku|kolike|koji|koja|koje|kojeg|kojim|kome|kog|koga|kom|ciji|cija|cije|da|li|jel|je|l|dal|jesu|jesul|su|se|sa|s|u|na|o|od|do|za|po|iz|pod|pred|nad|kroz|bez|prema|medju|i|a|ili|ni|ne|pa|te|kod|bio|bila|bilo|bili|bile|bi|ce|taj|ta|to|ti|tu|ovaj|ova|ovo|onaj|ona|ono|on|oni|njega|nje|mu|joj|ga|ih|im|nam|mi|me|vi|nas|sam|smo|ste|si|bre|brate|ma|ej|e|molim|jos|sve|svi|sav|sad|sada|danas|uopste|stvarno|tacno|onda|tada|vec|samo|bas|zapravo|ustvari|neki|neko|nesto|neka|neke|ima|imaju|nema|jedan|ovde|tamo|cemu|cega|tome|toga|njemu|njoj|njim|njom|tim|onom|onim|ono|oko|zna|znas|znate|reci|pise|kaze|ispricaj|objasni|prica|desilo|desava|dogodilo|desio|desila|zove|zvao|slucaj|slucaja|slucaju|afera|afere|aferu|aferi|predmet|predmeta|vezi|veze|kraj|kraju|bi|treba|moze|mogu|morao|morala|hoce|ide|otislo|otisao|otisla|ljudi|covek|coveka|osoba|osobe|vise|najvise|novo|novosti|godine|godina|dana|dan|para|pare|novca|novac|love)$/;
  const LIGHT = /(ao|la|lo|li|ti|je|ju|io|en|na|no|ni)$/;
  const NUMBER = /\d|\b(jedan|jedn[aou]|dv[ae]|dvoje|dvojic\w|tri|troje|trojic\w|cetiri|cetvoro|cetvoric\w|pet|petoro|sest|sestoro|sedam|osam|devet|deset|jedanaest|dvanaest|sesnaest\w*|dvadeset|stotin\w*|hiljad\w*|polovin\w*)\b/;
  const MONEY = /\d[\d.,]*\s*(миллион|милион|милијард|хиљад|динар|евр|долар|€|\$|РСД)|(милион|милијард)\S*\s+(динар|евр|долар)/i;
  const WHY = /због|јер(?=\s)|услед|сумњ|терет|образлож|објашњењ|разлог|зато|након што/i;
  const ABBR = /(^|[\s(„])(др|мр|бр|чл|ст|тзв|нпр|итд|проф|инж|г|о|а|д|св|ул|руб|см|око|тј|\p{L})\.$/iu;
  /* „26. октобра", „бр. 12", „д.о.о." do not end a sentence. */
  function sentences(text) {
    const out = []; let from = 0;
    for (const m of String(text || '').matchAll(/[.!?…]["”“]?\s+(?=[„"(]?\p{Lu})/gu)) {
      const piece = text.slice(from, m.index + m[0].trimEnd().length);
      if (ABBR.test(piece.replace(/["”“]$/, '')) || piece.length < 25) continue;
      out.push(piece.trim()); from = m.index + m[0].length;
    }
    if (text && text.slice(from).trim()) out.push(text.slice(from).trim());
    return out;
  }

  return (x) => {
    const {words, sameWord, showDate, lo} = x;
    let ready = null;
    const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i += 1; const p = a.slice(i), q = b.slice(i); return p.slice(1) === q || p === q.slice(1) || p.slice(1) === q.slice(1) || (p.length > 1 && p[0] === q[1] && p[1] === q[0] && p.slice(2) === q.slice(2)); };
    /* Every sentence of every case. The vote for the president and every line about a candidacy stay out at all times. */
    function index() {
      ready = ready || (async () => {
        const lines = [], files = [];
        const list = x.caseList().filter((c) => !x.isVote(c)), bodies = await Promise.all(list.map((c) => x.caseFile(c)));
        list.forEach((c, k) => {
          const {body, s} = bodies[k], title = words(`${c.title} ${c.aliases.slice(1).flat().join(' ')}`), who = c.people.flatMap(([n, role]) => words(`${x.entities()[n].name} ${role || ''}`));
          const file = {c, s, body, title: new Set(title), who: new Set(who), all: new Set([...title, ...who, ...words(c.subtitle), ...words(c.category)])};
          const add = (text, more) => { const parts = sentences(text), whole = new Set(words(text)); whole.forEach((w) => file.all.add(w)); parts.forEach((t, i) => { if (!VOTE.test(t)) lines.push(Object.assign({f: file, text: t, w: words(t), whole, i, full: text}, more)); }); };
          body.ev.forEach((e) => add(e[1], {ev: e, date: String(e[0])}));
          add(body.sum, {sum: true, date: String(c.asOf || '')});
          files.push(file);
        });
        lines.forEach((l) => { l.set = new Set(l.w); });
        const V = new Map();      // word → number of cases that hold it
        for (const f of files) for (const w of f.all) V.set(w, (V.get(w) || 0) + 1);
        const byLetter = new Map(); for (const w of V.keys()) { if (!byLetter.has(w[0])) byLetter.set(w[0], []); byLetter.get(w[0]).push(w); }
        return {lines, files, V, byLetter, N: files.length};
      })().catch((error) => { ready = null; throw error; });
      return ready;
    }
    const groups = (w) => SAME.filter((g) => g.some((stem) => w === stem || (stem.length > 3 && w.startsWith(stem)) || (stem.length === 3 && w.startsWith(stem) && w.length < 7)));
    const shared = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i += 1; return i; };
    /* Which words of the record a word of the question may stand for, and how surely. */
    function meaning(I, w) {
      const map = new Map(), put = (v, n) => { if ((map.get(v) || 0) < n) map.set(v, n); };
      for (const v of I.byLetter.get(w[0]) || []) {
        if (v === w || sameWord(w, v)) put(v, 1);
        else { const p = shared(w, v), m = Math.max(w.length, v.length); if (p >= 4 && p >= 0.62 * m && m - p < 6 && !x.isName(v)) put(v, 0.8); }      // a name is that name or nobody
      }
      if (![...map.values()].some((n) => n === 1) && w.length > 4 && !/^\d/.test(w)) for (const v of I.byLetter.get(w[0]) || []) if (v.length > 4 && near(w, v) && !x.isName(v)) put(v, 0.75);
      const surname = /^(.{3,}?)(ev|ov|in)(a|e|i|o|u|og|om|oj|im|ih)?$/.exec(w); if (surname) for (const v of I.byLetter.get(w[0]) || []) if (sameWord(surname[1], v)) put(v, 0.9);
      const g = groups(w); if (g.length) for (const v of I.V.keys()) if (g.some((list) => groups(v).includes(list))) put(v, 0.7);
      return map;
    }
    function read(I, question) {
      const raw = words(question), text = raw.join(' '), t = [];
      const want = {who: /\b(ko|kog|koga|kome|kim|ciji|cija|cije)\b/.test(text), when: /\b(kad|kada|datum\w*|otkad)\b/.test(text), why: /\b(zasto|zbog cega|cega|razlog\w*|sto je|sto su)\b/.test(text), sum: /\b(kol\w*k\w* (je |su )?(\w+ )?(para|pare|novca|kost\w*|plat\w*|plac\w*|evra|dinara|vred\w*|dal\w*|kredit\w*|stet\w*|iznos\w*|dug\w*)|cena|cenu|iznos|vrednost|posto|kolika je (steta|vrednost|cena))\b/.test(text), many: /\b(kol\w*k\w*|broj)\b/.test(text), last: /\b(sad|sada|danas|trenutno|novo|najnovije|dokle|stiglo|jos|jel|da li|je li)\b/.test(text)};
      for (const w of raw) {
        if (ASK.test(w) || w.length < 2 || t.some((u) => u.w === w)) continue;
        const m = meaning(I, w), df = Math.max(1, ...[1]) && [...m].filter(([, n]) => n > 0.7).length ? I.files.filter((f) => [...m].some(([v, n]) => n > 0.7 && f.all.has(v))).length : 0;
        const known = m.size > 0, idf = Math.log(1 + I.N / (1 + (df || 3)));
        t.push({w, m, df, known, idf: known ? idf : /^\d+$/.test(w) ? 1 : LIGHT.test(w) && !x.isName(w) ? 0.8 : 2.4, name: x.isName(w) || x.isPlace(w)});
      }
      return {t, want, text, raw};
    }
    const hold = (m, set) => { let top = 0; if (m.size < set.size) { for (const [v, n] of m) if (n > top && set.has(v)) top = n; } else for (const v of set) { const n = m.get(v) || 0; if (n > top) top = n; } return top; };
    /* Does the sentence name somebody or something that the question did not already name. */
    const NAMES = /\p{Lu}[\p{Ll}]+(?: \p{Lu}[\p{Ll}]+)+|\p{Lu}{3,}|„\p{Lu}[^"“”]+["“”]|(?<=[\p{Ll},] )[\p{Lu}][\p{L}]{3,}/gu, MEDIA = /^(prema|krik|birn|cins|n1|rts|insajder|forbs|srbija|srbije|srbiji|beta|danas|blic|novosti|reporter|ns|nova|vreme|b92|rse|slobodna|evropa|radio|insajderu|forbes|forbsu|mup|ministarstv\w*|vlada|agencij\w*)$/;
    const fresh = (R, text) => [...text.matchAll(NAMES)].some((m) => words(m[0]).some((w) => w.length > 2 && !MEDIA.test(w) && !R.t.some((u) => u.m.has(w))));
    /* How much of the question a sentence covers: its own words count most, then its record, the title, the people, the rest of the case. */
    function rank(I, R, only) {
      const total = R.t.reduce((n, u) => n + u.idf, 0) || 1, byFile = new Map();
      const out = [];
      for (const f of I.files) { if (only && !only.includes(f.c)) continue; byFile.set(f, R.t.map((u) => ({title: hold(u.m, f.title), who: hold(u.m, f.who), all: hold(u.m, f.all)}))); }
      for (const l of I.lines) {
        const ctx = byFile.get(l.f); if (!ctx) continue;
        let got = 0, own = 0; const hits = [];
        R.t.forEach((u, i) => {
          const a = hold(u.m, l.set), b = hold(u.m, l.whole) * 0.9, c = ctx[i];
          const v = Math.max(a, b, c.title * 0.9, c.who * 0.65, c.all * 0.35); got += v * u.idf; own += Math.max(a, b * 0.8) * u.idf; if (v >= 0.5) hits.push(u);
        });
        if (!got) continue;
        const cover = got / total; let score = cover + 0.5 * own / total;
        if (R.want.sum) score += MONEY.test(l.text) ? 0.22 : -0.08; else if (R.want.many) score += NUMBER.test(l.w.join(' ')) ? 0.15 : -0.05;
        if (R.want.why) score += WHY.test(l.text) ? 0.12 : 0;
        if (R.want.who) score += fresh(R, l.text) ? 0.1 : -0.05;
        if (l.sum) score -= 0.05;
        if (l.w.length < 6) score -= 0.05;
        if (l.ev && l.ev[3]) score -= 0.03;
        if (R.want.last && l.date) score += 0.05 * Math.max(0, 1 - (parseInt(String(x.D().edition).slice(0, 4), 10) - parseInt(l.date.slice(0, 4), 10)) / 6);
        out.push({l, cover, own: own / total, score, hits});
      }
      out.sort((a, b) => b.score - a.score || (lo(b.l.date || 0) > lo(a.l.date || 0) ? 1 : -1));
      // „кад": of the sentences about the same thing the earliest dated one is the event, the later ones only mention it
      if (R.want.when && out.length > 1) { const top = out[0], tied = out.filter((r) => r.l.f === top.l.f && r.l.ev && r.score >= top.score - 0.16 && r.hits.length >= top.hits.length).sort((a, b) => (lo(a.l.date) < lo(b.l.date) ? -1 : 1)); if (tied.length) { out.splice(out.indexOf(tied[0]), 1); out.unshift(Object.assign(tied[0], {score: top.score})); } }
      return out;
    }
    const recordOf = (l) => { const c = l.f.c, r = l.ev ? x.eventRecord(l.ev, c, l.f.s) : {date: c.asOf ? showDate(c.asOf) : '', level: '', sources: x.pick(l.f.s, l.f.body.src).slice(0, 3), href: x.caseHref(c.id), where: c.title, note: 'Из описа предмета; датум је дан на који је опис проверен.'}; return Object.assign(r, {text: l.text}); };
    /* A sentence that starts with „Он", „То", „Према њему" needs the one before it. */
    const leans = (l) => l.i > 0 && /^(Он|Она|Они|То|Тај|Та|Тиме|Такође|Према њему|Према њој|Потом|Затим|Истог|Исти|За четворо|Одлук\S+)\s/.test(l.text);
    function show(s, q, rows, lead0) {
      const picked = [], seen = new Set(), top = rows[0];
      for (const r of rows) {
        if (picked.length >= 4) break;
        if (r.score < top.score * 0.8 || (r.l.f !== top.l.f && r.score < top.score * 0.93)) continue;
        const text = r.l.w.slice(0, 9).join(' '); if (seen.has(text) || picked.some((p) => p.l.full === r.l.full && p.l.i === r.l.i)) continue;
        seen.add(text); picked.push(r);
      }
      const one = (r) => { const rec = recordOf(r.l); if (leans(r.l)) { const all = sentences(r.l.full); rec.text = `${all[r.l.i - 1]} ${rec.text}`; } return rec; };
      const records = picked.map(one), list = [...new Set(picked.map((r) => r.l.f.c))], first = records[0];
      const lead = `${first.date ? `${first.date.replace(/\.$/, '')}: ` : ''}${first.text}`;
      return x.answer(s, 'najblize', 'pregled', `Најближе што запис каже: ${lead}${records[1] ? ` | ${records.slice(1).map((r) => `${r.date ? `${r.date.replace(/\.$/, '')}: ` : ''}${r.text}`).join(' | ')}` : ''}`, {
        lead, records, total: records.length, najblize: true, note: 'Ово су реченице из записа, пренете без измене. Нису потврда да одговарају тачно на ваше питање.', how: ['Питање није сведено на тачно правило; показане су реченице које покривају највише речи из питања.'],
        links: list.map((c) => ({text: `Предмет: ${c.title}`, href: x.caseHref(c.id)})), actions: x.caseActions(list[0]), key: {case: list[0].id, person: lead0 || undefined}, gaps: ['Оптужница, истрага и притвор нису пресуда. Првостепена пресуда није коначна.']});
    }
    /* Two to four things the words may point to. The reader taps; nothing is claimed before that. */
    function unsure(s, R, rows, a) {
      const options = [], add = (text, hint, q) => { if (options.length < 4 && !options.some((o) => o.text === text)) options.push({text, hint, pick: {}, q}); };
      const strong = R.t.filter((u) => u.known && u.df < 15 && !x.isPlace(u.w)), best = new Map();
      for (const r of rows) if (!best.has(r.l.f.c)) best.set(r.l.f.c, r);
      const top = [...best.values()].slice(0, 6), lead = top[0];
      for (const f of x.findActors({t: x.start(R.text, {}).t, picks: {}}, {people: true, others: true}).slice(0, 2)) for (const e of f.ents.slice(0, 2)) if ((e.kind === 'p' || f.span.length > 1 && x.casesOf(e).length) && (R.t.length > 1 || f.ents.length > 1)) add(e.name, e.role || '', x.casesOf(e).length ? `У којим предметима се појављује ${e.name}?` : `Ко је ${e.name}?`);
      if (options.length > 2) options.length = 2;
      for (const r of top) if (r.score >= lead.score * 0.75 && strong.some((u) => Math.max(hold(u.m, r.l.f.title), hold(u.m, r.l.set)) >= 0.75)) add(r.l.f.c.title, r.l.f.c.status, `Докле је стигао предмет „${r.l.f.c.title}"?`);
      if (options.length < 2) return null;
      return Object.assign(x.answer(s, a.type, 'odbijeno', 'Нисам сигуран. Да ли мислите на…', {nesiguran: true, options, links: a.links, how: ['Речи из питања показују на више ствари, па читалац бира.'], gaps: ['Избор није одговор: отвара га тек ваш додир.']}));
    }
    /* „… кад су пуцали у Бањској": the day of the event is read from the record, then the office on that day. */
    async function atThatTime(I, question, picks) {
      const raw = String(question).trim(), m = /^(.*?)\s*(?:\s|,)(?:u vreme|за време|za vreme|у време|u doba|у доба|tokom|током|kada|када|kad|кад|dok|док)\s+(.+)$/i.exec(raw);
      if (!m || !m[1] || words(m[2]).length > 9) return null;
      const s = x.start(m[1], {}); if (!s.t.some((t) => x.isTitle(t.w)) && !/\b(vodi\w*|celu|premijer\w*)\b/.test(words(m[1]).join(' '))) return null;
      const R = read(I, m[2]); if (!R.t.length) return null;
      // a verdict, a charge or a report about the event has a day of its own, which is not the day of the event
      const LATER = /\b(osud\w*|presud\w*|optuz\w*|sud|sudija|zalb\w*|istrag\w*|suocen\w*|godisnjic\w*|komemor\w*)\b/, asked = LATER.test(words(m[2]).join(' '));
      const rows = rank(I, R).filter((r) => r.l.ev && !r.l.ev[3] && r.l.date.length >= 6 && (asked || !LATER.test(r.l.w.join(' '))));
      if (!rows.length || rows[0].cover < 0.6 || rows[0].own < 0.4 && R.t.length > 1) return null;
      const same = rows.filter((r) => r.cover >= rows[0].cover * 0.92 && r.l.f === rows[0].l.f).sort((a, b) => (lo(a.l.date) < lo(b.l.date) ? -1 : 1)), day = same[0].l;
      const when = day.date.length === 8 ? `${+day.date.slice(6)}. ${+day.date.slice(4, 6)}. ${day.date.slice(0, 4)}` : `${+day.date.slice(4, 6)}. ${day.date.slice(0, 4)}`;
      const head = words(m[1]).filter((w) => !/^(ko|je|bio|bila|tada|tad)$/.test(w)).join(' ');
      const a = await x.again(`ko je bio ${head} ${day.date.length === 8 ? showDate(day.date) : showDate(day.date)}`.replace(/\.$/, ''), picks);
      if (!a || a.type !== 'funkcija' || a.status !== 'odgovor') return null;
      a.q = question; a.context = `Дан је узет из записа: ${showDate(day.date)}, ${day.text}`; a.how.unshift(`Време је прочитано из предмета „${day.f.c.title}" (${when}.)`);
      return a;
    }
    const ACT = [[/^(uhaps\w*|uapsen\w*|priveden\w*|hapsen\w*)$/, /uhaps|priveden/, /pritvor/], [/^(pritvor\w*|zatvor\w*)$/, /pritvor|zatvor/, /uhaps/], [/^(osudj\w*|osudi\w*|presud\w*|kriv\w*)$/, /osud|presud|kazn|oslob|ukinut/, null], [/^(optuz\w*|osumnjic\w*|tuzen\w*)$/, /optuz|osumnjic|teret|sumnj/, null]];
    /* „Да ли је X ухапшен": first the newest sentence that names X and that step, then the list of cases. */
    async function direct(I, a) {
      const e = x.entities().find((v) => v.id === a.key.person), act = ACT.find(([re]) => words(a.q).some((w) => re.test(w)));
      if (!e || !act || a.lead && /^\d+\. \d+\. \d{4}/.test(a.lead)) return a;
      const last = e.n[e.n.length - 1], own = x.casesOf(e), stem = last.slice(0, Math.max(4, last.length - 1));
      const find = (re) => (re ? I.lines.filter((l) => own.includes(l.f.c) && l.ev && !l.ev[3] && l.w.some((w) => w.startsWith(stem)) && re.test(l.w.join(' '))).sort((p, q) => (lo(p.date) < lo(q.date) ? 1 : -1)) : []);
      const first = find(act[1]), then = find(act[2]), l = first[0] || then[0];
      if (!l) return a;
      const later = first[0] && then[0] && lo(then[0].date) > lo(l.date) && then[0].full !== l.full ? then[0] : null;
      const tell = (v) => `${showDate(v.date).replace(/\.$/, '')}: ${leans(v) ? `${sentences(v.full)[v.i - 1]} ` : ''}${v.text}`, care = 'Сајт не утврђује кривицу; то чини само правноснажна пресуда.';
      const line = `${tell(l)}${later ? ` Затим, ${tell(later)}` : ''}`, more = {sentence: `${care} ${a.lead ? `${a.lead} ` : ''}Најновија реченица из записа: ${line}`, records: [recordOf(l), ...(later ? [recordOf(later)] : []), ...a.records]};
      // a conviction is answered by the recorded role and the state of the case; one sentence about one count must not stand for all of it
      return Object.assign(a, more, {total: (a.total || a.records.length) + more.records.length - a.records.length}, act[0].test('osudjen') ? {context: `Најновија реченица из записа: ${line}`} : {lead: line, context: a.lead || a.context});
    }
    /* An exact answer about a case that leaves some words of the question aside gets the sentence of the same case that covers them. */
    function beside(I, question, a) {
      const R = read(I, question); if (!R.t.length) return a;
      const c = x.caseList().find((v) => v.id === a.key.case), rows = c ? rank(I, R, [c]) : [], front = a.lead || a.sentence, have = new Set(words(front));
      const own = (set) => R.t.reduce((n, u) => n + hold(u.m, set) * u.idf, 0) / (R.t.reduce((n, u) => n + u.idf, 0) || 1);
      const best = rows.find((r) => !front.includes(r.l.text.slice(0, 60)));
      if (!best || !(best.own > own(have) + 0.12 || R.want.who && !fresh(R, front.replace(c.title, '')) && fresh(R, best.l.text) && best.own > 0.2 || R.want.why && !WHY.test(front) && WHY.test(best.l.text))) return a;
      const rec = recordOf(best.l);
      a.context = `${a.context ? `${a.context.replace(/[.\s]*$/, '')}. ` : ''}Уз то у запису: ${rec.date ? `${rec.date.replace(/\.$/, '')}: ` : ''}${rec.text}`; a.records = [...a.records, rec]; a.total = (a.total || 0) + 1;
      return a;
    }
    /* The same question in the order and with the forms the exact rules know: „Табаковићева" is Табаковић, and
       „ко је пре Весића водио министарство саобраћаја" is „ко је био министар саобраћаја пре Весића". Used only if it gives an exact answer. */
    async function reworded(question, picks) {
      const raw = words(question), tries = [], plain = raw.map((w) => { const m = /^(.{3,}(?:ic|ac|ek|ak))(ev|ov)(a|o|i|e|u|og|om|oj|im|ih)$/.exec(w); return m && x.isName(m[1]) ? m[1] : w; });
      if (plain.join() !== raw.join()) tries.push(plain.join(' '));
      const at = plain.findIndex((w) => /^(pre|posle|nakon)$/.test(w));
      if (at >= 0 && /\b(vodi\w*|celu|drza\w*|bio|bila)\b/.test(plain.join(' '))) {
        const name = []; for (let i = at + 1; i < plain.length && x.isName(plain[i]); i += 1) name.push(plain[i]);
        const rest = plain.filter((w, i) => (i < at || i > at + name.length) && !/^(a|ko|je|na|celu|vodi\w*|drza\w*|bio|bila)$/.test(w)).map((w) => (/^ministarstv/.test(w) ? 'ministar' : w));
        if (name.length && rest.length) tries.push(`ko je bio ${rest.join(' ')} ${plain[at]} ${name.join(' ')}`);
      }
      for (const q of tries) { const a = await x.again(q, picks); if (a.status === 'odgovor') { a.q = question; a.how.unshift(`Питање је прочитано као „${q}"`); return a; } }
      return null;
    }
    const SAY = /^(kaze|kazu|rek[ao]\w*|kaza\w*|izjavi\w*|tvrdi\w*|negira\w*|odgovori\w*|komentarisa\w*|porucio|porucila)$/, SAID = /\b(reka\w*|rekl\w*|izjavi\w*|tvrdi\w*|tvrde|negira\w*|odbaci\w*|odgovori\w*|poruci\w*|navodi|naveo|navela|ocenio|najavi\w*|porica\w*|ospori\w*)\b/;
    /* „Шта је рекао X о Y": the state of the case is no answer; sentences where X says something are. */
    function statement(I, question, a) {
      const raw = words(question); if (!raw.some((w) => SAY.test(w)) || !/^(a )?(sta|kako)\b/.test(raw.join(' '))) return null;
      const f = x.findActors({t: x.start(question, {}).t, picks: {}}, {people: true, others: false})[0]; if (!f) return null;
      const last = f.span[f.span.length - 1].w, R = read(I, raw.filter((w) => !SAY.test(w)).join(' ')), c = x.caseList().find((v) => v.id === a.key.case);
      const rows = rank(I, R, c ? [c] : null).filter((r) => r.cover >= 0.6 && SAID.test(r.l.w.join(' ')) && r.l.w.some((w) => sameWord(last, w)));
      return rows.length ? show(x.start(question, {}), question, rows) : null;
    }
    const STOPPED = (w) => ASK.test(w) || x.STOP.has(w);
    /* „Кога је наследила X" asks who was there before X, „ко је наследио X" who came after. */
    async function inherited(question, picks) {
      const m = /^(?:a )?(ko|koga) je (?:\w+ )??(?:nasledi\w*|zameni\w*|smeni\w*) (.+)$/.exec(words(question).join(' ')); if (!m) return null;
      const all = Object.values((await x.load('funkcije.json')).heads).filter((o) => o.one), typed = m[2].split(' '), names = [...new Set(all.flatMap((o) => o.r.map((v) => v[2])))].filter((n) => typed.every((w) => words(n).some((v) => sameWord(w, v))));
      if (names.length !== 1) return null;
      const name = names[0], heads = all.map((o) => ({o, r: o.r.filter((v) => v[2] === name).sort((p, q) => (lo(p[3] || 0) < lo(q[3] || 0) ? 1 : -1))[0]})).filter((v) => v.r).sort((p, q) => (lo(p.r[3] || 0) < lo(q.r[3] || 0) ? 1 : -1));
      if (!heads.length) return null;
      const a = await x.again(`ko je bio ${heads[0].o.l.replace(', ', ' ')} ${m[1] === 'koga' ? 'pre' : 'posle'} osobe ${name}`, picks);
      return a && a.type === 'funkcija' && a.status === 'odgovor' ? Object.assign(a, {q: question}) : null;
    }
    async function improve(question, picks, a) {
      if (/^(tisina|privatno|predugo|prazno)$/.test(a.type) || a.links.some((l) => l.href === x.VOTING_PAGE.href)) return a;
      const s = x.start(question, picks), chosen = Object.keys(picks || {}).length > 0;
      if (a.type === 'krivica' && a.status === 'odgovor' && a.key.person) return direct(await index(), a);
      if (a.status === 'odgovor' && a.type === 'predmet') { const v = statement(await index(), question, a); if (v) return v; }
      if (a.status === 'odgovor') return a.key.case && /^(predmet|dogadjaji|novac)$/.test(a.type) ? beside(await index(), question, a) : a;
      // these answers already say exactly what is missing or offer the right choice
      if (chosen || /^(samo-ime|nema-podataka)$/.test(a.type) || a.type === 'nejasno' && /^Функцију/.test(a.sentence) || a.status === 'nema' && a.type !== 'predmet') return a;
      if (a.status === 'izbor' && !/^(ko-je|krivica)$/.test(a.type)) return a;
      if (a.type === 'procena' && x.opinionOrPrivate({t: s.t.filter((t) => !/^(zasto|zbog)$/.test(t.w))})) return a;
      // „које медије је финансирао Ниш 2020": the same question as „колико је новца Ниш дао медијима 2020"
      const said = s.t.map((t) => t.w), year = said.find((w) => /^20\d\d$/.test(w)), towns = new Set(x.D().places.flatMap((p) => words(String(p[1]).replace(/^Градска општина /, '').replace(/\(.*/, '')))), town = s.t.filter((t) => t.w === 'nis' || t.w.length > 2 && [...towns].some((w) => sameWord(t.w, w)) && !/^grad/.test(t.w));
      if (/^(nerazumljivo|nejasno|pregled)$/.test(a.type) && town.length && town.length < 3 && said.some((w) => /^(medij|konkurs|televizij|portal)/.test(w)) && said.some((w) => /^(su)?finansir|^podrz|^plac|^dodel|^da(o|la|je)$/.test(w))) { const v = await x.again(`koliko je novca ${town.map((t) => t.raw).join(' ')} dao medijima${year ? ` ${year}` : ''}`, picks); if (v.status === 'odgovor' && words(v.sentence).some((w) => sameWord(town[0].w, w))) return Object.assign(v, {q: question}); }
      const I = await index(), then = await inherited(question, picks) || await reworded(question, picks) || await atThatTime(I, question, picks);
      if (then) return then;
      const R = read(I, question); if (!R.t.length) return a;
      // „Петар Весић": a first name and a surname that no person on record has together are somebody else
      const t = x.start(question, {}).t, spans = x.findActors({t, picks: {}}, {people: true, others: false}), at = (w) => spans.find((f) => f.span.some((v) => v === w));
      if (t.some((w, i) => i && x.isName(w.w) && x.isName(t[i - 1].w) && !STOPPED(w.w) && !STOPPED(t[i - 1].w) && (!at(w) || at(w) !== at(t[i - 1])) && !I.lines.some((l) => l.w.some((v, k) => k && sameWord(w.w, v) && sameWord(t[i - 1].w, l.w[k - 1]))))) return a;
      const sure = a.key && a.key.case && x.caseList().find((c) => c.id === a.key.case);
      let rows = rank(I, R, sure ? [sure] : null); if (!rows.length) return a;
      const facts = R.t.filter((u) => u.known && !u.name && u.idf > 1);      // the person alone is not what was asked
      if (facts.length) rows = rows.filter((r) => facts.some((u) => hold(u.m, r.l.whole) >= 0.65 || hold(u.m, r.l.f.title) >= 0.65)); if (!rows.length) return a;
      // a sentence about somebody else is not near: the person in the question must stand in the sentence, its event or the title
      const people = R.t.filter((u) => u.name && !x.isPlace(u.w) && t.some((v) => v.w === u.w && at(v)));
      rows = rows.filter((r) => people.every((u) => hold(u.m, r.l.whole) >= 0.75 || hold(u.m, r.l.f.title) >= 0.75)); if (!rows.length) return a;
      if (R.want.why) { const near1 = (l) => { const at = l.w.findIndex((w) => /^(zbog|jer|usled|zato|nakon|sumnj\w*|teret\w*|obrazloz\w*|objasnj\w*|razlog\w*)$/.test(w)); if (/\b(obrazloz|objasnj|razlog)/.test(l.w.join(' ')) && R.t.some((u) => !u.name && hold(u.m, l.whole) >= 0.75)) return true; return at >= 0 && R.t.some((u) => !u.name && !I.files.some((f) => f === l.f && hold(u.m, f.title) === 1) && l.w.some((w, i) => u.m.has(w) && Math.abs(i - at) < 11)) || at >= 0 && R.t.every((u) => u.name || hold(u.m, l.f.title) === 1 && a.type !== 'procena'); };
        const because = rows.filter((r) => near1(r.l) && r.score > rows[0].score * 0.6); if (!because.length) return a; rows = [...because, ...rows.filter((r) => !because.includes(r))]; }
      const top = rows[0], anchor = !!sure || top.hits.some((u) => u.known && u.df && u.df <= 14), rival = rows.find((r) => r.l.f !== top.l.f), alone = !rival || rival.score < top.score * 0.85;
      const personal = (u) => u.name || [...u.m].some(([v, n]) => n >= 0.75 && x.isName(v)), rest = R.t.filter((u) => !personal(u) && !ACT.some(([re]) => re.test(u.w)));
      if (a.status === 'izbor' && !rest.some((u) => u.known && hold(u.m, top.l.set) >= 0.7)) return a;      // a name that several people share stays a choice
      const strange = R.t.some((u) => !u.known && u.idf > 2), enough = top.cover >= (strange ? 0.8 : 0.62) && anchor && top.own >= (alone ? 0.15 : 0.3) && (R.t.length > 1 || a.status !== 'izbor') && !(R.t.length === 1 && personal(R.t[0]));
      if (process_debug) process_debug({q: question, top: top.cover.toFixed(2), own: top.own.toFixed(2), anchor, rival: rival && (rival.score / top.score).toFixed(2), t: R.t.map((u) => `${u.w}:${u.df}:${u.idf.toFixed(1)}`).join(' ')});
      if (enough && !(rival && rival.score >= top.score * 0.985 && rival.own < 0.6)) return show(s, question, rows);
      if (a.status === 'izbor' || a.status === 'pregled' && a.key && (a.key.case || a.key.person)) return a;
      return (top.cover >= 0.45 && anchor && unsure(s, R, rows, a)) || a;
    }
    /* ---------- the next question about the same thing ----------
       „кад?", „ко још?", „а ко га је заменио?": a question that names nothing of its own keeps the subject of the one before it.
       Returns the whole question, which is then shown and answered like any other, or '' when the question stands on its own. */
    const LEAD = /^(a |i |e )?(da li (je|su) |jel (je )?|je li |dal je |ko je |ko su |sta je |koliko je |koliko su |koliko |zasto je |zasto su |kad je |kada je |gde je |kome je |za koliko (je|su) )/;
    async function carry(question, prev) {
      if (!prev || !prev.q || !prev.key) return '';
      const raw = words(question), text = raw.join(' ').replace(/^(a|i|e|pa) /, ''), key = prev.key;
      if (!raw.length || raw.length > 7) return '';
      const office = key.office && x.offices().find((o) => o.key === key.office), names = key.names || [], last = names[names.length - 1];
      const person = key.person && x.entities().find((e) => e.id === key.person), id = key.case || (key.cases || [])[0], c = id && x.caseList().find((v) => v.id === id);
      const label = office && office.label.replace(', ', ' '), quote = c && `„${c.title}"`;
      const before = words(prev.q).join(' ').replace(/^(a|i|e|pa) /, ''), after = /\b(zameni\w*|nasledi\w*|smeni\w*|dos(ao|la) (posle|umesto|iza)|je (posle|nakon))\b/.test(text) && raw.every((w) => ASK.test(w) || /^(zameni|nasledi|smeni|dosao|dosla|posle|nakon|umesto|iza|njega|nje|postao|postala)/.test(w));
      if (after && (office && last || person)) { const back = /^(koga|kog)\b/.test(text); return office && last ? `Ко је био ${label} ${back ? 'пре' : 'после'} особе ${back ? names[0] : last}?` : `${back ? 'Кога' : 'Ко'} је ${back ? 'заменио' : 'наследио'} ${person.name}?`; }
      if (/^(ko|koga|kog) (je |su |sve )?(jos|sve)( \w+)?$/.test(text) || /^(ko|koga) (je )?jos /.test(text) && raw.length < 5) return c ? (/\buhapsen/.test(`${text} ${before}`) ? `Ко је ухапшен ${quote}` : `Ко је све учесник: ${quote}`) : '';
      // a word alone asks the previous question in another way: „кад?", „зашто?", „за колико?"
      if (/^(kad|kada|kad to|kad je to bilo|zasto|zbog cega|gde|kako|za koliko|koliko|od kad|otkad)$/.test(text)) {
        const rest = before.replace(LEAD, ''), only = rest === before ? '' : rest;
        const head = {kada: 'kad', 'kad to': 'kad', 'kad je to bilo': 'kad', 'zbog cega': 'zasto'}[text] || text;
        if (office && last && /^(kad|od kad|otkad)$/.test(head)) return `Од кад је ${last} ${label}?`;
        if (person && c && only && /\b(uhaps|osud|optuz|pritvor|ubij|smenj|podne|sankcij)/.test(only)) return `${head} je ${only}`;
        return only && only.split(' ').some((w) => !ASK.test(w)) ? `${head} je ${only}` : c ? `${head} ${quote}` : person ? `${head} ${person.name}` : '';
      }
      // otherwise: its own words must be only an act or an ordinary word, never a name, a place, an office or a case
      const own = raw.filter((w) => !ASK.test(w)), t = x.start(question, {}).t;
      if (!own.length || own.length > 4 || own.every((w) => /^(pre|posle|nakon)$/.test(w)) || own.some((w) => (x.isPlace(w) && !/^gradi/.test(w)) || x.isTitle(w) || (x.isName(w) && !/^(kriv\w*|sud\w*)$/.test(w))) || t.some((w) => /^\d/.test(w.w))) return '';
      if (x.findActors({t, picks: {}}, {people: true, others: true}).length) return '';
      const other = x.clearCase(t.filter((w) => own.includes(w.w))); if (other && other.full && own.some((w) => !/^gradi/.test(w) && x.caseList().some((v) => v !== c && [...v.proper].some((u) => sameWord(w, u))))) return '';      // „а рафали?" names a case
      // „ко је тужио Б92 због вакцина": a word that the record knows, but not in this case, opens another subject
      const I = await index(), file = c && I.files.find((f) => f.c === c), known = own.filter((w) => !ACT.some(([re]) => re.test(w)) && !/^(tuzil\w*|vlasni\w*|direktor\w*|sledec\w*|naredn\w*|rocist\w*|sudjenj\w*|poznat\w*|nepoznat\w*|stet\w*|kazn\w*|cen[aeu])$/.test(w)).map((w) => ({w, m: meaning(I, w)})).filter((u) => u.m.size);
      if (known.some((u) => !file || !hold(u.m, file.all)) || own.length > 2 && known.filter((u) => hold(u.m, file.title) < 0.75).length > 2) return '';
      const plain = question.trim().replace(/[?!.]+$/, '').replace(/^(a|и|а|i|e|па|pa)\s+/i, '').replace(/(?<![\p{L}])(njega|nje|njemu|on|ona|ga|mu|joj|њега|ње|њему|он|она|га|му|јој|za to|za njega|za nju|za nje)(?![\p{L}])\s*/giu, '').trim();
      const step = own.every((w) => ACT.some(([re]) => re.test(w))) , of = person ? person.name : last;
      if (of && (step || /\b(on|ona|njega|nje|mu|joj|ga)\b/.test(raw.join(' '))) ) return `${plain} ${of}`;
      return c ? `${plain} ${quote}` : of ? `${plain} ${of}` : '';
    }
    let process_debug = typeof process !== 'undefined' && process.env && process.env.PITAJ_DEBUG ? (o) => console.log('   ·', JSON.stringify(o)) : null;
    return {improve, carry, index, sentences, read, rank, hold, fresh, recordOf};
  };
});
