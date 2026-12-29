/* „Буџет твог места" (budzet.html): план расхода једног места, по становнику, поред места сличне величине.
   Подаци су у budzet-data (scripts/build_budzet.py). Метод и границе: docs/metod/budzet.md. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root.document) api.start(root);
}(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const safeHref = (u) => (/^https:\/\/(?:data\.gov|www\.pirot)\.rs\/[^\s"'<>\\]+$/.test(u || '') ? u : '');
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dec = (n) => (n >= 10 ? num(n) : n.toFixed(1).replace('.', ',').replace(/,0$/, ''));
  /* 1.234.567 → „1,2 милиона динара" */
  function money(n) {
    if (n >= 1e9) return `${dec2(n / 1e9)} милијарди динара`;
    if (n >= 1e6) return `${dec(n / 1e6)} ${/,/.test(dec(n / 1e6)) ? 'милиона' : many(Math.round(n / 1e6), 'милион', 'милиона', 'милиона')} динара`;
    return `${num(n)} динара`;
  }
  const dec2 = (n) => n.toFixed(2).replace('.', ',').replace(/,?0+$/, '');
  const many = (n, one, few, lot) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : lot; };
  const full = (t) => `${t.g ? 'Град' : 'Општина'} ${t.n}`;
  const did = (t) => (t.g ? 'планирао' : 'планирала');
  const per = (t, y, k) => t.y[y].k[k].s / t.p;
  const year = (t, asked) => (t.y[asked] ? asked : Object.keys(t.y).filter((y) => t.y[y].c).pop() || Object.keys(t.y).pop());

  function relation(own, mid) {
    if (!mid) return own ? 'већина сличних места овде нема ништа' : 'нема ништа, као већина';
    const x = own / mid;
    if (x > 10) return 'далеко више од средине';
    if (x >= 1.95) return `${dec(x)} пута више`;
    if (x >= 1.15) return `${Math.round((x - 1) * 100)} одсто више`;
    if (x > .85) return 'слично другима';
    return x < .05 ? 'скоро ништа' : `${Math.round((1 - x) * 100)} одсто мање`;
  }
  /* The one sentence. Over ten times the middle, a ratio says little (the middle is near zero), so both amounts are said. */
  function sentence(base, t, y, o, link) {
    const what = base.vrste[o.k][1], who = link ? `<a href="budzet.html?mesto=${t.c}&amp;godina=${y}">${esc(full(t))}</a>` : esc(full(t));
    return o.x > 10
      ? `${who} је за ${y}. ${did(t)} <strong>${num(o.v)} динара по становнику</strong> за ${what}. Половина места сличне величине планирала је мање од ${num(o.m)}.`
      : `${who} је за ${y}. ${did(t)} <strong>${dec(o.x)} пута више</strong> по становнику за ${what} него што је уобичајено у местима сличне величине.`;
  }
  function rows(list, code) {
    return `<ol class="bz-rows">${list.map((r) => `<li><b>${money(r[1])}</b><span>${esc(r[5] || 'Без назива намене')}${r[4] ? `, ${esc(r[4])}` : ''}</span>`
      + `<small>${esc(r[3])}. ${esc(r[6])} (${esc(r[7])}). Ред ${r[0]} у табели${r[9] ? '. Назив у табели не одговара шифри, па овај ред не рачунамо као одступање' : ''}.</small></li>`).join('')}</ol>`;
  }
  const source = (p, label) => (safeHref(p.u) ? `<a href="${esc(safeHref(p.u))}" rel="noopener">${label || (p.u.includes('data.gov.rs') ? 'Табела на порталу отворених података' : 'Табела на сајту града')}</a>` : '');
  function reason(base, k, x) {
    const w = x.r[0] && x.r[0][8], key = `${k}:${w}`, n = base.namene;
    return [key in n ? n[key] : k in n ? n[k] : n[w] || '', base.vrste[k][4]].filter(Boolean).join(' ');
  }
  function letter(t, y, k, x, base) {
    const list = x.r.slice(0, 3).map((r, i) => `${i + 1}. економска класификација ${r[7]} (${r[6].toLowerCase()}), ${r[3]}${r[5] ? `, намена „${r[5]}“` : ''}${r[2] ? `, број позиције ${r[2]}` : ''}, планирано ${num(r[1])} динара`);
    return `${full(t)}\nОвлашћеном лицу за информације од јавног значаја\n\nНа основу Закона о слободном приступу информацијама од јавног значаја тражим податке о следећим позицијама одлуке о буџету за ${y}. годину:\n\n${list.join('\n')}\n\n`
      + `За сваку позицију тражим копију аналитичке картице за ${y}. годину, из које се види коме је, када и колико плаћено, и копије ${k === 'kazne' ? 'пресуда, решења или поравнања' : k === 'dug' ? 'уговора о кредиту и плана отплате' : k === 'udruzenja' || k === 'pomoc' ? 'одлука о додели новца' : 'уговора и рачуна'} за пет највећих исплата.\n\n`
      + 'Копије молим електронском поштом. Личне податке грађана можете да зацрните.\n\nИме и презиме:\nАдреса:\nДатум:';
  }
  function odd(base, t, y, o) {
    const p = t.y[y], x = p.k[o.k], first = x.r[0], share = first ? Math.round(first[1] / x.s * 100) : 0, others = Math.round(x.o / x.s * 100);
    const before = Object.keys(t.y).filter((z) => z !== y && t.y[z].c).map((z) => [z, t.y[z].c.odd.find((q) => q.k === o.k && !q.b)]).find((z) => z[1]);
    return `<article class="bz-odd${o.b ? ' bz-booked' : ''}"><h3>${esc(base.vrste[o.k][0])}</h3>`
      + `<p class="bz-pair"><span><b>${num(o.v)}</b> динара по становнику</span><span><b>${num(o.m)}</b> средина за слична места</span></p>`
      + (o.b ? '<p><strong>Вероватно је само друго књижење.</strong> За исту намену, кад се саберу све врсте расхода, ово место планира слично као друга.</p>' : '')
      + `<p>${[share >= 50 ? `Један ред носи ${share} одсто овог новца.` : '', others >= 30 ? `${others} одсто не иде из општинске касе, него из других извора: од државе, из кредита, донација или новца пренетог из раније године.` : '', before ? `Одскакало је и у плану за ${before[0]}. годину.` : ''].filter(Boolean).join(' ')}</p>`
      + `<p class="bz-why"><strong>Може да буде сасвим обично.</strong> ${esc(reason(base, o.k, x))}</p>`
      + `<details><summary>Који редови то чине</summary>${rows(x.r)}<p>${source(p)}</p></details>`
      + `<details class="bz-ask"><summary>Затражи папире</summary><p>Свако може да тражи ове податке. Орган одговара у року од 15 дана. Допиши име и пошаљи.</p><textarea rows="12" aria-label="Текст захтева" spellcheck="false">${esc(letter(t, y, o.k, x, base))}</textarea><button type="button" data-copy>Копирај текст</button></details></article>`;
  }
  function kinds(base, t, y) {
    const p = t.y[y], order = Object.keys(base.vrste).sort((a, b) => p.k[b].s - p.k[a].s), top = Math.max(...order.map((k) => Math.max(per(t, y, k), p.c ? p.c.m[k] : 0)), 1);
    return `<div class="bz-kinds">${order.map((k) => {
      const x = p.k[k], own = per(t, y, k), mid = p.c ? p.c.m[k] : null, v = base.vrste[k];
      return `<details class="bz-kind"><summary><span class="bz-name">${esc(v[0])}</span><span class="bz-val"><b>${num(own)}</b> дин.</span>`
        + `<span class="bz-bar" aria-hidden="true"><i style="width:${(own / top * 100).toFixed(1)}%"></i>${mid === null ? '' : `<u style="left:${(mid / top * 100).toFixed(1)}%"></u>`}</span>`
        + `<span class="bz-rel">${mid === null ? `${(x.s / p.t * 100).toFixed(0)} одсто плана` : esc(relation(own, mid))}</span></summary>`
        + `<div class="bz-in"><p>${esc(v[2])}</p><p><strong>Шта се тиме плаћа:</strong> ${esc(v[3])}</p>`
        + `<p>Планирано је ${money(x.s)}, или ${(x.s / p.t * 100).toFixed(1).replace('.', ',')} одсто целог плана.${mid === null ? '' : ` Средина за слична места је ${num(mid)} динара по становнику.`}</p>`
        + (x.nes ? `<p>У ${money(x.nes)} од тога назив реда не одговара шифри. Рачунали смо по шифри.</p>` : '')
        + (x.r.length ? `<p><strong>Највећи редови:</strong></p>${rows(x.r)}` : '')
        + `<p><strong>Зашто се места разликују:</strong> ${esc(v[4])}</p><p>${source(p)}${base.pune.includes(y) ? ` · <a href="budzet.html?vrsta=${k}&amp;godina=${y}#bz-rang" data-rank="${k}">Поређај сва места</a>` : ''}</p></div></details>`;
    }).join('')}</div>`;
  }
  const RULERS = { predsednik: ['Председник општине', 'Градоначелник'], vece: ['Општинско веће', 'Градско веће'], skupstina: ['Скупштина општине', 'Скупштина града'], zajedno: ['Председник и веће', 'Градоначелник и веће'] };
  function rulers(t, y) {
    const p = t.y[y], list = Object.entries(p.v), all = list.reduce((s, [, v]) => s + v.s, 0);
    if (!list.length) return '';
    return `<h2>Председник, веће и скупштина</h2><p>Плате, накнаде, путовања, услуге и материјал за рад ових органа: <strong>${num(all / t.p)} динара по становнику</strong>, укупно ${money(all)}.${p.c ? ` Средина за слична места је ${num(p.c.mv)}.` : ''}</p>`
      + `<div class="bz-kinds">${list.map(([k, v]) => `<details class="bz-kind bz-ruler"><summary><span class="bz-name">${RULERS[k][t.g]}</span><span class="bz-val"><b>${num(v.s / t.p)}</b> дин.</span><span class="bz-rel">${money(v.s)}</span></summary><div class="bz-in">${rows(v.r)}</div></details>`).join('')}</div>`
      + '<p class="sd-muted">У малом месту исти број људи дели се на мање становника. Негде су накнаде и кабинет уписани код управе, па се овде не виде. Изборна година подиже трошак скупштине.</p>';
  }
  /* What moved most between two plans of the same town, in dinars of the time. */
  function moved(base, t, y) {
    const earlier = Object.keys(t.y).filter((z) => z < y).pop();
    if (!earlier) return '';
    const a = t.y[earlier], b = t.y[y];
    const list = Object.keys(base.vrste).map((k) => [k, a.k[k].s, b.k[k].s]).filter(([, m, n]) => Math.abs(n - m) >= .01 * b.t && (Math.max(m, n) >= 1.25 * Math.min(m, n))).sort((x, z) => Math.abs(z[2] - z[1]) - Math.abs(x[2] - x[1])).slice(0, 5);
    const pct = Math.round((b.t / a.t - 1) * 100);
    return `<h2>Шта се променило од плана за ${earlier}. годину</h2><p>Цео план ${pct ? `је ${Math.abs(pct)} одсто ${pct > 0 ? 'већи' : 'мањи'}` : 'је скоро исти'}: ${money(a.t)} за ${earlier}, ${money(b.t)} за ${y}. годину.</p>`
      + (list.length ? `<ul class="bz-moves">${list.map(([k, m, n]) => `<li><b>${esc(base.vrste[k][0])}</b> <span class="${n > m ? 'bz-up' : 'bz-down'}">${n > m ? 'више' : 'мање'}</span> ${money(m)} → ${money(n)}</li>`).join('')}</ul>` : '<p>Ниједна врста трошка није се много померила.</p>')
      + `<p class="sd-muted">Износи нису поправљени за раст цена. План може да буде усвојен на почетку године или измењен током ње. ${source(a, `Табела за ${earlier}.`)}</p>`;
  }
  function town(base, t, asked) {
    const y = year(t, asked), p = t.y[y], list = p.c ? p.c.odd : [], real = list.filter((o) => !o.b), size = base.velicine[t.b];
    const lead = real.length ? sentence(base, t, y, real[0]) : p.c ? `${esc(full(t))}: у плану за ${y}. ништа не одскаче много од места сличне величине.` : `${esc(full(t))} је за ${y}. ${did(t)} ${num(p.t / t.p)} динара по становнику.`;
    return `<h2 class="bz-town">${esc(full(t))}, план за ${y}.</h2><p class="bz-lead">${lead}</p>`
      + `<p>Цео план је ${money(p.t)}, или <strong>${num(p.t / t.p)} динара по становнику</strong>.${p.c ? ` Средина за још ${p.c.n} ${many(p.c.n, 'место', 'места', 'места')} ${size} је ${num(p.c.mt)}.` : ` За ${y}. годину имамо премало планова места сличне величине, па поређења нема.`}</p>`
      + (list.length ? `<h2>Шта одскаче</h2><p class="sd-muted">Ово су питања, а не закључци. Издвајамо само оно што је бар два пута веће од средине, а разлика је бар један одсто целог плана.</p>${list.slice(0, 5).map((o) => odd(base, t, y, o)).join('')}` : '')
      + `<h2>На шта иде новац</h2><p class="sd-muted">Динари по становнику.${p.c ? ' Усправна црта је средина: половина места сличне величине планира мање, половина више.' : ''} Додирни врсту да видиш шта значи и који су редови највећи.</p>${kinds(base, t, y)}`
      + rulers(t, y) + moved(base, t, y)
      + `<p class="bz-src">Извор: ${source(p, esc(p.f))}, преузето ${day(p.kad)} Становника: ${num(t.p)} (попис 2022). ${p.gap > .0005 ? `Збир расхода и збир прихода истог плана разликују се за ${dec2(p.gap * 100)} одсто. ` : 'Збир расхода слаже се са збиром прихода истог плана. '}${(p.beleske || []).map(esc).join(' ')}</p>`
      + `<p><a class="bz-go" href="grad.html?o=${t.c}">Шта још запис држи о овом месту</a></p>`;
  }
  const day = (iso) => String(iso).split('-').reverse().map((x) => `${Number(x)}.`).join(' ');

  function front(base) {
    const by = Object.fromEntries(base.mesta.map((m) => [m[0], { c: m[0], n: m[1], g: m[2], p: m[3] }]));
    return `<h2>Шта највише одскаче у плановима за ${base.godina}.</h2><p class="sd-muted">Једно по месту. Ово су питања, а не закључци. Обично објашњење стоји на страни места.</p>`
      + `<ol class="bz-front">${base.cudno.map(([c, k, x, v, m]) => `<li><p>${sentence(base, by[c], base.godina, { k, x, v, m }, true)}</p><p class="bz-why"><strong>Може да буде обично.</strong> ${esc(base.vrste[k][4])}</p></li>`).join('')}</ol>`;
  }
  /* The ranking by the whole plan (0), the three bodies (1) or one kind. */
  function rank(base, kind, y, size, all) {
    const names = Object.keys(base.vrste), at = kind === 'sve' ? 1 : kind === 'vlast' ? 2 : 3 + names.indexOf(kind);
    const by = Object.fromEntries(base.mesta.map((m) => [m[0], m]));
    const list = base.rang[y].filter((r) => size === '' || by[r[0]][4] === Number(size)).sort((a, b) => b[at] - a[at] || (by[a[0]][1] < by[b[0]][1] ? -1 : 1));
    const top = list[0] ? list[0][at] || 1 : 1, cut = all ? list : list.slice(0, 10);
    return `<ol class="bz-rank">${cut.map((r) => `<li><a href="budzet.html?mesto=${r[0]}&amp;godina=${y}" data-town="${r[0]}">${esc(by[r[0]][1])}</a><b>${num(r[at])}</b><span class="bz-bar" aria-hidden="true"><i style="width:${(r[at] / top * 100).toFixed(1)}%"></i></span></li>`).join('')}</ol>`
      + (list.length > cut.length ? `<button type="button" data-all>Прикажи свих ${list.length}</button>` : '');
  }
  function rankForm(base, kind, y, size) {
    const options = [['sve', 'Цео план'], ['vlast', 'Председник, веће и скупштина'], ...Object.entries(base.vrste).map(([k, v]) => [k, v[0]])];
    const pick = (id, label, list, on) => `<div class="sd-field"><label for="${id}">${label}</label><select id="${id}">${list.map(([v, n]) => `<option value="${v}"${String(v) === String(on) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
    return `<h2>Поређај места</h2><div class="sd-form bz-rform">${pick('bz-vrsta', 'По чему', options, kind)}${pick('bz-rgod', 'Година', base.pune.map((x) => [x, x]), y)}${pick('bz-velicina', 'Која места', [['', 'Сва'], ...base.velicine.map((n, i) => [i, `Места ${n}`])], size)}</div>`
      + '<p class="sd-muted" id="bz-ropis"></p><div id="bz-lista" aria-live="polite"></div>';
  }
  const rankNote = (base, kind) => (kind === 'sve' ? 'Динари по становнику, цео план.' : kind === 'vlast' ? 'Динари по становнику за рад председника или градоначелника, већа и скупштине.' : `Динари по становнику. ${base.vrste[kind][4]}`);
  function rules(base) {
    const n = base.mesta.length;
    return `<details class="bz-more"><summary>Како је рађено и шта не знамо</summary>`
      + `<p>Имамо планове ${n} ${many(n, 'места', 'места', 'места')}, оних која су табеле објавила на порталу отворених података или на свом сајту. Осталих места овде нема, међу њима ни Београда и Новог Сада. Већина планова је за 2020. и 2021. годину, а само за те две године има довољно места за поређење.</p>`
      + '<p>Сваку табелу смо проверили: да ли се редови слажу са збиром, да ли се расходи слажу са приходима истог плана, да ли неки ред сабира друге, и да ли је иста табела објављена двапут. Табелу која није прошла не користимо.</p>'
      + `<p>Поредимо само исту годину и места сличне величине: ${base.velicine.join(', ')}. Средина је медијана осталих места. Становника рачунамо по попису 2022, за све године, јер је то једини пребројан податак близу тих година (<a href="${esc(base.popis.url)}" rel="noopener">Републички завод за статистику</a>, преузето ${day(base.popis.got)}).</p>`
      + '<p>Врсту трошка одређује шифра коју је уписало само место. Два места исти посао некад упишу под различитом шифром. Зато за сваку ставку која одскаче гледамо и колико место укупно планира за исту намену. Ако је то слично другима, пишемо да је вероватно само друго књижење. Превоз путника издвајамо по намени и никад га не означавамо као одступање.</p>'
      + '<p>У плану су и новац од државе, кредити и новац пренет из раније године, ако их је место уписало. Нека места тај новац уписују тек кад стигне.</p></details>'
      + `<details class="bz-more"><summary>Табеле које нисмо користили (${base.van.length})</summary><ul class="bz-out">${base.van.map(([m, y, f, w, u]) => `<li><b>${esc(m)}${y ? `, ${y}.` : ''}</b> ${esc(w)}. ${safeHref(u) ? `<a href="${esc(u)}" rel="noopener">${esc(f)}</a>` : esc(f)}</li>`).join('')}</ul></details>`;
  }
  function address(search, base) {
    const q = new URLSearchParams(String(search || '')), pick = (k, ok) => (ok(q.get(k) || '') ? q.get(k) || '' : '');
    return { mesto: pick('mesto', (v) => base.mesta.some((m) => m[0] === v)), godina: pick('godina', (v) => base.godine.includes(v)), vrsta: pick('vrsta', (v) => v === 'sve' || v === 'vlast' || Object.prototype.hasOwnProperty.call(base.vrste, v)) };
  }

  async function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), say = (t) => { $('bz-poruka').textContent = t; };
    const get = async (name) => { const r = await win.fetch(`budzet-data/${name}.json`); if (!r.ok) throw new Error(name); return r.json(); };
    let base; const towns = {};
    try { base = await get('osnova'); } catch (_) { say('Подаци нису учитани. Освежи страницу.'); return; }
    const state = { ...address(win.location.search, base), velicina: '', sve: false };
    const collate = new Intl.Collator('sr');
    $('bz-mesto').insertAdjacentHTML('beforeend', [...base.mesta].sort((a, b) => collate.compare(a[1], b[1])).map((m) => `<option value="${m[0]}">${esc(m[1])}</option>`).join(''));
    $('bz-pravila').innerHTML = rules(base);

    function drawRank() {
      const y = $('bz-rgod').value, kind = $('bz-vrsta').value;
      $('bz-ropis').textContent = rankNote(base, kind);
      $('bz-lista').innerHTML = rank(base, kind, y, $('bz-velicina').value, state.sve);
    }
    async function draw(focus) {
      const main = $('bz-glavno'), pick = $('bz-godina');
      $('bz-mesto').value = state.mesto;
      if (!state.mesto) {
        pick.innerHTML = ''; pick.disabled = true; main.innerHTML = front(base); say(''); doc.title = 'Буџет твог места | Досије';
        return;
      }
      const asked = state.mesto;
      let t = towns[asked];
      if (!t) {
        say('Учитавање…');
        try { t = towns[asked] = await get(asked); } catch (_) { say('Подаци за ово место нису учитани. Пробај поново.'); return; }
        if (asked !== state.mesto) return;                     // a newer choice came first
      }
      const y = year(t, state.godina); state.godina = y;
      pick.innerHTML = Object.keys(t.y).map((z) => `<option${z === y ? ' selected' : ''}>${z}</option>`).join(''); pick.disabled = Object.keys(t.y).length < 2;
      main.innerHTML = town(base, t, y); say(''); doc.title = `${t.n}, буџет за ${y}. | Досије`;
      if (focus) { main.focus({ preventScroll: true }); $('bz-forma').scrollIntoView({ block: 'start' }); }
    }
    const write = () => { const q = new URLSearchParams(); if (state.mesto) { q.set('mesto', state.mesto); if (state.godina) q.set('godina', state.godina); } win.history.pushState(null, '', `budzet.html${[...q].length ? `?${q}` : ''}`); };
    const go = async (code, y) => { state.mesto = code; state.godina = y || ''; await draw(true); write(); };

    $('bz-rang').innerHTML = rankForm(base, state.vrsta || 'ugovor', base.pune.includes(state.godina) ? state.godina : base.godina, '');
    drawRank(); await draw(false);
    if (state.vrsta) $('bz-rang').scrollIntoView();
    $('bz-forma').addEventListener('submit', (e) => e.preventDefault());
    $('bz-mesto').addEventListener('change', (e) => { state.mesto = e.target.value; state.godina = ''; draw(false).then(write); });
    $('bz-godina').addEventListener('change', (e) => { state.godina = e.target.value; draw(false).then(write); });
    $('bz-rang').addEventListener('change', () => { state.sve = false; drawRank(); });
    win.addEventListener('popstate', () => { Object.assign(state, address(win.location.search, base)); draw(false); });
    doc.addEventListener('click', async (e) => {
      const el = e.target.closest('a,button'); if (!el || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (el.hasAttribute('data-all')) { state.sve = true; drawRank(); const next = $('bz-lista').querySelectorAll('a')[10]; if (next) next.focus(); return; }
      if (el.dataset.rank) { e.preventDefault(); $('bz-vrsta').value = el.dataset.rank; $('bz-rgod').value = state.godina; state.sve = false; drawRank(); $('bz-rang').scrollIntoView(); $('bz-vrsta').focus({ preventScroll: true }); return; }
      if (el.hasAttribute('data-copy')) {
        const box = el.previousElementSibling; let ok = true;
        try { await win.navigator.clipboard.writeText(box.value); } catch (_) { box.select(); ok = doc.execCommand('copy'); }
        el.textContent = ok ? 'Копирано' : 'Означи текст и копирај'; return;
      }
      const m = /^budzet\.html\?mesto=(\d{5})&godina=(\d{4})$/.exec(el.getAttribute('href') || '');
      if (m) { e.preventDefault(); go(m[1], m[2]); }
    });
  }
  return { start, sentence, relation, town, front, rank, rules, letter, address, money, num, year, reason };
}));
