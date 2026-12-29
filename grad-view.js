/* Провери свој град: one town, everything the record holds there that does not add up, the best confirmed first.
   The lines and their order come from scripts/build_grad.py; the ordinary explanations are here, the same for every town. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const DIR = 'grad-data/', STEP = 6, SITE = 'https://vuk97.github.io/dosije/';
  const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj' };
  const fold = (s) => String(s || '').toLowerCase().replace(/[а-џčćšžđ]/g, (c) => LAT[c] || c).replace(/[^a-z0-9]+/g, ' ').trim();
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const day = (iso) => { const p = String(iso || '').split('-').map(Number); return p.length === 3 ? `${p[2]}. ${p[1]}. ${p[0]}.` : p.length === 2 ? `${MONTHS[p[1] - 1]} ${p[0]}.` : `${iso}.`; };
  const many = (n, one, few, lot) => { const a = n % 10, b = n % 100; return `${String(n).replace(/\B(?=(\d{3})+$)/g, '.')} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : lot}`; };

  /* What a level means, and what can explain a line without anyone having done wrong. */
  const WHY = {
    1: 'Тужилаштво, суд, Агенција, ревизор или други орган већ је нешто урадио. То није пресуда, осим где пише да јесте.',
    2: 'О истом говоре најмање два уписа, на пример пријава имовине и регистар функција, или више медија.',
    3: 'Један службени извор, али су почетак и крај уписани, па рачун не зависи од тога да ли је упис закаснио.',
    4: 'Један извор, а раздобље још траје или га ништа друго не потврђује. Орган је можда само закаснио са уписом.',
    5: 'Досије је сабрао уписе. Број је тачан, али сам по себи не показује ништа лоше.',
  };
  const MAY = {
    funkcije: 'Закон или Агенција су можда допустили више функција, а то се не види у јавном делу регистра.',
    udeo: 'Управљачка права су можда пренета на другу особу, или фирма не послује. Јавни приказ то не показује.',
    kupovina: 'Уштеђевина, кредит, продаја друге имовине или наследство. Један стан уме да буде уписан у више делова.',
    vd: 'Конкурс је можда расписан и није успео, или је директор изабран а упис касни.',
    vdranije: 'Конкурс можда није успео, или је за ту установу важио посебан рок. Тај период је завршен.',
    rupa: 'Неко је можда водио установу по овлашћењу, а орган то није пријавио регистру.',
    smena: 'Нови људи после избора, пензија, болест или кратка именовања док траје конкурс.',
    preklop: 'Закон допушта другу функцију уз сагласност Агенције или кад је пропис тражи. Регистар не каже да ли сагласност постоји.',
    mediji: 'У малом месту често постоји само један локални медиј који испуњава услове. Велики удео сам није доказ неправилности.',
    revizija: 'Рок за неке препоруке можда још траје, а стање се од тада могло променити.',
    talas: 'Једна седница после избора уме да замени све одборе одједном. То је често редован посао.',
    predizbori: 'Мандати одбора су могли редовно да истекну баш тада, а више уписа је често једна седница.',
    privremeni: 'Привремени орган је можда завршио рад, а крај није уписан.',
    krug: 'У мањем месту мало људи ради ове послове, а чланство у одборима често иде уз другу функцију.',
  };
  const CASE = {
    nema: 'У запису нема поступка. Можда га и не треба бити: наведено је оно што су извори објавили.', drugi: 'Ово није кривични поступак. Одлука важи само за оно што је у њој написано.',
    nejasno: 'Из извора се не види докле је ствар стигла.', prijava: 'Пријава или провера не значи да је неко крив. Тужилаштво може и да је одбаци.',
    prvostepena: 'Првостепена пресуда није коначна. Виши суд може да је потврди, промени или укине.', pravosnazno: 'Поступак је завршен правоснажно.', bezpresude: 'Поступак је завршен без пресуде о кривици.',
  };
  const ordinary = (r) => (r.v === 'predmet' ? CASE[r.s] || 'Покренут поступак није пресуда. Свако је невин док суд правоснажно не одлучи друкчије.' : MAY[r.v]);

  /* What runs out in a case, told against today's date. */
  function term(x, today) {
    const past = x[1] < today.slice(0, x[1].length), what = x[0].charAt(0).toUpperCase() + x[0].slice(1);
    if (x[3] === 'dan') return past ? `Датум ${day(x[1])} је прошао, исход није у запису: ${x[0]}.` : `${day(x[1])}: ${x[0]}.`;
    if (x[3] === 'mera') return past ? `${what}: рок је по запису истекао ${day(x[1])} Да ли је продужен, запис не каже.` : `${what}: по последњој одлуци до ${day(x[1])}`;
    return past ? `${what}: по рачуну Сата рок је прошао, ${day(x[1])}` : `${what}: по рачуну Сата ${day(x[1])}`;
  }
  const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
  const detail = (id) => (id.startsWith('lupa.html') ? id : `ustanova.html?u=${encodeURIComponent(id)}`);
  const row = (r, today) => `<li class="gr-row n${r.n}"><span class="sd-tag">${r.v === 'predmet' ? 'предмет' : 'питање за проверу'}</span>
      ${r.f ? `<h3>${esc(r.f)}</h3>` : ''}<p>${esc(r.t)}</p>
      ${(r.r || []).map((x) => `<p class="gr-term">${esc(term(x, today))} ${link(x[2], 'Рачун')}</p>`).join('')}
      ${r.w ? `<details><summary>${r.v === 'preklop' ? 'Сви који су нађени' : 'Све установе'}</summary><ul class="gr-more">${r.w.map((w) => `<li>${link(detail(w[0]), w[1])}: ${esc(w[2])}</li>`).join('')}</ul></details>` : ''}
      <p class="gr-carry"><strong>Ко то каже:</strong> ${esc(r.j)}${/[.?]$/.test(r.j) ? '' : '.'}</p>
      <p class="gr-carry"><strong>Обично објашњење:</strong> ${esc(ordinary(r))}</p>
      <p class="gr-go">${link(r.u[0], r.u[1])}${link(r.z, 'Затражи документ')}</p></li>`;

  /* What could be read at all, so that a short list is never taken for a clean town. */
  function known(p) {
    const z = p.zna, out = [];
    if (z.tela) {
      out.push(`${many(z.tela, 'установа и тело има', 'установе и тела имају', 'установа и тела има')} бар два функционера у копији регистра. За ${z.vidi} се види ко је на челу на дан копије, за ${z.tela - z.vidi} не.`);
      if (z.zastarelo) out.push(`Још ${many(z.zastarelo, 'установа нема', 'установе немају', 'установа нема')} уписаног руководиоца, али тамо регистар дуго није мењан, па то нисмо рачунали.`);
    } else out.push('У копији регистра нема ниједне установе коју смо поуздано везали за ово место.');
    out.push(z.ljudi ? `${many(z.ljudi, 'функционер има', 'функционера имају', 'функционера има')} функцију уписану без краја. Њих ${z.prijava} има читљиву пријаву имовине од 1. септембра 2020. За остале нема шта да се упореди.` : 'Ниједан функционер није везан за ово место преко назива органа.');
    out.push(z.mediji ? `Новац за медије се види само од ${z.mediji[0]}. до ${z.mediji[1]}, ${many(z.mediji[2], 'додела', 'доделе', 'додела')}. Новије године нису у датотеци.` : 'У датотеци о новцу за медије нема доделе овог места.');
    out.push(z.predmeta ? `${many(z.predmeta, 'предмет у бази је везан', 'предмета у бази су везана', 'предмета у бази је везано')} за ово место. То је избор Досијеа, а не списак свих поступака.` : 'Ниједан предмет у бази није везан за ово место. То не значи да поступака нема.');
    if (!z.revizija) out.push('У списку препорука Државне ревизорске институције нема овог града или општине.');
    return `<section class="gr-know"><h2>Шта се одавде не види</h2><ul>${out.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p><strong>Кратак списак не значи чист град. Дугачак не значи да је неко крив.</strong></p></section>`;
  }

  function town(p, book, today, all = {}) {
    const groups = [1, 2, 3, 4, 5].map((n) => [n, p.r.filter((r) => r.n === n)]).filter((g) => g[1].length);
    const part = ([n, rows]) => {
      const shown = all[n] ? rows : rows.slice(0, STEP);
      return `<section class="n${n}"><h2 class="gr-level" id="gr-n${n}" tabindex="-1"><i aria-hidden="true">${n}</i><span>${esc(book.nivoi[n])} (${rows.length})</span></h2><p class="sd-muted">${WHY[n]}</p>
        <ul class="gr-rows">${shown.map((r) => row(r, today)).join('')}</ul>${rows.length > shown.length ? `<button type="button" data-svi="${n}">Прикажи још ${rows.length - shown.length}</button>` : ''}</section>`;
    };
    return `<h2 class="gr-name">${esc(p.n)}</h2>
      <p class="sd-muted">${esc(p.k)}${p.iznad ? `, део града ${link(`grad.html?o=${p.iznad[0]}`, p.iznad[1])}, који има своју страну` : ''}. Подаци из регистра су из копије од ${day(p.kopija)}</p>
      <p class="sd-lead">${p.r.length ? `Питања за проверу у запису: ${p.r.length}. Прво иде оно што је најбоље потврђено.` : 'За ово место немамо ниједно питање. То не значи да је све у реду, него да имамо мало података.'}</p>
      <div class="gr-tools"><button type="button" data-slika="cuvaj">Сачувај слику</button><button type="button" data-slika="podeli" hidden>Подели слику</button><button type="button" data-veza>Копирај везу</button></div>
      <p class="gr-go">${link(`novine.html?mesto=${p.g}`, 'Зидне новине за штампу')}${link(`index.html#/opstina/${p.c}`, 'Досије места')}${link(`ustanova.html?mesto=${p.c}`, 'Све установе')}</p>
      ${p.delovi ? `<details><summary>Градске општине (${p.delovi.length})</summary><p class="gr-go">${p.delovi.map((d) => link(`grad.html?o=${d[0]}`, d[1])).join('')}</p></details>` : ''}
      ${known(p)}${groups.map(part).join('')}
      ${p.kraj.length ? `<section><h2>Завршени поступци (${p.kraj.length})</h2><p class="sd-muted">Нису питања, ту су да се види како је завршено.</p><ul class="gr-rows">${p.kraj.map((r) => row({ ...r, n: 5 }, today)).join('')}</ul></section>` : ''}
      ${rules(book)}`;
  }
  const rules = (book) => `<section><h2>Како је поређано</h2><p>Ово није оцена ни бодовање. Важе три правила, иста за свако место.</p><ol>
      <li>Прво се гледа ко то каже: орган који је нешто утврдио, па више одвојених уписа, па један завршен службени запис, па један запис који још траје, па само бројање.</li>
      <li>У истој групи прво иде новији датум. Оно што још траје носи датум копије регистра.</li>
      <li>Кад је датум исти, прво иде оно што траје дуже.</li></ol>
      <p>Место се узима само из шифре општине или из званичног назива органа. Кад назив не помиње место, запис није овде. Министарства, болнице и судови без места у називу су на страни ${link('ustanova.html', 'Рентген установе')}.</p>
      <p>Копија регистра је од ${day(book.kopija)}, издање од ${day(book.izdanje)}. Шта је у међувремену уписано, овде се не види. Грешку пријави преко стране ${link('index.html#/doprinesi', 'Допринеси')}.</p></section>`;

  /* A neutral list to pick from: alphabetical, with what could be read beside what is asked. */
  const front = (book) => `<h2>Сва места</h2><p class="sd-muted">По азбуци. Више питања обично значи да је место веће и да се о њему више зна, а не да је горе.</p>
    <ul class="gr-table">${book.mesta.map(place).join('')}</ul>${rules(book)}`;
  const place = (m) => `<li><a href="grad.html?o=${m[0]}" data-o="${m[0]}">${esc(m[1])}${m[6] && m[6] !== m[1] ? ` <small>${esc(m[6])}</small>` : ''}<small>${many(m[3], 'питање', 'питања', 'питања')}, прочитано ${many(m[4], 'установа', 'установе', 'установа')} и ${many(m[5], 'функционер', 'функционера', 'функционера')}</small></a></li>`;

  function find(book, q) {
    const want = fold(q).replace(/^(grad|opstina|gradska opstina) /, ''), plain = (s) => s.replace(/dj/g, 'd');
    if (!want) return [];
    const rank = (m) => { const n = fold(m[1]), a = plain(n), b = plain(want); return n === want || a === b ? 0 : a.startsWith(b) ? 1 : a.split(' ').some((w) => w.startsWith(b)) ? 2 : a.replace(/ /g, '') === b.replace(/ /g, '') ? 0 : 9; };
    return book.mesta.map((m) => [rank(m), m]).filter((x) => x[0] < 9).sort((x, y) => x[0] - y[0] || y[1][5] - x[1][5]).map((x) => x[1]);
  }
  function readAddress(search, book) {
    const s = new URLSearchParams(search || ''), o = s.get('o') || '', code = Object.hasOwn(book.stari, o) ? book.stari[o] : o;
    return { o: book.mesta.some((m) => m[0] === code) ? code : '', bad: Boolean(o) && !book.mesta.some((m) => m[0] === code), q: (s.get('q') || '').slice(0, 60) };
  }

  /* ---- the picture to share: the town, three facts of three kinds in the page's own order, the date, the address ---- */
  function facts(p) {
    const seen = new Set(), out = [];
    for (const r of p.r) if (out.length < 3 && !seen.has(r.v)) { seen.add(r.v); out.push([r.n, r.k]); }
    if (out.length < 3 && p.zna.tela) out.push([5, `Прочитано: ${many(p.zna.tela, 'установа', 'установе', 'установа')}, за ${p.zna.vidi} се види ко је на челу`]);
    if (out.length < 3 && !p.zna.tela) out.push([5, 'У регистру нема ниједне установе овог места']);
    return out;
  }
  const address = (p) => `${SITE}grad.html?o=${p.c}`;
  const cardText = (p, book) => [p.n, many(p.r.length, 'питање за проверу', 'питања за проверу', 'питања за проверу'), ...facts(p).map((f) => f[1]), ...facts(p).map((f) => book.nivoi[f[0]])];
  function draw(canvas, p, book, tr) {
    const W = canvas.width = 1080, H = canvas.height = 1350, g = canvas.getContext('2d'), M = 80, colors = { 1: '#e58d62', 2: '#f1c77f', 3: '#d9cf7c', 4: '#b3cfae', 5: '#a9b8ad' };
    const lines = (text, width) => { const out = ['']; for (const w of text.split(' ')) { const next = `${out.at(-1)} ${w}`.trim(); if (g.measureText(next).width > width && out.at(-1)) out.push(w); else out[out.length - 1] = next; } return out; };
    const write = (text, x, y, font, color, height, width = W - 2 * M) => { g.font = font; g.fillStyle = color; for (const l of lines(text, width)) { g.fillText(l, x, y); y += height; } return y; };
    g.fillStyle = '#0f2a2b'; g.fillRect(0, 0, W, H); g.fillStyle = '#173a37'; g.fillRect(0, 0, W, 116); g.textBaseline = 'top';
    write(tr('Досије.'), M, 34, '900 50px Georgia, serif', '#ffffff', 50); g.textAlign = 'right'; write(tr('Провери свој град'), W - M, 44, '700 32px system-ui, sans-serif', '#f1c77f', 40); g.textAlign = 'left';
    let size = 108; g.font = `900 ${size}px Georgia, serif`; while (g.measureText(tr(p.n)).width > W - 2 * M && size > 48) { size -= 6; g.font = `900 ${size}px Georgia, serif`; }
    let y = write(tr(p.n), M, 160, g.font, '#ffffff', size * 1.15);
    y = write(tr(many(p.r.length, 'питање за проверу', 'питања за проверу', 'питања за проверу')), M, y + 4, '700 40px system-ui, sans-serif', '#f1c77f', 50) + 24;
    for (const [n, text] of facts(p)) {
      g.font = '600 36px system-ui, sans-serif'; const need = lines(tr(text), W - 2 * M - 60).length * 46 + 74;
      g.fillStyle = '#143433'; g.fillRect(M, y, W - 2 * M, need); g.fillStyle = colors[n]; g.fillRect(M, y, 12, need);
      write(tr(text), M + 36, y + 18, '600 36px system-ui, sans-serif', '#eef1df', 46, W - 2 * M - 60);
      write(tr(book.nivoi[n]), M + 36, y + need - 46, '400 26px system-ui, sans-serif', '#c4d4c5', 30); y += need + 20;
    }
    write(tr('Ово су питања, а не оптужбе. Свако може имати обично објашњење.'), M, H - 206, '400 30px system-ui, sans-serif', '#d6e2d2', 38);
    write(tr(`Регистар функционера: копија од ${day(p.kopija)}`), M, H - 122, '400 28px system-ui, sans-serif', '#c4d4c5', 36);
    write(address(p).replace('https://', ''), M, H - 82, '700 30px system-ui, sans-serif', '#f1c77f', 36);
    return { bottom: y, limit: H - 206 };
  }

  /* ---- the page ---- */
  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), host = $('gr-glavno'), input = $('gr-q'), list = $('gr-nadjeno'), T = win.DOSIJE_TISINA;
    if (!host) return;
    const P = win.DOSIJE_PISMO, tr = (s) => (P ? P.text(s) : s), say = (s) => { $('gr-poruka').textContent = tr(s); };
    const load = (name) => win.fetch(`${DIR}${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let book = null, now = null, all = {}, turn = 0;
    function results(q) {
      const found = q.trim() ? find(book, q) : [];
      list.innerHTML = tr(found.slice(0, 8).map(place).join(''));
      if (q.trim()) say(found.length ? `Нађено: ${many(found.length, 'место', 'места', 'места')}.` : 'Нема места са тим именом. Пробај назив општине.');
      return found;
    }
    function canShare() { try { return Boolean(win.navigator.canShare && win.navigator.canShare({ files: [new win.File(['x'], 'x.png', { type: 'image/png' })] })); } catch (_) { return false; } }
    function render() { host.innerHTML = tr(town(now, book, today, all)); const b = host.querySelector('[data-slika="podeli"]'); if (b) b.hidden = !canShare(); }
    async function show(focus) {
      const mine = turn += 1;
      try {
        if (!book) book = await load('mesta');
        const a = readAddress(win.location.search, book);
        if (!a.o) {
          now = null; host.innerHTML = tr(front(book)); doc.title = tr('Провери свој град | Досије'); list.innerHTML = '';
          if (a.q) { input.value = a.q; results(a.q); } else say(a.bad ? 'Тог места нема у списку. Упиши назив.' : `${many(book.mesta.length, 'место', 'места', 'места')}, регистар од ${day(book.kopija)}`);
          return;
        }
        say('Учитавање…'); list.innerHTML = '';
        const p = await load(a.o);
        if (mine !== turn) return;
        now = p; render(); doc.title = tr(`${p.n} | Провери свој град`); say(`${p.n}: ${many(p.r.length, 'питање', 'питања', 'питања')} за проверу.`);
        if (focus) { host.focus({ preventScroll: true }); $('gr-poruka').scrollIntoView({ block: 'start' }); }
      } catch (_) { if (mine === turn) say('Подаци нису учитани. Провери везу и освежи страницу.'); }
    }
    const open = (query) => { all = {}; win.history.pushState(null, '', `grad.html${query}`); show(true); };
    async function picture(mode) {
      const p = now;
      if (T && T.isSilent(Date.now()) && T.hits(cardText(p, book).join(' '))) { say('Ова слика се не прави током изборне тишине.'); return; }
      const canvas = doc.createElement('canvas'); draw(canvas, p, book, tr);
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/png')), file = new win.File([blob], `grad-${p.g}.png`, { type: 'image/png' });
      if (mode === 'podeli') { await win.navigator.share({ files: [file], text: address(p) }); return; }
      const a = doc.createElement('a'); a.href = win.URL.createObjectURL(file); a.download = file.name; a.click(); win.setTimeout(() => win.URL.revokeObjectURL(a.href), 30000); say('Слика је сачувана.');
    }
    doc.addEventListener('click', (e) => {
      const more = e.target.closest('[data-svi]'), image = e.target.closest('[data-slika]'), a = e.target.closest('a[href^="grad.html?o="]');
      if (more) { const n = more.dataset.svi; all[n] = true; render(); const next = host.querySelectorAll(`section.n${n} .gr-row`)[STEP]; if (next) { next.tabIndex = -1; next.focus(); } return; }
      if (image) { picture(image.dataset.slika).catch((x) => { if (x.name !== 'AbortError') say('Слика није направљена. Пробај поново.'); }); return; }
      if (e.target.closest('[data-veza]')) { Promise.resolve().then(() => win.navigator.clipboard.writeText(address(now))).then(() => say('Веза је копирана.')).catch(() => say(`Веза: ${address(now)}`)); return; }
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault(); input.value = ''; open(`?o=${a.href.split('?o=')[1]}`);
    });
    input.addEventListener('input', () => { if (book) results(input.value); });
    $('gr-forma').addEventListener('submit', (e) => {
      e.preventDefault(); if (!book) return; const found = results(input.value), exact = found.filter((m) => fold(m[1]) === fold(input.value));
      if (found.length === 1 || exact.length === 1) { const m = exact[0] || found[0]; input.value = ''; input.blur(); open(`?o=${m[0]}`); }
      else if (found.length) say(`Нађено је ${many(found.length, 'место', 'места', 'места')}. Изабери једно са списка испод.`);
    });
    win.addEventListener('popstate', () => { all = {}; show(false); });
    show(false);
  }
  return { start, find, fold, town, front, readAddress, term, facts, cardText, draw, address, ordinary, MAY, many, day };
});
