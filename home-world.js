(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => Number(n).toLocaleString('sr-RS');
  const safeURL = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : ''; } catch { return ''; } };
  const sourceLinks = (ids, sources) => Array.from(new Set(Array.isArray(ids) ? ids : [])).map(id => sources.get(id)).filter(Boolean).map(s => {
    const url = safeURL(s.url);
    return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.publisher || 'Извор')} · ${esc(s.title || 'наслов није наведен')} · ${esc(s.publishedAt || 'датум објаве није наведен')} ↗</a>` : '';
  }).filter(Boolean).join('');

  function neededTimelineSources(rows, needed) {
    const matched = new Map();
    if (!needed.size) return matched;
    for (const source of rows) {
      const id = source?.id;
      if (needed.has(id)) matched.set(id, matched.has(id) ? null : source);
    }
    for (const [id, source] of matched) {
      if (!source || !safeURL(source.url)) matched.delete(id);
    }
    return matched;
  }
  function modelForView(data, onlyTimelineSources) {
    const entities = new Map((data.entities || []).map(e => [e.id, e]));
    const sourceRows = Array.isArray(data.sources) ? data.sources : [];
    const caseRows = data.cases || [];
    const datedGroups = onlyTimelineSources ? caseRows.map(item => window.DOSIJE_CASES_SCENE?.timelineGroups?.(item.events)?.dated || []) : null;
    let sources;
    if (datedGroups) {
      const needed = new Set();
      for (const dated of datedGroups) for (const {event} of dated) {
        if (Array.isArray(event.sourceIds)) for (const id of event.sourceIds) {
          if (typeof id === 'string' && id) needed.add(id);
        }
      }
      sources = neededTimelineSources(sourceRows, needed);
    } else {
      // Preserve the existing exported model's full source map.
      const sourceIdCounts = new Map();
      for (const source of sourceRows) {
        if (typeof source?.id === 'string' && source.id) sourceIdCounts.set(source.id, (sourceIdCounts.get(source.id) || 0) + 1);
      }
      sources = new Map(sourceRows.filter(s => sourceIdCounts.get(s?.id) === 1 && safeURL(s.url)).map(s => [s.id, s]));
    }
    const candidates = [...entities.values()].filter(e => e.type === 'person' && e.image);
    const metrics = window.DOSIJE_ACTOR_METRICS.build(data, {actorIds:new Set(candidates.map(e => e.id))});
    const people = candidates.map(entity => ({entity, count:metrics.forActor(entity.id).linkedEntityIds.size}))
      .filter(item => item.count)
      .sort((a,b) => b.count - a.count || a.entity.id.localeCompare(b.entity.id)).slice(0,4);
    const cases = caseRows.map((item,index) => {
      const dated = datedGroups?.[index] ?? (window.DOSIJE_CASES_SCENE?.timelineGroups?.(item.events)?.dated || []);
      const events = dated.filter(({event}) => Array.isArray(event.sourceIds) && event.sourceIds.some(id => sources.has(id)))
        .sort((a,b) => a.sortDate.localeCompare(b.sortDate) || a.index-b.index).map(({event})=>event);
      return {item, events};
    }).filter(x => x.events.length).sort((a,b) => b.events.length - a.events.length || a.item.id.localeCompare(b.item.id));
    // On the small home data the totals of the whole edition come with the slice.
    const whole = typeof window !== 'undefined' && data === window.DOSIJE_DATA && window.DOSIJE_ROUTE_SLICE?.light ? window.DOSIJE_ROUTE_SLICE.totals : null;
    return {people, cases, sources, entityCount:whole?.entities ?? entities.size, relationCount:whole?.relations ?? (data.relations || []).length, caseCount:(data.cases || []).length};
  }
  const on = name => typeof document !== 'undefined' && document.querySelector?.(`meta[name="${name}"]`)?.content === '1';
  /* The top of the home page, the same on the first paint and in the whole app: one box (kutija.js moves into [data-kutija];
     until then, and without it, the plain form asks „Питај"), then what is new, then the ways to look around. */
  function hero() {
    return `<section class="world-hero world-hero-box"><div class="world-hero-copy"><h1>Прати траг. <em>Провери причу.</em></h1>
      <p class="world-mission">Ко је на власти, докле су стигли предмети и где је отишао јавни новац у Србији. Свака тврдња има јавни извор. <a href="#/o-projektu">О пројекту</a></p>
      <div data-kutija><form class="world-ask" action="pitaj.html" method="get" role="search"><label for="world-ask-q">Шта те занима?</label><div><input id="world-ask-q" name="q" type="text" autocomplete="off" maxlength="300" placeholder="Име, питање или предмет" required><button type="submit">Покажи</button></div></form></div></div></section>`;
  }
  const day = iso => String(iso).split('-').reverse().map(Number).join('. ') + '.';
  function news() {
    const rows = (typeof window !== 'undefined' && window.DOSIJE_FIRST_VIEW?.news) || [];
    if (!rows.length) return '';
    return `<section class="world-news home-now" aria-labelledby="world-news-title"><div class="world-news-head"><h2 id="world-news-title">Ново у предметима</h2><a href="#/novo">Све ново у издању ↗</a></div><ul>${rows.map(([date, id, title, text, level, publisher, url]) =>
      `<li><time datetime="${esc(date)}">${esc(day(date))}</time><h3><a href="#/slucaj/${encodeURIComponent(id)}">${esc(title)}</a></h3><p>${esc(text)}</p><small>${level ? `${esc(level)} · ` : ''}${safeURL(url) ? `<a href="${esc(safeURL(url))}" rel="noopener noreferrer" target="_blank">${esc(publisher)} ↗</a>` : esc(publisher)}</small></li>`).join('')}</ul></section>`;
  }
  /* Every part of the base in one short list. A part without its data in this edition is left out. */
  function explore(counts, search, map) {
    const all = [['#/slucajevi','Предмети',1],['#/ljudi','Људи',1],['#/subjekti','Организације',1],['#/opstine','Општине',1],['#/mreza','Мрежа веза',1],['#/veza','Како су повезани',1],['#/hronologija','Хронологија',1],['#/godine','Године моћи',1],['#/novac','Новац',1],['#/imovina','Имовина',1],['#/mediji','Медији',1],
      ['#/konkursi','Новац за медије',on('dosije-official-registers')],['#/arhiva','Архива чланака',on('dosije-archive')],['#/izvori','Извори',1],['#/rokovi','Најаве и рокови',on('dosije-promises')],['#/obrasci','Обрасци',on('dosije-patterns')],['#/zakljucci','Закључци из доказа',on('dosije-conclusions')],['#/praznine','Празнине',on('dosije-gaps')],
      ['#/pokrivenost','Шта је покривено',1],['#/signali','Питања',1],['#/izbori','Избори 2026',on('dosije-official-registers')],['#/novo','Ново у издању',1]];
    return `<section class="world-explore" aria-labelledby="world-explore-title"><h2 id="world-explore-title">Разгледај сам</h2><p>${counts.map(([n, name]) => `<strong>${num(n)}</strong> ${name}`).join(', ')}.</p><ul>${all.filter(x => x[2]).map(([href, name]) => `<li><a href="${href}">${name}</a></li>`).join('')}</ul><p class="world-explore-more">${search}${map}</p></section>`;
  }
  // Three short ways in. scripts/checks.d/91-trazi.sh checks that every address leads somewhere.
  const PATHS = [
    ['Новинар', [['sklopi.html?predmet=novi-sad','Хронологија и актери предмета Нови Сад'],['trazi.html?predmet=generalstab-cultural-status-trial','Захтеви за документа у предмету Генералштаб'],['pitaj.html?q='+encodeURIComponent('Које функције је имао Синиша Мали'),'Које функције је имао Синиша Мали?']]],
    ['Истраживач', [['#/podaci','Преузми скупове података'],['vlast.html?dan=2014-06-01&uporedi=2024-06-01','Упореди власт 2014. и 2024. године'],['lupa.html','Провери обрасце у јавним записима']]],
    ['Грађанин', [['#/opstine','Пронађи своју општину'],['pitaj.html?q='+encodeURIComponent('Ко је био министар здравља 2023?'),'Ко је био министар здравља 2023?'],['trazi.html','Затражи документ од органа']]]
  ];
  const paths = () => `<div class="world-paths">${PATHS.map(([who,links]) => `<div class="world-path"><h3>${who}</h3><ul>${links.map(([href,text]) => `<li><a href="${esc(href)}">${esc(text)}</a></li>`).join('')}</ul></div>`).join('')}</div>`;
  // What a reader can do, on both the first paint and the full home page.
  function actions() {
    const items = [['pitaj.html','Питај','Одговор на питање постављено обичним речима, са изворима'],['grad.html','Провери свој град','Све што запис држи о твом месту, на једној страни'],['budzet.html','Буџет твог места','Шта твоје место планира да плати, по становнику, уз слична места'],['zastoj.html','Где запне','Докле стигну предмети и када је био последњи корак'],['cutanje.html','Исти дан у насловима','Исти предмет код разних медија, један поред другог'],['ekipa.html','Из установе у установу','Ко је заједно прешао и ко се вратио на исто место'],['sema.html','Препознај шему','Шест питања о чудном тендеру, продаји или притиску'],['sto.html','Истражни сто','Закачи људе, фирме и предмете и види шта их повезује'],['ustanova.html','Рентген установе','Ко је водио твоју школу, болницу или предузеће'],['prica.html','Предмет за два минута','Сваки предмет у неколико картица, са извором уз сваку'],['film.html','Предмет као филм','Кратак видео са изворима, који правиш на свом телефону'],['vremeplov.html','Времеплов','Повуци кроз године од 2000. и гледај шта се мења'],['poslanici.html','Посланици','Свих 250, упореди било која два'],['provera.html','Шта вреди проверити','Функционери твог места и оно што пријаве не објашњавају'],['sat.html','Шта истиче','Докле траје који притвор и шта застарева'],['sudnica.html','Судница','Докле је стигао сваки предмет и колико дуго нема новог корака'],['dodatak.html','Досије уз вест','Док читаш вест, поред ње видиш шта запис каже о људима и предметима'],['skener.html','Скенер докумената','Отвори уговор, одлуку или слику папира и види шта запис зна о њему'],['rentgen.html','Рентген чланка','Налепи вест и види шта запис каже о свима у њој'],
      ['nadlezni.html','Ко је надлежан','Који орган мора да поступи, у ком року и шта да му напишеш'],['trazi.html','Затражи документ','Готов захтев органу за оно што не знамо'],
      ['sef.html','Сеф за доказе','Очисти слике и документе, закључај их и опиши пре него што их неком даш'],
      ['prati-novac.html','Прати новац','Сваки забележен траг јавног новца, са извором'],['posle-promene.html','Шта се померило','Који предмети имају нов корак после избора, а који стоје'],
      ['novine.html','Зидне новине','Лист о твом месту на једној страни, за штампу'],['sklopi.html','Склопи досије','Људи, фирме и предмети у једној хронологији'],['vlast.html','Власт на дан','Ко је држао кључне функције тог дана'],['lupa.html','Лупа','Истраживачки алати над јавним записима'],['dzep.html','Досије у џепу','Предмети, праћење и пет питања дана на телефону, и без интернета'],
      ['en/','English','Предмети преведени на енглески, са изворима']];
    return `<section class="world-actions" aria-labelledby="world-actions-title"><h2 id="world-actions-title">Сви алати</h2><ul>${items.map(([href,name,text]) => `<li><a href="${href}"><strong>${name}</strong><span>${text}</span></a></li>`).join('')}</ul>${paths()}<p class="world-vote"><a href="izbori-27.html">Председнички избори 27. децембра ↗</a></p></section>`;
  }
  function model(data) { return modelForView(data, false); }
  function render(data, mapHTML) {
    // A small catalogue uses the original path; the extra event-ID pass
    // only amortizes when avoiding a much larger set of URL parses.
    const neededOnly = Array.isArray(data.sources) && data.sources.length >= 4096;
    const m = modelForView(data, neededOnly), featured = m.cases[0], others = m.cases.slice(1,4);
    const timeline = featured ? `<section class="world-chronicle" aria-labelledby="world-chronicle-title"><div class="world-section-head"><div><span class="world-kicker">02 / ПРАТИ ПРЕДМЕТ</span><h2 id="world-chronicle-title">Шта се после догодило?</h2><p>Записи из хронологије, са датумом и извором. Отвори предмет за цео ток и његова ограничења.</p></div><a href="#/slucajevi">Сви предмети ↗</a></div><div class="world-case-board"><div class="world-case-cover"><span class="world-kicker">ИЗДВОЈЕНА ХРОНОЛОГИЈА</span><h3>${esc(featured.item.title)}</h3><p>${esc(featured.item.status?.label || 'Стање није утврђено')}</p><small>Стање према извору: ${esc(featured.item.status?.asOf || 'датум није наведен')}</small>${featured.item.unknownNote ? `<p class="world-unknown">${esc(featured.item.unknownNote)}</p>` : ''}<a href="#/slucaj/${encodeURIComponent(featured.item.id)}">Отвори цео предмет ↗</a></div><ol class="world-timeline">${featured.events.slice(-3).map((e,i) => `<li><span class="world-step">0${i+1}</span><div><time>${esc(e.date)}</time><p>${esc(e.text || 'Опис записа није наведен.')}</p><div class="world-sources">${sourceLinks(e.sourceIds,m.sources)}</div></div></li>`).join('')}</ol></div><p class="world-method">Приказано записа: ${num(Math.min(3,featured.events.length))} од ${num(featured.events.length)} унетих записа са пуним датумом догађаја и повезаним извором. Приказани су најскорији из тог избора; хронологија није нужно потпуна. Избор предмета прати број тих записа, не важност или исход.</p>${others.length ? `<div class="world-case-index">${others.map(({item,events},i) => `<a href="#/slucaj/${encodeURIComponent(item.id)}"><span>0${i+1} / ПРЕДМЕТ</span><strong>${esc(item.title)}</strong><small>${num(events.length)} датираних записа са извором · ${esc(item.status?.asOf || 'датум стања није наведен')}</small><b>↗</b></a>`).join('')}</div>` : ''}</section>` : '';
    const people = m.people.length ? `<section class="world-people"><div class="world-section-head"><div><span class="world-kicker">03 / ПОЧНИ ОД ОСОБЕ</span><h2>Лица и њихове везе.</h2><p>Изабери име и испитај појединачне односе у контексту.</p></div><a href="#/ljudi">Све особе ↗</a></div><div class="world-person-list">${m.people.map(({entity:e,count},i)=>`<a class="world-person" href="#/osoba/${encodeURIComponent(e.id)}"><span class="world-person-number">0${i+1}</span><img src="${esc(e.image)}" alt="" loading="lazy" data-name="${esc(e.name)}"><span><strong>${esc(e.name)}</strong><small>${esc(e.role || 'Улога није наведена')}</small><em>${num(count)} различитих повезаних субјеката</em></span><b>↗</b></a>`).join('')}</div><p class="world-method">Избор: четири особе са фотографијом и највише различитих повезаних субјеката према записима са извором, без пријава прихода и хартија од вредности. Број веза није мера утицаја, доказ одговорности или квалитета извора.</p></section>` : '';
    return `<div class="home-world">${hero()}${news()}${explore([[m.entityCount,'субјеката'],[m.relationCount,'записа веза'],[m.caseCount,'предмета']],'<button type="button" data-action="search" class="world-search">Претражи све називе</button>','<button type="button" data-action="home-question-map" class="world-search">Отвори мапу веза</button>')}${actions()}<div class="world-map-intro"><span class="world-kicker">01 / ИСТРАЖИ ОДНОСЕ</span><h2>Иза функције је мрежа записа.</h2><p>Изабери име или линију. Панел открива смер, период, врсту тврдње и повезане изворе.</p></div>${mapHTML || '<p>Мапа тренутно није доступна.</p>'}${timeline}${people}<section class="world-method-panel"><span class="world-kicker">КАКО ЧИТАТИ ДОСИЈЕ</span><h2>Извор је почетак, а исход је питање.</h2><p>Присуство у бази не означава кривицу. Навод, институционални налаз и судска одлука нису исто. Подаци су делимични, а записи могу чекати додатну проверу. Отвори извор, провери датум и остави непотврђено као непознато.</p><a href="#/o-projektu">О пројекту и мисија ↗</a> <a href="#/metodologija">Методологија и ограничења ↗</a></section></div>`;
  }
  function renderFirst(view) {
    const [entities, relations, cases] = view.counts;
    const actorLink = ([id, name, type]) => `<a href="#/${type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(id)}">${esc(name)}</a>`;
    const links = view.entries.map(([a,b,url]) => `<li>${actorLink(a)} <span aria-hidden="true">→</span> ${actorLink(b)}${safeURL(url) ? ` · <a href="${esc(safeURL(url))}" rel="noopener noreferrer" target="_blank">Извор ↗</a>` : ''}</li>`).join('');
    return `<main id="main" class="scene" data-first-view><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b></a></header>
      <nav class="scene-nav" aria-label="Истражи по теми"><a href="#/ljudi">Људи</a><a href="#/subjekti">Организације</a><a href="#/slucajevi">Предмети</a><a href="#/mreza">Мрежа</a><a href="#/mediji">Медији</a><a href="#/izvori">Извори</a></nav>
      <div class="home-world">${hero()}${news()}${explore([[entities,'субјеката'],[relations,'записа веза'],[cases,'предмета']],'<button type="button" data-first-search class="world-search">Претражи све називе</button>','<span data-first-status role="status"></span>')}${actions()}
      <section class="world-map-intro"><span class="world-kicker">01 / ИСТРАЖИ ОДНОСЕ</span><h2>Иза функције је мрежа записа.</h2>
      ${links ? `<ul>${links}</ul>` : ''}<p>Ово је избор полазних тачака. Отвори мрежу за смер, изворе и период сваке везе.</p>
      <a href="#/mreza">Отвори мрежу ↗</a></section></div></main>`;
  }
  if(typeof document!=='undefined')document.addEventListener('error',event=>{
    const image=event.target;
    if(!image.matches?.('.world-person img[data-name]'))return;
    const fallback=document.createElement('span');fallback.className='world-person-fallback';fallback.setAttribute('aria-hidden','true');
    fallback.textContent=image.dataset.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('');image.replaceWith(fallback);
  },true);
  window.DOSIJE_HOME_WORLD = {render, model, renderFirst, paths:PATHS};
})();
