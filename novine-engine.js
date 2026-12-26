/* Зидне новине: шта стоји на листу о једном месту, којим редом и како се скраћује да стане на једну страну. Без приступа страници.
   Реченице о предметима, износи и имена су из записа. Своје речи лист има само за наслове, бројање и упутства.
   Врсте записа о новцу се никад не сабирају једна са другом. Правила: docs/metod/novine.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_NOVINE = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---- words ---- */
  const MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const day = (v) => { const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(String(v || '')); return !m ? '' : m[3] ? `${+m[3]}.\u00a0${+m[2]}.\u00a0${m[1]}.` : m[2] ? `${MONTHS[+m[2] - 1]}\u00a0${m[1]}.` : `${m[1]}.`; };
  const num = (n) => { const [a, b] = String(n).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? `,${b}` : ''); };
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
  const awards = (n) => `${num(n)} ${plural(n, 'додела', 'доделе', 'додела')}`;
  const dinars = (n) => `${num(n)} ${plural(n, 'динар', 'динара', 'динара')}`;
  const short = (n) => (n >= 1e6 ? `${num((n / 1e6).toFixed(1).replace(/\.0$/, ''))} мил.` : num(n));
  const dayIn = (v) => day(v).replace(/\.$/, '');                                  // inside a sentence, before a comma or a bracket
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const end = (t) => (/(?:[.!?…]|[.!?…]“)$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);

  /* ---- what may stand on the sheet ----
     A printed sheet is out of reach of izborna-tisina.js, so while the silence lasts nothing that mentions a candidate
     or a vote is taken at all, with or without the other half of the pair. */
  const VOTE = /избор(?!но)\p{L}*|изборн|кандида|гласа(?:њ|л|ч)|гласов|бирач|листић|предаје\b|izbor|kandida|glasanj|glasov|birač|listić/iu;
  const NAMES = /(?:^|[^\p{L}])(?:карић|дачић|саичић|kari[ćc]|da[čc]i[ćc]|sai[čc]i[ćc])\p{L}{0,3}(?!\p{L})/iu;
  const barred = (text, tisina) => VOTE.test(text) || NAMES.test(text) || !!(tisina && (tisina.hits(text) || tisina.named(text)));
  const textOf = (it) => [it.label, it.h, it.b, it.after, it.form, it.badge, it.meta, ...(it.p || []), ...(it.rows || []).flat(), it.ask, ...(it.of || []).slice(1)].filter(Boolean).map(String).join(' \n ');

  const SECTIONS = { pred: 'Предмети', near: 'Предмети', novac: 'Јавни новац у запису', vlast: 'На функцији, по регистру', ne: 'Шта још не знамо', malo: 'Колико је забележено', faze: 'Како да читаш овај лист', jos: 'Још о захтеву', zahtev: 'Исеци и пошаљи' };
  const ORDER = Object.keys(SECTIONS);
  const PRESUMPTION = 'Ухапшени, осумњичени и оптужени сматрају се невиним док се кривица не утврди правоснажном пресудом. Лист наводи докле је поступак стигао на наведени дан, а не ко је крив.';
  const OPEN = ['nejasno', 'prijava', 'predistraga', 'istraga', 'pre', 'optuznica', 'sudjenje', 'prvostepena'];

  function caseItem(c, meta, id, sec, rank) {
    const stage = meta.stages[c.z] || meta.stages.nejasno, own = c.z !== 'nema';
    const kind = c.k && meta.kinds[c.k];
    const it = { id, sec, rank, label: c.t, h: c.t, person: own,
      badge: own ? `Фаза: ${stage}${c.z === 'prvostepena' ? ', није коначна' : ''}` : stage,
      meta: kind ? `Последњи забележен корак: ${day(c.d)} (${kind})` : `Стање записа: ${day(c.d)}`,
      p: [end((c.n ? `${c.n}: ` : '') + c.x)], s: c.s };
    if (c.b && !it.p[0].includes(c.b)) it.p.push(end(c.b));
    return it;
  }

  /* Everything that could stand on the sheet, best first. The first one is the lead. `quiet` true: the silence lasts or is not known. */
  function items(d, meta, { quiet = true, tisina = null } = {}) {
    const S = d.s.map((r) => r.slice());
    const add = (row) => { const at = S.findIndex((r) => r[0] === row[0] && r[1] === row[1] && r[3] === row[3]); return at >= 0 ? at : S.push(row) - 1; };
    const self = () => add(['Досије, издање', d.e, 0, d.q]), law = () => add(meta.lawSource), file = () => add(meta.grantSource);
    const out = [], put = (it) => { if (it.s && it.s.length) out.push(it); };
    const g = d.grants, mine = d.cases || [], near = d.near || [];

    mine.forEach((c, n) => put(caseItem(c, meta, `p${n}`, 'pred', [1, 12, 13, 18, 22][n] || 23 + n * 5)));
    near.forEach((c, n) => put(caseItem(c, meta, `g${n}`, 'near', mine.length ? 60 + n * 4 : n < 1 ? 13 : 20 + n * 9)));

    const audit = d.audit, statuses = audit && audit.c.map(([k, n]) => [k, num(n)]);
    if (audit) {
      const left = audit.c.filter(([k]) => /^(?:Није|Делимично)/.test(k)).reduce((n, r) => n + r[1], 0);
      put({ id: 'rev', sec: 'novac', rank: 15, label: 'Препоруке државних ревизора', h: 'Препоруке државних ревизора', meta: `Стање регистра: ${day(audit.d)}`,
        p: [`Државна ревизорска институција за 2024. води ${num(audit.n)} ${plural(audit.n, 'препоруку', 'препоруке', 'препорука')} за ово место${left ? `. За ${num(left)} пише да ${plural(left, 'није спроведена', 'нису спроведене', 'нису спроведене')} или ${plural(left, 'је спроведена', 'су спроведене', 'су спроведене')} само делимично` : ''}.`], rows: statuses, s: audit.s });
      audit.x.forEach(([text, status], n) => put({ id: `rx${n}`, sec: 'novac', rank: 34 + n * 14, label: `Из препорука: ${text.slice(0, 60)}…`, p: [`Из препорука ревизора: „${text}“. Уписано: ${status.toLowerCase()} (${day(audit.d)})`], s: audit.s }));
    }
    if (g) {
      const last = g.y[g.y.length - 1], first = g.y[0], all = g.y.reduce((n, r) => n + r[2], 0), count = g.y.reduce((n, r) => n + r[1], 0);
      put({ id: 'kon', sec: 'novac', rank: 14, label: 'Новац на конкурсима за медије', h: 'Новац на конкурсима за медије', meta: g.y.length > 1 ? `Уписано од ${first[0]}. до ${last[0]}.` : `Уписано за ${first[0]}.`,
        p: [`${cap(awards(count))} медијима, укупно ${dinars(all)}. ${g.y.length > 1 ? `У последњој уписаној години, ${last[0]}: ${awards(last[1])}, ${dinars(last[2])}. ` : ''}Уписана додела није доказ да је новац исплаћен.`],
        chart: g.y.length > 2 && mine.length + near.length < 4 ? g.y.map((r) => [`${r[0]}.`, r[2], short(r[2])]) : null, s: g.s });
      if (g.t.length) put({ id: 'ktop', sec: 'novac', rank: 36, label: 'Ко је добио новац на тим конкурсима', p: ['Међу онима којима је додељено највише, како пише у датотеци:'],
        chart: null, rows: g.t.map(([n, sum, c]) => [n, `${dinars(sum)}, ${awards(c)}`]), after: g.p ? 'Предузетнике, који су људи, лист не наводи по имену.' : '', s: g.s });
    }
    (d.deals || []).forEach((r, n) => {
      const sum = r.a[0];
      put({ id: `u${n}`, sec: 'novac', rank: 26 + n * 14, label: `${cap(r.k)}: ${r.t}`, h: r.t, meta: `${cap(r.k)}, ${day(r.d)}`,
        p: [[sum ? `${cap(sum[0])}: ${sum[3] && /^око/.test(sum[3]) ? 'око ' : ''}${num(sum[1])} ${sum[2] === 'RSD' ? 'динара' : sum[2] === 'EUR' ? 'евра' : sum[2]}${sum[3] && !/^око/.test(sum[3]) ? ` (${sum[3]})` : ''}.` : 'Износ није у овом запису.', r.r.length ? `Друга страна: ${r.r.join(', ')}.` : '', r.n ? end(r.n) : ''].filter(Boolean).join(' ')], s: r.s });
    });

    const office = d.office || [];
    office.forEach(([f, who, from, seen, s, head], n) => put({ id: `f${n}`, sec: 'vlast', rank: head ? 10 : 27 + n * 9, label: `${f}: ${who}`, b: `${f}: ${who}`,
      p: [`Упис од ${dayIn(from)}, без уписаног краја. Регистар прочитан ${day(seen)}`], s }));

    /* Not known yet: the gap of a case and the body that keeps the paper; then what the files themselves leave open. */
    const asks = [];
    const depth = Math.max(0, ...mine.map((c) => (c.q || []).length));
    for (let k = 0; k < depth; k += 1) for (const c of mine) if ((c.q || [])[k]) asks.push([c, c.q[k]]);
    asks.slice(0, 9).forEach(([c, q], n) => put({ id: `q${n}`, sec: 'ne', rank: n < 1 ? 11 : n < 2 ? 17 : 24 + n * 7, label: `Не знамо: ${q[0]}`, b: end(q[0]), p: [end(q[3])], of: [`p${mine.indexOf(c)}`, `Предмет: ${end(c.t)}`], ask: `Кога питаш: ${q[1]}. За период: ${end(q[2])}`, s: q[5] }));
    const base = asks.length ? 40 : 11, body = d.o;
    if (body && g) put({ id: 'n1', sec: 'ne', rank: base, label: 'Не знамо: конкурси за медије после последње године', b: `Ко је добио новац на конкурсима за медије после ${g.y[g.y.length - 1][0]}?`, p: [`Датотека из које читамо за ово место стаје са ${g.y[g.y.length - 1][0]}. годином.`], ask: `Кога питаш: ${body}. Тражи: одлуке о расподели средстава за године које недостају.`, s: g.s });
    if (body && !g) put({ id: 'n1', sec: 'ne', rank: base, label: 'Не знамо: конкурси за медије', b: 'Да ли је место делило новац медијима на конкурсима?', p: ['У датотеци о суфинансирању медијских садржаја нисмо нашли ред за ово место.'], ask: `Кога питаш: ${body}. Тражи: одлуке о расподели средстава на конкурсима за медије.`, s: [file()] });
    if (audit && audit.c.some(([k]) => /^(?:Није|Делимично)/.test(k))) put({ id: 'n2', sec: 'ne', rank: base + 2, label: 'Не знамо: препоруке ревизора', b: 'Шта је урађено са препорукама које нису спроведене?', p: [`Регистар показује стање на ${day(audit.d)}`], ask: `Кога питаш: ${body || 'Државна ревизорска институција'}. Тражи: одазивни извештај послат ревизорима.`, s: audit.s });
    if (body && !(d.deals || []).some((r) => r.own)) put({ id: 'n3', sec: 'ne', rank: base + 5, label: 'Не знамо: уговори о набавкама', b: 'Са ким је место уговорило набавке и по којој цени?', p: ['У овом издању нема ниједног записа о набавци за коју је место наручилац.'], ask: `Кога питаш: ${body}. Тражи: списак закључених уговора о набавкама, са добављачем и вредношћу.`, s: [self()] });
    const head = office.find((o) => o[5]);
    if (!head) put({ id: 'n4', sec: 'ne', rank: base + 3, label: 'Не знамо: ко је на челу', b: 'Ко је данас на челу?', p: ['Нисмо нашли упис из регистра функционера који је без краја, а млађи је од јуна 2020.'],
      ask: `Кога питаш: ${body || 'Министарство државне управе и локалне самоуправе'}. Тражи: акт о избору или именовању.`, s: [self()] });
    if (!body) put({ id: 'n5', sec: 'ne', rank: base + 1, label: 'Не знамо: ревизије', b: 'Да ли је трошење јавног новца у овом месту проверено?', p: ['У регистру препорука за 2024. нисмо нашли ред за ово место.'], ask: 'Кога питаш: Државна ревизорска институција. Тражи: списак ревизија које се односе на ово место.', s: [self()] });

    /* How little there is, said plainly. */
    const have = [];
    if (g) have.push('доделе на конкурсима за медије'); if (audit) have.push('препоруке ревизора'); if (office.length) have.push('имена из регистра функционера'); if ((d.deals || []).length) have.push('записи о набавкама');
    if (!mine.length) put({ id: 'malo', sec: 'malo', rank: have.length ? 16 : 2, label: 'Колико је забележено', h: have.length ? 'Ниједан предмет о овом месту' : 'О овом месту скоро ништа није забележено',
      p: [`У издању од ${day(d.e)} нема предмета који је везан баш за ово место.${have.length ? ` Има: ${have.join(', ')}.` : ' Нема ни података о конкурсима за медије, ни препорука ревизора, ни уписа о томе ко је данас на функцији.'}`,
        'То не значи да се ништа није десило. Значи само да у Досијеу нема записа са извором. Документ који ти добијеш може да буде први.'], s: [self()] });

    /* Room left: how to read the sheet, a request to cut out, the rest of the law. */
    put({ id: 'faze', sec: 'faze', rank: 70, label: 'Како да читаш овај лист', p: ['Број у загради води до извора на дну. Датум уз сваки запис каже на који дан важи.',
      ...(mine.length || near.length ? ['Фаза каже докле је стигао поступак: пријава, истрага, оптужни акт, суђење, пресуда. Пресуда је коначна тек кад је правоснажна.'] : []),
      ...(g || audit ? ['Доделе, уговори и препоруке ревизора су различите врсте записа. Зато стоје одвојено и не сабирају се.'] : [])], s: [self()] });
    put({ id: 'zahtev', sec: 'zahtev', rank: 72, label: 'Захтев који може да се исече', form: body || '', p: [], s: [law()] });
    put({ id: 'jos1', sec: 'jos', rank: 74, label: 'Још о захтеву: хитни случајеви', p: [meta.law['info-48']], s: [law()] });
    put({ id: 'jos2', sec: 'jos', rank: 75, label: 'Још о захтеву: колико чека жалба', p: [meta.law['info-pov']], s: [law()] });

    let list = quiet ? out.filter((it) => !barred(textOf(it), tisina)) : out;
    list = list.map((it, n) => [it, n]).sort((a, b) => a[0].rank - b[0].rank || a[1] - b[1]).map((x) => x[0]);
    /* The lead: a case with an open proceeding, else any case with a proceeding, else numbers with a source, else how little there is. */
    const lead = list.find((it) => it.sec === 'pred' && it.person) || list.find((it) => it.id === 'rev') || list.find((it) => it.id === 'kon') || list.find((it) => it.sec === 'pred') || list.find((it) => it.id === 'malo')
      || list.find((it) => it.sec === 'ne') || list[0];
    const placed = [lead, ...list.filter((it) => it !== lead)];
    return { d, meta, S, lead, items: placed, law: law(), quiet };
  }

  /* The sheet for a chosen set of items: sections in fixed order, sources numbered in reading order, no unused source. */
  function sheet(issue, ids) {
    const on = new Set(ids), chosen = issue.items.filter((it) => on.has(it.id)), { d, meta } = issue;
    const lead = chosen[0] || null, order = [], ref = (list) => list.map((n) => { let at = order.indexOf(n); if (at < 0) at = order.push(n) - 1; return at + 1; });
    const draw = (it) => ({ ...it, p: it.of && !on.has(it.of[0]) ? [`${it.p[0]} ${it.of[1]}`] : it.p, refs: ref(it.s) });      // the case is named when it is not on the sheet itself
    const first = lead && draw(lead);
    const sections = ORDER.map((key) => [key, chosen.filter((it) => it !== lead && it.sec === key)]).filter((x) => x[1].length)
      .map(([key, list]) => ({ key, title: key === 'near' ? `Предмети: ${d.p}` : SECTIONS[key], items: list.map(draw) }));
    const steps = [['Питај писмено', `${meta.law['info-sadrzaj']} ${meta.law['info-15']}`], ['Ако ћуте или одбију', meta.law['info-zalba']],
      ['Прошири даље', 'Скенирај код. На страни су везе ка изворима и готови захтеви. Окачи лист где га виде и они који нису на интернету.']];
    const law = ref([issue.law]);
    return { place: d.n, kind: d.k, parent: d.p || '', edition: day(d.e), lead: first, sections, steps, law, url: d.q, presumption: chosen.some((it) => it.person) ? PRESUMPTION : '',
      sources: order.map((n, i) => { const [who, when, read] = issue.S[n]; return [i + 1, `${who}, ${read ? 'прочитано ' : ''}${day(when)}`]; }) };
  }

  /* Which items stay: rank order while they fit, then smaller ones that still find room. `fits(ids)` measures the real page. */
  function fit(issue, off, fits) {
    const pool = issue.items.filter((it) => !off.has(it.id));
    let ids = [], misses = 0;
    for (const it of pool) {
      if (misses >= 7) break;
      if (fits([...ids, it.id])) { ids.push(it.id); } else misses += 1;
    }
    return ids;
  }

  /* ---- soft hyphens, so that a narrow column of Serbian has no holes ---- */
  const VOWEL = /[аеиоуaeiou]/i;
  function hyphens(text) {
    return text.replace(/\p{L}{7,}/gu, (w) => {
      if (w === w.toUpperCase() && w.length < 14) return w;
      const units = w.match(/lj|nj|dž|./giu);
      let out = '';
      for (let i = 0; i < units.length; i += 1) {
        out += units[i];
        const left = i + 1, right = units.length - left;
        if (left >= 2 && right >= 3 && !VOWEL.test(units[i + 1]) && VOWEL.test(units[i + 2] || '') && (VOWEL.test(units[i]) || (left >= 3 && VOWEL.test(units[i - 1])))) out += '\u00ad';
      }
      return out;
    });
  }

  /* ---- QR code: bytes, error correction M, versions 1 to 10. Own code after ISO/IEC 18004; no library. ---- */
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5], TOTAL = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i += 1) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  function remainder(data, n) {
    let g = [1];
    for (let i = 0; i < n; i += 1) { const next = Array(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; }
    const r = [...data, ...Array(n).fill(0)];
    for (let i = 0; i < data.length; i += 1) if (r[i]) { const f = r[i]; g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); }
    return r.slice(data.length);
  }
  const alignment = (v) => (v === 1 ? [] : v < 7 ? [6, 4 * v + 10] : [6, 2 * v + 8, 4 * v + 10]);
  const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2,
    (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
  function qr(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1;
    while (v <= 10 && bytes.length + (v < 10 ? 2 : 3) > TOTAL[v] - EC[v] * BLOCKS[v]) v += 1;
    if (v > 10) throw new Error('QR: address too long');
    const room = TOTAL[v] - EC[v] * BLOCKS[v], bits = [];
    const push = (value, n) => { for (let i = n - 1; i >= 0; i -= 1) bits.push((value >> i) & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => push(b, 8));
    push(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let i = 0; data.length < room; i += 1) data.push(i % 2 ? 0x11 : 0xec);
    const small = BLOCKS[v] - (room % BLOCKS[v]), size = Math.floor(room / BLOCKS[v]), parts = [];
    for (let i = 0, at = 0; i < BLOCKS[v]; i += 1) { const n = size + (i >= small ? 1 : 0); const part = data.slice(at, at + n); at += n; parts.push([part, remainder(part, EC[v])]); }
    const words = [];
    for (let i = 0; i <= size; i += 1) parts.forEach((p) => { if (i < p[0].length) words.push(p[0][i]); });
    for (let i = 0; i < EC[v]; i += 1) parts.forEach((p) => words.push(p[1][i]));

    const N = v * 4 + 17, m = Array.from({ length: N }, () => Array(N).fill(0)), fixed = m.map((r) => r.map(() => false));
    const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < N && c < N) { m[r][c] = on ? 1 : 0; fixed[r][c] = true; } };
    for (let i = 0; i < N; i += 1) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [r, c] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let y = -4; y <= 4; y += 1) for (let x = -4; x <= 4; x += 1) { const k = Math.max(Math.abs(x), Math.abs(y)); set(r + y, c + x, k !== 2 && k !== 4); }
    const spots = alignment(v);
    for (const r of spots) for (const c of spots) if (!((r === 6 && (c === 6 || c === N - 7)) || (r === N - 7 && c === 6))) for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) set(r + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    const format = (mask) => {
      let rem = mask; for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >> 9) * 0x537);     // level M is 00
      const f = ((mask << 10) | rem) ^ 0x5412, bit = (i) => (f >> i) & 1;
      for (let i = 0; i <= 5; i += 1) set(i, 8, bit(i));
      set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8));
      for (let i = 9; i < 15; i += 1) set(8, 14 - i, bit(i));
      for (let i = 0; i < 8; i += 1) set(8, N - 1 - i, bit(i));
      for (let i = 8; i < 15; i += 1) set(N - 15 + i, 8, bit(i));
      set(N - 8, 8, 1);
    };
    format(0);
    if (v >= 7) { let rem = v; for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25); const f = (v << 12) | rem; for (let i = 0; i < 18; i += 1) { const a = N - 11 + (i % 3), b = Math.floor(i / 3); set(b, a, (f >> i) & 1); set(a, b, (f >> i) & 1); } }
    let at = 0;
    for (let right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < N; i += 1) for (let j = 0; j < 2; j += 1) {
        const c = right - j, r = ((right + 1) & 2) === 0 ? N - 1 - i : i;
        if (!fixed[r][c]) { m[r][c] = at < words.length * 8 ? (words[at >> 3] >> (7 - (at & 7))) & 1 : 0; at += 1; }
      }
    }
    const masked = (k) => { format(k); return m.map((row, r) => row.map((x, c) => (fixed[r][c] ? x : x ^ (MASKS[k](r, c) === 0 ? 1 : 0)))); };
    let best = null, least = Infinity;
    for (let k = 0; k < 8; k += 1) { const p = masked(k), n = penalty(p); if (n < least) { least = n; best = p; } }
    return best;
  }
  function penalty(p) {
    const N = p.length; let score = 0, dark = 0;
    const lines = [...p, ...p.map((_, c) => p.map((r) => r[c]))];
    for (const l of lines) {
      let run = 1;
      for (let i = 1; i <= N; i += 1) if (i < N && l[i] === l[i - 1]) run += 1; else { if (run >= 5) score += run - 2; run = 1; }
      const s = l.join(''); for (let i = 0; i + 11 <= N; i += 1) { const w = s.substr(i, 11); if (w === '10111010000' || w === '00001011101') score += 40; }
    }
    for (let r = 0; r < N; r += 1) for (let c = 0; c < N; c += 1) { dark += p[r][c]; if (r && c && p[r][c] === p[r - 1][c] && p[r][c] === p[r][c - 1] && p[r][c] === p[r - 1][c - 1]) score += 3; }
    return score + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
  }

  /* ---- finding a place ---- */
  const fold = (t) => String(t || '').toLowerCase().replace(/[а-џђјљњћ]/g, (c) => ({ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' }[c] || c)).replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function find(places, text) {
    const q = fold(text);
    if (!q) return places;
    const at = (p) => { const n = fold(p[1]); return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(` ${q}`) ? 2 : fold(p[4]).startsWith(q) ? 3 : 9; };
    return places.map((p) => [at(p), p]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  const resolve = (meta, value) => { const v = String(value || '').toLowerCase(), old = meta.old[v] || v; return meta.places.find((p) => p[0] === old || p[3] === old) || null; };

  return { items, sheet, fit, qr, hyphens, find, fold, resolve, day, num, short, plural, barred, textOf, SECTIONS, PRESUMPTION, OPEN };
});
