/* „Ко је надлежан": search by plain words and the text of a submission. No DOM, no network.
   Shared by the page and scripts/test_nadlezni.cjs. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NadlezniEngine = api;
}(typeof self === 'undefined' ? this : self, () => {
  'use strict';
  const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
  /* One form for Cyrillic, Latin and Latin without diacritics. */
  const fold = (text) => String(text || '').toLowerCase().replace(/đ/g, 'dj').replace(/[а-џ]/g, (c) => (c in CYR ? CYR[c] : c))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const STOP = new Set(('a ako ali bez bi bih bio bila bude cu da do dok ga gde i ili im iz ja je jos kad kada kako ko koga koji koja koje kod li me meni mi mene moj moja moje mog na nad nam nas ne neka neki neko nema nije nisu o od on ona oni po pod pre pri sa sam samo se si smo sta su sto svoj ta taj te ti to tu u uz va vec za zbog zasto treba mogu moze imam hoce hocu zelim uradim radi').split(' '));
  const ENDS = /(?:ovanje|avanje|ijama|anjem|enjem|ovima|evima|acija|ije|iji|iju|ija|ama|ima|ova|eva|ovi|evi|ove|eve|oga|ega|ome|emu|omu|nje|nja|nju|ski|ska|sko|ske|sku|og|eg|om|em|im|ih|oj|ju|ao|la|li|lo|le|ti|a|e|i|o|u)$/;
  function stem(word) {
    if (word.length < 5) return word.length === 4 ? word.replace(/[aeiou]$/, '') : word;
    const cut = word.replace(ENDS, '');
    return cut.length >= 3 ? cut : word;
  }
  const words = (text) => fold(text).split(' ').filter((w) => w.length > 1 && !STOP.has(w));
  function near(a, b) {        // at most one letter added, dropped, changed or two swapped
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i += 1;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  function likeness(a, b) {
    if (a.w === b.w) return 1;
    if (a.s === b.s) return 0.95;
    const short = a.s.length < b.s.length ? a.s : b.s, long = short === a.s ? b.s : a.s;
    if (short.length >= 4 && long.startsWith(short)) return long.length - short.length <= 3 ? 0.8 : 0.45;
    if (short.length >= 5 && near(a.s, b.s)) return 0.7;
    return 0;
  }
  const FIELDS = [[3, (c) => [c.naslov]], [3, (c) => c.reci], [1, (c) => [c.opis, c.prvi.organ]], [0.5, (c) => c.sadrzaj]];
  function index(cards) {
    const rows = cards.map((card) => {
      const terms = new Map();
      FIELDS.forEach(([weight, read]) => read(card).forEach((text) => words(text).forEach((w) => {
        if (!terms.has(w) || terms.get(w).weight < weight) terms.set(w, { w, s: stem(w), weight });
      })));
      return { card, terms: [...terms.values()], phrases: [card.naslov, ...card.reci].map((p) => words(p).map(stem)) };
    });
    return { rows, size: rows.length };
  }
  function search(ix, query) {
    const asked = [...new Set(words(query))].map((w) => ({ w, s: stem(w) }));
    if (!asked.length) return [];
    const hits = asked.map((q) => ix.rows.map((row) => row.terms.reduce((best, t) => Math.max(best, likeness(q, t) * t.weight), 0)));
    return ix.rows.map((row, n) => {
      let score = 0, found = 0;
      hits.forEach((line) => {
        if (!line[n]) return;
        const shared = line.filter((v) => v >= line[n] * 0.8).length;
        score += line[n] * Math.log(1 + ix.size / shared);
        found += 1;
      });
      const close = row.phrases.some((p) => p.length > 1 && p.every((s) => asked.some((q) => likeness({ w: q.s, s: q.s }, { w: s, s }) >= 0.8)));
      return { card: row.card, sure: close || found / asked.length >= 0.6, score: score * (0.5 + found / asked.length / 2) * (close ? 1.5 : 1) };
    }).filter((r) => r.score > 1).sort((a, b) => b.score - a.score);
  }
  const srDate = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : ''; };
  const or = (v, fallback) => String(v || '').trim() || `[${fallback}]`;
  /* The submission: facts stay the reader's; the text names no person and calls nothing proven. */
  function letter(card, p, f) {
    const list = (items) => items.map((t, n) => `${n + 1}. ${t}${n === items.length - 1 ? '.' : ';'}`);
    return [or(f.organ, 'назив и адреса органа'), '', p.naslov, '', p.osnov, '',
      `${p.mesto || 'Место'}: ${or(f.mesto, p.mesto ? 'допуни' : 'адреса или опис места')}`, `Време: ${or(f.vreme, 'датум и сат, или период')}`, '',
      ...(p.drugo ? ['Представка коју наводим:', or(f.cinjenice, 'датум и број представке и шта је у њој тражено')] : ['Шта се догодило:', or(f.cinjenice, 'опиши само оно што је виђено или пише у документу, редом како се догађало')]), '',
      'Докази и сведоци:', or(f.dokazi, 'наведи фотографије, исправе или сведоке'), '',
      'Наводим оно што ми је познато. Молим да надлежни орган утврди чињенице и оцени да ли је пропис повређен.', '',
      'Тражим:', ...list(p.trazim), '', `Прилог: ${p.prilozi}.`, '',
      `${or(f.grad, 'место')}, ${srDate(f.datum) || '[датум]'}`, '', 'Подносилац:', or(f.ime, 'име и презиме'), or(f.adresa, 'адреса'),
      ...(String(f.kontakt || '').trim() ? [f.kontakt.trim()] : []), '', '____________________', '(потпис)'].join('\n') + '\n';
  }
  return { fold, stem, words, index, search, letter, srDate };
}));
