/* Где запне: how far the recorded criminal proceedings got, and with which office each open one was last recorded.
   Stages, offices and terms are reviewed and computed in scripts/build_zastoj.py; the browser only counts days and draws.
   A long wait is never a claim that an office did nothing: every row says „у нашем запису". Nothing leaves the browser. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const DAY = 864e5, MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const daysText = (n) => `${num(n)} ${plural(n, 'дан', 'дана', 'дана')}`;
  const procText = (n) => `${n} ${plural(n, 'поступак', 'поступка', 'поступака')}`;
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function when(d) {
    const [y, m, day] = d.split('-').map(Number);
    if (day) return `${day}. ${m}. ${y}.`;
    return m ? `${MONTHS[m - 1]} ${y}.` : `${y}.`;
  }
  const utc = (iso) => Date.parse(`${iso}T00:00:00Z`);
  // A month or a year without a day is read as its last day, so the count is never too long.
  function high(d) {
    const [y, m, day] = d.split('-').map(Number);
    return day ? utc(d) : Date.UTC(m ? y : y + 1, m || 0, 0);
  }
  const today = (ms) => utc(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)));
  const wait = (row, now) => (row.k ? Math.max(0, Math.round((now - high(row.k.d)) / DAY)) : null);
  const waitText = (row, now) => { const n = wait(row, now); return n === null ? 'Без датума корака' : `${row.k.o ? 'Најмање ' : ''}${daysText(n)}`; };
  const longest = (rows, now) => rows.slice().sort((a, b) => (wait(b, now) === null ? -1 : wait(b, now)) - (wait(a, now) === null ? -1 : wait(a, now)) || a.i.localeCompare(b.i));
  const share = (c, n) => (n ? Math.round((c / n) * 100) : 0);

  const END = { odbaceno: ['одбачено или без основа', 'одлука тужилаштва'], obustavljeno: ['обустављено', 'одлука тужилаштва'], zastarelo: ['застарело', 'истекао рок за гоњење'], pomilovanje: ['помиловање', 'одлука председника Републике'], drugo: ['друго', ''] };
  // question: title, what our record lacks, the ordinary explanation, the question to send
  const ASK = {
    prijava: ['Пријава без забележене одлуке', 'У запису има кривичне пријаве, али нема одлуке тужилаштва.', 'Одлука је могла да буде донета а да није објављена. Тужилаштво можда чека налаз полиције или вештака.',
      (d) => `Да ли је донета одлука о кривичној пријави (у нашем запису: ${d})? Ако јесте, када и каква? Ако није, када је предузета последња радња?`],
    optuzni: ['Оптужни акт без забележеног почетка суђења', 'У запису има оптужнице или оптужног предлога, али нема првог рочишта.', 'Суд прво испитује оптужницу, а то и жалбе трају. Рочиште је могло да буде одржано без вести о томе.',
      (d) => `Да ли је по оптужном акту (у нашем запису: ${d}) заказано или одржано прво рочиште? Ако јесте, када?`],
    ukinuta: ['Укинута пресуда без забележеног новог суђења', 'Суд који је одлучивао о жалби укинуо је пресуду. Ново рочиште није у запису.', 'Ново суђење је могло да почне, па и да се заврши, а да га наши извори не помињу.',
      (d) => `Да ли је после укидања пресуде (у нашем запису: ${d}) почело ново суђење? Ако јесте, када, пред којим судом и докле је стигло?`],
    zalba: ['Прва пресуда без забележене одлуке о жалби', 'Првостепена пресуда је у запису, али не и шта је било после ње.', 'Ако нико није уложио жалбу, пресуда је постала правоснажна и нема шта да се чека.',
      (d) => `Да ли је пресуда (у нашем запису: ${d}) постала правоснажна? Ако је уложена жалба, када је о њој одлучено и како?`] };
  const GROUPS = [['', 'Сви'], ['tuz', 'Тужилаштва'], ['sud', 'Судови'], ['ostalo', 'Остало']];
  const inGroup = (office, g) => !g || (g === 'ostalo' ? office.g === 'drugi' || office.g === 'nema' : office.g === g);

  /* Offices with their rows, the longest wait first. „Извор не наводи" always comes last: it is not an office. */
  function offices(data, now, g) {
    return data.offices.filter((o) => inGroup(o, g)).map((o) => ({ o, rows: longest(data.rows.filter((r) => r.o === o.k), now), held: data.held.filter((r) => r.o === o.k) }))
      .sort((a, b) => (a.o.k === '-') - (b.o.k === '-') || (b.rows.length ? wait(b.rows[0], now) || 0 : -1) - (a.rows.length ? wait(a.rows[0], now) || 0 : -1) || a.o.h.localeCompare(b.o.h));
  }
  function readAddress(search, data) {
    const q = new URLSearchParams(search), g = q.get('vrsta') || '', o = q.get('organ') || '';
    return { vrsta: GROUPS.some((x) => x[0] === g) ? g : '', red: q.get('red') === 'dani' ? 'dani' : '', organ: data.offices.some((x) => x.k === o) ? o : '' };
  }
  function address(f) {
    const q = new URLSearchParams();
    for (const k of ['vrsta', 'red', 'organ']) if (f[k]) q.set(k, f[k]);
    return q.toString() ? `?${q}` : '';
  }

  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    let data = null, f = { vrsta: '', red: '', organ: '' }, all = false;
    const now = () => today(Date.now());
    const cites = (ids) => ids.map((id) => { const s = data.sources[id]; return s ? `<a href="${esc(s[2])}" target="_blank" rel="noopener">${esc(s[0])}${s[1] ? `, ${when(s[1])}` : ''}</a>` : ''; }).filter(Boolean).join(' ');
    const caseLink = (r) => `<a href="index.html#/slucaj/${encodeURIComponent(r.i)}">${esc(r.t)}</a>${r.n ? `<span class="zs-name">${esc(r.n)}</span>` : ''}`;
    const officeName = (k) => (data.offices.find((o) => o.k === k) || { h: '' }).h;

    function rowCard(r, withOffice) {
      const x = r.x, k = r.k;
      return `<li class="sd-card z-${r.z}"><h3>${caseLink(r)}</h3>
        <p class="sd-state"><span class="sd-tag">${esc(data.stages[r.z])}</span>${withOffice ? ` ${esc(officeName(r.o))}` : ''}</p>
        ${x ? `<p class="zs-new"><b>Постоји новији корак.</b> ${when(x.d)} ${esc(x.t)} <a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.p)}, ${when(x.pd)}</a></p><p class="sd-other">Још није унет у предмет, па овај поступак не бројимо.</p>`
        : `<p class="sd-wait">${waitText(r, now())}${k ? ' од последњег корака у нашем запису' : ' у нашем запису'}</p>`}
        ${k && !x ? `<p class="sd-last"><time>${when(k.d)}</time> ${esc(k.t)} <span class="sd-src">${cites(k.s)}</span></p>` : ''}
        ${r.v && !x ? `<p class="sd-last"><b>Последња вест о стању:</b> <time>${when(r.v.d)}</time> ${esc(r.v.t)} <span class="sd-src">${cites(r.v.s)}</span></p>` : ''}
        ${r.a ? `<p class="sd-next"><b>Већ заказано:</b> <time>${when(r.a[0])}</time> ${esc(r.a[1])}</p>` : ''}
        ${r.b ? `<p class="sd-other">${esc(r.b)}${r.e ? ` <span class="sd-src">${cites([r.e])}</span>` : ''}</p>` : ''}</li>`;
    }

    const oldCard = (r) => `<li class="sd-card z-${r.z}"><h3>${caseLink(r)}</h3><p class="sd-state"><span class="sd-tag">${esc(data.stages[r.z])}</span> по старом запису</p>
      ${[r.k, r.v].filter(Boolean).map((k) => `<p class="sd-last"><time>${when(k.d)}</time> ${esc(k.t)} <span class="sd-src">${cites(k.s)}</span></p>`).join('')}</li>`;

    function levels() {
      const u = data.funnel, held = data.held.filter((r) => r.g === 'kriv').length, ended = Object.values(u.e).reduce((a, b) => a + b, 0);
      const colors = ['prijava', 'istraga', 'optuznica', 'prvostepena', 'pravosnazno'];
      const parts = [['Осуда', u.f.osuda || 0, 'z-prvostepena'], ['Ослобађање', u.f.oslobadjanje || 0, 'z-pravosnazno'], ['Крај без пресуде', ended, 'z-bezpresude'], ['Још без забележеног краја', u.open, 'z-istraga']];
      $('zs-levak').innerHTML = `<h2>Докле стижу</h2>
        <p class="zs-warn"><b>Ово нису сви предмети у Србији.</b> Бројимо ${u.n} ${plural(u.n, 'кривични поступак', 'кривична поступка', 'кривичних поступака')} које је Досије изабрао да прати, јер се тичу власти, јавног новца, корупције и насиља. Зато ови бројеви не говоре како раде судови и тужилаштва у целини.</p>
        <ol class="zs-funnel">${u.l.map((x, i) => `<li class="z-${colors[i]}"><p><b>${x.c}</b> <span>${esc(x.h)}</span></p><div class="zs-bar" aria-hidden="true"><i style="width:${Math.max(1, (x.c / u.n) * 100)}%"></i></div>
          <p class="sd-muted">${esc(x.t)}${u.n === 100 ? '' : ` ${share(x.c, u.n)} од сто.`}${i ? ` ${u.l[i - 1].c - x.c} ${plural(u.l[i - 1].c - x.c, 'поступак', 'поступка', 'поступака')} у запису ${plural(u.l[i - 1].c - x.c, 'није стигао', 'нису стигла', 'није стигло')} довде.` : ''}</p></li>`).join('')}</ol>
        <h3>Како је завршено</h3>
        <div class="zs-split" aria-hidden="true">${parts.filter((p) => p[1]).map((p) => `<i class="${p[2]}" style="flex:${p[1]}"></i>`).join('')}</div>
        <ul class="zs-legend">${parts.map((p) => `<li class="${p[2]}"><b>${p[1]}</b> ${p[0]}</li>`).join('')}</ul>
        <p>Без пресуде је окончано ${procText(ended)}: ${Object.entries(u.e).map(([k, c]) => `${END[k][0]} ${c}`).join(', ')}.</p>
        <p class="sd-muted">Одбачена пријава није доказ да се ништа није десило, ни да јесте. Првостепена пресуда није коначна. ${held ? `За ${held} од ових поступака зна се новији корак који још није у предмету. Овде су бројани по старом запису, па је њихово стварно стање другачије.` : ''}</p>
        <details><summary>Шта није у овом бројању</summary><p>${u.nema} ${plural(u.nema, 'предмет нема', 'предмета немају', 'предмета нема')} забележен поступак пред тужилаштвом или судом. ${u.drugi} ${plural(u.drugi, 'поступак није кривични', 'поступка нису кривична', 'поступака није кривично')}: парнице, управни и дисциплински поступци. Изостављени су и ${[['prekr', 'прекршаји и привредни преступи'], ['drugo', 'провере и исказ без кривичног поступка'], ['strani', 'поступци ван Србије']].filter((x) => u.other[x[0]]).map((x) => `${x[1]} (${u.other[x[0]]})`).join(', ')}.</p><p>Један предмет може да има више поступака. Фазу сваког видиш на страни <a href="sudnica.html">Судница</a>.</p></details>`;
    }

    function headsBox(o) {
      if (o.g !== 'tuz' && o.g !== 'sud' || !o.f) return '';
      const list = (o.r || []).map((h) => `<li><b>${esc(h.n)}</b><span>${h.u.map(esc).join(', ')}</span><span><time>${when(h.od)}</time> до ${h.k === 'upisan' ? `<time>${when(h.do)}</time>` : h.k === 'kopija' ? `дана копије регистра, <time>${when(h.do)}</time>` : `<time>${when(h.do)}</time>, после тога регистар не каже`}</span><a href="${esc(h.s)}" target="_blank" rel="noopener">Извор: профил у регистру</a></li>`).join('');
      const gaps = o.r ? (o.j || []).map((g) => `${when(g[0])} до ${when(g[1])}`) : [];
      return `<div class="zs-heads"><h4>Ко је тада био на челу органа</h4>
        <p class="zs-warn">Бити на челу органа не значи да је та особа радила на предмету нити да га је успорила. О предмету одлучује поступајући судија или тужилац.</p>
        ${o.r ? `<p class="sd-muted">Од најстаријег последњег корака на овом списку (${when(o.f)}) до копије регистра (${when(data.copy)}).</p>${list ? `<ul>${list}</ul>` : ''}${gaps.length ? `<p class="sd-other"><b>Регистар не каже</b> ко је био на челу: ${gaps.join('; ')}</p>` : ''}`
        : `<p class="sd-other"><b>Регистар не каже.</b> Наша копија је читана ${when(data.copy).replace(/\.$/, '')}, а сви последњи кораци на овом списку су каснији.</p>`}</div>`;
    }

    function officeCard(x) {
      const { o, rows, held } = x, top = rows[0], days = top && top.k ? waitText(top, now()) : '';
      return `<details class="zs-office" data-organ="${esc(o.k)}"${f.organ === o.k ? ' open' : ''}><summary><span class="zs-title">${esc(o.h)}</span><span class="zs-sum">${procText(rows.length + held.length)}${days ? `, најстарији последњи корак пре <b>${days.toLowerCase()}</b>` : ''}</span></summary>
        <ul class="sd-cards">${rows.map((r) => rowCard(r)).join('')}${held.map((r) => rowCard(r)).join('')}</ul>${headsBox(o)}</details>`;
    }

    function board() {
      const flat = f.red === 'dani', keys = new Set(data.offices.filter((o) => inGroup(o, f.vrsta)).map((o) => o.k));
      const rows = flat ? longest(data.rows.filter((r) => keys.has(r.o)), now()) : [];
      $('zs-organi').innerHTML = `<h2>Где је био последњи корак</h2>
        <p class="zs-warn"><b>Дуго чекање у нашем запису није доказ да орган ништа не ради.</b> Уобичајени разлози: чека се доказ из друге државе, вештачење траје, суд има распоред и одлагања, или наш запис једноставно нема новији извор.</p>
        <p class="sd-muted">Сваки поступак је уписан код последњег органа који извор именује. То често није орган који је сада на потезу. На пример, после прве пресуде о жалби одлучује виши суд.</p>
        <div class="sd-chips" role="group" aria-label="Која врста органа">${GROUPS.map(([k, h]) => `<button type="button" data-vrsta="${k}" aria-pressed="${f.vrsta === k}">${h}</button>`).join('')}</div>
        <div class="sd-chips zs-order" role="group" aria-label="Поређај"><button type="button" data-red="" aria-pressed="${!flat}">По органу</button><button type="button" data-red="dani" aria-pressed="${flat}">Сви редом, најдуже прво</button></div>
        ${flat ? `<p class="sd-message" role="status">${procText(rows.length)}</p><ul class="sd-cards">${(all ? rows : rows.slice(0, 12)).map((r) => rowCard(r, true)).join('')}</ul>${all || rows.length <= 12 ? '' : `<button type="button" data-sve>Прикажи свих ${rows.length}</button>`}`
        : offices(data, now(), f.vrsta).map(officeCard).join('')}${data.old.length ? `<details class="zs-office" data-stari><summary><span class="zs-title">Стари записи без новијег извора</span><span class="zs-sum">${procText(data.old.length)}</span></summary><p class="zs-warn">Последњи корак је старији од пет година. Врло је могуће да је поступак одавно завршен, а да наш запис то не бележи. Зато овде не бројимо дане и не наводимо орган.</p><ul class="sd-cards">${data.old.map(oldCard).join('')}</ul></details>` : ''}`;
    }

    function asks() {
      const one = (q) => `<li class="sd-card"><h3>${caseLink(q)}</h3><p class="sd-state">${esc(officeName(q.o))}</p><p class="sd-wait">${waitText(q, now())}</p>
        <p class="sd-last"><time>${when(q.k.d)}</time> ${esc(q.k.t)} <span class="sd-src">${cites(q.k.s)}</span></p>
        <p class="zs-ask">${esc(ASK[q.q][3](when(q.k.d)))}</p><p class="sd-tools"><button type="button" data-kopiraj>Копирај питање</button><a href="trazi.html?predmet=${encodeURIComponent(q.i)}">Направи захтев</a></p></li>`;
      $('zs-pitanja').innerHTML = `<h2>Шта да питаш</h2><p>Ово су места где би се очекивао следећи корак, а у нашем запису га нема бар шест месеци. Можда се корак десио, а да га нисмо нашли. Копирај питање, отвори готов захтев и пошаљи га органу.</p>
        ${Object.entries(ASK).map(([k, a]) => { const rows = longest(data.questions.filter((q) => q.q === k), now()); return rows.length ? `<details class="zs-office"><summary><span class="zs-title">${a[0]}</span><span class="zs-sum">${procText(rows.length)}, најдуже <b>${waitText(rows[0], now()).toLowerCase()}</b></span></summary><p>${a[1]}</p><p class="zs-warn">${a[2]}</p><ul class="sd-cards">${rows.map(one).join('')}</ul></details>` : ''; }).join('')}
        <p class="sd-muted">Ако си странка у поступку који касни, имаш право на приговор. <a href="nadlezni.html?problem=sud-kasni">Види коме се обраћаш кад суд касни</a>.</p><p id="zs-poruka" class="sd-message" role="status" aria-live="polite"></p>`;
    }

    function rules() {
      $('zs-pravila').innerHTML = `<h2>Како је рађено</h2><details><summary>Дани, органи и имена</summary>
        <p>Дани се броје од последњег корака у нашем запису до данас. „Најмање” значи да знамо само месец, годину или дан објаве. Вест да поступак и даље траје не прекида бројање, али стоји на картици.</p>
        <p>Орган уписујемо само кад га извор именује. Кад извор каже само „суд” или „тужилаштво”, пише да орган није наведен.</p>
        <p>Имена руководилаца су из копије регистра Агенције за спречавање корупције, читане 26. и 27. октобра 2026. Узимамо само прво место у органу и вршиоце те функције. Од реформе из 2023. „јавни тужилац” није руководилац, већ сваки тужилац у тужилаштву, па те редове не приказујемо. Отворен мандат важи најдаље до дана копије.</p>
        <p>За најдуже поступке тражили смо новије вести 28. децембра 2026. Где смо нашли новији корак, он стоји на картици са извором и поступак се не броји.</p>
        <p>Знаш за новији корак? <a href="index.html#/doprinesi">Пошаљи извор</a>.</p></details>
        <p class="sd-muted">Стање записа: ${when(data.edition)} Осумњичени и оптужени нису криви док то не каже правоснажна пресуда.</p>`;
    }

    function draw() { levels(); board(); asks(); rules(); }
    const keep = () => win.history.replaceState(null, '', `${win.location.pathname}${address(f)}${win.location.hash}`);

    win.fetch('zastoj-data/osnova.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((value) => {
      data = value; f = readAddress(win.location.search, data);
      const u = data.funnel, by = (k) => u.l.find((x) => x.k === k).c;
      $('zs-uvod').textContent = `Од ${u.n} забележених кривичних поступака, до оптужног акта стигло је ${by('optuzni')}, до прве пресуде ${by('prva')}, а до правоснажне пресуде ${by('kraj')}.`;
      draw();
      const open = f.organ && doc.querySelector(`[data-organ="${f.organ}"]`);
      if (open) open.scrollIntoView();
      else if (win.location.hash) { const t = doc.getElementById(win.location.hash.slice(1)); if (t) t.scrollIntoView(); }
      $('zs-organi').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if ('vrsta' in b.dataset) { f.vrsta = b.dataset.vrsta; f.organ = ''; all = false; } else if ('red' in b.dataset) { f.red = b.dataset.red; f.organ = ''; all = false; } else if ('sve' in b.dataset) all = true; else return;
        const mark = 'vrsta' in b.dataset ? `[data-vrsta="${b.dataset.vrsta}"]` : 'red' in b.dataset ? `[data-red="${b.dataset.red}"]` : '.sd-cards > li:nth-child(13) a';
        keep(); board();
        const next = $('zs-organi').querySelector(mark);
        if (next) next.focus({ preventScroll: true });
      });
      $('zs-organi').addEventListener('toggle', (e) => {
        const k = e.target.dataset && e.target.dataset.organ;
        if (!k) return;
        if (e.target.open) f.organ = k; else if (f.organ === k) f.organ = '';
        keep();
      }, true);
      $('zs-pitanja').addEventListener('click', (e) => {
        const b = e.target.closest('[data-kopiraj]');
        if (!b) return;
        const text = b.closest('li').querySelector('.zs-ask').textContent;
        Promise.resolve(win.navigator.clipboard ? win.navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard')))
          .then(() => { b.textContent = 'Копирано'; $('zs-poruka').textContent = 'Питање је копирано.'; }, () => { $('zs-poruka').textContent = 'Копирање није успело. Означи питање и копирај га ручно.'; });
      });
    }).catch(() => { $('zs-uvod').textContent = 'Подаци нису учитани. Освежи страну или отвори Судницу.'; });
  }
  return { start, when, high, wait, waitText, longest, offices, readAddress, address, share, plural, ASK, END };
});
