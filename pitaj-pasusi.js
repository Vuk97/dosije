/* Питај Досије: „Најближе у запису". When the rules end without a safe answer, up to three dated passages of the record are found by a
   text search over every event, every description and every status, each with its case, date, level and sources.
   They are never called an answer. When even the best passage shares only everyday words with the question, none is shown.
   The inverted index is made on the page from the case files that the last gate has read for the same question, so it costs no download
   and it holds only what the silence guard of the engine has let through. Synonyms, stems and one-letter slips come from pitaj-zapis.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DOSIJE_PITAJ_PASUSI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TITLE = 'Најближе у запису', INTRO = 'Немам сигуран одговор. Ово је најближе што у запису пише:', TWO = 'Не поредим сам. Ово је по један запис за сваку страну:';
  const VOTE = /кандида|председничк\S* избор|избор\S* за председника/i;
  const RUNNING = /дачић|карић|саичић/i, BALLOT = /избор|гласа|председничк/i;      // while the silence lasts, nobody who stands for president beside a word about a vote
  const LONG = 340, SHOWN = 3;
  const KIN = /^(sin|sina|sinova|brat|brata|sestr\w*|otac|oca|majk\w*|cerk\w*|kum|kuma|kumov\w*|zena|zene|zenu|supru\w*|muz|muza|roditelj\w*|porodic\w*)$/;
  /* A public act: only beside one of these may a word of kinship lead to a passage. */
  const ACT = /^(tuz\w*|optuz\w*|osud\w*|osudj\w*|uhaps\w*|hapsen\w*|presud\w*|kazn\w*|kaznj\w*|sud|sudu|sudi|sudjen\w*|pritvor\w*|firm\w*|kompanij\w*|ugovor\w*|tender\w*|nabavk\w*|pregazi\w*|ubi\w*|afer\w*|istrag\w*|krivicn\w*|zaposli\w*|direktor\w*|vlasni\w*)$/;
  /* A verdict on a person („најгори", „поштен", „сумњив") gets no passage: beside such a word any passage would read as proof. */
  const JUDGE = /^(naj\w+|dobar|dobra|los|losa|loseg|sposobn\w*|posten\w*|bolji|bolja|gori|gora|sumnjiv\w*|laz[eu]|lazov\w*|mislis|mislite|misljenj\w*|glasa\w*|lopov\w*|lopuz\w*|kriminal(ac|ca|ci)|budal\w*|izdajni\w*|lud\w{0,2}|glup\w*)$/;
  const COMPARE = /\b(vise|manje|skuplj\w*|jeftinij\w*|vec[aeiu]|duz[aeiu]|duze|krac\w*|manj[aeiu]|teze|stroz\w*)\b/, CUE = /^(vise|manje|skuplj\w*|jeftinij\w*|vec[aeiu]|duz[aeiu]|duze|krac\w*|manj[aeiu]|teze|stroz\w*|dobi\w*|kost\w*|vred\w*|cen\w*|kazn\w*|godin\w*|robij\w*|zatvor\w*|par[ae]|novc?a?c?|milion\w*|osudjen\w*|kaznjen\w*|plati\w*|ili)$/;
  /* Everyday words and what a record calls the same thing, beside the tables of the other parts. */
  const MORE = [[/^(advokat\w*|branioc\w*|branilac\w*|branil\w*)$/, /^(advokat|branil|branio|odbran)/], [/^(pust[ie]\w*|izas\w*|izadj\w*|izlaz\w*)$/, /^(ukidanj|ukinu|slobod|pusten|pritvor)/], [/^(svadj\w*|spore|natez\w*)$/, /^(spor|sukob|nadlezn)/], [/^(pobedi\w*|dobi[ol]?a?|izgubi\w*)$/, /^(presud|potvrdi|odbi|usvoji|korist)/],
    [/^(lov[aeiu]|kes\w*|kint\w*|pare?|para)$/, /^(novac|novc|dinar|evr|milion)/], [/^(preplac\w*|skup\w{0,4})$/, /^(iznad|procen|visa|vise|skuplj)/], [/^(zapal\w*|izgor\w*|goret\w*|gore)$/, /^(palje|zapal|spalj|pozar)/], [/^(vest\w*|novo|najnovij\w*)$/, /^$/]];
  /* Offices and other words that are met everywhere: they may help, but never carry a passage alone. */
  const PLAIN = /^(vlasni\w*|direktor\w*|predsedni\w*|minist\w*|gradonacelni\w*|put\w{0,2}|sud\w{0,2}|sudij\w*|opstin\w*|grad\w{0,2}|gradov\w*|firm\w*|kompanij\w*|fabrik\w*|ugovor\w*|zakon\w*|clan\w*|radnik\w*|vreme\w*|radi\w*|rat\w{0,3}|vlast\w*|drzav\w*|srbij\w*|srpsk\w*|plat[aeiu]|obim\w*|drug\w*|prv\w{0,3}|nov\w{0,3}|velik\w*|\d+)$/;
  const FILL = /^(njih|njima|njega|kuci|onaj|neko|drugi)$/;
  const SURNAME = /.{3,}ic(a|u|em|i|ev\w*)?$/;
  const WIDE = 2, AHEAD = 1.15;      // the wider reading for long questions, measured on scripts/pitaj-ispit-dot.json
  const FEW = 12;      // a word met in more cases than this is an everyday word here

  return (x, near, gate) => {
    const {words, sameWord, showDate, lo} = x, {LIGHT, SAID, KIND} = gate;
    let ready = null;
    const hold = near.hold;
    /* Whole sentences, joined up to a length that fits a phone. */
    function pieces(text) {
      const out = [];
      for (const s of near.sentences(text)) { const last = out[out.length - 1]; if (last && last.length + s.length < LONG) out[out.length - 1] = `${last} ${s}`; else out.push(s); }
      return out;
    }
    function index() {
      ready = ready || (async () => {
        const I = await near.index(), list = [], files = [], post = new Map(), V = new Map(), byLetter = new Map();
        for (const f0 of I.files) {
          const c = f0.c, f = Object.assign({}, f0, {all: new Set([...f0.all, ...words(c.status)])}); files.push(f);
          const add = (text, more) => pieces(text).forEach((t) => { if (VOTE.test(t) || x.quiet && RUNNING.test(t) && BALLOT.test(t) || t.length < 20) return; const w = words(t); list.push(Object.assign({f, text: t, w, set: new Set(w)}, more)); });
          for (const e of f.body.ev) add(e[1], {kind: 'ev', ev: e, date: String(e[0])});
          add(f.body.sum, {kind: 'sum', date: String(c.asOf || '')});
          add(c.status, {kind: 'status', date: String(c.asOf || '')});
        }
        list.forEach((p, k) => p.set.forEach((w) => { if (!post.has(w)) post.set(w, []); post.get(w).push(k); }));
        for (const f of files) for (const w of f.all) V.set(w, (V.get(w) || 0) + 1);
        for (const w of V.keys()) { if (!byLetter.has(w[0])) byLetter.set(w[0], []); byLetter.get(w[0]).push(w); }
        return {list, files, post, V, byLetter, N: files.length, average: list.reduce((n, p) => n + p.w.length, 0) / (list.length || 1)};
      })().catch((error) => { ready = null; throw error; });
      return ready;
    }

    /* First name and surname side by side in the question. A passage about another bearer of the surname must not pass for that person. */
    function people(R) {
      const out = [], raw = R.raw, known = (w) => R.t.some((u) => u.w === w && u.known), plain = (w) => !w || w.length < 3 || LIGHT.test(w) || SAID.some(([re]) => re.test(w)) || !R.t.some((u) => u.w === w);
      const last = (w) => !plain(w) && (x.isSurname(w) || !known(w)), strange = (w) => !known(w) && SURNAME.test(w);
      raw.forEach((w, i) => {
        if (!x.isGiven(w) || w.length < 3) return;
        const after = raw[i + 1], before = raw[i - 1];
        if (last(after)) out.push({first: w, last: after}); else if (!plain(before) && (x.isSurname(before) || strange(before)) && !x.isGiven(before)) out.push({first: w, last: before});
      });
      return out;
    }
    let named1 = null; const towns = () => (named1 = named1 || x.D().places.map((v) => words(v[1])).filter((n) => n.length === 1).map((n) => n[0]));
    const twoNames = new Map();      // „име презиме" → which cases hold that very person
    function holds(I, who) {
      const key = `${who.first} ${who.last}`; if (twoNames.has(key)) return twoNames.get(key);
      const here = new Map();
      for (const f of I.files) {
        const mine = f.c.people.map(([n]) => x.entities()[n]).filter((e) => e.kind === 'p' && e.n.length > 1 && sameWord(who.last, e.n[e.n.length - 1]));
        here.set(f, {yes: mine.some((e) => sameWord(who.first, e.n[0])), rival: mine.some((e) => !sameWord(who.first, e.n[0]))});
      }
      for (const p of I.list) p.w.forEach((w, i) => { if (i && sameWord(who.last, w) && x.isGiven(p.w[i - 1])) here.get(p.f)[sameWord(who.first, p.w[i - 1]) ? 'yes' : 'rival'] = true; });
      twoNames.set(key, here); return here;
    }
    function about(I, p, who) {
      const f = holds(I, who).get(p.f); if (!f.yes) return false;
      const at = p.w.map((w, i) => (sameWord(who.last, w) ? i : -1)).filter((i) => i >= 0); if (!at.length) return true;
      if (at.some((i) => i && sameWord(who.first, p.w[i - 1]))) return true;
      return !f.rival;      // the bare surname in a case with two bearers says nothing about which one
    }

    /* The passages that fit, best first. Every word weighs by its rarity; the passage itself counts most, then the title and the people. */
    function rank(I, R, q, a) {
      let T = R.t.filter((u) => !FILL.test(u.w)).filter((u) => !LIGHT.test(u.w) || x.isPlace(u.w) && !x.isName(u.w)); if (!T.length || a && a.status === 'izbor' && T.length < 2) return [];
      const kin = T.filter((u) => !KIN.test(u.w)); if (kin.length) T = kin;
      const own = new Map(), weight = T.map((u) => (u.known ? u.idf : 1.8)), total = weight.reduce((n, v) => n + v, 0), who = people(R), key = (a && a.key) || {};
      T.forEach((u, i) => {
        const m = new Map(u.m), put = (v, n) => { if ((m.get(v) || 0) < n) m.set(v, n); };
        if (!u.name) { for (const [re, to] of [...SAID, ...MORE]) if (re.test(u.w)) for (const v of I.V.keys()) if (to.test(v)) put(v, 0.65); for (const e of x.everyday(u.w)) for (const v of I.byLetter.get(e[0]) || []) if (sameWord(e, v)) put(v, 0.65); }
        // „у Суботици" is the town, not Суботић; „Вучићев" is a name although it is not written as one
        const inside1 = /^(u|iz|kod)$/.test(R.raw[R.raw.indexOf(u.w) - 1] || '');
        u.town = x.isPlace(u.w) && (!x.isName(u.w) || inside1) || inside1 && x.isName(u.w) && towns().some((t) => sameWord(u.w, t)); u.clash = u.town && x.isName(u.w); u.of = !u.town && ([...u.m].some(([v, n]) => n >= 0.9 && x.isSurname(v)) || u.known && x.isGiven(u.w) && u.w.length > 3 || !u.known && SURNAME.test(u.w));
        if (u.town && !u.clash) for (const v of [...m.keys()]) if (!x.isPlace(v)) m.delete(v);
        u.wide = m;
        for (const [v, n] of m) for (const k of I.post.get(v) || []) { if (u.clash && !I.list[k].w.some((w, j) => w === v && /^(u|iz|kod)$/.test(I.list[k].w[j - 1] || ''))) continue; if (!own.has(k)) own.set(k, new Array(T.length).fill(0)); const row = own.get(k); if (row[i] < n) row[i] = n; }
      });
      if (T.every((u) => u.town)) return [];      // a town alone („какво је време у Београду") names no matter
      const ctx = new Map(I.files.map((f) => [f, T.map((u) => (u.clash ? {title: 0, who: 0, all: 0} : {title: hold(u.town ? u.wide : u.m, f.title), who: hold(u.town ? u.wide : u.m, f.who), all: hold(u.wide, f.all)}))])), named = T.map((u, i) => (u.of ? i : -1)).filter((i) => i >= 0);
      const out = [], years = R.raw.filter((w) => /^(19|20)\d\d$/.test(w)), now = +x.plainDay(x.D().edition);
      I.list.forEach((p, k) => {
        const row = own.get(k), c = ctx.get(p.f); if (!row && !c.some((v) => v.title >= 0.9)) return;
        if (!(+p.date > 0)) return;      // only dated passages
        if (years.length && !years.some((y) => p.date.startsWith(y) || p.set.has(y))) return;
        if (who.some((w) => !about(I, p, w))) return;
        const len = 2.2 / (1 + 1.2 * (0.7 + 0.3 * p.w.length / I.average));
        let score = 0, cover = 0, sharp = false, inside = 0;
        T.forEach((u, i) => {
          const o = row ? row[i] : 0, v = c[i], around = Math.max(v.title * 0.85, v.who * 0.6, v.all * 0.25);
          score += weight[i] * (Math.max(o * len, around) + 0.4 * o * len); cover += weight[i] * Math.max(o, v.title * 0.95, v.who * 0.9, v.all * 0.5); inside += o >= 0.6 ? 1 : 0; if (u.town && T.length > 1) return;
          if (PLAIN.test(u.w)) return; if (Math.max(v.title, v.who) >= 0.9 && (u.name || u.df <= FEW) || o >= 0.9 && u.df > 0 && u.df <= FEW) sharp = true;
        });
        score /= total; cover /= total;
        const has = (i) => Math.max(row ? row[i] : 0, c[i].title, c[i].who) >= 0.9;
        // a town that the case does not know, not one of the names that were asked, or not one word of the question in the passage itself
        // a small town in the title of the case and one more asked word in the passage
        if (T.some((u, i) => u.town && u.df <= 3 && c[i].title >= 0.9) && T.some((u, i) => !u.town && !PLAIN.test(u.w) && row && row[i] >= 0.65)) sharp = true;
        const name = named.some(has), others = T.length - named.length, more = T.filter((u, i) => !named.includes(i) && Math.max(row ? row[i] : 0, c[i].title) >= 0.6).length;
        const strict = !(!sharp && !(name && more >= 2) || cover < (name && more ? 0.4 : 0.6) || name && others && !more || !inside && p.kind === 'ev' || T.some((u, i) => u.town && !has(i) && c[i].all < 0.9) || named.length && !name);
        // a long question in many words: four telling words met in one passage and its title, at least one of them rare
        const telling = strict ? 0 : T.filter((u, i) => !PLAIN.test(u.w) && !u.town && Math.max(row ? row[i] : 0, c[i].title, c[i].who * 0.9) >= 0.6).length;
        if (!strict && !(sharp && !who.length && (!named.length || name) && T.length > 4 && inside >= 2 && telling >= WIDE && cover >= 0.3)) return;
        for (const kd of q.kinds) if (KIND[kd]) score += (kd === 'кад' ? p.kind === 'ev' : KIND[kd](p.text, R)) ? 0.14 : -0.04;
        if (key.case === p.f.c.id) score += 0.25; else if (key.person && p.f.c.people.some(([n]) => x.entities()[n].id === key.person)) score += 0.1;
        if (p.ev && p.ev[3]) score -= 0.05; if (p.kind === 'sum') score -= 0.03;
        if (p.date) score += 0.06 * Math.max(0, 1 - (now - lo(p.date)) / 60000);
        out.push({p, score, cover, strict});
      });
      const order = (l) => l.sort((v, w) => w.score - v.score || lo(w.p.date || 0) - lo(v.p.date || 0)), sure = out.filter((r) => r.strict);
      if (sure.length) return order(sure);
      // the wider reading stands only when one case is clearly ahead of all the others
      const wide = order(out), rival = wide.find((r) => r.p.f !== wide[0].p.f);
      return wide.length && (!rival || wide[0].score > AHEAD * rival.score) ? wide.filter((r) => r.p.f === wide[0].p.f) : [];
    }

    function record(p) {
      const c = p.f.c, r = p.ev ? x.eventRecord(p.ev, c, p.f.s) : {date: c.asOf ? showDate(c.asOf) : '', level: p.kind === 'sum' ? 'опис предмета' : 'стање предмета', sources: x.pick(p.f.s, p.f.body.src).slice(0, 3), href: x.caseHref(c.id), where: c.title};
      return Object.assign(r, {text: p.text, predmet: c.id, vrsta: {ev: 'događaj', sum: 'opis', status: 'stanje'}[p.kind]});
    }
    /* „Шта је скупље, X или Y": the best passage with a sum (or a term) for each side; no word on who is ahead. */
    function sides(I, q, R) {
      const at = R.raw.lastIndexOf('ili'); if (at < 1 || !COMPARE.test(q.text)) return null;
      const term = /\b(kazn\w*|godin\w*|robij\w*|zatvor\w*|duz\w*|osudjen\w*|stroz\w*)\b/.test(q.text), kind = term ? 'колика казна' : 'колико новца';
      const best = (raw) => { const t = R.t.filter((u) => raw.includes(u.w) && !CUE.test(u.w)); return t.length ? rank(I, Object.assign({}, R, {raw, t}), Object.assign({}, q, {kinds: [kind]}), null).find((r) => KIND[kind](r.p.text, R) && (r.p.f.title.size && t.some((u) => hold(u.m, r.p.set) >= 0.9 || hold(u.m, r.p.f.title) >= 0.9))) : null; };
      const l = best(R.raw.slice(0, at)), r = best(R.raw.slice(at + 1)); return l && r ? (l.p === r.p ? [l] : [l, r]) : null;
    }

    /* Is this result one that leaves the reader without a safe answer? */
    function open(a, raw) {
      if (a.uputstvo || /^(tisina|predugo|prazno)$/.test(a.type) || (a.links || []).some((l) => l.href === x.VOTING_PAGE.href) || a.key && (a.key.sides || a.key.outlet)) return false;
      if (raw.some((w) => JUDGE.test(w) && !COMPARE.test(w))) return false;
      if (a.type === 'privatno') return raw.some((w) => KIN.test(w)) && raw.some((w) => ACT.test(w)) && !raw.some((w) => /^(adres\w*|telefon\w*|jmbg|dec[aeu]|dete|bolest\w*|bolesn\w*|ziv[ie]|stanuje|razved\w*|ljubavni\w*|gej|homoseks\w*|lezbejk\w*|seksual\w*|trudn\w*|vencan\w*|udat\w*|ozenj\w*|rodjen\w*)$/.test(w));
      if (a.type === 'samo-ime' || a.type === 'procena' && raw.some((w) => /^(izbor\w*|pobed\w*|predsedni\w*|vlast\w*|nedelj\w*)$/.test(w))) return false;
      const doubt = a.nisamSiguran || a.sigurnost && a.sigurnost.nivo !== 'puno';
      // the card itself says that it did not find what was asked
      if (a.status === 'pregled' && !a.najblize && /^(Одговор на то питање|То место|Име које тражите|Тај број|Тај датум|Разлог) нисам нашао/.test(a.lead || a.sentence)) return true;
      return a.status === 'odbijeno' || doubt && /^(pregled|nema|odgovor)$/.test(a.status) || a.status === 'pregled' && !a.najblize && !a.sigurnost || a.status === 'izbor' && (a.type === 'predmet' || !!a.nesiguran);
    }
    async function find(question, a) {
      // two sums were asked and the two sides stand there without one
      const bare = a.key && a.key.sides && COMPARE.test(words(question).join(' ')) && /\b(skuplj\w*|jeftinij\w*|ugovor\w*|kost\w*|cen[aeu]|vred\w*|kredit\w*|zajam|iznos\w*)\b/.test(words(question).join(' ')) && !(a.lead || a.sentence).split(/ 2\) /).every((v) => KIND['колико новца'](v));
      if (!bare && !open(a, words(question))) return null;
      const I = await index(), q = gate.asked(I, question), R = q.R; if (!R.t.length) return null;
      const seen = `${a.lead || a.sentence} ${a.context || ''}`, said = (p) => seen.includes(p.text.replace(/[.\s]+$/, '').slice(0, 80)), two = sides(I, q, R);
      if (two && !two.every((r) => said(r.p))) return {naslov: TITLE, uvod: two.length > 1 ? TWO : INTRO, lista: two.map((r) => record(r.p))};
      if (bare) return null;
      const all = rank(I, R, q, a); if (!all.length) return null;
      const lista = [], told = new Set();
      for (const r of all) {
        if (lista.length === SHOWN || r.score < all[0].score * 0.72) break;
        const start = words(r.p.text).slice(0, 9).join(' ');
        // what the card above already says is not said twice
        if (told.has(start) || said(r.p)) continue;
        told.add(start); lista.push(record(r.p));
      }
      return lista.length ? {naslov: TITLE, uvod: INTRO, lista} : null;
    }
    /* „Јован Јовановић" and the nearest sentence is about Звездан Јовановић: the shown sentence is about another bearer of the surname. */
    async function stranger(question, a) {
      if (a.type !== 'najblize' || !a.records.length) return false;
      const I = await index(), who = people(near.read(I, question)), f = I.files.find((v) => v.c.id === (a.key && a.key.case)); if (!who.length || !f) return false;
      const w = words(a.lead || a.sentence); return who.some((p) => w.some((v) => sameWord(p.last, v)) && !about(I, {f, w}, p));
    }
    return {find, stranger, index, rank, people, open};
  };
});
