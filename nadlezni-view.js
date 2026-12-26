/* „Ко је надлежан": draws the cards. The reader's name, address and facts stay in this page: nothing is
   stored, sent or written into the address. The address keeps only the problem, the area or the search. */
(() => {
  'use strict';
  const E = window.NadlezniEngine;
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const href = (v) => (/^https:\/\/[^\s"'<>]+$/.test(String(v || '')) ? String(v) : '#');
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : (a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many); };
  const FIELDS = [['organ', 'Орган', ''], ['mesto', 'Место', 'адреса, парцела или опис'], ['vreme', 'Време', 'датум и сат, или период'],
    ['cinjenice', 'Шта се догодило', 'само оно што је виђено или пише у документу', 6], ['dokazi', 'Докази и сведоци', 'фотографије, исправе, имена сведока', 3],
    ['ime', 'Име и презиме', ''], ['adresa', 'Адреса', ''], ['kontakt', 'Телефон или е-пошта (није обавезно)', ''], ['grad', 'Место писања', ''], ['datum', 'Датум', '']];
  let D = null, ix = null, state = { problem: '', oblast: '', q: '' }, edited = false;

  function readAddress() {
    const p = new URLSearchParams(location.search || (window.DOSIJE_PREDAJA ? window.DOSIJE_PREDAJA('nadlezni.html') : ''));
    const problem = p.get('problem') || '', oblast = p.get('oblast') || '';
    return { problem: D.problemi.some((c) => c.id === problem) ? problem : '', oblast: D.oblasti.some((o) => o[0] === oblast) ? oblast : '', q: (p.get('q') || '').slice(0, 120) };
  }
  function address(s) {
    const p = new URLSearchParams();
    for (const k of ['problem', 'oblast', 'q']) if (s[k]) p.set(k, s[k]);
    const text = p.toString();
    return text ? `nadlezni.html?${text}` : 'nadlezni.html';
  }
  function go(next, replace) {
    state = { problem: '', oblast: '', q: '', ...next };
    history[replace ? 'replaceState' : 'pushState'](null, '', address(state));
    draw(!replace);
  }

  /* One claim: what follows from the law, then the article, the words it rests on and the place to check them. */
  function claim(id) {
    const c = D.tvrdnje[id], law = D.zakoni[c.zakon];
    const where = law.vrsta ? law.ime : `${law.ime}${c.clan ? `, члан ${c.clan}` : ''}`;
    const latin = !/[а-џ]/i.test(c.citat);
    return `<li><p>${esc(c.tekst)}</p><details><summary>${esc(where)}</summary>`
      + `<blockquote${latin ? ' lang="sr-Latn"' : ''} translate="no">„${esc(c.citat)}“</blockquote>`
      + `<p class="nd-muted">${law.glasnik ? `${/^\d/.test(law.glasnik) ? 'Службени гласник РС ' : ''}${esc(law.glasnik)}. ` : ''}Прочитано ${esc(E.srDate(law.procitano))}${c.provera ? ` Друга провера ${esc(E.srDate(c.provera.dan))}` : ' Није проверено други пут.'}${law.napomena ? ` ${esc(law.napomena)}` : ''}</p>`
      + `<p class="nd-muted nd-reading-scope">Обухват читања извора: ${law.citanje === 'tekst' ? 'пун текст' : law.citanje === 'izvod' ? 'извод' : 'није утврђен'}.</p>`
      + `<p><a href="${esc(href(law.url))}" rel="noopener" aria-label="Отвори извор: ${esc(where)}">Отвори извор</a></p></details></li>`;
  }
  const claims = (ids) => (ids.length ? `<ul class="nd-claims">${ids.map(claim).join('')}</ul>` : '');
  const site = (key) => { const s = D.sajtovi[key]; return `<a class="nd-link" href="${esc(href(s.url))}" rel="noopener">${esc(s.ime)}</a>`; };
  const sites = (value) => { const keys = Array.isArray(value) ? value : value ? [value] : []; return keys.length ? `<p class="nd-links">${keys.map(site).join('')}</p>` : ''; };
  const SURE = { c: '', o: 'Запис нема крај, па не знамо сигурно да ли и данас траје.', u: 'Запис не потврђује да функција и данас траје.' };
  function heads(card) {
    const rows = card.prvi.vlast.map((k) => [k, D.celo[k]]).filter(([, h]) => h && h.h.length);
    if (!rows.length) return '';
    return `<div class="nd-heads"><h4>Ко је на челу, према запису</h4>${rows.map(([, h]) => `<p><b>${esc(h.t)}</b>: ${h.h.map((p) => `${esc(p[0])}${p[3] === 'vd' ? ' (вршилац дужности)' : ''}, ${esc(p[2])}. ${esc(SURE[p[1]] || '')}`).join('<br>')}${h.s === 'sukob' ? ' Записи се не слажу.' : ''}</p>`).join('')}`
      + `<p class="nd-muted">Стање на дан ${esc(E.srDate(D.edition))} Функција није доказ одговорности за твој случај. <a href="vlast.html?dan=${esc(D.edition)}">Извори су на страни Власт на дан</a>.</p></div>`;
  }
  const step = (n, title, body) => `<section class="nd-step"><h3><span aria-hidden="true">${n}</span>${title}</h3>${body}</section>`;

  function cardHtml(c) {
    const area = D.oblasti.find((o) => o[0] === c.oblast);
    const pages = c.slucajevi.map((id) => `<li><a href="index.html#/slucaj/${encodeURIComponent(id)}">${esc(D.slucajevi[id])}</a></li>`).join('');
    const ready = c.zahtevi.map((r) => `<li><a href="trazi.html?z=${encodeURIComponent(r[0])}">${esc(r[1])}</a><small>${esc(r[2])}</small></li>`).join('');
    return `<p class="nd-back"><a href="${esc(address({ oblast: c.oblast }))}" data-go='${esc(JSON.stringify({ oblast: c.oblast }))}'>‹ ${esc(area[1])}</a><a href="nadlezni.html" data-go="{}">Сви проблеми</a></p>
<h2>${esc(c.naslov)}</h2><p class="nd-lead">${esc(c.opis)}</p>${c.hitno ? `<p class="nd-urgent"><b>Хитно.</b> ${esc(c.hitno)}</p>` : ''}
${step(1, 'Коме се обраћаш', `<p class="nd-organ">${esc(c.prvi.organ)}</p><p>${esc(c.prvi.opis)}</p>${sites(c.prvi.sajtovi)}${claims(c.nadleznost)}${heads(c)}`)}
${step(2, 'У ком року мора да одговори', `${c.rokPotvrdjen ? '' : `<p class="nd-unknown"><b>Рок нисмо потврдили.</b> ${esc(c.rokNapomena || 'У ономе што смо прочитали рок за одговор није наведен.')}</p>`}${claims(c.rok)}`)}
${step(3, 'Шта да напишеш', `<p>Корисно је навести:</p><ul class="nd-list">${c.sadrzaj.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${claims(c.sadrzajTvrdnje)}<button type="button" id="nd-pisi" aria-expanded="false" aria-controls="nd-pismo">Састави допис</button><div id="nd-pismo" hidden></div>`)}
${step(4, 'Ако ћути или одбије', claims(c.cutanje))}
${step(5, 'Коме још можеш да се обратиш', c.dalje.map((d) => `<div class="nd-next"><h4>${esc(d.kome)}</h4><p>${esc(d.kad)}</p>${sites(d.sajt)}${d.trazi ? '<p class="nd-links"><a class="nd-link" href="trazi.html">Напиши захтев за документ</a></p>' : ''}${claims(d.tvrdnje)}</div>`).join(''))}
${pages || ready || c.trazi ? step(6, 'Шта о томе има у Досијеу', `${pages ? `<h4>Предмети из ове области</h4><ul class="nd-list">${pages}</ul>` : ''}${ready ? `<h4>Готови захтеви за документе</h4><ul class="nd-list">${ready}</ul>` : ''}${c.trazi ? '<p class="nd-links"><a class="nd-link" href="trazi.html">Сви готови захтеви</a></p>' : ''}<p class="nd-muted">Предмети су овде због исте области или истог органа. Нису доказ о твом случају.</p>`) : ''}
<p class="nd-links"><button type="button" id="nd-veza">Копирај везу до ове стране</button><span id="nd-veza-ok" role="status"></span></p>`;
  }

  function composer(c) {
    const box = $('nd-pismo');
    const input = ([key, label, hint, rows]) => `<label${rows ? ' class="nd-wide"' : ''} for="nd-f-${key}"><span id="nd-l-${key}">${label}</span>${rows ? `<textarea id="nd-f-${key}" rows="${rows}" placeholder="${hint}"></textarea>`
      : `<input id="nd-f-${key}" type="${key === 'datum' ? 'date' : 'text'}" autocomplete="off" placeholder="${hint}">`}</label>`;
    box.innerHTML = `<p class="nd-muted"><b>Подаци остају у овој страни прегледача.</b> Досије их не чува и не шаље. Кад затвориш страну, нестају. Пиши чињенице, не оптужбе. Име другог човека наведи само ако је неопходно и ако то можеш да поткрепиш.</p>
${c.pisma.length > 1 ? `<label for="nd-f-vrsta">Који допис<select id="nd-f-vrsta">${c.pisma.map((p, n) => `<option value="${n}">${esc(p.naziv)}</option>`).join('')}</select></label>` : ''}
<div class="nd-fields">${FIELDS.map(input).join('')}</div>
<label for="nd-tekst">Текст дописа. Може слободно да се мења.</label><textarea id="nd-tekst" rows="24" spellcheck="true"></textarea>
<p id="nd-rucno" class="nd-muted" hidden>Текст је ручно измењен. Поља га више не мењају. <button type="button" id="nd-vrati">Врати текст из поља</button></p>
<p class="nd-links"><button type="button" data-do="copy">Копирај</button><button type="button" data-do="print">Штампај</button><button type="button" data-do="txt">Преузми .txt</button><span id="nd-gotovo" role="status"></span></p>
<p class="nd-muted">Предај допис лично, поштом са повратницом или е-поштом. Сачувај доказ: печат, потврду или послату поруку.</p>`;
    const now = new Date();
    $('nd-f-datum').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const which = () => c.pisma[$('nd-f-vrsta') ? +$('nd-f-vrsta').value : 0];
    const write = () => {
      if (edited) return;
      const facts = Object.fromEntries(FIELDS.map(([key]) => [key, $(`nd-f-${key}`).value]));
      const text = E.letter(c, which(), facts);
      $('nd-tekst').value = window.DOSIJE_PISMO ? window.DOSIJE_PISMO.text(text) : text;
    };
    const choose = () => { $('nd-f-organ').value = which().primalac; $('nd-l-mesto').textContent = which().mesto || 'Место'; write(); };
    const mark = (on) => { edited = on; $('nd-rucno').hidden = !on; };
    FIELDS.forEach(([key]) => $(`nd-f-${key}`).addEventListener('input', write));
    if ($('nd-f-vrsta')) $('nd-f-vrsta').addEventListener('change', () => { mark(false); choose(); });
    $('nd-tekst').addEventListener('input', () => mark(true));
    $('nd-vrati').addEventListener('click', () => { mark(false); write(); });
    box.addEventListener('click', (event) => {
      const what = event.target.dataset && event.target.dataset.do;
      if (what) act(what, $('nd-tekst').value, c.id);
    });
    mark(false);
    choose();
  }
  async function copy(text, area) {
    if (navigator.clipboard) return navigator.clipboard.writeText(text);
    if (area.value === text) {
      area.focus(); area.select();
      if (!document.execCommand('copy')) throw new Error('copy');
      return undefined;
    }
    // The link is not the current search field value. Copy the requested text, not the query.
    const previous = document.activeElement;
    const temporary = document.createElement('textarea');
    temporary.value = text;
    temporary.readOnly = true;
    temporary.style.cssText = 'position:fixed;left:0;top:0;opacity:0;';
    document.body.appendChild(temporary);
    try {
      temporary.focus(); temporary.select();
      if (!document.execCommand('copy')) throw new Error('copy');
    } finally {
      temporary.remove();
      if (previous && previous.isConnected) previous.focus({ preventScroll: true });
    }
    return undefined;
  }
  async function act(what, text, id) {
    const say = (t) => { $('nd-gotovo').textContent = t; };
    try {
      if (what === 'copy') { await copy(text, $('nd-tekst')); say('Текст је копиран.'); }
      if (what === 'print') { $('nd-print').textContent = text; document.body.classList.add('nd-dopis'); window.print(); }
      if (what === 'txt') {
        const url = URL.createObjectURL(new Blob(['\ufeff' + text.replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url; a.download = `dopis-${id}.txt`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        say('Датотека је преузета.');
      }
    } catch (_) { say('Није успело. Означи текст и копирај га ручно.'); }
  }

  const tile = (c) => `<li class="nd-tile"><h3><a href="${esc(address({ problem: c.id }))}" data-go='${esc(JSON.stringify({ problem: c.id }))}'>${esc(c.naslov)}</a></h3><p>${esc(c.opis)}</p><p class="nd-who">${esc(c.prvi.organ)}</p></li>`;
  function draw(focus) {
    const card = D.problemi.find((c) => c.id === state.problem);
    edited = false;
    $('nd-q').value = state.q;
    $('nd-oblasti').innerHTML = [['', 'Све области'], ...D.oblasti].map(([id, name]) => `<button type="button" data-area="${id}" aria-pressed="${!card && !state.q && state.oblast === id}">${esc(name)}</button>`).join('');
    $('nd-kartica').hidden = !card;
    $('nd-lista').hidden = $('nd-poruka').hidden = Boolean(card);
    document.title = `${card ? `${card.naslov} | ` : ''}Ко је надлежан | Досије`;
    if (card) {
      $('nd-kartica').innerHTML = cardHtml(card);
      if (focus) { $('nd-kartica').focus({ preventScroll: true }); $('nd-kartica').scrollIntoView({ block: 'start' }); }
      return;
    }
    $('nd-kartica').innerHTML = '';
    let rows = D.problemi.filter((c) => !state.oblast || c.oblast === state.oblast);
    let note = `${rows.length} ${plural(rows.length, 'проблем', 'проблема', 'проблема')}. Изабери онај који личи на твој.`;
    if (state.q) {
      const found = E.search(ix, state.q).slice(0, 5);
      rows = found.filter((r) => r.score >= found[0].score * 0.25).map((r) => r.card);
      note = rows.length && !found[0].sure ? `Нисмо сигурни да за „${state.q}“ имамо одговор. Ово је најближе. Ако ниједно није твој проблем, изабери област или пробај другим речима.`
        : rows.length ? `За „${state.q}“ најближе је ово. Ако није то, пробај другим речима или изабери област.` : `За „${state.q}“ немамо припремљен одговор. Пробај другим речима или изабери област. Кад не знаш ко је надлежан, пошаљи допис општини и тражи да га проследи.`;
    }
    $('nd-poruka').textContent = note;
    $('nd-lista').innerHTML = rows.map(tile).join('');
  }
  function about() {
    const laws = Object.values(D.zakoni).sort((a, b) => a.ime.localeCompare(b.ime, 'sr'));
    const open = D.problemi.filter((c) => !c.rokPotvrdjen).length;
    $('nd-o').innerHTML = `<h2>Одакле су подаци</h2><p>Свака тврдња о закону има члан, кратак навод и везу ка тексту. Код ${open} од ${D.problemi.length} проблема рок за одговор грађанину нисмо потврдили, и то тамо пише. Прописи се мењају: пре него што рок почне да тече, провери важећи текст.</p>
<p>Ко је на челу органа узима се из записа Досијеа за ${esc(E.srDate(D.edition))} Опис проблема и предлог дописа саставио је Досије. Наводе из закона издвојио је делом алат за читање страна. Код ознаке „извод“ упореди навод са текстом на адреси.</p>
<details><summary>Прочитани извори (${laws.length})</summary><ul class="nd-list">${laws.map((l) => `<li><a href="${esc(href(l.url))}" rel="noopener">${esc(l.ime)}</a><small>${l.glasnik ? `${/^\d/.test(l.glasnik) ? 'Службени гласник РС ' : ''}${esc(l.glasnik)}. ` : ''}Прочитано ${esc(E.srDate(l.procitano))} ${l.citanje === 'tekst' ? 'Пун текст.' : 'Извод.'} ${esc(l.napomena || '')}</small></li>`).join('')}</ul></details>`;
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-go]');
    if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey) { event.preventDefault(); go(JSON.parse(link.dataset.go)); return; }
    const area = event.target.closest('[data-area]');
    if (area) { const id = area.dataset.area; go({ oblast: id }, true); const again = document.querySelector(`[data-area="${id}"]`); if (again) again.focus(); return; }
    if (event.target.id === 'nd-pisi') {
      const box = $('nd-pismo'), card = D.problemi.find((c) => c.id === state.problem);
      if (!box.innerHTML) composer(card);
      box.hidden = !box.hidden;
      event.target.setAttribute('aria-expanded', String(!box.hidden));
      event.target.textContent = box.hidden ? 'Састави допис' : 'Сакриј допис';
    }
    if (event.target.id === 'nd-veza') copy(new URL(address(state), location.href).href, $('nd-q')).then(() => { $('nd-veza-ok').textContent = 'Веза је копирана.'; }, () => { $('nd-veza-ok').textContent = 'Копирај адресу из прегледача.'; });
  });
  $('nd-forma').addEventListener('submit', (event) => { event.preventDefault(); const q = $('nd-q').value.trim(); go({ q }); if (matchMedia('(max-width: 640px)').matches) $('nd-poruka').scrollIntoView({ block: 'start' }); });
  window.addEventListener('afterprint', () => { document.body.classList.remove('nd-dopis'); $('nd-print').textContent = ''; });
  window.addEventListener('popstate', () => { state = readAddress(); draw(true); });

  fetch('nadlezni-data/osnova.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((data) => {
    D = data;
    ix = E.index(D.problemi);
    state = readAddress();
    about();
    draw(Boolean(state.problem));
  }).catch(() => { $('nd-poruka').textContent = 'Подаци тренутно нису доступни. Освежи страну или покушај касније.'; });
})();
