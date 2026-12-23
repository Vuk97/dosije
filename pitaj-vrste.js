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
    [/^(srus\w*|pal[aeo]|pao|pad|pada|rusen\w*|urus\w*)$/, /srusi|srusen|urusi|urusav|\bpad\b|rusenj/], [/^(osudj\w*|presud\w*|kaznjen\w*)$/, /osudi|osudjen|presud|kaznjen|kaznu/],
    [/^optuz\w*$/, /optuz|okrivlj/], [/^(poce\w*|krenul\w*|zapoc\w*)$/, /\bpoce|zapoc/], [/^(zatvoren\w*|ugasen\w*|oduzet\w*)$/, /zatvoren|oduze|ugas|brisan/],
    [/^raski\w*$/, /raskin|raskid/], [/^otvoren\w*$/, /otvor/], [/^(eksplo\w*)$/, /eksploz/], [/^(ukinut\w*|ponisten\w*|obustavlj\w*)$/, /ukinu|ponist|obustav/],
    [/^(prodat\w*|prodal\w*|prodao|prodaj\w*|privatiz\w*)$/, /prod|privatiz|kupi|stic/], [/^(kuplj\w*|kupi\w*|kupovin\w*)$/, /kupi|kuplj|kupov|ugovor|ponud|stek|stic/], [/^(pusten\w*|oslobodj\w*)$/, /pusten|oslob/],
    [/^(smenjen\w*|razresen\w*|ostavk\w*)$/, /smenj|razres|ostavk/], [/^(objavlj\w*)$/, /objav/], [/^(usvoj\w*|donet\w*)$/, /usvoj|donet|donel/], [/^(propal\w*|propa[ol]\w*|bankrot\w*)$/, /stecaj|dozvol/], [/^(plati\w*|placal\w*|dao|dala|dali|dalo|finansir\w*)$/, /plati|plac|uplat|isplat|finans|odobri|dodeli|zajam|\bdala?\b|donacij/], [/^(odobri\w*|izda[ol]\w*)$/, /odobri|izda/], [/^(oduze[ol]\w*|oduzela)$/, /oduze/], [/^(ukinu[ol]\w*|ponisti[ol]\w*|obustavi[ol]\w*)$/, /ukinu|ponist|obustav/], [/^(oslobodi[ol]\w*)$/, /oslob/], [/^(done[ol]\w*|odluci[ol]\w*)$/, /\bdone[ol]|donet|odluk/], [/^(naredi\w*|nalozi\w*)$/, /nared|nalog|nalozi/], [/^(izbij\w*|izbil\w*|otkriv\w*)$/, /objav|otkri/],
  ];
  const WHY_ACTS = /^(uhaps\w*|uapsen\w*|hapsen\w*|priveden\w*|pritvor\w*|osudj\w*|optuz\w*|kaznjen\w*|smenjen\w*|razresen\w*|oduzet\w*|zatvoren\w*|raski\w*|ukinut\w*|ponisten\w*|obustavlj\w*|osumnjic\w*|sudi|sude)$/;
  const REASON = /због|сумњ|сумњич|терети|терете|за дело|за дела|јер |зато што|поводом/i;
  const MONEY = /(?:\d[\d.,]*|милијарду|милијарде|милион|пола|четири|три|две|пет|једн[уе])\s*(?:(?:хиљад|милион|милијард)[а-яђјљњћџ]*\s*)?(?:динар|евр|долар|РСД|EUR|USD|€|франак)/i;
  /* What kind of sum is asked. `must`: another sum of the same case is not an answer (a loan is not a contract value). */
  const SUMS = [
    {ask: /^(kredit\w*|zaj\w*|pozajm\w*|zaduz\w*|dug|duga|dugu\w*)$/, told: /кредит|зај|задуж|позајм|дуг/i, must: true, name: 'кредита или дуга'},
    {ask: /^(kazn\w*|kaznjen\w*)$/, told: /казн/i, must: true, name: 'казне'}, {ask: /^stet\w*$/, told: /штет|оштећ|узел|губит|присвој/i, must: true, name: 'штете'},
    {ask: /^(kost\w*|cen[aeu]|plac\w*|plati\w*|prodat\w*|prodal\w*|kuplj\w*|kupil\w*|vred\w*)$/, told: /вредн|цен|процен|кошт|понуд|укупн|плат|плаћ|прода|купов|купи/i, not: /кредит|зај|задуж|рат[аеу] |казн/i},
    {ask: /^(dobi\w*|dobij\w*|uze\w*|dao|dala|dali|dalo|dat[aoi]?|daje|potros\w*)$/, told: /додел|доби|издвој|дал[аио]? |уплат|исплат|плат|кредит|зај|одобр|прод|вредн/i, not: /казн/i},
  ];
  const YEARS = /(?:\d+|годину|две|три|четири|пет|шест|седам|осам|девет|десет)\s*(?:година|године|годину|месец[аи]?)\s+(?:затвор|робиј|кућн)|казн[а-яђјљњћџ]+ од (?:по )?\d+ (?:година|године|месец)|на \d+ (?:година|године|месец)|новчан[а-я]+ казн/i;
  const DEAD = /погину|страдал|усмрти|жрт|премину/i;
  const NUMBER = /\d|једн|двоје|двојиц|троје|тројиц|четвор|петор|шестор|седмор|десет|људи/i;
  const PAY = /^(koliko|otis\w*|spisk\w*|kolik\w*|kost\w*|cen[aeu]|plac\w*|plati\w*|dao|dala|dali|dalo|dat[aoi]?|daje|daju|dobi\w*|dobij\w*|uze|uzeo|uzel[aio]|potros\w*|trosk\w*|novac\w*|novc\w*|par[aeu]|dinar\w*|evr\w*|dolar\w*|milion\w*|milijard\w*|iznos\w*|vred\w*|prodat\w*|prodal\w*|kuplj\w*|kupil\w*|stet\w*|dugu\w*|dug|zaduz\w*|kredit\w*|zaj\w*|pozajm\w*|drzav\w*|srbij\w*|srpsk\w*|ukupno|ukupn\w*|izgradnj\w*|ugovor\w*|od|za|javn\w*|budzet\w*|zarad\w*|para|pare|opstin\w*|gradov\w*|mora|treba)$/;
  const MONEY_ASK = /\b(kosta\w*|kostal\w*|cen[aeu]|plac\w*|plati\w*|novac|novca|par[aeu]|dinara|evra|milion\w*|vred[ein]\w*|prodat\w*|kupljen\w*|stet[aeu]|kredit\w*|zajam|zajm\w*|potros\w*|iznos\w*|dobi\w*|uze[ol]\w*|uzela|dal[aio]|dao)\b/;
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
      return x.answer(s, type, 'odgovor', `${lead} (${inCase(c)}.)`, {lead, note: m.note || '', context: `Из записа: ${c.title}. ${c.status}`, records: [best, ...others].slice(0, 12).map((r) => r.rec), total: others.length + 1, actions: x.caseActions(c),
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
      if (!/\b(koliko|kolik\w*|cen[aeu]|iznos\w*)\b/.test(text) || /\b(konkurs\w*|glas\w*|izlaznost|predmet\w*|slucaj\w*|afer\w*|dogadjaj\w*|tack\w*|puta|dugo|dete|dece|star\w*|plat[aeu]|medij\w*)\b/.test(text)) return null;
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
      const rows = await find(t, (l) => MONEY.test(l.text), hint);
      if (!rows.length) return t.c ? silentRecord(s, 'novac', t.c, `Запис о предмету „${t.c.title}" не наводи износ.`) : null;
      if (!t.c && t.e && t.e.kind === 'p' && rows.length && new Set(rows.map((r) => r.c.id)).size > 1) return null;      // sums from several cases of one person must not read as money that person got
      const kind = SUMS.find((v) => s.t.some((w) => v.ask.test(w.w)));
      rows.forEach((r) => { if ((r.text.match(/\d[\d.,]*\s*(?:хиљад|милион|милијард)/g) || []).length > 1) r.fit += 1; if (!r.d) r.fit += 0.5; });      // a sentence that tells both sums says more
      if (kind) rows.forEach((r) => { r.kind = kind.told.test(r.text); r.fit += (r.kind ? 1.5 : 0) - (kind.not && kind.not.test(r.text) ? 2 : 0); });
      if (kind && kind.must && !rows.some((r) => r.kind)) return t.c ? silentRecord(s, 'novac', t.c, `Запис о предмету „${t.c.title}" не наводи износ ${kind.name}. Други износи из записа су испод.`, {records: rows.slice(0, 8).map((r) => r.rec), total: Math.min(8, rows.length)}) : null;
      const best = top(rows), cases = new Set(rows.map((r) => r.c.id)).size;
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
      const rows = (await find(t, (l) => l.d && act.told.test(flat(l.text)), list, {summary: false})).sort((a, b) => (lo(a.d) < lo(b.d) ? -1 : 1));
      // „убијен" in a line about a verdict is not the day of the murder
      const right = COURT.test(act.tok.w) || /^(potpis|raski|ukin|ponist|obustav|uhaps|uapsen|hapsen|priv|pritvor|pusten|oslob|poce|krenul|zapoc|objav|usvoj|donet)/.test(act.tok.w) ? rows : rows.filter((r) => !COURT.test(flat(split(r.text)[0])));
      const lone = t.c || (t.list && t.list.length === 1 && t.list[0]);
      if (!right.length) return lone ? only(s, lone, `Датум који тражите (${x.quoted([act.tok])}) није издвојен у запису.`) : null;
      rows.splice(0, rows.length, ...right);
      if (t.e && t.e.kind === 'p' && !t.c) { const near = rows.filter((r) => close(t.e, act.told, r.text)); if (near.length) rows.splice(0, rows.length, ...near); }
      // a collapse or a death is told by one of the first points of its case, or opens the line; a line that only mentions it later is not its day
      const once = /^(srus|pal|pao|pad|rusen|urus|poginu|umr|strada|nastrada|preminu|ubij|ubi|eksplo|zapal)/.test(act.tok.w);
      const max = Math.max(...rows.map((r) => r.fit)), fit = rows.filter((r) => r.fit === max && !r.ahead), best = fit[0] || rows[0];
      if (once && best.order > 1 && !words(best.text).slice(0, 8).some((w) => act.told.test(w))) return only(s, best.c, `Датум који тражите (${x.quoted([act.tok])}) није издвојен у запису.`);
      if (new Set(rows.map((r) => r.c.id)).size > 1 && t.e) s.notes.push('Иста радња стоји у више предмета са тим именом; испод су све тачке.');
      return told(s, 'dogadjaji', best, rows, {how: `Прва тачка у запису која помиње ту радњу${rows.length > 1 ? `; таквих је ${rows.length}` : ''}`, gaps: rows.length > 1 ? [`У запису је ${count(rows.length, 'тачка', 'тачке', 'тачака')} о истој радњи, од ${showDate(rows[0].d)} до ${showDate(rows[rows.length - 1].d)}. Наведена је она која највише одговара питању.`] : []});
    }
    const CHARGE = /сумњ|сумњич|терети|терете|за дело|за дела/i;
    async function withCharge(r) {
      const {sum} = await lines(r.c), next = sum[sum.findIndex((v) => v.text === r.text) + 1];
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
      const both = await find(t, (l) => REASON.test(l.text) && act.told.test(flat(l.text)), list);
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
        return best ? told(s, 'krivica', best, acts, {note: CARE, how: 'Реченица из записа која говори о том поступку према тој особи'}) : acts.length || (t.list && t.list.length === 1) ? only(s, acts.length ? acts[0].c : t.list[0], 'Разлог није издвојен у једној реченици записа.') : null;
      }
      if (t.c && /^(uhaps|uapsen|hapsen|hapsil|priv)/.test(tok.w)) for (const r of (await lines(t.c)).sum.filter((v) => /uhaps|hapsen|priveden/.test(flat(v.text)))) { const line = await withCharge(Object.assign(r, {fit: 0})); if (line) return told(s, 'krivica', line, [line, ...both], {note: CARE, how: 'Реченице из записа о хапшењу и о сумњи, како их наводе извори'}); }
      const rows = both.length ? both : held && (await find(t, (l) => act.told.test(flat(l.text)), list)).length ? await find(t, (l) => REASON.test(l.text), list) : [];
      if (!rows.length) return t.c ? only(s, t.c, 'Разлог није издвојен у једној реченици записа.') : null;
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
      const act = crime ? {tok: crime} : actOf(s.t.filter((t) => /^(kupi\w*|plati\w*|placal\w*|dao|dala|dali|dalo|prodal\w*|prodat\w*|prodao|potpis\w*|odobri\w*|izda[ol]\w*|naredi\w*|nalozi\w*|raski\w*|zatvori\w*|objavi\w*|oduze[ol]\w*|ukinu[ol]\w*|ponisti[ol]\w*|obustavi[ol]\w*|oslobodi[ol]\w*|done[ol]\w*|odluci[ol]\w*)$/.test(t.w)));
      if (!act) return null;
      const list = strip(s, /^(ko|odluk\w*|vise|nije|bude|presud\w*|sve|par[ae]|nov[ac]\w*|sin\w*|dec\w*|kuc[aeu])$/).filter((t) => t !== act.tok), r = list.length ? await topic(s, list, 'predmet') : null;
      const pool = r && (r.c ? [r.c] : r.near || r.list);
      if (!pool || !pool.length) return null;
      if (crime) return pool.length === 1 ? x.answerCase(s, pool[0], '', true) : null;
      const rows = await find(r.c ? {c: r.c} : {near: pool}, (l) => act.told.test(flat(l.text)), list);
      if (!rows.length) return null;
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
      const list = strip(s, /^(kad|kada|sledec\w*|naredn\w*|zakazan\w*|rocist\w*|sudjenj\w*|termin\w*|datum\w*|danas|novo|sud\w*|nastav\w*)$/), t = list.length ? await topic(s, list, 'dogadjaji') : {list: x.caseList().filter((c) => c.events.some(([d, sch]) => sch && hi(d) >= today()) && !x.isVote(c))};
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
      if (/\b(predmet\w*|slucaj\w*|afer\w*|stan\w*|kuc[aeu])\b/.test(text)) return null;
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
      if (r && r.c && r.full && r.sharp && !only2.length && !r.c.people.some(([n]) => V.r.some((v) => v[1] === n))) return silentRecord(s, 'vlasnistvo', r.c, `У записима није уписано ко је власник; о томе постоји ${inCase(r.c)}.`);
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
      const title = led ? [] : s.t.filter((t) => /^direktor/.test(t.w));
      const find1 = (list) => (list.length < (led ? 1 : 2) || list.some((t) => /^\d/.test(t.w)) ? [] : x.entities().filter((e) => e.kind === 'p' && !/^mp-/.test(e.id) && (past || !/бивш/i.test(e.role.split(/[;,]/)[0])) && (!led || /^(Генерални |В\. ?д\. |Вршилац дужности )?(директор|председни|начелни|гувернер|управни)/i.test(e.role)) && list.every((t) => words(e.role).some((w) => sameWord(t.w, w)))));
      let list = [...title, ...own], hit = find1(list);
      if (!hit.length) { list = [...title, ...own.flatMap((t) => named(t.w) || [t])]; hit = find1(list); }
      // the holder of the post, not somebody who works in it: the description opens with exactly these words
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
      for (const kind of [programme, twoOutlets, unknown, howLong, before, officeWhen, owner, money, ahead, when, why, custody, people, builder, whoDid, tie, news, town]) {
        const a = await kind(Object.assign(copy(s), {how: [], notes: []}), text);
        if (a) return a;
      }
      return null;
    }
    const rescue = (question, picks) => { const s = x.start(question, picks); return byRole(s, phrase(s)); };

    // ---------- when nothing fits: three questions that the record does answer ----------
    async function offers(question, a) {
      const s = x.start(question, {}), list = s.t.filter((t) => !STOP.has(t.w) && t.w.length > 2), out = [];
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
    return {ask, rescue, offers, follow};
  };
});
