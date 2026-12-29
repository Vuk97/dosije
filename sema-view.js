/* Препознај шему: draws the questions, the result, the list of schemes and the exercise. All texts come from
   sema-data/osnova.json (research/seme.json, checked against the record by scripts/build_sema.py). Nothing is sent. */
(function (root) {
  'use strict';
  const E = root.DOSIJE_SEMA, doc = root.document, $ = (id) => doc.getElementById(id);
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const NAMED = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const many = (n, one, few, more) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : more}`;
  const cased = (n) => many(n, 'предмет', 'предмета', 'предмета');
  function when(d) {
    if (!/^\d{4}(-\d\d){0,2}$/.test(d)) return d.replace('-', ' до ');
    const [y, m, day] = d.split('-').map(Number);
    return day ? `${day}. ${MONTHS[m - 1]} ${y}.` : m ? `${NAMED[m - 1]} ${y}.` : `${y}.`;
  }
  let D, state = { deo: 'pitanja', tema: '', answers: {}, sema: '', vezba: 0, tacno: 0, izbor: '' };
  const scheme = (id) => D.seme.find((s) => s.id === id);
  const tr = (s) => (root.DOSIJE_PISMO && root.DOSIJE_PISMO.text ? root.DOSIJE_PISMO.text(s) : s);

  function address() {
    if (state.deo === 'seme') return state.sema ? `?sema=${state.sema}` : '?seme=sve';
    if (state.deo === 'vezba') return `?vezba=${state.vezba + 1}`;
    return state.tema ? `?${E.write(D, state.tema, state.answers)}` : '';
  }
  function open(search) {
    const p = new URLSearchParams(search), read = E.read(D, search);
    state = { deo: 'pitanja', tema: '', answers: {}, sema: '', vezba: 0, tacno: 0, izbor: '' };
    if (read) Object.assign(state, read);
    else if (scheme(p.get('sema'))) Object.assign(state, { deo: 'seme', sema: p.get('sema') });
    else if (p.has('seme')) state.deo = 'seme';
    else if (/^[1-9]$/.test(p.get('vezba') || '') && D.vezbe[p.get('vezba') - 1]) Object.assign(state, { deo: 'vezba', vezba: p.get('vezba') - 1 });
  }
  function go(change, keep) {
    Object.assign(state, change);
    root.history[keep ? 'replaceState' : 'pushState'](null, '', root.location.pathname + address());
    draw(); $('sm-glavno').focus({ preventScroll: true });
    if ($('sm-glavno').getBoundingClientRect().top < 0) $('sm-glavno').scrollIntoView();
  }

  function sourceList(ids) {
    const link = ([title, who, day, url]) => `<a href="${esc(url)}" rel="noopener">${esc(who || title)}${day ? `, ${esc(when(day))}` : ''}</a>`;
    return ids.length === 1 ? `Извор: ${link(D.izvori[ids[0]])}` : `<details><summary>${many(ids.length, 'извор', 'извора', 'извора')} уз овај предмет</summary><ul class="sm-list">${ids.map((n) => `<li>${link(D.izvori[n])}</li>`).join('')}</ul></details>`;
  }
  function tie(v) {
    const c = D.predmeti[v.i];
    return `<article class="sm-tie"><h4><a href="index.html#/slucaj/${encodeURIComponent(v.i)}">${esc(c.n)}</a></h4>
<p><span class="sm-tag ${v.o}">${esc(D.osnovi[v.o])}</span>${v.k ? `<span class="sm-tag ishod">${esc(D.ishodi[v.k])}</span>` : ''}</p>
${v.r.map(([d, text]) => `<p>${d ? `<b>${esc(when(d))}</b> ` : ''}${esc(text)}</p>`).join('')}
${v.b ? `<small>${esc(v.b)}</small>` : ''}<small>Стање предмета${c.d ? ` (${esc(when(c.d))})` : ''}: ${esc(c.s)}</small>
<small>${sourceList(v.x)}</small><small class="sm-links"><a href="prica.html?predmet=${encodeURIComponent(v.i)}">Предмет за два минута</a>${c.z ? `<a href="trazi.html?predmet=${encodeURIComponent(v.i)}">Затражи документ о њему</a>` : ''}</small></article>`;
  }
  function ties(s, few) {
    const rank = { presuda: 0, organ: 1, mediji: 2 }, rows = [...s.veze].sort((a, b) => rank[a.o] - rank[b.o]);
    return rows.slice(0, few || rows.length).map(tie).join('') + (few && rows.length > few ? `<p><button type="button" data-sema="${s.id}">Види све предмете (${rows.length})</button></p>` : '');
  }
  const steps = (s) => `<ol class="sm-list">${s.koraci.map((k) => `<li>${esc(k)}</li>`).join('')}</ol>`;
  function three(s) {
    const text = `Молим копију за: ${s.dokumenti.join('; ')}. Захтев се односи на посао (упиши који) у периоду (упиши од када до када).`;
    return `<h3>Три следећа корака</h3><ol class="sm-three">
<li><h4>Затражи папир</h4><p>Тражи од ${esc(s.od)}:</p><ul class="sm-list">${s.dokumenti.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
<details><summary>Текст за твој захтев</summary><span class="sm-text">${esc(text)}</span><button type="button" data-kopija="${esc(text)}">Копирај текст</button> <span role="status"></span></details>
<p class="sm-links"><a href="trazi.html">Напиши захтев</a>${s.uzor ? `<a href="trazi.html?z=${encodeURIComponent(s.uzor)}">Погледај готов захтев из сличног предмета</a>` : ''}</p></li>
<li><h4>Обрати се надлежном</h4><ul class="sm-list">${s.organi.map((d) => `<li>${esc(d)}.</li>`).join('')}</ul><p class="sm-links"><a href="nadlezni.html?${esc(s.nadlezni)}">Како се пише и који рок важи</a></p></li>
<li><h4>Сачувај доказ</h4><p>${esc(s.cuvaj)}</p><p class="sm-links"><a href="sef.html">Очисти и закључај датотеке у Сефу</a></p></li></ol>`;
  }
  const law = (s) => `<details><summary>Правило које се овде додирује</summary><ul class="sm-list">${s.pravila.map(([text, act, url, day]) => `<li>${esc(text)} <a href="${esc(url)}" rel="noopener">${esc(act)}</a> (читано ${esc(when(day))})</li>`).join('')}</ul><p class="sd-muted">Наведено је само оно што смо прочитали у извору. Други прописи могу да важе.</p></details>`;
  const signs = (s) => Object.entries(D.znaci).filter(([, z]) => z.tezine[s.id]);
  const share = () => `<p class="sm-row"><button type="button" data-veza="1">Копирај везу</button><span role="status"></span></p>`;

  function start() {
    return `<h2>О чему је реч?</h2><ul class="sm-choices">${D.teme.map((t) => `<li><button type="button" data-tema="${t.id}"><b>${esc(t.ime)}</b><span>${esc(t.opis)}</span></button></li>`).join('')}</ul>`;
  }
  function question(id) {
    const n = Object.keys(state.answers).length;
    return `<div class="sm-card sm-ask"><p class="sm-step">${esc(D.teme.find((t) => t.id === state.tema).ime)}. Питање ${n + 1} од 6</p><h2>${esc(D.znaci[id].pitanje)}</h2>
<div class="sm-answers"><button type="button" data-odg="d">Да</button><button type="button" data-odg="n">Не</button><button type="button" data-odg="z">Не знам</button></div>
<p class="sm-row"><button type="button" class="sd-soft" data-nazad="1">Назад</button></p></div>`;
  }
  function result() {
    const r = E.rank(D, state.answers), yes = Object.keys(state.answers).filter((q) => state.answers[q] === 'd');
    const back = `<p class="sm-row"><button type="button" data-nazad="1">Промени последњи одговор</button><button type="button" data-pocetak="1">Почни испочетка</button></p>`;
    if (!r.top.length) {
      const s = r.slabo && scheme(r.slabo.id);
      return `<h2>Нема довољно знакова</h2><p class="sd-lead">${s ? `Један знак није довољан. Најближе је: ${esc(s.ime)}.` : 'Ниједан знак из питања није потврђен.'}</p>
${yes.length ? `<h3>Прво провери обично објашњење</h3><ul class="sm-signs">${yes.map((q) => `<li>${esc(D.znaci[q].znak)}<small>${esc(D.znaci[q].nevino)}</small></li>`).join('')}</ul>` : ''}
<p>То не значи да је све у реду. Можда само још не знаш довољно. Кад нађеш папир, врати се и одговори поново.</p>
${s ? `<p class="sm-row"><button type="button" data-sema="${s.id}">Види ову шему и предмете</button></p>` : ''}${back}${share()}`;
    }
    return `<h2>На шта ово личи</h2><p class="sd-muted">Поређано по знаковима које си потврдио. Личи не значи да јесте.</p>${r.top.map((x, n) => {
      const s = scheme(x.id);
      return `<section class="sm-card"><p class="sm-step">${n + 1}. по сличности, ${many(x.da.length, 'знак', 'знака', 'знакова')}</p><h2>${esc(s.ime)}</h2><p class="sd-lead">${esc(s.ukratko)}</p>
<h3>Знаци који се поклапају, и обично објашњење</h3><ul class="sm-signs">${x.da.map((q) => `<li>${esc(D.znaci[q].znak)}<small><b>Прво искључи:</b> ${esc(D.znaci[q].nevino)}</small></li>`).join('')}</ul>
${n ? `<p><button type="button" data-sema="${s.id}">Види како ради, предмете и кораке</button></p>` : `<details open><summary>Како то обично иде</summary>${steps(s)}</details>${three(s)}<h3>Забележени предмети (${s.veze.length})</h3>${ties(s, 3)}${law(s)}`}</section>`;
    }).join('')}${back}${share()}<p class="sd-muted">Веза носи само тему и слова да, не, не знам. Ништа о теби и ништа што си негде написао.</p>`;
  }
  function list() {
    return `<h2>Све шеме</h2><p class="sd-muted">${many(D.seme.length, 'шема', 'шеме', 'шема')} из ${cased(Object.keys(D.predmeti).length)}. Један предмет може да стоји у више шема.</p><ul class="sm-choices">${D.seme.map((s) => `<li><button type="button" data-sema="${s.id}"><b>${esc(s.ime)}</b><span>${esc(s.ukratko)}</span><span>${cased(s.veze.length)}</span></button></li>`).join('')}</ul>`;
  }
  function repeated(rows) {
    return `<ul class="sm-list">${rows.map((r) => `<li><a href="index.html#/osoba/${encodeURIComponent(r.i)}"><b>${esc(r.n)}</b></a><ul class="sm-list">${r.u.map(([c, role]) => `<li><a href="index.html#/slucaj/${encodeURIComponent(c)}">${esc(D.predmeti[c].n)}</a>: ${esc(role)}</li>`).join('')}</ul></li>`).join('')}</ul>`;
  }
  function one(s) {
    const count = (o) => s.veze.filter((v) => v.o === o).length;
    return `<p class="sm-row"><button type="button" class="sd-soft" data-seme="1">Све шеме</button></p><h2>${esc(s.ime)}</h2><p class="sd-lead">${esc(s.ukratko)}</p>
<h3>Како то обично иде</h3>${steps(s)}
<h3>Шта можеш да видиш, и обично објашњење</h3><ul class="sm-signs">${signs(s).map(([, z]) => `<li>${esc(z.znak)}<small>${esc(z.nevino)}</small></li>`).join('')}</ul>
${three(s)}${law(s)}
<h3>Забележени предмети (${s.veze.length})</h3><p class="sd-muted">Уз сваки стоји реченица из записа и ко то каже: пресуда или одлука суда ${count('presuda')}, орган ${count('organ')}, медији, удружења или посматрачи ${count('mediji')}. ${esc(s.granica || '')}</p>${ties(s)}
<h3>Ко се појављује у више ових предмета</h3><p class="sd-muted">Само учесници из записа, са улогом коју запис наводи. Понављање није кривица.</p>
${s.ponavljanja.length ? repeated(s.ponavljanja) : '<p>Ниједно име нема забележено учешће у два ова предмета.</p>'}
${s.tela.length ? `<details><summary>Органи и посматрачи који су поступали у више њих (${s.tela.length})</summary><p class="sd-muted">Њихов посао је да се ту појаве.</p>${repeated(s.tela)}</details>` : ''}${share()}`;
  }
  function exercise() {
    const x = D.vezbe[state.vezba], s = scheme(x.sema), right = state.izbor === x.sema, last = state.vezba === D.vezbe.length - 1;
    const options = x.ponudjeno.map((id) => `<li><button type="button" data-izbor="${id}"${state.izbor ? ' disabled' : ''}><b>${esc(scheme(id).ime)}</b><span>${esc(scheme(id).ukratko)}</span></button></li>`).join('');
    return `<h2>Вежбај око</h2><p class="sm-step">Прича ${state.vezba + 1} од ${D.vezbe.length}. Имена су изостављена, предмет је стваран.</p><div class="sm-card"><p class="sd-lead">${esc(x.tekst)}</p></div>
<h3>На коју шему личи?</h3><ul class="sm-choices">${options}</ul>${state.izbor ? `<div class="sm-card"><h3 class="${right ? 'sm-ok' : 'sm-no'}">${right ? 'Тако је.' : 'Ближе је нешто друго.'} ${esc(s.ime)}</h3>${tie(s.veze.find((v) => v.i === x.predmet))}
<p class="sm-row"><button type="button" data-sema="${s.id}">Види целу шему</button>${last ? `<button type="button" data-ponovo="1">Почни поново</button><b role="status">Погодио си ${state.tacno} од ${D.vezbe.length}.</b>` : '<button type="button" data-dalje="1">Следећа прича</button>'}</p></div>` : ''}`;
  }

  function draw() {
    const parts = [['pitanja', 'Одговори на питања'], ['seme', 'Све шеме'], ['vezba', 'Вежбај око']];
    $('sm-delovi').innerHTML = parts.map(([id, name]) => `<button type="button" data-deo="${id}" aria-pressed="${state.deo === id}">${name}</button>`).join('');
    $('sm-uvod').hidden = Boolean(state.tema || state.sema || state.deo === 'vezba');
    const q = state.deo === 'pitanja' && state.tema ? E.next(D, state.tema, state.answers) : '';
    $('sm-glavno').innerHTML = state.deo === 'seme' ? (state.sema ? one(scheme(state.sema)) : list()) : state.deo === 'vezba' ? exercise() : !state.tema ? start() : q ? question(q) : result();
  }
  async function copy(value, note) {
    try { await root.navigator.clipboard.writeText(value); note.textContent = tr('Копирано.'); } catch (_) { note.textContent = value; }
  }
  function click(e) {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset, clean = { tema: '', answers: {}, sema: '', izbor: '' };
    if (d.deo) go({ ...clean, deo: d.deo, vezba: 0, tacno: 0 });
    else if (d.tema) go({ ...clean, deo: 'pitanja', tema: d.tema });
    else if (d.odg) go({ answers: { ...state.answers, [E.next(D, state.tema, state.answers)]: d.odg } });
    else if (d.nazad) { const rows = Object.entries(state.answers); go(rows.length ? { answers: Object.fromEntries(rows.slice(0, -1)) } : clean); }
    else if (d.pocetak) go(clean);
    else if (d.sema) go({ ...clean, deo: 'seme', sema: d.sema });
    else if (d.seme) go({ ...clean, deo: 'seme' });
    else if (d.izbor) go({ izbor: d.izbor, tacno: state.tacno + (d.izbor === D.vezbe[state.vezba].sema ? 1 : 0) }, true);
    else if (d.dalje) go({ vezba: state.vezba + 1, izbor: '' });
    else if (d.ponovo) go({ vezba: 0, tacno: 0, izbor: '' });
    else if (d.veza) copy(new URL(address() || '?', root.location.href).href, b.nextElementSibling);
    else if (d.kopija) copy(tr(d.kopija), b.nextElementSibling);
  }
  root.fetch('sema-data/osnova.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((data) => {
    D = data; open(root.location.search); draw();
    $('sm-pravila').innerHTML = `<h2>Како је рађено</h2><p>Од ${D.ukupno} предмета у Досијеу, ${Object.keys(D.predmeti).length} стоји у некој шеми, јер то каже реченица самог предмета. Свака веза је прочитана ${esc(when(D.pregledano))} Предмети који се не уклапају остали су изван.</p>
<p>Шема се показује тек кад су потврђена бар два знака. Питања и тежине су направљени руком и проверени на четрдесет измишљених прича. Две невине приче са два јака знака и даље личе на шему. Зато уз сваки знак стоји обично објашњење.</p>
<p>Реченице из закона дошле су са стране <a href="nadlezni.html">Ко је надлежан</a>, где пише и дан читања. Закон о јавним набавкама и Закон о јавној својини нисмо могли да отворимо за ову страну, па из њих нема чланова.</p>`;
    $('sm-glavno').addEventListener('click', click); $('sm-delovi').addEventListener('click', click);
    root.addEventListener('popstate', () => { open(root.location.search); draw(); });
  }).catch(() => { $('sm-glavno').innerHTML = '<p class="sd-message">Подаци нису учитани. Освежи страну, или отвори <a href="index.html#/slucajevi">Предмете</a>.</p>'; });
}(window));
