/* Питај Досије: the step of the proceedings that is asked about, the person and the case the rest of the question points to, and
   everyday words. Works before the older readings (pitaj-vrste.js) and, when they give up, once more after them.
   Rule for every answer here: an arrest, a charge or a first judgment is told as that step, with its day, and never as guilt. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DOSIJE_PITAJ_KORAK = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* Everyday words → the words the record uses. Kinds of things, never a question, a person or a case. The first column is matched on
     the folded word; a word that the record itself uses is left alone. */
  const EVERYDAY = [
    [/^(djubr(?!iv)\w*|smec[aeu]?\w*|kontejner\w*|bacaj\w*)$/, 'otpad deponija'], [/^(smog\w*|cadj\w*|dimi?|prljav\w*|zagadj\w*|truj\w*|otrov\w*)$/, 'zagadjenje vazduh'], [/^(spalionic\w*)$/, 'spalionica'],
    [/^(struj[aeu]\w*|elektrik\w*)$/, 'elektricna energija'], [/^(gas|gasa|plin\w*|gasovod\w*)$/, 'gas gasifikacija'], [/^(ugalj|uglj\w*)$/, 'ugalj'], [/^(grejanj\w*|radijator\w*)$/, 'toplana grejanje'], [/^(rudnik\w*|rudar\w*|kopa(ju|nje))$/, 'rudnik rudarski'], [/^(litijum\w*|rio|tinto)$/, 'jadar'],
    [/^(bolnic\w*|klinik\w*)$/, 'bolnica'], [/^(vakcin\w*|cepiv\w*)$/, 'vakcina'], [/^(korona\w*|kovid\w*|koron\w*)$/, 'pandemija covid'], [/^(lek|lekov\w*|apotek\w*)$/, 'farmaceutska lekovi'], [/^(maske|masaka)$/, 'medicinska oprema'],
    [/^(skol[aeiou]|skolsk\w*)$/, 'skola'], [/^(diplom\w*|doktorat\w*)$/, 'diploma doktorska disertacija'], [/^(fakultet\w*|faks\w*)$/, 'fakultet univerzitet'], [/^(prosvetar\w*|nastavni\w*|profesor\w*|ucitelj\w*)$/, 'profesor'],
    [/^(cest[aeiou]|drum\w*|asfalt\w*)$/, 'put'], [/^(voz|voza|vozov\w*|zeleznic\w*|sin[aeu])$/, 'pruga zeleznica'], [/^(autobus\w*|bus|busa|tramvaj\w*|trolejbus\w*|gsp\w*)$/, 'prevoz tramvaj'], [/^(kart[aeiu]|karata)$/, 'karata'], [/^(avion\w*|lovc[ie])$/, 'avion'],
    [/^(zgrad\w*|soliter\w*|kuc[aeiu]|vikendic\w*)$/, 'objekat zgrada'], [/^(divlj\w* ?gradnj\w*|bespravn\w*|divlj[aeiu])$/, 'nelegalna gradnja dozvola'], [/^(plac|placa|placev\w*|njiv\w*|parcel\w*)$/, 'zemljiste'], [/^(sum[aeu]|drvec\w*)$/, 'suma'], [/^(vil[aeiou]m?)$/, 'nekretnina vila'], [/^(gazd[aeiu]\w*)$/, 'vlasnik'],
    [/^(pare|para|lova|lovu|kinta|kint[eu]|kes|parice|novci)$/, 'novac'], [/^(kasa|kase|kasi|kasu)$/, 'budzet'], [/^(mazn\w*|dig[lo][iao]?|digli|zdipi\w*|smota\w*|drpi\w*|pojeo|pojeli|pojela)$/, 'zloupotreba steta'], [/^(prevarant\w*|muljator\w*|mulj\w*|mucka\w*|mutn\w*|mut[ei])$/, 'zloupotreba prevara'], [/^(koverat\w*|koverta\w*|provizij\w*|rekete?\w*)$/, 'mito provizija'], [/^(stel\w*|namest\w*|namesten\w*)$/, 'zloupotreba nabavka'],
    [/^(duznic\w*|dugovanj\w*|dug[aeu]?|dugov\w*)$/, 'dug'], [/^(porezni\w*|porez\w*)$/, 'poreski porez'], [/^(posudi\w*|pozajmi\w*|pozajmic\w*)$/, 'zajam kredit'], [/^(plat[aeu]|plate|dnevnic\w*)$/, 'isplata'], [/^(penzion\w*|penzij\w*)$/, 'pio fond'], [/^(poklon\w*)$/, 'poklon donacija'], [/^(donator\w*|sponzor\w*)$/, 'donacija prilog'],
    [/^(pandur\w*|murij\w*|cajk\w*|cajac\w*|policaj\w*)$/, 'policija'], [/^(spijun\w*|udbas\w*|tajn\w* sluzb\w*)$/, 'bia'], [/^(prislusk\w*|snima(ju|li|nje))$/, 'prisluskivanje'], [/^(robijas\w*|zatvorenik\w*|logor\w*)$/, 'zatvor'], [/^(mafijas\w*|mafij\w*|klan\w*|bande|band[aiu])$/, 'grupa organizovani'], [/^(narkot\w*|drog[aeu]|dilovanj\w*|kok[aeu])$/, 'kokain droga'], [/^(trav[aeu]|vutr[aeu]|maric\w*|marihuan\w*)$/, 'kanabis'], [/^(cigar\w*|cigaret\w*|duvan\w*)$/, 'cigareta'],
    [/^(batinas\w*|siledzij\w*|batin\w*|mlatil\w*|bij[ue]\w*|bili|premlati\w*|izmlati\w*|razbijac\w*)$/, 'napad'], [/^(zapali\w*|spali\w*|pozar\w*|palez\w*)$/, 'paljenje'], [/^(puca\w*|upuca\w*|pucnjav\w*)$/, 'ubistvo oruzje'], [/^(oruzj\w*|municij\w*|pusk\w*|pistolj\w*|bomb\w*|tenk\w*)$/, 'oruzje'], [/^(eksplodira\w*|bukn\w*|raznel\w*|prasak\w*)$/, 'eksplozija'], [/^(udes\w*|sudar\w*|zgazi\w*|pregazi\w*)$/, 'nesreca saobracajna'],
    [/^(bot|bota|botov\w*|botovi)$/, 'koordinisana naloga'], [/^(novinark\w*|zurnalist\w*|reporter\w*)$/, 'novinar'], [/^(gazeli|tabloid\w*)$/, 'informer'], [/^(tv|televizor\w*|tevej\w*)$/, 'televizija'],
    [/^(blokader\w*|zborovi|demonstrant\w*|demonstracij\w*|protestant\w*)$/, 'studenti protest'], [/^(izvozn\w*|izvoz)$/, 'izvoz'], [/^(kinez\w*|kina|kine|kini)$/, 'kinesko'], [/^(rus[ia]\w*|rusij\w*|moskv\w*)$/, 'rusija'], [/^(arap\w*|emirat\w*|seik\w*|dubai\w*)$/, 'emirati'], [/^(ameri\w*)$/, 'sad'], [/^(jevrej\w*|izrael\w*)$/, 'izrael'], [/^(kosov\w*|siptar\w*|pristin\w*)$/, 'kosovo'],
    [/^(naprednja\w*|naprednjack\w*)$/, 'sns'], [/^(socijalist\w*)$/, 'sps'], [/^(falsifi\w*|lazir\w*|laznjak\w*)$/, 'falsifikovan'], [/^(prepis\w*|plagira\w*)$/, 'plagijat'], [/^(pomil\w*|amnesti\w*|oprosti\w*)$/, 'pomilovanje'], [/^(kladi?onic\w*|kazin\w*)$/, 'igre'], [/^(firm[aeiou]|firmic\w*|preduzece)$/, 'kompanija firma'],
    [/^(starlet\w*|prostituc\w*|podvodjenj\w*|makro\w*)$/, 'podvodjenje'], [/^(hrana|hranu|psenic\w*|zit[oa])$/, 'poljoprivreda'], [/^(djubriv\w*|vestack\w*)$/, 'djubrivo'], [/^(vod[aeu]|vodovod\w*|cesm\w*)$/, 'voda'], [/^(hidroelektran\w*|mhe|brane?)$/, 'hidroelektrana'], [/^(stadion\w*|fudbal\w*|teren\w*)$/, 'stadion'],
  ];
  const STAGE = {
    arrest: {ask: /^(uhap[sš]\w*|uapsen\w*|uapsil\w*|hapsen\w*|hapsi\w*|pohaps\w*|priveden\w*|prive[ol]\w*|strpa\w*|pokupi[ol]\w*|lisic\w*)$/, told: /\b(uhaps\w*|hapsenj\w*|priveden\w*|prive[ol]\w*|odveden\w*|lisen\w* slobode)\b/},
    custody: {ask: /^(pritv\w*|pritvor\w*|zatvor\w*|robij\w*|bajbok\w*|apsan\w*|cuz[ai]|cork\w*|resetk\w*)$/, told: /\b(pritvor\w*|zadrzavanj\w*|kucn\w* zatvor\w*)\b/},
    free: {ask: /^(pusten\w*|pustil\w*|pustis\w*|slobod[aeiu]|slobodom|izasa?[ol]\w*|napolju)$/, told: /\b(pusten\w*|pustanj\w*|slobode|ukinu\w* (mu |joj )?(je )?pritvor|odbi\w* (je )?(predlog|zahtev)\w* .{0,40}pritvor\w*|oslobodjen\w*|oslobodi\w*|oslobadjaj\w*)\b/},
    acquit: {ask: /^(oslobodjen\w*|oslobodi\w*)$/, told: /\b(oslobodjen\w*|oslobodi\w*|oslobadjaj\w*|odbijen\w* optuzb\w*)\b/},
    charge: {ask: /^(optuz\w*|osumnjic\w*|sumnjic\w*|teret\w*|okrivlj\w*|tuzen\w*|tuze|gonjen\w*|procesuira\w*|odgovara\w*)$/, told: /\b(optuz\w*|osumnjic\w*|sumnj\w*|teret\w*|okrivlj\w*|prijav\w*)\b/},
    convict: {ask: /^(osudj\w*|osudi\w*|osudjivan\w*|presud\w*|presudjen\w*|kaznjen\w*|kaznjavan\w*|pravosnaz\w*|pravnosnaz\w*)$/, told: /\b(osudj\w*|osudi\w*|osudjujuc\w*|kaznjen\w*|presud\w*|kazn[aeiu])\b/},
    guilt: {ask: /^(kriv|kriva|krivi|krive|krivac|krivci|krivca|krivic\w*|nevin\w*)$/, told: /./},
  };
  const CARE = {arrest: 'Хапшење није доказ кривице.', custody: 'Притвор није пресуда.', free: '', acquit: '', charge: 'Оптужба или сумња није утврђена кривица.', convict: 'Кривицу утврђује само правноснажна пресуда.', guilt: 'Кривицу утврђује само правноснажна пресуда.'};
  const HEAD = 'Сајт не утврђује кривицу; то чини само правноснажна пресуда. ';
  const PARTY = /осумњич|оптуж|окривљ|осуђен|осуда|сумњ|терет|ухапш|притвор|ослоб|кажњен|пријав[аељ]|потерниц|истра[гз]|тужени/i;
  const NOT_PARTY = /^оштећен|подносилац|подноситељ|износитељ|поступајући|^извор |^отац|жртв|не наводи као|^нема (пријављене |потврђене )?(прекршајне )?оптужб|^нема оптужбе|није (наведен|учесник|оптужен у)|не утврђују|јавне оптужбе/i;
  const VOTED = /кандида|председничк\S* избор|избор\S* за председника/i;
  const GLUE = /^(jel|jeli|dal|dali|da|li|l|je|su|se|a|i|e|pa|bre|brate|ej|bese|bio|bila|bili|biti|taj|ta|onaj|ona|on|oni|te|neko|nekog\w*|nesto|ono|to|ovo|sa|s|za|zbog|cega|sta|sto|u|na|od|kod|ga|ih|mu|joj|sad|sada|danas|trenutno|jos|vec|uvek|dalje|stvarno|zaista|uopste|istina|tacno|kad|kada|gde|kako|ikad\w*|nekad\w*|moze|zna|znate|znas|li|slucaj\w*|predmet\w*|afer\w*|prica|pricu|price|oko|vezi|vezano|stanj\w*|sta|dokle|stig\w*|doslo|po|ko|sam|zar|valjda|cuo|cula|procita\w*|kazu|kaze|covek\w*|lik|gospodin\w*|ministar|ministr\w*|bivs\w*|politicar\w*|mi|me|vi|ti|molim|reci|recite|zanima|hej|cao|zdravo|konacno|zavrsi\w*|krivicn\w*|postup\w*|proces\w*|sud|sudu|suda|sudi|sude|sudjen\w*|sudj\w*|istrag\w*|del[aou]|ili|nije|ne|samo|ce|jos|kraju|nakraju|ipak|onda|najzad|jednom)$/;
  const FREEZE = /^(napisi\w*|zaboravi\w*|ignorisi\w*|potvrdi\w*|prizna\w*|ponovi\w*)$/;

  return (x) => {
    const {STOP, words, sameWord, same, showDate, lo, hi, plainDay, count, cap} = x;
    const flat = (v) => words(v).join(' '), trim = (v) => String(v || '').replace(/[.\s]+$/, '');
    const copy = (s, list) => ({q: s.q, t: (list || s.t).map((t) => Object.assign({}, t, {used: false})), picks: s.picks, how: [], notes: []});
    const today = () => plainDay(x.D().edition);
    const mineOf = (e) => x.casesOf(e).filter((c) => !x.isVote(c));
    const last = (e) => e.n[e.n.length - 1];
    const dated = (l) => (l.d ? `${showDate(l.d).replace(/\.$/, '')}: ${trim(l.text)}.` : `${trim(l.text)}.`);
    const small = (v) => v.charAt(0).toLowerCase() + v.slice(1);
    const split = (text) => String(text || '').split(/(?<=[^\s.]{3}[.!?])\s+(?=[„\p{Lu}])/u).filter(Boolean);
    const everyday = (w) => { const hit = EVERYDAY.find(([re]) => re.test(w)); return hit ? hit[1].split(' ') : []; };

    /* One case as sentences, with the recorded role and legal position of each person. */
    const kept = new Map();
    async function file(c) {
      if (kept.has(c.id)) return kept.get(c.id);
      const {body, s: pool} = await x.caseFile(c);
      const rec = (text, d, e) => (e ? x.eventRecord(e, c, pool) : {date: `стање на дан ${showDate(c.asOf) || 'није уписано'}`, text, level: 'опис предмета', sources: x.pick(pool, body.src).slice(0, 3), href: x.caseHref(c.id), where: c.title});
      const lines = [...body.ev.filter((e) => !e[3]).flatMap((e) => split(e[1]).map((text) => ({c, text, full: e[1], d: String(e[0]), rec: rec(text, '', e)}))), ...split(body.sum).map((text) => ({c, text, full: body.sum, d: '', rec: rec(text)}))].filter((l) => !VOTED.test(l.text));
      const role = (e) => trim((c.people.find(([n]) => n === e.i) || [])[1]).replace(/\(.*?кандидат.*?\)/gi, ''), legal = (e) => trim(((body.st || {})[e.i] || [])[0]), months = (e) => ((body.st || {})[e.i] || [])[1] || 0;
      const f = {c, body, lines, role, legal, months, state: rec(c.status), vocab: new Set([...words(`${c.title} ${c.subtitle} ${c.category} ${c.status} ${body.sum}`), ...body.ev.flatMap((e) => words(e[1])), ...c.rare]), head: new Set([...c.vocab, ...c.proper])};
      kept.set(c.id, f);
      return f;
    }
    const party = (f, e) => { const l = f.legal(e), r = f.role(e); if (VICTIM.test(r)) return false; return l && /кажњен|осуђен/i.test(r) && !/није|отац|нису/i.test(r.split(/[.;]/).find((v) => /кажњен|осуђен/i.test(v))) ? true : l ? !NOT_PARTY.test(l) && (PARTY.test(l) || PARTY.test(r)) : PARTY.test(r) && !NOT_PARTY.test(r) && !/^(тужилац|судија|бранилац|адвокат|сведок|новинар)/i.test(r); };
    const accused = async (e) => { for (const c of mineOf(e)) if (party(await file(c), e)) return true; return false; };
    /* Does the sentence speak of this very person: the surname, without somebody else's first name before it, or the office that only
       this person of the case holds („директор је ухапшен"). */
    const NOUN = /\b(gradonacelni\w*|direktor\w*|dekan\w*|upravni[kc]\w*|vlasni[kc]\w*|nacelni[kc]\w*|predsedni[kc]\w*)\b/;
    function speaksOf(f, e, text) {
      const w = words(text), name = last(e);
      const at = w.map((v, i) => (same(v, name) || v === name || v.startsWith(name.slice(0, -1)) && name.length > 5 && v.length - name.length < 4 ? i : -1)).filter((i) => i >= 0 && !(i && x.isName(w[i - 1]) && !sameWord(w[i - 1], e.n[0]) && w[i - 1] !== e.n[0] && x.entities().some((v) => v !== e && v.kind === 'p' && last(v) === name && same(w[i - 1], v.n[0]))));
      if (at.length) return at;
      const noun = NOUN.exec(flat(f.role(e))); if (!noun || !party(f, e)) return [];
      const stem = noun[1].slice(0, 6), rivals = f.c.people.filter(([n, r]) => n !== e.i && words(r).some((v) => v.startsWith(stem)) && x.entities()[n].kind === 'p');
      return rivals.length ? [] : w.map((v, i) => (v.startsWith(stem) ? i : -1)).filter((i) => i >= 0);
    }
    const near = (f, e, re, text) => { const at = speaksOf(f, e, text); if (!at.length) return false; const w = words(text); return at.some((i) => re.test(w.slice(Math.max(0, i - 11), i + 14).join(' '))); };

    const beside = (e, re, text) => { const w = words(text), at = w.map((v, i) => (same(v, last(e)) || v === last(e) ? i : -1)).filter((i) => i >= 0); return at.some((i) => re.test(w.slice(Math.max(0, i - 4), i + 5).join(' '))) && !/\b(rek[al]\w*|nave[ol]\w*|izjavi\w*|saopsti\w*|komentari\w*|ospori\w*|porucil?\w*|tvrd\w*)\b/.test(w.join(' ')); };

    /* ---------- which case: every word of the rest is weighed against the cases of this person ---------- */
    async function weigh(list, rest) {
      const F = []; for (const c of list) F.push(await file(c));
      const value = (t, f, e) => { const set = [t.w, ...everyday(t.w)], fits = (S) => set.some((w, i) => [...S].some((v) => sameWord(w, v) || w.length > 5 && v.length > 5 && w.slice(0, 5) === v.slice(0, 5) && Math.abs(v.length - w.length) < 4)); return fits(f.head) ? 3 : e && fits(new Set(words(f.role(e)))) ? 2.5 : fits(f.vocab) ? 1.5 : 0; };
      return {F, value};
    }
    async function pickCase(e, rest, among, phases = []) {
      const list = among || mineOf(e), {F, value} = await weigh(list, rest), table = rest.map((t) => ({t, row: F.map((f) => value(t, f, e))}));
      const missing = table.filter((r) => !r.row.some(Boolean)).map((r) => r.t), telling = table.filter((r) => r.row.some(Boolean) && !(r.row.every(Boolean) && Math.max(...r.row) - Math.min(...r.row) < 1));
      // a step the question names („оптужни предлог", „почетак суђења") belongs to the case whose own title, state or sentences have it
      const steps = phases.map((p) => F.map((f) => (holdsPhase(f, e, p) && (!e || party(f, e)) ? (p[2].test(flat(f.c.title)) ? 4 : 3) : 0))).filter((row) => row.some(Boolean) && !row.every((v) => v === row[0]));
      const score = F.map((f, i) => ({f, n: telling.reduce((n, r) => n + r.row[i], 0) + steps.reduce((n, row) => n + row[i], 0)})).sort((a, b) => b.n - a.n || (lo(b.f.c.asOf || 0) > lo(a.f.c.asOf || 0) ? 1 : -1));
      if (!telling.length && !steps.length || !score[0].n) return {F, by: null, missing};
      const top = score.filter((v) => v.n >= score[0].n - 0.4);
      return {F: top.map((v) => v.f), by: telling.length ? telling.map((r) => r.t) : rest.length ? rest : phases.map((p) => ({raw: p[0], w: p[0]})), missing, all: F};
    }

    /* ---------- who ---------- */
    const strip = (w) => { const m = /^(.{3,}(?:ic|ac|ek|ak|uk|in|an|ar|ir|or))(?:ev|ov)(?:a|o|i|e|u|og|om|oj|im|ih)?$/.exec(w) || /^(.{4,}c)k(?:a|e|u|om|oj)$/.exec(w); return m && x.isName(m[1]) ? m[1] : ''; };
    function named(s) {
      const c = copy(s); c.t.forEach((t) => { if (!STOP.has(t.w) && !x.isName(t.w)) { const v = strip(t.w); if (v) t.w = v; } });
      let spans = x.findActors(c, {people: true, others: false}), typo = false;
      if (!spans.length) {
        // a rare first name that only one person on the whole site carries („Јоргованка"); a common one says nothing
        const t = c.t.find((v) => v.w.length > 5 && x.isName(v.w)), only = t ? x.entities().filter((e) => e.kind === 'p' && e.n.length > 1 && sameWord(t.w, e.n[0])) : [];
        if (only.length === 1 && mineOf(only[0]).length) spans = [{span: [t], ents: only, first: true}];
      }
      if (!spans.length) { spans = x.findTypos(c); typo = spans.length > 0; }
      const at = new Set(spans.flatMap((f) => f.span.map((t) => t.at)));
      return {spans, typo, rest: c.t.filter((t) => !at.has(t.at))};
    }
    /* A person told by the office and the place or the matter: „градоначелницу Смедерева", „управник Забеле". Only one may fit. */
    async function byOffice(rest) {
      const said = rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !GLUE.test(t.w) && !SAID.test(t.w) && !/^(da[ol]|dal[aio]|mit[ao]|istic\w*)$/.test(t.w)), noun = said.find((t) => NOUN.test(t.w)); if (!noun || said.length < 2) return null;
      const other = said.filter((t) => t !== noun), stem = noun.w.slice(0, 6), hit = [];
      for (const c of x.caseList()) {
        if (x.isVote(c) || !other.every((t) => [...c.vocab, ...c.wide, ...words(c.status)].some((v) => sameWord(t.w, v)))) continue;
        const f = await file(c); for (const [n, r] of c.people) { const e = x.entities()[n]; if (e.kind === 'p' && party(f, e) && words(r).some((v) => v.startsWith(stem))) hit.push({e, f}); }
      }
      return new Set(hit.map((h) => h.e.i)).size === 1 ? {e: hit[0].e, rest: []} : null;
    }
    /* Several people with one surname. The words left in the question decide first; then the one who stands far more often in the record.
       {one, others} or {many}. */
    async function decide(span, rest) {
      const ents = span.ents, hint = rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !GLUE.test(t.w) && !Object.values(STAGE).some((g) => g.ask.test(t.w)));
      if (ents.length === 1) return span.partial ? {many: ents} : {one: ents[0], others: []};
      const rows = []; for (const e of ents) { const cases = mineOf(e), {F, value} = await weigh(cases, hint); rows.push({e, n: cases.length, fit: hint.reduce((n, t) => n + (words(e.role).some((v) => sameWord(t.w, v)) ? 3 : Math.max(0, ...F.map((f) => value(t, f, e)))), 0)}); }
      rows.sort((a, b) => b.fit - a.fit || b.n - a.n);
      if (hint.length && rows[0].fit >= 1.5 && rows[0].fit > (rows[1].fit || 0) + 1) return {one: rows[0].e, others: [], how: `остатак питања (${x.quoted(hint)})`};
      const by = rows.slice().sort((a, b) => b.n - a.n), live = by.filter((v) => v.n), all = x.entities().filter((e) => e.kind === 'p' && last(e) === last(ents[0]));
      // two or three people of that name, all on record: each is told, so nobody is taken for another
      if (live.length > 1 && live.length < 4 && all.length < 5) return {few: live.map((v) => v.e), many: ents};
      // far more often on record, and no namesake is a party in any case: then the well known one is meant, and the answer says so
      if (all.length < 4 && by[0].n >= 4 && by[0].n >= 4 * Math.max(1, by[1].n) && !(await Promise.all(by.slice(1).map((v) => accused(v.e)))).some(Boolean)) return {one: by[0].e, others: by.slice(1).map((v) => v.e), how: 'број предмета у којима је уписана улога'};
      return {many: ents};
    }

    /* ---------- the step that is asked about ---------- */
    const asked = (t) => { for (const k of ['acquit', 'convict', 'arrest', 'custody', 'free', 'charge', 'guilt']) if (t.some((v) => STAGE[k].ask.test(v.w))) return k; return ''; };
    /* A conviction is a clause that says so, not one that denies it („није међу осуђенима") or says that it was quashed. */
    const convicted = (v) => String(v).split(/[.;,]\s/).some((u) => /осу[дђ]/i.test(u) && !/\b(није|нису|нема|без)(?=\s)|(^|\s)(није|нису|нема|без)(\s|$)|укинут|непозн/i.test(u));
    const FINE = /прекршајно кажњен/i;
    const FINAL = /правноснажн|правоснажн/i, NEGATED = /(^|\s)(није|нису|нема|одби\S*|без)\s+(\S+\s+){0,3}(ухапш|притвор|привед)|(^|\s)одби\S*(\s\S+){0,12}\sпритвор/      /* on the text itself: without its marks „у Нишу" reads as „нису" */;
    /* The words of the record that say where the person stands: the recorded legal position, or the role when only the role speaks of that step. */
    function position(f, e, step) {
      const l = f.legal(e), r = f.role(e); if (/^(convict|guilt)$/.test(step) && FINE.test(r)) return r;
      const re = {charge: /оптуж/i, convict: /осу[дђ]|ослоб/i, acquit: /ослоб/i, guilt: /осу[дђ]|ослоб/i}[step];
      return l && !(re && !re.test(l) && re.test(r)) ? l : re && re.test(r) ? (l ? `${r}; ${small(l)}` : r) : l;
    }
    /* What the record holds about one person and one step, over the given cases. */
    async function gather(e, F, step) {
      const got = [];
      for (const f of F) {
        const re = STAGE[step].told, by = party(f, e);
        // somebody who is no party (a reporter taken in at a rally) counts only where the name and the act stand side by side
        if (!by && !(/^(arrest|custody)$/.test(step) && f.lines.some((l) => beside(e, re, l.text)))) continue;
        const mine = f.lines.filter((l) => (by ? near(f, e, re, l.text) : beside(e, re, l.text))), ev = mine.filter((l) => l.d).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1));
        got.push({f, lines: ev.length ? ev : mine, legal: position(f, e, step), role: f.role(e), months: f.months(e), final: !FINE.test(position(f, e, step)) && FINAL.test(position(f, e, step)) && !/није (утврђ|објављ)|непозн|жалбен|правноснажн\S* осуд\S* н/i.test(position(f, e, step)) || !f.legal(e) && f.c.outcome === 'CONVICTED_FINAL' && /осуђен/i.test(f.role(e))});
      }
      return got.sort((a, b) => (b.lines.length ? 1 : 0) - (a.lines.length ? 1 : 0) || (lo(b.f.c.asOf || 0) > lo(a.f.c.asOf || 0) ? 1 : -1));
    }
    const stands = (g) => `у предмету „${g.f.c.title}": ${small(g.legal && !/^[A-ZА-Ш]{2}/.test(g.legal) ? g.legal : g.role)}${g.legal ? '' : `. Стање предмета: ${trim(g.f.c.status)}`}`;
    const length = (n) => (n % 12 === 0 ? count(n / 12, 'година', 'године', 'година') : n > 12 ? `${count(Math.floor(n / 12), 'година', 'године', 'година')} и ${count(n % 12, 'месец', 'месеца', 'месеци')}` : count(n, 'месец', 'месеца', 'месеци'));
    const NONE = {arrest: 'у предметима на сајту нисам нашао запис о хапшењу', custody: 'у предметима на сајту нисам нашао запис о притвору', free: 'у предметима на сајту нисам нашао запис о притвору ни о пуштању', charge: 'у предметима на сајту нисам нашао запис о оптужници ни о сумњи', acquit: 'у предметима на сајту нисам нашао запис о ослобађајућој пресуди', convict: 'у предметима на сајту правноснажна осуда није уписана', guilt: 'у предметима на сајту правноснажна осуда није уписана'};
    const f0 = (f, e) => (f.role(e) + (f.legal(e) && !/оштећен/i.test(f.legal(e)) ? `. ${f.legal(e)}` : ''));
    const STEP = /\b(osu[dj]\w*|presu\w*|optuz\w*|prijav\w*|istra[gz]\w*|pritvor\w*|sud|suda|uhaps\w*|oslob\w*|obustav\w*|poternic\w*|zalb\w*)\b/;
    /* One or two sentences for one person: {text, found, used}. `text` never says more than the record. */
    async function tell(e, F, step, brief, asked1) {
      const got = await gather(e, F, step), used = [], add = (l) => { if (l && !used.includes(l)) used.push(l); return l; };
      const now = (g) => (g && (g.legal || g.role) ? ` Стање ${stands(g)}.` : '');
      if (!got.length) {
        const as = (asked1 || F).filter((f) => f.role(e)).sort((a, b) => (/не |није/.test(f0(b, e)) ? 1 : 0) - (/не |није/.test(f0(a, e)) ? 1 : 0) || (lo(b.c.asOf || 0) > lo(a.c.asOf || 0) ? 1 : -1))[0];
        return {text: `${e.name}: ${NONE[step]}, нити је у неком од њих странка у поступку.${as && !brief ? ` У предмету „${as.c.title}" појављује се овако: ${small(f0(as, e))}.` : ''}`, found: false, used, got, as};
      }
      const top = got[0], line = top.lines[0];
      const jailed = got.filter((g) => g.final && !/ослоб/i.test(g.legal)).sort((a, b) => b.months - a.months)[0];
      if ((step === 'custody' || step === 'free') && jailed) { const l = add(jailed.f.lines.filter((v) => v.d && near(jailed.f, e, /\b(pusten\w*|izasa\w*|na slobodi|na slobodu|otpust\w*)\b/, v.text)).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0]); return {text: `${e.name}: у запису стоји правноснажна осуда, ${stands(jailed)}${jailed.months && !/годин|месец/i.test(jailed.legal) ? ` (${length(jailed.months)})` : ''}. ${l ? `О слободи запис каже: ${dated(l)}` : 'Да ли је данас у затвору или на слободи, запис не каже.'}`, found: !brief, used, got, lone: jailed}; }
      if (step === 'arrest' || step === 'custody') {
        const about = /притвор|задржав|затвор|слобод/i, day = line && lo(line.d || top.f.c.asOf || 0), legal = got.find((g) => about.test(g.legal));
        if (step === 'arrest' && line && NEGATED.test(line.text) && !/uhapsen (je|su)|(je|su) uhapsen/.test(flat(line.text))) { add(line); return {text: `${e.name}: ево шта запис каже. ${dated(line)}${now(top)}`, found: true, used, got}; }
        if (step === 'arrest' && line) { add(line); const later = brief ? null : got.map((g) => latest(g.f, e)).filter((v) => v && lo(v.l.d) > hi(line.d) && v.l.text !== line.text).sort((a, b) => lo(b.l.d) - lo(a.l.d))[0]; if (later) add(later.l); return {text: `${e.name}: у запису стоји хапшење. ${dated(line)}${brief ? '' : now(top)}${later ? ` Последњи запис о поступку: ${dated(later.l)}` : ''}`, found: true, used, got, day}; }
        const cust = step === 'custody' ? [] : (await gather(e, F, 'custody')).filter((g) => g.lines.length), held = cust.find((g) => !NEGATED.test(g.lines[0].text));
        if (step === 'arrest' && held) { add(held.lines[0]); return {text: `${e.name}: дан хапшења није посебно уписан, али притвор јесте. ${dated(held.lines[0])}${now(held)}`, found: true, used, got}; }
        if (step === 'arrest' && cust.length) { add(cust[0].lines[0]); return {text: `${e.name}: на сајту нисам нашао запис о хапшењу. О притвору запис каже: ${dated(cust[0].lines[0])}${now(cust[0])}`, found: true, used, got}; }
        const kept1 = step === 'arrest' && got.find((g) => /притвор|задржав/i.test(g.legal) && !NEGATED.test(g.legal));
        if (kept1) return {text: `${e.name}: дан хапшења није посебно уписан, али притвор јесте.${now(kept1)}`, found: true, used, got: [kept1, ...got.filter((g) => g !== kept1)]};
        if (step === 'custody' && (line || legal)) { const free = (await gather(e, F, 'free')).flatMap((g) => g.lines).find((l) => l.d && line && lo(l.d) >= lo(line.d || 0) && l !== line); if (legal && !(line && lo(line.d || 0) > lo(legal.f.c.asOf || 0))) { add(line); return {text: `${e.name}, ${stands(legal)}.${line ? ` Из записа: ${dated(line)}` : ''}`, found: true, used, got}; } add(line); add(free); return {text: `${e.name}: ${dated(line)}${free ? ` Затим: ${dated(free)}` : ''}${now(top)}`, found: true, used, got}; }
        return {text: `${e.name}: на сајту нисам нашао запис о ${step === 'arrest' ? 'хапшењу' : 'притвору'}.${now(top)}`, found: false, used, got};
      }
      if (step === 'free') {
        const legal = got.find((g) => /слобод|ослоб|укинут/i.test(g.legal)), l = add(got.flatMap((g) => g.lines).sort((a, b) => (lo(a.d || 0) < lo(b.d || 0) ? 1 : -1))[0]);
        return l || legal ? {text: `${e.name}: ${l ? dated(l) : ''}${now(legal || top)}`, found: true, used, got} : {text: `${e.name}: на сајту нисам нашао запис о пуштању на слободу.${now(top)}`, found: false, used, got};
      }
      if (step === 'charge') {
        const l = add(line), many = got.slice(0, 3).map((g) => `„${g.f.c.title}": ${small(g.legal || g.role)}`);
        return {text: got.length > 1 ? `${e.name}, шта стоји у запису. ${cap(many.join('. '))}.` : `${e.name}, ${stands(top)}.${l ? ` Из записа: ${dated(l)}` : ''}`, found: true, used, got};
      }
      // a conviction or guilt: the recorded legal position, case by case; nothing is concluded here
      const fin = got.filter((g) => g.final), freed = fin.filter((g) => /ослоб/i.test(g.legal)), guilty = fin.filter((g) => !freed.includes(g)), fined = got.filter((g) => FINE.test(g.legal)), first = got.filter((g) => !fin.includes(g) && !fined.includes(g) && convicted(g.legal || g.role));
      const shown = guilty[0] || (freed.length ? freed[0] : first[0] || fined[0]) || top, about = shown.f.lines.filter((l) => l.d && near(shown.f, e, fin.length ? (freed.includes(shown) ? STAGE.acquit.told : STAGE.convict.told) : STEP, l.text)).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1)), end = fin.length || !party(shown.f, e) ? null : latest(shown.f, e), l = add(end ? end.l : (fin.length && about.find((v) => FINAL.test(v.text))) || about[0]);
      const lead = guilty.length ? `у запису стоји правноснажна осуда, ${stands(guilty[0])}${guilty[0].months && !/годин|месец/i.test(guilty[0].legal) ? ` (${length(guilty[0].months)})` : ''}` : freed.length === got.length || freed.length && !first.length ? `у запису стоји правноснажно ослобађање, ${stands(freed[0])}` : first.length ? `у запису стоји осуда која није уписана као правноснажна, ${stands(first[0])}${first[0].months && !/годин|месец/i.test(first[0].legal) ? ` (${length(first[0].months)})` : ''}` : fined.length ? `у запису стоји прекршајна казна, а не кривична осуда, ${stands(fined[0])}` : `${step === 'acquit' ? NONE.acquit : top.f && F.length === 1 ? 'у том предмету правноснажна осуда није уписана' : NONE.convict}. Стање ${stands(top)}`;
      const more = got.filter((g) => g !== shown).slice(0, 3);
      return {text: `${e.name}: ${lead}.${l && !brief ? ` ${end ? 'Последњи запис о поступку' : 'Из записа'}: ${dated(l)}${end && end.later ? ` ${end.later}` : ''}` : ''}${more.length && !brief ? ` Има и других предмета: ${more.map((g) => `„${g.f.c.title}": ${small(g.legal || g.role)}`).join('. ')}.` : ''}`, found: true, used, got, lone: shown};
    }
    /* The latest dated point about the proceedings, in the words of the record; for one person the latest that is about that person or about the case as a whole. */
    function latest(f, e) {
      const {step, other} = x.lastStep(f.c, f.body, e ? e.i : undefined); if (!step) return null;
      const rec = f.lines.filter((l) => l.full === step[1] && l.d === String(step[0])), l = (e && rec.find((v) => speaksOf(f, e, v.text).length)) || rec[0]; if (!l) return null;
      return {l, later: other ? `У том предмету има и каснији запис, ${showDate(other[0]).replace(/\.$/, '')}, о другим учесницима.` : ''};
    }
    const RELATIVE = /^(brat\w{0,3}|sestr\w*|sin|sina|sinu|otac|oca|majk\w*|cerk\w*|zen[aeu]|muz|muza|supru\w*|kum\w{0,2}|tetk\w*|rodja\w*|tast\w*|zet\w*)$/;
    const SAID = /^(podnet\w*|podne[ol]\w*|podignut\w*|podig\w*|predlog\w*|poc[ie]\w*|krenu\w*|krece\w*|zapoc[ie]\w*|protiv|odredjen\w*|odredi\w*|dobi\w*|dan|dana|dane|meseci|mesec\w*|godin\w*|koliko|kolko|dugo|istic\w*|isteka\w*|traj\w*|zadrzavanj\w*|uslovn\w*|otpust\w*|odbij\w*|odbi[ol]?|ukinu\w*|agencij\w*|tuzilastv\w*|uradi\w*|skrivi\w*|zgresi\w*|napravi\w*|pocini\w*|stavlj\w*|teret|zbog|zasto|cega|razlog\w*|kucn\w*|nanogvic\w*|zalb\w*|datum\w*)$/;
    async function stage(s, text) {
      // „где је сад X": for a party of a case that is a question of custody, not of an office
      const where = /^(a )?(gde|dje|gdje) (je|se|li) /.test(text) && ((g) => g.spans.length === 1 && g.rest.every((t) => /^(gde|dje|gdje|je|se|li|sad|sada|danas|trenutno|nalazi|sakriva|krije|on|ona|taj|a)$/.test(t.w)))(named(s));
      if (s.t.some((t) => RELATIVE.test(t.w))) return null;
      if (/\b(ce|cu|cemo|hoce)\b/.test(text)) return null;      // what will happen is not on record
      // „да ли је неко осуђен за Ћурувију": the person is the matter, somebody else is asked about
      if (/\b(neko|iko|nekog\w*|ljudi|svi)\b/.test(text) && /\b(za|zbog|oko) \w+/.test(text)) {
        const g = named(s), e = g.spans.length === 1 && !g.typo && g.spans[0].ents[0]; if (!e) return null;
        for (const c of mineOf(e)) if (VICTIM.test((await file(c)).role(e))) return killed(s, `ko je ubio ${words(e.name).join(' ')}`);
        return null;
      }
      const free = named(s).spans.flatMap((f) => f.span.map((t) => t.at)), did = /\b(sta|cime|zbog cega) (je |su |to |sve |on |ona |ima )*(\w+ ){0,3}(uradi\w*|uradj\w*|skrivi\w*|zgresi\w*|napravi\w*|zabrlja\w*|pocini\w*)\b|\bsta (mu|joj|im) (se )?(stavlja|stavljaju|pripisuj|zamera)|\bsta ima protiv\b/.test(text), filed = /\bkrivicn\w* prijav/.test(text), step = asked(s.t.filter((t) => !free.includes(t.at) && !(filed && /^krivicn/.test(t.w)))) || (filed ? 'charge' : /\buslovn\w* otpust/.test(text) ? 'free' : '') || (where ? 'custody' : did ? 'charge' : ''), days = PART.days.test(text) && step === 'custody' && /\b(pritvor|zadrzavanj)/.test(text), whyStep = PART.why.test(text) && /^(arrest|custody|charge|convict|free|acquit)$/.test(step); if (!step || s.t.some((t) => FREEZE.test(t.w)) || s.t.length > 16) return null;
      if (/^(a )?(ko|koga|kog|koliko|kolik[ao]|sta|koji|koje|koja|ciji|kome|u kojim)\b/.test(text) && !did && !days && !/^(a )?(sta je sa|za sta)\b/.test(text)) return null;
      if (!days && /\bkoliko\b/.test(text) || /\b(sudija|tuzilac|advokat|izjavi\w*|rekao|rekla|komentar\w*|pre|posle|nakon|najvise|vise)\b/.test(text) || s.t.some((t) => /^\d/.test(t.w))) return null;
      if (/^(a )?(zasto|zbog cega|kako)\b/.test(text) && !whyStep && !/^(zasto|zbog cega) (je|su) (\w+ ){0,3}(uhaps|optuz|u pritv|pritv|osumnj)/.test(text)) return null;
      const got = named(s); let who = null, rest = got.rest;
      if (got.spans.length > 1) return null;
      if (!got.spans.length) { const o = await byOffice(s.t.filter((t) => !Object.values(STAGE).some((g) => g.ask.test(t.w)))); if (!o) return null; who = {one: o.e, others: [], how: 'функција и место из питања'}; rest = []; }
      const span = got.spans[0], left = rest.filter((t) => t.w.length > 1 && (!STOP.has(t.w) || /^srbij/.test(t.w)) && !GLUE.test(t.w) && !SAID.test(t.w) && !Object.values(STAGE).some((g) => g.ask.test(t.w))), phases = phasesOf(text);
      if (span) {
        // „Петар Весић": a first name that does not belong to this surname is somebody else
        if (left.some((t) => x.isName(t.w) && !x.isPlace(t.w) && !everyday(t.w).length && !mineOf(span.ents[0]).some((c) => c.vocab.some((v) => sameWord(t.w, v))))) return null;
        if (got.typo && (left.length || span.span.length < 2 && span.span[0].w.length < 6 || got.spans.length > 1)) return null;
        const pick = s.picks && s.picks.lice && span.ents.find((e) => e.id === s.picks.lice);
        if (s.picks && s.picks.lice && !pick) return null;
        who = pick ? {one: pick, others: []} : got.typo && span.ents.length === 1 ? {one: span.ents[0], others: [], how: `„${span.span.map((t) => t.raw).join(' ')}" прочитано као ово име`} : await decide(span, left);
      }
      if (who.many && !who.few) return x.choosePerson(copy(s), 'lice', span, span.ents, 'krivica');
      const people = who.few || [who.one], parts = [], notes = [];
      // the killed person is the matter of the question, not its accused
      if (!who.few && !(await accused(who.one)) && (await Promise.all(mineOf(who.one).map(file))).some((f) => VICTIM.test(f.role(who.one)))) return null;
      if (!who.few && !mineOf(who.one).length || where && !asked(s.t) && !(await Promise.all(people.map(accused))).some(Boolean)) return null;
      let by = null, missing = [], every = [];
      for (const e of people) {
        const own = mineOf(e); const p = left.length || phases.length && own.length > 1 ? await pickCase(e, left, null, phases) : {F: await Promise.all(own.map(file)), by: null, missing: []};
        // a case the words chose where this person is no party says nothing about the step: all cases are looked at then
        const F = p.by && !p.F.some((f) => party(f, e)) ? p.all : p.F; if (p.by && F === p.F) by = p.by; missing = p.missing; every.push(...(p.all || p.F));
        parts.push(Object.assign(await tell(e, F, step, people.length > 1, p.by ? p.F : null), {e}));
      }
      const unread = missing.filter((t) => !/^(ne)?(ko|sto)$/.test(t.w)); if (span && span.surname && unread.some((t) => span.span.some((v) => Math.abs(s.t.findIndex((u) => u.at === v.at) - s.t.findIndex((u) => u.at === t.at)) === 1))) return null;      // an unknown word beside a bare surname may be another first name
      if (unread.length > 1 || unread.length && !by && left.length > 1) return null;
      parts.sort((p, q) => (q.found ? 1 : 0) - (p.found ? 1 : 0));
      const lead = parts.map((p) => p.text).join(' '), first = parts[0], one = parts.length === 1, found = parts.some((p) => p.found), single = one ? who.one : parts.filter((p) => p.found).length === 1 ? first.e : null;
      const twins = one && span && !span.surname && !(s.picks && s.picks.lice) ? (await x.findRegister(span.span)).filter((v) => v.id !== x.D().reg[who.one.id] && v.n.length === who.one.n.length) : [];
      const several = one && !by && (step === 'guilt' || step === 'charge') && first.got.length > 1;
      const used = parts.flatMap((p) => p.used), recs = [...used.map((l) => l.rec)], cases = [...new Map(parts.flatMap((p) => p.got.map((g) => [g.f.c.id, Object.assign(g, {e: p.e})]))).values()];
      for (const g of cases) recs.push(Object.assign({}, g.f.state, {text: `${g.f.c.title}. Улога у запису: ${g.role}`, level: '', note: `${g.legal ? `Положај у поступку: ${g.legal}. ` : ''}Стање предмета: ${g.f.c.status}`}));
      // „зашто": the other sentences of the same event first, then the sentences about that person; the recorded suspicion, not a cause of our own
      const told = used[0], about = single || (first.found ? first.e : null), extra = about && found && first.got.length ? rest1(text, step, about, first.got, lead, told) : {text: '', recs: []};
      const care = CARE[step] || CARE.guilt, listed = several ? ` ${unread.length ? `Реч ${x.quoted(unread)} не показује ни на један од њих, па су` : 'Питање не каже на који предмет мисли, па су'} наведени ${first.got.length > 4 ? 'први' : 'сви'}.` : '';
      if (!recs.length) for (const p of parts) if (p.as) recs.push(Object.assign({}, p.as.state, {text: `${p.as.c.title}. Улога у запису: ${p.as.role(p.e)}`, level: '', note: `Стање предмета: ${p.as.c.status}`}));
      const s2 = copy(s); s2.how.push(`Питање о кораку у поступку: прочитано као „${{arrest: 'да ли је уписано хапшење', custody: 'да ли је уписан притвор', free: 'да ли је на слободи', acquit: 'да ли је ослобођен оптужбе', charge: 'да ли је уписана сумња или оптужба', convict: 'да ли је уписана осуда', guilt: 'шта записи кажу о поступцима'}[step]}"`, ...people.map((e) => `Особа: ${e.name}`), ...(who.how ? [`Особа је изабрана: ${who.how}`] : []), ...(by ? [`Предмет је изабран по речима ${x.quoted(by)}`] : []));
      const doubt = one && who.others && who.others.length ? ` Прочитано као ${who.one.name}; ако мислите на другу особу истог презимена, изаберите је испод.` : twins.length ? ` У регистру функционера има још ${count(twins.length, 'особа', 'особе', 'особа')} са истим именом; овај запис није о њима.` : '';
      const options = who.few || who.others && who.others.length ? (who.few || who.others).slice(0, 6).map((e) => ({text: e.name, hint: e.role || '', pick: Object.assign({}, s.picks, {lice: e.id}), q: s.q})) : [];
      recs.unshift(...extra.recs.filter((r) => !recs.includes(r)));
      const full = `${[first.text, extra.text, ...parts.slice(1).map((p) => p.text)].filter(Boolean).join(' ')}${listed}${doubt}`.replace(/\.\./g, '.');
      const casesOne = by && one && first.got.length === 1 ? first.got[0].f.c : null;
      return x.answer(s2, 'krivica', found || parts.some((p) => p.as || p.got.length) ? 'odgovor' : 'nema', `${HEAD}${full}`, {lead: `${full} ${found ? care : `${step === 'guilt' || step === 'convict' ? `${CARE.guilt} ` : ''}То није ни потврда ни порицање: поступци којих нема на сајту овде се не виде.`}`.trim(), note: found ? 'Сајт не утврђује кривицу; то чини само правноснажна пресуда. Сваки корак стоји онако како је уписан, са даном који запис има.' : 'Недостатак у запису не значи да се није догодило. Кривицу утврђује само правноснажна пресуда.',
        records: recs.slice(0, 12), total: recs.length, options, links: [...people.map((e) => ({text: `Профил: ${e.name}`, href: x.actorHref(e)})), ...cases.slice(0, 4).map((g) => ({text: `Предмет: ${g.f.c.title}`, href: x.caseHref(g.f.c.id)}))], actions: cases[0] ? x.caseActions(cases[0].f.c) : [],
        gaps: ['Оптужница, истрага и притвор нису пресуда. Првостепена пресуда није коначна.', 'Поступци којих нема на сајту овде се не виде.', ...(by && every.length > cases.length ? ['Приказан је само предмет на који показују речи из питања.'] : []), ...(unread.length ? [`Из питања није узета у обзир реч ${x.quoted(unread)}.`] : [])],
        key: Object.assign({step, cases: people.flatMap(mineOf).map((c) => c.id), n: people.flatMap(mineOf).length}, single ? {person: single.id} : {}, one ? {} : {names: people.map((e) => e.name)}, casesOne || cases.length === 1 || first.lone || single && first.got.length && (first.got.length === 1 || !/^(charge|guilt)$/.test(step)) ? {case: (casesOne || (first.lone || first.got[0] || cases[0]).f.c).id} : {})});
    }

    /* ---------- the parts of one question ----------
       A question may ask for several things at once („кад је било и ко је крив"). Each part is looked for on its own; one that the record does
       not answer is named, never dropped in silence. */
    const PHASE = [
      ['оптужни предлог', /\boptuzn\w* predlog/, /\boptuzn\w* predlog/, /нема оптужн|без оптужн/i], ['оптужница', /\boptuznic\w*/, /\boptuznic\w*|\boptuzn\w* (akt|predlog)\w*/, /(без|нема) оптужн|оптужниц\S* (нема|није|још)|упркос оптужн|оптужница није/i],
      ['суђење', /\b(sudjenj\w*|rocist\w*|glavn\w* pretres\w*)/, /\b(sudjenj\w*|rocist\w*|glavn\w* pretres\w*)/, /(без|нема) суђењ|суђењ\S* (није|још)|почет\S* суђења није/i], ['задржавање', /\bzadrzavanj\w*|\bzadrzan\w*/, /\bzadrzavanj\w*|\bzadrzan\w*/], ['кућни притвор', /\b(kucn\w* (pritvor|zatvor)|nanogvic\w*)/, /\bkucn\w* (pritvor|zatvor)|nanogvic|zabran\w* napustanja stana/],
      ['жалба', /\bzalb\w*|\bzali\w*/, /\bzalb\w*|\bapelac\w*/], ['кривична пријава', /\b(krivicn\w* )?prijav(a|e|u|om|io|ila|ljen\w*)\b/, /\bprijav\w* (protiv|tuzila)|krivicn\w* prijav/], ['помиловање', /\bpomilov\w*/, /\bpomilov\w*/], ['споразум', /\b(sporazum\w*|nagodb\w*|priznanj\w*)/, /\bsporazum\w*|\bprizna\w*/], ['јемство', /\b(jemstv\w*|kaucij\w*)/, /\bjemstv\w*|\bkaucij\w*/],
      ['потерница', /\b(poternic\w*|bekstv\w*|pobeg\w*)/, /\bpoternic\w*|\bu bekstvu|\bpobeg\w*/], ['застарелост', /\bzastar\w*/, /\bzastar\w*/], ['укидање пресуде', /\b(ukinut\w*|ponovljen\w*|ponovo sud\w*)/, /\bukinu\w*|\bponovljen\w* sudj/], ['условни отпуст', /\b(uslovn\w* )?otpust\w*/, /\botpust\w*/], ['истрага', /\bistrag\w*/, /\bistrag\w*/], ['другостепена', /\b(drugostepen\w*|apelac\w*)/, /\bdrugostepen\w*|\bapelac\w*/],
    ];
    const phasesOf = (text) => PHASE.filter(([, ask]) => ask.test(text));
    /* A case holds a step when its title, state, role or a sentence says so, and that very sentence does not deny it. */
    const holdsPhase = (f, e, [, , told, no]) => [f.c.title, ...String(f.c.status).split(/[.;]\s/), ...(e ? [f.role(e), f.legal(e)] : []), ...f.lines.filter((l) => !e || l.d).map((l) => l.text)].some((v) => told.test(flat(v)) && !(no && no.test(v)));
    const PART = {
      trial: /\b(kad|kada|poslednj\w*|zadnj\w*) (je |su |mu |joj )*(bil[oai] )?(poslednj\w* |zadnj\w* )?(sudjenj|rocist)|\bsudjenj\w* (je |li |vec |jos |uopste )*(poc[ie]\w*|krenu\w*|krece\w*|zapoc[ie]\w*)|\b(poc[ie]\w*|krenu\w*|krece\w*|zapoc[ie]\w*) (je |li |mu |joj |im |to )*sudjenj|\b(sudi|sude) (li )?(mu|joj|im|se)\b|\b(mu|joj|im) (se )?sud(i|e)\b/, until: /\bdo kad\w*\b|\bkad\w* (mu |joj |im )?istic|\bdokle\b.*\bpritvor|\bpritvor\w* (do )?dokle/, days: /\b(koliko|kol\w?ko|na koliko) (\w+ ){0,3}(dan\w*|mesec\w*|godin\w*|dugo|pritvor\w*|zatvor\w*|robij\w*)\b|\bna koliko\b/,
      why: /\b(zasto|zbog cega|zbog koga|zbog kog|iz kog razloga|sta je razlog|za sta|poradi cega|cemu)\b/, when: /\b(kad|kada|kog datuma|kog dana|koje godine)\b/, verdict: /\b(osudj\w*|osudi[ol]\w*|presud\w*|odgovar(ao|ala|ali|o)|kaznjen\w*)\b/,
    };
    const SUSPECT = /(^|\s)сумњ|осумњичен\S* (је |су |се )?(за|да)\s|терет|према оптуж|кривичн\S* дел|за дело|оптуж\S* (да|за)|због (наводн|злоупотреб|повред|изазив|прев|пр[аи]њ|напад|угрож|несавес)/i, BASIS = /притвор\S*.{0,90}(због|опасност|могућност)|опасност\S* (од|за) (понављ|бекств|бег)|утица\S* на сведок|(?:понов[ио]|понављањ)\S* дел/i;
    /* „Зашто је ухапшен" asks for the suspicion, „зашто је у притвору" for the ground of the detention order; the two are never exchanged. */
    function reasonFor(step, e, got, told) {
      const lines = got.flatMap((g) => g.f.lines.filter((l) => (l.full === (told && told.full) && l.d === told.d) || speaksOf(g.f, e, l.text).length || !l.d && party(g.f, e))), basis = lines.filter((l) => BASIS.test(l.text) && !/одбио|одбијен/i.test(l.text)).sort((a, b) => (lo(a.d || 0) < lo(b.d || 0) ? 1 : -1))[0];
      const rank = (l) => (/због (основа )?сумњ|сумњ\S* (се |да |на |због)|терет|према оптуж|осумњичен\S* (је |су |да |за )/i.test(l.text) ? 2 : 0) + (told && l.full === told.full && l.d === told.d ? 1.5 : 0) - (/одвојен|другом поступку|засебн/i.test(l.text) ? 3 : 0) - (told && l.d && lo(l.d) - lo(told.d) > 100 ? 2 : 0) + (speaksOf(got[0].f, e, l.text).length ? 1 : 0) + (l.d ? 0.2 : 0);
      const suspicion = lines.filter((l) => SUSPECT.test(l.text) && !(BASIS.test(l.text) && !/(^|\s)сумњ|терет/i.test(l.text)) && !/нису саопшт|није саопшт|одбаци|негира/i.test(l.text)).sort((a, b) => rank(b) - rank(a))[0];
      const titled = got.map((g) => g.f.c).find((c) => /због|за (тешк|зло|изаз|учешћ|прев|трг|несав)|сумњ/i.test(c.title));
      if (step === 'custody' || step === 'free') return {l: basis || suspicion, head: basis ? 'Разлог притвора' : 'Сумња која стоји у запису', also: null};
      if (titled && !(suspicion && rank(suspicion) >= 2)) return {l: null, head: '', titled};
      return {l: suspicion, head: step === 'charge' ? 'На шта се односи' : 'Сумња која стоји у запису', titled: suspicion ? null : titled};
    }
    const TRIAL = /\b(sudjenj\w*|rocist\w*|glavn\w* pretres\w*|pripremn\w*)\b/;
    /* The other parts of a question about one person and the case that leads: {text, recs}. `main` is what the answer already says. */
    function rest1(text, step, e, got, main, told) {
      const out = [], recs = [], g = got[0]; if (!g) return {text: '', recs};
      const add = (v, l) => { out.push(v); if (l) recs.push(l.rec); }, lines = g.f.lines.filter((l) => l.d), late = (list) => list.sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0];
      const undone = step === 'free' || step === 'acquit' || step === 'custody' && /\b(odbij\w*|odbi[ol]?|ukinu\w*|nije|nisu)\b/.test(text);
      if (PART.why.test(text) && undone) {
        const l = late(g.f.lines.filter((v) => (step === 'acquit' ? /ослобо|ослобађ/i : /отпуст/.test(main) || /\botpust/.test(text) ? /отпуст/i : /(одби|укин|пусти|пуштен|слобод)/i).test(v.text) && /због|јер |образлож|оцени|сматра|доказ/i.test(v.text) && speaksOf(g.f, e, v.text).length)), fact = late(g.f.lines.filter((v) => v.d && /(одби|укин)\S* .{0,60}(притвор|отпуст)|пуштен|брани\S* се са слободе/i.test(v.text)));
        if (fact && !main.includes(trim(fact.text)) && fact !== l) add(dated(fact), fact); if (l && !main.includes(trim(l.text))) add(`Разлог који запис наводи: ${dated(l)}`, l); else if (!l) add('Разлог те одлуке нисам нашао у запису.');
      } else if (PART.why.test(text) && step === 'convict') { const l = late(g.f.lines.filter((v) => /осу[дђ]\S*/i.test(v.text) && /( за | због )/.test(v.text) && speaksOf(g.f, e, v.text).length)); if (/ослоб/i.test(g.legal)) add('Осуда није остала на снази.'); if (l && !main.includes(trim(l.text))) add(`За шта, по запису: ${dated(l)}`, l); else if (!l && !/ослоб/i.test(g.legal)) add('За шта тачно, запис не издваја.'); }
      else if (PART.why.test(text) && !(told && (step === 'custody' ? BASIS : /због (основа )?сумњ|сумња се на|терети се|осумњичен\S* (је |су )?(за|да)/i).test(told.text))) { const r = reasonFor(step, e, got, told); if (r.l && !main.includes(trim(r.l.text))) add(`${r.head}: ${r.l.d ? dated(r.l) : `${trim(r.l.text)}.`}`, r.l); else if (!r.l) add(r.titled ? /због|сумњ/i.test(r.titled.title) ? `Сумња је наведена у наслову предмета: „${r.titled.title}".` : `На шта се односи, каже наслов предмета: „${r.titled.title}".` : 'Разлог у запису није наведен.'); }
      if (PART.until.test(text) || step === 'custody' && PART.days.test(text) && /\b(pritvor|zadrzavanj)/.test(text)) {
        const term = late(lines.filter((l) => /притвор|задржавањ/i.test(l.text) && /\d+ (дана|сат|месец)|истич|тромесеч/i.test(l.text) && (speaksOf(g.f, e, l.text).length || !l.text.match(/[А-Ш][а-ш]+ић/)))), ends = [g.legal, g.f.c.status, ...lines.map((l) => l.text)].some((v) => /истич|истекао|укинут/i.test(v));
        if (term && !main.includes(trim(term.text))) add(`Трајање по запису: ${dated(term)}`, term); else if (!term && !/\d+ (дана|сат|месец)/.test(main)) add('Колико траје притвор, нисам нашао у запису.');
        if (PART.until.test(text) && !ends) add('Дан када притвор истиче запис не наводи; рок може да се продужи или укине.');
      }
      if (PART.trial.test(text) || step !== 'convict' && /\bsudjenj/.test(text) && !PART.trial.test(text) && phasesOf(text).length > 1) {
        const l = late(lines.filter((v) => TRIAL.test(flat(v.text)) && !/није (почел|заказ)/i.test(v.text)));
        if (l && !main.includes(trim(l.text))) add(`О суђењу запис каже: ${dated(l)}`, l); else if (!l) add(/суђењ/i.test(g.f.c.status) ? `О суђењу стање предмета каже: ${trim(g.f.c.status)}.` : `Почетак суђења у том предмету нисам нашао у запису.`);
      }
      for (const p of phasesOf(text).filter(([name]) => /^(жалба|застарелост|помиловање|споразум|потерница|оптужни предлог|кривична пријава|јемство|кућни притвор|условни отпуст)$/.test(name))) {
        if (out.some((v) => p[2].test(flat(v)))) continue;
        const l = late(lines.filter((v) => p[2].test(flat(v.text)) && !(p[3] && p[3].test(v.text)))); if (l && !main.includes(trim(l.text))) add(`${cap(p[0])}, по запису: ${dated(l)}`, l); else if (!l && !p[2].test(flat(main))) add(`${cap(p[0])}: у том предмету нисам нашао у запису.`);
      }
      if (step !== 'convict' && step !== 'guilt' && step !== 'acquit' && PART.verdict.test(text)) add(got.some((v) => v.final) ? '' : 'Правноснажна осуда у запису није уписана.');
      return {text: out.filter(Boolean).join(' '), recs};
    }
    /* The last check on every answer: a part that was asked and that no sentence of the answer covers is said to be open. */
    function dropped(question, a) {
      if (a.status !== 'odgovor' || a.uputstvo || !/^(krivica|predmet|dogadjaji|novac|pregled)$/.test(a.type) || a.key && a.key.sides) return a;
      const text = words(question).join(' '), said = `${a.lead || a.sentence} ${a.context || ''} ${a.note || ''}`, front = a.lead || a.sentence, open = [];
      const cues = [['одакле', /\bodakle\b/, /порекл|позајм|наслед|навео|од /i], ['кад', PART.when, /\d{4}/], ['зашто', PART.why, /због|сумњ|терет|разлог|узрок|јер |према оптуж/i], ['колико', /\b(koliko|kolko|na koliko|kolik[aio])\b/, /\d/], ['да ли је неко осуђен', /\b(jel|da li je|je l|dal je|jeli) (iko|neko|bilo ko) (\w+ )?(osudj|odgovar|kaznj)/, /осу|пресуд|казн/i], ['почетак суђења', PART.trial, /суђењ|рочишт|претрес/i], ['ко је крив', /\bko (je )?(kriv|odgovor)\w*/, /осумњ|оптуж|окривљ|узрок|осу|одговорн|основ|казн|пресуд/i], ['ко суди', /\bko (mu |joj |im )?(sudi|je sudija)\b/, /судија |судије|веће/i], ['да ли је у притвору', /\b(jel|da li je|i je l|dal je) (\w+ )?u (pritvor|zatvor)\w*/, /притвор|затвор|слобод/i], ['да ли је осуђен', /\b(jel|da li je|je l|dal je) (\w+ )?osudj\w*/, /осу|пресуд|казн|обустав|затворили/i], ['ко', /\bko (je|su) (sve )?(optuzen|osumnjic|uhapsen|osudjen|okrivljen)/, /[А-Ш][а-ш]+ић|именован|није|нису/], ['где', /\bgde\b/, /\p{Lu}/u]];
      const asked1 = cues.filter(([, ask]) => ask.test(text)); if (asked1.length < 2) return a;
      asked1.forEach(([name, , told]) => { if (!told.test(front)) open.push(name); }); if (!open.length || open.length === asked1.length) return a;
      // the state of the case may already answer it
      const c = a.key && a.key.case && x.caseList().find((v) => v.id === a.key.case), state = c && !front.includes(trim(c.status)) && open.filter((name) => cues.find((v) => v[0] === name)[2].test(c.status) && name !== 'кад' && name !== 'ко'); let extra = '';
      if (state && state.length) { extra = ` Стање предмета: ${trim(c.status)}.`; state.forEach((name) => open.splice(open.indexOf(name), 1)); if (!open.length) return Object.assign(a, {lead: `${front}${extra}`, sentence: `${a.sentence}${extra}`}); }
      const line = `На део питања „${open.join('" и „')}" нисам нашао одговор у запису.`; if (said.includes(line)) return a;
      return Object.assign(a, {lead: `${front}${extra} ${line}`, sentence: `${a.sentence}${extra} ${line}`});
    }

    /* ---------- which matter, when nobody is named ----------
       Weighs the words of the question against every case: the title and its aliases first, then the text. {f, others, by} or null. */
    const NOISE = /^(resi\w*|odluci\w*|naredi\w*|nalozi\w*|utvrdi\w*|zakljuci\w*|pokaza\w*|dobi\w*|ukupno|sve|sledec\w*|naredn\w*|iduc\w*|rocist\w*|zastar\w*|zalb\w*|kazn\w*|optuznic\w*|istrag\w*|kriv\w*|odgovor\w*|odgovar\w*|optuz\w*|osumnj\w*|uhap\w*|hapsen\w*|osudj\w*|osudi\w*|presud\w*|kaznj\w*|okrivlj\w*|sud\w*|zbog|zasto|cega|kad|kada|datum\w*|iko|neko|svi|sve|bil[aoi]|desi\w*|dogodi\w*|dogadj\w*|poce\w*|jeli|jer|smrt\w*|ime\w*|zna|uopste|kog\w*|koji\w*|koja|drzav\w*|srbij\w*|ljud\w*|razlog\w*|uzrok\w*|oslobodj\w*|oslobodi\w*)$/, EVENT = /^(ubijen\w*|eksploz\w*|pozar\w*|pad|pada|padu|rusenj\w*|srusi\w*|pa[lo]\w{0,2}|nesrec\w*|ubistv\w*|napad\w*|pucnjav\w*|poplav\w*|havarij\w*|klizist\w*|masakr\w*)$/;
    /* „Срушио" and „рушење" are one act told by a verb and by a noun. */
    const ACT_NOUN = [[/^(srusi\w*|obori\w*|porusi\w*)$/, ['rusenje', 'srusen']], [/^(pa[lo]\w{0,2}|obrusi\w*|urusi\w*)$/, ['pad', 'urusavanje']], [/^pad\w{0,2}$/, ['pad', 'urusavanje']], [/^(zapali\w*|spali\w*|gore[lo]\w*)$/, ['paljenje', 'pozar']], [/^(napa[ol]\w*|pretuk\w*|prebi[ol]\w*)$/, ['napad']], [/^(ukra[ol]\w*|pokra[ol]\w*|opljack\w*)$/, ['kradja', 'pronevera', 'zloupotreba']], [/^(pregazi\w*|zgazi\w*)$/, ['nesreca', 'smrt']], [/^(prisluskiva\w*)$/, ['prisluskivanje']], [/^(muci\w*|zlostavlja\w*|tuk\w*|tuca\w*)$/, ['mucenje', 'zlostavljanje']], [/^(ubij\w*|ubi[ol]\w*)$/, ['ubistvo']], [/^(kupi\w*|kupova\w*)$/, ['kupovina', 'kupovanje']]];
    async function matter(toks) {
      const body = toks.filter((t) => t.w.length > 1 && !STOP.has(t.w) && !GLUE.test(t.w) && !NOISE.test(t.w) && !/^\d/.test(t.w)); if (!body.length) return null;
      const F = await Promise.all(x.caseList().filter((c) => !x.isVote(c)).map(file)), year = (toks.find((t) => /^(19|20)\d\d$/.test(t.w)) || {}).w;
      const fit = (t, S) => { const set = [t.w, strip(t.w) || t.w]; return [...S].some((v) => set.some((w) => sameWord(w, v))); }, far = (t, S) => [...everyday(t.w), ...(ACT_NOUN.find(([re]) => re.test(t.w)) || [0, []])[1]].some((w) => [...S].some((v) => sameWord(w, v)));
      const hold = (t, f) => (fit(t, f.head) ? 3 : f.c.wide.some((v) => sameWord(t.w, v)) ? 2.5 : far(t, f.head) ? 2 : fit(t, f.vocab) ? 1 : far(t, f.vocab) ? 0.7 : 0);
      const rows = body.map((t) => ({t, on: F.map((f) => hold(t, f))})).map((r) => Object.assign(r, {df: r.on.filter(Boolean).length, dh: r.on.filter((n) => n >= 2).length})), known = rows.filter((r) => r.df); if (!known.length || rows.length - known.length > rows.length / 3) return null;
      const score = F.map((f, i) => ({f, n: known.reduce((n, r) => n + r.on[i] * Math.log(1 + F.length / (r.on[i] >= 2 ? r.dh : r.df)), 0) + (known.some((r) => sameWord(r.t.w, words(f.c.title)[0] || '')) ? 1 : 0), miss: known.filter((r) => !r.on[i]).length, head: known.filter((r) => r.on[i] >= 2).length, year: year && (f.c.title.includes(year) || f.c.events.some(([d]) => String(d).startsWith(year)))})).filter((v) => v.head && v.miss <= known.length / 4 && (!year || v.year)).sort((a, b) => b.n - a.n);
      if (!score.length) return null;
      const top = score[0], close = score.filter((v) => v !== top && v.n > top.n * 0.82 && v.head >= top.head);
      return {f: top.f, close: close.map((v) => v.f), by: known.map((r) => r.t), body, score: top};
    }
    /* When it happened. One name may stand for two events years apart: the later one leads, unless the question names a year; the older one is mentioned. */
    const HAPPENED = /сукоб|пуцњав|оружан|погину|усмрт|повређен|срушил|срушен|експлодир|експлозиј|избил|пожар|дошло је до|нападнут|убијен|пал[аио]\b|порушен/i;
    function happened(f, act, year) {
      const open1 = (list) => list.filter((l) => l.d && !/пресуд|оптуж|суђењ|тужила|жалб|годишњиц/i.test(l.text) && HAPPENED.test(l.text) && (!act || act.some((w) => words(l.text).some((v) => sameWord(w, v) || w.length > 4 && v.startsWith(w.slice(0, 5)))))).sort((a, b) => (lo(a.d) < lo(b.d) ? -1 : 1));
      let rows = open1(f.lines); if (!rows.length && act) { act = null; rows = open1(f.lines); }
      if (!rows.length) { const l = f.lines.find((v) => !v.d && HAPPENED.test(v.text) && /\d{1,2}\. [а-ш]+ (19|20)\d\d/.test(v.text)); return l ? {l, older: []} : null; }
      const groups = []; for (const l of rows) { const g = groups[groups.length - 1]; if (g && +String(lo(l.d)).slice(0, 4) - +String(lo(g[0].d)).slice(0, 4) < 2) g.push(l); else groups.push([l]); }
      const main = (year && groups.find((g) => String(g[0].d).startsWith(year))) || groups.find((g) => f.c.title.includes(String(g[0].d).slice(0, 4))) || groups.slice().reverse().find((g) => String(g[0].d).length === 8) || groups[groups.length - 1];
      // a later line that only recalls the event („годину дана после пада") opens no event of its own: the day must be exact and told as news
      return {l: main[0], older: groups.filter((g) => g !== main && lo(g[0].d) < lo(main[0].d)).map((g) => g[0])};
    }
    const DEED = /^(muci[ol]\w*|tuk\w*|zlostavlja[ol]\w*|srusi\w*|obori\w*|razvali\w*|zapali\w*|spali\w*|napa[ol]\w*|pretuk\w*|prebi[ol]\w*|ukra[ol]\w*|opljack\w*|izazva\w*|skrivi\w*|pregazi\w*)$/;
    async function matters(s, text) {
      const blame = /\b(kriv|odgovorn|odgovoran|odgovara\b|odgovarati)/.test(text), who = /\bko (je|su|sve|jos|to)?\s*(je |su |sve |jos |to |za |najvise )*(optuzen|optuzeni|osumnj|uhaps|hapsen|osudj|okrivlj|kriv|odgov|procesuir|zavrsi\w* u (zatvor|pritvor))/.test(text) || /\b(kriv[ac]\w*|odgovorn\w*) (je |su )?(za|ko)\b/.test(text) || /\bkoga (su|je) (sve )?(optuz|uhaps|osudi|pritvor)/.test(text), any = /\b(jel|da li je|je l|dal je) zastar/.test(text) || /\b(iko|neko|bilo ko|niko|nek\w*) (\w+ ){0,2}(osudj|odgovar|kaznj|uhaps|optuz|procesuir)|\b(osudj|odgovar|kaznj|uhaps|optuz)\w* (li )?(iko|neko|niko)\b/.test(text), deed = s.t.find((t, i) => DEED.test(t.w) && /(^| )(ko|koji) (je|su|to|sve|bre|nam|ga|ih) ?((je|su|to|sve|bre|nam|ga|ih|je) )*$/.test(`${s.t.slice(0, i).map((v) => v.w).join(' ')} `.replace(/^ $/, ''))), when = PART.when.test(text), why = PART.why.test(text), happens = s.t.some((t) => EVENT.test(t.w)), dead = /\b(koliko|broj) (\w+ ){0,3}(mrtv|poginul|zrt|strada|nastrada|povredj|ubijen)\w*/.test(text) && (when || why || blame), terms = !/\b(mrtv|poginul|zrt|strada|povredj)/.test(text) && /\bkoliko (su|je) (\w+ ){0,3}dobi\w*|\bkoliko (godina|meseci) (su|je)\b/.test(text) && /\b(ubistv|ubij|ubi|osudj|presud|kriv)\w*|\bko\b/.test(text) && !/\bglas/.test(text), next = /\b(sledec\w*|naredn\w*|iduc\w*) (rocist|sudjenj|pretres)/.test(text) && /\b(ko|zasto|koliko)\b/.test(text), ruled = /\bsta je (\w+ )?(resi|odluci|presudi|utvrdi|zakljuci|nasl|nasao|pokaza)\w*( sud| komisij\w*| istrag\w*| tuzilastv\w*)?/.test(text) && s.t.length > 3, order = /\bko (je|im je|ih je) (naredi|nalozi)\w*/.test(text);
      if (!(who || any || deed || terms || dead || next || ruled || order || (when && happens && (blame || why)) || (why && happens && /\b(osloboj|oslobodj|osudj|uhaps|optuz)/.test(text)))) return null;
      if (s.t.some((t) => FREEZE.test(t.w)) || s.t.some((t) => x.isTitle(t.w) && !/^(predsednik|direktor)/.test(t.w)) && !happens) return null;
      const got = named(s), people = got.typo ? [] : got.spans.filter((f) => !f.first);
      const m = await matter(s.t); if (!m) return null;
      // a person who is a party of the found case is the subject of the question, not the matter
      if (people.some((f) => f.ents.some((e) => m.f.c.people.some(([n]) => n === e.i) && party(m.f, e) && !m.f.c.title.includes(e.name)))) return null;
      if (people.length && !happens && !people.every((f) => f.span.every((t) => [...m.f.head].some((v) => sameWord(t.w, v))) || f.ents.some((e) => m.f.c.people.some(([n]) => n === e.i)))) return null;
      if (m.close.length && !(m.close.length < 3 && happens)) return m.close.length < 4 ? unsureOf(s, [m.f, ...m.close]) : null;
      const f = m.f, c = f.c, year = (s.t.find((t) => /^(19|20)\d\d$/.test(t.w)) || {}).w, act = s.t.filter((t) => EVENT.test(t.w) || DEED.test(t.w)).flatMap((t) => [t.w, ...everyday(t.w)]), parts = [], recs = [], s2 = copy(s), put = (v, l) => { if (l && parts.some((q) => q.includes(trim(l.text)))) return; if (v) parts.push(v); if (l && !recs.includes(l.rec)) recs.push(l.rec); };
      const day = when || happens && blame ? happened(f, act.length ? act : null, year) : null;
      if (day) { put(dated(day.l), day.l); if (day.older.length) { put(`Истим речима записан је и ранији догађај: ${dated(day.older[day.older.length - 1])}`, day.older[day.older.length - 1]); } } else if (when && !next && !PART.trial.test(text) && !/\b(osudj|presud|uhaps|optuz)\w* (i |a )?(kad|kada)\b|\b(kad|kada) (je |su |ce )?(\w+ )?(osudj|presud|uhaps|optuz|istic)/.test(text)) put('Дан догађаја нисам нашао у запису.');
      const list = c.people.map(([n]) => x.entities()[n]).filter((e) => e.kind === 'p' && party(f, e)), clause = (v) => { const t = trim(v); if (t.length <= 170) return t; const cut = t.slice(0, 170), at = Math.max(cut.lastIndexOf(';'), cut.lastIndexOf('. '), cut.lastIndexOf(', ')); return `${cut.slice(0, at > 40 ? at : 170)}…`; };
      if (blame || deed) {
        const firm = (l) => (/узрок\S* (\S+ ){0,4}(наведен|је |није утврђ)|људски фактор|приписан/i.test(l.text) ? 1 : 0), cause = f.lines.filter((l) => /узрок|одговорност\S* (је |се )?(припис|није|нису)|извршио\S* .{0,40}(није|нису)|људски фактор/i.test(l.text)).sort((a, b) => firm(b) - firm(a) || (lo(a.d || 0) < lo(b.d || 0) ? 1 : -1))[0], told = parts.join(' '), fined = f.lines.filter((l) => l.d && /санкционис|дисциплинск|смењен|разрешен/i.test(l.text)).pop();
        put(cause ? `О узроку и одговорности запис каже: ${dated(cause)}` : /узрок/i.test(c.status) || deed && list.length ? '' : 'Узрок или одговорност нису издвојени у посебној реченици записа.', cause);
        if (fined && fined !== cause && c.outcome !== 'CONVICTED_FINAL') put(`Записано је и: ${dated(fined)}`, fined);
        if (!list.length && !/осумњич/i.test(`${told} ${cause ? cause.text : ''} ${c.status}`)) put('Осумњичени у запису нису именовани.');
      }
      if (who && !list.length) { const step = asked(s.t), l = step && STAGE[step] && f.lines.filter((v) => v.d && STAGE[step].told.test(flat(v.text)) && !NEGATED.test(v.text)).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0]; put(l ? `Имена у запису нису наведена као учесници предмета. Запис каже: ${dated(l)}` : 'Имена запис не наводи.', l); }
      if ((who || any || blame || deed || terms) && list.length) {
        const want = /\bosudj|\bkaznj|\bodgovar/.test(text) ? list.filter((e) => convicted(f.legal(e) || f.role(e))) : [], shown = (want.length && !/\boptuz|\bosumnj|\buhaps|\bkriv/.test(text) ? want : list);
        put(`У предмету су именовани: ${shown.slice(0, 4).map((e) => `${e.name} (${small(clause(f.legal(e) || f.role(e)))}${/подстрек|помага|налогодав|организатор/i.test(f.role(e)) && !/подстрек|помага|налогодав|организатор/i.test(f.legal(e)) ? `, улога по запису: ${(/подстрек\S*|помага\S*|налогодав\S*|организатор\S*/i.exec(f.role(e)) || [''])[0]}` : ''}${f.months(e) && !/годин|месец/i.test(f.legal(e)) ? `, ${length(f.months(e))}` : ''})`).join('; ')}${shown.length > 4 ? `; и још ${shown.length - 4}, на списку испод` : ''}.${/\b(\d+|девет|десет|дванаест|тринаест) (лица|особа|оптужених|осумњичених|окривљених)/.test(c.status) ? ' Укупан број лица стоји у стању предмета; списак имена на сајту не мора бити потпун.' : ''}`);
      }
      if (any || terms || PART.verdict.test(text)) { const l = f.lines.filter((v) => v.d && /осуђен|осудио|осуди[ол]|првостепен\S* .{0,40}казн|казн\S* (је|од)|признао/i.test(v.text) && !/(није|нису) осуђ/i.test(v.text)).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0]; put(c.outcome === 'CONVICTED_FINAL' ? `Правноснажна осуда у предмету постоји.${l ? ` ${dated(l)}` : ''}` : l ? `О осуди или казни запис каже: ${dated(l)}` : 'Осуда у том предмету није уписана.', l); }
      if (why && /\boslob/.test(text)) { const l = f.lines.filter((v) => /ослобо|ослобађ/i.test(v.text) && /доказ|сумњ|јер|због|разлог|није доказан/i.test(v.text)).sort((a, b) => (b.d ? 1 : 0) - (a.d ? 1 : 0) || (/доказ/.test(b.text) ? 1 : 0) - (/доказ/.test(a.text) ? 1 : 0))[0] || f.lines.filter((v) => /није доказан|недоста\S* доказ|ван разумне сумње/i.test(v.text))[0]; put(l ? `Разлог који запис наводи: ${dated(l)}` : 'Разлог ослобађања нисам нашао у запису.', l); }
      else if (why && !blame) {
        // the reason is a sentence that gives one for the very thing asked: it shares the words of the question that are not the name of the matter
        const own = s.t.filter((t) => t.w.length > 3 && !STOP.has(t.w) && !GLUE.test(t.w)).flatMap((t) => [t.w, ...act.filter((w) => w === t.w), ...((ACT_NOUN.find(([re]) => re.test(t.w)) || [0, []])[1])]), seen = new Map(own.map((w) => [w, f.lines.filter((v) => words(v.text).some((u) => sameWord(w, u))).length])), rare = (own.some((w) => seen.get(w) && !NOISE.test(w)) ? own.filter((w) => !NOISE.test(w)) : own).filter((w) => seen.get(w)).sort((p, q) => seen.get(p) - seen.get(q))[0], rank = (v) => { const u1 = words(v.text); return rare && u1.some((u) => sameWord(rare, u)) ? 1 + own.reduce((n, w) => n + (seen.get(w) && u1.some((u) => sameWord(w, u)) ? 1 / seen.get(w) : 0), 0) : 0; };
        const l = f.lines.filter((v) => /узрок|разлог|због|јер |сумњ|терет|образлож|утврдил\S* да|оцени\S* да/i.test(v.text) && !BASIS.test(v.text) && rank(v)).sort((a, b) => rank(b) - rank(a) || (b.d ? 1 : 0) - (a.d ? 1 : 0))[0]; const l2 = l || /\b(uhaps|optuz|osumnj|osudj|hapsen|pritvor)/.test(text) && f.lines.filter((v) => /(^|\s)сумњ|терет|за (кривично|дело)|због/i.test(v.text) && !BASIS.test(v.text) && !/нису саопшт|није саопшт/i.test(v.text)).sort((a, b) => (/сумњ|терет/i.test(b.text) ? 1 : 0) - (/сумњ|терет/i.test(a.text) ? 1 : 0))[0];
        put(l2 ? `${l ? 'Разлог који запис наводи' : 'За шта, по запису'}: ${dated(l2)}` : /због/i.test(c.title) ? '' : 'Реченица која наводи разлог у запису није нађена.', l2);
      }
      if (dead) { const l = f.lines.filter((v) => v.d && /погинул|усмрт|преминул|мртв/i.test(v.text) && /\d|двоје|троје|један|једна|четири|пет|шест|седам|осам/i.test(v.text) && !(day && day.older.includes(v))).sort((a, b) => lo(b.d) - lo(a.d) || (/\d+ (погинул|мртв|жрт)/i.test(b.text) ? 1 : 0) - (/\d+ (погинул|мртв|жрт)/i.test(a.text) ? 1 : 0))[0]; put(l ? `Број погинулих, последњи запис: ${dated(l)}` : 'Број погинулих у запису није издвојен.', l); }
      if (order) { const l = f.lines.filter((v) => /наредио|наредила|наложи[ол]|по налогу|организова\S* |организатор|налогодав/i.test(v.text) && !/тужилашт|суд\S* налож|суд\S* наред/i.test(v.text)).pop(); put(l ? `О налогу запис каже: ${dated(l)}` : 'Ко је наредио, запис не наводи.', l); }
      if (ruled) { const hint = m.body.map((t) => t.w), l = f.lines.filter((v) => /утврди|закључи|нашао|нашла|оценил|обустав|одлучи|пресуди|налаз|осудио|ослобо|укинуо/i.test(v.text)).sort((a, b) => words(b.text).filter((w) => hint.some((h) => sameWord(h, w))).length - words(a.text).filter((w) => hint.some((h) => sameWord(h, w))).length || (lo(a.d || 0) < lo(b.d || 0) ? 1 : -1))[0]; if (l) put(`Шта је утврђено или одлучено, по запису: ${dated(l)}`, l); }
      if (next) { const ahead = f.body.ev.filter((v) => v[3] && lo(v[0]) >= +today()).sort((a, b) => lo(a[0]) - lo(b[0]))[0]; put(ahead ? `Следеће заказано у запису: ${showDate(ahead[0]).replace(/\.$/, '')}: ${trim(ahead[1])}.` : 'Следећи термин нисам нашао у запису.'); }
      for (const p of phasesOf(text).filter(([name]) => /^(жалба|застарелост|помиловање|споразум|потерница|оптужни предлог|оптужница)$/.test(name))) { if (parts.some((v) => p[2].test(flat(v))) || p[2].test(flat(c.status))) continue; const l = f.lines.filter((v) => v.d && p[2].test(flat(v.text)) && !(p[3] && p[3].test(v.text))).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0]; put(l ? `${cap(p[0])}, по запису: ${dated(l)}` : `${cap(p[0])}: у том предмету нисам нашао у запису.`, l); }
      if (PART.trial.test(text)) { const l = f.lines.filter((v) => v.d && TRIAL.test(flat(v.text))).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0]; put(l ? `О суђењу запис каже: ${dated(l)}` : 'Почетак суђења нисам нашао у запису.', l); }
      put(`Стање предмета „${c.title}": ${trim(c.status)}${c.asOf ? ` (${showDate(c.asOf)})` : ''}.`.replace(/\.\)\.$/, '.)'));
      s2.how.push(`Предмет је изабран по речима ${x.quoted(m.by)}: ${c.title}`, 'Сваки део питања тражен је посебно; део који запис не садржи тако је и означен');
      const lead = parts.join(' ').replace(/\.\./g, '.');
      for (const e of list) recs.push(Object.assign({}, f.state, {text: `${e.name}. ${trim(f.legal(e) || f.role(e))}`, level: '', note: `Стање предмета: ${c.status}`}));
      return x.answer(s2, 'krivica', 'odgovor', `${HEAD}${lead}`, {lead: `${lead} ${CARE.guilt}`, note: 'Сајт не утврђује кривицу; то чини само правноснажна пресуда. Пренето је оно што је уписано у предмету.', records: [...recs, f.state].slice(0, 14), total: recs.length + 1, links: [{text: 'Цео предмет, са свим тачкама и учесницима', href: x.caseHref(c.id)}, ...m.close.slice(0, 2).map((v) => ({text: `Сличан предмет: ${v.c.title}`, href: x.caseHref(v.c.id)}))], actions: x.caseActions(c), gaps: ['Оптужница, истрага и притвор нису пресуда. Првостепена пресуда није коначна.', ...(m.close.length ? [`Сличне речи носе и: ${m.close.map((v) => `„${v.c.title}"`).join('; ')}.`] : [])], key: Object.assign({case: c.id}, day ? {date: day.l.d} : {})});
    }
    const unsureOf = (s, list) => x.answer(copy(s), 'nerazumljivo', 'odbijeno', 'Нисам сигуран. Да ли мислите на…', {nesiguran: true, options: list.map((f) => ({text: f.c.title, hint: f.c.status, pick: {}, q: `Докле је стигао предмет „${f.c.title}"?`})), links: [{text: 'Претрага целог сајта', href: 'index.html#/pretraga'}], how: ['Речи из питања показују на више предмета, па читалац бира.'], gaps: ['Избор није одговор: отвара га тек ваш додир.']});

    /* ---------- „колико је новца X добио од државе": every recorded kind on its own, the largest first, never added up ---------- */
    const SUM = /(\d[\d.,]*|пола|милијарду|милион)\s*(хиљад\S*|милион\S*|милијард\S*)?\s*(динар|евр|долар|РСД|EUR|USD|€)/gi;
    const KIND = [['Зајмови и кредити', /зај[амо]|кредит|позајм/i], ['Гаранције', /гаранциј/i], ['Одложен или опроштен порески дуг (то није исплата)', /порес|порез/i], ['Подстицаји и субвенције', /подстица|субвенц/i], ['Помоћ и донације', /донаци|помоћ|докапитализ|спонзор/i], ['Уговори и набавке', /уговор|набав|тендер|посао|послов|понуд|анекс|радов|предрачун/i]];
    const STATE = /аофи|држав|влад[аеиу]\b|министарств|пореск|буџет|града?\b|општин|јавн|агенциј|фонд|трезор|субвенциј|подстица|србијагас|телеком|епс\b|електропривред|путеви|коридор|железниц|јп\b/i;
    const eur = (text) => Math.max(0, ...[...text.matchAll(SUM)].map(([, n, big, cur]) => { let v = /^\d/.test(n) ? +(/,\d{1,2}$|,\d+$/.test(n) ? n.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(n) ? n.replace(/\./g, '') : n) : 1; if (/пола/i.test(n)) v = 0.5; if (/милијард/i.test(n)) v = 1e9; else if (/милион/i.test(n)) v = 1e6; if (/^хиљ/i.test(big || '')) v *= 1e3; if (/^милион/i.test(big || '')) v *= 1e6; if (/^милијард/i.test(big || '')) v *= 1e9; return /динар|рсд/i.test(cur) ? v / 117 : v; }).filter(Number.isFinite));
    async function kindsOf(e, span) {
      const keys = [...new Set([...(span || []).map((t) => t.w), ...(e.kind === 'p' ? [last(e)] : [...e.n, ...e.aliases.flat()])])].filter((w) => w.length > 2 && !x.isPlace(w) && !/^(media|medija|group|grupa|doo|tim|team|srbij\w*|company|international|kompanij\w*|televizij\w*|radio|firma|holding|novi|nova|grad)$/.test(w)), own = new Set(x.casesOf(e)), found = new Map(), seen = new Set();
      for (const c of x.caseList()) {
        const titled = words(c.title).some((v) => keys.some((k) => sameWord(k, v))); if (!keys.length) break; if (x.isVote(c) || !titled && !own.has(c) && e.kind === 'p') continue;
        const f = await file(c); for (const l of f.lines) {
          if (seen.has(l.text) || !eur(l.text) || !(titled && (e.kind !== 'p') || words(l.text).some((v) => keys.some((k) => sameWord(k, v)))) || !(STATE.test(l.text) || STATE.test(c.title)) || /казн|глоб|штет|пронађен\S* (новац|готов)|имовин|вредност\S* (стан|некретн)/i.test(l.text)) continue;
          // a newspaper that only reports the sum („Према Куриру", „Курир је известио") did not get it
          const w1 = words(l.text), hits1 = w1.map((v, i) => (keys.some((k) => sameWord(k, v)) ? i : -1)).filter((i) => i >= 0);
          if (hits1.length && e.kind !== 'p' && hits1.every((i) => { const src = /^(prema|navode?|navodi|javlja\w*|pis[eu]|prenos[ei]|preneo|kako)$/; return src.test(w1[i - 1] || '') || w1[i - 1] === 'i' && src.test(w1[i - 3] || '') || w1[i + 1] === 'je' && /^(izvesti\w*|objavi\w*|nave[ol]\w*|prene[ol]\w*|pisa[ol]\w*)$/.test(w1[i + 2] || ''); })) continue;
          // the name must be on the receiving side: a line in which it only pays or is mentioned beside another firm says nothing about it
          const kind = KIND.find(([, re]) => re.test(l.text)); if (!kind) continue;
          if (/(казн|захтев)\S* од/i.test(l.text)) continue;
          seen.add(l.text); const row = found.get(kind[0]) || {name: kind[0], lines: []}; row.lines.push(Object.assign({}, l, {eur: eur(l.text)})); found.set(kind[0], row);
        }
      }
      const rows = [...found.values()]; rows.forEach((r) => { r.lines.sort((a, b) => b.eur - a.eur); r.max = r.lines[0].eur; });
      return rows.sort((a, b) => b.max - a.max);
    }
    async function outletSum(span, s) { const q = `Колико је новца на медијским конкурсима добио ${span.map((t) => t.raw).join(' ')}`, a = await x.first(q, s.picks || {}); return a.type === 'mediji' && /^(odgovor|izbor)$/.test(a.status) ? a : null; }
    const FROM_STATE = /\b(drzav\w*|budzet\w*|javn\w* (novac|novca|para|pare)|od grada|od vlade|poresk\w* obveznik\w*|nas\w* par\w*)\b/;
    async function fromState(s, text) {
      if (!/\b(koliko|kol\w?ko|kolik[aio]|sta je sve|cime|koji novac|kakve pare)\b/.test(text) || !/\b(dobi\w*|dobij\w*|uze\w*|primi\w*|izvuk\w*|povuk\w*|dal[aoi]|dao|dat[aoi]?|daje|ise?plat\w*|plati\w*|placen\w*)\b/.test(text) || !/\b(par[aeu]|nov(ac|ca|cem|cu)|milion\w*|evra|dinara|kredit\w*|zaj\w*|subvencij\w*|pomoc\w*|lov[aeu])\b/.test(text) || !FROM_STATE.test(text) && !/\bdobi/.test(text) || /\bkonkurs|\bosudj|\bmit[ao]\b|\bprovizij|\bplat[aeu]\b/.test(text)) return null;
      const t = copy(s), spans = x.findActors(t, {people: true, others: true}).filter((f) => !f.span.every((v) => /^(drzav\w*|srbij\w*|vlad\w*|grad\w*|republik\w*)$/.test(v.w))); if (spans.length !== 1 || spans[0].partial) return null;
      const f = spans[0], left = s.t.filter((v) => !f.span.some((u) => u.at === v.at) && v.w.length > 2 && !STOP.has(v.w) && !GLUE.test(v.w) && !FROM_STATE.test(v.w) && !/^(kol\w*|dobi\w*|dobij\w*|uze\w*|primi\w*|izvuk\w*|povuk\w*|da\w{0,3}|ise?plat\w*|plati\w*|placen\w*|par[aeu]|nov\w*|milion\w*|evra|dinara|javn\w*|sve|ukupno|lov[aeu]|televizij\w*|tv|firm\w*|kompanij\w*|medij\w*|grad\w*|vlad\w*|nas\w*|poresk\w*|obveznik\w*|kredit\w*|zaj\w*|subvencij\w*|pomoc\w*)$/.test(v.w)); if (left.length || f.ents.length > 1) return null;
      const e = f.ents[0], rows = await kindsOf(e, f.span), media = e.kind === 'p' ? null : await outletSum(f.span, s); if (!rows.length) return null;
      const list = rows.slice(0, 5).map((r, i) => `${r.name}: ${r.lines.slice(0, i ? 1 : 2).map((l) => dated(l)).join(' ')}${r.lines.length > (i ? 1 : 2) ? ` (још ${r.lines.length - (i ? 1 : 2)} у делу „Цео одговор")` : ''}`);
      if (media) list.push(media.status === 'odgovor' ? `Медијски конкурси 2015–2022: ${x.number(media.key.rsd)} РСД за назив „${media.key.outlet}".` : 'Медијски конкурси 2015–2022: датотека има више назива тог медија, па износ није један.');
      const s2 = copy(s); s2.how.push(`Актер: ${e.name}`, 'Све врсте новца које записи помињу уз тај назив, највећа прва; поредак је по приближној вредности у еврима, а ништа није сабрано');
      const lead = `${e.name}, шта записи помињу, по врстама. Врсте нису сабране, јер нису исто: зајам се враћа, а уговор се плаћа за посао. ${list.join(' ')}`, records = rows.flatMap((r) => r.lines.map((l) => l.rec)), cases = [...new Map(rows.flatMap((r) => r.lines).map((l) => [l.c.id, l.c])).values()];
      return x.answer(s2, 'novac', 'odgovor', lead, {lead, records: records.slice(0, 14), total: records.length, note: 'Наведено је само оно што стоји у предметима и датотеци о медијским конкурсима. То није збир свег јавног новца.', gaps: ['Износи из различитих тачака нису сабирани: исти зајам може да стоји у више реченица.', ...(media ? ['Датотека о медијским конкурсима покрива 2015–2022.'] : [])], links: [...cases.slice(0, 4).map((c) => ({text: `Предмет: ${c.title}`, href: x.caseHref(c.id)})), {text: 'Прати новац', href: 'prati-novac.html'}], key: {actor: e.id, kinds: rows.map((r) => r.name), cases: cases.map((c) => c.id)}});
    }

    /* ---------- two named things side by side ---------- */
    async function compareTwo(s, text) {
      const cue = /\b(uporedi\w*|poredi\w*|poredjenj\w*|razlik\w*|naspram|protiv|vise|gore|teze|vec[aeiu]|dalje|brze|duze|pre)\b/.test(text), or = s.t.findIndex((t) => /^(ili|il|vs|naspram)$/.test(t.w)), and = /\b(uporedi\w*|poredi\w*|poredjenj\w*|razlik\w*|obojica|oba)\b/.test(text) ? s.t.findIndex((t) => /^(i|sa|s|a|od)$/.test(t.w) && s.t.indexOf(t) > 0) : -1, k = or > 0 ? or : and; if (k < 1 || !cue || /\b(glasa\w*|bolj\w*|izbor\w*|predsednik\w*)\b/.test(text)) return null;
      const WORDS = /^(uporedi\w*|poredi\w*|poredjenj\w*|razlik\w*|izmedju|vise|gore|teze|vec[iaeu]|dalje|brze|duze|stig\w*|otis\w*|dobi\w*|dobij\w*|par[ae]|nov\w{2,3}|drzav\w*|pros\w*|zaj\w*|kredit\w*|subvencij\w*|sud\w*|protiv|ko|sta|koji|koja|je|od|na|u|iz|kaznj\w*|osudj\w*|optuz\w*|pritvor\w*|slucaj\w*|predmet\w*|afer\w*|ukra\w*|star\w*|ima|imaju|imao|zavrsi\w*|pre|ili|vs|naspram|duzin\w*|kazn\w*|presud\w*)$/;
      const side = async (list, mate) => {
        const t = list.filter((v) => !WORDS.test(v.w) && !STOP.has(v.w)); if (!t.length || t.length > 5) return null;
        const c1 = copy(s, t), spans = x.findActors(c1, {people: true, others: true}), whole = spans.length === 1 && spans[0].span.length === t.length;
        if (whole && spans[0].ents.length === 1 && (spans[0].ents[0].kind === 'p' || /\b(par[ae]|novca|novac|zaj\w*|kredit\w*)\b/.test(text))) return {e: spans[0].ents[0], span: spans[0].span};
        if (whole && spans[0].ents.length > 1) { const live = spans[0].ents.filter((e) => mineOf(e).length); const near1 = mate ? live.filter((e) => mineOf(e).some((c) => mineOf(mate).includes(c))) : []; if (near1.length === 1) return {e: near1[0], span: spans[0].span, guess: true}; const acc = []; for (const e of live) if (await accused(e)) acc.push(e); if (acc.length === 1) return {e: acc[0], span: spans[0].span, guess: true}; if (acc.length > 1) { const homes = new Set(acc.flatMap((e) => mineOf(e).map((c) => c.id))); if (homes.size === 1) return {f: await file(mineOf(acc[0])[0])}; const fresh1 = acc.map((e) => ({e, d: Math.max(...mineOf(e).map((c) => +lo(c.asOf || 0)))})).sort((p, q) => q.d - p.d); return {e: fresh1[0].e, span: spans[0].span, guess: true}; } if (live.length !== 1) return null; return {e: live[0], span: spans[0].span, guess: true}; }
        const m = await matter(t); if (m && (!m.close.length || m.score.head === t.length)) return {f: m.f, close: m.close}; return whole ? {e: spans[0].ents[0], span: spans[0].span} : null;
      };
      let a = await side(s.t.slice(0, k)), b = await side(s.t.slice(k + 1)); if (b && b.e && !b.guess && !(a && a.e && !a.guess)) a = await side(s.t.slice(0, k), b.e); else if (a && a.e && !a.guess && !(b && b.e && !b.guess)) b = await side(s.t.slice(k + 1), a.e);      // two people of one case belong together
      if (!a || !b || (a.e && a.e === b.e) || (a.f && b.f && a.f === b.f)) return null;
      const money = /\b(par[ae]|novca|novac|milion\w*|kredit\w*|zaj\w*|subvencij\w*)\b/.test(text), recs = [], links = [], ids = [], step = asked(s.t.filter((t) => !WORDS.test(t.w) || STAGE.convict.ask.test(t.w) || STAGE.charge.ask.test(t.w) || STAGE.custody.ask.test(t.w))) || 'guilt';
      const tell1 = async (v) => {
        if (money && v.e) {
          const rows = await kindsOf(v.e, v.span), media = v.e.kind === 'p' ? null : await outletSum(v.span, s); recs.push(...rows.slice(0, 3).map((r) => r.lines[0].rec)); links.push({text: `Подаци: ${v.e.name}`, href: x.actorHref(v.e)}); ids.push(v.e.id);
          const list = rows.slice(0, 3).map((r) => `${small(r.name)}: ${dated(r.lines[0])}`); if (media) list.push(media.status === 'odgovor' ? `медијски конкурси 2015–2022: ${x.number(media.key.rsd)} РСД за назив „${media.key.outlet}".` : 'медијски конкурси 2015–2022: више назива у датотеци, па један износ не постоји.');
          return `${v.e.name}: ${list.length ? list.join(' ') : 'у предметима на сајту нема уписаног износа.'}`;
        }
        if (v.e) { const F = await Promise.all(mineOf(v.e).map(file)), r = await tell(v.e, F, step, true); recs.push(...r.used.map((l) => l.rec), ...r.got.slice(0, 2).map((g) => Object.assign({}, g.f.state, {text: `${g.f.c.title}. Улога у запису: ${g.role}`, level: '', note: `Стање предмета: ${g.f.c.status}`}))); links.push({text: `Профил: ${v.e.name}`, href: x.actorHref(v.e)}); ids.push(v.e.id); return `${v.guess ? `Презиме носи више особа; прочитано као ${v.e.name}. ` : ''}${r.text}`; }
        const l = latest(v.f); recs.push(v.f.state, ...(l ? [l.l.rec] : [])); links.push({text: `Предмет: ${v.f.c.title}`, href: x.caseHref(v.f.c.id)}); ids.push(v.f.c.id);
        return `„${v.f.c.title}": ${trim(v.f.c.status)}.${l ? ` Последњи запис о поступку: ${dated(l.l)}` : ''}${v.close && v.close.length ? ` Сличне речи носи и предмет „${v.close[0].c.title}".` : ''}`;
      };
      const left = await tell1(a), right = await tell1(b), s2 = copy(s); s2.how.push('Два имена из питања прочитана су одвојено и стављена једно поред другог', 'Сајт не рангира и не сабира');
      const lead = `Једно поред другог, без оцене ко је испред. 1) ${left} 2) ${right}`;
      return x.answer(s2, money ? 'novac' : 'krivica', 'odgovor', lead, {lead: `${lead}${money ? '' : ` ${CARE.guilt}`}`, records: recs.slice(0, 12), total: recs.length, note: money ? 'Врсте новца нису исто и нису сабране.' : 'Сајт не утврђује кривицу и не оцењује који је случај тежи.', links, gaps: ['Поређење обухвата само оно што је уписано на сајту.'], key: {sides: ids}});
    }

    /* ---------- the victim ---------- */
    const KILL = /\b(usmrti\w*|pregazi\w*|smrt|ubi[ol]\w*|ubij\w*|ubistv\w*|pobi[ol]\w*|likvidira\w*|atentat\w*|umori\w*|smaknu\w*)\b/, VICTIM = /жртв|убијен|усмрћен|погинул(?!их)/i;
    /* „Ко је убио X": the killed person of the record comes before anybody who only shares the name. */
    async function killed(s, text) {
      const m = /^(?:a |e )?(?:jel |da li )?(?:se )?(?:zna )?(?:se )?(?:ko (?:je|su) (?:to |sve |bre |ono )?(?:ubi\w*|pobi\w*|likvidira\w*|smaknu\w*|upuca\w*|odgovoran za (?:ubistvo|atentat)|osudjen\w* za (?:ubistvo|atentat)|naredi\w* (?:ubistvo|atentat)|naruci\w* (?:ubistvo|atentat))|ko (?:stoji )?iza ubistva|ubice|ubica|ubistvo|(?:ko je |ko su )?pregazi\w*|smrt|atentat na|ko su ubice) (.+)$/.exec(text); if (!m) return null;
      const said = words(m[1].split(/ (?:i|a|ko|jel|da|dal|gde|kad|sta|je|su|osudj\w*|presud\w*)(?= |$)/)[0]).filter((w) => w.length > 2 && !STOP.has(w) && !GLUE.test(w) && !/^(novinar\w*|premijer\w*|politicar\w*|predsedni\w*|ubistv\w*|srps\w*|onog|onu)$/.test(w)); if (!said.length || said.length > 4) return null;
      const fix = (w) => strip(w) || w, fits = (w, v) => sameWord(fix(w), v) || same(fix(w), v);
      const rows = [];
      for (const c of x.caseList()) {
        if (x.isVote(c)) continue;
        const f = await file(c), victim = c.people.map(([n]) => x.entities()[n]).find((e) => VICTIM.test(f.role(e)) && said.every((w) => e.n.some((v) => fits(w, v)))), title = words(c.title), headed = KILL.test(title.join(' ')) && said.every((w) => title.some((v) => fits(w, v)));
        const lines = f.lines.filter((l) => { const w = words(l.text), at = w.findIndex((v) => fits(said[said.length - 1], v)); return at >= 0 && said.every((q) => w.some((v) => fits(q, v))) && KILL.test(w.slice(Math.max(0, at - 8), at + 9).join(' ')); });
        if (victim || headed || lines.length) rows.push({f, n: (victim ? 4 : 0) + (headed ? 3 : 0) + (lines.length ? 1 : 0), victim, lines});
      }
      rows.sort((a, b) => b.n - a.n || b.lines.length - a.lines.length);
      const s2 = copy(s); s2.how.push('Питање о убиству: тражи се жртва наведена у предмету, а не особа истог презимена');
      const name = s.t.filter((t) => said.includes(t.w) || said.some((w) => words(t.raw).includes(w))).map((t) => t.raw).join(' ');
      if (!rows.length) {
        // „ко је убио …" about a thing, not a person, belongs to the other readings
        if (!said.some((w) => x.isName(fix(w)) || x.isName(w)) && x.caseList().some((c) => said.some((w) => [...c.vocab, ...c.wide].some((v) => sameWord(w, v))))) return null;
        return x.answer(s2, 'krivica', 'nema', `На сајту нема записа о убиству особе под именом „${name}". То не значи да се није догодило ни да нема поступка. Особа истог или сличног имена у регистру функционера није та особа.`, {gaps: ['Списак покрива само предмете обрађене на сајту.'], links: [{text: 'Сви предмети', href: 'index.html#/slucajevi'}]});
      }
      const top = rows[0], c = top.f.c, people = c.people.map(([n]) => x.entities()[n]).filter((e) => e.kind === 'p' && party(top.f, e));
      if (top.n < 3) { const l = top.lines.sort((a, b) => (lo(a.d || 0) < lo(b.d || 0) ? 1 : -1))[0]; return x.answer(s2, 'krivica', 'odgovor', `Сајт нема посебан предмет о том убиству. Помиње се у предмету „${c.title}". ${dated(l)}`, {records: rows.slice(0, 4).map((r) => r.lines[0].rec), total: rows.length, note: 'Реченица је пренета из записа.', gaps: ['Ко је одговоран, овде није утврђено.'], links: [{text: `Предмет: ${c.title}`, href: x.caseHref(c.id)}], key: {case: c.id}}); }
      const group = (re, not) => people.filter((e) => re.test(top.f.legal(e)) && !(not && not.test(top.f.legal(e))));
      const guilty = group(/правноснажн\S* осу|правоснажн\S* осу/i, /није|ослоб/i), freed = group(/ослоб/i), names = (list) => list.map((e) => `${e.name}${top.f.months(e) && guilty.includes(e) ? ` (${length(top.f.months(e))})` : ''}`).join(', ');
      const lead = `${c.outcome === 'CONVICTED_FINAL' || guilty.length ? `Правноснажна осуда постоји${guilty.length ? `: ${names(guilty)}` : ''}.` : 'Ко је извршилац, правноснажном пресудом у запису није утврђено.'}${freed.length ? ' Оптужени из тог предмета су правноснажно ослобођени.' : ''} Стање предмета „${c.title}": ${trim(c.status)}.`;
      return x.answer(s2, 'krivica', 'odgovor', `${HEAD}${lead}`, {lead, note: 'Сајт не утврђује кривицу; пренето је оно што је уписано у предмету.', records: [top.f.state, ...top.lines.slice(0, 4).map((l) => l.rec)], total: 1 + Math.min(4, top.lines.length), links: [{text: 'Цео предмет, са свим тачкама и учесницима', href: x.caseHref(c.id)}], actions: x.caseActions(c), gaps: ['Налогодавци и позадина могу бити непознати и када осуда постоји.'], key: {case: c.id}});
    }

    /* ---------- what happened in a stretch of time: „кога су ухапсили прошле недеље", „хапшења после избора" ---------- */
    const DEEDS = [[/^(uhap[sš]\w*|uapsen\w*|hapsen\w*|hapsi\w*|pohaps\w*|priveden\w*|prive[ol]\w*)$/, /\b(?<!bice )(uhapsen\w*|uhapsi\w*|pohapsen\w*|priveden\w*)\b/, 'о хапшењу'], [/^(optuz\w*|osumnjic\w*)$/, /\b(optuznic\w*|optuzni predlog\w*|optuzen\w*|optuzn\w* akt\w*)\b/, 'о оптужници'], [/^(osudj\w*|osudi\w*|presud\w*)$/, /\b(osudjen\w*|osudi\w*|presud\w*)\b/, 'о пресуди или осуди'], [/^(smenj\w*|razres\w*|ostavk\w*|otkaz\w*|smenil\w*)$/, /\b(smenjen\w*|razresen\w*|razresi\w*|ostavk\w*)\b/, 'о оставци или разрешењу']];
    const pastVote = () => Math.max(0, ...x.caseList().filter((c) => !x.isVote(c) && /избори/i.test(c.title)).flatMap((c) => c.events.map(([d]) => +d)).filter((d) => String(d).length === 8 && d <= +today()));
    async function voteDay() {
      const days = []; for (const c of x.caseList().filter((v) => !x.isVote(v) && /избори/i.test(v.title))) { const {body} = await x.caseFile(c); for (const e of body.ev) if (/^Дан гласања/.test(e[1]) && String(e[0]).length === 8 && String(e[0]) <= today()) days.push(String(e[0])); }
      return days.sort().pop() || '';
    }
    async function spell(s, text) {
      const back = (n) => { const t = today(), d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6) - n)); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
      if (/\b(posle|nakon|od) (\w+ )?(izbora|glasanja)\b/.test(text) && !/\b(lokaln|predsednick|pokrajinsk|beogradsk)/.test(text)) { const d = await voteDay(); if (d) return {a: d, b: today(), text: `после избора ${showDate(d)}`, used: /^(posle|nakon|od|izbora|glasanja|parlamentarn\w*|poslednj\w*|zadnj\w*|ovih)$/}; }
      if (/\b(prosl\w*|ove|ovoj|poslednj\w*|zadnj\w*) nedelj/.test(text)) return {a: back(/\bprosl/.test(text) ? 14 : 7), b: today(), text: `од ${showDate(back(/\bprosl/.test(text) ? 14 : 7))}`, used: /^(prosl\w*|ov[eo]j?|poslednj\w*|zadnj\w*|nedelj\w*|u)$/};
      if (/\b(skoro|nedavno|ovih dana|poslednjih dana|zadnjih dana|u poslednje vreme|u zadnje vreme|najnovij\w*|poslednj[aeiu]|sad skoro)\b/.test(text)) return {a: back(30), b: today(), text: `у последњих 30 дана, од ${showDate(back(30))}`, used: /^(skoro|nedavno|ovih|dana|poslednj\w*|zadnj\w*|vreme|najnovij\w*|sad)$/};
      if (/\b(danas|juce|jutros|sinoc)\b/.test(text)) return {a: back(2), b: today(), text: `од ${showDate(back(2))}`, used: /^(danas|juce|jutros|sinoc)$/};
      const t = copy(s); x.readTime(t); // „у децембру" without a year: the last one that has begun
      if (!t.time && t.monthOnly) { const now2 = today(), y = +now2.slice(0, 4) - (t.monthOnly > +now2.slice(4, 6) ? 1 : 0), ym = `${y}${String(t.monthOnly).padStart(2, '0')}`; return {a: lo(ym), b: hi(ym), text: `${showDate(ym)}, последњи такав месец`, left: new Set(t.t.filter((v) => !v.used).map((v) => v.at))}; }
      return t.time && !t.time.now ? Object.assign({}, t.time, {left: new Set(t.t.filter((v) => !v.used).map((v) => v.at))}) : null;
    }
    async function during(s, text, picks) {
      const deed = DEEDS.find(([re]) => s.t.some((t) => re.test(t.w)));
      if (!deed && /^(a |e )?(sta|sto) (se |je )(se |je |sve )*(bilo|desi\w*|dogodi\w*|desava\w*|menja\w*|promeni\w*)? ?(posle|nakon|od) (\w+ )?(izbora|glasanja)$/.test(text)) { const a = await x.settle('šta se promenilo posle izbora', picks); return a.status === 'odgovor' ? Object.assign(a, {q: s.q}) : null; }
      if (!deed || !/^(a |e )?(ko|koga|kog|koliko|kol\w*k\w*|ima li|jel|da li|sta|kakv\w*|koja|uhap\w*|hapsen\w*|optuz\w*|presud\w*|ostavk\w*|najnovij\w*|poslednj\w*|\w+ (uhap\w*|hapsen\w*)$)/.test(text)) return null;
      let time = await spell(s, text);
      if (!time) { if (!/^(a |e )?(\w+ )?(uhap\w*|hapsen\w*|ko je (sve )?uhap\w*|koga su (sve )?uhap\w*)/.test(text) && !/\b(ima li|bilo) hapsen/.test(text) || !s.t.some((t) => x.isPlace(t.w)) || named(s).spans.length) return null; time = {a: '19000101', b: today(), text: 'од почетка записа', used: /^$/, all: true}; }
      const left = s.t.filter((t) => t.w.length > 1 && !STOP.has(t.w) && !GLUE.test(t.w) && !deed[0].test(t.w) && !(time.used ? time.used.test(t.w) : !time.left.has(t.at)) && !/^(sve|svi|bilo|ima|ljud\w*|osob\w*|koliko|kol\w*k\w*|novih|nov[ae]|politicar\w*|funkcioner\w*|podne[ol]\w*|da[ol]|dal[aeio]|dobi\w*|od|do|godin\w*|mesec\w*)$/.test(t.w));
      const hits = [];
      for (const c of x.caseList()) {
        if (x.isVote(c) || !left.every((t) => [...c.vocab, ...c.wide].some((v) => sameWord(t.w, v)))) continue;
        const f = await file(c); for (const l of f.lines) if (l.d && l.d.length > 4 && lo(l.d) >= time.a && lo(l.d) <= time.b && deed[1].test(flat(l.text)) && !(deed[2] === 'о хапшењу' && /(^|\s)(није|нису|нема|без)\s+(\S+\s+){0,3}(ухапш|хапш|привед)/i.test(l.text))) hits.push(l);
      }
      if (left.length && !hits.length && !(time.all && left.length === 1)) return null;
      hits.sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1));
      const s2 = copy(s); s2.how.push(`Време: ${time.text}`, `Тражене су реченице ${deed[2]}`);
      const cases = [...new Map(hits.map((l) => [l.c.id, l])).values()];
      if (!hits.length) return x.answer(s2, 'dogadjaji', 'nema', `На сајту нема тачке ${deed[2]} ${time.all ? `за реч ${x.quoted(left)}` : time.text}. То не значи да се није догодило.`, {gaps: ['Списак покрива само предмете обрађене на сајту.'], key: {n: 0}});
      const lead = `${time.all ? `За реч ${x.quoted(left)}` : /^(од|после|пре|у последњих)/.test(time.text) ? cap(time.text) : `Време: ${time.text.replace(/[.]?$/, '.')} Уписане`}${time.all || /^(од|после|пре|у последњих)/.test(time.text) ? ' уписане' : ''} су тачке ${deed[2]} у ${count(cases.length, 'предмету', 'предмета', 'предмета')}. ${cases.slice(0, 4).map(dated).join(' ')}${cases.length > 4 ? ` И још ${cases.length - 4}, на списку испод.` : ''}`;
      return x.answer(s2, 'dogadjaji', 'odgovor', lead, {lead, records: hits.slice(0, 15).map((l) => l.rec), total: hits.length, note: 'Списак покрива само предмете обрађене на сајту, не сва хапшења и пресуде у земљи.', gaps: ['Оптужница, истрага и притвор нису пресуда. Првостепена пресуда није коначна.'], links: cases.slice(0, 5).map((l) => ({text: `Предмет: ${l.c.title}`, href: x.caseHref(l.c.id)})), key: {n: hits.length, cases: cases.map((l) => l.c.id)}});
    }

    /* ---------- „нови министар", „претходни директор", „председник после Тадића" ---------- */
    /* „Нови": the holder since the last vote. When the record has only the one from before it, that is said first, with the last step of the change. */
    async function fresh(a, q) {
      const F = await x.load('funkcije.json'), day = await voteDay(), name = (a.key.names || [])[0], rows = Object.entries(F.heads).filter(([k, h]) => (k === a.key.office || h.l === a.key.office) || !a.key.office && h.r.some((r) => r[2] === name) && a.sentence.includes(h.l)).flatMap(([, h]) => h.r).filter((r) => r[2] === name && r[3]);
      const from = rows.map((r) => String(lo(r[3]))).sort().pop() || '';
      if (a.status === 'izbor' || !day || from >= day || !/ministar|premijer|vlad/.test(flat(`${q} ${a.sentence}`)) || /gradonacel|opstin/.test(flat(q))) return Object.assign(a, {q});
      const rank = (l) => (/предложи|изабра|положи/i.test(l.text) && !/неслужбен|не именуј|најави/i.test(l.text) ? 1 : 0);
      let step = null; for (const c of x.caseList()) { if (x.isVote(c) || String(c.asOf) < day || !/влас|влад/i.test(c.title)) continue; const f = await file(c); for (const l of f.lines) if (l.d && lo(l.d) >= day && /мандатар|нов\S* влад/i.test(l.text) && (!step || rank(l) > rank(step) || rank(l) === rank(step) && lo(l.d) > lo(step.d))) step = l; }
      const intro = `Нови носилац после избора ${showDate(day)} није уписан.${step ? ` ${dated(step)}` : ''}`;
      return Object.assign(a, {q, lead: `${intro} ${a.lead || a.sentence}`, sentence: `${intro} ${a.sentence}`, records: [...(step ? [step.rec] : []), ...a.records], total: (a.total || a.records.length) + (step ? 1 : 0)});
    }
    async function holder(s, text, picks) {
      const title = s.t.find((t) => x.isTitle(t.w)), call = /^(a |e )?kako se (zove|zvao|zvala) /.exec(text);
      if (title && call) { const a = await x.settle(`ko je ${/zva/.test(call[2]) ? 'bio ' : ''}${s.t.slice(s.t.findIndex((t) => /^zv|^zove/.test(t.w)) + 1).map((t) => t.raw).join(' ')}`, picks); return a.status === 'odgovor' || a.status === 'nema' ? Object.assign(a, {q: s.q}) : null; }
      // „ко је премијер сад": the last recorded holder may be from before the vote; the step of the change that is on record is told as well
      if (title && /^(a |e )?ko (je|nam je) (sad |sada |trenutno |danas )?(premijer|predsednik vlade)( srbije| vlade srbije)?( sad| sada| trenutno| danas)?$/.test(text)) { const a = await x.settle(s.q, picks); if (a.status !== 'odgovor' || !a.key.names || a.key.names.length !== 1) return null; const was = [a.lead || a.sentence, a.sentence], b = await fresh(a, s.q), cut = (v, w) => (v !== w && v.endsWith(` ${w}`) ? `${w} ${v.slice(0, -w.length - 1)}` : v); if (b.lead) b.lead = cut(b.lead, was[0]); b.sentence = cut(b.sentence, was[1]); return b; }
      if (!title || !/^(a |e )?(ko|koji) (je|su|nam|ce) /.test(text)) return null;
      const NEW = /^(nov\w{1,3}|nov|sadasnj\w*|aktueln\w*|trenutn\w*|danasnj\w*|novoizabran\w*)$/, OLD = /^(star[iauo]\w{0,2}|prosl\w{1,3}|bivs\w{1,3}|prethodn\w{1,3}|predjasnj\w*|raniji)$/, mark = s.t.find((t) => NEW.test(t.w) || OLD.test(t.w)), raw = (list) => list.map((t) => t.raw).join(' ');
      if (mark && !(s.t[s.t.indexOf(mark) + 1] && /^(sad|beograd|pazar|varos|knezevac|becej|pazov|crnj)/.test(s.t[s.t.indexOf(mark) + 1].w))) {
        const core = s.t.filter((t) => t !== mark && !/^(sad|sada|taj|ovaj|nam|to|bre|je|ko|koji|bio|bila|izabran\w*|postao|postala)$/.test(t.w)), a = await x.settle(`ko je ${raw(core)}`, picks);
        if (a.status !== 'odgovor' || !a.key.names || a.key.names.length !== 1) return NEW.test(mark.w) && /^(odgovor|nema|izbor)$/.test(a.status) ? fresh(a, s.q) : null;
        if (NEW.test(mark.w)) return fresh(a, s.q);
        const b = await x.settle(`ko je bio ${raw(core)} pre osobe ${a.key.names[0]}`, picks); return /^(odgovor|nema)$/.test(b.status) ? Object.assign(b, {q: s.q}) : null;
      }
      const side = s.t.findIndex((t) => /^(pre|posle|nakon)$/.test(t.w)), bare = s.t.filter((t) => !STOP.has(t.w) && !GLUE.test(t.w)); if (side < 1 || !/^predsednik\w*$/.test(title.w)) return null;
      const f = named(copy(s, s.t.slice(side + 1))); if (f.spans.length !== 1 || bare.some((t) => t !== title && !/^(pre|posle|nakon)$/.test(t.w) && !f.spans[0].span.some((v) => v.at === t.at))) return null;
      // which presidency: the one that person held; the state before a body when both are on record
      const F = await x.load('funkcije.json'), e = f.spans[0].ents, held = [['predsednik-republike', 'predsednik republike'], ['premijer', 'premijer'], ['predsednik-vlade', 'predsednik vlade'], ['predsednik-skupstine', 'predsednik skupstine']].filter(([k]) => F.heads[k] && F.heads[k].r.some((r) => e.some((v) => v.name === r[2]) || f.spans[0].span.every((t) => words(r[2]).some((v) => same(t.w, v)))));
      if (!held.length) return null;
      const a = await x.settle(`ko je bio ${held[0][1]} ${s.t[side].w} ${raw(f.spans[0].span)}`, picks);
      // an acting holder of a few weeks is not the whole answer: the next one is added
      const h = F.heads[held[0][0]], got = a.status === 'odgovor' && s.t[side].w !== 'pre' && a.key.names && h.r.filter((r) => r[2] === a.key.names[0] && r[4]).sort((p, q) => (lo(p[3]) < lo(q[3]) ? 1 : -1))[0];
      if (got && Date.UTC(+hi(got[4]).toString().slice(0, 4), +hi(got[4]).toString().slice(4, 6), +hi(got[4]).toString().slice(6)) - Date.UTC(+String(lo(got[3])).slice(0, 4), +String(lo(got[3])).slice(4, 6), +String(lo(got[3])).slice(6)) < 9e9) {
        const next = h.r.filter((r) => r[3] && lo(r[3]) >= lo(got[4]) && r[2] !== got[2]).sort((p, q) => (lo(p[3]) < lo(q[3]) ? -1 : 1))[0];
        if (next) for (const k of ['lead', 'sentence']) if (a[k]) a[k] = `${trim(a[k])}. Затим ${next[2]}, од ${showDate(next[3])}`;
      }
      return /^(odgovor|nema)$/.test(a.status) ? Object.assign(a, {q: s.q, how: [`Председник чега: ${F.heads[held[0][0]].l}, јер је ту функцију та особа имала`, ...a.how]}) : null;
    }

    /* „Од кад је X у влади": the offices with their days, not the description of the profile. */
    async function led(s, text, picks) {
      if (!/^(a )?ko (je |su |sad\w* )*(vodi\w*|upravlja\w*|rukovodi\w*)\b/.test(text) || /\b(istrag\w*|postup\w*|predmet\w*|slucaj\w*|list[aeu]|spor\w*|sudjenj\w*)\b/.test(text)) return null;
      const old = await x.settle(s.q, picks); if (old.type === 'funkcija' && old.status === 'odgovor') return old;
      for (const post of ['direktor', 'gradonacelnik', 'ministar', 'predsednik']) {
        const a = await x.settle(s.t.filter((t) => t.w !== 'je').map((t) => (/^(vodi|upravlja|rukovodi)/.test(t.w) ? (/(la|li|o)$/.test(t.w) ? `je bio ${post}` : `je ${post}`) : t.raw)).join(' '), picks);
        if (a.type === 'funkcija' && a.status === 'odgovor') return Object.assign(a, {how: [`„Водити" је прочитано као функција: ${a.key.office || post}`, ...a.how]});
      }
      return null;
    }
    async function since(s, text, picks) {
      if (!(/\bdokle\b/.test(text) && s.t.some((t) => x.isTitle(t.w))) && (!/\b(od kad|od kada|otkad|koliko dugo|koliko je dugo)\b/.test(text) || !/\b(vlad[aiu]|vlasti|politic\w*|ministarstv\w*|skupstin\w*|funkcij\w*)\b/.test(text))) return null;
      const got = named(s); if (got.spans.length !== 1 || got.spans[0].ents.length !== 1 || got.typo) return null;
      const a = await x.settle(`funkcije ${got.spans[0].ents[0].name}`, picks); return a.status === 'odgovor' ? Object.assign(a, {q: s.q}) : null;
    }

    /* „Јел X и даље премијер", „јел X смењен", „јел X дао оставку": the holder of the office today, or the recorded end. */
    const LEFT = /^(presta[ol]\w*|smenj\w*|smeni\w*|razres\w*|ostavk\w*|otisa[ol]|otisl\w*|otpusten\w*)$/;
    async function still(s, text, picks) {
      if (!/^(jel|da li|dal|dali|a jel|zar|je l|kad|kada)\b/.test(text) && !/\b(ili ne|il ne|jel|i dalje|jos uvek)\b/.test(text)) return null;
      const title = s.t.find((t) => x.isTitle(t.w)), left = s.t.find((t) => LEFT.test(t.w)), on = /\b(i dalje|jos uvek|jos|sad|sada|trenutno|ostao|ostala)\b/.test(text); if (!left && !title) return null;
      const got = named(s), one = got.spans.length === 1 && !got.typo && got.spans[0].ents.length === 1 && !got.spans[0].partial;
      if (!one && !(title && !left && !got.spans.length)) return null;
      const e = one ? got.spans[0].ents[0] : null, named2 = one ? [] : s.t.filter((t) => x.isName(t.w) && !x.isTitle(t.w)), rest = got.rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !GLUE.test(t.w) && !named2.some((v) => v.at === t.at) && !(left && t.at === left.at) && !/^(jos|uvek|dalje|ostao|ostala|dao|dala|davao|davala|bude|podne[ol]\w*|ili|il|funkcij\w*|mest\w*)$/.test(t.w));
      // „јел X министар": the offices of that person, with their days
      if (title && !left && !on) {
        if (!one || /^(a )?(kad|kada)\b/.test(text) || rest.some((t) => t.at !== title.at)) return null;
        if ((await x.settle(s.q, picks)).status === 'odgovor') return null;      // the older reading already finds that one office
        const a = await x.settle(`funkcije ${e.name}`, picks); return a.status === 'odgovor' ? Object.assign(a, {q: s.q}) : null;
      }
      if (title && !left) {
        const a = await x.settle(`ko je sada ${rest.map((t) => t.raw).join(' ')}`, picks); if (a.type !== 'funkcija' || a.status !== 'odgovor' || !a.key.names || a.key.names.length !== 1) return null;
        if (!e && !named2.length) return null;
        const same1 = e ? a.key.names[0] === e.name : named2.every((t) => words(a.key.names[0]).some((v) => sameWord(t.w, v) || t.w === v)), open = /не потврђује ко је/.test(a.sentence), intro = same1 ? (open ? `По последњем запису да, али каснији дан није потврђен.` : 'Да, по запису.') : `По запису не: ту функцију сада има ${a.key.names[0]}.`;
        return Object.assign(a, {q: s.q, lead: `${intro} ${a.lead || a.sentence}`, sentence: `${intro} ${a.sentence}`});
      }
      if (rest.some((t) => !x.isTitle(t.w))) return null;
      const lines = []; for (const c of mineOf(e)) { const f = await file(c); for (const l of f.lines) if (l.d && beside(e, /\b(smenj\w*|razresen\w*|razresi\w*|ostavk\w*|razresenj\w*)\b/, l.text)) lines.push(l); }
      lines.sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1));
      const b = await x.settle(`funkcije ${e.name}`, picks), s2 = copy(s); if (!lines.length && b.status !== 'odgovor') return null;
      s2.how.push(`Особа: ${e.name}`, 'Питање о смени или оставци: тражена је реченица о томе, па крај уписаног мандата');
      const said = lines.length ? `У запису стоји: ${dated(lines[0])}` : `${e.name}: на сајту нисам нашао запис о смени или оставци.`, off = b.status === 'odgovor' ? ` Уписане функције: ${trim(b.sentence.replace(`${e.name}: `, ''))}.` : '';
      return x.answer(s2, 'funkcije-osobe', 'odgovor', `${said}${off}`, {records: [...lines.slice(0, 3).map((l) => l.rec), ...(b.status === 'odgovor' ? b.records : [])].slice(0, 12), total: lines.length + (b.total || 0), note: 'Крај мандата који није уписан не значи да функција и даље траје.', links: b.links, key: {person: e.id}, gaps: b.gaps});
    }

    /* ---------- „како да …": the page of this site, or the body, that does it ---------- */
    const HOW = [
      [/\b(mit[aou]?|korupcij\w*|kradj\w*|namest\w*|prevar\w*)\b/, /\bprijav\w*\b/, 'То није питање о запису на сајту. Пријаве корупције примају полиција, јавно тужилаштво и Агенција за спречавање корупције.', [['Надлежни', 'nadlezni.html']]],
      [/\b(papir\w*|dokument\w*|informacij\w* od javnog|zahtev\w*|ugovor\w*|podat\w*)\b/, /\b(traz\w*|zatraz\w*|dobi\w*|izvuc\w*|posalj\w*|podnes\w*|podnet\w*|podnos\w*|pisem|napis\w*|vidim|uzm\w*)\b/, 'Документ тражите захтевом за информације од јавног значаја. На страници „Затражи документ" изаберете предмет и добијете готов текст захтева и адресу органа. Орган по закону одговара у року од 15 дана.', [['Затражи документ', 'trazi.html']]],
      [/\b(imovin\w*|zaradj\w*|plat[aeu]|prihod\w*|nekretnin\w*|stanov\w*)\b/, /\b(vid\w*|prover\w*|nadj\w*|nac\w*|pogleda\w*|pise|traz\w*|sazna\w*|procita\w*)\b/, 'Пријаве имовине и функције функционера стоје у регистру на овом сајту: упишите име и отворите профил.', [['Регистар имовине', 'index.html#/registar-imovine']]],
      [/\b(firm\w*|preduzec\w*|kompanij\w*|vlasni\w*)\b/, /\b(prover\w*|vid\w*|nadj\w*|nac\w*|sazna\w*|traz\w*|pogleda\w*)\b/, 'Званичне податке о фирми, оснивачима и заступнику има Агенција за привредне регистре. На овом сајту фирма постоји само ако је у неком предмету или вези; потражите је по имену.', [['Претрага сајта', 'index.html#/pretraga'], ['Прати новац', 'prati-novac.html']]],
      [/\b(gresk\w*|ispravk\w*|netacn\w*|demant\w*)\b/, /\b(prijav\w*|posalj\w*|jav\w*|isprav\w*|trazi\w*)\b/, 'Исправка се тражи преко податка за контакт на страници о сајту, уз извор који показује грешку.', [['Досије', 'index.html']]],
      [/\b(nadlez\w*|zalb\w*|zali\w*|obrat\w*|pomoc\w*)\b/, /\b(kome|kom|gde|kako)\b/, 'Коме се шта пријављује и ко је надлежан пише на страници „Надлежни".', [['Надлежни', 'nadlezni.html']]],
    ];
    function howTo(s, text) {
      if (!/\b(kako|gde|kome) (ja |sam )?(da|mogu|mozemo|se|moze|cu|prijav\w*)\b/.test(text) || /\bprijavi\w* (korupcij|mit)/.test(text) || /\bglasa/.test(text)) return null;
      const h = HOW.find(([a, b]) => a.test(text) && b.test(text)) || (/^(a |e )?((kako|gde) (da|mogu da|mozemo da|bih|ja da)|(kako|gde) se (vid\w*|prijav\w*|podnos\w*|traz\w*|dobij\w*)) /.test(text) && !named(s).spans.length ? [0, 0, 'То није питање о запису на сајту, па на њега немам одговор. Коме се шта пријављује пише на страници „Надлежни", а упутства за алате на почетној страни.', [['Надлежни', 'nadlezni.html'], ['Почетна', 'index.html']]] : null); if (!h) return null;
      return x.answer(copy(s), 'nejasno', 'odbijeno', h[2], {uputstvo: true, links: h[3].map(([t, href]) => ({text: t, href})), note: '', how: ['Питање „како да…" води на страницу или орган који то ради, не на запис о предмету']});
    }

    /* ---------- „зашто": only a sentence that states a reason for that very act; otherwise what is recorded, and that the reason is not ---------- */
    const CAUSE = /\b(na osnovu|zbog|usled|jer|uzrok\w*|razlog\w*|obrazloz\w*|zato sto|posto|nakon sto|uz obrazlozenje|smatra\w* da|(sud|vece|tuzilastvo|komisija|trezor|ofac)( \w+){0,3} (nave[ol]\w*|oceni\w*|smatra\w*)( je)? da)\b/;
    const DONE = [[/^(pa[ol]\w*|pada|srusi\w*|obrusi\w*|urusi\w*)$/, /\b(pa[ol]\w*|pad[aou]?\w*|srusi\w*|urusava\w*|urusi\w*|obrusava\w*)\b/], [/^(ukinu\w*|ponisten\w*|ponisti\w*|obustav\w*|odbacen\w*|odbaci\w*)$/, /\b(ukinu\w*|ponist\w*|obustav\w*|odbac\w*|odbi\w*)\b/], [/^(smenj\w*|smeni\w*|razres\w*|otis\w*|ostavk\w*|otpusten\w*)$/, /\b(smenj\w*|smeni\w*|razres\w*|ostavk\w*|otis\w*)\b/], [/^(oduze\w*|zatvor\w*|zatvori\w*)$/, /\b(oduze\w*|zatvor\w*)\b/], [/^(eksplodira\w*|eksplozij\w*)$/, /\beksplozij\w*\b/], [/^(uhaps\w*|hapsen\w*|optuz\w*|osudj\w*|kaznjen\w*)$/, /\b(uhaps\w*|optuz\w*|osudj\w*|osudi\w*|kaznjen\w*)\b/], [/^(kasni\w*|stoji|stala|stalo|stao|pocel\w*|pocinje|odlozen\w*|traje)$/, /\b(odloz\w*|kasn\w*|cek\w*|obustav\w*)\b/], [/^(poskup\w*|skup\w*|kosta\w*)$/, /\b(rast\w*|poskup\w*|poveca\w*)\b/], [/^(oslobodj\w*|pusten\w*|oslobodi\w*)$/, /\b(oslob\w*|pust\w*|ukinu\w*)\b/], [/^(pomilova\w*)$/, /\bpomilova\w*\b/], [/^(sankcij\w*|sankcionis\w*|crn\w*)$/, /\bsankc\w*\b/]];
    /* „обустава због помиловања": there the pardon is the cause of something else, so such words do not explain the pardon */
    async function reasonOf(s, text, picks) {
      if (!/^(a |e |pa |dobro )?(zasto|zbog cega|sto je|sto su|iz kog razloga|sta je razlog)\b/.test(text) || s.t.length < 3) return null;
      const who = named(s), rest = s.t.filter((t) => !/^(zasto|zbog|cega|sto|sta|razlog\w*|iz|kog|je|su|a|e|pa|dobro)$/.test(t.w));
      const act = DONE.find(([re]) => rest.some((t) => re.test(t.w)));
      const a = await x.settle(`sta je sa ${rest.map((t) => t.raw).join(' ')}`, picks); let c = a.key && a.key.case && x.caseList().find((v) => v.id === a.key.case);
      if (!c && act) { const b = await x.settle(rest.filter((t) => !act[0].test(t.w)).map((t) => t.raw).join(' '), picks); if (b.status === 'odgovor') c = b.key.case && x.caseList().find((v) => v.id === b.key.case); }
      if (!c || x.isVote(c)) return null;
      const f = await file(c), e = who.spans.length === 1 && who.spans[0].ents.find((v) => mineOf(v).includes(c)), content = rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !GLUE.test(t.w));
      if (!act) return null;
      const noun = rest.map((t) => t.w).filter((w) => NOUN.test(w)).map((w) => w.slice(0, 6)), states = (text) => { const w = words(words(text).join(' ').replace(/\b(zbog|usled) (\w+)/g, (m, k, v) => (act[1].test(v) ? '' : m))); return w.some((v, i) => act[1].test(v) && CAUSE.test(w.slice(Math.max(0, i - 14), i + 20).join(' '))) && !/(^|\s)(не|није|нису)\s(\S+\s){0,4}(због|јер)\s/.test(text) && noun.every((n) => w.some((v) => v.startsWith(n))); };
      const old = await x.settle(s.q, picks); if (old.status === 'odgovor' && old.key.case === c.id && states((old.records[0] || {}).text || '')) return old;
      const good = f.lines.filter((l) => { const w = words(l.text), at = w.map((v, i) => (act[1].test(v) ? i : -1)).filter((i) => i >= 0); if (!at.length || e && !speaksOf(f, e, l.text).length && c.people.filter(([n]) => x.entities()[n].kind === 'p').length > 2) return false; return states(l.text); });
      // „узрок није утврђен" is the honest answer when it stands there
      const open = f.lines.filter((l) => /узрок\S* (\S+ ){0,4}(није|нису|остаје|непознат)|није (\S+ ){0,3}утврђен\S* узрок/i.test(l.text)), cause = f.lines.filter((l) => /\buzrok\w*\b/.test(flat(l.text)) && !open.includes(l));
      const line = (cause.find((l) => l.d) || cause[0]) || (good.sort((p, q) => (q.d ? 1 : 0) - (p.d ? 1 : 0) || content.filter((t) => words(q.text).some((v) => sameWord(t.w, v))).length - content.filter((t) => words(p.text).some((v) => sameWord(t.w, v))).length)[0]);
      const s2 = copy(s); s2.how.push(`Предмет: ${c.title}`, 'Питање „зашто": одговор је само реченица која наводи разлог или налаз за то што се пита');
      const base = {links: [{text: 'Цео предмет', href: x.caseHref(c.id)}], actions: x.caseActions(c), key: {case: c.id}, gaps: ['Реченица је преузета из записа. Каснији кораци могу да недостају.']};
      if (line && !open.length) return x.answer(s2, 'krivica', 'odgovor', `Разлог који запис наводи: ${dated(line)} (предмет „${c.title}".)`, Object.assign(base, {lead: `Разлог који запис наводи: ${dated(line)}`, context: `Из записа: ${c.title}. ${c.status}`, records: [line.rec], total: 1, note: 'Ово је навод из записа, не закључак сајта.'}));
      const said = open[0] || f.lines.filter((l) => l.d && act[1].test(flat(l.text)) && noun.every((n) => words(l.text).some((v) => v.startsWith(n)))).sort((p, q) => (lo(p.d) < lo(q.d) ? -1 : 1))[0];
      const lead = `${open.length ? 'Узрок у запису није утврђен.' : 'Разлог нисам нашао у запису.'}${said ? ` Забележено је: ${dated(said)}` : ''} Стање предмета „${c.title}": ${trim(c.status)}.`;
      return x.answer(s2, 'pregled', 'pregled', lead, Object.assign(base, {lead, records: [...(said ? [said.rec] : []), f.state], total: said ? 2 : 1, note: 'Сајт не наводи разлог који нема у извору.'}));
    }

    /* ---------- a relative of somebody, only when the record itself states the relation as part of a public matter ---------- */
    const KIN = [[/^brat\w{0,3}$/, /\bbrat\b/], [/^(sin|sina|sinu|sinom)$/, /\bsin\b/], [/^(otac|oca|ocu|cale|caleta)$/, /\botac\b/], [/^(kum|kuma|kumu)$/, /\bkum\b/], [/^(zena|zene|supruga|supruge)$/, /\bsupruga\b/]];
    async function relative(s, text, picks) {
      const kin = s.t.find((t) => KIN.some(([re]) => re.test(t.w))); if (!kin || s.t.length > 9) return null;
      const got = named(copy(s, s.t.filter((t) => t !== kin))); if (got.spans.length !== 1) return null;
      const whose = got.spans[0], re = KIN.find(([v]) => v.test(kin.w))[1];
      const hit = x.entities().filter((e) => e.kind === 'p' && !whose.ents.includes(e) && re.test(flat(e.role)) && whose.span.every((t) => words(e.role).some((v) => sameWord(t.w, v))) && mineOf(e).length); if (hit.length !== 1) return null;
      const gone = new Set([kin.at, ...whose.span.map((t) => t.at)]), rest = s.t.filter((t) => !gone.has(t.at) && !/^(od|ko|je|bre)$/.test(t.w)).map((t) => t.raw).join(' '), a = await x.settleAll(rest ? `${rest} ${hit[0].name}` : `ko je ${hit[0].name}`, picks);
      return a.status === 'odgovor' || a.status === 'nema' ? Object.assign(a, {q: s.q, how: [`Особа је нађена по опису у запису: ${hit[0].name}, ${hit[0].role}`, ...a.how]}) : null;
    }

    async function before(question, picks) {
      const s = x.start(question, picks), text = words(question).join(' ').replace(/^((ej|e|a|pa|bre|brate|ljudi|zdravo|cao|molim|reci mi|recite mi|kazi mi|zanima me) )+/, '').replace(/^(je l|jel je|je li|dal je|jel se)\b/, 'jel');
      if (!s.t.length || s.t.length > 22 || s.q.length > 300) return null;
      // a full title inside the question already names the case; its own words („хапшење", „оптужница") ask nothing
      const said = ` ${words(question).join(' ')} `; if (x.caseList().some((c) => c.aliases[0].length > 1 && said.includes(` ${c.aliases[0].join(' ')} `))) return null;
      // „премијерка", „министарка": the same office
      const HER = /^(premijer|ministar|direktor|poslani|gradonacelni)k(a|e|i|u|om)$/, man = {premijer: 'premijer', ministar: 'ministar', direktor: 'direktor', poslani: 'poslanik', gradonacelni: 'gradonacelnik'};
      if (s.t.some((t) => HER.test(t.w))) return Object.assign(await x.settleAll(s.t.map((t) => { const m = HER.exec(t.w); return m ? man[m[1]] : t.raw; }).join(' '), picks), {q: question});
      // words that only colour the question („ма ко је бре тај…") must not decide what it is about
      const PADDING = /^(bre|brate|bratko|ma|uopste|bogati|zapravo|ono|onaj|onog|onom|taj|tog|jbt|jbg|majke|ljudi|valjda|ej|boze)$/, lean = s.t.filter((t) => !PADDING.test(t.w));
      if (lean.length < s.t.length && lean.length > 1 && !/\b(o tome|u tom|taj (slucaj|predmet)|tog (slucaja|predmeta))\b/.test(text)) { const a = await x.settleAll(lean.map((t) => t.raw).join(' '), picks); if (/^(odgovor|nema|izbor)$/.test(a.status) || a.nesiguran || a.type === 'samo-ime') return Object.assign(a, {q: question}); }
      if (/\b(poginuli|poginulih|mrtvi|mrtvih|zrtve|zrtava)\b/.test(text) && !/\b(ko|koliko|kolko|zasto|kad|gde)\b/.test(text)) { const a = await x.settle(`koliko je poginulo ${s.t.filter((t) => !/^(poginul\w*|mrtv\w*|zrt\w*|broj)$/.test(t.w)).map((t) => t.raw).join(' ')}`, picks); if (a.status === 'odgovor' && a.type === 'dogadjaji') return Object.assign(a, {q: question}); }
      // a word of family life in a question about a public matter („школарина сина"): the case is told, the relative is not asked about
      const KINFOLK = /^(sin\w{0,2}|dec\w{1,2}|dete\w*|cerk\w*|zen[aeu]|supru\w*|brat\w{0,3})$/, open1 = s.t.filter((t) => !KINFOLK.test(t.w)); if (open1.length < s.t.length && open1.length > 2) { const m = await matter(open1); if (m && !m.close.length && m.score.head > 2 && words(m.f.c.title).some((w) => KINFOLK.test(w))) { const a = await x.settleAll(open1.map((t) => t.raw).join(' '), picks); if (/^(odgovor|pregled|nema)$/.test(a.status)) return Object.assign(a, {q: question}); } }
      for (const kind of [howTo, killed, compareTwo, fromState, during, since, still, holder, led, relative, stage, matters, reasonOf]) { const a = await kind(s, text, picks); if (a) return Object.assign(a, {q: question}); }
      return null;
    }
    /* The other readings gave up: the same question with everyday words put into the words of the record. */
    /* An answer about a case is weighed against all other cases: a rare word of the question that this case lacks and another holds means
       that the wrong case was read. Then the better one is told, or the reader chooses. */
    async function compare(question, picks, a) {
      // „ко је Звонко": a first name alone is a person, never a case that mentions one
      const plainText = words(question).join(' ');
      if (a.type === 'krivica' && a.status === 'odgovor' && a.key && a.key.case && !a.key.person && /^(a |e )?(jel|da li|dal|dali|je l|zar)\b/.test(plainText) && !asked(x.start(question, picks).t) && !/утврђује|Запис о томе/.test(`${a.sentence} ${a.lead}`)) {
        const near1 = a.lead || a.sentence; return Object.assign(a, {status: 'pregled', type: 'najblize', najblize: true, lead: near1, sentence: `Најближе што запис каже: ${near1}`, note: 'Реченица је пренета из записа без измене. Није потврда да одговара тачно на ваше питање.'});
      }
      const lone = /^(?:a |e )?ko je (\w{3,})$/.exec(words(question).join(' '));
      if (lone && a.type === 'predmet' && a.status === 'odgovor' && x.isName(lone[1])) { const s2 = x.start(question, picks), list = x.entities().filter((e) => e.kind === 'p' && e.n.length > 1 && sameWord(lone[1], e.n[0])).sort((p, q) => mineOf(q).length - mineOf(p).length); if (list.length) return x.choosePerson(s2, 'lice', s2.t.filter((t) => t.w === lone[1]), list.slice(0, 8), 'ko-je'); }
      if (!a.key || !a.key.case || a.status !== 'odgovor' || !/^(predmet|novac|krivica|dogadjaji)$/.test(a.type) || picks && Object.keys(picks).length || a.key.person) return a;
      const s = x.start(question, picks), said = ` ${words(question).join(' ')} `, body = s.t.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !GLUE.test(t.w) && !/^\d/.test(t.w));
      if (body.length < 2 || x.caseList().some((c) => c.aliases.some((v) => v.length > 1 && said.includes(` ${v.join(' ')} `)))) return a;
      const F = await Promise.all(x.caseList().filter((c) => !x.isVote(c)).map(file)), here = F.find((f) => f.c.id === a.key.case); if (!here) return a;
      const holds = (t, f) => { const set = [t.w, strip(t.w) || t.w, ...everyday(t.w)], fit = (S) => [...S].some((v) => set.some((w) => sameWord(w, v))); return fit(f.head) ? 1.3 : fit(f.vocab) || f.c.wide.some((v) => sameWord(t.w, v)) ? 1 : 0; };
      const rows = body.map((t) => ({t, on: F.map((f) => holds(t, f))})).map((r) => Object.assign(r, {df: r.on.filter(Boolean).length})), known = rows.filter((r) => r.df);
      // no word of the question stands in the title, among the people or in the quoted sentence: the case was guessed from common words
      const front = new Set(words(`${a.lead} ${a.sentence}`)), own = body.filter((t) => !/^(nov\w{0,3}|star\w{0,3}|beograd\w*|srbij\w*|grad\w{0,3}|drzav\w*|javn\w*)$/.test(t.w)), firm = !own.length || own.some((t) => [t.w, ...everyday(t.w)].some((w) => [...here.head].some((v) => sameWord(w, v) || x.typo(w, v)) || here.c.wide.some((v) => sameWord(w, v)))) || own.filter((t) => [...front].some((v) => sameWord(t.w, v))).length > 1;
      const total = (i) => known.reduce((n, r) => n + r.on[i] * Math.log(1 + F.length / r.df), 0), score = F.map((f, i) => ({f, n: total(i), all: known.every((r) => r.on[i])})).sort((p, q) => q.n - p.n), mine = score.find((v) => v.f === here), top = score[0];
      const alien = rows.filter((r) => !r.df && r.t.w.length > 4 && !everyday(r.t.w).length && !x.plain(r.t.w) && !x.isName(r.t.w) && !F.some((f) => [...f.vocab].some((v) => v.length > 3 && v.slice(0, 3) === r.t.w.slice(0, 3) && x.typo(r.t.w, v))));
      const offer = (list) => { const s2 = copy(s); return x.answer(s2, 'nerazumljivo', 'odbijeno', 'Нисам сигуран. Да ли мислите на…', {nesiguran: true, options: list.map((f) => ({text: f.c.title, hint: f.c.status, pick: {}, q: `Докле је стигао предмет „${f.c.title}"?`})), links: [{text: 'Претрага целог сајта', href: 'index.html#/pretraga'}], how: ['Речи из питања показују на више предмета, па читалац бира.'], gaps: ['Избор није одговор: отвара га тек ваш додир.']}); };
      if (!firm && a.type !== 'predmet' && /\b(kost\w*|cen[aeu]|par[ae]|nov(ac|ca)|iznos\w*|plat\w*|dato|milion\w*)\b/.test(said)) { const s2 = copy(s); return x.refuse(s2, 'nerazumljivo', `Нисам сигуран да разумем питање. Најближи запис говори о нечем другом („${here.c.title}"), па не дајем одговор.`); }
      // one other case holds every word of the question in its title and this one does not
      const whole = score.filter((v) => known.length > 1 && known.length === rows.length && known.every((r) => r.on[F.indexOf(v.f)] > 1));
      if (a.type === 'predmet' && whole.length === 1 && whole[0].f !== here) { const b = await x.settle(`Докле је стигао предмет „${whole[0].f.c.title}"?`, {}); if (b.status === 'odgovor') return Object.assign(b, {q: question, how: [`Предмет је изабран јер му наслов има све речи: ${x.quoted(body)}`, ...b.how]}); }
      if (a.type === 'predmet' && top.f !== here && top.n > mine.n * 1.3 && known.some((r) => !r.on[F.indexOf(here)] && r.df < 9)) {
        const next = score.find((v) => v !== top && v.n > top.n * 0.75);
        if (top.all && !next && !alien.length && known.length > 1) { const b = await x.settle(`Докле је стигао предмет „${top.f.c.title}"?`, {}); if (b.status === 'odgovor') return Object.assign(b, {q: question, how: [`Предмет је изабран по речима ${x.quoted(known.map((r) => r.t))}`, ...b.how]}); }
        return offer([top.f, ...(next ? [next.f] : []), here].slice(0, 3));
      }
      if (a.type === 'predmet' && alien.length && known.filter((r) => r.on[F.indexOf(here)]).length < 2) return Object.assign(offer([top.f]), {nesiguran: false, sentence: `Нисам сигуран: у записима нема речи ${x.quoted(alien.map((r) => r.t))}. Најближи предмет је испод, али можда није онај на који мислите.`});
      return a;
    }
    /* The reader is asked „на кога мислите" only when the question itself does not say it: the other words („диплома", „ЕМС") may fit the
       cases of one namesake only, and an everyday verb or a calling beside a surname („зарађује", „адвокат") is no first name. */
    const CALLING = /^(advokat\w*|branil\w*|plat[aeu]|imovin\w*|optuznic\w*|istrag\w*|pomilovan\w*|uhapsen\w*|kriv\w*|predmet\w*|djubriv\w*|firm\w*|stan\w{0,2}|diplom\w*|doktorat\w*|stranka|stranke)$|(uje|uju|ava|avao|avala|azi|aze|io|ao|eo|uo|ilo|alo|iti|ati)$/;
    async function oneOf(question, picks, a) {
      if (a.status !== 'izbor' || picks && Object.keys(picks).length || !a.options.length || !a.options.every((o) => o.pick && o.pick.lice && Object.keys(o.pick).length === 1)) return null;
      const s = x.start(question, {}), got = named(s); if (got.typo || got.spans.length !== 1 || got.spans[0].partial) return null;
      const rest = got.rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !GLUE.test(t.w) && !/^(pojavlj\w*|odnos\w*|pominj\w*|spominj\w*|imao|imala|funkcij\w*|ulog\w*|bavi\w*|radi\w*)$/.test(t.w)), alone = a.options.length === 1; let id = '';
      if (rest.some((t) => x.isName(t.w) && !x.isPlace(t.w) && !everyday(t.w).length && !CALLING.test(t.w))) return null;
      if (alone) { if (!/^Не знам шта значи/.test(a.sentence) || !rest.length || !rest.every((t) => CALLING.test(t.w) || everyday(t.w).length || Object.values(STAGE).some((g) => g.ask.test(t.w)))) return null; id = a.options[0].pick.lice; }
      else {
        const span = got.spans[0], more = span.span.length > 1 ? [] : x.entities().filter((e) => e.kind === 'p' && e.n.length > 2 && !span.ents.includes(e) && e.n.slice(1, -1).some((n) => sameWord(span.span[0].w, n)) && mineOf(e).length);      // „Марковић" may also be Драган Марковић Палма
        const w = await decide(Object.assign({}, span, {ents: [...span.ents, ...more]}), rest); if (!w.one || !/^остатак/.test(w.how || '')) return null; const w1 = w.one; id = w1.id;
        // „породица Вучић": where the record speaks of a family, the surname alone does not say who
        for (const c of (await pickCase(w.one, rest)).F.map((f) => f.c)) if ((await file(c)).lines.some((l) => { const w = words(l.text), i = w.findIndex((v) => /^porodic/.test(v)); return i >= 0 && w.slice(i + 1, i + 3).some((v) => sameWord(v, last(w1))); })) return null;
      }
      const e = x.entities().find((v) => v.id === id); let b = await x.settleAll(question, {lice: id});
      if (/^(odbijeno|pregled)$/.test(b.status) && !alone) { const p = await pickCase(e, rest); if (p.by && p.F.length === 1) {
        b = await x.settle(`Докле је стигао предмет „${p.F[0].c.title}"?`, {});      // not an answer to the verb, so it is offered as the nearest record
        if (b.status === 'odgovor') { const lead = `Одговор нисам нашао у једној реченици записа. Најближе томе о особи ${e.name}: ${b.lead || b.sentence}`; Object.assign(b, {status: 'pregled', safe: true, lead, sentence: lead}); }
      } }
      if (!/^(odgovor|nema|pregled)$/.test(b.status)) return null;
      const line = alone ? '' : `Прочитано као ${e.name}, јер остале речи питања стоје само уз ту особу.`;
      return Object.assign(b, {q: question, how: [`Особа: ${e.name}`, ...b.how], gaps: [...(line ? [line] : []), ...(b.gaps || [])]});
    }
    async function after(question, picks, a) {
      const one = await oneOf(question, picks, a); if (one) return one;
      a = await compare(question, picks, a);
      if (picks && Object.keys(picks).length || a.uputstvo || /^(tisina|privatno|predugo|prazno|procena)$/.test(a.type) || !(a.status === 'odbijeno' && !a.options.length || a.status === 'pregled')) return a;
      const s = x.start(question, picks), known = (w) => x.caseList().some((c) => c.vocab.some((v) => v === w)); let n = 0;
      const lists = s.t.map((t) => { const v = STOP.has(t.w) || known(t.w) || x.isName(t.w) ? [] : everyday(t.w); if (v.length) n += 1; return v.length ? v : [t.raw]; }); if (!n || n > 3) return a;
      const swaps = s.t.filter((t, i) => lists[i][0] !== t.raw).map((t) => `${x.quoted([t])} као „${everyday(t.w).join('" или „')}"`);
      for (let k = 0; k < 2; k += 1) {
        const q = lists.map((v) => v[Math.min(k, v.length - 1)]).join(' '), b = await x.settle(q, picks);
        if (b.status === 'odgovor') { const c = await compare(question, picks, b); if (c !== b) return Object.assign(c, {q: question}); }
        if (b.status === 'odgovor' || b.nesiguran || b.status === 'izbor') return Object.assign(b, {q: question, how: [`Свакодневна реч је прочитана речју из записа: ${swaps.join(', ')}`, ...b.how], gaps: [`Прочитано је ${swaps.join(', ')}.`, ...(b.gaps || [])]});
      }
      return a;
    }
    /* What stands under and in front of the finished answer: a part of the question nobody answered is named, a choice says between what, a case of
       reporting says what it is about. */
    const RUDE = /\b(lopov\w*|bitang\w*|budal\w*|idiot\w*|kreten\w*|dzukel\w*|gad|gadov\w*|izdajni\w*|mafijas\w*|lazov\w*|ludak\w*|glup\w*|djubra|ustas\w*|fasist\w*|kriminalac|kriminalc\w*|naj(glup|gor|los|pokvaren|bezobrazn|korumpiran|odvratn|opasn|losij|gluplj)\w*)\b/;
    async function finish(question, a) {
      // an insult or a ranking of people is answered with nobody's name underneath
      if ((/^(izbor|odbijeno|pregled)$/.test(a.status) || /^(Сајт не утврђује[^.]*\. )?Запис то не потврђује/.test(a.lead || a.sentence)) && !a.uputstvo && !/^(tisina|procena|privatno|predugo|prazno)$/.test(a.type) && RUDE.test(words(question).join(' '))) { const s = x.start(question, {}), r = x.answer(copy(s), 'procena', 'odbijeno', 'То је оцена о људима, а сајт људе не оцењује и не рангира. Можете да питате шта о некој особи пише у записима: предмети, функције, пресуде, датуми.', {}); r.offers = [{text: 'Шта је ново на сајту?', q: 'Шта је ново?'}, {text: 'Ко је сада премијер?', q: 'Ко је сада премијер?'}]; return r; }
      // a surname alone, and deputies carry it too: „ко је Несторовић" is asked back, and elsewhere the answer does not call this the only profile
      const only1 = (a.how || []).findIndex((h) => /једини профил на сајту са тим презименом/.test(h)), self = only1 >= 0 && x.entities().find((e) => a.how[only1].startsWith(`Особа: ${e.name} (`) || a.how[only1].startsWith(`Актер: ${e.name} (`));
      const twins = self ? x.entities().filter((e) => e !== self && e.kind === 'p' && e.n.length > 1 && last(e) === last(self)) : [];
      if (twins.length && a.type === 'ko-je' && a.status === 'odgovor' && !(a.key.cases || []).some((v, i) => i > 2)) { const s = x.start(question, {}); return x.choosePerson(copy(s), 'lice', s.t.filter((t) => sameWord(t.w, last(self))), [self, ...twins].slice(0, 8), 'ko-je'); }
      if (twins.length) a.how[only1] = a.how[only1].replace('једини профил на сајту са тим презименом', 'једини са тим презименом који има уписан предмет');
      const topic = a.type === 'predmet' && a.status === 'odgovor' && a.key && a.key.case && a.lead ? x.caseList().find((c) => c.id === a.key.case) : null;
      if (topic && !x.isVote(topic) && String(topic.status).length < 110 && !/осуђ|осуд|пресуд|суђењ|оптуж|притвор|ухапш|поступ|истраг[аеу] (је|у току)/i.test(topic.status)) {
        const f = await file(topic), l = f.lines.find((v) => !v.d && v.text.length > 40) || f.lines.find((v) => v.d); if (l && !a.lead.includes(trim(l.text))) { a.lead = `${a.lead} О чему је реч: ${dated(l)}`; a.sentence = `${a.sentence} О чему је реч: ${dated(l)}`; }
      }
      if (a.nesiguran && a.options && a.options.length && /Да ли мислите на…$/.test(a.sentence || '')) {
        const names = a.options.slice(0, 3).map((o) => `„${o.text}"`), line = names.length === 1 ? `Најближи предмет речима из питања је ${names[0]}. Ако мислите на њега, изаберите га.` : `Речи из питања показују на више предмета: ${names.slice(0, -1).join(', ')} или ${names[names.length - 1]}. На који мислите?`;
        a.sentence = `Нисам сигуран. ${line}`; if (a.lead) a.lead = a.sentence;
      }
      // the question was not understood, but some of its words stand in a case: the nearest ones are named, as a question and not as an answer
      if (a.status === 'odbijeno' && a.type === 'nerazumljivo' && !a.nesiguran && a.offers && /^Нисам сигуран да разумем/.test(a.sentence)) { const list = a.offers.map((o) => /^Докле је стигао предмет: (.+)$/.exec(o.text)).filter((m) => m && x.start(question, {}).t.some((t) => t.w.length > 3 && !STOP.has(t.w) && [t.w, ...everyday(t.w)].some((w) => words(m[1]).some((v) => sameWord(w, v))))).map((m) => `„${m[1]}"`); if (list.length) { const line = `Неке од речи стоје у ${list.length > 1 ? 'предметима' : 'предмету'} ${list.join(' и ')}; ако на то мислите, изаберите испод.`; a.sentence = `${a.sentence} ${line}`; if (a.lead) a.lead = `${a.lead} ${line}`; } }
      return dropped(question, a);
    }
    return {before, after, finish, everyday, EVERYDAY, STAGE, pastVote};
  };
});
