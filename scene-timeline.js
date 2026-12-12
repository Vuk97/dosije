(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const date = value => {
    if (!value) return 'датум није наведен';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return String(value);
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > days[month - 1]) return `${String(value)} (неважећи календарски датум у запису)`;
    return `${day}.${month}.${match[1]}.`;
  };
  const link = value => {
    try {
      const url = new URL(value);
      return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  };
  const yearOf = event => /^\d{4}/.exec(event.date || '')?.[0] || '';
  const eventsOf = (cases,onEvent) => cases.flatMap(item => (item.events || []).map((event,index) => {
    const row={...event,caseId:item.id,caseTitle:item.title};
    if(onEvent)onEvent(row,item,index);
    return row;
  }));
  const ordered = events => events.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''), 'en'));

  function sourceHTML(id, sources, normalizedUrlCounts) {
    const source = sources.get(id);
    if (!source) return '<li>Подаци о извору нису доступни у овом приказу.</li>';
    const title = escape(source.title || 'Извор без наслова');
    const url = link(source.url);
    let recordHref = '';
    // This link points to the exact already-resolved record; URL normalization
    // is only an additional collision check, never a way to resolve an alias.
    if (url && normalizedUrlCounts.get(url) === 1 && typeof id === 'string' && id.trim() === id) {
      try { recordHref = '#/izvori?source=' + encodeURIComponent(id); } catch {}
    }
    return `<li>${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>` : `<strong>${title}</strong>`}${recordHref ? ` <a class="chronicle-source-record" href="${escape(recordHref)}">Запис извора</a>` : ''}<span>${escape(source.publisher || 'Издавач није наведен')} · објављено: ${escape(date(source.publishedAt))}${source.checkedAt ? ` · проверено: ${escape(date(source.checkedAt))}` : ''}</span>${source.note ? `<p>${escape(source.note)}</p>` : ''}</li>`;
  }

  function eventHTML(event, sources, normalizedUrlCounts, eventHref = '') {
    const refs = Array.isArray(event.sourceIds) ? [...new Set(event.sourceIds)] : [];
    return `<article class="chronicle-event">
      <div class="chronicle-date"><span>ДАТУМ ЗАПИСА</span><strong>${escape(date(event.date))}</strong>${event.endDate ? `<small>до ${escape(date(event.endDate))}</small>` : ''}${event.scheduled === true ? '<small>НАЈАВЉЕНО</small>' : ''}</div>
      <div class="chronicle-body"><a class="chronicle-case" href="#/slucaj/${escape(encodeURIComponent(String(event.caseId)))}?source-reference=encoded">${escape(event.caseTitle || 'Предмет')} ↗</a>
        ${event.title ? `<h3>${escape(event.title)}</h3>` : ''}<p>${escape(event.text || 'Опис није наведен.')}</p>${eventHref ? `<a class="chronicle-event-record" href="${escape(eventHref)}">Отвори овај запис у предмету</a>` : ''}
        ${event.dateNote ? `<p class="chronicle-date-note">${escape(event.dateNote)}</p>` : ''}${event.publishedAt ? `<p class="chronicle-date-note">Датум објављивања наведен уз запис: ${escape(date(event.publishedAt))}</p>` : ''}${event.evidenceLocator ? `<p class="chronicle-date-note">Место у извору: ${escape(event.evidenceLocator)}</p>` : ''}
        <details class="chronicle-sources"><summary>Извори (${refs.length})</summary><ul>${refs.length ? refs.map(id => sourceHTML(id, sources, normalizedUrlCounts)).join('') : '<li>Извор није наведен уз овај запис.</li>'}</ul></details>
      </div>
    </article>`;
  }

  function routeScope(query,cases){
    const held={valid:false,year:'all',caseId:'all'};
    if(!Array.isArray(cases))return held;
    try{
      const p=new URLSearchParams(query);
      if([...p.keys()].some(k=>!['year','case'].includes(k))||p.getAll('year').length>1||p.getAll('case').length>1)return held;
      const year=p.has('year')?p.get('year'):'all',caseId=p.has('case')?p.get('case'):'all';
      if(p.has('year')&&(!/^\d{4}$/.test(year)||year==='0000'))return held;
      if(p.has('case')&&(!caseId||caseId.trim()!==caseId||caseId==='all'||cases.filter(c=>c?.id===caseId).length!==1))return held;
      return {valid:true,year,caseId};
    }catch{return held;}
  }
  function routeHref({year,caseId}={},cases){
    if(typeof year!=='string'||typeof caseId!=='string')return '';
    try{
      const p=new URLSearchParams();
      if(caseId!=='all'){encodeURIComponent(caseId);p.set('case',caseId);}
      if(year!=='all')p.set('year',year);
      return routeScope(p.toString(),cases).valid?'#/hronologija'+(p.size?'?'+p.toString():''):'';
    }catch{return '';}
  }
  function caseLink(c,cases){
    if(!c||typeof c.id!=='string'||c.id==='all'||!Array.isArray(c.events)||!c.events.length||
       !Array.isArray(cases)||cases.filter(item=>item?.id===c.id).length!==1||!cases.includes(c))return '';
    const href=routeHref({year:'all',caseId:c.id},cases);
    return href?'<p class="case-chronology-link"><a href="'+escape(href)+'" data-case-chronology-link>Отвори хронологију овог предмета</a></p>':'';
  }
  function renderUnavailableScope(){
    return '<p role="status">Изабрани предмет или година нису једнозначно доступни. Хронологија није проширена на све записе. <a href="#/hronologija">Изричито отвори целу хронологију</a></p>';
  }
  function selection({cases, year = 'all', caseId = 'all', page = 0},onEvent) {
    const events = ordered(eventsOf(cases,onEvent).filter(event => (year === 'all' || yearOf(event) === String(year)) && (caseId === 'all' || event.caseId === caseId)));
    const pages = Math.max(1, Math.ceil(events.length / 60));
    const current = Math.min(Math.max(0, Number(page) || 0), pages - 1);
    return {events, pages, current, shown:events.slice(current * 60, (current + 1) * 60)};
  }

  function renderResultsWithCurrent(options) {
    const builder=window.DOSIJE_SOURCES_SCENE?.versionedCaseEventReferenceHref;
    const canLink=typeof builder==='function'&&typeof options.caseIndex?.get==='function'&&
      typeof options.datasetRevision==='string'&&/^[a-f0-9]{64}$/.test(options.datasetRevision);
    const origins=canLink?new WeakMap():null;
    const {events, pages, current, shown} = selection(options,origins?(row,caseRecord,index)=>origins.set(row,{caseRecord,index}):null);
    const caseCounts=new Map();
    if(origins&&shown.length)for(const item of options.cases)if(typeof item?.id==='string')caseCounts.set(item.id,(caseCounts.get(item.id)||0)+1);
    const sourceRows = Array.isArray(options.sources) ? options.sources : [];
    const sourceIds = new Set();
    for (const event of shown) if (Array.isArray(event.sourceIds)) {
      for (const id of event.sourceIds) if (typeof id === 'string' && id.trim()) sourceIds.add(id);
    }
    const targets = new Map(), targetUrls = new Map(), urlCounts = new Map(), normalizedUrlCounts = new Map();
    const normalizedKeys = new Set();
    if (sourceIds.size) {
      for (const source of sourceRows) {
        if (!source || typeof source !== 'object') continue;
        if (sourceIds.has(source.id)) targets.set(source.id, targets.has(source.id) ? null : source);
      }
      for (const source of targets.values()) {
        if (typeof source?.url !== 'string' || !source.url || targetUrls.has(source.url)) continue;
        const normalized = link(source.url);
        targetUrls.set(source.url, normalized);
        if (normalized) normalizedKeys.add(normalized);
      }
      if (targetUrls.size) for (const source of sourceRows) {
        if (!source || typeof source !== 'object' || typeof source.url !== 'string' || !source.url) continue;
        const target = targetUrls.has(source.url);
        if (target) urlCounts.set(source.url, (urlCounts.get(source.url) || 0) + 1);
        if (normalizedKeys.size) {
          const normalized = target ? targetUrls.get(source.url) : link(source.url);
          if (normalizedKeys.has(normalized)) normalizedUrlCounts.set(normalized, (normalizedUrlCounts.get(normalized) || 0) + 1);
        }
      }
    }
    const sources = new Map([...targets].filter(([, source]) => source && (!source.url || urlCounts.get(source.url) === 1)));
    let lastYear;
    const rows = shown.map(event => {
      const year = yearOf(event) || 'Датум није наведен';
      const heading = year !== lastYear ? `<h2 class="chronicle-year">${escape(year)}</h2>` : '';
      lastYear = year;
      const origin=origins?.get(event);
      const target=origin?.caseRecord;
      let eventHref='';
      if(target&&target.id!=='all'&&caseCounts.get(target.id)===1&&options.caseIndex.get(target.id)===target&&Array.isArray(target.events)&&
         target.events[origin.index]&&typeof target.events[origin.index]==='object'&&!Array.isArray(target.events[origin.index])){
        eventHref=builder(target.id,origin.index,options.datasetRevision);
      }
      return heading + eventHTML(event, sources, normalizedUrlCounts,eventHref);
    }).join('');
    const html = `<div class="chronicle-results-head" aria-live="polite"><strong>${events.length} догађаја у избору</strong><span>Страна ${current + 1} / ${pages}</span></div>
      ${rows ? `<div class="chronicle-stream">${rows}</div>` : '<div class="chronicle-empty"><strong>Нема догађаја у овом избору.</strong><p>Промените годину или предмет.</p></div>'}
      <nav class="chronicle-pagination" aria-label="Странице хронологије"><button data-action="chronology-prev" ${current === 0 ? 'disabled' : ''}>Претходна страна</button><span>Страна ${current + 1} / ${pages}</span><button data-action="chronology-next" ${current >= pages - 1 ? 'disabled' : ''}>Следећа страна</button></nav>`;
    return {html,current};
  }
  function renderResults(options){return renderResultsWithCurrent(options).html;}

  function renderPage(options) {
    const {cases, year = 'all', caseId = 'all'} = options;
    const years = [...new Set(eventsOf(cases).map(yearOf).filter(Boolean).concat(year==='all'?[]:[String(year)]))].sort();
    const caseCounts=new Map();
    for(const item of cases)if(typeof item?.id==='string')caseCounts.set(item.id,(caseCounts.get(item.id)||0)+1);
    const caseChoices=cases.filter(item=>{
      const id=item?.id;
      if(typeof id!=='string'||!id||id.trim()!==id||id==='all'||caseCounts.get(id)!==1)return false;
      try{encodeURIComponent(id);return true;}catch{return false;}
    });
    return `<section class="chronicle" aria-label="Хронологија"><header class="chronicle-heading"><div><span>АРХИВА / КРОЗ ВРЕМЕ</span><h1>Догађај по догађај.</h1><p>Пратите записе по годинама и предметима. Датум записа, објављивање извора и провера нису увек исти.</p></div><div class="chronicle-heading-mark" aria-hidden="true">ВРЕМЕ<br>И<br>ИЗВОРИ</div></header>
      <div class="chronicle-filters"><label for="year-filter">Година<select id="year-filter"><option value="all">Све године</option>${years.map(y => `<option value="${escape(y)}" ${String(year) === y ? 'selected' : ''}>${escape(y)}</option>`).join('')}</select></label><label for="timeline-case-filter">Предмет<select id="timeline-case-filter"><option value="all">Сви предмети</option>${caseChoices.map(item => `<option value="${escape(item.id)}" ${caseId === item.id ? 'selected' : ''}>${escape(item.title)}</option>`).join('')}</select></label></div>
      <div id="chronology-results">${renderResults(options)}</div><p class="chronicle-note">Записи преносе садржај наведених извора и могу бити означени за даљу проверу. Помињање у предмету само по себи не утврђује одговорност.</p></section>`;
  }

  window.DOSIJE_TIMELINE_SCENE = Object.freeze({renderPage, renderResults, renderResultsWithCurrent, selection, routeScope, routeHref, renderUnavailableScope, caseLink});
})();
