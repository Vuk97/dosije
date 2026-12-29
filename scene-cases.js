(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const date = value => {
    if (!value) return 'датум није наведен';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? `${Number(match[3])}.${Number(match[2])}.${match[1]}.` : String(value);
  };

  const styles = `
.cases-scene{margin:1.2rem 0 2rem;color:#202b2b}.cases-scene-top{display:flex;justify-content:space-between;align-items:end;gap:1rem;padding:1rem 0;border-bottom:2px solid #263a38}.cases-scene-top h2{margin:0;font:800 clamp(1.5rem,3vw,2.3rem)/1.1 system-ui,sans-serif;letter-spacing:-.035em}.cases-scene-top p{margin:.35rem 0 0;color:#536361;font-size:.86rem}.cases-scene-count{flex:none;color:#415b53;font-size:.75rem;font-weight:800}.cases-board{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem;margin-top:1rem}.cases-file{display:flex;flex-direction:column;min-width:0;background:#f4f1e8;border:1px solid #bec7bc;border-top:4px solid #4d7164;box-shadow:0 3px 0 #d8ddd1}.cases-file-head{padding:1rem 1rem .7rem}.cases-file-meta{display:flex;justify-content:space-between;gap:.7rem;align-items:start;color:#536d5e;font-size:.65rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.cases-file-number{color:#9a7544;font-variant-numeric:tabular-nums}.cases-file h3{margin:.6rem 0 .4rem;font:800 1.13rem/1.2 system-ui,sans-serif;letter-spacing:-.015em}.cases-file h3 a{color:#1b3431;text-decoration:none}.cases-file h3 a:hover{text-decoration:underline}.cases-file-subtitle{margin:0;color:#43534d;font-size:.82rem;line-height:1.45}.cases-file-status{display:grid;gap:.3rem;margin:auto 1rem .8rem;padding:.75rem;background:#e4eae1;border-left:3px solid #547769}.cases-file-status small,.cases-file-timeline small{color:#546c60;font-size:.62rem;font-weight:800;letter-spacing:.08em}.cases-file-status strong{font-size:.82rem;line-height:1.4}.cases-file-status span{font-size:.72rem;color:#53635b}.cases-file-bottom{display:flex;justify-content:space-between;align-items:center;gap:.75rem;padding:.7rem 1rem;border-top:1px solid #cbd3c8;color:#52655b;font-size:.72rem}.cases-file-bottom a{color:#174d3e;font-weight:800;text-decoration:underline}.cases-file-timeline{margin:0 1rem .8rem}.cases-file-timeline summary{cursor:pointer;color:#315c4b;font-size:.72rem;font-weight:800;list-style:none}.cases-file-timeline summary::-webkit-details-marker{display:none}.cases-file-timeline summary:before{content:'+';display:inline-grid;place-items:center;width:1.2rem;height:1.2rem;margin-right:.45rem;border:1px solid #78978a}.cases-file-timeline[open] summary:before{content:'−'}.cases-file-timeline ol{margin:.7rem 0 0;padding:0 0 0 1rem;border-left:1px solid #aabeb0;list-style:none}.cases-file-timeline li{position:relative;margin:0 0 .75rem;padding:0 0 0 .25rem}.cases-file-timeline li:before{content:'';position:absolute;left:-1.3rem;top:.3rem;width:.5rem;height:.5rem;background:#618a73;border-radius:50%}.cases-file-timeline p{margin:.25rem 0;font-size:.75rem;line-height:1.45}.cases-scene-note{margin:1rem 0;color:#53635b;font-size:.75rem;line-height:1.5}.cases-scene-empty{padding:1.4rem;border:1px dashed #95a69a;background:#f4f1e8}.cases-scene :focus-visible{outline:3px solid #aa6e21;outline-offset:3px}@media(max-width:700px){.cases-board{grid-template-columns:1fr}.cases-scene-top{align-items:start;flex-direction:column;gap:.4rem}}`;
  if (typeof document !== 'undefined' && document.head?.append && !document.getElementById('cases-scene-style')) {
    const style = document.createElement('style');
    style.id = 'cases-scene-style';
    style.textContent = styles;
    document.head.append(style);
  }

  function timelineGroups(events) {
    const groups={dated:[],scheduled:[],uncertain:[],sourceDates:[],unknownRole:[]};
    const sourceKinds=new Set(['publication','report-month','document-update','published','updated','capture','retrieval']);
    const eventKinds=new Set(['event','registration','response','action-plan-acceptance']);
    (Array.isArray(events)?events:[]).forEach((event,index)=>{
      if(!event || typeof event!=='object')return;
      const value=typeof event.date==='string'?event.date:'';
      const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      const parsed=match?new Date(`${value}T00:00:00Z`):null;
      const valid=parsed && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10)===value;
      const row={event,index,sortDate:valid?value:null};
      const explicitKind=event.dateKind!==undefined && event.dateKind!==null && event.dateKind!=='';
      groups[sourceKinds.has(event.dateKind)?'sourceDates':explicitKind&&!eventKinds.has(event.dateKind)?'unknownRole':event.scheduled?'scheduled':valid?'dated':'uncertain'].push(row);
    });
    groups.dated.sort((a,b)=>b.sortDate.localeCompare(a.sortDate)||a.index-b.index);
    groups.scheduled.sort((a,b)=>a.sortDate&&b.sortDate?a.sortDate.localeCompare(b.sortDate)||a.index-b.index:a.sortDate?-1:b.sortDate?1:a.index-b.index);
    return groups;
  }
  function dateInterval(raw) {
    if(typeof raw!=='string')return null;
    const match=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(raw);
    if(!match)return null;
    const year=Number(match[1]),month=Number(match[2]||1),day=Number(match[3]||1);
    if(year<1||month<1||month>12)return null;
    const leap=year%4===0&&(year%100!==0||year%400===0);
    const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
    if(day<1||day>days[month-1])return null;
    const format=(m,d)=>`${match[1]}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    return {from:format(month,day),to:match[3]?format(month,day):match[2]?format(month,days[month-1]):format(12,31),precision:match[3]?'day':match[2]?'month':'year'};
  }
  function compareDateIntervals(eventDate,statusDate) {
    const event=dateInterval(eventDate),status=dateInterval(statusDate);
    if(!event||!status)return 'UNKNOWN';
    if(event.from>status.to)return 'AFTER';
    if(event.to<status.from)return 'BEFORE';
    return 'OVERLAP';
  }
  function statusContext(item, groups=timelineGroups(item.events)) {
    const interval=dateInterval(item.status?.asOf);
    if(!interval)return {comparable:false,later:[],overlapping:[],unknown:[],scheduledExcluded:groups.scheduled.length,documentDatesExcluded:groups.sourceDates.length,unknownDateRolesExcluded:groups.unknownRole.length};
    const eligible=[...groups.dated,...groups.uncertain];
    const compared=eligible.map(row=>({...row,dateRelation:compareDateIntervals(row.event.date,item.status.asOf)}));
    return {comparable:true,precision:interval.precision,
      later:compared.filter(row=>row.dateRelation==='AFTER'),
      overlapping:compared.filter(row=>row.dateRelation==='OVERLAP'),
      unknown:compared.filter(row=>row.dateRelation==='UNKNOWN'),
      scheduledExcluded:groups.scheduled.length,documentDatesExcluded:groups.sourceDates.length,unknownDateRolesExcluded:groups.unknownRole.length};
  }
  function statusContextNote(item,groups) {
    const context=statusContext(item,groups);
    if(!context.comparable)return '<p class="cases-scene-note">Датум стања није довољно одређен за поређење са догађајима. Садашњи исход се не изводи.</p>';
    const later=context.later.length?`<p class="cases-scene-note">${context.later.length} унетих догађајних записа има датум после наведеног ${context.precision==='day'?'дана':'периода'} стања. То не ажурира статус аутоматски и не утврђује нови правни исход. Проверите догађаје и њихове изворе испод.</p>`:'';
    const overlap=context.overlapping.length?`<p class="cases-scene-note">${context.overlapping.length} догађајних записа има датумски период који се преклапа са датумом стања. То укључује исти дан или непотпуне датуме. Њихов међусобни редослед није утврђен.</p>`:'';
    const unknown=context.unknown.length?`<p class="cases-scene-note">За ${context.unknown.length} догађајних записа датум није употребљив за поређење. Они нису третирани као ранији или каснији.</p>`:'';
    return later+overlap+unknown;
  }

  function eventCitations(event,sources) {
    const citations=new Map(), missingIds=[], rejected=[];
    const add=(raw,source)=>{
      if(typeof raw!=='string')return;
      try {const url=new URL(raw);if(!['http:','https:'].includes(url.protocol)||url.username||url.password){rejected.push(raw);return;}
        if(!citations.has(raw))citations.set(raw,{url:url.href,declaredUrl:raw,title:source?.title||'Отвори наведени извор',publisher:source?.publisher||''});
      } catch {rejected.push(raw);}
    };
    for(const id of new Set(Array.isArray(event.sourceIds)?event.sourceIds:[])) {
      const source=sources.get(id);if(!source){missingIds.push(id);continue;}add(source.url,source);
    }
    const direct=[event.sourceUrl,event.sourceURL,...(Array.isArray(event.sourceURLs)?event.sourceURLs:[])];
    for(const raw of direct){if(typeof raw!=='string')continue;add(raw,null);}
    return {citations:[...citations.values()],missingIds,rejected};
  }
  function eventSources(event,sources) {
    const refs=eventCitations(event,sources);
    const links=refs.citations.map(source=>`<a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape([source.publisher,source.title].filter(Boolean).join(' · '))} ↗</a>`);
    const missing=refs.missingIds.length+refs.rejected.length;
    const locator=typeof event.evidenceLocator==='string'?event.evidenceLocator:typeof event.locator==='string'?event.locator:'';
    return (links.length?`<p>Извори овог догађаја: ${links.join(' · ')}</p>`:'<p>Доступна веза до извора овог догађаја није унета. Проверите цео досије.</p>')+
      (missing?`<p>Још ${missing} наведених референци није доступно као безбедна веза; не рачунају се као проверени извори.</p>`:'')+
      (locator?`<details><summary>Место у извору</summary><p>${escape(locator)}</p><p>Локатор је пренет из записа; сам приказ не потврђује тврдњу.</p></details>`:'');
  }
  // The dedicated directory may qualify an authored date without changing the shared timeline.
  // A note is not a typed action or publication role: preserve the recorded date and original row.
  function authoredDateNote(event) {
    return typeof event?.dateNote==='string'&&event.dateNote.trim()?event.dateNote:'';
  }
  function directoryTimelineGroups(events) {
    const groups=timelineGroups(events);
    const qualified=[];
    for(const key of ['dated','uncertain']) {
      groups[key]=groups[key].filter(row=>{
        const e=row.event;
        if((e.dateKind===undefined||e.dateKind===null||e.dateKind==='')&&authoredDateNote(e)){
          qualified.push(row);return false;
        }
        return true;
      });
    }
    groups.qualifiedDateNotes=qualified.sort((a,b)=>a.index-b.index);
    return groups;
  }
  function timelinePreview(groups,sources) {
    const block=(rows,title,note)=>rows.length?`<h4>${title} (${rows.length})</h4><ol>${rows.slice(0,3).map(({event})=>`<li><small>${escape(date(event.date))}${event.dateKind?` · ${escape(({registration:'РЕГИСТРАЦИЈА',response:'ОДГОВОР','action-plan-acceptance':'ПРИХВАТАЊЕ ПЛАНА',published:'ОБЈАВА',updated:'АЖУРИРАЊЕ',publication:'ОБЈАВА', 'report-month':'МЕСЕЦ ИЗВЕШТАЈА', 'document-update':'АЖУРИРАЊЕ ДОКУМЕНТА',capture:'СНИМАЊЕ',retrieval:'ПРЕУЗИМАЊЕ'})[event.dateKind]||event.dateKind)}`:''}${event.scheduled?' · НАЈАВЉЕНО':''}</small><p>${escape(event.title||event.text||event.summary||'Опис није наведен')}</p>${typeof event.summary==='string'&&event.summary!==event.title?`<p>${escape(event.summary)}</p>`:''}${authoredDateNote(event)?`<p class="cases-file-date-note">Напомена о датуму: ${escape(authoredDateNote(event))}</p>`:''}${eventSources(event,sources)}</li>`).join('')}</ol>${rows.length>3?`<p>Приказано 3 од ${rows.length}; преостали записи су у досијеу.</p>`:''}${note?`<p>${note}</p>`:''}`:'';
    return block(groups.dated,'Најскорији унети записи са пуним датумом','Датум догађаја није датум објаве извора нити потврда исхода.')+
      block(groups.scheduled,'Најављени догађаји','Најава не потврђује да се догађај одржао; укључене су и раније најаве без унетог исхода.')+
      block(groups.uncertain,'Записи без поузданог пуног датума','Непотпуни или неважећи датуми нису хронолошки рангирани; приказан је редослед у запису.')+
      block(groups.sourceDates,'Датуми докумената, не догађаја','Објава, извештај, ажурирање или преузимање документа не датирају догађај који документ описује. Приказан је редослед у запису.')+
      block(groups.unknownRole,'Записи са неразјашњеном врстом датума','Унета врста датума није препозната. Запис је сачуван, али није коришћен за поређење датума догађаја и стања.')+
      block(groups.qualifiedDateNotes,'Записи са напоменом о датуму','Датум и напомена су пренети из записа, без извођења врсте или датума радње. Приказан је редослед у запису.');
  }

  function institutionalStep(item,sources) {
    const data=window.DOSIJE_CASE_STEPS_DATA;
    const kinds=window.DOSIJE_INSTITUTIONAL_STEPS?.kinds;
    if(!data||!kinds)return '';
    const row=data.cases?.[item.id];
    if(!row?.steps?.length)return '<p class="cases-scene-note">Последњи документовани институционални корак: непознат.</p>';
    const rows=row.steps.map(step=>{
      const links=(step.sources||[]).map(id=>sources.get(id)).filter(Boolean).flatMap(source=>{
        try {
          const url=new URL(source.url);
          if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return [];
          return [`<a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">${escape(source.publisher||'Извор')} ↗</a>`];
        } catch { return []; }
      });
      return links.length?`<li>${escape(date(step.date))} · ${escape(kinds[step.kind])} · ${links.join(' · ')}</li>`:'';
    }).filter(Boolean);
    if(!rows.length)return '<p class="cases-scene-note">Последњи документовани институционални корак: непознат.</p>';
    const age=Array.isArray(row.days)?(row.days[0]===row.days[1]?row.days[0]:row.days.join('–')):null;
    return `<details class="cases-file-timeline"><summary>Последњи документовани институционални корак</summary><ul>${rows.join('')}</ul>
      <p>${age===null?'':`Од корака до ${escape(date(data.asOf))}: ${escape(age)} дана. `}Сигнал ограничене поузданости, према унетим изворима; није доказ да каснијег поступања није било.</p></details>`;
  }

  function render({items, sources = new Map((window.DOSIJE_DATA?.sources || []).map(source=>[source.id,source]))}) {
    if (!Array.isArray(items)) throw new TypeError('Cases scene needs the filtered case list.');
    const cards = items.map((item, index) => {
      const events = Array.isArray(item.events) ? item.events : [];
      const groups = directoryTimelineGroups(events);
      const href = `#/slucaj/${encodeURIComponent(String(item.id ?? ''))}`;
      const status = item.status || {};
      const sourceCount = Array.isArray(item.sourceIds) ? item.sourceIds.length : 0;
      return `<article class="cases-file">
        <div class="cases-file-head"><div class="cases-file-meta"><span>${escape(item.category || 'ПРЕДМЕТ')}</span><span class="cases-file-number">${String(index + 1).padStart(2, '0')}</span></div>
          <h3><a href="${escape(href)}">${escape(item.title || 'Назив није наведен')}</a></h3>
          ${item.subtitle ? `<p class="cases-file-subtitle">${escape(item.subtitle)}</p>` : ''}</div>
        <div class="cases-file-status"><small>СТАЊЕ ПРЕМА ИЗВОРУ</small><strong>${item.verificationStatus === 'AI_SOURCE_REVIEW_PENDING_EDITORIAL' ? 'По извору: ' : ''}${escape(window.DOSIJE_CASE_STATUS_DISPLAY?.(item)?.sr || status.label || 'Статус није наведен')}</strong><span>${status.asOf ? `На дан ${escape(date(status.asOf))}` : 'Датум није наведен'}</span></div>
        ${statusContextNote(item,groups)}
        ${institutionalStep(item,sources)}
        <details class="cases-file-timeline"><summary>Догађаји у запису (${events.length})</summary>
          ${events.length ? timelinePreview(groups,sources) : '<p>Догађаји нису наведени у овом запису.</p>'}
        </details>
        <div class="cases-file-bottom"><span>${sourceCount} извора у предмету</span><a href="${escape(href)}">Отвори досије →</a></div>
      </article>`;
    }).join('');
    return `<section class="cases-scene" aria-label="Преглед предмета"><div class="cases-scene-top"><div><h2>Изабери предмет.</h2><p>Отвори догађаје за кратак преглед или цео досије за изворе.</p></div><span class="cases-scene-count" aria-live="polite">${items.length} на овој страни</span></div>
      <div class="cases-board">${cards || '<div class="cases-scene-empty"><strong>Нема резултата.</strong><p>Промени филтер или појам за претрагу.</p></div>'}</div>
      <p class="cases-scene-note">Статус важи за наведени датум извора. Каснији исход може бити непознат. Помињање у предмету само по себи не утврђује одговорност.</p></section>`;
  }

  window.DOSIJE_CASES_SCENE = Object.freeze({render, timelineGroups, eventCitations, statusContext, dateInterval, compareDateIntervals});
})();

