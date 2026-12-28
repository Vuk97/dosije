/* Посланици: the 250 members of the 15th Assembly, two side by side, and the questions worth checking.
   Every MP is drawn by the same code from the same fields. The data comes from scripts/build_poslanici.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const STEP = 30, MIRROR = 'https://imovina-funkcionera.online/funkcioner/';
  const AGENCY = id => `https://publicacas.acas.rs/#/acas/funkcionerIzvestajDetails/${id}`;
  const RIK = page => `https://www.rik.parlament.gov.rs/extfile/sr/files/additionalDocuments/822/554/Re%C5%A1enje%20o%20dodeli%20mandata%20narodnih%20poslanika%20Narodne%20skup%C5%A1tine.pdf#page=${page}`;
  const ASSEMBLY = id => `https://www.parlament.gov.rs/narodna-skupstina-/sastav/narodni-poslanici.${id}.891.html`;
  const SITTING = 'https://www.parlament.gov.rs/Prva_sednica_Narodne_skupstine_Republike_Srbije_u_Petnaestom_sazivu.54099.941.html';
  const RESIGN = 'https://www.parlament.gov.rs/Druga_sednica_Odbora_za_administrativno-bud%C5%BEetska_i_mandatno-imunitetska_pitanja.54129.941.html';
  const SHOW = { '': 'Све', funkcija: 'Има другу функцију без уписаног краја', predmet: 'Помиње се у предмету', pitanje: 'Има питање за проверу', veza: 'Повезан са регистром', nema: 'Није повезан са регистром' };
  const FILED = { '': 'Свеједно', 0: 'Ниједна у запису', 1: '1 до 4', 5: '5 до 9', 10: '10 и више' };
  const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj' };
  const fold = s => String(s || '').toLowerCase().replace(/[а-џčćšžđ]/g, c => LAT[c] || c);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = iso => { const p = String(iso || '').split('-').map(Number); return p.length === 3 ? `${p[2]}. ${p[1]}. ${p[0]}.` : p.length === 2 ? `${p[1]}. ${p[0]}.` : p[0] ? `${p[0]}.` : ''; };
  const out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
  /* 1 посланик, 2 посланика, 5 посланика */
  const many = (n, one, few, lot) => { const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : lot}`; };
  /* A source may be left out of the data during the election silence. */
  const from = (data, id) => data.izvori[id] ? out(data.izvori[id][2], data.izvori[id][1]) : '';
  const openPosts = m => m.fun.filter(f => !f[3]);

  function matches(m, f, asked) {
    if (f.lista && String(m.lista) !== f.lista) return false;
    const n = m.pri.length;
    if (f.pri === '0' && n || f.pri === '1' && !(n >= 1 && n <= 4) || f.pri === '5' && !(n >= 5 && n <= 9) || f.pri === '10' && n < 10) return false;
    if (f.uz === 'funkcija' && !openPosts(m).length || f.uz === 'predmet' && !m.pred.length || f.uz === 'pitanje' && !asked.has(m.id) || f.uz === 'veza' && !m.reg || f.uz === 'nema' && m.reg) return false;
    const words = fold(f.q).split(/[^a-z0-9]+/).filter(Boolean);
    if (!words.length) return true;
    const text = fold([m.ime, m.rik, ...m.fun.flat(), ...m.pred.map(p => p[1])].join(' '));
    return words.every(w => text.includes(w));
  }
  function counts(data) {
    const asked = new Set(data.pitanja.map(q => q.p)), of = list => ({
      n: list.length, veza: list.filter(m => m.reg).length, pri: list.filter(m => m.pri.length).length, fun: list.filter(m => openPosts(m).length).length,
      pred: list.filter(m => m.pred.length).length, pit: list.filter(m => asked.has(m.id)).length });
    return { sve: of(data.poslanici), liste: data.liste.map(l => ({ ...l, ...of(data.poslanici.filter(m => m.lista === l.id)) })) };
  }
  /* What the record does not hold, said the same way for everyone. */
  function missing(m, data) {
    const t = [];
    if (!m.reg) {
      if (m.necitko) t.push('У регистру постоји особа тог имена, али копија њене стране није читљива, па веза није направљена.');
      else if (!m.istoime) t.push('У копији регистра нема особе тог имена. Ко први пут ступа на функцију можда још није био уписан када је копија направљена.');
      else if (m.istoime === 1) t.push('У регистру постоји једна особа тог имена. Није потврђено да је то овај посланик, па њени подаци нису приказани.');
      else t.push(`У регистру постоји више особа са тим именом (${m.istoime}). Ништа их поуздано не раздваја, па ниједна није повезана.`);
    } else if (!m.pri.length) t.push('Регистар за ову особу не приказује ниједну пријаву.');
    t.push(`Копија регистра је од ${day(data.kopija)} Мандат је почео ${day(data.mandat)}, па пријава за овај мандат у њој не може да постоји.`);
    if (!m.dosije) t.push('Досије још нема свој запис о овој особи.');
    else if (!m.pred.length) t.push('Није учесник ниједног предмета у Досијеу.');
    return t;
  }

  const period = f => `${f[2] ? 'од ' + day(f[2]) : 'почетак није уписан'}${f[3] ? ` до ${day(f[3])}` : ', крај није уписан'}`;
  const ended = (f, data) => f[4] === 'saziv' ? ' <small>У копији регистра нема краја. Посланички мандати 14. сазива престали су најкасније првом седницом 15. сазива.</small>'
    : f[4] ? ` <small>Крај није из регистра: ${from(data, f[4])}</small>` : '';
  const postsHTML = (m, data) => m.fun.length ? `<ul class="po-red">${m.fun.map(f => `<li>${esc(f[0])}, ${esc(f[1])}<small>${period(f)}</small>${ended(f, data)}</li>`).join('')}</ul>` : '<p class="sd-muted">Нема уписаних функција у запису.</p>';
  const cell = (name, v) => `<td data-n="${name}">${v === null || v === undefined || v === '' ? 'није наведено' : esc(v)}</td>`;
  const filedHTML = m => m.pri.length ? `<table class="po-tabla po-slog"><thead><tr><th scope="col">Пријава</th><th scope="col">Непокретности</th><th scope="col">Возила</th><th scope="col">Приход годишње</th></tr></thead><tbody>${[...m.pri].reverse().map(p =>
    `<tr><th scope="row">${out(AGENCY(p[0]), day(p[1]))}<small>${esc(p[2])}</small></th>${cell('Непокретности', p[3] === null ? null : `${p[3]}${p[4] ? `, зграде ${p[4]}` : ''}${p[5] ? `, земљиште ${p[5]}` : ''}`)}${cell('Возила', p[6])}${cell('Приход годишње', p[7])}</tr>`).join('')}</tbody></table>
    <p class="sd-muted">Приход је само оно што долази из јавних извора, како га приказује регистар.</p>` : '<p class="sd-muted">Нема пријава у запису.</p>';
  const caseHTML = m => m.pred.length ? `<ul class="po-red">${m.pred.map(p => `<li><a href="index.html#/slucaj/${encodeURIComponent(p[0])}">${esc(p[1])}</a><small>Улога у запису: ${esc(p[2])}</small>${p[3] ? `<small>Стање: ${esc(p[3])}</small>` : ''}</li>`).join('')}</ul>` : '<p class="sd-muted">Нема предмета у запису.</p>';
  const eventHTML = (m, data) => m.dog.length ? `<ul class="po-red">${m.dog.map(e => `<li>${esc(e[1])}<small>${day(e[0])} ${e[2].map(s => from(data, s)).filter(Boolean).join(', ')}</small></li>`).join('')}</ul>` : '<p class="sd-muted">Нема забележених догађаја.</p>';
  const shares = m => m.udeli.length ? `<ul class="po-red">${m.udeli.map(u => `<li>${esc(u[0])}<small>${esc(u[1])}, ${esc(u[2])}</small></li>`).join('')}</ul>` : `<p class="sd-muted">${m.reg ? 'Последња пријава у копији не приказује уделе ни акције.' : 'Нема података.'}</p>`;

  function questionHTML(q, m, data, H = 'h3', withName = true) {
    return `<article class="po-pitanje"><span class="sd-tag">питање за проверу</span> <span class="sd-state">${esc(data.vrste[q.v])}</span>
      <${H}>${withName ? `<button type="button" class="sd-link" data-mp="${m.id}">${esc(m.ime)}</button>: ` : ''}${esc(q.t)}</${H}>
      <ul>${q.c.map(c => `<li>${out(c[1], c[0])}</li>`).join('')}</ul>
      <details><summary>Шта још може да објасни ово и како се проверава</summary>
        <p><strong>Обична објашњења.</strong></p><ul>${q.m.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <p><strong>Како је добијено.</strong> ${esc(q.r)}</p>
        <p><strong>Правило.</strong> ${out(q.l[1], q.l[0])}</p>
        <p><strong>Шта би решило питање.</strong> ${esc(q.d)}</p>
        <p class="po-zahtev"><strong>Текст за захтев Агенцији:</strong> ${esc(q.z)}</p>
        <p><a href="trazi.html">Направи захтев за документ</a></p>
        <p><strong>Веза са регистром.</strong> ${esc(data.osnovi[m.reg.osnov])}.</p>
      </details></article>`;
  }
  function personHTML(m, data) {
    const list = data.liste.find(l => l.id === m.lista), mine = data.pitanja.filter(q => q.p === m.id);
    return `<div class="sd-head"><h2 id="po-naslov" tabindex="-1">${esc(m.ime)}</h2><button type="button" data-zatvori>Затвори</button></div>
      <p>${esc(list.pun)}, ${m.red}. место на листи. Мандат је потврђен ${day(data.mandat)}</p>
      <p>${out(ASSEMBLY(m.id), 'Страна у Скупштини')} · ${out(RIK(m.str), 'Решење РИК-а')} · ${out(SITTING, 'Потврда мандата')}${m.dosije ? ` · <a href="index.html#/osoba/${encodeURIComponent(m.dosije)}">Запис у Досијеу</a>` : ''}</p>
      ${m.rik ? `<p class="sd-muted">У решењу РИК-а име је написано као „${esc(m.rik)}”, а у Скупштини као овде.</p>` : ''}
      ${m.ostavka ? `<p>Скупштински одбор је 30. новембра 2026. разматрао оставку на овај мандат. ${out(RESIGN, 'Седница одбора')}. Ко је дошао на то место, у нашем запису још нема.</p>` : ''}
      <h3>Веза са регистром Агенције</h3>
      ${m.reg ? `<p>${esc(m.reg.zasto)} ${out(MIRROR + m.reg.slug, 'Страна у огледалу регистра')}${m.reg.izvor && data.izvori[m.reg.izvor] ? `, ${from(data, m.reg.izvor)}` : ''}</p>` : '<p>Није повезан.</p>'}
      ${mine.length ? `<h3>Шта вреди проверити</h3>${mine.map(q => questionHTML(q, m, data, 'h4', false)).join('')}` : ''}
      <h3>Функције</h3>${postsHTML(m, data)}
      <h3>Пријаве имовине и прихода (${m.pri.length})</h3>${filedHTML(m)}
      <h3>Удели и акције</h3>${shares(m)}
      <h3>Предмети</h3>${caseHTML(m)}
      <h3>Забележено у Досијеу</h3>${eventHTML(m, data)}
      <p>${m.pom === null ? 'Број помињања у архиви вести није мерен.' : `Помињања у архиви вести: ${m.pom}.`}</p>
      <h3>Шта запис нема</h3><ul class="po-red">${missing(m, data).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
  const last = m => m.pri[m.pri.length - 1];
  const ROWS = [
    ['Изборна листа', (m, d) => esc(d.liste.find(l => l.id === m.lista).ime)],
    ['Веза са регистром', (m, d) => m.reg ? esc(d.osnovi[m.reg.osnov]) : 'није повезан'],
    ['Посланички мандат и раније', m => m.pre ? 'да' : 'не, према броју профила у Скупштини'],
    ['Функције без уписаног краја', m => m.reg ? openPosts(m).map(f => `${esc(f[0])}, ${esc(f[1])}`).join('<br>') || 'нема' : 'није познато'],
    ['Број уписаних функција', m => m.reg ? m.fun.length : 'није познато'],
    ['Број пријава', m => m.reg ? m.pri.length : 'није познато'],
    ['Последња пријава', m => m.pri.length ? out(AGENCY(last(m)[0]), day(last(m)[1])) : m.reg ? 'нема' : 'није познато'],
    ['Непокретности у њој', m => m.pri.length ? esc(last(m)[3] ?? 'није наведено') : 'није познато'],
    ['Возила у њој', m => m.pri.length ? esc(last(m)[6] ?? 'није наведено') : 'није познато'],
    ['Приход из јавних извора годишње', m => m.pri.length ? esc(last(m)[7] ?? 'није наведено') : 'није познато'],
    ['Предмети', m => m.pred.length ? m.pred.map(p => `<a href="index.html#/slucaj/${encodeURIComponent(p[0])}">${esc(p[1])}</a><small>${esc(p[2])}</small>`).join('') : 'нема у запису'],
    ['Питања за проверу', (m, d) => d.pitanja.filter(q => q.p === m.id).length || 'нема'],
    ['Помињања у архиви', m => m.pom ?? 'није мерено'],
  ];
  const compareHTML = (a, b, data) => `<div class="sd-head"><h2 id="po-naslov" tabindex="-1">Два посланика упоредо</h2><button type="button" data-zatvori>Затвори</button></div>
    <p class="sd-muted">Исти подаци за обоје. „Није познато” значи да посланик није повезан са регистром, а не да нема шта да пријави.</p>
    <table class="po-tabla po-dvoje"><thead><tr><th scope="col">Податак</th>${[a, b].map(m => `<th scope="col"><button type="button" class="sd-link" data-mp="${m.id}">${esc(m.ime)}</button></th>`).join('')}</tr></thead>
    <tbody>${ROWS.map(([name, f]) => `<tr><th scope="row">${name}</th><td>${f(a, data)}</td><td>${f(b, data)}</td></tr>`).join('')}</tbody></table>`;
  function cardHTML(m, data, asked, pair) {
    const open = openPosts(m), q = data.pitanja.filter(x => x.p === m.id).length;
    return `<li class="sd-card po-karta${q ? ' ima' : ''}"><h3><button type="button" data-mp="${m.id}">${esc(m.ime)}</button></h3>
      <p class="sd-state">${esc(data.liste.find(l => l.id === m.lista).ime)}</p>
      ${open.length ? `<p>${open.slice(0, 2).map(f => `${esc(f[0])}, ${esc(f[1])}`).join('. ')}${open.length > 2 ? `. Још ${open.length - 2}` : ''}</p>` : ''}
      <p class="sd-last">${m.reg ? `${many(m.pri.length, 'пријава', 'пријаве', 'пријава')}${m.pri.length ? `, последња ${day(last(m)[1])}` : ''}` : m.istoime > 1 ? 'У регистру постоји више особа са тим именом' : m.istoime ? 'Особа тог имена у регистру није потврђена као посланик' : 'У копији регистра нема тог имена'}</p>
      ${m.pred.length || q ? `<p class="sd-last">${[m.pred.length && many(m.pred.length, 'предмет', 'предмета', 'предмета'), q && many(q, 'питање за проверу', 'питања за проверу', 'питања за проверу')].filter(Boolean).join(', ')}</p>` : ''}
      <div class="po-dugmad"><button type="button" class="sd-soft" data-uporedi="${m.id}" aria-pressed="${pair.includes(m.id)}" aria-label="Упореди: ${esc(m.ime)}">Упореди</button></div></li>`;
  }
  const summary = c => `Од ${c.sve.n} посланика, ${c.sve.veza} је поуздано повезано са регистром Агенције${c.sve.pri === c.sve.veza ? ' и за све њих постоји бар једна пријава' : `, а за ${c.sve.pri} постоји бар једна пријава`}. За осталих ${c.sve.n - c.sve.veza} у копији регистра нема њиховог имена, или само име није довољно.`;
  function listsHTML(c) {
    const of = (n, all) => `${n} од ${all}`;
    return `<h2>По листама</h2><p class="sd-muted">Исте бројке за сваку листу, редом из решења РИК-а. Ово није поређење листа: ко је и раније био на функцији, има више трагова у регистру, а ко је нов, нема их још.</p>
      <table class="po-tabla po-slog"><thead><tr><th scope="col">Листа</th><th scope="col">Повезано са регистром</th><th scope="col">Има пријаву</th><th scope="col">Друга функција без уписаног краја</th><th scope="col">У предмету</th></tr></thead>
      <tbody>${c.liste.map(l => `<tr><th scope="row">${esc(l.ime)}<small>${many(l.n, 'посланик', 'посланика', 'посланика')}</small></th><td data-n="Повезано са регистром">${of(l.veza, l.n)}</td><td data-n="Има пријаву">${of(l.pri, l.n)}</td><td data-n="Друга функција без уписаног краја">${of(l.fun, l.n)}</td><td data-n="У предмету">${of(l.pred, l.n)}</td></tr>`).join('')}</tbody></table>`;
  }
  function rulesHTML(data) {
    const by = {}; for (const m of data.poslanici) if (m.reg) by[m.reg.osnov] = (by[m.reg.osnov] || 0) + 1;
    const free = data.poslanici.filter(m => !m.reg), n = f => free.filter(f).length;
    return `<h2>Како је рађено</h2>
      <p>Списак посланика је из ${out(RIK(1), 'решења РИК-а о додели мандата од 6. новембра 2026')}, а мандате је ${out(SITTING, 'Скупштина потврдила 17. новембра')}. То је почетни састав. Касније замене још нису уписане.</p>
      <p>Функције и пријаве су из копије регистра Агенције за спречавање корупције од ${day(data.kopija)}, прочитане у ${out('https://imovina-funkcionera.online/', 'огледалу регистра')}. Свака пријава има и везу ка оригиналу у Агенцији.</p>
      <h3>По чему је посланик повезан са регистром</h3>
      <ul class="po-red">${Object.keys(data.osnovi).map(k => `<li>${esc(data.osnovi[k])}: ${by[k] || 0}</li>`).join('')}<li>Није повезан, у копији нема тог имена: ${n(m => !m.istoime)}</li><li>Није повезан, једна особа тог имена без друге потврде: ${n(m => m.istoime === 1)}</li><li>Није повезан, више особа тог имена: ${n(m => m.istoime > 1)}</li></ul>
      <h3>Шта овде није приказано</h3>
      <p>Адресе, чланови породице, матични бројеви и фотографије нису приказани. Приватни приходи нису јавни део пријаве.</p>
      <p>Уочена грешка или погрешна веза исправља се чим се потврди. <a href="index.html#/metod">Метод Досијеа</a>.</p>
      <p class="sd-muted">Идеја и друго читање: ${out('https://www.poslanici.online/', 'poslanici.online')}, регистар 140 посланика Студентске листе. Одатле нису преузети подаци, текстови ни слике.</p>`;
  }
  function questionsHTML(data, kind) {
    const name = new Map(data.poslanici.map(m => [m.id, m])), rows = data.pitanja.filter(q => !kind || q.v === kind), n = k => data.pitanja.filter(q => q.v === k).length;
    return `<h2>Шта вреди проверити</h2>
      <p class="sd-lead">Записи укрштени истим правилом за све посланике. Ово су питања, не налази.</p>
      <p class="sd-muted">Питања постоје само за посланике повезане са регистром, па их нови посланици немају. Ред не значи тежину: прво иду питања са више независних записа, па она где је особа строже потврђена, па по имену. Сва питања су ручно упоређена са сачуваном копијом регистра 26. децембра 2026.</p>
      <div class="sd-chips" role="group" aria-label="Врста питања"><button type="button" data-vrsta="" aria-pressed="${!kind}">Све (${data.pitanja.length})</button>${Object.keys(data.vrste).map(k => `<button type="button" data-vrsta="${k}" aria-pressed="${kind === k}">${esc(data.vrste[k])} (${n(k)})</button>`).join('')}</div>
      ${rows.map(q => questionHTML(q, name.get(q.p), data)).join('')}`;
  }

  /* The address: ?p=1016 opens one, ?uporedi=1016,1487 opens two, the rest are filters. */
  function readAddress(search, data) {
    const s = new URLSearchParams(search), known = id => data.poslanici.some(m => m.id === id);
    const f = { q: (s.get('q') || '').slice(0, 80), lista: data.liste.some(l => String(l.id) === s.get('lista')) ? s.get('lista') : '', uz: SHOW[s.get('uz')] ? s.get('uz') : '', pri: FILED[s.get('pri')] ? s.get('pri') : '' };
    const pair = [...new Set((s.get('uporedi') || '').split(','))].filter(known).slice(0, 2);
    return { f, pair, person: known(s.get('p')) ? s.get('p') : '', kind: data.vrste[s.get('vrsta')] ? s.get('vrsta') : '' };
  }
  function writeAddress(state) {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries(state.f)) if (v) s.set(k, v);
    if (state.kind) s.set('vrsta', state.kind);
    if (state.person) s.set('p', state.person);
    if (state.pair.length) s.set('uporedi', state.pair.join(','));
    const text = s.toString().replace(/%2C/g, ',');
    return text ? '?' + text : '';
  }

  function start(win) {
    const doc = win.document, $ = id => doc.getElementById(id), box = $('po-dijalog');
    let data, asked, state, shown = STEP, opener = null;
    const go = hash => win.history.replaceState(null, '', win.location.pathname + writeAddress(state) + (hash ?? win.location.hash));
    const options = (el, list, value) => { el.innerHTML = list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); el.value = value; };
    function list() {
      const rows = data.poslanici.filter(m => matches(m, state.f, asked));
      $('po-poruka').textContent = rows.length ? `Приказано: ${many(rows.length, 'посланик', 'посланика', 'посланика')} од ${data.poslanici.length}.` : 'Нико не одговара свему што је изабрано. Поништи неки избор.';
      $('po-karte').innerHTML = rows.slice(0, shown).map(m => cardHTML(m, data, asked, state.pair)).join('');
      $('po-jos').hidden = rows.length <= shown;
    }
    function pairBar() {
      const bar = $('po-par'), name = id => data.poslanici.find(m => m.id === id).ime;
      bar.hidden = !state.pair.length;
      if (state.pair.length) bar.innerHTML = `<p>${state.pair.length === 1 ? `Изабрано: ${esc(name(state.pair[0]))}. Изабери још једног посланика.` : `${esc(name(state.pair[0]))} и ${esc(name(state.pair[1]))}`}</p>${state.pair.length === 2 ? '<button type="button" data-prikazi-par>Прикажи упоредо</button>' : ''}<button type="button" class="sd-soft" data-ponisti-par>Поништи</button>`;
    }
    function open(html, wide) {
      box.innerHTML = html; box.classList.toggle('po-siroko', !!wide);
      if (!box.open) { opener = doc.activeElement; box.showModal(); }
      box.scrollTop = 0; $('po-naslov').focus();
    }
    const showPerson = id => { state.person = id; go(); open(personHTML(data.poslanici.find(m => m.id === id), data)); };
    const showPair = () => { state.person = ''; go(); open(compareHTML(...state.pair.map(id => data.poslanici.find(m => m.id === id)), data), true); };
    const questions = () => { $('po-pitanja').innerHTML = questionsHTML(data, state.kind); };
    function draw() {
      const c = counts(data);
      $('po-zbir').textContent = summary(c);
      options($('po-lista'), [['', 'Све листе'], ...data.liste.map(l => [l.id, `${l.ime} (${l.n})`])], state.f.lista);
      options($('po-uz'), Object.entries(SHOW), state.f.uz);
      options($('po-pri'), [['', FILED['']], ...['0', '1', '5', '10'].map(k => [k, FILED[k]])], state.f.pri);
      $('po-q').value = state.f.q;
      list(); pairBar(); questions();
      $('po-liste').innerHTML = listsHTML(c); $('po-pravila').innerHTML = rulesHTML(data);
      if (state.person) showPerson(state.person); else if (state.pair.length === 2) showPair();
      else if (win.location.hash) { const at = $(win.location.hash.slice(1)); if (at) at.scrollIntoView(); }
    }
    doc.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !data) return;
      if (b.dataset.mp) showPerson(b.dataset.mp);
      else if (b.dataset.uporedi) {
        const id = b.dataset.uporedi;
        state.pair = state.pair.includes(id) ? state.pair.filter(x => x !== id) : [...state.pair, id].slice(-2);
        doc.querySelectorAll('[data-uporedi]').forEach(x => x.setAttribute('aria-pressed', state.pair.includes(x.dataset.uporedi)));
        pairBar(); go();
      } else if ('prikaziPar' in b.dataset) showPair();
      else if ('ponistiPar' in b.dataset) { state.pair = []; list(); pairBar(); go(); $('po-spisak').focus(); }
      else if ('zatvori' in b.dataset) box.close();
      else if ('vrsta' in b.dataset) { state.kind = b.dataset.vrsta; questions(); go(); const same = $('po-pitanja').querySelector(`[data-vrsta="${state.kind}"]`); if (same) same.focus(); }
      else if (b.id === 'po-jos') { const n = shown; shown += STEP; list(); const next = $('po-karte').children[n]; if (next) next.querySelector('button').focus(); }
      else if (b.id === 'po-ponisti') { state.f = { q: '', lista: '', uz: '', pri: '' }; for (const k of ['q', 'lista', 'uz', 'pri']) $('po-' + k).value = ''; shown = STEP; list(); go(); }
    });
    box.addEventListener('close', () => { state.person = ''; go(); if (opener && opener.isConnected) opener.focus(); });
    $('po-forma').addEventListener('submit', e => e.preventDefault());
    $('po-forma').addEventListener('input', () => { if (!data) return; state.f = { q: $('po-q').value, lista: $('po-lista').value, uz: $('po-uz').value, pri: $('po-pri').value }; shown = STEP; list(); go(); });
    win.fetch('poslanici-data/osnova.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
      data = d; asked = new Set(d.pitanja.map(q => q.p)); state = readAddress(win.location.search, d); draw();
    }).catch(() => { $('po-poruka').textContent = 'Подаци се нису учитали. Провери везу и освежи страну.'; });
  }
  return { start, fold, matches, counts, missing, personHTML, compareHTML, cardHTML, questionHTML, questionsHTML, listsHTML, rulesHTML, readAddress, writeAddress, summary, many, openPosts, ROWS };
});
