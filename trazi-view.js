/* Затражи документ: претрага питања и састављање писма. Све ради у прегледачу; ништа се не шаље,
   не чува и не уписује у адресу осим ознаке захтева (z) или предмета (predmet). „Рентген установе" отвара
   ову страну са врстом документа (dokument), називом установе (telo) и годином (od). Списак послатих
   захтева, који читалац сам чува, ради у trazi-moji.js.
   Правни основ текстова: docs/metod/zatrazi-dokument.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_TRAZI_VIEW = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PAGE = 20;
  const LAW = 'Закона о слободном приступу информацијама од јавног значаја („Службени гласник РС“, бр. 120/2004, 54/2007, 104/2009, 36/2010 и 105/2021)';
  const NOTES = {
    k: 'Поступак можда још траје. Орган може да ускрати податке ако би њихово објављивање омело кривични поступак или суђење (члан 9). Зато се траже датуми, врста и статус одлука, а не докази.',
    t: 'Део података може да буде означен као тајна због одбране или безбедности. Орган мора да образложи зашто тајност и даље важи и да достави остатак (чланови 9, 12 и 16).',
    p: 'Орган може да се позове на пословну тајну. Мора да образложи које би теже последице објављивање изазвало и зашто претежу над интересом јавности (чланови 9 и 16).',
    r: 'Орган може да се позове на пореску тајну, као на тајну прописану законом. Мора да образложи одлуку и да достави остатак (чланови 9, 12 и 16).',
    l: 'Орган може да прекрије имена и друге личне податке приватних лица (члан 14). Захтев их не тражи.',
    j: 'Документ је можда већ објављен. Тада орган може само да наведе где и када (члан 10).',
    z: 'Ако је информација значајна за заштиту здравља становништва и животне средине, рок је 48 сати (члан 16). Писмо то наводи. Копије тада не би требало да се наплате (члан 17).'
  };
  const LETTERS = {
    zalba: [['cutanje', 'орган није одговорио у року'], ['odbijanje', 'орган је одбио или одбацио захтев'], ['delimicno', 'одговор је непотпун']],
    spor: [['naknadni', 'орган није одговорио у року: накнадни захтев'], ['tuzba-cutanje', 'орган ћути и после накнадног захтева: тужба'], ['tuzba-odluka', 'орган је одбио или одбацио захтев: тужба']]
  };
  const REMEDY = {
    zalba: 'Против одлуке овог органа жалба се подноси Поверенику за информације од јавног значаја и заштиту података о личности, у року од 15 дана од пријема одлуке. Кад орган не одговори, жалба може да се поднесе чим истекне рок за одговор, а најкасније годину дана после тога.',
    spor: 'Против одлуке овог органа нема жалбе Поверенику. Подноси се тужба Управном суду у року од 30 дана од пријема одлуке. Кад орган не одговори у року, прво му се шаље накнадни захтев. Ако не одлучи ни у наредних 7 дана, може да се поднесе тужба.'
  };

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeHref = (v) => (/^https?:\/\/[^\s"'<>]+$/.test(String(v || '')) ? String(v) : '');
  const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
  /* One form for Cyrillic, Latin and Latin without diacritics. */
  const fold = (text) => String(text || '').toLowerCase().replace(/đ/g, 'dj').replace(/[а-џ]/g, (c) => (c in CYR ? CYR[c] : c))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : (a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many); };

  /* Calendar dates only, computed in UTC so that no time zone or clock change shifts a day. */
  function parseDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return new Date(t).toISOString().slice(0, 10) === m[0] ? t : null;
  }
  function addDays(iso, days) {
    const t = parseDay(iso);
    return t === null ? '' : new Date(t + days * 86400000).toISOString().slice(0, 10);
  }
  const srDate = (iso) => (parseDay(iso) === null ? '' : `${+iso.slice(8)}. ${+iso.slice(5, 7)}. ${iso.slice(0, 4)}.`);

  function foldLine(line) {
    const size = (s) => unescape(encodeURIComponent(s)).length;
    const out = [];
    let cur = '';
    for (const ch of line) {
      if (size(cur + ch) > (out.length ? 74 : 75)) { out.push(cur); cur = ch; } else cur += ch;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  /* All-day events on the last day of each deadline, with an alarm the day before. No personal data. */
  function calendar(events) {
    const text = (v) => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const day = (iso) => iso.replace(/-/g, '');
    const good = events.filter((e) => addDays(e.last, 0) && addDays(e.stamp, 0));
    if (!good.length) return '';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dosije//Zatrazi dokument//SR', 'CALSCALE:GREGORIAN',
      ...good.flatMap((e) => ['BEGIN:VEVENT', `UID:${e.id}-${day(e.last)}@dosije`, `DTSTAMP:${day(e.stamp)}T000000Z`, `DTSTART;VALUE=DATE:${day(e.last)}`,
        `DTEND;VALUE=DATE:${day(addDays(e.last, 1))}`, `SUMMARY:${text(e.summary)}`, `DESCRIPTION:${text(e.description)}`,
        'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(e.summary)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT']),
      'END:VCALENDAR', ''].map(foldLine).join('\r\n');
  }
  const ics = (o) => calendar([{ id: o.id, last: addDays(o.from, o.days), stamp: o.from, summary: o.summary, description: o.description }]);
  function rtf(text) {
    let body = '';
    const s = String(text);
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (s[i] === '\\' || s[i] === '{' || s[i] === '}') body += '\\' + s[i];
      else if (s[i] === '\n') body += '\\par\n';
      else if (c > 126) body += `\\u${c > 32767 ? c - 65536 : c}?`;
      else if (c >= 32) body += s[i];
    }
    return `{\\rtf1\\ansi\\ansicpg1251\\uc1\\deff0{\\fonttbl{\\f0\\froman\\fcharset204 Times New Roman;}}\\paperw11906\\paperh16838\\margl1418\\margr1418\\f0\\fs24\n${body}}`;
  }

  const askText = (data, row) => data.types[row.t].a.replace('{S}', () => row.s);
  const or = (v, fallback) => { const t = String(v || '').trim(); return t || `[${fallback}]`; };
  const stop = (v) => String(v).trim().replace(/[.;,\s]+$/, '') + '.';
  const dot = (v) => (/\.$/.test(v) ? v : v + '.');
  const cap = (v) => v.charAt(0).toUpperCase() + v.slice(1);
  function remedyOf(data, name) {
    const wanted = fold(name);
    if (!wanted) return '';
    const known = Object.values(data.bodies).find((b) => fold(b.n) === wanted);
    if (known) return known.r;
    return data.dispute.some((n) => wanted === fold(n) || wanted.startsWith(fold(n) + ' ')) ? 'spor' : '';
  }
  function signature(p) {
    return [`${or(p.place, 'место')}, ${srDate(p.date) || '[датум]'}`, '', 'Подносилац:', or(p.name, 'име и презиме'),
      or(p.address, 'адреса'), ...(String(p.contact || '').trim() ? [p.contact.trim()] : []), '', '____________________', '(потпис)'];
  }
  const WAYS = {
    eposta: 'Молим да ми копију доставите електронском поштом, у облику у ком је документ сачуван.',
    posta: 'Молим да ми копију доставите поштом на адресу наведену у потпису.',
    uvid: 'Молим да ми омогућите увид у документ и јавите ми место и време.'
  };
  function requestLetter(p) {
    return [or(p.body, 'назив органа'), '[адреса органа из Информатора о раду]', '', 'ЗАХТЕВ', 'за приступ информацији од јавног значаја', '',
      `На основу члана 15. ${LAW}, од наведеног органа тражим:`, '', cap(stop(or(p.ask, 'што прецизнији опис документа или податка'))), '',
      `Период: ${stop(or(p.period, 'без ограничења периода'))}`, '', WAYS[p.way] || WAYS.eposta, '',
      ...(p.health ? ['Информација је значајна за заштиту здравља становништва и животне средине. Зато молим да поступите у року од 48 сати од пријема захтева, у складу са чланом 16. Закона.', ''] : []),
      'Ако је део документа изузет од приступа, молим да доставите остатак, у складу са чланом 12. Закона, и да у одлуци наведете разлоге и правно средство.', '',
      'Ако орган не поседује тражени документ, молим да поступите у складу са чланом 19. Закона и обавестите ме код ког органа се, према вашем сазнању, налази.', '',
      ...(p.health ? [] : ['Молим да одговорите у року од 15 дана од пријема захтева, у складу са чланом 16. Закона.', '']), ...signature(p)].join('\n') + '\n';
  }
  function secondLetter(p, s) {
    const ask = stop(or(p.ask, 'опис тражене информације'));
    const body = or(p.body, 'назив органа');
    const sent = srDate(s.sent) || '[датум захтева]';
    const again = srDate(s.again) || '[датум накнадног захтева]';
    const got = srDate(s.got) || '[датум пријема одлуке]';
    const number = or(s.number, 'број одлуке');
    const why = String(s.why || '').trim();
    const period = `Период: ${stop(or(p.period, 'без ограничења периода'))}`;
    if (s.kind === 'naknadni') {
      return [body, '[адреса органа из Информатора о раду]', '', 'НАКНАДНИ ЗАХТЕВ', 'за одлучивање о захтеву за приступ информацији од јавног значаја', '',
        `Дана ${sent} поднет је захтев којим је тражено:`, '', cap(ask), period, '',
        'Орган није одлучио о захтеву у року из члана 16. Закона о слободном приступу информацијама од јавног значаја. На основу члана 19. став 2. Закона о управним споровима тражим да о захтеву одлучите у року од 7 дана од пријема овог дописа.', '',
        'Ако ни у том року не одлучите, поднећу тужбу Управном суду због ћутања управе.', '', 'Прилог: копија захтева са доказом о предаји.', '', ...signature(p)].join('\n') + '\n';
    }
    if (s.kind === 'tuzba-cutanje' || s.kind === 'tuzba-odluka') {
      const silent = s.kind === 'tuzba-cutanje';
      return ['УПРАВНИ СУД', 'Немањина 9, Београд', '', `Тужилац: ${or(p.name, 'име и презиме')}, ${or(p.address, 'адреса и место становања')}`, `Тужени орган: ${body}`, '', 'ТУЖБА',
        silent ? 'због ћутања управе' : `против одлуке ${body}, број ${number}`, '',
        `Дана ${sent} туженом органу поднет је захтев за приступ информацији од јавног значаја. Тражено је:`, '', cap(ask), period, '',
        ...(silent ? [`Орган није одлучио у законском року. Накнадни захтев поднет је ${dot(again)} Орган није одлучио ни у наредних 7 дана (члан 19. став 2. Закона о управним споровима).`]
          : [`Одлука број ${number} примљена је ${dot(got)} Њом је захтев одбијен или одбачен. Против те одлуке жалба није допуштена (члан 22. Закона о слободном приступу информацијама од јавног значаја). Тужба се подноси у року од 30 дана од пријема (члан 18. став 1. Закона о управним споровима).`]),
        '', 'Разлози тужбе:', why || (silent ? 'Орган је дужан да о захтеву одлучи у року из члана 16. Закона о слободном приступу информацијама од јавног значаја, а то није учинио.' : '[наведи зашто разлози органа нису тачни или нису довољни. Орган мора да образложи свако ограничење приступа.]'), '',
        silent ? 'Предлажем да суд уважи тужбу и наложи туженом органу да одлучи о захтеву.' : 'Предлажем да суд уважи тужбу, у целини поништи побијану одлуку и врати предмет органу на поновно одлучивање.', '',
        silent ? 'Прилози: копија захтева, копија накнадног захтева и докази о предаји оба поднеска.' : 'Прилози: побијана одлука у оригиналу или копији, копија захтева.',
        'Тужба и прилози достављају се и у по једном примерку за тужени орган и свако заинтересовано лице.', '', ...signature(p).map((l) => (l === 'Подносилац:' ? 'Тужилац:' : l))].join('\n') + '\n';
    }
    const refused = s.kind === 'odbijanje';
    const partial = s.kind === 'delimicno';
    return ['Повереник за информације од јавног значаја и заштиту података о личности', '[адреса са сајта poverenik.rs]', '', 'ЖАЛБА',
      refused ? `против одлуке органа ${body}, број ${number}` : (partial ? `због непотпуног одговора органа ${body}` : `због непоступања органа ${body} по захтеву`), '',
      `На основу члана 22. ${LAW} подносим жалбу.`, '', `Дана ${sent} органу је поднет захтев којим је тражено:`, '', cap(ask), period, '',
      refused ? `Одлука број ${number} примљена је ${dot(got)} Њом је захтев одбијен или одбачен. Жалба се подноси у року од 15 дана од пријема.`
        : (partial ? `Одговор органа примљен је ${dot(got)} Њиме није достављено све што је тражено.` : 'Орган није одговорио у року прописаном чланом 16. Закона.'), '',
      'Разлози жалбе:', why || (refused ? '[наведи зашто разлози органа нису тачни или нису довољни. Орган мора да образложи свако ограничење приступа.]'
        : (partial ? '[наведи шта није достављено]' : 'Орган је био дужан да у року достави информацију или донесе образложену одлуку, а то није учинио.')), '',
      'Предлажем да Повереник уважи жалбу и наложи органу да ми омогући приступ траженим информацијама.', '',
      refused ? 'Прилози: копија захтева са доказом о предаји и копија одлуке органа.' : (partial ? 'Прилози: копија захтева са доказом о предаји и копија одговора органа.' : 'Прилог: копија захтева са доказом о предаји.'), '',
      ...signature(p)].join('\n') + '\n';
  }

  function select(data, f) {
    const words = fold(f.q).split(' ').filter(Boolean);
    return data.rows.filter((r) => (!f.organ || r.b === f.organ) && (!f.vrsta || r.t === f.vrsta) && (!f.predmet || r.c === f.predmet)
      && (!f.tema || data.cases[r.c].k === f.tema)
      && (!words.length || (() => {
        if (!data.index) data.index = new Map();
        if (!data.index.has(r.i)) data.index.set(r.i, ` ${fold([data.bodies[r.b].n, data.cases[r.c].t, data.cases[r.c].k, data.types[r.t].n, r.h, r.s, r.r].join(' '))}`);
        const text = data.index.get(r.i);
        return words.every((w) => text.includes(' ' + w));
      })()));
  }
  function params(search) {
    const out = { z: '', predmet: '' };
    for (const part of String(search || '').replace(/^\?/, '').split('&')) {
      const [key, value = ''] = part.split('=');
      if (key in out) { try { const v = decodeURIComponent(value); if (/^[a-z0-9-]{1,120}$/.test(v)) out[key] = v; } catch (_) { /* ignored */ } }
    }
    return out;
  }
  /* The letters „Рентген установе" can open. The address names one of these and the body; it never brings the text itself. */
  const BODY_DOCS = {
    resenja: ['Решења о именовању и разрешењу руководилаца', 'копије свих решења о именовању, постављењу и разрешењу руководиоца и вршиоца дужности руководиоца, са предлозима на основу којих су донета'],
    konkurs: ['Конкурс за руководиоца', 'копију одлуке о расписивању јавног конкурса за руководиоца, јавног огласа и акта којим је конкурс завршен. Ако конкурс није расписан, молим за податак о томе и за акт у коме је наведен разлог, ако такав акт постоји'],
    ovlascenje: ['Ко је заступао установу', 'копију одлуке, решења или овлашћења из ког се види ко је у наведеном периоду руководио установом, заступао је и потписивао њена акта'],
    odbor: ['Именовање одбора и накнаде', 'копије решења о именовању и разрешењу чланова управног, надзорног или школског одбора и податак о укупном износу накнада исплаћених за рад у сваком од ових одбора, по годинама'],
    izvestaj: ['Извештај о раду и финансијски извештај', 'копију усвојеног годишњег извештаја о раду и годишњег финансијског извештаја, са одлуком о њиховом усвајању']
  };
  function bodyParams(search) {
    const q = new URLSearchParams(String(search || '')), kind = q.get('dokument') || '', body = (q.get('telo') || '').trim(), from = q.get('od') || '';
    return Object.prototype.hasOwnProperty.call(BODY_DOCS, kind) && /^[^<>{}\p{C}]{3,160}$/u.test(body) ? { kind, body, from: /^20[0-3]\d$/.test(from) ? from : '' } : null;
  }
  const caseLink = (id) => `index.html#/slucaj/${encodeURIComponent(id)}`;
  function sourceLinks(data, row) {
    return row.x.map((id) => data.sources[id]).filter((s) => s && safeHref(s.u))
      .map((s) => `<a href="${esc(safeHref(s.u))}" rel="noopener">${esc(s.t || s.u)}</a>${s.p || s.d ? ` (${esc([s.p, s.d].filter(Boolean).join(', '))})` : ''}`).join('; ');
  }
  function listSourcePreview(data, row) {
    // Only already recorded source references; preview does not attest possession of the requested document.
    const ids = Array.isArray(row.x) ? [...new Set(row.x)].filter(id => {
      if (typeof id !== 'string' || !data.sources || !Object.hasOwn(data.sources, id)) return false;
      const s = data.sources[id];
      if (!s || typeof s.u !== 'string' || !safeHref(s.u) || s.u.includes('\\')) return false;
      try { const u = new URL(s.u); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password; }
      catch (_) { return false; }
    }) : [];
    const links = sourceLinks(data, { x: ids });
    return links ? `<details class="tz-list-sources"><summary>Извор који повезује орган са предметом</summary><p>${links}</p></details>` : '';
  }
  function item(data, row, active) {
    return `<li class="tz-item${active === row.i ? ' tz-on' : ''}"><h3>${esc(row.h)}</h3>`
      + `<p>${esc(row.r)}</p><p class="tz-meta"><span>${esc(data.bodies[row.b].n)}</span><span>${esc(data.types[row.t].n)}</span><span>${esc(row.p)}</span></p>`
      + `<p class="tz-muted">Предмет: <a href="${esc(caseLink(row.c))}">${esc(data.cases[row.c].t)}</a></p>`
      + listSourcePreview(data, row)
      + `<a class="tz-ask" href="trazi.html?z=${encodeURIComponent(row.i)}" data-z="${esc(row.i)}" aria-label="Затражи: ${esc(row.h)}">Затражи</a></li>`;
  }
  function about(data, row) {
    return `<dl class="tz-about"><dt>Предмет</dt><dd><a href="${esc(caseLink(row.c))}">${esc(data.cases[row.c].t)}</a></dd>`
      + `<dt>Шта није познато</dt><dd>${esc(data.cases[row.c].q)}</dd><dt>Зашто баш овај документ</dt><dd>${esc(row.r)}</dd>`
      + `<dt>Извор који повезује орган са предметом</dt><dd>${sourceLinks(data, row)}</dd>`
      + (row.w ? `<dt>Шта орган може да одговори</dt><dd><ul class="tz-warn">${[...row.w].map((c) => `<li>${esc(NOTES[c])}</li>`).join('')}</ul></dd>` : '')
      + `<dt>Стална адреса захтева</dt><dd><a href="trazi.html?z=${encodeURIComponent(row.i)}">trazi.html?z=${esc(row.i)}</a></dd></dl>`;
  }

  function mount(doc, data, win) {
    const $ = (id) => doc.getElementById(id);
    const on = (id, type, fn) => { const el = $(id); if (el) el.addEventListener(type, fn); };
    const val = (id) => { const el = $(id); return el ? String(el.value || '') : ''; };
    const put = (id, v) => { const el = $(id); if (el) el.value = v; };
    const text = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    const html = (id, v) => { const el = $(id); if (el) el.innerHTML = v; };
    const hide = (id, v) => { const el = $(id); if (el) el.hidden = v; };
    if (!data || !Array.isArray(data.rows) || !data.rows.length) { text('tz-count', 'Питања тренутно нису доступна. Покушај касније.'); return null; }
    const byId = new Map(data.rows.map((r) => [r.i, r]));
    const state = { row: null, n: PAGE, dirty: false, dirty2: false, open: false };

    const option = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    const fill = (id, first, pairs) => html(id, option('', first) + pairs.sort((a, b) => a[1].localeCompare(b[1], 'sr')).map(([v, t]) => option(v, t)).join(''));
    const count = {};
    data.rows.forEach((r) => { [`b:${r.b}`, `t:${r.t}`, `c:${r.c}`, `k:${data.cases[r.c].k}`].forEach((k) => { count[k] = (count[k] || 0) + 1; }); });
    fill('tz-organ', 'сви органи', Object.entries(data.bodies).map(([k, b]) => [k, `${b.n} (${count[`b:${k}`]})`]));
    fill('tz-vrsta', 'све врсте', Object.entries(data.types).filter(([k]) => count[`t:${k}`]).map(([k, t]) => [k, `${t.n} (${count[`t:${k}`]})`]));
    fill('tz-tema', 'све теме', [...new Set(Object.values(data.cases).map((c) => c.k))].map((k) => [k, `${k} (${count[`k:${k}`]})`]));
    fill('tz-predmet', 'сви предмети', Object.entries(data.cases).map(([k, c]) => [k, `${c.t} (${count[`c:${k}`]})`]));
    fill('tz-f-case', 'без предмета', [...Object.entries(data.cases).map(([k, c]) => [k, c.t]), ...Object.entries(data.other || {})]);
    html('tz-bodies', [...new Set([...Object.values(data.bodies).map((b) => b.n), ...data.dispute])].map((n) => `<option value="${esc(n)}"></option>`).join(''));

    const filters = () => ({ q: val('tz-q'), organ: val('tz-organ'), tema: val('tz-tema'), vrsta: val('tz-vrsta'), predmet: val('tz-predmet') });
    function list() {
      const rows = select(data, filters());
      const cases = new Set(rows.map((r) => r.c)).size;
      text('tz-count', rows.length ? `${rows.length} ${plural(rows.length, 'документ', 'документа', 'докумената')} у ${cases} ${plural(cases, 'предмету', 'предмета', 'предмета')}`
        : 'Нема готовог захтева за ове услове. Промени филтере или напиши свој захтев.');
      html('lista', rows.slice(0, state.n).map((r) => item(data, r, state.row && state.row.i)).join(''));
      hide('tz-more', rows.length <= state.n);
    }
    function address(query) {
      try { if (win.history && win.history.replaceState) win.history.replaceState(null, '', query ? `?${query}` : win.location.pathname); } catch (_) { /* file:// */ }
    }
    const person = () => ({ body: val('tz-f-body'), ask: val('tz-f-ask'), period: val('tz-f-period'), name: val('tz-f-name'), address: val('tz-f-address'),
      contact: val('tz-f-contact'), place: val('tz-f-place'), date: val('tz-f-date'), way: val('tz-f-way'), health: Boolean(state.row && state.row.w.includes('z')) });
    const second = () => ({ kind: val('tz-s-kind'), sent: val('tz-s-sent'), number: val('tz-s-number'), got: val('tz-s-got'), again: val('tz-s-again'), why: val('tz-s-why') });
    const remedy = () => remedyOf(data, val('tz-f-body')) || val('tz-f-remedy') || 'zalba';
    let shownRemedy = '';
    function letters() {
      hide('tz-remedybox', !val('tz-f-body').trim() || Boolean(remedyOf(data, val('tz-f-body'))));
      const r = remedy();
      if (r !== shownRemedy) {
        html('tz-s-kind', LETTERS[r].map(([v, t]) => option(v, t)).join(''));
        put('tz-s-kind', LETTERS[r][0][0]);
        shownRemedy = r;
      }
      text('tz-remedy', REMEDY[r]);
      if (!state.dirty) put('tz-text', requestLetter(person()));
      if (!state.dirty2) put('tz-text2', secondLetter(person(), second()));
      hide('tz-edited', !state.dirty);
      hide('tz-edited2', !state.dirty2);
      const sent = val('tz-sent');
      const last = addDays(sent, 15);
      text('tz-deadline', last ? `Рок од 15 дана истиче ${srDate(last)} Ако орган јави да му треба више времена, крајњи рок је ${srDate(addDays(sent, 40))}` : 'Унеси дан пријема да видиш када рок истиче.');
      const s = second();
      const days = s.kind === 'odbijanje' ? 15 : (s.kind === 'tuzba-odluka' ? 30 : 0);
      const end = days ? addDays(s.got, days) : (s.kind === 'tuzba-cutanje' ? addDays(s.again, 7) : '');
      text('tz-s-deadline', !end ? '' : (days ? `Последњи дан за ово писмо: ${srDate(end)}` : `Ако је орган накнадни захтев примио тог дана, 7 дана истиче ${srDate(end)} Тужба може да се поднесе после тога.`));
    }
    function open(row, focus) {
      state.row = row;
      state.open = true;
      state.dirty = state.dirty2 = false;
      hide('pismo', false);
      hide('tz-freebox', Boolean(row));
      text('tz-title', row ? row.h : 'Свој захтев');
      html('tz-about', row ? about(data, row) : '<p>Опиши један документ или податак који орган има. Наведи назив, датум и број ако их знаш. Не тражи мишљења, објашњења ни приватне податке других људи.</p>');
      put('tz-f-body', row ? data.bodies[row.b].n : '');
      put('tz-f-ask', row ? askText(data, row) : '');
      put('tz-f-period', row ? row.p : 'без ограничења периода');
      text('tz-done', '');
      text('tz-done2', '');
      letters();
      list();
      if (focus) { const el = $('pismo'); if (el) { if (el.focus) el.focus({ preventScroll: true }); if (el.scrollIntoView) el.scrollIntoView({ block: 'start' }); } }
    }
    function free(caseId) {
      open(null, true);
      const known = data.cases[caseId];
      const title = known ? known.t : (data.other || {})[caseId];
      if (!title) return;
      put('tz-f-case', caseId);
      html('tz-about', `<dl class="tz-about"><dt>Предмет</dt><dd><a href="${esc(caseLink(caseId))}">${esc(title)}</a></dd>${known ? `<dt>Шта није познато</dt><dd>${esc(known.q)}</dd>` : ''}</dl>`);
    }

    const save = (name, type, body) => {
      const url = win.URL.createObjectURL(new win.Blob([body], { type }));
      const a = doc.createElement('a');
      a.href = url;
      a.download = name;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
    };
    async function act(what, which) {
      const area = $(which === '2' ? 'tz-text2' : 'tz-text');
      const done = which === '2' ? 'tz-done2' : 'tz-done';
      if (!area) return;
      const body = String(area.value || '');
      const name = `${which === '2' ? val('tz-s-kind') || 'drugo-pismo' : 'zahtev'}-${state.row ? state.row.i : 'slobodan'}`;
      try {
        if (what === 'copy') {
          if (win.navigator && win.navigator.clipboard) await win.navigator.clipboard.writeText(body);
          else { area.focus(); area.select(); if (!doc.execCommand('copy')) throw new Error('copy'); }
          text(done, 'Текст је копиран.');
        } else if (what === 'print') {
          text('tz-print', body);
          win.print();
        } else if (what === 'txt') {
          save(`${name}.txt`, 'text/plain;charset=utf-8', '\ufeff' + body.replace(/\n/g, '\r\n'));
          text(done, 'Датотека је преузета.');
        } else if (what === 'rtf') {
          save(`${name}.rtf`, 'application/rtf', rtf(body));
          text(done, 'Датотека је преузета.');
        }
      } catch (_) {
        text(done, 'Није успело. Означи текст и копирај га ручно.');
      }
    }

    ['tz-q', 'tz-organ', 'tz-tema', 'tz-vrsta', 'tz-predmet'].forEach((id) => on(id, id === 'tz-q' ? 'input' : 'change', () => {
      state.n = PAGE;
      if (id === 'tz-predmet') address(val(id) ? `predmet=${encodeURIComponent(val(id))}` : '');
      list();
    }));
    on('tz-reset', 'click', () => { ['tz-q', 'tz-organ', 'tz-tema', 'tz-vrsta', 'tz-predmet'].forEach((id) => put(id, '')); state.n = PAGE; address(''); list(); });
    on('tz-more', 'click', () => {
      const first = state.n; state.n += PAGE; list();
      const heading = $('lista').querySelectorAll('.tz-item > h3')[first];
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus(); }
    });
    on('tz-free', 'click', () => { const id = val('tz-predmet'); address(id ? `predmet=${encodeURIComponent(id)}` : ''); free(id); });
    on('tz-f-case', 'change', () => { const kept = person(); free(val('tz-f-case')); put('tz-f-body', kept.body); put('tz-f-ask', kept.ask); put('tz-f-period', kept.period); letters(); });
    on('lista', 'click', (event) => {
      const link = event.target && event.target.closest ? event.target.closest('[data-z]') : null;
      const row = link && byId.get(link.getAttribute('data-z'));
      if (!row || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      address(`z=${encodeURIComponent(row.i)}`);
      open(row, true);
    });
    ['tz-f-body', 'tz-f-ask', 'tz-f-period', 'tz-f-name', 'tz-f-address', 'tz-f-contact', 'tz-f-place', 'tz-s-number', 'tz-s-why'].forEach((id) => on(id, 'input', letters));
    ['tz-f-date', 'tz-f-way', 'tz-f-remedy', 'tz-s-kind', 'tz-s-sent', 'tz-s-got', 'tz-s-again', 'tz-sent'].forEach((id) => on(id, 'change', () => {
      if (id === 'tz-sent' && !val('tz-s-sent')) put('tz-s-sent', val('tz-sent'));
      letters();
    }));
    on('tz-text', 'input', () => { state.dirty = true; hide('tz-edited', false); });
    on('tz-text2', 'input', () => { state.dirty2 = true; hide('tz-edited2', false); });
    on('tz-restore', 'click', () => { state.dirty = false; letters(); });
    on('tz-restore2', 'click', () => { state.dirty2 = false; letters(); });
    on('pismo', 'click', (event) => {
      const button = event.target && event.target.closest ? event.target.closest('[data-do]') : null;
      const group = button && button.closest('[data-letter]');
      if (group) act(button.getAttribute('data-do'), group.getAttribute('data-letter'));
    });
    on('tz-ics', 'click', () => {
      const from = val('tz-sent');
      const id = state.row ? state.row.i : 'slobodan-zahtev';
      const file = ics({ id, from, days: 15, summary: 'Истиче рок за одговор на захтев за информације',
        description: `Орган: ${val('tz-f-body') || 'није уписан'}\nЗахтев примљен: ${srDate(from)}\nРок од 15 дана из члана 16. Закона о слободном приступу информацијама од јавног значаја.` });
      if (!file) { text('tz-deadline', 'Прво унеси дан када је орган примио захтев.'); return; }
      save(`rok-${id}.ics`, 'text/calendar;charset=utf-8', file);
    });

    const now = new Date();
    put('tz-f-date', `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
    const start = params((win.location && win.location.search) || (win.DOSIJE_PREDAJA ? win.DOSIJE_PREDAJA('trazi.html') : ''));
    if (start.predmet && data.cases[start.predmet]) put('tz-predmet', start.predmet);
    list();
    const wanted = bodyParams(win.location && win.location.search);
    if (wanted) {
      open(null, true);
      text('tz-title', BODY_DOCS[wanted.kind][0]);
      put('tz-f-body', wanted.body);
      put('tz-f-ask', BODY_DOCS[wanted.kind][1]);
      put('tz-f-period', wanted.from ? `од 1. јануара ${wanted.from}. до дана одговора` : 'без ограничења периода');
      letters();
      text('tz-count', 'Захтев је попуњен називом установе. Провери га, додај своје податке и пошаљи.');
    } else if (start.z && byId.has(start.z)) open(byId.get(start.z), true);
    else if (start.z) text('tz-count', 'Тај захтев више није у списку. Потражи слично питање.');
    else if (start.predmet && (data.other || {})[start.predmet]) {
      free(start.predmet);
      text('tz-count', 'За овај предмет нема готовог захтева. Испод можеш да напишеш свој.');
    } else if (start.predmet && !data.cases[start.predmet]) text('tz-count', 'Тај предмет није у списку. Испод су сва питања.');
    return { state, letters, open, free, act, save, person, remedy };
  }

  return { mount, select, params, bodyParams, BODY_DOCS, fold, plural, esc, addDays, srDate, ics, calendar, rtf, requestLetter, secondLetter, remedyOf, askText, about, item, LETTERS, REMEDY, NOTES };
});
