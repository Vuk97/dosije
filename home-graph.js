/* Насловна: „Карта моћи". Преглед територија из territories.js, само читање, без измене података. */
(() => {
  'use strict';
  const SECTION_ID = 'home-power-map';
  const HOME_HASHES = ['', '#', '#/'];
  const GLOSSES = {
    people: 'Посланици, министри, функционери и друга лица са јавним улогама. Свака функција и страначка улога приказује се као посебна веза са извором и периодом.',
    parties: 'Странке, посланичке групе и изборне листе, одвојено од својих чланова и функционера.',
    institutions: 'Државни органи, локалне управе, агенције и друге организације. Функција особе не мења идентитет институције.',
    companies: 'Јавна и приватна предузећа. Власништво, директори и послови са државом имају засебне изворе и периоде.',
    media: 'Медији и редакције. Фирма која поседује медиј остаје фирма, повезана власничком везом.',
    'media-sector': 'Медији, редакције, емитери и издавачи. Област се преклапа са другим врстама актера.',
    platforms: 'Дигиталне платформе. Коришћење платформе не доказује власништво ни управљање.',
    other: 'Актери којима врста још није разрешена у подацима.'
  };
  const KINDS = { person:'особа', party:'странка', parliamentary_group:'посланичка група', electoral_list:'изборна листа', institution:'институција', company:'фирма', media:'медиј', platform:'платформа' };
  const LIST_LINKS = { people:['#/ljudi','Све особе у бази'], media:['#/mediji','Медији и утицај'], 'media-sector':['#/mediji','Медији и утицај'] };
  let cache = null, waiting = false;
  const isHome = () => HOME_HASHES.includes(location.hash);
  const ready = () => !window.DOSIJE_ROUTE_SLICE?.light && !!(window.DOSIJE_DATA && Array.isArray(window.DOSIJE_DATA.entities) && window.DOSIJE_TERRITORIES);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const plural = (n, f) => n % 10 === 1 && n % 100 !== 11 ? f[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? f[1] : f[2];
  const osoba = n => plural(n, ['особа','особе','особа']);
  const organizacija = n => plural(n, ['организација','организације','организација']);
  const veza = n => plural(n, ['веза','везе','веза']);
  const akter = n => plural(n, ['актер','актера','актера']);
  function model() {
    if (window.DOSIJE_ATLAS && typeof window.DOSIJE_ATLAS.model === 'function') { const m = window.DOSIJE_ATLAS.model(); if (m) return m; }
    const D = window.DOSIJE_DATA, rev = (D.meta && D.meta.revision) || null;
    if (!cache || cache.rev !== rev) cache = { rev, m: window.DOSIJE_TERRITORIES.compute(D) };
    return cache.m;
  }
  const entityHref = e => (e.type === 'person' ? '#/osoba/' : '#/subjekt/') + encodeURIComponent(e.id);
  const OUTCOMES = { UNKNOWN: 'Непознат исход', NOT_APPLICABLE: 'Није кривични предмет', CONVICTED_FINAL: 'Правноснажна осуда', ACQUITTED_FINAL: 'Правноснажно ослобађање', DISMISSED: 'Обустављен' };
  const RELTYPES = { DECLARED_INCOME: 'Приходи по пријавама', APPOINTMENT: 'Функције и именовања', DECLARED_SECURITIES: 'Хартије од вредности' };
  function dashboard(D) {
    const people = D.entities.filter(e => e.type === 'person').length;
    const orgs = D.entities.length - people;
    const reg = D.registryGraph || {};
    const tiles = [
      [people, 'особа у бази', '#/ljudi'],
      [orgs, 'организација и других субјеката', '#/subjekti'],
      [D.relations.length, 'записа односа', '#/mreza'],
      [D.cases.length, 'случајева и предмета', '#/slucajevi'],
      [D.sources.length, 'записа извора', '#/izvori'],
      [D.registryGraph ? (reg.profileCount || 0) + (reg.organizationCount || 0) : null, 'актера у регистарском графу', '#/registar-imovine']
    ].map(([n, l, href]) => `<a class="hg-tile" href="${href}"><strong>${n === null ? 'Није учитано' : n.toLocaleString('sr-RS')}</strong><span>${l}</span></a>`).join('');
    const bars = (rows, href) => {
      const max = Math.max(1, ...rows.map(r => r[1]));
      return `<div class="hg-chart">${rows.map(([label, n]) => `<a class="hg-bar-row" href="${href}"><span class="hg-bar-label">${esc(label)}</span><span class="hg-bar-track"><i style="width:${Math.max(2, Math.round(n / max * 100))}%"></i></span><span class="hg-bar-n">${(n || 0).toLocaleString('sr-RS')}</span></a>`).join('')}</div>`;
    };
    const outcomeRows = Object.entries((D.cases || []).reduce((acc, c) => { const k = c.legalOutcome || 'UNKNOWN'; acc[k] = (acc[k] || 0) + 1; return acc; }, {}))
      .sort((a, b) => b[1] - a[1]).map(([k, n]) => [OUTCOMES[k] || k, n]);
    const relRows = Object.entries((D.relations || []).reduce((acc, r) => { const k = (r.metadata || {}).relationshipType || 'OSTALO'; acc[k] = (acc[k] || 0) + 1; return acc; }, {}))
      .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => [k === 'OSTALO' ? 'Врста односа није означена' : (RELTYPES[k] || k), n]);
    const yearRows = Object.entries((D.sources || []).reduce((acc, s) => { const y = (s.publishedAt || '').slice(0, 4); if (/^\d{4}$/.test(y)) acc[y] = (acc[y] || 0) + 1; else acc['без датума'] = (acc['без датума'] || 0) + 1; return acc; }, {}))
      .sort((a, b) => (a[0] === 'без датума' ? -1 : b[0] === 'без датума' ? 1 : b[0].localeCompare(a[0]))).slice(0, 6);
    const degree = new Map();
    // Пријављени приход није веза моћи: не учествује у рангу „најповезанијих“.
    for (const r of D.relations || []) { if ((r.metadata || {}).relationshipType === 'DECLARED_INCOME') continue; degree.set(r.from, (degree.get(r.from) || 0) + 1); degree.set(r.to, (degree.get(r.to) || 0) + 1); }
    const topActors = [...degree.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([id, n]) => { const e = D.entities.find(x => x.id === id); return e ? { e, n } : null; }).filter(Boolean)
      .map(({ e, n }) => `<a class="hg-chip" href="${entityHref(e)}"><small>${esc(KINDS[e.type] || 'актер')}</small>${esc(e.name)}<b>${n}</b></a>`).join('');
    return `<div class="hg-dash">
      <div class="hg-tiles">${tiles}</div>
      <div class="hg-charts">
        <div class="hg-chart-card"><a class="hg-chart-head" href="#/slucajevi"><strong>Случајеви по исходу</strong><span>сви случајеви →</span></a>${bars(outcomeRows, '#/slucajevi')}</div>
        <div class="hg-chart-card"><a class="hg-chart-head" href="#/mreza"><strong>Везе по врсти</strong><span>цела мрежа →</span></a>${bars(relRows, '#/mreza')}</div>
        <div class="hg-chart-card"><a class="hg-chart-head" href="#/izvori"><strong>Извори по години објаве</strong><span>сви извори →</span></a>${bars(yearRows, '#/izvori')}</div>
      </div>
      ${topActors ? `<div class="hg-topactors"><span class="hg-hubs-label">Актери са највише веза у бази</span><div class="hg-hub-list">${topActors}</div></div>` : ''}
      <p class="hg-dash-note">${D.registryGraph ? 'Приказ укључује учитани регистарски граф.' : 'Приказ обухвата почетни скуп. Регистарски граф није учитан.'} Записи укључују различите врсте односа и приписане наводе. Непознат период остаје непознат. Број није мера утицаја или доказ кривице.</p>
    </div>`;
  }
  function build() {
    const D = window.DOSIJE_DATA, m = model(), names = new Map(D.entities.map(e => [e.id, e]));
    const cardsData = m.territories.filter(t => t.count > 0);
    const keyOf = id => id === 'media-sector' ? 'media' : id;
    const groups = new Map(cardsData.map(t => [keyOf(t.id), t]));
    const edges = [];
    for (const [key, n] of Object.entries(m.crossTerritory || {})) {
      const [a, b] = key.split('|'), ta = groups.get(a), tb = groups.get(b);
      if (ta && tb && n > 0) edges.push({ a: ta, b: tb, n });
    }
    edges.sort((x, y) => y.n - x.n);
    const maxN = edges.length ? edges[0].n : 1;
    const card = t => {
      const gloss = GLOSSES[t.id] || t.hint || '';
      const list = LIST_LINKS[t.id] || ['#/subjekti', 'Сви субјекти у бази'];
      const chips = (t.hubIds && t.hubIds.length ? t.hubIds : t.memberIds || []).slice(0, 4).map(id => {
        const e = names.get(id); if (!e) return '';
        return `<a class="hg-chip" href="${entityHref(e)}"><small>${esc(KINDS[e.type] || 'актер')}</small>${esc(e.name)}</a>`;
      }).join('');
      const split = [
        t.peopleCount ? `<span>${t.peopleCount} ${osoba(t.peopleCount)}</span>` : '',
        t.orgCount ? `<span>${t.orgCount} ${organizacija(t.orgCount)}</span>` : ''
      ].filter(Boolean).join('<i aria-hidden="true"></i>');
      return `<article class="hg-card" id="hg-card-${esc(t.id)}" style="--hg-color:${esc(t.color)}">
        <div class="hg-card-kicker"><span>${t.groupKind === 'ACTIVITY' ? 'ОБЛАСТ ДЕЛОВАЊА' : 'ВРСТА АКТЕРА'}</span><span class="hg-count">${t.count} ${akter(t.count)}</span></div>
        <h3>${esc(t.label)}</h3>
        <p class="hg-gloss">${esc(gloss)}</p>
        ${split ? `<p class="hg-split">${split}</p>` : ''}
        ${chips ? `<div class="hg-hubs"><span class="hg-hubs-label">Најповезанији у овој области</span><div class="hg-hub-list">${chips}</div></div>` : ''}
        <a class="hg-card-more" href="${list[0]}">${esc(list[1])} <span aria-hidden="true">→</span></a>
      </article>`;
    };
    const W = 760, H = 380, cx = W / 2, cy = 182, rx = W / 2 - 56, ry = 122;
    const pos = cardsData.map((t, i) => {
      const a = (-90 + i * 360 / cardsData.length) * Math.PI / 180;
      return { t, x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
    });
    const edgeSvg = edges.map(e => {
      const p = pos.find(v => v.t === e.a), q = pos.find(v => v.t === e.b); if (!p || !q) return '';
      const s = e.n / maxN;
      return `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" stroke="#8b8a7c" stroke-opacity="${(0.28 + s * 0.5).toFixed(2)}" stroke-width="${(1.4 + s * 5.2).toFixed(1)}" stroke-linecap="round"><title>${esc(e.a.label)} и ${esc(e.b.label)}: ${e.n} ${veza(e.n)} у бази</title></line>`;
    }).join('');
    const nodeSvg = pos.map(({ t, x, y }) => `<g class="hg-node" data-hg-scroll="hg-card-${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.label)}: ${t.count} ${akter(t.count)}. Пређите на карту области."><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="33" fill="${esc(t.color)}"></circle><text class="hg-node-count" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle">${t.count}</text><text class="hg-node-label" x="${x.toFixed(1)}" y="${(y + 50).toFixed(1)}" text-anchor="middle">${esc(t.short || t.label)}</text></g>`).join('');
    const strong = edges.slice(0, 3).map(e => `<li><span>${esc(e.a.short || e.a.label)} · ${esc(e.b.short || e.b.label)}</span><span class="hg-strong-n">${e.n} ${veza(e.n)}</span></li>`).join('');
    const steps = [
      ['Изаберите област', 'Карте изнад сажетују читаву базу. Свака води у свој део регистара.'],
      ['Кликните име', 'Најповезанија имена у области воде на профил са свим везама, изворима и датумима.'],
      ['Прочитајте изворе и датуме', 'Свака тврдња води до извора. Проверите значење везе и период важења.']
    ].map(([t, d], i) => `<li class="hg-step"><span class="hg-step-no">${i + 1}</span><div><strong>${esc(t)}</strong><span>${esc(d)}</span></div></li>`).join('');
    return `<section id="${SECTION_ID}" class="hg-root" aria-label="Карта моћи: преглед области и почетак истраживања">
      <header class="hg-head">
        <div>
          <div class="hg-eyebrow">Карта моћи · читав сајт на један поглед</div>
          <h2>Ко врши функције, ко послује, ко информише.</h2>
          <p>База се састоји из области моћи. Свака карта води у свој део базе, а свако име води на профил са везама, изворима и датумима. Веза има значење, смер и период; она сама није доказ кривице.</p>
        </div>
      </header>
      ${dashboard(window.DOSIJE_DATA)}
      <div class="hg-grid">${cardsData.map(card).join('')}</div>
      <div class="hg-atlas">
        <div class="hg-atlas-main">
          <h3>Мини-атлас области</h3>
          <p class="hg-atlas-sub">Чвор је област, а не географско место. Дебљина линије показује колико веза у бази прелази између две области.</p>
          <svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Мини-атлас: области моћи и број веза између њих">${edgeSvg}${nodeSvg}</svg>
        </div>
        <aside class="hg-atlas-aside">
          <h3>Најгушће везе између области</h3>
          ${strong ? `<ul class="hg-strong">${strong}</ul>` : '<p class="hg-atlas-sub">Везе између области нису доступне у текућем извозу.</p>'}
          <p class="hg-atlas-note">Линија броји везе у бази, не јачину утицаја. Кликните чвор да пређете на карту те области.</p>
        </aside>
      </div>
      <div class="hg-start">
        <div class="hg-start-copy">
          <h2>Почните овде.</h2>
          <p>Три корака да од насловне странице стигнете до извора.</p>
          <p class="hg-note"><strong>Присуство у графу не означава кривицу.</strong> Близина у мрежи не утврђује ни контролу ни одговорност. Веза приказује документован однос са извором и периодом.</p>
        </div>
        <ol class="hg-steps">${steps}</ol>
      </div>
      <div class="hg-links">
        <a class="hg-biglink" href="#/mreza"><span><strong>Цела мрежа веза</strong><span>Сви актери и све везе на једном месту, са филтерима врсте и периода.</span></span><em aria-hidden="true">→</em></a>
        <a class="hg-biglink" href="#/optuzeni"><span><strong>Јавна одговорност</strong><span>Осуде, улоге у предметима и наводи извора, одвојено по нивоу доказа.</span></span><em aria-hidden="true">→</em></a>
      </div>
    </section>`;
  }
  function insert() {
    const main = document.querySelector('main#main'); if (!main) return;
    const old = document.getElementById(SECTION_ID); if (old) old.remove();
    const html = build();
    // P1: табла и преглед области стоје ИСПОД мапе насловне, а не изнад ње.
    const map = main.querySelector('#home-map');
    if (map) map.insertAdjacentHTML('afterend', html);
    else {
      const intro = main.querySelector('.intro');
      if (intro) intro.insertAdjacentHTML('afterend', html);
      else main.insertAdjacentHTML('afterbegin', html);
    }
  }
  function mount() {
    if (!isHome()) return;
    if (!ready()) {
      if (!waiting) { waiting = true; window.addEventListener('load', mount); setTimeout(mount, 500); }
      return;
    }
    try { insert(); } catch (e) { /* подаци или DOM нису спремни; не прекидамо остатак странице */ }
  }
  window.addEventListener('hashchange', () => {
    const old = document.getElementById(SECTION_ID); if (old) old.remove();
    mount();
  });
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-hg-scroll]'); if (!trigger) return;
    event.preventDefault();
    const target = document.getElementById(trigger.getAttribute('data-hg-scroll'));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const trigger = event.target.closest ? event.target.closest('[data-hg-scroll]') : null; if (!trigger) return;
    event.preventDefault();
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  mount();
  // Поновно убацивање ако пуни рендер главне апликације уклони секцију док смо на насловној.
  if (typeof MutationObserver === 'function') {
    const host = document.getElementById('app');
    if (host) new MutationObserver(() => {
      if (isHome() && !document.getElementById(SECTION_ID)) mount();
    }).observe(host, { childList: true });
  }
})();
