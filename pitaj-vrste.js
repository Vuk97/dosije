/* Питај Досије: врсте питања које се читају пре општег читања: ко је власник, колико је коштало, кад се десило, зашто је ухапшен,
   ко је био на функцији кад се нешто десило, колико дуго, шта се не зна, место, и наставак претходног питања.
   Every answer is a sentence of the record itself, with its date and source. Nothing is added to it. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DOSIJE_PITAJ_VRSTE = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* What the reader asks about an event, and the words by which the record tells it (both without diacritics). */
  const ACTS = [
    [/^(zapalj\w*|zapali\w*)$/, /zapalj|palje|zapali|pozar/], [/^potpis\w*$/, /potpis/], [/^(uhaps\w*|uapsen\w*|hapsen\w*|hapsil\w*|priveden\w*|priveli)$/, /uhaps|hapsen|priveden|pritvor|zadrzavanj/], [/^pritvor\w*$/, /pritvor/],
    [/^(poginu\w*|umr\w*|strada\w*|nastrada\w*|preminu\w*|ubijen\w*|ubil[aio]|ubio|ubistv\w*)$/, /poginu|preminu|usmrt|ubijen|ubistv|udario/],
    [/^(srus\w*|rusi|ruse|rusil\w*|pal[aeo]|pao|pad|pada|rusen\w*|urus\w*)$/, /srusi|srusen|urusi|urusav|\bpad\b|rusenj/], [/^(osudj\w*|presud\w*|kaznjen\w*)$/, /osudi|osudjen|presud|kaznjen|kaznu/],
    [/^optuz\w*$/, /optuz|okrivlj/], [/^(poce\w*|krenul\w*|zapoc\w*)$/, /\bpoce|zapoc/], [/^(zatvoren\w*|ugasen\w*|oduzet\w*)$/, /zatvoren|oduze|ugas|brisan/],
    [/^raski\w*$/, /raskin|raskid/], [/^(odluci[ol]\w*|odlucen\w*)$/, /odluk|odluci|nalozi|naredi/], [/^(data|dat|dato|dodeljen\w*)$/, /dodel|dodelj|koncesi|potpis/], [/^stecaj\w*$/, /stecaj/], [/^sankcij\w*$/, /sankci|ofac/], [/^otvoren\w*$/, /otvor/], [/^(eksplo\w*)$/, /eksploz/], [/^(ukinut\w*|ponisten\w*|obustavlj\w*)$/, /ukinu|ponist|obustav/],
    [/^(prodat\w*|prodal\w*|prodao|prodaj\w*|privatiz\w*)$/, /prod|privatiz|kupi|stic|kupac|ponudjac/], [/^(kuplj\w*|kupi\w*|kupovin\w*)$/, /kupi|kuplj|kupov|ugovor|ponud|stek|stic/], [/^(pusten\w*|oslobodj\w*)$/, /pusten|oslob/],
    [/^(smenjen\w*|razresen\w*|ostavk\w*)$/, /smenj|razres|ostavk/], [/^(objavlj\w*)$/, /objav/], [/^(usvoj\w*|donet\w*)$/, /usvoj|donet|donel/], [/^(propal\w*|propa[ol]\w*|bankrot\w*)$/, /stecaj|dozvol/], [/^(plati\w*|placal\w*|dao|dala|dali|dalo|finansir\w*)$/, /plati|plac|uplat|isplat|finans|odobri|dodeli|zajam|\bdala?\b|donacij/], [/^(odobri\w*|izda[ol]\w*)$/, /odobri|izda/], [/^(oduze[ol]\w*|oduzela)$/, /oduze/], [/^(ukinu[ol]\w*|ponisti[ol]\w*|obustavi[ol]\w*)$/, /ukinu|ponist|obustav/], [/^(oslobodi[ol]\w*)$/, /oslob/], [/^(done[ol]\w*|odluci[ol]\w*)$/, /\bdone[ol]|donet|odluk/], [/^(naredi\w*|nalozi\w*)$/, /nared|nalog|nalozi/], [/^(izbij\w*|izbil\w*|otkriv\w*)$/, /objav|otkri/],
  ];
  const WHY_ACTS = /^(uhaps\w*|uapsen\w*|hapsen\w*|priveden\w*|pritvor\w*|osudj\w*|optuz\w*|kaznjen\w*|smenjen\w*|razresen\w*|oduzet\w*|zatvoren\w*|raski\w*|ukinut\w*|ponisten\w*|obustavlj\w*|osumnjic\w*|sudi|sude)$/;
  const REASON = /због|сумњ|сумњич|терети|терете|за дело|за дела|јер |зато што|поводом/i;
  const MONEY = /(?:\d[\d.,]*|милијарду|милијарде|милион|пола|четири|три|две|пет|једн[уе])\s*(?:(?:хиљад|милион|милијард)[а-яђјљњћџ]*\s*)?(?:динар|евр|долар|РСД|EUR|USD|€|франак)/i;
  /* What kind of sum is asked. `must`: another sum of the same case is not an answer (a loan is not a contract value). */
  const SUMS = [
    {ask: /^(kredit\w*|zaj\w*|pozajm\w*|zaduz\w*|dug|duga|dugu\w*)$/, told: /кредит|зај|задуж|позајм|дуг/i, must: true, name: 'кредита или дуга'},
    {ask: /^(kazn\w*|kaznjen\w*)$/, told: /казн/i, must: true, name: 'казне'}, {ask: /^stet\w*$/, told: /штет|оштећ|узел|губит|присвој/i, must: true, name: 'штете'},
    {ask: /^(kost\w*|cen[aeu]|plac\w*|plati\w*|prodat\w*|prodal\w*|kuplj\w*|kupil\w*|vred\w*)$/, told: /вредн|вредан|цен|процен|кошт|понуд|укупн|плат|плаћ|прода|купов|купи|издвој/i, not: /кредит|зај|задуж|рат[аеу] |казн|накнад|отштет|обавезан/i, price: true},
    {ask: /^(dobi\w*|dobij\w*|uze\w*|dao|dala|dali|dalo|dat[aoi]?|daje|potros\w*)$/, told: /додел|доби|издвој|дал[аио]? |уплат|исплат|плат|кредит|зај|одобр|прод|вредн/i, not: /казн/i},
  ];
  const YEARS = /(?:\d+|годину|две|три|четири|пет|шест|седам|осам|девет|десет)\s*(?:година|године|годину|месец[аи]?)\s+(?:затвор|робиј|кућн)|казн[а-яђјљњћџ]+ од (?:по )?\d+ (?:година|године|месец)|на \d+ (?:година|године|месец)|новчан[а-я]+ казн/i;
  const DEAD = /погину|страдал|усмрти|жрт|премину/i;
  const NUMBER = /\d|једн|двоје|двојиц|троје|тројиц|четвор|петор|шестор|седмор|десет|људи/i;
  const PAY = /^(koliko|otis\w*|spisk\w*|kolik\w*|kost\w*|cen[aeu]|plac\w*|plati\w*|dao|dala|dali|dalo|dat[aoi]?|daje|daju|dobi\w*|dobij\w*|uze|uzeo|uzel[aio]|potros\w*|trosk\w*|novac\w*|novc\w*|par[aeu]|dinar\w*|evr\w*|dolar\w*|milion\w*|milijard\w*|podsticaj\w*|subvencij\w*|isplacen\w*|iznos\w*|vred\w*|prodat\w*|prodal\w*|kuplj\w*|kupil\w*|stet\w*|dugu\w*|dug|zaduz\w*|kredit\w*|zaj\w*|pozajm\w*|drzav\w*|srbij\w*|srpsk\w*|ukupno|ukupn\w*|izgradnj\w*|ugovor\w*|od|za|javn\w*|budzet\w*|zarad\w*|para|pare|opstin\w*|gradov\w*|mora|treba)$/;
  const MONEY_ASK = /\b(podsticaj\w*|subvencij\w*|donacij\w*|kosta\w*|kostal\w*|cen[aeu]|plac\w*|plati\w*|novac|novca|par[aeu]|dinara|evra|milion\w*|vred[ein]\w*|prodat\w*|kupljen\w*|stet[aeu]|kredit\w*|zajam|zajm\w*|potros\w*|iznos\w*|dobi\w*|uze[ol]\w*|uzela|dal[aio]|dao)\b/;
  const GENERIC = /^(afer\w*|slucaj\w*|predmet\w*|skandal\w*|sta|sto|ima|imaju|novo|novosti|novost\w*|desav\w*|dogadj\w*|zbiv\w*|vezan\w*|vezi|grad\w{0,2}|opstin\w*|kakv\w*|koj[aeiu]|kojih|sve|svi|na|sajtu|o|u|iz|za|sa|se|je|su|ko|reci|mi|daj|spisak|lista|najnovij\w*|korupcij\w*|podac\w*|podatk\w*|info|informacij\w*|zna|interesuje|zanima|me|bilo|postoje|tu|jos)$/;
  const OWN = /^(drzi|iza|stoji|vlasni\w*|suvlasni\w*|gazd\w*|vlasnistv\w*|poseduj\w*|posedov\w*|cij[iaeu]|cijem|cijoj)$/;
  const FIRM = /^(firm\w*|kompanij\w*|preduzec\w*|televizij\w*|tv|novin\w*|medij\w*|stvarn\w*|prav[iaou]|zapravo|sve|sada|trenutn\w*|danas|list|lista|portal\w*|tabloid\w*)$/;
  /* Nicknames that no source on the site uses: never read silently, the reader is asked. */
  const NICK = {jutka: 'milutin-jelicic', cane: 'stanko-subotic', bata: 'bratislav-gasic'};

  const COURT = /\b(osudi\w*|osudj\w*|presud\w*|optuz\w*|sudjenj\w*|zalb\w*|sud)\b/;

  return function kinds(x) {
    const {STOP, words, sameWord, same, showDate, lo, hi, plainDay, count, plural, cap} = x;
    const flat = (text) => words(text).join(' ');
    const phrase = (s) => s.t.map((t) => t.w).join(' ');
    const copy = (s, list) => ({q: s.q, whole: s.whole, t: (list || s.t).map((t) => Object.assign({}, t, {used: false})), picks: s.picks, how: [], notes: []});
    const strip = (s, re) => s.t.filter((t) => !t.used && !STOP.has(t.w) && !re.test(t.w));
    const today = () => plainDay(x.D().edition);
    const CARE = 'То је навод из поступка, не утврђена кривица. Кривицу утврђује само правноснажна пресуда.';
    const actOf = (list) => { for (const t of list) for (const [ask, told] of ACTS) if (ask.test(t.w)) return {told, tok: t}; return null; };
    const split = (text) => String(text || '').split(/(?<=[^\s.]{3}[.!?])\s+(?=[„\p{Lu}])/u).filter(Boolean);

    /* The sentences of one case: its summary and its dated points, each with its own sources. */
    async function lines(c) {
      const {body, s: pool} = await x.caseFile(c);
      const sum = split(body.sum).map((text) => ({c, text, d: '', rec: {date: `стање на дан ${showDate(c.asOf) || 'није уписано'}`, text, level: 'опис предмета', sources: x.pick(pool, body.src).slice(0, 3), href: x.caseHref(c.id), where: c.title}}));
      const ev = body.ev.map((e) => ({c, text: e[1], d: String(e[0]), ahead: !!e[3], who: e[5], rec: x.eventRecord(e, c, pool)}));
      const st = {c, text: `${c.title}: ${c.status}`, d: String(c.asOf || ''), rec: {date: `стање на дан ${showDate(c.asOf) || 'није уписано'}`, text: c.status, level: 'стање предмета', sources: x.pick(pool, body.src).slice(0, 3), href: x.caseHref(c.id), where: c.title}};
      return {sum, ev, st, body, pool};
    }
    const overlap = (hint, text) => { const w = words(text); return hint.filter((t) => t.w.length > 2 && w.some((v) => sameWord(t.w, v))).length; };

    /* Which case the words mean: {c}, {ask}, {e, list} for an actor with several cases, or null. Never a guess: every word must be explained. */
    async function topic(s, list, type) {
      if (s.whole) return {c: s.whole};
      if (!list.length || list.length > 14) return null;
      const picked = s.picks.predmet && x.caseList().find((c) => c.id === s.picks.predmet);
      if (picked) return {c: picked};
      // „у Лесковцу“ is the town, not a person with that surname
      const k0 = s.t.findIndex((t) => t.at === list[0].at);
      if (/^(u|iz|za)$/.test(s.t[k0 - 1]?.w || '') && townOf(list)) return townTopic(list);
      const sub = copy(s, list), spans = x.findActors(sub, {people: true, others: true}), rest = sub.t.filter((t) => !t.used && !STOP.has(t.w));
      const people = spans.filter((f) => f.ents[0].kind === 'p');
      const r = x.clearCase(list);
      const onlyName = people.length === 1 && !rest.length && spans.length === 1;
      if (r && r.c && r.full && !onlyName) return {c: r.c, note: r.soft};
      if (spans.length === 1 && (!rest.length || rest.every((t) => PAY.test(t.w)))) {
        const f = spans[0], e = f.ents.find((v) => v.id === s.picks.lice) || (f.ents.length === 1 && !f.partial ? f.ents[0] : null);
        if (!e) return {ask: x.choosePerson(copy(s), 'lice', f, f.ents, type)};
        return {e, list: e.kind === 'p' ? x.casesOf(e) : [...new Set([...x.casesOf(e), ...(r && r.full ? r.c ? [r.c] : r.near.map((v) => v.c) : [])])]};
      }
      if (r && r.near && r.full && r.near.length > 1 && !people.length) return {near: r.near.map((v) => v.c)};
      return null;
    }
    async function townTopic(list) {
      const name = townOf(list); if (!name) return null;
      const ids = ((await x.load('mesta.json'))[name] || [[]])[0], all = x.caseList().filter((c) => ids.includes(c.id));
      return all.length === 1 ? {c: all[0]} : null;
    }
    const inCase = (c) => `предмет „${c.title}"`;
    function told(s, type, best, rows, more) {
      const m = more || {};
      const quote = best.text.replace(/\s+$/, ''), lead = m.lead || (best.d ? `${showDate(best.d).replace(/\.$/, '')}: ${quote}` : quote);
      const c = best.c;
      s.how.push(`Предмет: ${c.title}`, m.how || 'Одговор је реченица из записа, без измене');
      const others = rows.filter((r) => r !== best);
      return x.answer(s, type, 'odgovor', lead.includes(inCase(c)) ? lead : `${lead} (${inCase(c)}.)`, {lead, note: m.note || '', context: `Из записа: ${c.title}. ${c.status}`, records: [best, ...others].slice(0, 12).map((r) => r.rec), total: others.length + 1, actions: x.caseActions(c),
        gaps: [...(m.gaps || []), 'Реченица је преузета из записа. Каснији кораци могу да недостају.', ...s.notes], links: [{text: 'Цео предмет, са свим тачкама и учесницима', href: x.caseHref(c.id)}], key: Object.assign({case: c.id, date: best.d}, m.key || {})});
    }
    function silentRecord(s, type, c, sentence, more) {
      s.how.push(`Предмет: ${c.title}`);
      return x.answer(s, type, 'nema', sentence, Object.assign({context: `${c.title}. ${c.status}`, gaps: ['Недостатак у запису не значи да податак не постоји.'], links: [{text: 'Цео предмет', href: x.caseHref(c.id)}], actions: x.caseActions(c), key: {case: c.id}}, more || {}));
    }
    /* Lines of the possible cases that hold what is asked, best first. */
    async function find(t, test, hint, {summary = true, state = false} = {}) {
      const pool = t.c ? [t.c] : t.near || t.list || [], out = [];
      for (const c of pool.slice(0, 12)) {
        const {sum, ev, st} = await lines(c);
        [...(summary ? sum : []), ...ev, ...(state ? [st] : [])].forEach((l, i) => { if (test(l) && (!t.e || t.e.kind !== 'p' || (l.who ? l.who.includes(t.e.i) : overlap([{w: t.e.n[t.e.n.length - 1]}], l.text)))) out.push(Object.assign(l, {fit: overlap(hint, `${l.text}`) + (l.d ? 0 : 0.5), order: i})); });
      }
      return out;
    }
    /* The record holds the subject but not this detail as a line of its own: the state of the case, said to be only that. */
    const only = (s, c, what) => x.answerCase(s, c, `${what} Ево стања предмета.`);
    /* „Ухапшен" and the name must stand close together: a line about the arrest of others that also names the person is not the answer. */
    const close = (e, re, text) => { const w = words(text), last = e.n[e.n.length - 1], at = w.map((v, i) => (re.test(v) ? i : -1)).filter((i) => i >= 0), who = w.map((v, i) => (same(v, last) || v === last ? i : -1)).filter((i) => i >= 0); return at.some((i) => who.some((k) => Math.abs(i - k) <= 8)); };
    const top = (rows) => rows.slice().sort((a, b) => b.fit - a.fit || a.order - b.order)[0];
    const newest = (rows) => rows.filter((r) => r.d && !r.ahead).sort((a, b) => (lo(a.d) < lo(b.d) ? 1 : -1))[0];

    // ---------- the kinds ----------
    async function money(s, text) {
      if (!/\b(koliko|kolik\w*|cen[aeu]|iznos\w*)\b/.test(text) || (/\bkome\b/.test(text) && !/\bkoliko\b/.test(text)) || /\b(konkurs\w*|glas\w*|izlaznost|predmet\w*|slucaj\w*|afer\w*|dogadjaj\w*|tack\w*|puta|dugo|dete|dece|star\w*|plat[aeu]|medij\w*)\b/.test(text)) return null;
      const people = /\b(poginu\w*|mrtv\w*|zrtav\w*|zrtv\w*|strada\w*|nastrada\w*)\b/.test(text), held = /\b(uhaps\w*|hapsen\w*|osumnjic\w*|optuzen\w*|osudjen[aio]?)\b/.test(text) && !/\b(godin\w*|mesec\w*|na koliko)\b/.test(text) && !/\bosudjena?\b/.test(text), term = /\b(godina|godine|kazn\w*|zatvor\w*|robij\w*|meseci)\b/.test(text) || /\bosudj\w* .*\bna koliko\b|\bna koliko .*\bosudj|\bkoliko (je )?(\w+ )?osudjen[a]?\b|\bkoliko (je )?dobi/.test(text) && /\bosudj/.test(text);
      if (!people && !held && !term && !MONEY_ASK.test(text)) return null;
      const noise = people ? /^(poginu\w*|mrtv\w*|zrt\w*|strada\w*|nastrada\w*|ljud\w*|osob\w*|koliko)$/ : held ? /^(uhaps\w*|hapsen\w*|osumnjic\w*|optuzen\w*|osudjen\w*|ljud\w*|osob\w*|koliko)$/ : term ? /^(koliko|kolik\w*|godin\w*|mesec\w*|kazn\w*|zatvor\w*|robij\w*|dobi\w*|osudj\w*|presud\w*)$/ : PAY;
      const list = strip(s, noise), hint = strip(s, /^koliko$/);
      // „колико је новца добио Курир": the only register of money given to outlets is that of the media competitions
      if (!people && !held && !term && /\bdobi\w*\b/.test(text) && !s.whole && list.length && list.length < 4 && !s.t.some((v) => /^(kredit\w*|zaj\w*|ugovor\w*|poreza?)$/.test(v.w))) {
        const m = await x.first(`Колико је новца на медијским конкурсима добио ${list.map((v) => v.raw).join(' ')}`, s.picks);
        if (m.type === 'mediji' && /^(odgovor|izbor)$/.test(m.status)) { m.note = m.note || 'Рачунати су само медијски конкурси 2015–2022, не и други јавни новац.'; return m; }
      }
      let t = await topic(s, list, 'predmet');
      if (!t && !people && !held && !term) t = await topic(s, strip(s, /^(koliko|kolik\w*|kost\w*|plac\w*|dao|dala|dali|dobi\w*|uze\w*|para|pare|novca)$/), 'predmet');
      if (!t && (people || held)) t = await townTopic(list);
      if (!t) return null;
      if (t.ask) return t.ask;
      if (term && !people && !held) {
        const rows = await find(t, (l) => YEARS.test(l.text) || (/казн|кажњ/i.test(l.text) && MONEY.test(l.text)), hint), done = newest(rows) || rows[0];
        const c = t.c || (t.list && t.list.length === 1 && t.list[0]) || (done && done.c);
        if (!done && t.e && t.e.kind === 'p') return x.answerCasesOf(s, t.e, true);
        if (!done) return c ? only(s, c, 'Висина казне није посебно издвојена у запису.') : null;
        return told(s, 'krivica', done, rows, {note: `Стање предмета: ${done.c.status}. ${CARE}`, how: 'Последња тачка у запису која помиње висину казне'});
      }
      if (people || held) {
        const word = /osudjen/.test(text) ? /осуђен|осуде/i : /optuzen/.test(text) ? /оптуж/i : /osumnj/.test(text) ? /осумњич/i : /ухапш|приведен/i;
        const rows = await find(t, (l) => (people ? DEAD : word).test(l.text) && NUMBER.test(l.text.replace(/\d{1,2}\. (?:јануар|фебруар|март|април|мај|јун|јул|август|септембар|октобар|новембар|децембар)[а-я]* ?\d{0,4}/g, '')), hint, {summary: false, state: held}), last = newest(rows);
        return last ? told(s, 'dogadjaji', last, rows, {how: 'Последња тачка у запису која наводи број', note: held ? CARE : ''}) : null;
      }
      // the sum must be told about that very firm or body: a case in which it only appears says nothing about its money
      const key1 = t.e && t.e.kind !== 'p' && !t.c ? [...t.e.n, ...t.e.aliases.flat()].filter((w) => w.length > 3 && !x.isPlace(w)) : null, about1 = (l) => !key1 || !key1.length || words(`${l.text} ${l.c.title}`).some((w) => key1.some((k) => sameWord(k, w)));
      const rows = (await find(t, (l) => MONEY.test(l.text), hint)).filter(about1);
      if (!rows.length && t.c && /\bdobi\w*\b/.test(text)) {      // „колико је добио": in a criminal case that is the sentence
        const years = await find(t, (l) => YEARS.test(l.text), hint), last = newest(years) || years[0];
        if (last) return told(s, 'krivica', last, years, {note: `Стање предмета: ${last.c.status.replace(/[.\s]+$/, '')}. ${CARE}`, how: 'Реченица из записа која помиње висину казне'});
      }
      if (!rows.length) return t.c ? silentRecord(s, 'novac', t.c, `У запису о предмету „${t.c.title}" нисам нашао износ.`) : null;
      if (!t.c && t.e && t.e.kind === 'p' && rows.length && new Set(rows.map((r) => r.c.id)).size > 1) return null;      // sums from several cases of one person must not read as money that person got
      const kind = SUMS.find((v) => s.t.some((w) => v.ask.test(w.w)));
      rows.forEach((r) => { if ((r.text.match(/\d[\d.,]*\s*(?:хиљад|милион|милијард)/g) || []).length > 1) r.fit += 1; if (!r.d) r.fit += 0.5; });      // a sentence that tells both sums says more
      if (kind) rows.forEach((r) => { r.kind = kind.told.test(r.text); r.fit += (r.kind ? 1.5 : 0) - (kind.not && kind.not.test(r.text) ? 2 : 0); });
      if (kind && kind.must && !rows.some((r) => r.kind)) return t.c ? silentRecord(s, 'novac', t.c, `У запису о предмету „${t.c.title}" нисам нашао износ ${kind.name}. Други износи из записа су испод.`, {records: rows.slice(0, 8).map((r) => r.rec), total: Math.min(8, rows.length)}) : null;
      if (/\bdugu(je|ju)\b|\bkoliko (\w+ ){0,3}dug\b/.test(text)) { const n = newest(rows.filter((r) => /дуг/i.test(r.text))); if (n) n.fit += 3; }
      const best = top(rows), cases = new Set(rows.map((r) => r.c.id)).size;
      // a compensation, a fine or a loan is not what the thing cost
      if (kind && kind.price && (!best.kind || kind.not.test(best.text)) && best.c) return silentRecord(s, 'novac', best.c, `Цену нисам нашао у запису о предмету „${best.c.title}". Други износи из записа су испод; не говоре о цени.`, {records: rows.slice(0, 8).map((r) => r.rec), total: Math.min(8, rows.length)});
      return told(s, 'novac', best, rows.sort((a, b) => b.fit - a.fit || a.order - b.order), {note: rows.length > 1 ? `У запису има још ${count(rows.length - 1, 'реченица', 'реченице', 'реченица')} са износима; стоје у делу „Цео одговор".` : '', how: `Износ је преписан из записа; у ${cases > 1 ? 'тим предметима' : 'том предмету'} износи стоје у ${count(rows.length, 'реченици', 'реченице', 'реченица')}`, gaps: ['Износи из различитих тачака нису сабирани и могу да значе различите ствари: процену, понуду, уговор или исплату.']});
    }
    async function when(s, text) {
      if (!/^(a )?(kad|kada|kog datuma|kojeg datuma|koje godine|kog dana)\b/.test(text) || /\bizbor/.test(text)) return null;
      const act = actOf(s.t);
      if (!act) return null;
      const list = strip(s, /^(kad|kada|datum\w*|dana|dan)$/).filter((t) => t !== act.tok);
      if (s.t.some((t) => x.isTitle(t.w))) return null;
      const t = await topic(s, list, 'dogadjaji') || await topic(s, strip(s, /^(kad|kada|datum\w*|dana|dan)$/), 'dogadjaji');
      if (!t) return null;
      if (t.ask) return t.ask;
      // words of the case's own title say nothing about which of its lines is meant; a line that only announces or asks for the act is not its day
      const lone1 = t.c || (t.list && t.list.length === 1 && t.list[0]), sudden = /^(srus|pal|pao|pad|rusen|urus|poginu|umr|strada|nastrada|preminu|ubij|ubi|eksplo|zapal)/.test(act.tok.w), said = lone1 && !sudden ? list.filter((v) => !lone1.vocab.some((w) => sameWord(v.w, w))) : list;
      const rows = (await find(t, (l) => l.d && act.told.test(flat(l.text)) && !/\b(najavlj\w*|iako|obecav\w*|zahtev\w*|predlo\w*) (\w+ ){0,8}(raski|ukid|smen|razres|oduz)/.test(flat(l.text)), said, {summary: false})).sort((a, b) => (lo(a.d) < lo(b.d) ? -1 : 1));
      // „убијен" in a line about a verdict is not the day of the murder
      const right = COURT.test(act.tok.w) || /^(potpis|raski|ukin|ponist|obustav|uhaps|uapsen|hapsen|priv|pritvor|pusten|oslob|poce|krenul|zapoc|objav|usvoj|donet|stecaj|sankcij)/.test(act.tok.w) ? rows : rows.filter((r) => !COURT.test(flat(split(r.text)[0])));
      const lone = t.c || (t.list && t.list.length === 1 && t.list[0]);
      if (!right.length) return lone ? only(s, lone, `Датум који тражите (${x.quoted([act.tok])}) нисам нашао у запису.`) : null;
      rows.splice(0, rows.length, ...right);
      if (t.e && t.e.kind === 'p' && !t.c) { const near = rows.filter((r) => close(t.e, act.told, r.text)); if (near.length) rows.splice(0, rows.length, ...near); }
      // a collapse or a death is told by one of the first points of its case, or opens the line; a line that only mentions it later is not its day
      const once = /^(srus|pal|pao|pad|rusen|urus|poginu|umr|strada|nastrada|preminu|ubij|ubi|eksplo|zapal)/.test(act.tok.w);
      // the same words may stand for two events years apart: without a year in the question the later one leads and the older is mentioned
      const news = once ? rows.filter((r) => r.d.length === 8 && !r.ahead && /погину|усмрт|повређен|срушил|експлоз|експлодир|избил|пожар/i.test(r.text) && words(r.text).slice(0, 12).some((w) => act.told.test(w))) : [], fresh = news.filter((r) => +r.d.slice(0, 4) - +news[0].d.slice(0, 4) > 1), older = fresh.length && !/\b(19|20)\d\d\b|\b(prv\w* put|ranij\w*|stara|star\w* eksploz\w*)\b/.test(text) ? news[0] : null;
      if (older) s.notes.push(`Истим речима записан је и ранији догађај, ${showDate(older.d)}`);
      const max = Math.max(...rows.map((r) => r.fit)), fit = rows.filter((r) => r.fit === max && !r.ahead), best = older ? fresh[0] : fit[0] || rows[0];
      if (once && best.order > 1 && !words(best.text).slice(0, 8).some((w) => act.told.test(w))) return only(s, best.c, `Датум који тражите (${x.quoted([act.tok])}) нисам нашао у запису.`);
      // „кад су купљени и пошто": the second half of the question gets its own line
      const also = async () => {
        if (!/\b(posto|koliko|cen[aeu]|par[ae])\b/.test(text)) return '';
        const sub = x.start('koliko kostalo', {}); sub.whole = best.c;
        const m = await money(Object.assign(copy(sub), {how: [], notes: []}), 'koliko kostalo');
        return m && m.status === 'odgovor' ? `Износ по запису: ${m.lead}` : '';
      };
      if (new Set(rows.map((r) => r.c.id)).size > 1 && t.e) s.notes.push('Иста радња стоји у више предмета са тим именом; испод су све тачке.');
      return told(s, 'dogadjaji', best, rows, {how: `Прва тачка у запису која помиње ту радњу${rows.length > 1 ? `; таквих је ${rows.length}` : ''}`, note: [older ? `Истим речима записан је и ранији догађај: ${dated(older)}` : '', await also()].filter(Boolean).join(' '), gaps: rows.length > 1 ? [`У запису је ${count(rows.length, 'тачка', 'тачке', 'тачака')} о истој радњи, од ${showDate(rows[0].d)} до ${showDate(rows[rows.length - 1].d)}. Наведена је она која највише одговара питању.`] : []});
    }
    const CHARGE = /сумњ|сумњич|терети|терете|за дело|за дела/i;
    async function withCharge(r) {
      const {sum} = await lines(r.c), at = sum.findIndex((v) => v.text === r.text), next = [sum[at + 1], sum[at + 2]].find((v) => v && CHARGE.test(v.text));
      const text = CHARGE.test(r.text) ? r.text : next && CHARGE.test(next.text) ? `${r.text} ${next.text}` : '';
      return text ? Object.assign(r, {text, rec: Object.assign({}, r.rec, {text})}) : null;
    }
    async function why(s, text) {
      if (!/\b(zasto|zbog cega|zbog koga|iz kog razloga|zbog kog)\b/.test(text)) return null;
      const tok = s.t.find((t) => WHY_ACTS.test(t.w));
      if (!tok) return null;
      const act = actOf([tok]) || {told: /tuzilas|sumnj|sudj/, tok};
      const list = strip(s, /^(zasto|zbog|cega|razlog\w*)$/).filter((t) => t !== tok);
      const t = await topic(s, list, 'krivica');
      if (!t) return null;
      if (t.ask) return t.ask;
      const held1 = text.search(/\b(u pritvor|pritvor|zatvor)/), other1 = text.search(/\b(istrag|uhaps|hapsen|optuz|osumnj|sud)/), ground = (l) => !(held1 >= 0 && (other1 < 0 || held1 < other1)) && /притвор\S*.{0,90}(због|опасност|могућност|бојазн)/i.test(l.text), both = await find(t, (l) => REASON.test(l.text) && !ground(l) && act.told.test(flat(l.text)), list);
      const held = /^(uhaps|uapsen|hapsen|priv|pritvor|optuz|osumnj|sudi|sude)/.test(tok.w);
      const one = t.e && t.e.kind === 'p' && !t.c ? t.e : null;
      if (one) {
        const acts = (await find(t, (l) => act.told.test(flat(l.text)) && close(one, act.told, l.text), list));
        acts.forEach((r) => { if (REASON.test(r.text)) r.fit += 1; });
        // the reason of a detention order („утицај на сведоке") is not the reason of the arrest: a line on the suspicion or the charge comes first
          const caught = /^(uhaps|uapsen|hapsen|hapsil|priv)/.test(tok.w), taken = (r) => /uhaps|hapsen|priveden/.test(flat(r.text)) && close(one, /^(uhaps|hapsen|priveden)/, r.text);
          const dated = acts.filter((r) => r.d), charge = caught ? dated.filter((r) => taken(r) && CHARGE.test(r.text)) : [];
          // the summary tells the arrest in one sentence and the suspicion in the next: both are quoted together
          if (caught && !charge.length) for (const r of acts.filter((v) => !v.d && taken(v))) { const line = await withCharge(r); if (line) { charge.push(line); break; } }
          const rows = charge.length ? charge : caught ? dated.filter(taken) : dated, best = rows.filter((r) => REASON.test(r.text)).pop() || rows[rows.length - 1] || (caught ? null : acts[0]);
        return best ? told(s, 'krivica', best, acts, {note: CARE, how: 'Реченица из записа која говори о том поступку према тој особи'}) : acts.length || (t.list && t.list.length === 1) ? only(s, acts.length ? acts[0].c : t.list[0], 'Разлог нисам нашао у запису.') : null;
      }
      if (t.c && /^(uhaps|uapsen|hapsen|hapsil|priv)/.test(tok.w)) for (const r of (await lines(t.c)).sum.filter((v) => /uhaps|hapsen|priveden/.test(flat(v.text)))) { const line = await withCharge(Object.assign(r, {fit: 0})); if (line) return told(s, 'krivica', line, [line, ...both], {note: CARE, how: 'Реченице из записа о хапшењу и о сумњи, како их наводе извори'}); }
      const rows = both.length ? both : held && (await find(t, (l) => act.told.test(flat(l.text)), list)).length ? await find(t, (l) => REASON.test(l.text) && !ground(l), list) : [];
      if (!rows.length) return t.c ? only(s, t.c, 'Разлог нисам нашао у запису.') : null;
      return told(s, 'krivica', top(rows), rows, {note: CARE, how: 'Реченица из записа која наводи разлог поступка, како га наводе извори'});
    }
    /* „Да ли је Вучевић у затвору", „Вучићевић притвор": the last decision on custody of that person in the record, with its day. */
    async function custody(s, text) {
      const re = /^(zatvor\w*|pritvor\w*)$/, held = /pritvor|zadrzavanj/, ruled = /\b(odredi\w*|odredj\w*|produz\w*|ukinu\w*|pusten\w*|odbi\w*|pravnosnaz\w*)\b/;
      if (!s.t.some((t) => re.test(t.w)) || /\b(ko|koga|zasto|zbog|kad|kada|koliko|kako|gde|koji|kojim)\b/.test(text)) return null;
      const list = strip(s, /^(zatvor\w*|pritvor\w*|li|jos|sada|sad|trenutno|danas|kucn\w*)$/);
      const sub = copy(s, list), spans = x.findActors(sub, {people: true, others: false});
      if (spans.length !== 1 || spans[0].partial || sub.t.some((t) => !t.used && !STOP.has(t.w))) return null;
      const got = [];
      for (const e of spans[0].ents.filter((v) => v.kind === 'p' && (!s.picks.lice || v.id === s.picks.lice))) {
        const rows = (await find({e, list: x.casesOf(e)}, (l) => l.d && !l.ahead && held.test(flat(l.text)) && ruled.test(flat(l.text)) && (close(e, held, l.text) || (l.who && l.who.length === 1 && flat(l.c.title).includes(e.n[e.n.length - 1]))), list, {summary: false}));
        if (rows.length) got.push({e, rows});
      }
      if (got.length !== 1) return null;
      const {e, rows} = got[0], best = newest(rows);
      if (!best) return null;
      if (spans[0].ents.length > 1) s.notes.push(`Више особа на сајту има то презиме; одлука о притвору у записима постоји само за једну: ${e.name}.`);
      return told(s, 'krivica', best, rows, {note: `Одлука о притвору не значи да је особа лишена слободе. Сајт не утврђује кривицу. ${CARE}`, how: `Последња одлука о притвору у запису: ${e.name}`, gaps: ['Запис не показује да ли мера и даље траје на дан када читате.'], key: {person: e.id}});
    }
    /* „Ко је купио ПКБ", „ко је платио школарину": the line of the record that tells the act. About a crime only the state of the case is said. */
    async function whoDid(s, text) {
      if (!/^(a )?(ko|kome|koga|od koga|kom)\b/.test(text) || s.t.some((t) => x.isTitle(t.w)) || /\b(konkurs\w*|glas\w*)\b/.test(text)) return null;
      const crime = s.t.find((t) => /^(zapali\w*|srusi\w*|napa[ol]\w*|preti[ol]\w*|ukra[ol]\w*|pretuk\w*|opljack\w*)$/.test(t.w));
      const act = crime ? {tok: crime} : actOf(s.t.filter((t) => /^(kupi\w*|plati\w*|placal\w*|dao|dala|dali|dalo|prodal\w*|prodat\w*|prodao|potpis\w*|odobri\w*|izda[ol]\w*|naredi\w*|nalozi\w*|raski\w*|zatvori\w*|objavi\w*|oduze[ol]\w*|ukinu[ol]\w*|ponisti[ol]\w*|obustavi[ol]\w*|oslobodi[ol]\w*|done[ol]\w*|odluci[ol]\w*|data|dat|dato|dodeljen\w*)$/.test(t.w)));
      if (!act) return null;
      const list = strip(s, /^(ko|odluk\w*|vise|nije|bude|presud\w*|sve|par[ae]|nov[ac]\w*|sin\w*|dec\w*|kuc[aeu])$/).filter((t) => t !== act.tok), r = list.length ? await topic(s, list, 'predmet') : null;
      const pool = r && (r.c ? [r.c] : r.near || r.list);
      if (!pool || !pool.length) return null;
      if (crime) return pool.length === 1 ? x.answerCase(s, pool[0], '', true) : null;
      const rows = await find(r.c ? {c: r.c} : {near: pool}, (l) => act.told.test(flat(l.text)), list);
      if (!rows.length) return null;
      // the other side of the deal usually stands in the title: a line that names it says more than one about an attempt that failed
      rows.forEach((l) => { const w = words(l.text); if ([...l.c.proper].some((v) => v.length > 3 && !/^srbij/.test(v) && !s.t.some((q) => sameWord(q.w, v)) && w.some((z) => sameWord(z, v)))) l.fit += 1; if (/неуспел|вратил[аоеи]? /i.test(l.text)) l.fit -= 1; if (/^(Извори|Сајт|Ово|То) /.test(l.text)) l.fit -= 2; });
      return told(s, 'predmet', top(rows), rows, {how: `Реченица из записа која говори о тој радњи (${x.quoted([act.tok])})`});
    }
    /* „Ко гради метро": the participants whose recorded role is that of the contractor. */
    async function builder(s, text) {
      if (!/^(a )?ko\b/.test(text) || !/\b(gradi|izvodj\w*|izvodi)\b/.test(text)) return null;
      const list = strip(s, /^(gradi|izvodj\w*|izvodi|radov\w*|izgradnj\w*)$/), r = list.length ? await topic(s, list, 'predmet') : null;
      if (!r || !r.c) return null;
      const {body, pool} = await lines(r.c), hit = r.c.people.filter(([, role]) => /извођач/i.test(role)).map(([n, role]) => ({e: x.entities()[n], role}));
      if (!hit.length) return only(s, r.c, 'Извођач није уписан међу учесницима.');
      const lead = `Извођачи по запису „${r.c.title}": ${hit.map((p) => `${p.e.name} (${p.role.replace(/[.\s]+$/, '')})`).join('; ')}.`;
      s.how.push(`Предмет: ${r.c.title}`, 'Учесници чија улога у запису помиње извођача');
      return x.answer(s, 'predmet', 'odgovor', lead, {lead, records: [{date: `стање на дан ${showDate(r.c.asOf)}`, text: r.c.status, level: '', sources: x.pick(pool, body.src).slice(0, 4), href: x.caseHref(r.c.id), where: r.c.title}], total: 1, gaps: ['Подизвођачи и каснији уговори могу да недостају.'], links: [{text: 'Цео предмет', href: x.caseHref(r.c.id)}], actions: x.caseActions(r.c), key: {case: r.c.id}});
    }
    /* „Кад је следеће рочиште": only the days the record names ahead of this edition. */
    async function ahead(s, text) {
      if (!/\b(sledec\w*|naredn\w*|zakazan\w*)\b/.test(text)) return null;
      const list = strip(s, /^(kad|kada|sledec\w*|naredn\w*|zakazan\w*|rocist\w*|sudjenj\w*|termin\w*|datum\w*|danas|novo|sud\w*|nastav\w*)$/), t = s.whole ? {c: s.whole} : list.length ? await topic(s, list, 'dogadjaji') : {list: x.caseList().filter((c) => c.events.some(([d, sch]) => sch && hi(d) >= today()) && !x.isVote(c))};
      if (!t) return null;
      if (t.ask) return t.ask;
      const rows = [];
      for (const c of t.c ? [t.c] : t.near || t.list) rows.push(...(await lines(c)).ev.filter((e) => e.ahead && hi(e.d) >= today()));
      rows.sort((a, b) => (lo(a.d) < lo(b.d) ? -1 : 1));
      if (!rows.length) return t.c ? silentRecord(s, 'dogadjaji', t.c, `У запису о предмету „${t.c.title}" нема заказаног датума после дана издања.`) : null;
      return told(s, 'dogadjaji', rows[0], rows, {lead: `Следеће заказано у записима: ${showDate(rows[0].d)} ${rows[0].text} (${inCase(rows[0].c)}.)`, how: 'Први датум у записима који је после дана издања', gaps: ['Заказани датум може да се помери.']});
    }
    async function unknown(s, text) {
      if (!/\b(ne zna|ne znamo|nije poznato|nepoznat\w*|nije jasno|nerazjasnjen\w*|ne pise)\b/.test(text)) return null;
      const t = await topic(s, strip(s, /^(ne|zna|znamo|nije|jos|poznat\w*|nepoznat\w*|jasno|nerazjasnjen\w*|pise|slucaj\w*|predmet\w*|afer\w*)$/), 'predmet');
      if (!t || (!t.c && !(t.list && t.list.length === 1))) return t && t.ask ? t.ask : null;
      const c = t.c || t.list[0], {body, pool} = await lines(c);
      if (!body.unk) return silentRecord(s, 'predmet', c, `У запису о предмету „${c.title}" није посебно уписано шта је непознато.`);
      s.how.push(`Предмет: ${c.title}`, 'Поље „Шта је непознато" из записа');
      return x.answer(s, 'predmet', 'odgovor', `Непознато у предмету „${c.title}": ${body.unk}`, {lead: body.unk, context: `Из записа: ${c.title}. ${c.status}`, records: [{date: `стање на дан ${showDate(c.asOf)}`, text: body.unk, level: '', sources: x.pick(pool, body.src).slice(0, 4), href: x.caseHref(c.id), where: c.title}], total: 1, gaps: ['Непознато значи: није нађено у прегледаним изворима.'], links: [{text: 'Цео предмет', href: x.caseHref(c.id)}], actions: x.caseActions(c), key: {case: c.id}});
    }
    async function people(s, text) {
      if (!/^(a )?ko\b/.test(text) || !/\b(povezan\w*|umesan\w*|akter\w*|ucesni\w*|ucestv\w*|ukljucen\w*)\b/.test(text)) return null;
      const list = strip(s, /^(povezan\w*|umesan\w*|akter\w*|ucesni\w*|ucestv\w*|ukljucen\w*|slucaj\w*|predmet\w*|afer\w*)$/), r = list.length ? x.clearCase(list) : null;
      if (!r || !r.c || !r.full) return null;
      const c = r.c, {body, pool} = await lines(c), named = c.people.map(([n, role]) => ({e: x.entities()[n], role}));
      if (!named.length) return silentRecord(s, 'predmet', c, `Запис о предмету „${c.title}" нема уписане учеснике.`);
      s.how.push(`Предмет: ${c.title}`, 'Уписани учесници, редом из записа');
      const persons = named.filter((p) => p.e.kind === 'p'), front = (persons.length ? persons : named).slice(0, 4).map((p) => p.e.name).join(', ');
      const lead = `У предмету „${c.title}" ${plural(named.length, 'уписан је', 'уписана су', 'уписано је')} ${count(named.length, 'учесник', 'учесника', 'учесника')}, међу њима: ${front}.`;
      return x.answer(s, 'predmet', 'odgovor', `${lead} Улога може бити сведок, оштећени, орган или осумњичени.`, {lead, note: 'Појављивање у предмету није исто што и оптужба: улога може бити и сведок, оштећени или орган.', blocks: [{title: `Учесници и улоге из записа (${named.length})`, items: named.map((p) => ({text: p.e.name, note: p.role, href: x.actorHref(p.e)}))}],
        records: [{date: `стање на дан ${showDate(c.asOf)}`, text: c.status, level: '', sources: x.pick(pool, body.src).slice(0, 4), href: x.caseHref(c.id), where: c.title}], total: 1, gaps: ['Списак садржи само учеснике уписане на сајту.'], links: [{text: 'Цео предмет', href: x.caseHref(c.id)}], actions: x.caseActions(c), key: {case: c.id, n: named.length}});
    }
    /* „Какве везе има Вучевић са надстрешницом", „шта повезује Малог и 24 стана": one actor and one case. */
    async function tie(s, text) {
      const LINK = /^(vez[aeiu]|povezan\w*|povezuj\w*|spaja|ulog\w*|umesan\w*|odnos\w*|kakv\w*|zajednick\w*|izmedju|slucaj\w*|predmet\w*|afer\w*|imao|imala|ucestv\w*)$/;
      if (!/\b(vez[aeu]|povezan\w*|povezuj\w*|spaja|ulog\w*|umesan\w*|odnos\w*|ucestv\w*)\b/.test(text)) return null;
      const list = strip(s, LINK), sub = copy(s, list), spans = x.findActors(sub, {people: true, others: false});
      if (spans.length !== 1) return null;
      const rest = list.filter((t) => !spans[0].span.some((y) => y.at === t.at)), all = copy(s, rest);
      if (!rest.length || x.findActors(all, {people: true, others: true}).length && !all.t.some((t) => !t.used && !STOP.has(t.w))) return null;
      const r = x.clearCase(rest);
      if (!r || !r.c || !r.full) return null;
      const f = spans[0], e = f.ents.find((v) => v.id === s.picks.lice) || (f.ents.length === 1 && !f.partial ? f.ents[0] : null);
      if (!e) return x.choosePerson(copy(s), 'lice', f, f.ents, 'predmeti-aktera');
      const c = r.c, {body, pool} = await lines(c), row = c.people.find(([n]) => n === e.i);
      s.how.push(`Особа: ${e.name}`, `Предмет: ${c.title}`);
      const rec = [{date: showDate(c.asOf), text: `${c.title}.${row ? ` Улога у запису: ${row[1]}` : ''}`, level: '', note: c.status, sources: x.pick(pool, body.src).slice(0, 3), href: x.caseHref(c.id)}];
      const lead = row ? `${e.name} у предмету „${c.title}" има уписану улогу: ${row[1]}` : `${e.name} нема уписану улогу у предмету „${c.title}".`;
      return x.answer(s, 'predmeti-aktera', row ? 'odgovor' : 'nema', row ? lead : `${lead} То не значи да се то име не помиње у изворима.`, {lead, note: row ? 'Улога је опис из записа и није оцена кривице.' : 'То не значи да се то име не помиње у изворима.', records: row ? rec : [], total: row ? 1 : 0, gaps: ['Рачуна се само уписана улога.'], links: [{text: 'Цео предмет', href: x.caseHref(c.id)}, {text: `Профил: ${e.name}`, href: x.actorHref(e)}], key: {person: e.id, case: c.id, cases: row ? [c.id] : []}});
    }
    async function owner(s, text) {
      if (/\b(predmet\w*|slucaj\w*|afer\w*|stan\w*|kuc[aeu]|zasto|zbog)\b/.test(text)) return null;
      if (/\b(drzi|stoji|iza)\b/.test(text) && !/^ko (stvarno )?(drzi|stoji iza|je iza)\b/.test(text)) return null;
      if (!s.t.some((t) => OWN.test(t.w)) && !/^(koje )?firme /.test(text)) return null;
      const V = await x.load('vlasnistvo.json'), ents = x.entities(), core = strip(s, OWN).filter((t) => !FIRM.test(t.w)), full = strip(s, OWN);
      if (!core.length) return null;
      const show = (rows, lead, subject) => {
        s.how.push('Питање: уписано власништво', `Подударање: ${subject}`);
        const level = (r) => x.LEVELS[r[4]] || '';
        return x.answer(s, 'vlasnistvo', 'odgovor', lead, {lead, records: recent(rows).map((r) => ({date: plain(r[3]), text: `${ents[r[0]].name} → ${ents[r[1]].name}: ${r[2]}`, level: level(r), sources: x.pick(V.s, r[6]), href: x.actorHref(ents[r[1]])})), total: rows.length,
          note: rows.some((r) => r[4] !== 'c') ? 'Део података је приписани или оспорени навод; то пише уз сваки запис.' : '', gaps: ['Власништво је онакво какво је било у време извора. Данашње стање је у регистру АПР-а, који сајт не преузима.', 'Списак садржи само власништво уписано на сајту са извором.', ...s.notes],
          links: [...new Set(rows.flatMap((r) => [r[0], r[1]]))].slice(0, 5).map((n) => ({text: `Профил: ${ents[n].name}`, href: x.actorHref(ents[n])})), key: {names: [...new Set(rows.filter((r) => !r[5]).map((r) => ents[r[0]].name))], firms: [...new Set(rows.map((r) => ents[r[1]].name))]}});
      };
      const plain = (p) => String(p || '').replace(/\d{4}-\d\d(-\d\d)?/g, (d) => showDate(plainDay(d)));
      const lastDay = (r) => (String(r[3]).match(/\d{4}(-\d\d(-\d\d)?)?/g) || ['0']).map((d) => lo(plainDay(d))).sort().pop();
      const recent = (rows) => rows.slice().sort((a, b) => (lastDay(a) < lastDay(b) ? 1 : -1));
      const tell = (r) => `${ents[r[0]].name}, ${r[2].charAt(0).toLowerCase() + r[2].slice(1).replace(/\.$/, '')} (${[plain(r[3]), r[4] !== 'c' ? x.LEVELS[r[4]] : ''].filter(Boolean).join('; ')})`;
      // „да ли је Х власник Y": the firm decides, the person is only checked against it
      const pair = copy(s, core), who = x.findActors(pair, {people: true, others: false}), only2 = who.length === 1 ? core.filter((t) => !who[0].span.some((y) => y.at === t.at)) : [];
      if (only2.length) core.splice(0, core.length, ...only2);
      // the firm is asked about
      const brand = core.length === 1 && Object.keys(V.b).find((k) => same(core[0].w, k));
      const named = (e, list) => list.every((t) => words(e.name).some((w) => sameWord(t.w, w)) || e.aliases.some((a) => a.some((w) => same(t.w, w))));
      const targets = brand ? [V.b[brand]] : [...new Set(V.r.map((r) => r[1]))].filter((n) => named(ents[n], core));
      if (targets.length) {
        const rows = V.r.filter((r) => targets.includes(r[1])), sure = rows.filter((r) => !r[5]);
        const firms = [...new Set(rows.map((r) => r[1]))];
        if (firms.length <= 3) {
          const lead = firms.map((n) => `${ents[n].name}, власништво по запису: ${recent((sure.length ? sure : rows).filter((r) => r[1] === n)).map(tell).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2).join('; ')}`).join('. ') + '.';
          if (!sure.length) return show(rows, lead, firms.map((n) => ents[n].name).join(', '));
          return show([...sure, ...rows.filter((r) => r[5])], lead, firms.map((n) => ents[n].name).join(', '));
        }
      }
      // the owner is asked about
      const sub = copy(s, core), spans = x.findActors(sub, {people: true, others: true});
      if (spans.length === 1 && !sub.t.some((t) => !t.used && !STOP.has(t.w))) {
        const f = spans[0], e = f.ents.find((v) => v.id === s.picks.lice) || (f.ents.length === 1 && !f.partial ? f.ents[0] : null);
        if (!e) return f.ents[0].kind === 'p' ? x.choosePerson(copy(s), 'lice', f, f.ents, 'vlasnistvo') : null;
        const rows = V.r.filter((r) => r[0] === e.i);
        if (rows.length) return show(rows, `${e.name}: у записима ${plural(new Set(rows.map((r) => r[1])).size, 'стоји', 'стоје', 'стоји')} ${[...new Map(rows.map((r) => [r[1], r])).values()].slice(0, 4).map((r) => `${ents[r[1]].name} (${r[2].charAt(0).toLowerCase() + r[2].slice(1)}${r[4] !== 'c' ? `, ${x.LEVELS[r[4]]}` : ''})`).join('; ')}.`, e.name);
        const who = e.kind === 'p' && !/\b(ko|ciji|cija|cije)\b/.test(text);
        s.how.push(`Актер: ${e.name}`);
        return x.answer(s, 'vlasnistvo', 'nema', who ? `У записима нема уписаног власништва за име ${e.name}.` : `У записима није уписано ко је власник: ${e.name}.`, {gaps: ['Списак садржи само власништво уписано на сајту са извором. Званични подаци су у АПР-у.'], links: [{text: `Профил: ${e.name}`, href: x.actorHref(e)}, ...x.casesOf(e).slice(0, 3).map((c) => ({text: `Предмет: ${c.title}`, href: x.caseHref(c.id)}))], key: {names: []}});
      }
      const r = x.clearCase(full);
      if (r && r.c && r.full && r.sharp && !only2.length && !r.c.people.some(([n]) => V.r.some((v) => v[1] === n))) return silentRecord(s, 'vlasnistvo', r.c, `Ко је власник није уписано као посебан податак; шта запис каже о власништву стоји у ${inCase(r.c).replace(/^предмет /, 'предмету ')}.`);
      return null;
    }
    // ---------- a town ----------
    function townOf(list) {
      if (!list.length || list.length > 3) return null;
      const all = [...new Set([...x.D().places.map((p) => p[1].replace(/^Градска општина\s+|\s*\(.*$/g, '')), 'Београд', 'Ниш'])];
      const hit = all.filter((n) => { const w = words(n); return w.length === list.length && w.every((v, k) => sameWord(list[k].w, v) || same(list[k].w, v)); });
      return hit.length === 1 ? hit[0] : null;
    }
    async function town(s) {
      if (s.t.some((t) => /^\d/.test(t.w))) return null;
      if (s.t.some((t, i) => t.w === 'nisu' && !/^(u|afere|slucajevi|predmeti)$/.test(s.t[i - 1]?.w || ''))) return null;
      const name = townOf(s.t.filter((t) => !GENERIC.test(t.w) && (!STOP.has(t.w) || /^sadom$/.test(t.w))));
      if (!name) return null;
      const M = await x.load('mesta.json'), [about, near] = (M[name] || [[], []]).map((ids) => ids.map((id) => x.caseList().find((c) => c.id === id)).filter(Boolean).sort((a, b) => (lo(a.asOf || 0) < lo(b.asOf || 0) ? 1 : -1)));
      const code = x.D().places.find((p) => p[1].replace(/^Градска општина\s+/, '') === name);
      const head = x.offices().find((o) => (o.kind === 'g' || o.kind === 'o') && words(name).every((w) => o.w.includes(w)) && o.w.length <= words(name).length + 3);
      const next = [...(head ? [{text: `Ко је ${head.label.split(',')[0]}?`, q: `Ко је ${head.label.replace(', ', ' ')}?`}] : []), ...(x.D().has.izbori ? [{text: 'Ко је ту победио на изборима 2026?', q: `Резултати избора ${name}`}] : []), ...about.slice(0, 2).map((c) => ({text: `Докле је стигло: ${c.title}`, q: `Докле је стигао предмет „${c.title}"?`}))];
      s.how.push(`Место: ${name}`, 'Предмети који то место имају у наслову, опису или као учесника');
      const links = [...(code ? [{text: `Страница општине: ${name}`, href: `${x.base}#/opstina/${code[0]}`}] : []), {text: 'Сви предмети', href: `${x.base}#/slucajevi`}], item = (c) => ({text: c.title, note: `${c.status}${c.asOf ? ` (стање на дан ${showDate(c.asOf)})` : ''}`, href: x.caseHref(c.id)});
      const key = {place: name, cases: about.map((c) => c.id), near: near.map((c) => c.id)}, gapsOf = ['Списак покрива само предмете обрађене на сајту. Мањи број предмета не значи мање проблема.', 'Седиште суда или тужилаштва није рачунато као помињање места.'];
      if (!about.length && !near.length) return x.answer(s, 'mesto', 'nema', `${name}: на сајту нема предмета о том месту.`, {gaps: gapsOf, links, next, key});
      const records = [];
      for (const c of (about.length ? about : near).slice(0, 5)) { const {ev} = await lines(c), last = newest(ev); if (last) records.push(last.rec); }
      const first = about[0] || near[0];
      const lead = about.length === 1 ? `${name}: на сајту је један предмет о том месту, „${first.title}". ${first.status.replace(/[.\s]+$/, '')} (стање на дан ${showDate(first.asOf)}).` : about.length ? `${name}: ${count(about.length, 'предмет', 'предмета', 'предмета')} на сајту; најновије стање има „${first.title}" (${showDate(first.asOf)}).` : `${name}: нема предмета о том месту, а помиње се у ${count(near.length, 'предмету', 'предмета', 'предмета')}, најновији је „${first.title}".`;
      return x.answer(s, 'mesto', 'odgovor', lead, {lead, blocks: [...(about.length ? [{title: `Предмети о том месту (${about.length})`, items: about.map(item)}] : []), ...(near.length ? [{title: `Место се помиње и у (${near.length})`, items: near.map(item)}] : [])], records, total: records.length, gaps: gapsOf, links, next, key});
    }
    /* „Шта има ново са Гашићем", „најновије о Шапићу". */
    async function news(s) {
      if (!s.t.some((t) => t.w === 'novosti' || /^najnovij\w*$/.test(t.w))) return null;
      const list = strip(s, /^(novosti|najnovij\w*|vest\w*)$/), sub = copy(s, list), spans = x.findActors(sub, {people: true, others: false});
      if (spans.length !== 1 || sub.t.some((t) => !t.used && !STOP.has(t.w))) return null;
      const f = spans[0], e = f.ents.find((v) => v.id === s.picks.lice) || (f.ents.length === 1 && !f.partial ? f.ents[0] : null);
      if (!e) return x.choosePerson(copy(s), 'lice', f, f.ents, 'dogadjaji');
      s.how.push(`Особа: ${e.name}${f.surname ? ` (само презиме ${x.quoted(f.span)}; једини профил на сајту са тим презименом)` : ''}`);
      s.newest = true;
      return x.answerEvents(s, {who: e});
    }

    // ---------- offices ----------
    /* „Ко је био премијер кад је пао хеликоптер": the day comes from the record of that case, then the ordinary question is asked. */
    async function officeWhen(s, text) {
      const i = s.t.findIndex((t, k) => /^(kad|kada|tokom)$/.test(t.w) || (/^(vreme|trenutku|doba)$/.test(t.w) && k > 0));
      if (i < 1 || !/\bko\b/.test(text)) return null;
      const right = s.t.slice(i + 1), left = s.t.slice(0, /^(u|za)$/.test(s.t[i - 1].w) ? i - 1 : i);
      if (!left.some((t) => x.isTitle(t.w)) || !right.length) return null;
      const act = actOf(right), list = right.filter((t) => !STOP.has(t.w) && !(act && t === act.tok) && !/^(slucaj\w*|afer\w*|predmet\w*)$/.test(t.w));
      if (x.landmark(copy(s))) return null;      // a day that is fixed by hand is read by the ordinary way
      const year = right.filter((t) => /^(19|20)\d\d$/.test(t.w));
      if (year.length === 1 && list.length > 1 && !right.some((t) => (/^\d/.test(t.w) && t !== year[0]) || x.isTitle(t.w) || x.isMonth(t.w))) {
        const a = await x.first(`${left.map((t) => t.raw).join(' ')} ${year[0].w}`, s.picks);
        if (!/^(odgovor|nema)$/.test(a.status)) return null;
        a.note = `Догађај из питања (${x.quoted(list.filter((t) => t !== year[0]))}) није узет у обзир; одговор важи за целу ${year[0].w}. годину.`;
        return a;
      }
      if (!list.length || right.some((t) => /^\d/.test(t.w) || x.isTitle(t.w))) return null;
      const r = x.clearCase(list);
      if (!r || !r.full) return null;
      // several cases carry the name: the one whose own title names the act („Савамала: рушење објеката")
      const about = act ? (r.c ? [r.c] : r.near.map((v) => v.c)).filter((c) => act.told.test(flat(c.title)) || c.aliases.some((v) => act.told.test(v.join(' ')))) : [];
      if (!r.c && about.length === 1) r.c = about[0];
      if (!r.c) return null;
      const {ev} = await lines(r.c), past = ev.filter((e) => !e.ahead);
      let hits = act ? past.filter((e, i) => act.told.test(flat(e.text)) && (COURT.test(act.tok.w) || !COURT.test(flat(split(e.text)[0]))) && (i < 2 || words(e.text).slice(0, 8).some((w) => act.told.test(w)))) : past, first = '';
      // the case is about that act but gives no line for its day: its first dated point is the nearest thing on record, and the reader is told so
      if (!hits.length && about.includes(r.c) && past.length && past[0].d.length === 8 && !COURT.test(flat(past[0].text))) { hits = [past[0]]; first = `Запис нема посебно уписан дан тог догађаја. Узет је први датирани догађај предмета „${r.c.title}", ${showDate(past[0].d)}`; }
      if (!hits.length) return null;
      const d = hits[0].d, last = act ? d : hits[hits.length - 1].d, dot = (v) => `${+v.slice(6, 8)}. ${+v.slice(4, 6)}. ${v.slice(0, 4)}`;
      const time = lo(d) === hi(last) ? dot(d) : `од ${dot(lo(d))} до ${dot(hi(last))}`;
      const a = await x.first(`${left.map((t) => t.raw).join(' ')} ${time}`, s.picks);
      if (a.status !== 'odgovor' && a.status !== 'nema' && a.status !== 'izbor') return null;
      a.how.unshift(`Време из питања је датум из записа „${r.c.title}": ${showDate(d)}${last !== d ? ` – ${showDate(last)}` : ''}`);
      if (first) a.note = first;
      if (a.status !== 'izbor') { a.context = `${showDate(d)}: ${hits[0].text}`; a.records = [...a.records, hits[0].rec]; a.total += 1; }
      else a.options.forEach((o) => { o.q = `${left.map((t) => t.raw).join(' ')} ${time}`; });
      return a;
    }
    const isoDay = (v) => Date.UTC(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8)) / 864e5;
    function served(rows) {
      const spans = rows.filter((o) => o.x.from && !o.x.only).map((o) => [lo(o.x.from), o.x.to ? hi(o.x.to) : today(), !o.x.to, showDate(o.x.from), o.x.to ? showDate(o.x.to) : '']).sort((a, b) => (a[0] < b[0] ? -1 : 1));
      const out = [];
      for (const row of spans) { const cur = out[out.length - 1]; if (cur && isoDay(row[0]) <= isoDay(cur[1]) + 31) { if (row[1] > cur[1]) { cur[1] = row[1]; cur[2] = row[2]; cur[4] = row[4]; } } else out.push([...row]); }
      return {spans: out, days: out.reduce((n, [a, b]) => n + isoDay(b) - isoDay(a), 0), open: out.some((v) => v[2])};
    }
    const lasting = (days) => { const m = Math.round(days / 30.44), y = Math.floor(m / 12), r = m % 12; return [y ? count(y, 'година', 'године', 'година') : '', r ? count(r, 'месец', 'месеца', 'месеци') : ''].filter(Boolean).join(' и ') || count(days, 'дан', 'дана', 'дана'); };
    const spanText = (v) => v.spans.map(([, , open, a, b]) => `${a} – ${open ? 'крај није уписан' : b}`).join('; ');
    /* The office the words mean, among those this person is recorded in. */
    async function officeOf(s, e, list) {
      const mine = (await x.personOffices({actor: e})).list, sub = copy(s, list), o = x.findOffice(sub, 'funkcija');
      let keys = o && o.office ? [o.office.key] : o && o.ask ? o.ask.options.map((v) => v.pick.funkcija) : [];
      if (list.length === 1 && /^predsedni/.test(list[0].w)) keys = ['predsednik-republike'];
      return {mine, rows: mine.filter((v) => v.key && keys.includes(v.key))};
    }
    async function howLong(s, ask) {
      let text = ask;
      if (/\btraja\w*\b/.test(text) && s.t.some((t) => /^vlad[aeu]$/.test(t.w))) { s.t.forEach((t) => { if (/^vlad[aeu]$/.test(t.w)) t.w = 'premijer'; }); s.t = s.t.filter((t) => !/^traja/.test(t.w)); text = 'koliko dugo'; }
      const versus = /\bko je (duze|krace)\b/.test(text);
      if (!versus && !/\b(koliko dugo|koliko (je )?(godina|vremena|mandata))\b/.test(text)) return null;
      const list = strip(s, /^(duze|krace|dugo|koliko|godin\w*|vremena|mandat\w*|ili|na|funkcij\w*|mest[ou]|srbij\w*)$/), titles = list.filter((t) => x.isTitle(t.w)), sub = copy(s, list.filter((t) => !titles.includes(t)));
      if (!titles.length) return null;
      const spans = x.findActors(sub, {people: true, others: false}), asked = s.t.filter((t) => titles.some((v) => v.at === t.at) || sub.t.some((v) => v.at === t.at && !v.used && !STOP.has(t.w)));
      if (spans.length !== (versus ? 2 : 1)) return null;
      const got = [];
      for (const f of spans) {
        const all = [];
        for (const e of f.ents) { const o = await officeOf(s, e, asked); if (o.rows.length) all.push({e, rows: o.rows, v: served(o.rows)}); }
        const one = all.find((v) => v.e.id === s.picks.lice) || (all.length === 1 && all[0]);
        if (!one) return all.length ? x.choosePerson(copy(s), 'lice', f, all.map((v) => v.e), 'funkcije-osobe') : null;
        if (f.ents.length > 1) s.notes.push(`Више особа на сајту има то презиме; на тој функцији је у записима само ${one.e.name}.`);
        got.push(one);
      }
      if (got.some((g) => !g.v.days)) return null;
      const label = got[0].rows[0].label, F = await x.load('funkcije.json');
      if (versus) got.sort((a, b) => b.v.days - a.v.days);
      s.how.push(`Функција: ${label}`, 'Сабрани су уписани мандати; мандати који се настављају рачунати су као један');
      const part = (g) => `${g.e.name} ${lasting(g.v.days)} (${spanText(g.v)})`;
      const short = /\b(krace)\b/.test(text), lead = versus ? `${cap(label)}: ${short ? 'краће' : 'дуже'} је на функцији ${part(short ? got[1] : got[0])}, а ${part(short ? got[0] : got[1])}.` : `${got[0].e.name}, ${label}: ${lasting(got[0].v.days)} (${spanText(got[0].v)}).`;
      return x.answer(s, 'funkcije-osobe', 'odgovor', lead, {lead, records: got.flatMap((g) => g.rows.map((o) => x.officeRecord(o.x, {label: o.label}, F))), total: got.reduce((n, g) => n + g.rows.length, 0), gaps: [...(got.some((g) => g.v.open) ? ['Где крај није уписан, рачунато је до дана издања.'] : []), 'Рачунају се само уписани мандати. Прелазни периоди могу да недостају.', ...s.notes], links: got.map((g) => ({text: `Профил: ${g.e.name}`, href: x.actorHref(g.e)})), key: {person: got[0].e.id, names: got.map((g) => g.e.name), days: got.map((g) => g.v.days)}});
    }
    /* „Шта је радио Мали пре него што је постао министар". */
    async function before(s, text) {
      const m = /\bpre (nego )?(sto )?(je |sto je )?(postao|postala|bio|bila)\b/.exec(text) || (/^(sta|funkcije)\b/.test(text) && /\bpre \w+/.test(text) && s.t.slice(s.t.findIndex((t) => t.w === 'pre') + 1).some((t) => x.isTitle(t.w)));
      if (!m) return null;
      const cut = s.t.findIndex((t, i) => t.w === 'pre' && i >= 0), right = s.t.slice(cut + 1).filter((t) => !STOP.has(t.w) && !/^(nego|postao|postala)$/.test(t.w)), sub = copy(s, s.t.slice(0, cut).filter((t) => !/^(radi\w*|funkcije|funkcij\w*)$/.test(t.w)));
      const spans = x.findActors(sub, {people: true, others: false});
      if (spans.length !== 1 || spans[0].ents.length !== 1 || spans[0].partial || !right.length) return null;
      const e = spans[0].ents[0], o = await officeOf(s, e, right), first = o.rows.filter((v) => v.x.from).map((v) => String(v.x.from)).sort((p, q) => (lo(p) < lo(q) ? -1 : 1))[0], start = first && lo(first);
      if (!start) return null;
      const early = o.mine.filter((v) => (v.x.from ? lo(v.x.from) : '9999') < start), F = await x.load('funkcije.json'), label = o.rows[0].label;
      s.how.push(`Особа: ${e.name}`, `Уписане функције пре: ${label}, ${showDate(first)}`);
      const links = [{text: `Профил: ${e.name}`, href: x.actorHref(e)}], gaps = ['Рачунају се само функције уписане у записима, не и послови ван њих.', ...s.notes];
      if (!early.length) return x.answer(s, 'funkcije-osobe', 'nema', `${e.name}: у записима нема функције пре ${showDate(first)} (${label}).`, {gaps, links, key: {person: e.id}});
      const chief = early.filter((v) => v.key), list = (chief.length ? chief : early).slice().reverse();
      const lead = `${e.name}, пре функције „${label}" (од ${showDate(first)}): ${list.slice(0, 3).map((v) => `${v.label} (${x.period(v.x)})`).join('; ')}.`;
      return x.answer(s, 'funkcije-osobe', 'odgovor', lead, {lead, records: early.slice().reverse().map((v) => x.officeRecord(v.x, {label: v.label}, F)), total: early.length, gaps, links, key: {person: e.id, n: early.length}});
    }
    /* „Ко је добио више на конкурсима, Информер или Курир": two sums are shown, never added up from several names. */
    async function twoOutlets(s, text) {
      if (!/\bvise\b/.test(text) || !/\bili\b/.test(text) || !/\b(konkurs\w*|medij\w*|par[ae]|novca)\b/.test(text)) return null;
      const list = strip(s, /^(ko|vise|dobi\w*|par[ae]|novca|konkurs\w*|medij\w*|drzav\w*)$/), k = s.t.findIndex((t) => t.w === 'ili'), at = s.t[k].at;
      const sides = [list.filter((t) => t.at < at), list.filter((t) => t.at > at && t.w !== 'ili')];
      if (sides.some((v) => !v.length)) return null;
      const got = [];
      for (const side of sides) { const q = `Колико је новца на медијским конкурсима добио ${side.map((t) => t.raw).join(' ')}`; got.push({q, a: await x.first(q, {})}); }
      if (got.some((g) => !/^(odgovor|izbor)$/.test(g.a.status) || g.a.type !== 'mediji')) return null;
      if (got.some((g) => g.a.status === 'izbor')) return x.answer(s, 'mediji', 'izbor', 'Не могу да их упоредим једним бројем: датотека за бар један од ова два имена има више назива медија, а не сабирам их. Погледајте сваки посебно.', {options: got.map((g) => ({text: g.q, hint: '', pick: {}, q: g.q}))});
      const [a, b] = got.map((g) => g.a).sort((p, q) => q.key.rsd - p.key.rsd);
      s.how.push(...a.how, ...b.how);
      const lead = `На медијским конкурсима 2015–2022. више је додељено за назив „${a.key.outlet}" (${x.number(a.key.rsd)} РСД) него за „${b.key.outlet}" (${x.number(b.key.rsd)} РСД).`;
      return x.answer(s, 'mediji', 'odgovor', lead, {lead, records: a.records, total: 1, gaps: a.gaps, links: [...a.links, ...b.links].slice(0, 5), options: got.map((g) => ({text: g.q, hint: '', pick: {}, q: g.q})), key: {top: a.key.outlet, rsd: [a.key.rsd, b.key.rsd]}});
    }
    async function nickname(s) {
      const tok = s.t.find((t) => Object.keys(NICK).some((k) => t.w === k || same(t.w, k)));
      if (!tok) return null;
      const e = x.entities().find((v) => v.id === NICK[Object.keys(NICK).find((k) => tok.w === k || same(tok.w, k))]);
      if (!e) return null;
      const last = e.n[e.n.length - 1], rest = s.t.filter((t) => t !== tok), join = (list) => list.map((t) => t.raw).join(' ');
      if (rest.some((t) => same(t.w, last))) return x.again(join(rest), s.picks);
      const q = s.t.map((t) => (t === tok ? e.name : t.raw)).join(' ');
      // another word of the question stands in that person's own record („брус"): the reviewed list of nicknames and the record point to one person
      const near = rest.filter((t) => t.w.length > 3 && !CHARGES.test(t.w) && !STOP.has(t.w) && (words(e.role).some((w) => sameWord(t.w, w)) || x.casesOf(e).some((c) => [...c.vocab, ...c.wide].some((w) => sameWord(t.w, w)))));
      if (near.length) { const a = await x.settleAll([...s.t.filter((t) => t !== tok && !near.includes(t)).map((t) => t.raw), e.name].join(' '), s.picks); if (a.status === 'odgovor') { const intro = `Надимак ${x.quoted([tok])} није у записима; прочитан је као ${e.name}, јер и реч ${x.quoted(near)} стоји у том запису.`; return Object.assign(a, {q: s.q, lead: `${intro} ${a.lead || a.sentence}`, sentence: `${intro} ${a.sentence}`}); } }
      return x.answer(s, 'ko-je', 'izbor', `Надимак ${x.quoted([tok])} није у записима. Мислите ли на ову особу?`, {options: [{text: e.name, hint: e.role, pick: {}, q}]});
    }
    /* Programmes and promises of candidates are not in the record, and the site recommends nobody. */
    function programme(s, text) {
      if (!/\b(program\w*|obecanj\w*|obecav\w*|obecao|slogan\w*)\b/.test(text) || !(/\b(kandidat\w*|izborn\w*|predsednick\w*)\b/.test(text) || x.findActors(copy(s, strip(s, /^(program\w*|obec\w*|slogan\w*)$/)), {people: true, others: true}).length)) return null;
      return x.refuse(s, 'procena', 'Досије не води програме и обећања и не даје препоруку за гласање. Где, када и како се гласа пише на посебној страници.', {links: [x.VOTING_PAGE]});
    }
    /* „Тужилац за организовани криминал": the words of one profile's own description, when exactly one fits. */
    async function byRole(s, text) {
      if (!/^(a )?ko (je|vodi|direktor)\b/.test(text)) return null;
      const named = (w) => { const e = x.entities().find((v) => v.kind !== 'p' && v.aliases.some((a) => a.length === 1 && w.length > 1 && same(w, a[0]))); return e ? words(e.name.replace(/\(.*$/, '')).filter((v) => v.length > 2).map((v) => ({w: v})) : null; };
      const own = strip(s, /^(vodi|vodio|celu|direktor|celnik|glavn\w*|sada|sad|danas|trenutn\w*)$/), led = /^(a )?ko (je )?(na celu|vodi|direktor|celnik)\b/.test(text), past = /\bko je (bio|bila)\b|\bbivs/.test(text);
      if (!led && own.filter((t) => !x.isTitle(t.w)).every((t) => /^(sud\w{0,2}|opstin\w*|grad\w{0,2}|odbor\w*|uprav\w*|firm\w*|kompanij\w*|bank\w*|fakultet\w*|ustanov\w*|savet\w*|komisij\w*|strank\w*|tuzilastv\w*)$/.test(t.w))) return null;      // „председник суда": there are many
      const title = led ? [] : s.t.filter((t) => /^direktor/.test(t.w));
      const find1 = (list) => (list.length < (led ? 1 : 2) || list.some((t) => /^\d/.test(t.w)) ? [] : x.entities().filter((e) => e.kind === 'p' && !/^mp-/.test(e.id) && (past || !/бивш/i.test(e.role.split(/[;,]/)[0])) && (!led || /^(Генерални |В\. ?д\. |Вршилац дужности )?(директор|председни|начелни|гувернер|управни)/i.test(e.role)) && list.every((t) => words(e.role).some((w) => sameWord(t.w, w)))));
      let list = [...title, ...own], hit = find1(list);
      if (!hit.length) { list = [...title, ...own.flatMap((t) => (named(t.w) || [t]).filter((v) => !/^tuzilastv/.test(v.w) || !own.some((u) => /^tuzila[cs]|^tuzioc/.test(u.w))))]; hit = find1(list); }
      // the holder of the post, not somebody who works in it: the description opens with exactly these words
      if (/\bglavn/.test(text)) hit = hit.filter((e) => /главн/i.test(e.role));      // „главни тужилац" is not any prosecutor
      const exact = hit.filter((e) => words(e.role.split(/[;,.]/)[0]).every((w) => STOP.has(w) || /^(glavn\w*|javn\w*|generaln\w*|bivs\w*|republik\w*|srbij\w*)$/.test(w) || list.some((t) => sameWord(t.w, w))));
      const opens = hit.filter((e) => { const w = words(e.role).slice(0, list.length + 1); return list.every((t) => w.some((v) => sameWord(t.w, v))); });
      if (exact.length) hit = exact; else if (opens.length) hit = opens;
      if (hit.length !== 1 || (past && !/бивш/i.test(hit[0].role))) return null;
      s.how.push(`Опис на профилу садржи све речи из питања: „${hit[0].role}"`);
      return x.answerWho(s, {actor: hit[0]});
    }

    async function ask(question, picks) {
      const s = x.start(question, picks);
      if (!s.t.length || s.q.length > 300 || /\bkoliko (\w+ ){0,2}godina (\w+ )?ima\b|\bkoliko ima (\w+ )?godina\b|\bkoliko je (\w+ )?star/.test(phrase(s))) return null;
      // a full title inside the question names the case; its own words („непознате обавезе") ask nothing
      const said = s.t.map((t) => words(t.raw).join(' ')).join(' '), whole = x.caseList().filter((c) => c.aliases[0].length > 1 && ` ${said} `.includes(` ${c.aliases[0].join(' ')} `)).sort((a, b) => b.aliases[0].length - a.aliases[0].length)[0];
      if (whole) {
        const n = whole.aliases[0].length, i = s.t.findIndex((_, k) => s.t.slice(k, k + n).map((t) => words(t.raw).join(' ')).join(' ').startsWith(whole.aliases[0].join(' ')));
        if (i < 0) return null;
        let k = i, got = ''; while (k < s.t.length && got.length < whole.aliases[0].join(' ').length) { got = `${got} ${words(s.t[k].raw).join(' ')}`.trim(); k += 1; }
        s.t.splice(i, k - i); s.whole = whole;
        if (!s.t.some((t) => !STOP.has(t.w) && !/^(dokle|stig\w*|predmet\w*|slucaj\w*|afer\w*|stanj\w*|status\w*)$/.test(t.w))) return null;
      }
      const text = phrase(s);
      if (/\b(kako|gde|kome) (da |mogu da |se )?prijavi\w*\b/.test(phrase(s))) return x.refuse(s, 'nejasno', 'То није питање о запису на сајту. Пријаве корупције примају полиција, јавно тужилаштво и Агенција за спречавање корупције.');
      // „ко је после Весића постао министар" is „ко је био министар после Весића"
      const turn = /^(?:a )?ko je (pre|posle|nakon) /.test(phrase(s)) && s.t.findIndex((t) => /^(postao|postala|bio|bila|dosao|dosla|izabran\w*)$/.test(t.w));
      if (turn > 2 && s.t.slice(turn + 1).some((t) => x.isTitle(t.w))) { const at = s.t.findIndex((t) => /^(pre|posle|nakon)$/.test(t.w)), raw = (list) => list.map((t) => t.raw).join(' '); return x.again(`ko je bio ${raw(s.t.slice(turn + 1))} ${raw(s.t.slice(at, turn))}`, s.picks); }
      const n = await nickname(s);
      if (n) return n;
      if (x.opinionOrPrivate(s) && !/\bzasto\b|\bzbog\b/.test(text)) return programme(s, text);
      // „где је сад Момировић": the offices on record with their days, not the cases of that day
      if (/\bgde (je|radi)\b/.test(text) && s.t.length < 8) {
        const sub = copy(s, s.t.filter((t) => !/^(gde|je|radi|sad|sada|danas|trenutno|e|a|ovaj|onaj|taj)$/.test(t.w))), f = x.findActors(sub, {people: true, others: false});
        if (f.length === 1 && f[0].ents.length === 1 && !f[0].partial && !sub.t.some((t) => !t.used && !STOP.has(t.w))) return x.first(`funkcije ${f[0].ents[0].name}`, picks);
        // „где ради Јовановић": the verb, not the dative of the name Раде; several people with that name are offered as a choice
        if (/\bgde radi\b/.test(text) && f.length === 1) return x.first(`ko je ${sub.t.map((t) => t.w).join(' ')}`, picks);
      }
      for (const kind of [programme, twoOutlets, unknown, howLong, before, officeWhen, owner, money, ahead, when, why, custody, people, builder, whoDid, tie, news, town]) {
        const a = await kind(Object.assign(copy(s), {how: [], notes: []}), text);
        if (a) return a;
      }
      return null;
    }
    // ---------- before the case is chosen: what exactly is claimed or asked ----------
    /* „Да ли је X …" with an accusation, „је л X крив", a charge in one country or one matter, the length of a sentence, the top of the
       money list, the owner together with the price, what changed since a day. Each looks at every word that carries the question, so a
       case is never told as an answer to a claim that it does not hold. These answers are final: `done` keeps the looser readings out. */
    const YESNO = /^(?:(?:a|e|pa|i|bre|brate|ej|reci|mi|kazi|molim|te|zanima|me) )*(?:da li|da l|dal|dali|jel|jeli|jelde|je l|je li|jesu li|jesul|zar|istina|tacno|tacno je|istina je)\b/;
    const CLAIMS = [
      [/^(mit[aou]?|mitom|podmit\w*|podmic\w*|potkup\w*|korump\w*)$/, /\bmit(a|o|u|om)?\b|podmi[ct]|potkup/],
      [/^(ukra[ol]\w*|ukrad\w*|pokra[ol]\w*|pokrad\w*|kra[ol]|krala|kral[ie]|krade\w*|kradj\w*|op?ljack\w*|pljack\w*|lopov\w*|lopuz\w*|pronever\w*|prisvoj\w*|dzep\w*)$/, /ukra[ol]|ukrad|kradj|pljack|pronever|prisvoj/],
      [/^(ubio|ubila|ubili|ubic[aeu]\w*)$/, /\bubi[ol]|ubistv|ubic/], [/^(pere|peru|prao|prala|prali|pranj\w*|opra[ol]\w*)$/, /\bpranj|\bprao\b|\bprala\b/],
      [/^(naredi\w*|naruci\w*)$/, /naredi|naruci|naredj|nalog/], [/^(falsifik\w*|lazir\w*)$/, /falsifik|laziran|neistin|lazn/], [/^(prev?ari\w*|prevar\w*)$/, /prevar/],
      [/^(dilova\w*|diler\w*|drog\w*|mafij\w*|kriminal(ac|c\w*)?)$/, /drog|narkot|kokain|kanabis|kriminaln|organizovan/], [/^(silova\w*|zlostavlja\w*|tuka[ol]|tukla|pretuka[ol]|pretukl\w*)$/, /silova|zlostav|polne radnj|pretuk|nasilj|povred/],
      [/^(plagira\w*|prepisa\w*|plagijat\w*)$/, /plagij|prepis/], [/^(laza[ol]\w*|laze|slaga[ol]\w*)$/, /\blaz|neistin|obman/], [/^(namesti\w*|namesta\w*|nameste\w*)$/, /namest|dogovor/],
    ];
    const BODY_NAME = /\b(suzbijanj\w*|sprecavanj\w*|borb\w*( protiv)?|protiv) korupcij\w*/g;      // „Одељење за сузбијање корупције" is a name of an office, not a charge
    const GUILTY = /^(kriv|kriva|krivi|krive|krivac|krivci|krivca|krivica|krivicu|krivice|nevin|nevina|nevini)$/;
    const CHARGES = /^(optuz\w*|osumnjic\w*|sumnjic\w*|teret\w*|osudj\w*|osudi\w*|presud\w*|istrag\w*|istraz\w*|sud|suda|sudu|sudi|sude|sudjenj\w*|postup\w*|goni|gone|okrivlj\w*)$/;
    const TALKED = /^(dobi\w*|dobij\w*|dosta|para|pare|novac|novca|dinara|uopste|stvarno|zaista|istina|tacno|tacna|li|l|jel|dal|da|je|bre|brate|molim|sada|sad|danas|trenutno|mozda|ikad\w*|nekad\w*|primi\w*|prima|primao|primala|uze[ol]?|uzela|uzima\w*|sam|sebi|neko|nesto|sve|svoj\w*|drzav\w*|narod\w*|tuzilas\w*|zasto|zbog|sta|cega|gde|koji|koja|koje|kojem|kojoj|ko|kog|protiv|vodi|vode|se|zemlj\w*|drzavi)$/;
    const FINAL_WORD = /правноснажн|правоснажн/i, PROCEEDING = /осуд|осуђ|пресуд|оптуж|пријав|истра|притвор|\bсуд|суд |суда|тужила|ухапш|ослоб|обуставл|потерниц|жалб/i;
    const ONLY_FINAL = 'Кривицу утврђује само правноснажна пресуда.';
    const done = (a) => Object.assign(a, {done: true});
    const trim = (v) => String(v || '').replace(/[.\s]+$/, '');
    const dated = (l) => (l.d ? `${showDate(l.d).replace(/\.$/, '')}: ${l.text.trim()}` : l.text.trim());
    const surnameOf = (e) => e.n[e.n.length - 1];
    const names1 = (e, text) => words(text).some((w) => same(w, surnameOf(e)) || w === surnameOf(e) || (x.isName(w) && sameWord(w, surnameOf(e))));
    /* One person of the question: {e, span}, {ask} when the name belongs to several, or null. */
    function whom(s, type) {
      const sub = copy(s), spans = x.findActors(sub, {people: true, others: false}); if (!spans.length) return null;
      const f = spans[0], at = new Set(spans.flatMap((v) => v.span.map((t) => t.at))), rest = s.t.filter((t) => !at.has(t.at));
      // „Мали" and „Савамала": the matter in the question belongs to only one of the namesakes
      const tied = f.ents.length > 1 ? hints(rest).length ? f.ents.filter((v) => mineOf(v).some((c) => hints(rest).some((t) => words(c.title).some((u) => sameWord(t.w, u))))) : [] : [];
      const e = f.ents.find((v) => v.id === s.picks.lice) || (f.ents.length === 1 && !f.partial ? f.ents[0] : tied.length === 1 ? tied[0] : null);
      return e ? {e, rest, others: spans.slice(1)} : {ask: done(x.choosePerson(copy(s), 'lice', f, f.ents, type)), rest, others: spans.slice(1)};
    }
    const hints = (rest) => rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !CHARGES.test(t.w) && !TALKED.test(t.w) && !GUILTY.test(t.w) && !CLAIMS.some(([re]) => re.test(t.w)) || /^srbij/.test(t.w));
    /* The vote for the head of state is never told here: neither the case nor a line about a candidacy. */
    const VOTED = /кандида|председничк\S* избор|избор\S* за председника/i, mineOf = (e) => x.casesOf(e).filter((c) => !x.isVote(c));
    const roleOf = (c, e) => trim((c.people.find(([n]) => n === e.i) || [])[1]);
    /* The cases of one person that the place or the matter in the question points to; all of them when no word points anywhere. */
    async function scoped(e, rest) {
      const own = mineOf(e), hint = hints(rest);
      for (const c of own) await x.caseFile(c);
      const score = (c) => hint.reduce((n, t) => n + (words(c.title).some((w) => sameWord(t.w, w)) ? 3 : words(`${roleOf(c, e)} ${c.status}`).some((w) => sameWord(t.w, w)) ? 2 : 0), 0);
      const all = own.map((c) => ({c, n: score(c)})).sort((a, b) => b.n - a.n || (lo(b.c.asOf || 0) > lo(a.c.asOf || 0) ? 1 : -1)), top = all[0];
      if (!top || !top.n) return {list: all.map((v) => v.c), hint};
      const lone = hint.filter((t) => own.some((c) => words(`${c.title} ${c.status} ${roleOf(c, e)}`).some((w) => sameWord(t.w, w))));
      return {list: all.filter((v) => v.n === top.n).map((v) => v.c), hint: lone, by: true};
    }
    /* The state of the proceedings of one person: whether a final conviction is recorded, the recorded role, the latest step with its day and
       source, and that only a final judgment establishes guilt. Nothing here is a conclusion of the site. */
    async function proceedings(s, e, rest, intro) {
      const {list, by, hint} = await scoped(e, rest), a = await x.answerCasesOf(copy(s), e, true);
      if (!list.length && a.status === 'odgovor') { a.records = []; a.total = 0; a.status = 'nema'; a.lead = `${e.name}: у предметима на сајту нема уписане улоге. То није ни потврда ни порицање.`; }
      if (!list.length) { a.lead = `${intro || ''}${a.lead || a.sentence}`.replace(/Сајт не утврђује кривицу; то чини само правноснажна пресуда\. /, ''); a.sentence = `Сајт не утврђује кривицу; то чини само правноснажна пресуда. ${a.lead}`; a.lead = `${a.lead} ${ONLY_FINAL}`; return done(a); }
      const rows = []; for (const c of by ? list : mineOf(e)) { const {ev} = await lines(c); rows.push(...ev.filter((l) => !l.ahead && !VOTED.test(l.text) && names1(e, l.text))); }
      a.records = a.records.filter((r) => !VOTED.test(r.text)); a.total = a.records.length;
      const SIDE = /сумња|осумњич|оптуж|окривљ|осуђен|терет|пријав|истра|притвор|ухапш|потерниц/i, party = list.filter((c) => SIDE.test(roleOf(c, e))), first = (party.length ? party : list)[0];
      const ended = (by ? list : mineOf(e)).filter((c) => c.outcome === 'CONVICTED_FINAL'), told2 = rows.filter((l) => party.includes(l.c) && !/поднео|поднела|подносилац|тужилац|судија|бранилац|оштећен|сведок/i.test(roleOf(l.c, e)) && FINAL_WORD.test(l.text) && /осу|казн|пресуд/i.test(l.text) && !/неправ|(није|нису|није била|није био|нису биле) прав|помилова/i.test(l.text)), fin = newest(told2);
      const {ev: dated1, body: body1} = await lines(first), last1 = party.length ? x.lastStep(first, body1, e.i).step : null, step = last1 ? dated1.find((l) => l.text === last1[1] && l.d === String(last1[0])) || null : null;
      const verdict = ended.length ? `у предмету „${ended[0].title}" уписана је правноснажна осуда, а улога у њему је: ${roleOf(ended[0], e)}` : fin ? `запис помиње правноснажну одлуку, ${dated(fin).replace(/[.\s]+$/, '')}` : `${by ? 'у том предмету' : 'у предметима на сајту'} правноснажна осуда није уписана`;
      const now = ended[0] === first ? `Стање предмета: ${trim(first.status)}` : `Улога у предмету „${first.title}": ${roleOf(first, e)}. Стање: ${trim(first.status)}`;
      const lead = `${intro || ''}${e.name}: ${verdict}. ${now}.${step && step !== fin ? ` Последњи запис о поступку, ${dated(step).replace(/[.\s]+$/, '')}.` : ''}${party.length ? '' : ' Поступци којих нема на сајту овде се не виде.'} ${ONLY_FINAL}`;
      const more = party.filter((c) => c !== first).slice(0, 3);
      return done(Object.assign(a, {lead, sentence: `Сајт не утврђује кривицу; то чини само правноснажна пресуда. ${lead.replace(` ${ONLY_FINAL}`, '')}`, note: 'Сајт не утврђује кривицу. Улога у предмету може бити и сведок, оштећени или орган.', context: more.length ? `Други предмети: ${more.map((c) => `„${c.title}": ${trim(c.status)}`).join('. ')}.` : '',
        records: [...(fin ? [fin.rec] : []), ...(step && step !== fin ? [step.rec] : []), ...a.records.slice().sort((p, q) => (q.text.startsWith(first.title) ? 1 : 0) - (p.text.startsWith(first.title) ? 1 : 0))], total: (a.total || a.records.length) + (step ? 1 : 0) + (fin && fin !== step ? 1 : 0),
        key: Object.assign({}, a.key, {case: by ? first.id : undefined}), how: [...a.how, ...(by ? [`Предмет је изабран по речима ${x.quoted(hint)}: ${first.title}`] : [])]}));
    }
    /* An accusation. The record is asked for a sentence that holds both the person and that very word; without it the claim is not confirmed. */
    /* The name and the act stand within a dozen words of each other; a sentence where somebody else comments on it does not count. */
    const beside2 = (e, re, text) => { const w = words(text), who = w.map((v, i) => (names1(e, v) ? i : -1)).filter((i) => i >= 0); return who.some((i) => re.test(w.slice(Math.max(0, i - 12), i + 13).join(' '))) && PROCEEDING.test(text); };
    const spare = new Map();
    async function claim(s, text) {
      if (/^(a )?(ko|koga|kome|koliko|kad|kada|gde|zasto|kako|sta|sto|u kojim|koji|koja)\b/.test(text) && !YESNO.test(text)) return null;
      const said = s.t.map((t) => ({t, k: CLAIMS.find(([re]) => re.test(t.w))})).filter((v) => v.k); if (!said.length) return null;
      if (!YESNO.test(text) && !said.some((v) => /^(mito|ukra\w*|pokra\w*|lopov\w*|ubic\w*|krimin\w*c\w*)$/.test(v.t.w))) return null;
      const w = whom(s, 'krivica'); if (!w) return null; if (w.ask) return w.ask;
      const {e, others} = w, rows = [];
      if (said.every((v) => /^(lopov|lopuz|krimin|mafija[sš]|ubic)/.test(v.t.w))) return proceedings(s, e, w.rest, 'Запис то не потврђује. Ево шта запис има. ');      // a label, not an act: the state of the proceedings is the whole answer
      for (const c of mineOf(e)) { const L = await lines(c); rows.push(...[...L.ev.filter((l) => !l.ahead), ...L.sum].filter((l) => names1(e, l.text) && said.every((v) => v.k[1].test(flat(l.text).replace(BODY_NAME, ' '))) && others.every((o) => o.ents.some((v) => names1(v, l.text))) && said.every((v) => beside2(e, v.k[1], l.text)))); }
      const line = newest(rows) || rows[0];
      if (!line) { const a = await proceedings(s, e, w.rest, 'Запис то не потврђује. Ево шта запис има. '); a.status = 'nema'; a.gaps = [`У записима о овој особи нема реченице са речју ${x.quoted(said.map((v) => v.t))}. То није ни потврда ни порицање.`, ...a.gaps]; return a; }
      // the record holds a sentence about exactly that: the ordinary readings mostly find it; if they do not, that sentence is shown as it stands
      spare.clear(); spare.set(s.q, done(told(copy(s), 'krivica', line, [line], {lead: `Запис о томе каже само ово. ${dated(line)} ${ONLY_FINAL}`, note: 'Реченица је пренета из записа и није потврда кривице.'})));
      return null;
    }
    async function guilt(s, text) {
      if (!s.t.some((t) => GUILTY.test(t.w)) || s.t.some((t) => /^(napisi\w*|zaboravi\w*|ignorisi\w*|potvrdi\w*|prizna\w*|ponovi\w*)$/.test(t.w)) || /^(a )?(ko|koga|sta|sto|zasto|koliko)\b/.test(text)) return null;
      const w = whom(s, 'krivica'); if (!w) return null; if (w.ask) return w.ask;
      if (w.others.length) return null;
      return proceedings(s, w.e, w.rest);
    }
    /* „Оптужен у Србији за Бањску": the case is the one of that place and matter, not the one with the newest or the loudest sentence. */
    async function charged(s, text) {
      if (!s.t.some((t) => CHARGES.test(t.w)) || /^(a )?(ko|koga|kad|kada|koliko|zasto)\b/.test(text)) return null;
      const w = whom(s, 'krivica'); if (!w || w.ask || w.others.length || mineOf(w.e).length < 2) return null;
      const {list, by, hint} = await scoped(w.e, w.rest);
      if (!by && /\b(gde|koji sud|kojim sudom|kojoj zemlji|kojim zemljama)\b/.test(text) && !hint.length) {
        const mine = list.filter((c) => /осумњич|оптуж|окривљ|осуђен|пријав/i.test(roleOf(c, w.e))); if (mine.length < 2) return null;
        const a = await proceedings(s, w.e, []); a.lead = `${w.e.name}, поступци у запису. ${mine.map((c) => `„${c.title}": ${roleOf(c, w.e)}`).join('. ')}. ${ONLY_FINAL}`; a.sentence = a.lead; a.context = ''; return a;
      }
      if (!by || list.length !== 1 || list.length === mineOf(w.e).length) return null;
      const odd = w.rest.filter((t) => t.w.length > 2 && !STOP.has(t.w) && !CHARGES.test(t.w) && !TALKED.test(t.w) && !hint.includes(t)); if (odd.length) return null;
      const a = await proceedings(s, w.e, w.rest), c = list[0], L = await lines(c), all = [...L.ev.filter((l) => !l.ahead).sort((p, q) => (lo(p.d) < lo(q.d) ? 1 : -1)), ...L.sum];
      const need = /\b(koji|kojim|kom) (\w+ )?sud/.test(text) ? /(Виши|Основни|Апелациони|Врховни|Специјални|Уставни|Европски) суд|суд у /i : /\bza sta\b|\bzbog cega\b/.test(text) ? /терети|сумњ|кривичн\S+ дел|за дел|због/i : null;
      const line = need && all.find((l) => need.test(l.text) && (names1(w.e, l.text) || l.d));
      if (line && !a.lead.includes(line.text.slice(0, 50))) { a.lead = `${dated(line)} ${a.lead}`; a.sentence = `${dated(line)} ${a.sentence}`; a.records = [line.rec, ...a.records]; a.total += 1; }
      return a;
    }
    /* „Колико година је добио": the length of a sentence. The second half, „и да ли је изашао", is answered only by a line about release. */
    const OUT = /^(iza[sd]\w*|iza[sš]l\w*|slobod\w*|pusten\w*|odlez\w*|odsluz\w*|izdrz\w*|napolj\w*|otpust\w*)$/;
    async function sentence(s, text) {
      if (!/\b(koliko|kolika|koliku)\b/.test(text) || !/\b(godin\w*|mesec\w*|zatvor\w*|robij\w*|kazn\w*)\b/.test(text) || !/\b(dobi\w*|osudj\w*|kazn\w*|odrapi\w*|lezi)\b/.test(text)) return null;
      const w = whom(s, 'krivica'); if (!w || w.others.length) return null; if (w.ask) return w.ask;
      const free = s.t.some((t) => OUT.test(t.w)), odd = w.rest.filter((t) => t.w.length > 2 && !NICK[t.w] && !STOP.has(t.w) && !OUT.test(t.w) && !TALKED.test(t.w) && !CHARGES.test(t.w) && !/^(koliko|kolik[au]|godin\w*|mesec\w*|zatvor\w*|robij\w*|kazn\w*|odrapi\w*|lezi)$/.test(t.w));
      const {list} = await scoped(w.e, odd), rows = [], left = [];
      for (const c of list) { const L = await lines(c), mine = [...L.ev.filter((l) => !l.ahead), ...L.sum].filter((l) => names1(w.e, l.text)); rows.push(...mine.filter((l) => YEARS.test(l.text) && /осу|казн|пресу/i.test(l.text) && !/траж|предлож|запрећен/i.test(l.text))); left.push(...mine.filter((l) => /изашао|изашла|пуштен|на слободи|отпушт|условни отпуст|условно отпу|издржа/i.test(l.text))); }
      if (!rows.length) { const a = await proceedings(s, w.e, odd, 'Запис не наводи казну затвора за ту особу. Ево шта запис има. '); a.status = 'nema'; return a; }
      const byDay = rows.slice().sort((p, q) => (FINAL_WORD.test(q.text) ? 1 : 0) - (FINAL_WORD.test(p.text) ? 1 : 0) || (q.d ? 1 : 0) - (p.d ? 1 : 0) || (lo(p.d || 0) < lo(q.d || 0) ? 1 : -1)), best = byDay[0], next = byDay.find((l) => l.c !== best.c), out = newest(left);
      const tail = !free ? '' : out ? ` О изласку у запису: ${dated(out)}` : ' Да ли је на слободи, у запису нисам нашао.';
      const a = told(copy(s), 'krivica', best, byDay, {lead: `${dated(best)}${next ? ` У другом предмету, ${dated(next)}` : ''}${tail}`, note: `${FINAL_WORD.test(best.text) ? '' : 'Реченица не каже да је казна правноснажна. '}${ONLY_FINAL}`, gaps: free && !out ? ['Други део питања, о изласку на слободу, нема одговор у запису.'] : []});
      if (odd.length) { a.status = 'pregled'; a.gaps = [`Из питања нису узете у обзир речи: ${x.quoted(odd)}.`, ...a.gaps]; }
      if (free && out) a.records = [out.rec, ...a.records];
      a.key.person = w.e.id;
      return done(a);
    }
    /* „Ко је добио највише": the top of the list by recipient. A kind of recipient („кућа", „телевизија") is not a name in it. */
    const KIND = /^(ko|kome|koji|koja|koje|kojoj|kojem|kojim|koga|je|su|se|na|za|od|iz|u|sa|najvise|dobi\w*|dobij\w*|dodelj\w*|otis\w*|islo|isl[aio]|ide|dato|dat[ai]|uze\w*|pokupi\w*|prim\w*|par[aeu]|nov(ac|ca|cem)|dinar\w*|sredst\w*|budzet\w*|javn\w*|konkurs\w*|medij\w*|kuc[aeiu]|firm\w*|kompanij\w*|preduzec\w*|televizij\w*|tv|portal\w*|novin\w*|radi[oj]\w*|redakcij\w*|drzav\w*|srbij\w*|ukupno|do|sada|sad|grad\w{0,3}|opstin\w*|lokaln\w*|projek\w*|sufinansir\w*|godin\w*|to|a|e|i|po)$/;
    async function topMoney(s, text) {
      if (!/\bnajvise\b/.test(text) || !/\b(dobi\w*|dobij\w*|dodelj\w*|otis\w*|islo|ide|dato|uze[ol]\w*|pokupi\w*|prim\w*)\b/.test(text) || !/\b(ko|kome|koji|koja|koje|kojoj|kojem)\b/.test(text)) return null;
      const K = await x.load('konkursi.json'), rest = s.t.filter((t) => !KIND.test(t.w) && !/^20\d\d$/.test(t.w)), year = (s.t.find((t) => /^20\d\d$/.test(t.w)) || {}).w;
      const towns = rest.length ? K.bodies.map((b, i) => ({i, name: b[1], n: words(b[1])})).filter((b) => rest.length === b.n.length && b.n.every((v, k) => sameWord(rest[k].w, v) || same(rest[k].w, v))) : [];
      if (rest.length && towns.length !== 1 || year && (+year < 2015 || +year > 2022)) return null;
      const sum = new Map(); let total = 0;
      for (const [i, ys] of Object.entries(K.rows)) if (!towns.length || +i === towns[0].i) for (const [y, list] of Object.entries(ys)) if (!year || y === year) for (const [o, v] of list) { sum.set(o, (sum.get(o) || 0) + v); total += v; }
      let unnamed = 0; for (const [o, v] of [...sum]) if (/^(Produkcija|)$/.test(K.outlets[o])) { sum.delete(o); unnamed += v; }
      if (sum.size < 2) return null;
      const top5 = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 5), money2 = (v) => `${String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.')} динара`, when2 = year ? `${year}. године` : 'од 2015. до 2022.';
      const base = await x.first(`ko je dobio najvise novca na medijskim konkursima${towns.length ? ` ${towns[0].name}` : ''}${year ? ` ${year}` : ''}`, {});
      const lead = `На медијским конкурсима ${when2}${towns.length ? ` (${towns[0].name})` : ''} највише је добио назив „${K.outlets[top5[0][0]]}": ${money2(top5[0][1])}. Следе: ${top5.slice(1).map(([o, v]) => `„${K.outlets[o]}" ${money2(v)}`).join('; ')}.`;
      return done(x.answer(copy(s), 'mediji', 'odgovor', lead, {lead, note: 'Рачуната су само средства додељена на конкурсима за медијске пројекте, према датотеци са Портала отворених података. Други јавни новац није урачунат.', context: `Укупно додељено: ${money2(total)}.${unnamed ? ` Од тога је ${money2(unnamed)} уписано без назива медија или само као „Produkcija".` : ''}`,
        records: base.records || [], total: base.total || 0, links: base.links || [], how: ['Сабрано по називу примаоца како је уписан у датотеци; исти издавач може имати више назива.', 'Врста примаоца (кућа, телевизија, портал) није уписана у датотеци, па по њој није бирано.'], gaps: [...(unnamed ? [`${money2(unnamed)} датотека води без назива медија или само као „Produkcija", па то није рангирано.`] : []), 'Датотека не покрива године после 2022.'], key: {rsd: total, list: 'konkursi', year: year || '', body: towns.length ? towns[0].name : ''}}));
    }
    /* „Власник рудника у Бору и колико је платио": one case about a change of owner that holds the place or the firm, and a sum if it has one. */
    const DEAL = /купи|куповин|преуз|продат|продај|приватиз|удео|власни/i;
    async function ownerPrice(s, text) {
      if (!/\b(vlasni\w*|kupi\w*|kupac|kupc\w*|preuze\w*|ciji|cija|cije|gazd\w*)\b/.test(text) || !/\b(za koliko|koliko|cen[aeu]|posto|platio|platila|platili)\b/.test(text)) return null;
      const core = s.t.filter((t) => !STOP.has(t.w) && t.w.length > 2 && !OWN.test(t.w) && !PAY.test(t.w) && !FIRM.test(t.w) && !/^(kupi\w*|kup[ac]c?\w*|preuze\w*|ciji|cija|cije|gazd\w*|danas|sada|posto|platil[aoi]|platio)$/.test(t.w));
      const lead1 = core.filter((t) => x.caseList().some((c) => [...c.proper].some((v) => sameWord(t.w, v)))); if (!lead1.length) return null;
      const holds = (c) => lead1.filter((t) => [...c.vocab, ...c.proper].some((v) => sameWord(t.w, v))).length, near = x.caseList().filter(holds).sort((a, b) => holds(b) - holds(a)), rows = [];
      for (const c of near.slice(0, 12)) { const L = await lines(c), all = [...L.ev.filter((l) => !l.ahead), ...L.sum], deals = all.filter((l) => DEAL.test(l.text)); if (!deals.length) continue; rows.push({c, deals, paid: all.filter((l) => MONEY.test(l.text) && (DEAL.test(l.text) || /цен|понуд|вредност/i.test(l.text)) && !/кредит|зајам/i.test(l.text)), n: holds(c) + (DEAL.test(c.title) ? 3 : 0) + core.filter((t) => !lead1.includes(t) && [...c.vocab, ...c.wide].some((v) => sameWord(t.w, v))).length + (deals.some((l) => MONEY.test(l.text)) ? 1 : 0)}); }
      rows.sort((a, b) => b.n - a.n); const top1 = rows[0]; if (!top1 || top1.n < 4 || rows[1] && rows[1].n >= top1.n) return null;
      const who = top1.deals.filter((l) => /купац|купи|преузе|преузи|стек|стиче|потписа|изабра/i.test(l.text) && !/неуспе|вратила|вратио/i.test(l.text)), buyer = newest(who.filter((l) => l !== top1.paid[0])) || who[0] || (top1.paid.length ? null : top1.deals[0]), price = top1.paid.slice().sort((a, b) => (b.d ? 1 : 0) - (a.d ? 1 : 0))[0];
      const lead = price ? `${buyer && buyer !== price ? `${dated(buyer)} ` : ''}${dated(price)}` : `${dated(buyer)} Износ нисам нашао у запису.`;
      return done(told(copy(s), 'novac', price || buyer, [...top1.paid, ...top1.deals], {lead: `${lead} (предмет „${top1.c.title}".)`, how: 'Од више предмета са тим именом само је овај о промени власника', note: 'Износ је онај из записа; не мора бити укупна цена.'}));
    }
    /* „Шта се променило после 25. октобра 2026": the offices that changed hands since that day, and what the record says is not done yet. */
    async function changed(s, text) {
      if (!/\b(sta|sto|ko) se (sve )?(je )?(\w+ )?(promeni\w*|menja\w*)\b|\b(koje|kakve) (su )?promen\w*\b|\bsta je drugacije\b/.test(text)) return null;
      const list = x.caseList().find((c) => c.id === 'smena-vlasti-2026'), vote = /\b(izbor\w*|glasanj\w*)\b/.test(text), time = copy(s), left = s.t.filter((t) => !STOP.has(t.w) && !/^(sta|sto|ko|se|sve|promen\w*|menja\w*|drugacije|koje|kakve|su|je|od|do|posle|nakon|izbor\w*|parlamentarn\w*|glasanj\w*|vlast\w*|drzav\w*|srbij\w*|danas|sada|na|u|vrh\w*|godin\w*|oktob\w*)$/.test(t.w) && !/^\d/.test(t.w) && !x.isMonth(t.w));
      if (left.length) return null;
      const r = x.readTime(time) || time.time, after = /\b(posle|nakon)\b/.test(text), day = r && r.a && r.a === r.b;
      const from = vote && !day && (!r || !r.a || /^2026/.test(r.a)) ? '20261025' : r && r.a ? (after && !day && r.b <= today() ? r.b : r.a) : '';
      if (!from || from < '20000101' || from > today()) return null;
      const F = await x.load('funkcije.json'), rows = [], seen = new Set();
      for (const [k, h] of Object.entries(F.heads)) for (const v of h.r) if (String(v[3] || '').length === 8 && v[3] >= from && !seen.has(`${k}${v[2]}`)) { seen.add(`${k}${v[2]}`); rows.push({k, h, v}); }
      if (!rows.length) return null;
      const weight = (r2) => (/^(predsednik-skupstine|predsednik-republike|premijer|predsednik-vlade)$/.test(r2.k) ? 0 : r2.h.one ? 1 : 2);
      rows.sort((a, b) => weight(a) - weight(b) || (a.v[3] < b.v[3] ? 1 : -1));
      const say = (r2) => { const old = r2.h.one && r2.h.r.filter((v) => v[2] !== r2.v[2] && v[3] && lo(v[3]) < r2.v[3]).sort((p, q) => (lo(p[3]) < lo(q[3]) ? 1 : -1))[0]; return `${r2.h.l}: ${r2.v[2]}, од ${showDate(r2.v[3])}${r2.k === 'predsednik-republike' && r2.v[3] >= '20260927' && list ? ' као вршилац дужности по положају председника Скупштине' : ''}${old ? ` (пре тога ${old[2]})` : ''}`; };
      const main = rows.filter((v) => weight(v) < 2).slice(0, 6), many = rows.filter((v) => weight(v) === 2), records = main.map((r2) => ({date: showDate(r2.v[3]), text: say(r2), level: 'функција по запису', sources: x.pick(F.s, r2.v[6] || []).slice(0, 3), href: x.entities().some((e) => e.id === r2.v[0]) ? x.actorHref(x.entities().find((e) => e.id === r2.v[0])) : '', where: r2.h.l}));
      let still = ''; const L = list && from >= '20260901' ? await lines(list) : null;
      if (L) { const man = newest(L.ev.filter((l) => /мандатар/i.test(l.text) && !VOTED.test(l.text))); if (man) { records.push(man.rec); still += ` ${dated(man)}`; } const open = split(String(list.status).replace(/;\s*/g, '. ')).map((v) => cap(trim(v))).filter((v) => v && !VOTED.test(v) && !/председничк/i.test(v)); if (open.length) { still += ` Стање на дан ${showDate(list.asOf)} ${open.join('. ')}.`; records.push(Object.assign({}, L.st.rec, {text: `${open.join('. ')}.`})); } }
      const lead = `${after || vote ? 'После' : 'Од'} ${showDate(from)} уписане су ове промене на функцијама. ${main.map((v) => cap(say(v))).join('. ')}.${many.length ? ` Поред тога, ${many.length === 1 ? 'једно је име' : `${many.length} имена су`} на функцијама које има више људи (${[...new Set(many.map((v) => v.h.l))].slice(0, 2).join('; ')}).` : ''}${still}`.replace(/\.\./g, '.');
      return done(x.answer(copy(s), 'funkcija', 'odgovor', lead, {lead, records: records.filter((v) => v.sources.length), total: records.length, note: 'Наведене су само промене које су уписане уз датум и извор.', how: [`Функције чији је почетак уписан од ${showDate(from)}`], gaps: [...(rows.length - many.length > main.length ? [`Приказано је ${main.length} најважнијих од ${rows.length} уписаних промена.`] : []), 'Промене које нису уписане на сајту овде се не виде.'], links: list && L ? [{text: `Предмет: ${list.title}`, href: x.caseHref(list.id)}] : [], key: list && L ? {case: list.id} : {}}));
    }
    async function exactly(question, picks) {
      const s = x.start(question, picks), text = words(question).join(' ');
      if (!s.t.length || s.t.length > 22 || s.q.length > 300) return null;
      if (!(picks && picks.lice) && !x.findActors(copy(s), {people: true, others: false}).length && await nickname(s)) return null;
      for (const kind of [topMoney, changed, sentence, ownerPrice, claim, guilt, charged]) { const a = await kind(Object.assign(copy(s), {how: [], notes: []}), text); if (a) return Object.assign(a, {q: question}); }
      return null;
    }
    /* The last look at an answer that is about to be called exact. A word that carries the question and stands nowhere in the answer means that
       the answer is about something else: a yes/no question is then told plainly that the record does not confirm it. */
    async function checked(question, picks, a) {
      const kept = spare.get(x.start(question, picks).q); if (kept && a.status !== 'odgovor') { spare.clear(); return Object.assign(kept, {q: question}); }
      if (a.status === 'izbor' && a.type === 'ko-je' && /^Не знам шта значи/.test(a.sentence) && YESNO.test(words(question).join(' ')) && a.options.length === 1 && a.options[0].text) {
        const s = x.start(question, picks), f = x.findActors(copy(s), {people: true, others: false})[0], rest = s.t.filter((t) => !STOP.has(t.w) && !(f && f.span.some((v) => v.at === t.at)));
        if (f && f.ents.length === 1 && rest.length && !rest.some((t) => x.isName(t.w)) && rest.some((t) => a.sentence.includes(`„${t.raw}"`) && /([aeiu]o|la|li)$/.test(t.w))) { const b = await x.first(`ko je ${f.ents[0].name}`, {}), quiet = (v) => String(v || '').split(';').filter((u, i) => !i || !VOTED.test(u)).join(';').replace(/([^.])$/, '$1.'); return Object.assign(b, {q: question, status: 'pregled', type: 'pregled', lead: `Запис то не потврђује. Ево шта запис има. ${quiet(b.lead || b.sentence)}`, sentence: `Запис то не потврђује. Ево шта запис има. ${quiet(b.sentence)}`, gaps: [`У запису нема одговора на речи ${x.quoted(rest)}. То није ни потврда ни порицање.`, ...(b.gaps || [])]}); }
      }
      if (a.status !== 'odgovor' || !/^(predmet|krivica|dogadjaji|novac)$/.test(a.type)) return a;
      const s = x.start(question, picks), text = words(question).join(' '), c = a.key && a.key.case && x.caseList().find((v) => v.id === a.key.case), spans = x.findActors(copy(s), {people: true, others: false});
      // a bare surname of several people, and a case that carries the first name of one of them: the reader chooses
      if (c && !Object.keys(picks || {}).length) for (const f of spans) if (f.surname && f.ents.length > 1) { const inside = f.ents.filter((e) => c.people.some(([n]) => n === e.i)), first = inside.length === 1 && inside[0].n[0]; if (first && f.ents.some((e) => e !== inside[0] && mineOf(e).length > mineOf(inside[0]).length) && words(c.title).some((w) => same(w, first)) && !s.t.some((t) => same(t.w, first))) return x.choosePerson(copy(s), 'lice', f, f.ents, 'predmeti-aktera'); }
      const at = new Set(spans.flatMap((f) => f.span.map((t) => t.at))), told1 = [a.lead, a.sentence, a.context, c && c.title, ...a.records.slice(0, 6).map((r) => `${r.text} ${r.note || ''} ${r.level || ''}`)].join(' '), have = [...new Set(words(told1))], line = have.join(' ');
      const PAIRS = [[/^podrz/, /^podrs?k|^podrz/], [/^napa[ol]|^napad/, /^napad/], [/^kupi|^kupuj/, /^kup/], [/^uda(ri|ra)/, /^udar/], [/^pre(ti|tio|tila)/, /^pretnj/], [/^pomaga|^pomog/, /^pomo[cg]/], [/^potpisa/, /^potpis/]];      // the verb of the question, the noun of the record
      const covered = (t) => PAIRS.some(([ask1, told0]) => ask1.test(t.w) && have.some((v) => told0.test(v))) || have.some((v) => sameWord(t.w, v) || t.w.length > 5 && v.slice(0, 5) === t.w.slice(0, 5)) || [...ACTS, ...CLAIMS].some(([re, told3]) => re.test(t.w) && told3.test(line)) || c && [...c.vocab, ...c.proper].some((v) => sameWord(t.w, v));
      const carry = s.t.filter((t) => !at.has(t.at) && t.w.length > 2 && !STOP.has(t.w) && !FILLER.test(t.w) && !NICK[t.w] && !TALKED.test(t.w) && !CHARGES.test(t.w) && !GUILTY.test(t.w) && !x.isName(t.w) && !x.isTitle(t.w) && !x.isMonth(t.w) && !/^\d/.test(t.w) && !INTENTS.some(([, re]) => re.test(t.w)) && !/^(postoj\w*|nesto|po?dignut\w*)$/.test(t.w) && !(a.type === 'krivica' && actOf([t])));
      const lost = carry.filter((t) => !covered(t)), accused = spans.length > 0 && lost.some((t) => CLAIMS.some(([re]) => re.test(t.w)) && !(c && carry.length - lost.length > 1));
      if (!lost.length || !accused && !(YESNO.test(text) && lost.length > carry.length - lost.length)) return a;
      const intro = YESNO.test(text) ? 'Запис то не потврђује. Ево шта запис има. ' : 'На то питање немам одговор у записима. Ево шта запис има. ';
      return done(Object.assign(a, {status: 'pregled', lead: `${intro}${a.lead || a.sentence}`, sentence: `${intro}${a.sentence}`, gaps: [`У одговору нема речи ${x.quoted(lost)} из питања. То није ни потврда ни порицање.`, ...a.gaps]}));
    }
    const rescue = (question, picks) => { const s = x.start(question, picks); return byRole(s, phrase(s)); };

    // ---------- when nothing fits: three questions that the record does answer ----------
    // ---------- the looser reading ----------
    /* Runs only when the strict readings gave up. It weighs the evidence of every kind of question at once (the words that ask, the case,
       the person, the office, the time) and then asks one of the strict kinds above, so the answer is still a line of the record.
       It may leave out only words that surely are not a name, and it says which words it left out. */
    const SLANG = [
      [[/^(dosa[ol]|dosla|dolazi)$/, /^(na|umesto)$/, /^(mesto|celo|poziciju|funkciju)$/], 'posle'], [[/^(nasledi\w*|naslednik\w*|zameni[ol]\w*)$/], 'posle'], [[/^(dosa[ol]|dosla)$/, /^(umesto|iza)$/], 'posle'], [[/^umesto$/], 'posle'], [[/^prethodi\w*$/], 'pre'],
      [[/^(bese|bejase|bjese|bi)$/], 'bio'], [[/^posto$/, /^(je|su|ce|nas|smo|bi)$/], 'koliko kostalo'], [[/^(posto)$/, /^(avion\w*|kupljen\w*|prodat\w*|zgrad\w*)$/], 'koliko kostalo $2'], [[/^kolk([aeiou]|og|om|im)$/], 'koliko'], [[/^(kosto|kostase|kostace|izadj\w*|izasl[aoi]|izaslo|kostalu)$/], 'kostalo'], [[/^(cifr\w*|suma|sumu|svot\w*)$/], 'koliko iznos'],
      [[/^(lova|love|lovu|kint[aeu]|kesa?|parice|parica|soma|somova)$/], 'novca'], [[/^tviter\w*$/], 'twitter'], [[/^fejsbuk\w*$/], 'meta'], [[/^tramba[jy]\w*$/], 'tramvaja'], [[/^(kok[aeu]|koks\w*)$/], 'kokaina'], [[/^(trav[aeu]|vutr[aeu])$/], 'kanabisa'],
      [[/^crn\w*$/, /^list\w*$/], 'sankcije'], [[/^(amerikanc\w*|amerikanci|amerik\w*|ofac\w*)$/], 'sankcije'], [[/^(prepisa\w*|prepisiv\w*|plagir\w*)$/], 'plagijat'], [[/^(pandur\w*|murij\w*)$/], 'policije'], [[/^(bajbok\w*|apsan\w*|cuz[ai]|cork\w*)$/], 'zatvoru'], [[/^(prive[ol]\w*|privod\w*|pokupi[ol]\w*|strpa[ol]\w*|zatvorise)$/], 'uhapsen'], [[/^(hapse|hapsili|uhapsili|uhapsise|pohaps\w*)$/], 'uhapsen'],
      [[/^zbog$/, /^(cega|cije|kog|koje|kojeg)$/, /^(razlog\w*|greh\w*)$/], 'zasto'], [[/^(zbog|radi)$/, /^(cega|kog|koga)$/], 'zasto'], [[/^(sto|kako|sta)$/, /^(je|su|mu|ga|ih|joj)$/, /^(uhapsen\w*|uhapsili|hapsili|hapsen\w*|prive\w*|osudi\w*|smeni\w*|smenjen\w*|zatvori\w*)$/], 'zasto $2 $3'], [[/^(razlog\w*)$/], 'zasto'], [[/^za$/, /^(sta|sto)$/, /^(se|ih|ga|je|su)$/, /^(teret\w*|optuz\w*|sumnjic\w*|osumnjic\w*|okrivlj\w*)$/], 'zasto osumnjicen'], [[/^za$/, /^(sta|sto)$/, /^(teret\w*|optuz\w*|osumnjic\w*)$/], 'zasto osumnjicen'], [[/^(teret\w*|optuz\w*|osumnjic\w*)$/, /^za$/, /^(sta|sto)$/], 'zasto osumnjicen'],
      [[/^dobi[ol]\w*$/, /^(posao|poslove|ugovor|tender)$/], 'potpisao ugovor'], [[/^(duzn\w*|duguj\w*)$/], 'dug'], [[/^(upravlja|rukovodi|komanduje|gazduje)$/], 'vodi'], [[/^(ranije|prethodno|nekad)$/], 'funkcije'], [[/^kako$/, /^se$/, /^(zove|zvao|zvala)$/], 'umesan'], [[/^(sta|sto)$/, /^je$/, /^(sa|s)$/, /^tim$/], 'sta je sa'], [[/^pazarsk\w*$/], 'pazar'], [[/^parlament\w*$/], 'skupstine'], [[/^(faks|faksa|faksu|faksevi)$/], 'fakultet'], [[/^(zidj?in\w*|zidzin\w*|zidijin\w*|cicin\w*)$/], 'zijin'], [[/^(kinesk\w*|kinez\w*)$/], 'kinesko'],
      [[/^(sta|sto)$/, /^(sve )?fali$/], 'sta se ne zna'], [[/^(nerasvetljen\w*|neizvesn\w*|sporn\w*|nedoreceno|nejasn\w*)$/], 'nepoznato'], [[/^(jos|sve)$/, /^ne$/, /^(znamo|zna|pise)$/], 'ne zna'], [[/^(stigli|stiglo|doslo|dosli|dogura\w*|zapel\w*|staloo?)$/], 'stiglo'],
      [[/^(pogodb\w*|dil|dila)$/], 'ugovor'], [[/^(napadnut\w*|napali|tukl[aio]|pretuk\w*|prebi\w*)$/], 'napad'], [[/^(srusi[ol]\w*|obrusi\w*|strovali\w*)$/], 'pala'], [[/^(otis[ol]\w*|ode|odose|pokrenut|otvoren|poceo)$/, /^(u)$/, /^stecaj\w*$/], 'stecaj'], [[/^(ukinu\w*|uze[ol]\w*|skinu\w*)$/, /^dozvol\w*$/], 'oduzeo dozvolu'], [[/^propa[ol]\w*$/], 'propala'],
    ];
    const FILLER = /^(ej|e|ee|brate|bre|ma|pa|ajde|ajd|daj|dajte|aman|molim|hvala|cao|zdravo|pozdrav|alo|halo|druze|drugari|ljudi|jbg|bogati|covece|znas|znate|znaju|znam|pricaj\w*|prica|pricu|ispricaj\w*|objasni\w*|cujem|cuo|cula|cuh|mislim|valjda|mozda|ono|onaj|oni|one|ona|on|neki|nesto|bilo|sta|tad|tada|tadasnj\w*|onda|ime|imena|zove|zovu|imenom|prezime|sad|sada|trenutno|danas|uopste|stvarno|bas|samo|malo|brzo|hitno|tem[aeiu]|konkretno|nego|ipak|opet|vec|ce|lik|lika|tip|covek\w*|coek|gospodin\w*|gospodj\w*|nas|nam|nama|vama|mi|ti|mene|meni|zanima|interesuj\w*|pitam|pitanj\w*|hoc\w*|hteo|htela|zelim|treba|mogu|moze\w*|mozes|bude|budu|sam|smo|si|ste|nije|nisu|kao|ali|jer|dok|gde|kako|kakv\w*|tamo|ovde|tu|cel[aiou]\w*|citav\w*|sav|sva|svim\w*|svih|nekad|nedavno|skoro|ovih|dana|desava\w*|zbiva\w*|desi\w*|dogodi\w*|dogadj\w*|radi|rad[ei]|uradi\w*|povodom|oko|preko|protiv|slucaj\w*|slucaj|afer\w*|predmet\w*|skandal\w*|situacij\w*|stvar\w*|u|na|za|sa|o|od|do|iz|i|a|se|je|su|li|da|ga|ih|joj|mu|jos|sve|svi|to|taj|ta|te|toj|tom|tim|ovaj|ova|ovo|srbij\w*|drzav[aeiu]|nas(a|e|i|u|em|oj|ih|im)?|poznat\w*|cuven\w*|famozn\w*|cuveni|onu|fotelj\w*|stolic\w*|presto\w*|ljud\w*|lezi|sedi|sede|sede[ol]\w*|stoji|cami|nalaz\w*|kaze|kazu|kazal\w*|tvrd[ei]|izjavi\w*|rekao|rekli|onog|onom|onoj|onim|jedan|jedn\w*|ode|odose|ide|idu|islo|odlazi|prvo|kraj\w*|najzad|konacno|mest[aou]|pozicij\w*|funkcij\w*)$/;
    /* Words the reader must not drop: they change who or what is asked. */
    const HEAVY = /^(ne|nije|nisu|zamenik\w*|zamenic\w*|pomocni\w*|savetni\w*|sekretar\w*|sef\w*|drzavn\w*|bivs\w*|prvi|prva|poslednj\w*|najv\w*|najm\w*|najb\w*|vise|manje|osim|sem|bez|umesto|pre|posle|nakon|izmedju|protiv|ostavk\w*|koalicij\w*|opozicij\w*|otac|sin\w*|brat\w*|cerk\w*|zena|zene|supru\w*|kum\w*|plat[aeu]|penzij\w*|imovin\w*|kandidat\w*|izbor\w*|glas\w*)$/;
    const VERB = /(ao|eo|io|uo|ala|ela|ila|ula|alo|ilo|ulo|elo|ali|eli|ili|uli|ale|ile|ati|iti|eti|uti|aju|uju|emo|imo|amo|ite|ete|ate|uje|ose|ase|ise|en|eni|ena|eno|ene)$/;
    const INTENTS = [
      ['nepoznato', /^(nepoznat\w*|nerazjasnjen\w*)$/, 3], ['sledece', /^(sledec\w*|naredn\w*|zakazan\w*|rocist\w*)$/, 3], ['kazna', /^(kazn\w*|kaznjen\w*|robij\w*)$/, 3], ['kazna', /^(zatvor\w*)$/, 1],
      ['zasto', /^(zasto)$/, 4], ['novac', /^(iznos\w*|poskup\w*|cen[aeu]|kosta\w*|kostal\w*|novca|novac|par[ae]|evra|evrica|dinara|dolara|milion\w*|milijard\w*|stet[aeu]|vred\w*|dug|duga|dugov\w*)$/, 2], ['kad', /^(kad|kada|datum\w*|otkad|dokad)$/, 2],
      ['vlasnik', /^(vlasni\w*|gazd\w*|vlasnistv\w*|cij[iaeu]|poseduj\w*)$/, 3], ['ucesnici', /^(umesan\w*|upleten\w*|ukljucen\w*|povezan\w*|ucesni\w*|akter\w*|osumnjicen\w*)$/, 2],
      ['ishod', /^(osudj\w*|osudi\w*|krivac|krivc\w*|kriv[aio]?|ubio|ubil\w*|ubic\w*|presud\w*|optuzen\w*|sudjen\w*|sudj\w*|sud[ei]|gotov\w*|zavrs\w*|pravosnaz\w*|pravnosnaz\w*|odgovara\w*|odgovor\w*|nadjen\w*|ishod\w*|epilog\w*|optuznic\w*|istrag\w*)$/, 2],
      ['stanje', /^(novo|novosti|najnovij\w*|dokle|stiglo|status|stanj\w*|desava\w*|zbiva\w*|desi\w*|dogodi\w*|slucaj\w*|afer\w*|predmet\w*|skandal\w*|nesto|pricaj\w*|sta)$/, 1],
    ];
    /* What people call a case when they do not use any word of its title. Every entry needs all its patterns. */
    const NICKCASE = [
      ['serbia-france-rafale-purchase', /\bavion\w*\b/, /\b(francusk\w*|francuz\w*|borben\w*)\b/], ['military-helicopter-2015', /\bhelikopter\w*\b/, /\b(beb\w*|pa[ol]\w*|pad\w*|srus\w*|poginu\w*|vojn\w*)\b/], ['novi-sad', /\bnadstresni\w*\b/, /\b(novca|novac|par[ae]|korupcij\w*|finansijsk\w*|provizij\w*)\b/],
      ['24-stana', /\bstan\w*\b/, /\b(bugarsk\w*|malom?|mali|sinis\w*|24)\b/], ['sapic-trieste-villa-asset-report', /\b(vil[aeiou]m?|kuc\w*|nekretnin\w*)\b/, /\b(trst\w*|italij\w*|sapic\w*)\b/], ['sapic-bodily-injury-charge-2026', /\bsapic\w*\b/, /\b(tuk\w*|udari\w*|pretuk\w*|napad\w*|samar\w*|odbornic\w*|povred\w*|tuc\w*)\b/],
      ['vulin-stan-finansiranje', /\bvulin\w*\b/, /\b(stan|stana|stanu|stanom|tetk\w*)\b/], ['vulin-sankcije', /\bvulin\w*\b/, /\b(sankcij\w*)\b/], ['mreza-veselinovic', /\b(veselinovic\w*|radoicic\w*)\b/, /\bsankcij\w*\b/], ['serbia-twitter-removal-8558-2020', /\b(twitter\w*|tvit\w*)\b/], ['meta-serbia-cib-takedown-2022-2023', /\bmeta\b/, /\b(nalog\w*|bot\w*|mrez\w*)\b/],
      ['sound-device-15-march-2025-investigation-echr', /\b(zvucn\w*|sonicn\w*)\b/, /\b(top\w*|oruzj\w*|udar\w*)\b/], ['tabakovic-doctorate-plagiarism-report', /\b(guverner\w*|tabakovic\w*|jorgovank\w*)\b/, /\b(doktor\w*|disertacij\w*|plagijat)\b/], ['mali-doctorate-academic-integrity', /\b(mali|malog|malom|sinis\w*|ministr\w* finansija)\b/, /\b(doktor\w*|disertacij\w*|plagijat|diplom\w*)\b/],
      ['mitrovic-fatal-traffic-collision', /\bmitrovic\w*\b/, /\b(pregazi\w*|udari\w*|poginu\w*|usmrti\w*|saobracaj\w*|gazi\w*|sin|sina|mladj\w*|devojk\w*|aleksandar)\b/], ['pink-tax-deferrals-2021', /\b(pink\w*|mitrovic\w*)\b/, /\b(porez\w*|poresk\w*)\b/], ['pink-aofi-export-loans', /\bpink\w*\b/, /\b(aofi|kredit\w*|zajm\w*|zaj[ao]m\w*)\b/],
      ['doljevac-crash', /\bbabic\w*\b/, /\b(ramp\w*|naplatn\w*|sudar\w*|nesrec\w*|udes\w*|poginu\w*)\b/], ['covid-ventilator-intermediary-transaction', /\b(respirator\w*|ventilator\w*)\b/], ['jovina-gimnazija-director-court-orders', /\bjovin\w*\b/, /\b(gimnazij\w*|direktor\w*|skol\w*)\b/], ['smederevo-landfill-arrests-waste-emergency-2026', /\bsmederev\w*\b/, /\b(deponij\w*|smec\w*|otpad\w*|gradonacelni\w*)\b/],
      ['leskovac-dubocica-road-procurement-2026', /\bleskov\w*\b/, /\b(uhapsen\w*|hapsenj\w*|put|puta|stadion\w*|nabavk\w*|saobracajnic\w*)\b/], ['generalstab-cultural-status-trial', /\b(generalstab\w*|kusner\w*|kushner\w*)\b/], ['krusevac-gasic-family-contracts', /\bgasic\w*\b/, /\b(krusev\w*|firm\w*|porodic\w*|ugovor\w*|zen[aeiu]|sin\w*)\b/], ['belgrade-gsp-tram-procurement-2023-2025', /\btramvaj\w*\b/],
      ['belgrade-airport-concession-disclosure', /\b(vansi\w*|vinci\w*|vinc\w*)\b/], ['belgrade-airport-concession-disclosure', /\baerodrom\w*\b/, /\b(koncesij\w*|francuz\w*|beograd\w*|bg|tesl\w*)\b/], ['telekom-premier-league-rights-2021', /\b(premijer|premier)\b/, /\blig\w*\b/], ['saric-cocaine-conviction', /\bsaric\w*\b/, /\b(kokain\w*|ton\w*|osudj\w*|robij\w*)\b/], ['brus-jelicic-lukic-proceeding', /\b(marij\w* lukic|jutk\w*)\b/],
      ['belgrade-budapest-railway-chinese-financing', /\bprug\w*\b/, /\bkinesko\b/], ['vucic-pardons-student-attacks-echr', /\bpomilova\w*\b/], ['andrej-vucic-asomakum-identity-and-fictitious-firms', /\bandrej\w*\b/, /\b(firm\w*|asomakum\w*)\b/], ['novi-pazar-bypass-procurement-2021', /\bobilaznic\w*\b/, /\bpazar\w*\b/], ['vrsacki-vinogradi-guan-nan-sale', /\bvinograd\w*\b/], ['mali-children-school-fees-offshore-payments', /\bskolarin\w*\b/],
      ['smena-vlasti-2026', /\b(vecin\w*|mandatar\w*|nov\w* vlad\w*|novu vladu)\b/], ['alta-banka-license-revocation-2026', /\balta\w*\b/, /\bban\w*\b/], ['djindjic-assassination-zemun-group', /\bdjindjic\w*\b/, /\b(ubi\w*|sudjen\w*|osudj\w*|atentat\w*|zemun\w*)\b/], ['novi-sad-station-canopy-collapse', /\bnadstresni\w*\b/], ['busplus-ticketing-contract', /\bbas ?plus\w*\b/], ['rem-campaign-broadcaster-measures-2026', /\brem\b/, /\b(televizij\w*|kampanj\w*|kazn\w*|mer[aeu])\b/],
    ];
    const LEXICON = 'ministar gradonacelnik predsednik predsednica premijer direktor guverner opstina skupstina vlada policije zdravlja prosvete finansija pravde energetike gradjevine poljoprivrede kulture odbrane uhapsen uhapsena uhapsili osudjen osudjena optuzen optuzena optuznica presuda sudjenje istraga tuzilastvo pritvor zatvor kazna ugovor nabavka tender kredit vlasnik novosti poslednje nepoznato sledece rociste koliko kostalo milion milijarda'.split(' ');
    const distance = (a, b) => { let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i += 1) { const next = [i]; for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
    let common = null;
    function lexicon() {
      if (common) return common;
      const plainWords = new Set(LEXICON), proper = new Set();
      for (const c of x.caseList()) { for (const w of [...c.vocab, ...c.rare]) if (!c.proper.has(w)) plainWords.add(w); c.proper.forEach((w) => proper.add(w)); }
      for (const o of x.offices()) o.w.forEach((w) => plainWords.add(w));
      common = {plain: [...plainWords].filter((w) => w.length > 3 && !x.isName(w)), proper: [...proper].filter((w) => w.length > 4), offices: new Set(x.offices().flatMap((o) => o.w))};
      return common;
    }
    const memo = (f) => { const m = new Map(); return (w) => { if (!m.has(w)) { if (m.size > 5000) m.clear(); m.set(w, f(w)); } return m.get(w); }; };
    const inPlain = memo((w) => lexicon().plain.some((v) => sameWord(w, v)));
    const known = memo((w) => NICKCASE.some(([, ...res]) => res.some((re) => re.test(w))) || STOP.has(w) || FILLER.test(w) || HEAVY.test(w) || /^\d/.test(w) || x.isMonth(w) || x.isTitle(w) || x.isName(w) || x.isPlace(w) || INTENTS.some(([, re]) => re.test(w)) || !!actOf([{w}]) || OWN.test(w) || inPlain(w) || lexicon().proper.some((v) => sameWord(w, v)) || x.entities().some((e) => e.kind !== 'p' && e.aliases.some((a) => a.some((v) => same(w, v)))));
    /* One wrong letter in a short word, two in a long one, and only when a single known word is that near. Never a personal name. */
    const mend = memo(mended);
    function mended(w) {
      if (w.length < 5 || known(w)) return '';
      const far = w.length >= 8 ? 2 : 1;
      let bestD = far + 1, hit = [];
      for (const v of [...lexicon().plain, ...lexicon().proper.filter((v2) => !x.isName(v2))]) {
        if (Math.abs(v.length - w.length) > far || v[0] !== w[0] || v.length < 5) continue;
        const d = distance(w, v);
        if (d < bestD) { bestD = d; hit = [v]; } else if (d === bestD && !hit.some((h) => sameWord(h, v))) hit.push(v);
      }
      return hit.length === 1 && bestD <= far && !(VERB.test(w) && !LEXICON.includes(hit[0])) ? hit[0] : '';
    }
    /* A word nobody knows may be a surname from the register: only one that is not there may be left out. */
    const stranger = async (t) => !known(t.w) && (await x.findRegister([t])).length > 0;
    const droppable = (w) => !x.isName(w) && !x.isPlace(w) && !HEAVY.test(w) && (FILLER.test(w) || VERB.test(w) || inPlain(w));
    function reading(question, picks) {
      const s = x.start(question, picks);
      s.t = x.rewrite(x.rewrite(s.t, SLANG), SLANG);
      if (s.t.length > 3 && /^(posle|nakon|dalje|kasnije)$/.test(s.t[s.t.length - 1].w)) s.t.pop();      // „шта је било после": what followed is the state of the case
      const fixed = [];
      for (const t of s.t) {
        const she = /^(.{4,}c)k(a|e|u|om|oj)$/.exec(t.w);      // „Брнабићка"
        if (she && !known(t.w) && x.isName(she[1])) { t.w = she[1]; continue; }
        const v = mend(t.w); if (v) { fixed.push(`„${t.raw}" као „${v}"`); t.w = v; } }
      return {s, fixed, text: phrase(s)};
    }
    function intentOf(s, text) {
      const score = {};
      for (const [name, re, n] of INTENTS) if (s.t.some((t) => re.test(t.w))) score[name] = Math.max(score[name] || 0, 0) + n;
      if (/\b(ne zna|ne znamo|nije poznat\w*|nije jasno|ne pise)\b/.test(text)) score.nepoznato = 6;
      if (/\bkoliko\b/.test(text)) { if (/\b(plati\w*|placen\w*|kredit\w*|dobi\w*|dal[aoi]|dao|potros\w*)\b/.test(text)) score.novac = (score.novac || 0) + 1; if (score.novac) score.novac += 3; else if (/\b(godin\w*|mesec\w*|zatvor\w*|dobi\w*)\b/.test(text)) score.kazna = 5; else if (/\b(poginu\w*|mrtv\w*|zrta\w*|strada\w*|uhapsen\w*|osumnjic\w*)\b/.test(text)) score.novac = 5; else score.broj = 6; }
      if (/\bkoliko\b/.test(text) && /\b(godin\w*|zatvor\w*|robij\w*)\b/.test(text)) score.kazna = 9;
      if (/\bkad\w*\b/.test(text) && /\b(sudjenj\w*|rocist\w*)\b/.test(text) && /\b(sledec\w*|naredn\w*|opet|nastav\w*|zakazan\w*)\b/.test(text)) score.sledece = 7;
      if (/^(a )?(ko|kome|koga|kom)\b/.test(text) && !score.ishod && !score.vlasnik && !score.ucesnici && actOf(s.t)) score.radnja = 4;
      if (score.novac && !/\b(koliko|iznos|cena|cenu)\b/.test(text) && /\b(ko|kome|koga|kako|zasto)\b/.test(text)) delete score.novac;      // „коме иду паре" is not „колико"
      if (/\b(kako|gde)\b/.test(text) && !Object.keys(score).some((k) => k !== 'stanje')) score.broj = 1.5;
      const list = Object.entries(score).sort((a, b) => b[1] - a[1]);
      return list.length ? list[0][0] : 'stanje';
    }
    /* The case meant by the words, or null. {c, dropped} or {list} when a few cases of the same subject remain. */
    function looseCase(s, text) {
      const near = (w) => FILLER.test(w) || STOP.has(w) || INTENTS.some(([, re]) => re.test(w)) || x.isTitle(w) || /^\d/.test(w);
      const content = s.t.filter((t) => !near(t.w));
      const nick = NICKCASE.find(([, ...res]) => res.every((re) => re.test(text))), hitNick = nick && x.caseList().find((c) => c.id === nick[0]);
      const all = content.length ? x.scoreCases(content) : [];
      const left = (c, except) => content.filter((t) => !c.vocab.some((v) => !STOP.has(v) && sameWord(t.w, v)) && !c.wide.some((v) => !STOP.has(v) && sameWord(t.w, v)) && !c.rare.some((v) => sameWord(t.w, v)) && !(except || []).some((re) => re.test(t.w)));
      if (hitNick) return {c: hitNick, dropped: left(hitNick, nick.slice(1)), nick: true};
      const act = actOf(content), core = all.filter((r) => r.sharp || (r.firm && r.hit.length > 1));
      if (!core.length) return null;
      // „новинар", „град" stand in many titles and point to none of them; „Никола Тесла" is a person, not the airport named after him
      const inTitles = (w) => x.caseList().filter((c) => c.vocab.some((v) => !STOP.has(v) && sameWord(w, v))).length;
      const top = core[0], pointed = (r) => r.hit.some((t) => r.c.proper.size && [...r.c.proper].some((v) => sameWord(t.w, v)) && inTitles(t.w) < 6) || r.slip.length;
      const people = x.findActors(copy(s), {people: true, others: false});
      if (!pointed(top) || (!people.length && top.hit.length > 1 && top.hit.every((t, i, all1) => x.isName(t.w) || (all1[i - 1] && x.isName(all1[i - 1].w)) || (all1[i + 1] && x.isName(all1[i + 1].w))))) return null;
      const rivals = core.filter((r) => r !== top && r.core * 1.25 >= top.core && r.hit.length >= top.hit.length);
      const drop = top.missing.filter((t) => !(act && act.tok === t));
      if (!rivals.length) return {c: top.c, dropped: [...drop, ...top.soft]};
      // every case with all these words in its title, or none: „о томе су два предмета" must be the whole truth
      const words1 = top.hit.map((t) => t.w), whole = x.caseList().filter((c) => words1.every((w) => c.vocab.some((v) => sameWord(w, v)))), body = x.findActors(copy(s), {people: true, others: true});
      return whole.length > 1 && whole.length < 4 && [top, ...rivals].every((r) => whole.includes(r.c)) && !body.some((f) => f.span.some((v) => words1.includes(v.w))) ? {list: whole, dropped: drop} : null;
    }
    async function oneCase(s, c, intent, text, own) {
      const go = async (kind, canon) => { const sub = x.start(canon, s.picks); sub.whole = c; return kind(Object.assign(copy(sub), {how: [], notes: []}), phrase(sub)); };
      const raw = s.t.filter((t) => !FILLER.test(t.w)).map((t) => t.w), rest = raw.join(' '), act = actOf(s.t), told1 = act && act.tok.w;
      if (intent === 'nepoznato') return go(unknown, `sta se ne zna ${rest}`);
      if (intent === 'sledece') return go(ahead, `kad je sledece rociste ${rest}`);
      if (intent === 'kazna') return go(money, `kolika je kazna ${raw.filter((w) => !/^koliko$/.test(w)).join(' ')}`);
      if (intent === 'novac' && /\bdobi\w*\b/.test(text) && !/\b(novca|novac|par[ae]|evra|dinara)\b/.test(text)) { const a = await go(money, `kolika je kazna ${raw.filter((w) => !/^(koliko|dobi\w*)$/.test(w)).join(' ')}`); if (a && a.status === 'odgovor' && a.type === 'krivica') return a; }
      if (intent === 'novac') return go(money, `koliko ${raw.filter((w) => !/^koliko$/.test(w)).join(' ')}${MONEY_ASK.test(text) ? '' : ' kostalo'}`);
      if (intent === 'zasto') return go(why, `zasto je ${told1 && WHY_ACTS.test(told1) ? '' : 'osumnjicen '}${raw.filter((w) => w !== 'zasto').join(' ')}`);
      if (intent === 'kad' && told1) return go(when, `kad je ${raw.filter((w) => !/^kada?$/.test(w)).join(' ')}`);
      if (intent === 'radnja') return go(whoDid, `ko je ${raw.filter((w) => w !== 'ko').join(' ')}`);
      if (intent === 'ucesnici') { const {body} = await lines(c); return body ? go(people, `ko je umesan ${words(c.title).join(' ')}`) : null; }
      if (intent === 'ishod' || intent === 'stanje') return x.answerCase(own(), c, '', intent === 'ishod');
      return null;
    }
    /* „Ко је осуђен за убиство Ћурувије": two or three cases of one subject are told side by side, so nothing has to be guessed. */
    async function sideBySide(s, list, guilt) {
      const records = [];
      for (const c of list) { const {st, ev} = await lines(c), last = newest(ev); records.push(st.rec); if (last) records.push(last.rec); }
      const lead = `${guilt ? 'Сајт не утврђује кривицу. ' : ''}О томе су ${count(list.length, 'предмет', 'предмета', 'предмета')}. ${list.map((c) => `„${c.title}": ${c.status.replace(/[.\s]+$/, '')}${c.asOf ? ` (стање на дан ${showDate(c.asOf)})` : ''}`).join('. ')}.`.replace(/\.\)\./g, '.).');
      s.how.push(`Предмети: ${list.map((c) => c.title).join('; ')}`);
      return x.answer(s, 'predmet', 'odgovor', lead, {lead, records, total: records.length, gaps: ['Оптужница, истрага и притвор нису пресуда. Првостепена пресуда није коначна.', 'Стање важи за дан који је уписан.'], links: list.map((c) => ({text: `Предмет: ${c.title}`, href: x.caseHref(c.id)})), key: {cases: list.map((c) => c.id)}});
    }
    /* A title or the name of a body, a time or an event, and before or after whom: put into the one order that the strict reader knows. */
    async function looseOffice(s, text, tell, which) {
      const T = s.t.map((t) => Object.assign({}, t)), BODY = [[/^(polici\w*|mup\w*)$/, 'ministar policije'], [/^(bia|bie|biu)$/, 'direktor bia'], [/^(skupstin\w*|parlament\w*)$/, 'predsednik skupstine'], [/^(vlad[aeiu]|vladom)$/, 'premijer']];
      const has1 = T.some((t) => x.isTitle(t.w)), led = /\b(vodi\w*|celu|sef\w*|drzi|drzao|bio|posle|pre|glavn\w*|celnik\w*|ko)\b/.test(text), body = !has1 && led && BODY.find(([re]) => T.some((t) => re.test(t.w)));
      if (!has1 && !body || T.some((t) => HEAVY.test(t.w) && !/^(pre|posle|nakon|poslednj\w*|vise)$/.test(t.w) && !(body && /^sef(a|u|om|ic\w)?$/.test(t.w)))) return null;
      // the event clause stays whole: „кад је пала надстрешница"
      const k = T.findIndex((t, i) => /^(kad|kada|tokom)$/.test(t.w) || (/^(vreme|trenutku|doba|vremenu)$/.test(t.w) && i > 0));
      let clause = [], head = T;
      if (k >= 0 && !/^(od|do)$/.test(T[k - 1]?.w || '')) {
        const stop = T.findIndex((t, i) => i > k && (/^(ko|koji|koja)$/.test(t.w) || x.isTitle(t.w)) && i > k + 1), end = stop > 0 ? stop : T.length;
        clause = T.slice(k, end); head = [...T.slice(0, /^(u|za)$/.test(T[k - 1]?.w || '') ? k - 1 : k), ...T.slice(end)];
      }
      const event = clause.length && clause.some((t) => /^savamal/.test(t.w)) && !actOf(clause) ? 'kad je bilo rusenje savamala' : '';
      const day = {t: head.map((t) => Object.assign({}, t, {used: false})), q: s.q, picks: {}, how: [], notes: []}, time = x.readTime(day), when1 = day.t.filter((t) => t.used).map((t) => t.w).join(' ');
      const free = day.t.filter((t) => !t.used), side = free.findIndex((t) => /^(pre|posle|nakon)$/.test(t.w));
      const title = has1 ? free.filter((t) => x.isTitle(t.w)) : [];
      if (has1 && !title.length || title.length > 1) return null;
      const off = lexicon().offices, inOffice = (t) => !x.isTitle(t.w) && !(STOP.has(t.w) && !/^srbij/.test(t.w)) && ([...off].some((v) => v.length > 2 && sameWord(t.w, v)) || x.isPlace(t.w)), after = side >= 0 ? free.slice(side + 1) : [];
      const who = after.filter((t) => x.isName(t.w) && !inOffice(t)), named = free.filter((t) => !after.includes(t) && x.isName(t.w) && !inOffice(t));
      const parts = free.filter((t) => !who.includes(t) && inOffice(t) && !/^(ministarstv\w*)$/.test(t.w) && !(body && body[0].test(t.w)));
      const gone = free.filter((t) => ![...title, ...who, ...named, ...parts].includes(t) && t !== free[side] && !(body && body[0].test(t.w)) && !STOP.has(t.w));
      gone.filter((t) => !droppable(t.w) && !HEAVY.test(t.w) && !/^(kad|kada|otkad|dokad|celu|vlasti|vodio|vodila|vodi|drzao|drzi|glavn\w*|celnik\w*|sef\w*)$/.test(t.w)).forEach((t) => { gone.splice(gone.indexOf(t), 1); named.push(t); });      // perhaps the holder's own name: checked against the answer below
      // a noun that is not chatter („казна", „остavка") may be the very thing asked, so the holder alone would not be an answer
      const idle = (w) => FILLER.test(w) || (VERB.test(w) && !inPlain(w) && !actOf([{w}]) && !INTENTS.some(([, re]) => re.test(w)));
      if (!gone.every((t) => idle(t.w) || /^(kad|kada|otkad|dokad|celu|vlasti|vodio|vodila|vodi|drzao|drzi|glavn\w*|celnik\w*|sef\w*)$/.test(t.w)) || side >= 0 && !who.length || side >= 0 && (clause.length || time)) return null;
      const was = clause.length || time || side >= 0 || /\b(bio|bila|bile|bili|vodio|vodila|drzao)\b/.test(text) ? 'je bio' : 'je';
      if (which) { if (parts.length || !clause.length) return null; }      // „председник" with a day or an event is the head of state, and the answer says so
      const role = which ? 'predsednik republike' : body ? body[1] : `${title[0].w} ${parts.map((t) => t.w).join(' ')}`, tail = side >= 0 ? `${free[side].w} ${who.map((t) => t.w).join(' ')}` : clause.length ? event || clause.map((t) => t.w).join(' ') : when1;
      const canon = `ko ${was} ${role} ${tail}`.replace(/ +/g, ' ').trim();
      let a = await x.again(canon, s.picks);
      // „ко је гувернер и од кад": the term on record may be the third in a row, so the whole time in the office is told
      if (a.type === 'funkcija' && a.status === 'odgovor' && !named.length && (a.key.names || []).length === 1 && /\b(od kad|od kada|otkad)\b/.test(text)) {
        const b = await x.again(`koliko dugo je ${a.key.names[0]} ${role}`, s.picks);
        if (b.status !== 'odgovor') return null;
        a = b;
        return tell(a, gone.filter((t) => !/^(kad|kada|otkad)$/.test(t.w)), canon);
      }
      if (a.type !== 'funkcija' || !(a.status === 'odgovor' || a.status === 'izbor')) return null;
      // „откад је Мацут премијер": the holder named in the question must be the one the record gives
      if (named.length && !(a.status === 'odgovor' && (a.key.names || []).some((n) => named.every((t) => words(n).some((w) => same(t.w, w)))))) return null;
      if (which && a.status === 'odgovor') a.note = `„Председник" је прочитано као председник Републике. ${a.note || ''}`.trim();
      return tell(a, gone, canon);
    }
    async function loosely(question, picks, prior) {
      if (/^(tisina|privatno|procena|predugo|prazno|samo-ime)$/.test(prior.type)) return null;
      if (Object.keys(picks || {}).length) return null;
      const R = reading(question, picks), {s, fixed} = R, text = R.text;
      if (!s.t.length || s.t.length > 22 || x.opinionOrPrivate({t: s.t.filter((t) => !/^(zasto|sin|sina|zena|zene|ce)$/.test(t.w))})) return null;
      // namesakes and offices: the reader chooses. Only a case named by other words may still be told
      const doubt = prior.status === 'izbor' && prior.type !== 'predmet' && !/^Не знам шта значи/.test(prior.sentence), which = /^Председника има више/.test(prior.sentence);
      const intent = intentOf(s, text);
      const tell = (a, dropped, canon) => {
        const list = (dropped || []).filter((t) => !FILLER.test(t.w) && !STOP.has(t.w) && !/^(kad|kada|otkad|dokad|posto)$/.test(t.w) && !(a.type !== 'predmet' && a.type !== 'funkcija' && INTENTS.some(([, re]) => re.test(t.w))));
        a.q = question;
        if (canon) a.how.unshift(`Питање је прочитано као: „${canon}"`);
        if (fixed.length) a.how.unshift(`Прочитано ${fixed.join(', ')}`);
        const told2 = list.length ? `Из питања нису узете у обзир речи: ${x.quoted(list)}.` : '';
        if (told2 || fixed.length) a.note = [a.note, fixed.length ? `Прочитано ${fixed.join(', ')}.` : '', told2].filter(Boolean).join(' ');
        return a;
      };
      const good = (a) => a && (a.status === 'odgovor' || a.status === 'nema');
      const office = doubt && !which ? null : await looseOffice(s, text, tell, which);
      if (office) return office;
      // the same question without the chatter
      const kept = s.t.filter((t) => !FILLER.test(t.w) || /^(ko|kad|kada|sta|gde|zasto|koliko|je|su|li|se|ne|u|na|za|o|od|do|sa|i|iz|funkcij\w*|pozicij\w*)$/.test(t.w)), bare = kept.map((t) => t.w).join(' ');
      if (doubt && which) return null;
      if (!doubt && bare !== phrase(x.start(question, picks)) && kept.some((t) => !STOP.has(t.w))) {
        const a = await x.again(bare, picks);
        if (good(a) && a.status === 'odgovor') return tell(a, [], bare);
      }
      if (/\b(19|20)\d\d\b/.test(text) ) return null;
      const titled = s.t.some((t) => x.isTitle(t.w)), asksHolder = titled && /\bko\b/.test(text);
      const own = () => { const r = x.start(question, picks); r.how = []; return r; };
      const topic1 = looseCase(s, text), people1 = x.findActors(copy(s), {people: true, others: false});
      const alien = (c, t) => !(c && people1.some((f) => f.span.some((v) => v.at === t.at) && f.ents.some((e) => c.people.some(([n]) => n === e.i)))) && !droppable(t.w);
      // a word nobody knows beside a surname may be the first name of somebody else
      const beside1 = (t) => { const i = s.t.findIndex((v) => v.at === t.at); return !known(t.w) && [s.t[i - 1], s.t[i + 1]].some((v) => v && x.isName(v.w)); };
      const clean = async (c, list) => { for (const t of list) if (alien(c, t) && (beside1(t) || x.isName(t.w) || x.isPlace(t.w) || HEAVY.test(t.w) || await stranger(t))) return false; return true; };
      // two people of that surname: the case must be named by some other word, and the surname must belong to it
      const telling = topic1 && topic1.c && s.t.some((t) => t.w.length > 4 && !x.isName(t.w) && !STOP.has(t.w) && !FILLER.test(t.w) && !actOf([t]) && !INTENTS.some(([, re]) => re.test(t.w)) && topic1.c.vocab.some((v) => sameWord(t.w, v) || v.slice(0, 7) === t.w.slice(0, 7)));
      const settled = topic1 && topic1.c && (!doubt || (prior.type !== 'krivica' && telling && topic1.nick && x.findActors(copy(s), {people: true, others: false}).every((f) => f.ents.some((e) => topic1.c.people.some(([n]) => n === e.i) || topic1.c.vocab.includes(e.n[e.n.length - 1])))));
      if (settled && !asksHolder && await clean(topic1.c, topic1.dropped)) {
        const c = topic1.c, extra = topic1.dropped.filter((t) => !FILLER.test(t.w));
        // a bare list of words asks for the case itself; what was left out is named under the answer
        const listed = !/\b(ko|kad|kada|gde|kako|kojim?|koliko|zasto|sta (?!je sa|sa|je bilo))\b/.test(text) && !extra.some((t) => VERB.test(t.w) && !inPlain(t.w)) && extra.length < 3;
        if (intent === 'stanje' && extra.length && !listed) {
          // something particular is asked: the line that holds those words, or an overview that says it is only that
          const rows = await find({c}, (l) => !l.ahead && extra.every((t) => words(l.text).some((w) => sameWord(t.w, w))), extra), line = newest(rows) || rows[0];
          if (line && (extra.length > 1 || rows.length === 1)) return tell(told(own(), 'predmet', line, rows, {how: `Реченица из записа која садржи ${x.quoted(extra)}`}), []);
          if (!people1.length || doubt) return prior.status === 'pregled' ? null : tell(await x.answerCase(own(), c, 'На то питање немам одговор у записима.'), extra);
        }
        const own1 = people1.length === 1 && people1[0].ents.length === 1 && !people1[0].partial && c.people.some(([n]) => n === people1[0].ents[0].i) ? people1[0].ents[0] : null;
        if (own1 && intent === 'ishod' && !/\b(ubi\w*|ubistv\w*)\b/.test(text)) return tell(await x.answerCasesOf(own(), own1, true), topic1.dropped);
        const a = intent === 'stanje' && extra.length && !listed ? null : await oneCase(s, c, intent, text, own);
        if (good(a)) return tell(a, topic1.dropped);
        if (prior.status !== 'pregled' && !doubt && !people1.length) return tell(await x.answerCase(own(), c, 'На то питање немам одговор у записима.'), topic1.dropped);
      } else if (doubt) return null;
      else if (topic1 && topic1.list && topic1.dropped.length && !topic1.dropped.some((t) => alien(null, t))) {
        // „шта је рекао Европски суд о Савамали": one line of those cases holds all the other words
        const extra = topic1.dropped.filter((t) => !FILLER.test(t.w) && !(VERB.test(t.w) && !inPlain(t.w))), rows = extra.length > 1 ? await find({near: topic1.list}, (l) => !l.ahead && extra.every((t) => words(l.text).some((w) => sameWord(t.w, w))), extra) : [], line = newest(rows) || rows[0];
        if (line) return tell(told(own(), 'predmet', line, rows, {how: `Реченица из записа која садржи ${x.quoted(extra)}`}), topic1.dropped.filter((t) => !extra.includes(t)));
        if (/^(ishod|stanje)$/.test(intent) && extra.every((t) => VERB.test(t.w)) && s.t.length > 2) return tell(await sideBySide(own(), topic1.list, intent === 'ishod'), topic1.dropped);
      }
      else if (topic1 && topic1.list && /^(ishod|stanje)$/.test(intent) && /\b(ko|sta|je|su|dokle|ima|novosti)\b/.test(text) && s.t.length > 2 && !topic1.dropped.some((t) => alien(null, t))) return tell(await sideBySide(own(), topic1.list, intent === 'ishod'), topic1.dropped);
      // a person and nothing more: who it is, the offices, the cases
      if (people1.length === 1 && people1[0].ents.length === 1 && !people1[0].partial) {
        const e = people1[0].ents[0], span = people1[0].span.map((t) => t.at), left = s.t.filter((t) => !span.includes(t.at) && !STOP.has(t.w) && !FILLER.test(t.w) && !(/^(ishod|stanje)$/.test(intent) && INTENTS.some(([n, re]) => n === intent && re.test(t.w))));
        if (titled && /\b(kad|kada|otkad|dokad)\b/.test(text) && left.every((t) => x.isTitle(t.w) || droppable(t.w) || /^(kad|kada|otkad|dokad)$/.test(t.w))) { const a = await x.again(`od kad je ${e.name} ${left.find((t) => x.isTitle(t.w)).w}`, picks); if (good(a)) return tell(a, []); const b = await x.again(`funkcije ${e.name}`, picks); if (good(b)) return tell(b, []); }
        const beside = left.filter((t) => Math.abs(s.t.findIndex((v) => v.at === t.at) - s.t.findIndex((v) => v.at === span[0])) <= 1 && !droppable(t.w));
        if (beside.length || left.some((t) => x.isName(t.w))) return null;
        if (/\b(funkcij\w*|mest[ou]|pozicij\w*|radi\w*|gde je|dokad|otkad)\b/.test(text) && left.every((t) => droppable(t.w) || /^(pre|posle|nakon|toga)$/.test(t.w) || (known(t.w) && !x.isName(t.w) && !x.isPlace(t.w) && !HEAVY.test(t.w)))) {
          const a = await x.again(`funkcije ${e.name}`, picks);
          if (good(a)) return tell(a, left);
        }
        if (/\b(zatvor\w*|pritvor\w*)\b/.test(text) && left.every((t) => /^(zatvor\w*|pritvor\w*)$/.test(t.w) || droppable(t.w))) { const a = await x.again(`da li je ${e.name} u pritvoru`, picks); return tell(good(a) ? a : await x.answerCasesOf(own(), e, true), []); }
        if (intent === 'kazna' || (intent === 'novac' && /\bdobi\w*\b/.test(text))) { const rest = left.filter((t) => !/^(kazn\w*|koju|kolik\w*|koliko|dobi\w*|godin\w*|robij\w*|zatvor\w*)$/.test(t.w)); if (!rest.length) { const a = await x.again(`kolika je kazna ${e.name}`, picks); if (good(a)) return tell(a, []); } }
        if (!left.length && intent === 'ishod') return tell(await x.answerCasesOf(own(), e, true), left);
        if (!left.length && intent === 'stanje') return tell(await x.answerWho(own(), {actor: e}), left);
        // a line of the person's own cases that holds every remaining word
        const need = left.filter((t) => !INTENTS.some(([, re]) => re.test(t.w)) && !(VERB.test(t.w) && !inPlain(t.w)));
        if (need.length && /^(stanje|ishod|kad|zasto)$/.test(intent)) {
          const rows = await find({e, list: x.casesOf(e)}, (l) => !l.ahead && need.every((t) => words(l.text).some((w) => sameWord(t.w, w))) && need.some((t) => close(e, new RegExp(`^${t.w.slice(0, Math.max(4, t.w.length - 2))}`), l.text)), need, {state: false});
          const line = newest(rows) || rows[0];
          if (line) return tell(told(own(), 'krivica', line, rows, {note: CARE, how: `Реченица из записа о особи ${e.name} која садржи речи из питања`}), left.filter((t) => !need.includes(t)));
        }
      }
      return null;
    }

    const INSULT = /\b(lopov\w*|kradljiv\w*|bitang\w*|budal\w*|idiot\w*|kreten\w*|dzukel\w*|gad|gadov\w*|djubre\w*|kriminalac|kriminalc\w*|izdajni\w*|mafijas\w*|prevarant\w*|lazov\w*|korumpiran\w*|najkorumpiran\w*|ludak\w*|glup\w*|djubra\w*|ustas\w*|fasist\w*)\b/;
    async function offers(question, a) {
      const s = x.start(question, {}), list = s.t.filter((t) => !STOP.has(t.w) && t.w.length > 2), out = [];
      // an opinion, an insult or „како да…" is about nobody in particular: a case or a person underneath would read as the answer to it.
      // Only what the question itself names, and only when it asks what will happen, may stand there.
      const loose = a.uputstvo || a.type === 'procena' && !/\b(hoce|ce|cemo|bice|kad)\b/.test(s.t.map((t) => t.w).join(' ')) || /^(privatno|savet)$/.test(a.type) || a.type === 'nejasno' && /^(a |e )?(kako|gde|kome) (da|mogu|mozemo|se|cu|bih|prijav\w*)\b/.test(words(question).join(' ')) || INSULT.test(s.t.map((t) => t.w).join(' ')) && !/^(odgovor|nema)$/.test(a.status);
      if (loose) list.length = 0;
      const add = (text, q) => { if (out.length < 3 && q !== question && !out.some((o) => o.q === q)) out.push({text, q}); };
      if (list.length) {
        const own = a.key && a.key.case && x.caseList().find((c) => c.id === a.key.case);
        if (own) add(`Докле је стигао предмет: ${own.title}`, `Докле је стигао предмет „${own.title}"?`);
        for (const f of x.findActors(copy(s), {people: true, others: true}).slice(0, 2)) for (const e of f.ents.slice(0, 2)) if (x.casesOf(e).length) add(`У којим предметима се појављује ${e.name}?`, `У којим предметима се појављује ${e.name}`); else if (e.kind === 'p') add(`Ко је ${e.name}?`, `Ко је ${e.name}?`);
        for (const r of x.scoreCases(list.filter((t) => t.w.length > 3)).filter((r) => r.hit.length * 2 >= list.length || r.sharp).slice(0, 3)) add(`Докле је стигао предмет: ${r.c.title}`, `Докле је стигао предмет „${r.c.title}"?`);
        for (const t of list) { const name = townOf([t]); if (name) add(`Шта сајт има за место ${name}?`, `предмети ${name}`); }
      }
      add('Шта је ново на сајту?', 'Шта је ново?');
      const month = `${['јануару', 'фебруару', 'марту', 'априлу', 'мају', 'јуну', 'јулу', 'августу', 'септембру', 'октобру', 'новембру', 'децембру'][+today().slice(4, 6) - 1]} ${today().slice(0, 4)}`;
      add(`Шта се десило у ${month}?`, `Шта се десило у ${month}?`);
      add('Ко је сада премијер?', 'Ко је сада премијер?');
      return out;
    }

    // ---------- the next question about the same thing ----------
    /* „А пре тога?", „а ко је био после њега", „а 2016?", „а Вучевић?": a whole question of its own, or '' when it is not a follow-up. */
    async function follow(question, prev) {
      if (!prev || !prev.q || !prev.key) return '';
      const s = x.start(question, {}), raw = s.t.map((t) => t.w), text = raw.join(' ');
      const REF = /\b(njega|nje|njih|toga|njemu|njoj|njim|njom|tada|tad|tome|tom|taj|ovaj|ona|on|isti|ista)\b/, opens = /^(a|i|pa|e)\b/.test(text);
      // „шта се још не зна\", „кад је почело суђење\": a question without its own subject
      const ASKS = /^(ne|zna|znamo|nije|poznato|uhaps\w*|osudj\w*|optuz\w*|osumnjic\w*|pritvor\w*|zatvor\w*|kad|kada|poce\w*|kost\w*|sudjenj\w*|presud\w*|zavrs\w*|novo|novosti|desil\w*|desava\w*|vlasni\w*|kazn\w*|stet\w*|para|pare|novca|dokle|stig\w*|zasto|zbog|umesan\w*|sledec\w*|rocist\w*|dalje|potom|pre|posle|nakon|radi\w*|funkcij\w*|dugo)$/, bare = s.t.length > 1 && /^(sta|ko|kad|kada|koliko|kolika|zasto|dokle|da|jel|je|ima|kako)$/.test(raw[0]) && s.t.some((t) => ASKS.test(t.w)) && s.t.every((t) => STOP.has(t.w) || ASKS.test(t.w)) && !/\bsta (ima )?novo\b|^novosti$/.test(text);
      if (!s.t.length || s.t.length > 9 || !(opens || bare || REF.test(text) || /^(pre|posle|nakon|zasto|kad|kada|koliko)$/.test(text))) return '';
      const body = s.t.filter((t, i) => !(i === 0 && /^(a|i|pa|e)$/.test(t.w))), said = body.map((t) => t.raw).join(' '), key = prev.key;
      const own = body.filter((t) => !STOP.has(t.w) && !REF.test(t.w)), sub = copy(s, own), actors = x.findActors(sub, {people: true, others: true}), left = sub.t.filter((t) => !t.used);
      const office = key.office && x.offices().find((o) => o.key === key.office), name = key.names && key.names.length ? key.names : [];
      const time = x.start(question, {}), T = x.readTime(time);
      const place = townOf(own), label = office && office.label.replace(', ', ' ');
      if (office) {
        if (body.length && body.every((t) => /^(danas|sada|sad|trenutno|ko|je)$/.test(t.w))) return `Ко је сада ${label}?`;
        const side = body.find((t) => /^(pre|posle|nakon)$/.test(t.w));
        if (side && !T && !actors.length && name.length) return `Ко је био ${label} ${side.w === 'pre' ? 'пре' : 'после'} особе ${side.w === 'pre' ? name[0] : name[name.length - 1]}?`;
        if (T && !strip(time, /^(bio|bila|tada|bi)$/).length) return `Ко је био ${label} ${said.replace(/^(ko|ко)\s+(je|је)\s+((bio|bila|био|била)\s+)?/i, '')}?`;
        
        if (place && (office.kind === 'g' || office.kind === 'o')) return `Ко је био градоначелник ${place}${prev.at ? ` ${prev.at}` : ''}?`;
        if (own.some((t) => x.isTitle(t.w)) && !T) return `Ко је био ${said.replace(/^(ko|ко)\s+(je|је)\s+((bio|bila|био|била)\s+)?/i, '')}${prev.at ? ` ${prev.at}` : ''}?`;
      }
      if (actors.length === 1 && !left.length) {      // „а Вучевић?": the same question about somebody else
        const old = x.start(prev.q, {}), spans = x.findActors(old, {people: true, others: true});
        if (spans.length === 1) { const from = spans[0].span[0], to = spans[0].span[spans[0].span.length - 1]; return `${old.t[0].clean.slice(0, from.at)}${actors[0].span.map((t) => t.raw).join(' ')}${old.t[0].clean.slice(to.end)}`; }
        return '';
      }
      if (place && key.place) return prev.type === 'mesto' ? `предмети ${place}` : /izlaznost|излазност|glasalo|гласало/i.test(prev.q) ? `Излазност ${place}` : `Резултати избора ${place}`;
      if (actors.length) return '';
      const person = key.person && x.entities().find((e) => e.id === key.person) || name.length === 1 && x.entities().find((e) => e.name === name[0]), c = key.case && x.caseList().find((v) => v.id === key.case);
      const plain = body.filter((t) => !/^(njega|nje|njemu|njoj|njim|njom|on|ona|taj|tom|tome|toga|tada|tad)$/.test(t.w) && !(/^(za|o|sa|s|u|od)$/.test(t.w) && /^(njega|nje|njemu|njoj|njim|njom|tome|tom|toga)$/.test(body[body.indexOf(t) + 1]?.w || ''))).map((t) => t.raw).join(' ');
      if (/^(pre|posle|nakon)( \w+)?$/.test(raw.filter((w) => !/^(a|i|pa|e|sta|je|bilo|toga|bio|bila)$/.test(w)).join(' ')) && person) return `Функције: ${person.name}`;
      const other = own.length ? x.clearCase(own) : null;
      if (other && other.full) {      // „а рафали?": the same question about another case
        if (!c || !opens) return '';
        const old = x.start(prev.q, {}).t.filter((t) => !c.vocab.some((v) => !STOP.has(v) && (sameWord(t.w, v) || words(t.raw).includes(v)))).map((t) => t.raw).join(' ');
        return `${old || 'шта је са'} ${said}`;
      }
      if (person && !(c && /\b(kosta\w*|kad|kada|dokle|novca|par[ae])\b/.test(text))) return `${plain} ${person.name}`.trim();
      if (c) return `${plain || 'докле је стигао'} „${c.title}"`;
      return '';
    }
    /* A word that carries no subject of its own: a filler, a verb, a word of a question. */
    const plain = (w) => FILLER.test(w) || VERB.test(w) || HEAVY.test(w) || INTENTS.some(([, re]) => re.test(w)) || /^(kak(av|v\w*)|zbiva\w*|desava\w*)$/.test(w);
    return {exactly, checked, ask, rescue, offers, follow, loosely, plain};
  };
});
