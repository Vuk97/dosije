/* „Скенер": the page. It opens the file, calls the readers of PDF and pictures only when they are needed, and draws
   what skener-engine.js found. The document lives in memory: it is never stored, sent or written into an address. */
(function (root, make) {
  const node = typeof module === 'object' && module.exports;
  const api = node ? make(require('./skener-engine.js'), require('./vlast-engine.js'), require('./rentgen-engine.js')) : make(root.SkenerEngine, root.VlastEngine, root.RentgenEngine);
  if (node) module.exports = api;
  else api.mount(root);
}(typeof self === 'undefined' ? this : self, (E, V, R) => {
  'use strict';
  const HAND = 'dosije.predaja.v1', MAX_FILE = 80e6, MAX_PAGES = 400, MAX_SCANS = 40, SURE = 75, READ = 55;
  const SIZE = {prvo: 'око 3 MB', drugo: 'још око 2 MB'};
  const EXAMPLE = `УГОВОР О ИЗВОЂЕЊУ РАДОВА (измишљен пример)

Закључен дана 12. марта 2026. године у Измишљеву између:
1. Општина Измишљево, матични број 20884568, кога заступа начелник управе Петар Пробић (у даљем тексту: Наручилац), и
2. „Пробна градња“ д.о.о. Измишљево, матични број: 20991232, кога заступа директор Јована Узорковић, ЈМБГ 0101990710005 (у даљем тексту: Извођач).

Уговорне стране су на основу члана 112. став 1. Закона о јавним набавкама и Одлуке о додели уговора број 404-512/26 од 25. марта 2026. године закључиле овај уговор.

Члан 1. Предмет уговора је поправка крова школе. Процењена вредност набавке је 4.000.000,00 динара без ПДВ-а. Примљена је једна понуда.

Члан 2. Уговорена вредност износи 4.500.000,00 динара без ПДВ-а, односно 5.670.000,00 динара са ПДВ-ом.

Члан 3. Извођач ће радове завршити у року од 60 дана од дана потписивања уговора.`;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const dot = (v) => (/[.!?…]$/.test(v) ? v : `${v}.`);
  const site = (k, id) => `index.html#/${{a: 'osoba', o: 'subjekt', p: 'slucaj', m: 'opstina'}[k]}/${encodeURIComponent(id)}`;
  const HOW = {potpis: 'датум потписа', zaglavlje: 'датум са документа', red: 'датум са почетка или краја', poslednji: 'најкаснији датум у тексту', danas: 'у документу нема датума, узет је данашњи', izabran: 'датум си изабрао сам'};
  const out = 'target="_blank" rel="noopener noreferrer"';

  // ---------- drawing ----------
  function draw(s, S, text, law) {
    const at = (x) => { const e = E.excerpt(text, x); return `<div class="sc-at"><button type="button" data-mesto="${x.from}" aria-label="Покажи место у документу, страна ${s.doc.pageOf(x.from)}">стр. ${s.doc.pageOf(x.from)}</button><q translate="no">${esc(e.before)}<mark>${esc(e.hit)}</mark>${esc(e.after)}</q></div>`; };
    const small = (x) => `<button type="button" data-mesto="${x.from}" aria-label="Покажи место у документу, страна ${x.page}">стр. ${x.page}</button>`;
    const cite = (ids, limit = 3) => { const rows = [...new Set(ids || [])].map((i) => S.record.s[i]).filter((x) => x && /^https?:\/\/[^\s"'<>]+$/.test(x[3])).slice(0, limit); return rows.length ? `<p class="sc-src">Извор: ${rows.map((x) => `<a href="${esc(x[3])}" ${out} title="${esc(x[0])}">${esc(x[1] || 'извор')}${x[2] ? `, ${V.srDate(x[2])}` : ''}</a>`).join('; ')}</p>` : ''; };
    const hand = (page, query, label) => `<a class="sc-link" href="${page}" target="_blank" rel="opener" data-predaj="${esc(query)}">${label}</a>`;
    const html = [], h = s.doc.hidden, secret = h.jmbg + h.racun + h.isprava;

    const counts = [[s.checks.length, 'питање', 'питања', 'питања'], [s.matches.length, 'поклапање са записом', 'поклапања са записом', 'поклапања са записом']].filter((x) => x[0]).map(([n, ...w]) => `${n} ${plural(n, ...w)}`);
    html.push(`<div class="sc-top"><p class="sc-kicker">Документ</p><h2>${esc(s.kind.name)}${s.kind.id && !s.kind.sure ? ' (процена)' : ''}</h2>
      <p class="sc-sum">${s.doc.pages.length} ${plural(s.doc.pages.length, 'страна', 'стране', 'страна')}. ${counts.length ? `Нађено: ${counts.join(', ')}.` : 'Без питања и без поклапања са записом.'}</p>
      ${s.doc.ocr ? `<p>Текст је прочитан са слике. Процењена поузданост је ${s.conf}%. ${s.trust ? 'Цифре упореди са папиром пре него што нешто закључиш.' : '<b>Слика није довољно јасна, па провере нису рађене.</b> Сликај папир поново: равно, одозго, уз дневно светло.'}</p>` : ''}
      ${s.doc.cut ? '<p>Документ је веома дугачак. Прочитан је само његов почетак.</p>' : ''}${s.left ? `<p>${s.left} ${plural(s.left, 'страна није прочитана', 'стране нису прочитане', 'страна није прочитано')}.</p>` : ''}
      <p><label for="sc-dan">Датум документа <input id="sc-dan" type="date" value="${s.day}" min="1990-01-01"></label> <span class="sc-muted">${HOW[s.how] || ''}. Функције људи се гледају на тај дан.</span></p>
      ${secret ? `<p><label><input id="sc-puno" type="checkbox"${text === s.doc.text ? '' : ' checked'}> Прикажи ЈМБГ, бројеве рачуна и личних исправа (${secret})</label></p>` : ''}</div>`);

    html.push(`<section aria-labelledby="sc-v"><h2 id="sc-v">Вреди проверити</h2><p class="sc-muted">Питања о рачуну и датумима, не оптужбе. Уз свако је рачун и обично објашњење.</p>${!s.trust ? '<p>Провере нису рађене, јер текст са слике није поуздано прочитан.</p>'
      : s.checks.length ? s.checks.map((c) => `<article class="sc-q"><h3>${esc(c.q)}</h3><p><b>Рачун:</b> ${esc(c.calc)}</p><p><b>Може бити обично:</b> ${esc(c.why)}</p>${cite(c.src)}${c.at.slice(0, 2).map(at).join('')}${c.at.length > 2 ? `<details><summary>Још места (${c.at.length - 2})</summary>${c.at.slice(2).map(at).join('')}</details>` : ''}</article>`).join('')
        : '<p>Ниједно правило није нашло питање. То не значи да је документ исправан, само да се оно што страна уме да провери слаже.</p>'}</section>`);

    const card = (m) => {
      const link = m.k === 'n' ? '' : m.k === 'f' ? '' : m.ids && m.ids.length > 1 ? '' : `<a class="sc-link" href="${site(m.k, m.id)}" ${out}>${{a: 'Отвори профил', o: 'Отвори страну', p: 'Отвори предмет', m: 'Отвори општину'}[m.k]}</a>`;
      const cases = (m.cases || []).slice(0, 4).map((c) => `<li><a href="${site('p', c.id)}" ${out}>${esc(S.ix.cs.get(c.id)[1])}</a>. Улога у запису: ${esc(dot(c.role))}</li>`).join('');
      const c = m.k === 'p' && S.record.c[m.id], rec = m.rec;
      return `<article class="sc-hit l${m.lvl}"><h4>${esc(m.name)}</h4><p><span class="sc-tag">${{3: 'исти број', 2: 'исти назив', 1: m.k === 'n' ? 'непотврђено' : 'само име'}[m.lvl]}</span> ${esc(dot(m.why[0].toUpperCase() + m.why.slice(1)))}${m.times > 1 ? ` <span class="sc-muted">Помиње се ${m.times} ${plural(m.times, 'пут', 'пута', 'пута')}.</span>` : ''}</p>
        ${m.on && m.on.length ? `<p>На дан ${V.srDate(s.day)}:</p><ul>${m.on.slice(0, 4).map((x) => `<li>${esc(x.title)}, ${esc(x.period)}${x.s === 'u' ? ' (није сигурно)' : ''}</li>`).join('')}</ul>${cite(m.on.flatMap((x) => x.src || []))}` : m.k === 'a' && !(m.ids && m.ids.length > 1) ? `<p class="sc-muted">На дан ${V.srDate(s.day)} функција није забележена.</p>` : ''}
        ${m.k === 'a' && m.ids && m.ids.length > 1 ? `<p>Подаци се не приказују док не знаш о коме је реч. Могући: ${m.ids.map((i) => S.ix.person.get(i)).filter(Boolean).map((p) => `<a href="${site('a', p[0])}" ${out}>${esc(p[1])}</a>`).join('; ')}.</p>` : m.k === 'a' && m.namesake ? '<p class="sc-muted">У регистру функционера има још особа са овим именом.</p>' : ''}
        ${c ? `<p>Стање: ${esc(dot(c.st || 'није уписано'))}${c.as ? ` <span class="sc-muted">На дан ${V.srDate(c.as)}</span>` : ''}</p>${cite(c.s, Infinity)}` : ''}
        ${rec ? `<p>${esc(E.REC[rec.k] ? E.REC[rec.k][0].toUpperCase() + E.REC[rec.k].slice(1) : 'Запис')}${rec.d ? `, ${V.srDate(rec.d)}` : ''}${(rec.a || []).map((a) => `: ${esc(E.rsd(Number(a[1]), a[2]))}${a[3] ? ` (${esc(a[3])})` : ''}`).join('')}.${rec.n ? ` ${esc(dot(rec.n[0].toUpperCase() + rec.n.slice(1)))}` : ''}</p>${E.recordSources(S.cash, rec).length ? `<p class="sc-src">Извор: ${E.recordSources(S.cash, rec).slice(0, 3).map((x) => `<a href="${esc(x[0])}" ${out}>${esc(x[1])}</a>`).join('; ')}</p>` : ''}` : ''}
        ${m.money && m.money.text ? `<p>${esc(m.money.text)}</p>` : ''}${cases ? `<p>Предмети у којима се помиње:</p><ul>${cases}</ul>${m.cases.length > 4 ? `<p class="sc-muted">И још ${m.cases.length - 4}, на страни у Досијеу.</p>` : ''}` : ''}
        ${at(m)}<div class="sc-acts">${link}${m.money && m.money.text ? hand('prati-novac.html', `?ko=${encodeURIComponent(m.money.key)}`, 'Прати новац') : ''}</div></article>`;
    };
    const towns = s.matches.filter((m) => m.k === 'm' && !m.money), rest = s.matches.filter((m) => !towns.includes(m));
    html.push(`<section aria-labelledby="sc-z"><h2 id="sc-z">Шта јавни запис зна</h2><p class="sc-muted">Од најјачег поклапања ка најслабијем. Помињање у запису није доказ кривице ни одговорности.</p>${[3, 2, 1].map((l) => { const rows = rest.filter((m) => m.lvl === l); return rows.length ? `<h3>${E.STRENGTH[l]}</h3>${rows.slice(0, 12).map(card).join('')}${rows.length > 12 ? `<details><summary>Прикажи још ${rows.length - 12}</summary>${rows.slice(12).map(card).join('')}</details>` : ''}` : ''; }).join('')}
      ${towns.length ? `<h3>Места у документу</h3><p>${towns.map((m) => `<a href="${site('m', m.id)}" ${out}>${esc(m.name)}</a>`).join(', ')}</p>` : ''}${s.matches.length ? '' : '<p>Ништа из овог документа није препознато у запису. То не значи да о томе нема података на другом месту.</p>'}</section>`);

    // next step: the deadlines are the sentences of „Ко је надлежан", with their article
    const n = s.next, problems = law ? n.problems.map((id) => law.problemi.find((p) => p.id === id)).filter(Boolean) : [];
    html.push(`<section aria-labelledby="sc-k"><h2 id="sc-k">Следећи корак</h2>${problems.map((p) => `<div class="sc-hit"><h4>${esc(p.naslov)}</h4><p>Прво се обраћаш: <b>${esc(p.prvi.organ)}</b>.</p>${p.rok.length ? `<ul>${p.rok.map((r) => { const t = law.tvrdnje[r], z = law.zakoni[t.zakon]; return `<li>${esc(t.tekst)} <span class="sc-muted">${esc(z.ime)}${t.clan ? `, члан ${esc(t.clan)}` : ''}</span></li>`; }).join('')}</ul>` : ''}<div class="sc-acts">${hand('nadlezni.html', `?problem=${encodeURIComponent(p.id)}`, 'Отвори упутство и текст')}</div></div>`).join('')}
      ${problems.length ? '' : `<p>За ову врсту документа нема готовог упутства. Потражи свој случај на страни <a href="nadlezni.html" ${out}>Ко је надлежан</a>.</p>`}
      <div class="sc-hit"><h4>Затражи оно што у документу недостаје</h4><p>${n.ask ? `Уз овакав документ обично се тражи: ${esc(n.ask)}. ` : ''}Захтев за информације од јавног значаја може да поднесе свако.</p><div class="sc-acts">${n.cases.map((c) => hand('trazi.html', `?predmet=${encodeURIComponent(c.id)}`, `Готов захтев: ${esc(c.name)}`)).join('')}${hand('trazi.html', '', 'Напиши захтев')}</div><p class="sc-muted">Ништа из документа не прелази на те стране. Преноси се само изабрана ставка из Досијеа.</p></div></section>`);

    // what stands in the document
    const row = (cells) => `<tr>${cells.map((c, i) => `<td${c && c.n ? ' class="n"' : ''}>${c && c.n ? c.n : c}</td>`).join('')}</tr>`;
    const box = (title, count, body, open) => (count ? `<details${open ? ' open' : ''}><summary>${title} (${count})</summary>${body}</details>` : '');
    const table = (head, rows) => `<table class="sc-table"><thead><tr>${head.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 200).join('')}</tbody></table>${rows.length > 200 ? `<p class="sc-muted">Приказано је првих 200 од ${rows.length}.</p>` : ''}`;
    const doc = (t) => `<span translate="no">${esc(t)}</span>`;
    const firms = s.firms.filter((c) => c.name.length > 1), days = s.dates.filter((d) => d.role !== 'glasnik');
    const ROLE = {potpis: 'потпис', akt: 'датум другог акта', zaglavlje: 'датум документа'};
    html.push(`<section aria-labelledby="sc-u"><h2 id="sc-u">Шта у документу пише</h2>
      ${box('Износи', s.amounts.length, table(['Износ', 'Шта је', 'Место'], s.amounts.map((a) => row([{n: esc(a.cur ? E.rsd(a.value, a.cur) : E.rsd(a.value, 'RSD').replace(/ динара$/, ''))}, [a.role === 'proc' ? 'процењена вредност' : a.role === 'ugovor' ? 'цена или вредност' : '', E.VAT[a.vat] || '', a.total ? 'збир' : ''].filter(Boolean).join(', ') || '<span class="sc-muted">није речено</span>', small(a)]))))}
      ${box('Бројеви', s.numbers.length + s.refs.length, table(['Број', 'Шта је', 'Место'], [...s.numbers.map((x) => row([doc(x.v), `${x.k === 'mb' ? 'матични број' : 'ПИБ'}, контролна цифра ${x.ok ? 'се слаже' : '<b>се не слаже</b>'}`, small(x)])), ...s.refs.map((x) => row([doc(x.v), E.REFS[x.k].toLowerCase(), small(x)]))]))}
      ${box('Фирме и потписници', firms.length + s.signers.length, table(['Име у документу', 'Подаци', 'Место'], [...firms.map((c) => row([doc(`${c.name}${c.form ? ` ${c.form}` : ''}`), [c.town && doc(c.town), c.mb && `матични број ${c.mb}`, c.pib && `ПИБ ${c.pib}`].filter(Boolean).join(', ') || 'без броја', small(c)])), ...s.signers.map((p) => row([doc(p.name), 'особа уз функцију; није препозната у запису', small(p)]))]))}
      ${box('Датуми', days.length, table(['Датум', 'Шта је', 'Место'], days.map((d) => row([d.open ? doc(d.raw) : V.srDate(d.iso), ROLE[d.role] || '', small(d)]))))}
      ${box('Рокови', s.deadlines.length, `<ul class="sc-list">${s.deadlines.map((x) => `<li>${x.day ? `<b>${V.srDate(x.day)}</b>${x.computed ? ' (рачунато од датума потписа)' : ''}` : x.start === 'prijem' ? 'Рачуна се од дана пријема, који документ не каже.' : 'Почетак рока провери у тексту.'}${at(x)}</li>`).join('')}</ul>`)}
      ${box('Правни основ', s.laws.length, `<ul class="sc-list">${s.laws.map((l) => `<li>${l.url ? `<a href="${esc(l.url)}" ${out}>${esc(l.name)}</a>` : doc(l.name)}${l.article ? `, члан ${doc(l.article)}` : ''} ${small(l)}</li>`).join('')}</ul>`)}</section>`);

    html.push(`<section aria-labelledby="sc-i"><h2 id="sc-i">Сачувај налаз</h2><p>Извештај је обичан текст. ${secret ? 'Лични бројеви и бројеви рачуна су у њему сакривени, осим ако изабереш другачије.' : ''} Ништа није сачувано док не притиснеш дугме.</p><div class="sc-acts"><button type="button" data-radi="sacuvaj">Сачувај извештај</button><button type="button" data-radi="stampa">Одштампај</button><button type="button" data-radi="novo">Заборави документ</button></div><div id="sc-upozorenje" class="sc-ask" tabindex="-1" role="alertdialog" aria-label="Лични бројеви у извештају" hidden></div></section>`);
    html.push(`<section class="sc-doc" aria-labelledby="sc-t"><h2 id="sc-t">Документ са ознакама</h2><div id="sc-strane"></div></section>`);
    return html.join('');
  }

  /* The document by pages, with a mark at every place the findings point to. Overlapping places share one mark. */
  function pagesHtml(s, text) {
    const all = [...s.checks.flatMap((c) => c.at), ...s.matches, ...s.amounts, ...s.refs, ...s.numbers, ...s.laws, ...s.deadlines, ...s.firms, ...s.signers, ...s.dates].map((x) => [x.from, x.to]).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const marks = [];
    for (const [a, b] of all) { const last = marks[marks.length - 1]; if (last && a < last[1]) { last[1] = Math.max(last[1], b); } else marks.push([a, b]); }
    let n = 0;
    return s.doc.pages.map((p) => {
      let html = '', at = p.from;
      for (; n < marks.length && marks[n][0] < p.to; n += 1) { const [a, b] = marks[n], end = Math.min(b, p.to); html += `${esc(text.slice(at, a))}<mark data-od="${a}" data-do="${b}" tabindex="-1">${esc(text.slice(a, end))}</mark>`; at = end; }
      return `<h3>Страна ${p.n}${p.ocr ? ` <span class="sc-muted">са слике, поузданост ${Math.round(p.conf)}%</span>` : ''}</h3><div class="sc-page" translate="no">${html}${esc(text.slice(at, p.to))}</div>`;
    }).join('');
  }

  // ---------- the page ----------
  function mount(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    if (!$('sc-forma')) return null;
    const today = new Date(win.Date.now()).toLocaleDateString('sv-SE', {timeZone: 'Europe/Belgrade'});
    const nalaz = $('sc-nalaz'), ask = $('sc-pitanje'), drop = $('sc-spusti');
    let S = null, law = null, ready = null, s = null, whole = false, job = 0, pdfjs = null, workers = {};
    const say = (text) => { $('sc-poruka').textContent = text; };
    const get = (name) => win.fetch(name).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
    const load = () => { ready = ready || Promise.all(['rentgen-data/osnova.json', 'rentgen-data/zapis.json', 'novac-data/osnova.json', 'novac-data/zapisi.json'].map(get).concat(get('vlast-data/osnova.json').catch(() => null), get('nadlezni-data/osnova.json').catch(() => null))).then(([a, z, n, x, v, l]) => {
      const ix = R.prepare(a), board = v ? V.prepare(v) : null; R.connect(ix, z, board); law = l; S = {ix, record: z, board, cash: E.money(n, x), known: l ? Object.values(l.zakoni) : []}; }).catch((e) => { ready = null; throw e; }); return ready; };
    const shown = () => (whole ? s.doc.raw : s.doc.text);
    const pause = () => new Promise((r) => { win.setTimeout(r, 0); });

    function show(focus) {
      const open = [...nalaz.querySelectorAll('section details')].map((d) => d.open);
      nalaz.innerHTML = draw(s, S, shown(), law);
      if (!focus) [...nalaz.querySelectorAll('section details')].forEach((d, i) => { if (open[i]) d.open = true; });
      $('sc-strane').innerHTML = pagesHtml(s, shown());
      nalaz.hidden = false;
      if (focus) { nalaz.focus({preventScroll: true}); nalaz.scrollIntoView({block: 'start'}); }
    }
    async function study(pages, left, mine) {
      if (mine !== job) return;
      say('Упоређивање са јавним записом…');
      try { await load(); } catch { if (mine === job) say('Јавни запис није учитан. Провери везу са интернетом и отвори документ поново.'); return; }
      await pause();
      if (mine !== job) return;
      const d = E.open(pages);
      if (!d.text.trim()) { say('У документу није нађен текст.'); return; }
      const scans = pages.filter((p) => p.ocr), conf = scans.length ? Math.round(scans.reduce((t, p) => t + p.conf * p.text.length, 0) / Math.max(1, scans.reduce((t, p) => t + p.text.length, 0))) : 100;
      whole = false;
      s = Object.assign(E.study(d, S, today, '', conf >= 70), {conf, left});
      show(true);
      say(s.trust ? 'Прочитано.' : 'Слика није довољно јасна. Налаз испод узми само као оријентацију.');
    }

    // ---------- PDF ----------
    async function readPdf(buffer, mine) {
      if (mine !== job) return null;
      say('Учитавање читача за PDF…');
      const at = (name) => new URL(`vendor/pdfjs/${name}`, doc.baseURI).href;
      if (!pdfjs) { pdfjs = await import(at('pdf.min.mjs')); pdfjs.GlobalWorkerOptions.workerSrc = at('pdf.worker.min.mjs'); }
      if (mine !== job) return null;
      const task = pdfjs.getDocument({data: buffer, wasmUrl: at(''), isEvalSupported: false, enableXfa: false, verbosity: 0});
      task.onPassword = () => { task.destroy(); };
      const file = await task.promise, pages = [], scans = [], count = Math.min(file.numPages, MAX_PAGES);
      for (let n = 1; n <= count; n += 1) {
        if (mine !== job) { task.destroy(); return null; }
        if (n % 5 === 1) say(`Читање стране ${n} од ${count}…`);
        const page = await file.getPage(n), items = (await page.getTextContent()).items, text = E.pdfLines(items), mixed = E.tangled(items);
        if (E.readable(text) && !mixed) pages.push({n, text});
        else {
          // an empty page has nothing drawn on it; it is not a scan
          const drawn = (await page.getOperatorList()).fnArray.length;
          if (drawn > 3 || text.trim()) scans.push({n, canvas: async () => { const one = page.getViewport({scale: 1}), scale = Math.min(3.2, 2400 / Math.max(one.width, one.height)), view = page.getViewport({scale}), c = doc.createElement('canvas'); c.width = Math.round(view.width); c.height = Math.round(view.height); await page.render({canvas: c, canvasContext: c.getContext('2d', {alpha: false}), viewport: view}).promise; return c; }, spare: text});
        }
      }
      if (mine !== job) { task.destroy(); return null; }
      return {pages, scans, extra: file.numPages - count};
    }

    // ---------- pictures ----------
    async function picture(file) {
      let bmp;
      try { bmp = await win.createImageBitmap(file, {imageOrientation: 'from-image'}); } catch { throw new Error('slika'); }
      const long = Math.max(bmp.width, bmp.height), scale = long > 2800 ? 2800 / long : long < 1900 ? Math.min(2, 2400 / long) : 1;
      const c = doc.createElement('canvas');
      c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      const g = c.getContext('2d', {alpha: false});
      g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
      return c;
    }
    function turned(canvas, quarter, scale = 1) {
      const c = doc.createElement('canvas'), side = quarter % 2, w = canvas.width * scale, h = canvas.height * scale;
      c.width = Math.round(side ? h : w); c.height = Math.round(side ? w : h);
      const g = c.getContext('2d', {alpha: false});
      g.translate(c.width / 2, c.height / 2); g.rotate(quarter * Math.PI / 2); g.drawImage(canvas, -w / 2, -h / 2, w, h);
      return c;
    }
    const script = (src) => new Promise((ok, no) => { const x = doc.createElement('script'); x.src = src; x.onload = ok; x.onerror = () => { x.remove(); no(new Error('mreza')); }; doc.head.append(x); });
    async function worker(lang) {
      if (!win.Tesseract) await script('vendor/tesseract/tesseract.min.js');
      const at = (name) => new URL(`vendor/tesseract/${name}`, doc.baseURI).href.replace(/\/$/, '');
      if (!workers[lang]) workers[lang] = win.Tesseract.createWorker(lang, 1, {workerPath: at('worker.min.js'), corePath: at('tesseract-core-simd-lstm.wasm.js'), langPath: at(''), workerBlobURL: false, gzip: true, cacheMethod: 'none', errorHandler: () => {}}).catch((e) => { delete workers[lang]; throw e; });
      return workers[lang];
    }
    const drop_ = () => { for (const w of Object.values(workers)) w.then((x) => x.terminate(), () => {}); workers = {}; };
    const recognize = async (lang, canvas) => { const {data} = await (await worker(lang)).recognize(canvas, {rotateAuto: true}); return {text: data.text || '', conf: data.confidence || 0, lang}; };
    async function bestOf(canvas, order) {
      let best = await recognize(order[0], canvas);
      if (best.conf < SURE) { const other = await recognize(order[1], canvas); if (other.conf > best.conf) best = other; }
      return best;
    }
    async function readScans(scans, mine) {
      const pages = [];
      let order = ['srp', 'srp_latn'], turn = 0;
      for (const [i, scan] of scans.entries()) {
        if (mine !== job) break;
        say(`${i ? '' : 'Преузимање читача и читање: '}${i ? 'Читање: ' : ''}страна ${i + 1} од ${scans.length}. На телефону једна страна може да траје до пола минута.`);
        let canvas = await scan.canvas();
        if (turn) canvas = turned(canvas, turn);
        let best = await bestOf(canvas, order);
        if (best.conf < READ) {      // a picture lying on its side: tried on a smaller copy
          let to = 0, top = best.conf + 12;
          for (const q of [1, 3, 2]) { const t = await recognize(order[0], turned(canvas, q, 0.6)); if (t.conf > top) { top = t.conf; to = q; } if (t.conf > SURE) break; const l = t.conf > SURE ? t : await recognize(order[1], turned(canvas, q, 0.6)); if (l.conf > top) { top = l.conf; to = q; } if (l.conf > SURE) break; }
          if (to) { best = await bestOf(turned(canvas, to), order); if (best.conf > SURE) turn = (turn + to) % 4; }
        }
        order = best.lang === 'srp' ? ['srp', 'srp_latn'] : ['srp_latn', 'srp'];
        pages.push({n: scan.n, text: best.text, ocr: true, conf: best.conf});
        canvas.width = 0;
      }
      return pages;
    }
    /* Nothing large is fetched before the reader has seen its size and said yes. */
    function offer(got, mine) {
      if (mine !== job) return;
      const n = got.scans.length, spare = got.scans.filter((x) => x.spare && E.readable(x.spare)).map((x) => ({n: x.n, text: x.spare})), some = got.pages.length + spare.length, mixed = spare.length === n;
      ask.innerHTML = `<h2>${mixed ? 'Слова у овом PDF-у су испретурана' : some ? `${n} ${plural(n, 'страна је слика', 'стране су слике', 'страна су слике')}` : n > 1 ? 'Документ је сликан' : 'Ово је слика папира'}</h2><p>${mixed ? 'Програм који је направио документ није записао речи редом. Поузданије је да се страна прочита као слика. ' : ''}Да би прочитао слова са слике, прегледач треба да преузме читач: ${SIZE.prvo}, а за латиницу ${SIZE.drugo}. Слика остаје на твом уређају, преузима се само програм.</p>${n > MAX_SCANS ? `<p>Биће прочитано првих ${MAX_SCANS} сликаних страна.</p>` : ''}
        <div class="sc-acts"><button type="button" class="sc-main" data-ocr="da">Преузми и прочитај</button>${some ? `<button type="button" data-ocr="ne">${spare.length ? 'Настави без преузимања' : `Настави без ${plural(n, 'те стране', 'тих страна', 'тих страна')}`}</button>` : '<button type="button" data-ocr="odustani">Одустани</button>'}</div>`;
      ask.hidden = false; ask.focus({preventScroll: true}); ask.scrollIntoView({block: 'nearest'});
      say('');
      ask.onclick = async (e) => {
        const what = e.target.dataset && e.target.dataset.ocr;
        if (!what || mine !== job) return;
        ask.hidden = true; ask.innerHTML = '';
        if (what === 'odustani') { say(''); return; }
        let read = [], left = got.extra + n;
        if (what === 'da') {
          try { read = await readScans(got.scans.slice(0, MAX_SCANS), mine); left = got.extra + Math.max(0, n - MAX_SCANS); } catch { if (mine !== job) return; say('Читач слика није учитан или не ради у овом прегледачу. Провери везу, или отвори документ као PDF са текстом.'); if (!some) { drop_(); return; } }
          if (mine !== job) return;
          drop_();
        }
        if (!read.length) { read = spare; left -= spare.length; }
        await study([...got.pages, ...read].sort((a, b) => a.n - b.n), left, mine);
      };
    }

    // ---------- opening ----------
    async function openFiles(files) {
      const list = [...files];
      if (!list.length) return;
      job += 1;
      const mine = job;
      ask.hidden = true; nalaz.hidden = true; nalaz.innerHTML = ''; s = null;
      load().catch(() => {});
      try {
        if (list.some((f) => f.size > MAX_FILE)) { say('Датотека је превелика. Највише је 80 MB.'); return; }
        const head = new Uint8Array(await list[0].slice(0, 1024).arrayBuffer()), sign = String.fromCharCode(...head.slice(0, 1024));
        if (mine !== job) return;
        const isImage = (f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|bmp|gif|hei[cf])$/i.test(f.name);
        if (list.every(isImage)) { offer({pages: [], extra: 0, scans: list.map((f, i) => ({n: i + 1, canvas: () => picture(f)}))}, mine); return; }
        if (list.length > 1) say('Отвара се само прва датотека. Више датотека одједном може само кад су слике.');
        if (sign.includes('%PDF')) {
          const buffer = new Uint8Array(await list[0].arrayBuffer());
          if (mine !== job) return;
          const got = await readPdf(buffer, mine);
          if (!got || mine !== job) return;
          if (got.scans.length) offer(got, mine); else await study(got.pages, got.extra, mine);
        } else if (sign.startsWith('PK')) await study(await E.docx(await list[0].arrayBuffer()), 0, mine);
        else if (head[0] === 0xd0 && head[1] === 0xcf) say('Ово је стари Word формат. Отвори га у програму и сачувај као DOCX или PDF.');
        else if (/^{\\rtf/.test(sign)) say('RTF није подржан. Сачувај документ као DOCX или PDF.');
        else await study([{n: 1, text: E.plain(await list[0].arrayBuffer())}], 0, mine);
      } catch (e) {
        if (mine !== job) return;
        say({'nije-docx': 'Ово није Word документ који страна уме да прочита.', 'nije-zip': 'Датотека је оштећена.', zakljucan: 'Документ је закључан лозинком.', prevelik: 'Документ је превелик.', slika: 'Ова слика не може да се отвори. Сачувај је као JPG.'}[e.message] || (/password|destroyed/i.test(`${e.name} ${e.message}`) ? 'PDF је закључан лозинком. Откључај га у програму у ком га читаш, па покушај поново.' : 'Документ није отворен. Можда је оштећен. Покушај са другим форматом.'));
      }
    }
    function forget() {
      job += 1; s = null; whole = false; drop_();
      nalaz.innerHTML = ''; nalaz.hidden = true; ask.innerHTML = ''; ask.hidden = true; $('sc-tekst').value = ''; $('sc-dat').value = ''; $('sc-kamera').value = '';
      say('Документ је заборављен.'); $('sc-dat').focus({preventScroll: true}); win.scrollTo(0, 0);
    }

    // ---------- saving ----------
    /* During the election silence a file must not pair a candidate with the vote either. */
    function quiet(lines) {
      const T = win.DOSIJE_TISINA;
      if (!T || !T.quiet()) return lines;
      let rest = lines.filter((l) => !T.hits(l));
      if (T.hits(rest.join('\n'))) rest = rest.filter((l) => !T.question(l));
      if (T.hits(rest.join('\n'))) rest = rest.filter((l) => !/дачић|карић|саичић|dačić|dacic|karić|karic|saičić|saicic/i.test(l));
      return rest.length < lines.length ? [...rest, '', T.LINE] : rest;
    }
    const scripted = (line) => { const P = win.DOSIJE_PISMO; return P ? line.split(/(„[^“]*“)/).map((x, i) => (i % 2 ? x : P.text(x))).join('') : line; };   // the words of the document stay as they are
    function save(text) {
      const body = `\ufeff${quiet(E.report(s, S, text, today, {conf: s.conf})).map(scripted).join('\r\n')}\r\n`;
      const a = doc.createElement('a'), url = win.URL.createObjectURL(new win.Blob([body], {type: 'text/plain;charset=utf-8'}));
      a.href = url; a.download = `skener-izvestaj-${today}.txt`; doc.body.append(a); a.click(); a.remove();
      win.setTimeout(() => win.URL.revokeObjectURL(url), 10000);
      say('Извештај је сачуван на твом уређају.');
    }
    function print() { const T = win.DOSIJE_TISINA; nalaz.querySelectorAll('section:not(.sc-doc) details').forEach((d) => { d.open = true; }); if (T && T.quiet() && T.hits(nalaz.textContent)) { say('Током изборне тишине овај налаз не може да се одштампа, јер помиње кандидата и изборе. Сачувај извештај, у њему су ти редови изостављени.'); return; } win.print(); }
    /* Asked only when the report itself, not just the document, would hold such a number. */
    function gate(act) {
      const box = $('sc-upozorenje'), h = whole ? E.mask(E.report(s, S, s.doc.raw, today).join('\n')) : {};
      if (!(h.jmbg || h.racun || h.isprava)) { act(shown()); return; }
      const what = [[h.jmbg, 'ЈМБГ', 'ЈМБГ', 'ЈМБГ'], [h.racun, 'број рачуна', 'броја рачуна', 'бројева рачуна'], [h.isprava, 'број исправе', 'броја исправа', 'бројева исправа']].filter((x) => x[0]).map(([n, ...w]) => `${n} ${plural(n, ...w)}`).join(', ');
      box.innerHTML = `<p><b>У извештају би стајало: ${what}.</b> Ко добије извештај са пуним бројевима може да их злоупотреби.</p><div class="sc-acts"><button type="button" class="sc-main" data-cuvaj="skriveno">Настави са сакривеним</button><button type="button" data-cuvaj="puno">Настави са пуним бројевима</button><button type="button" data-cuvaj="ne">Одустани</button></div>`;
      box.hidden = false; box.focus();
      box.onclick = (e) => { const how = e.target.dataset && e.target.dataset.cuvaj; if (!how) return; box.hidden = true; if (how === 'ne') return; if (how === 'skriveno') { whole = false; show(false); } act(how === 'puno' ? s.doc.raw : s.doc.text); };
    }

    $('sc-dat').addEventListener('change', (e) => { openFiles(e.target.files); });
    $('sc-kamera').addEventListener('change', (e) => { openFiles(e.target.files); });
    for (const id of ['sc-dat', 'sc-kamera']) $(id).addEventListener('click', (e) => { e.target.value = ''; });
    for (const type of ['dragover', 'dragleave', 'drop']) doc.addEventListener(type, (e) => { if (type !== 'dragleave') e.preventDefault(); drop.classList.toggle('over', type === 'dragover'); if (type === 'drop' && e.dataTransfer && e.dataTransfer.files.length) openFiles(e.dataTransfer.files); });
    const paste = (text) => { if (!text.trim()) { say('Прво налепи текст.'); $('sc-tekst').focus(); return; } job += 1; ask.hidden = true; study([{n: 1, text}], 0, job); };
    $('sc-forma').addEventListener('submit', (e) => { e.preventDefault(); paste($('sc-tekst').value); });
    $('sc-primer').addEventListener('click', () => paste(EXAMPLE));
    nalaz.addEventListener('change', (e) => {
      if (e.target.id === 'sc-puno') { whole = e.target.checked; show(false); $('sc-puno').focus({preventScroll: true}); }
      if (e.target.id === 'sc-dan' && V.isDay(e.target.value)) { const {conf, left, trust} = s; s = Object.assign(E.study(s.doc, S, today, e.target.value, trust), {conf, left}); show(false); $('sc-dan').focus({preventScroll: true}); say('Функције су прочитане на изабрани дан.'); }
    });
    nalaz.addEventListener('click', (e) => {
      const el = e.target.closest('[data-mesto],[data-radi],[data-predaj]');
      if (!el) return;
      if (el.dataset.mesto !== undefined) {
        const at = +el.dataset.mesto, mark = [...nalaz.querySelectorAll('mark[data-od]')].find((m) => +m.dataset.od <= at && +m.dataset.do > at);
        if (!mark) return;
        nalaz.querySelectorAll('mark.on').forEach((m) => m.classList.remove('on'));
        mark.classList.add('on'); mark.focus({preventScroll: true}); mark.scrollIntoView({block: 'center'});
      } else if (el.dataset.predaj !== undefined) {
        // the choice crosses to the other page in this browser, not in its address
        try { if (el.dataset.predaj) win.sessionStorage.setItem(HAND, JSON.stringify({strana: el.getAttribute('href'), upit: el.dataset.predaj})); else win.sessionStorage.removeItem(HAND); win.setTimeout(() => { try { win.sessionStorage.removeItem(HAND); } catch { /* nothing kept */ } }, 1500); } catch { /* the page opens without the choice */ }
      } else if (el.dataset.radi === 'sacuvaj') gate(save);
      else if (el.dataset.radi === 'stampa') gate(() => print());
      else if (el.dataset.radi === 'novo') forget();
    });
    // a document chosen in the box on the home page (primopredaja.js) opens at once
    if (win.DOSIJE_PRIMOPREDAJA && win.location && win.location.hash === win.DOSIJE_PRIMOPREDAJA.SIGN) win.DOSIJE_PRIMOPREDAJA.arrived('skener.html').then((got) => {
      if (got && Array.isArray(got.files) && got.files.length) openFiles(got.files); else say('Документ са почетне стране више није ту. Изабери га овде.');
    });
    return {openFiles, study: () => s};
  }
  return {draw, pagesHtml, mount, EXAMPLE, HAND};
}));
