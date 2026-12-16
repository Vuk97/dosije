(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels = {person:'ОСОБА',institution:'ИНСТИТУЦИЈА',company:'ФИРМА',media:'МЕДИЈ',party:'СТРАНКА',organization:'ОРГАНИЗАЦИЈА',platform:'ПЛАТФОРМА',electoral_list:'ИЗБОРНА ЛИСТА',parliamentary_group:'ПОСЛАНИЧКА ГРУПА'};
  const symbols = {
    institution:'<path d="M4 11 16 4 28 11v2H4zM7 13v9m6-9v9m6-9v9m6-9v9M3 25h26M5 28h22"/>',
    company:'<path d="M5 27V9l9-4v22m0-15 13 4v11M3 28h26M8 11h2m-2 4h2m-2 4h2m8-2h2m3 0h2m-5 4h2m3 0h2"/>',
    media:'<rect x="4" y="7" width="24" height="17" rx="2"/><path d="M12 28h8m-4-4v4M10 12h12m-12 4h8m-8 4h10"/>',
    party:'<path d="M7 28V4m0 2h17l-4 5 4 5H7"/>',
    platform:'<rect x="4" y="5" width="24" height="22" rx="3"/><path d="M4 11h24M9 8h.1m3 0h.1m-3 8h14m-14 5h9"/>',
    organization:'<path d="m16 3 12 7v12l-12 7L4 22V10zM16 11v7m0 4v.1"/>'
  };
  const claims = {FACT:'Чињенични навод извора',ALLEGATION:'Приписани навод',DISPUTED:'Оспорени навод',INFERENCE:'Тумачење',HYPOTHESIS:'Хипотеза'};
  const claimLabel = r => r.claimClass==='DISPUTED' ? claims.DISPUTED : r.kind==='attributed' && (!r.claimClass||r.claimClass==='FACT') ? claims.ALLEGATION : claims[r.claimClass]||'Тврдња из извора';
  let current = null;
  function params(){return new URLSearchParams(location.hash.split('?')[1] || '');}
  function windowOf(r){
    const parse = s => /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(s||'') ? Number(String(s).slice(0,4)) : null;
    const from=parse(r.validFrom ?? r.metadata?.validity?.from), to=parse(r.validTo ?? r.metadata?.validity?.to);
    if(from!==null && to!==null)return [from,to];
    const period=String(r.period||'').trim(), match=period.match(/^(\d{4})(?:-\d{2}(?:-\d{2})?)?\s*-\s*(\d{4})(?:-\d{2}(?:-\d{2})?)?$/);
    if(match)return [+match[1],+match[2]];
    const single=parse(period);return single===null?null:[single,single];
  }
  function changeURL(key,value){
    const p=params();if(value)p.set(key,value);else p.delete(key);if(key==='dogadjaj')p.delete('event-revision');
    const base=location.hash.split('?')[0];history.pushState(null,'',base+(p.size?'?'+p.toString():''));refresh();
  }
  function route(e){const year=params().get('godina');return `#/${e.type==='person'?'osoba':'subjekt'}/${encodeURIComponent(e.id)}${year?'?godina='+encodeURIComponent(year):''}`;}
  function navigation(){return `<nav class="scene-nav" aria-label="Истражи по теми"><a href="#/">Почетак</a><a href="#/ljudi">Људи</a><a href="#/subjekti">Организације</a><a href="#/slucajevi">Предмети</a><a href="#/novac">Новац</a><a href="#/mediji">Медији</a><a href="#/mreza">Мрежа</a><a href="#/hronologija">Време</a><a href="#/signali">Питања</a><a href="#/tragovi">Предлози веза</a><a href="#/doprinesi">Допринеси</a></nav>`;}
  function figure(e){
    const asset=e.image||e.logo;
    const art=e.type==='person'?`<span aria-hidden="true">${escape(e.name.split(/\s+/).slice(0,2).map(x=>x[0]).join(''))}</span>`:`<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${symbols[e.type]||symbols.organization}</svg>`;
    return `<span class="scene-figure ${escape(e.type)}">${asset?`<img src="${escape(asset)}" alt="">`:art}</span>`;
  }
  function relationGroup(r){
    const type=r.metadata?.relationshipType;
    if(type==='APPOINTMENT')return 'funkcije';
    if(type==='DECLARED_INCOME'||type==='DECLARED_SECURITIES')return 'imovina';
    if(r.kind==='attributed'||['ALLEGATION','DISPUTED','INFERENCE','HYPOTHESIS'].includes(r.claimClass))return 'navodi';
    return 'odnosi';
  }
  function sceneSourceResolver(allSources){
    const byId=new Map(),urlCounts=new Map();
    const safe=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}};
    for(const source of Array.isArray(allSources)?allSources:[]){
      if(typeof source?.id==='string'&&source.id)byId.set(source.id,byId.has(source.id)?null:source);
      const url=safe(source?.url);if(url)urlCounts.set(url,(urlCounts.get(url)||0)+1);
    }
    return item=>{
      const rows=[];let held=!!item&&!Array.isArray(item.sourceIds);
      for(const id of new Set(Array.isArray(item?.sourceIds)?item.sourceIds:[])){
        const source=byId.get(id),url=safe(source?.url);
        if(!source||!url||urlCounts.get(url)!==1){held=true;continue;}
        rows.push({source,url});
      }
      return {rows,held};
    };
  }
  function view(e,data){
    const entities=new Map(data.entities.map(x=>[x.id,x]));
    const p=params(), year=p.get('godina')||'all', selected=p.get('veza'), group=p.get('vrsta')||'sve';
    const all=data.relations.filter(r=>(r.from===e.id||r.to===e.id)&&entities.has(r.from===e.id?r.to:r.from));
    const undated=year==='all'?[]:all.filter(r=>!windowOf(r));
    const includeUndated=p.get('nepoznato')==='1';
    const dated=all.filter(r=>{if(year==='all')return true;const span=windowOf(r);return span?span[0]<=+year&&span[1]>=+year:includeUndated;});
    const visible=dated.filter(r=>group==='sve'||relationGroup(r)===group);
    const filters=[['sve','Сви односи'],['funkcije','Означене функције'],['imovina','Означене пријаве'],['navodi','Наводи и тумачења'],['odnosi','Други односи']];
    const controls=filters.map(([id,label])=>`<button data-scene-group="${id}" aria-pressed="${group===id}">${label} <span>${id==='sve'?dated.length:dated.filter(r=>relationGroup(r)===id).length}</span></button>`).join('')+(year!=='all'&&undated.length?`<button data-scene-unknown aria-pressed="${includeUndated}">${includeUndated?'Сакриј':'Прикажи'} односе без утврђеног периода <span>${undated.length}</span></button>`:'');
    const cases=data.cases.filter(c=>c.participants.some(participant=>participant.id===e.id));
    const caseLink=c=>{const participant=c.participants.find(item=>item.id===e.id);return `<a class="scene-case-link" href="#/slucaj/${encodeURIComponent(c.id)}${year!=='all'?'?godina='+encodeURIComponent(year):''}"><span>ПРЕДМЕТ</span><strong>${escape(c.title)}</strong><small>${escape(participant?.role||'Улога није наведена')}</small></a>`;};
    const caseLinks=cases.slice(0,4).map(caseLink).join('');
    const assetProfile=e.type==='person'?(data.assetDeclarations?.profiles||[]).find(p=>p.entityId===e.id):null;
    const reports=assetProfile?.reports?.length?assetProfile.reports:(e.type==='person'&&e.registrySummary?.latestReport?[e.registrySummary.latestReport]:[]);
    const assetScene=reports.length&&window.DOSIJE_ASSET_SCENE?`<details class="scene-asset-section" id="scene-assets"><summary>Пријављена имовина кроз време <span>${reports.length} приказа</span></summary>${window.DOSIJE_ASSET_SCENE.render({name:e.name,officialId:assetProfile?.officialId||e.registryRecord?.id,reports})}</details>`:'';
    const shortcuts=`<nav class="scene-shortcuts" aria-label="Истражи ову особу или организацију"><button data-scene-go="scene-relations">Односи</button>${cases.length?'<button data-scene-go="scene-cases">Предмети</button>':''}${assetScene?'<button data-scene-go="scene-assets">Имовина</button>':''}</nav>`;
    const limit=Math.min(visible.length,Math.max(8,Number(p.get('broj'))||8));
    const shown=visible.slice(0,limit), chosen=shown.find(r=>r.id===selected);
    const cards=shown.map(r=>{const other=entities.get(r.from===e.id?r.to:r.from), inbound=r.to===e.id;return `<article class="scene-relation ${r.id===selected?'selected':''}"><a class="scene-object" href="${route(other)}">${figure(other)}<span><small>${escape(labels[other.type]||'ВРСТА ЗА ПРОВЕРУ')}</small><strong>${escape(other.name)}</strong></span></a><button data-scene-edge="${escape(r.id)}" aria-pressed="${r.id===selected}"><span>${inbound?'←':'→'} ${escape(r.label||'однос за проверу')}</span><small>${escape(r.period||'Период није утврђен')}${year!=='all'&&!windowOf(r)?' · Важење у изабраној години није утврђено':''} · ${escape(claimLabel(r))}</small></button></article>`;}).join('');
    let detail='<div class="scene-empty"><span>01 / ИЗАБЕРИ ОДНОС</span><h2>Шта се догодило?</h2><p>Изабери означену везу и отвориће се њено значење, период и извори.</p></div>';
    if(chosen){const from=entities.get(chosen.from),to=entities.get(chosen.to);const resolved=sceneSourceResolver(data.sources)(chosen);
      const links=resolved.rows.map(({source:s,url})=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer"><strong>${escape(s.publisher||'Извор')}</strong><span>${escape(s.title||'Отвори извор')}</span><small>Објављено: ${escape(s.publishedAt||'није наведено')} ↗</small></a>`).join('');
      const sourceNotice=resolved.held?'<p class="scene-note">Неке везе ка изворима нису приказане јер идентитет извора или адреса нису могли бити проверени.</p>':'';
      detail=`<div class="scene-evidence"><button class="scene-close" data-scene-close aria-label="Затвори детаље односа">✕</button><span>02 / ОДНОС И ДОКАЗ</span><h2>${escape(from.name)} → ${escape(to.name)}</h2><p class="scene-statement">${escape(chosen.description||chosen.label||'Значење односа није наведено.')}</p><div class="scene-tags"><span>${escape(claimLabel(chosen))}</span><span>${escape(chosen.period||'Период није утврђен')}</span>${chosen.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'<span>Чека уредничку проверу</span>':''}</div><h3>Извори</h3><div class="scene-sources">${links||(!resolved.held?'<p>Извор није повезан са овим записом.</p>':'')}${sourceNotice}</div><p>${escape(chosen.evidenceLocator||'Тачно место у извору није наведено.')}</p><button data-action="contribute" data-kind="ispravka" data-relation="${escape(chosen.id)}">Допуни или пријави грешку</button></div>`;
    }
    return `<section class="scene" aria-label="Истраживачка сцена"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b><span> / ИСТРАЖИ</span></a><button data-action="search">⌕ <span>Претражи</span></button><label>ПЕРИОД <select id="scene-year"><option value="all">Сва раздобља</option>${Array.from({length:77},(_,i)=>2026-i).map(y=>`<option value="${y}" ${year===String(y)?'selected':''}>${y}</option>`).join('')}</select></label></header><div class="scene-grid"><div class="scene-stage">${navigation()}<div class="scene-intro"><span>ИСТРАЖИВАЧКА МАПА / ${escape(labels[e.type]||'СУБЈЕКТ')}</span><h1>${escape(e.name)}</h1><p>${escape(e.role||'Улоге су наведене уз појединачне изворе.')}</p>${year!=='all'?'<small>Опис идентитета није ограничен изабраном годином.</small>':''}</div><div class="scene-focus">${figure(e)}<div><small>ИЗАБРАНИ СУБЈЕКТ</small><strong>${escape(e.name)}</strong></div><button class="scene-report" data-action="contribute" data-kind="ispravka" data-entity="${escape(e.id)}">Пријави грешку на овом запису</button></div>${shortcuts}<div class="scene-filters" aria-label="Врсте односа">${controls}</div><div class="scene-paths" id="scene-relations"><div class="scene-paths-title"><strong>Односи са субјектима</strong><span>${shown.length} од ${visible.length} у овом избору</span></div>${cards||'<p class="scene-no-results">Нема односа у овом избору. Промени филтер или прикажи односе без утврђеног периода.</p>'}</div>${shown.length<visible.length?`<button class="scene-expand" data-scene-more="${limit+8}">Прикажи још односа (${visible.length-shown.length})</button>`:''}<p class="scene-note">Позадина је илустрација, не приказ стварног места. У овај број улазе односи са особама и организацијама; предмети су приказани засебно. Односи без утврђеног периода могу се засебно приказати и њихово важење у изабраној години није потврђено. Један датум не потврђује трајање. Повезаност не доказује одговорност.</p><a class="scene-more" href="#/mreza/${encodeURIComponent(e.id)}${year!=='all'?'?godina='+encodeURIComponent(year):''}">Све везе и филтери →</a>${cases.length?`<section class="scene-case-section" id="scene-cases"><h2 class="scene-subheading">Повезани предмети <small>${cases.length} у бази</small></h2><p>Приказане су улоге овог субјекта. Предмети нису филтрирани изабраном годином.</p><div class="scene-case-list">${caseLinks}</div>${cases.length>4?`<details class="scene-case-more"><summary>Још повезаних предмета (${cases.length-4})</summary><div class="scene-case-list">${cases.slice(4).map(caseLink).join('')}</div></details>`:''}</section>`:''}${assetScene}</div><aside class="scene-drawer" aria-live="polite">${detail}</aside></div></section>`;
  }
  function caseEvidenceReview(c, rows){
    const casePending=c.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL';
    const sourcePending=rows.some(({source})=>source.reviewStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL');
    if(casePending&&sourcePending)return 'Предмет и извори чекају уредничку проверу';
    if(casePending)return 'Предмет чека уредничку проверу';
    if(sourcePending)return 'Извор чека уредничку проверу';
    return '';
  }
  function caseSentenceBoxes(c,entities,resolve){
    if(c.legalOutcome!=='CONVICTED_FINAL')return '';
    // Only this authored appellate-outcome source attests both named individual terms.
    // The aggregate case report and earlier arrest coverage stay outside the sentence cards.
    const decisionSourceIds=c.id==='drumska-mafija-toll-fraud'?new Set(['s-972508e23']):null;
    const uniqueParticipants=new Set(), ambiguousParticipants=new Set();
    for(const p of c.participants){
      if(uniqueParticipants.has(p.id))ambiguousParticipants.add(p.id);
      uniqueParticipants.add(p.id);
    }
    const boxes=c.participants.flatMap(p=>{
      const e=entities.get(p.id), months=p.sentenceMonths;
      if(e?.type!=='person'||ambiguousParticipants.has(p.id)||!Number.isSafeInteger(months)||months<=0||
        !['CONVICTED_FINAL','правноснажно осуђен','правоснажно осуђен','правноснажно осуђена','правоснажно осуђена',
          'pravnosnažno osuđen','pravosnažno osuđen','pravnosnažno osuđena','pravosnažno osuđena'].includes(
            p.legalStatus==='CONVICTED_FINAL'?p.legalStatus:String(p.legalStatus||'').trim().toLowerCase())||
        !Array.isArray(p.judgmentSourceIds))return [];
      const sourceIds=p.judgmentSourceIds.filter(id=>!decisionSourceIds||decisionSourceIds.has(id));
      const {rows}=resolve({sourceIds});
      if(!rows.length)return [];
      const review=caseEvidenceReview(c,rows);
      const suspended=p.sentenceType==='suspended', home=['home_confinement','кућни затвор'].includes(p.sentenceType),
        custodial=p.sentenceType==='custodial';
      const label=suspended?'УСЛОВНА ОСУДА: УТВРЂЕНА КАЗНА':home?'КУЋНО ИЗВРШЕЊЕ КАЗНЕ ЗАТВОРА':
        custodial?'КАЗНА ЗАТВОРА ПО ПРЕСУДИ':'КАЗНА ПО КОНКРЕТНОЈ ОДЛУЦИ';
      const amount=[Math.floor(months/12)?Math.floor(months/12)+' год.':'',months%12?months%12+' мес.':''].filter(Boolean).join(' ');
      const description=suspended?'Условна осуда не значи упућивање на издржавање наведене казне.':
        home?'Казна затвора се извршава у стану; то није притвор током поступка. Стварно издржано време није утврђено овим приказом.':
        'Стварно издржано време и касније промене нису утврђени овим приказом.';
      const links=rows.map(({source,url})=>`<li><a class="timeline-source" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(source.title||source.publisher||'Извор одлуке')}</a></li>`).join('');
      return [`<article class="scene-case-status scene-case-sentence"><small class="eyebrow">${label}</small><strong>${escape(e.name)}: ${amount}${suspended?' условно':home?' кућног затвора':custodial?' затвора':''}</strong><p>${escape(p.role||'Улога није наведена')} · Правноснажна осуда. ${description}</p>${review?`<p class="scene-review-pending">${escape(review)}</p>`:''}<ul>${links}</ul></article>`];
    });
    return boxes.length?`<section class="scene-case-sentences"><h2 class="scene-subheading">Казне по конкретним одлукама</h2>${boxes.join('')}</section>`:'';
  }
  function viewCase(c,data,options){
    const historicalCaption=(c.id==='azotara-fertilizer-sales'&&options?.historicalStatusCaption===true) ||
      (c.id==='hrkalovic-influence-trial-appeal'&&c.status?.asOf==='2026-05-13'&&Array.isArray(c.events)&&
       c.events.some(e=>e?.date==='2026-09-27'&&Array.isArray(e.sourceIds)&&
         e.sourceIds.includes('s-822087fad')&&e.sourceIds.includes('s-6f90659cf')));
    const entities=new Map(data.entities.map(x=>[x.id,x])),resolve=sceneSourceResolver(data.sources);
    const query=params(),ordinals=query.getAll('dogadjaj'),pins=query.getAll('event-revision');
    const explicitBacklink=query.get('source-reference')==='encoded'&&(ordinals.length>0||pins.length>0);
    const liveRevision=data.meta?.revision,validRevision=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
    const revisionChanged=explicitBacklink&&pins.length===1&&validRevision(pins[0])&&validRevision(liveRevision)&&pins[0]!==liveRevision;
    const unresolvedRevision=pins.length>0&&(pins.length!==1||!validRevision(pins[0])||pins[0]!==liveRevision);
    const index=Number(ordinals[0]||0);
    const unresolvedBacklink=explicitBacklink&&(unresolvedRevision||ordinals.length!==1||!/^(?:0|[1-9][0-9]*)$/.test(ordinals[0])||!Number.isSafeInteger(index)||index>=c.events.length||!c.events[index]||typeof c.events[index]!=='object'||Array.isArray(c.events[index]));
    const event=unresolvedBacklink?null:(c.events[index]||c.events[0]);
    const reviewStatus=qualified=>caseEvidenceReview(c,qualified.rows);
    const participants=c.participants.filter(p=>entities.has(p.id)).map(p=>{const e=entities.get(p.id);return `<a class="scene-object scene-case-person" href="${route(e)}">${figure(e)}<span><small>${escape(labels[e.type]||'СУБЈЕКТ')}</small><strong>${escape(e.name)}</strong><small>${escape(p.role||'Улога није наведена')}</small></span></a>`;}).join('');
    const events=c.events.map((item,i)=>{const pending=reviewStatus(resolve(item));return `<button class="scene-event ${event===item?'selected':''}" data-scene-event="${i}" aria-pressed="${event===item}"><small>${escape(item.date||'Датум није наведен')}</small><strong>${escape(item.text||'Опис није наведен')}</strong>${pending?`<small class="scene-review-pending">${escape(pending)}</small>`:''}</button>`;}).join('');
    const riverPayload=window.DOSIJE_CASE_RIVER_DATA?.[c.id];
    const riverEvents=riverPayload?c.events.flatMap(item=>resolve(item).rows.map(({url})=>({date:item.date,label:item.text,sourceURL:url}))):[];
    const river=window.DOSIJE_CASE_RIVER?.render(riverPayload,c.id,riverEvents)||'';
    const selected=resolve(event),eventReview=reviewStatus(selected);
    const sourceRecordLink=s=>{let id;try{if(typeof s.id!=='string'||!s.id||s.id.trim()!==s.id)return '';id=encodeURIComponent(s.id);}catch{return '';}return '<a class="scene-source-record" href="#/izvori?source='+escape(id)+'" aria-label="'+escape('Отвори запис извора у Досијеу: '+(s.title||s.id))+'"><span>Отвори запис извора у Досијеу</span></a>';};
    const links=selected.rows.map(({source:s,url})=>`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer"><strong>${escape(s.publisher||'Извор')}</strong><span>${escape(s.title||'Отвори извор')}</span><small>Објављено: ${escape(s.publishedAt||'није наведено')} ↗</small></a>${sourceRecordLink(s)}`).join('');
    const sourceNotice=selected.held?'<p class="scene-note">Неке везе ка изворима нису приказане јер идентитет извора или адреса нису могли бити проверени.</p>':'';
    return `<section class="scene" aria-label="Сцена предмета"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b><span> / ПРЕДМЕТ</span></a><button data-action="search">⌕ Претражи</button><a href="#/slucajevi">Сви предмети</a></header><div class="scene-grid"><div class="scene-stage">${navigation()}<div class="scene-intro"><span>ПРЕДМЕТ / ${escape(c.category||'ЈАВНА ОДГОВОРНОСТ')}</span><h1>${escape(c.title)}</h1><p>${escape(c.subtitle||'')}</p></div><div class="scene-case-status"><small>${historicalCaption?'ИСТОРИЈСКИ СТАТУС У БАЗИ':'ПОСЛЕДЊЕ СТАЊЕ У ИЗВОРУ'} · ${escape(c.status?.asOf||'ДАТУМ НИЈЕ НАВЕДЕН')}</small><strong>${escape(c.status?.label||'Стање није утврђено')}</strong><p>${escape(c.unknownNote||'')}</p></div>${caseSentenceBoxes(c,entities,resolve)}<h2 class="scene-subheading">Учесници и њихове улоге</h2><div class="scene-participants">${participants||'<p>Учесници нису наведени.</p>'}</div><h2 class="scene-subheading">Прати записе кроз време</h2><div class="scene-events">${events||'<p>Догађаји нису унети.</p>'}</div>${river}<p class="scene-note">Улоге и исходи односе се на конкретан предмет. Догађај се не приписује сваком учеснику.</p></div><aside class="scene-drawer" aria-live="polite">${unresolvedBacklink?('<div class="scene-evidence"><span>ЗАПИС / ИЗВОР</span><h2>Тражени запис није разрешен</h2><p>'+(revisionChanged?'Ова веза је направљена за други снимак временске линије. Изаберите запис из сада учитане листе.':'Веза не одређује један важећи запис у учитаној временској линији. Изаберите запис са списка.')+'</p></div>'):`<div class="scene-evidence"><span>ЗАПИС / ИЗВОР</span>${explicitBacklink&&!unresolvedBacklink&&pins.length===1?`<p data-case-event-position>Запис ${index+1} од ${c.events.length} у учитаном списку предмета.</p>`:''}<h2>${escape(event?.date||'Датум није наведен')}</h2><p class="scene-statement">${escape(event?.text||'Догађај није унет.')}</p>${eventReview?`<p class="scene-review-pending">${escape(eventReview)}</p>`:''}<h3>Повезани извори</h3><div class="scene-sources">${links||(!selected.held?'<p>Извор није повезан са овим записом.</p>':'')}${sourceNotice}</div><p>Датум записа и датум описаног догађаја могу се разликовати. Провери текст и извор.</p><button data-action="contribute" data-kind="ispravka" data-case-id="${escape(c.id)}">Допуни или пријави грешку</button></div>`}</aside></div></section>`;
  }
  function home(data){
    const entities=new Map(data.entities.map(e=>[e.id,e])),cases=new Map(data.cases.map(c=>[c.id,c]));
    const person=entities.get('aleksandar-vucic'),institution=entities.get('tok'),caseItem=cases.get('novi-sad');
    const personLink=person?`<a class="scene-entry actor" href="${route(person)}">${figure(person)}<span><small>01 / ОСОБА</small><strong>Прати јавну улогу</strong><em>${escape(person.name)} · везе и извори</em></span><b>↗</b></a>`:'';
    const caseLink=caseItem?`<a class="scene-entry case" href="#/slucaj/${encodeURIComponent(caseItem.id)}"><span class="scene-entry-icon" aria-hidden="true">▤</span><span><small>02 / ПРЕДМЕТ</small><strong>Шта се после догодило?</strong><em>${escape(caseItem.title)}</em></span><b>↗</b></a>`:'';
    const institutionLink=institution?`<a class="scene-entry institution" href="${route(institution)}">${figure(institution)}<span><small>03 / ИНСТИТУЦИЈА</small><strong>Ко је поступао?</strong><em>${escape(institution.name)}</em></span><b>↗</b></a>`:'';
    return `<section class="scene scene-home" aria-label="Почетак истраживања"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b><span> / ИСТРАЖИ</span></a><button data-action="search">⌕ Претражи базу</button><a href="#/o-projektu">О пројекту</a><a href="#/metodologija">Како читати податке</a></header><div class="scene-home-stage">${navigation()}<div class="scene-home-title"><span>ЈАВНЕ УЛОГЕ · ОДНОСИ · ИЗВОРИ</span><h1>Прати траг.<br><em>Провери причу.</em></h1><p>Изабери особу, предмет или институцију. Прати шта се догодило, када и на основу ког извора.</p><button data-action="search">⌕ &nbsp; Потражи име, предмет или организацију</button></div><div class="scene-entry-list" aria-label="Предлози за почетак">${personLink}${caseLink}${institutionLink}<a class="scene-entry media" href="#/mediji"><span class="scene-entry-icon" aria-hidden="true">▣</span><span><small>04 / МЕДИЈИ</small><strong>Ко и како извештава?</strong><em>Власништво, садржај и мерења</em></span><b>↗</b></a></div><div class="scene-home-foot"><span>Град је илустрација. Везе се проверавају кроз изворе.</span><span>Присуство у бази не означава кривицу.</span></div></div></section>`;
  }
  function viewMedia(data){
    const items=data.observations||[],sources=new Map((data.sources||[]).map(s=>[s.id,s])),p=params(),outlet=p.get('medij')||'all',year=p.get('godina')||'all';
    const outlets=[...new Set(items.map(o=>o.outletName).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'sr'));
    const years=[...new Set(items.flatMap(o=>[o.periodStart,o.periodEnd]).filter(x=>/^\d{4}/.test(x||'')).map(x=>x.slice(0,4)))].sort().reverse();
    const visible=items.filter(o=>(outlet==='all'||o.outletName===outlet)&&(year==='all'||o.periodStart?.slice(0,4)<=year&&o.periodEnd?.slice(0,4)>=year)),selected=visible.find(o=>o.id===p.get('merenje'))||visible[0];
    const proposals=(window.DOSIJE_MEDIA_PROPOSALS?.proposals||[]).map(item=>{
      let link='';try{const url=new URL(item.source?.url);if(url.protocol==='https:'&&!url.username&&!url.password)link=url.href;}catch{}
      return `<details class="scene-monitor"><summary><span>${escape(item.periodStart||'?')} до ${escape(item.periodEnd||'?')}</span><strong>${escape(item.source?.publisher||'Извор')} · ${escape(item.scope||'Опсег није наведен')}</strong></summary><div><p><strong>Шта је забележено:</strong> ${(item.findingsAttributedToSource||[]).map(escape).join(' ')}</p><p><strong>Како је мерено:</strong> ${escape(item.method||'Метод није наведен')} ${escape(item.denominators||'')}</p><p><strong>Ограничења:</strong> ${(item.limits||[]).map(escape).join(' ')}</p><p>Место у извору: ${escape(item.source?.locator||'није наведено')}</p>${link?`<a href="${escape(link)}" target="_blank" rel="noopener noreferrer">Отвори извор ↗</a>`:''}</div></details>`;
    }).join('');
    const cards=visible.map(o=>`<button class="scene-measure ${o===selected?'selected':''}" data-scene-measure="${escape(o.id)}" aria-pressed="${o===selected}"><span>${escape(o.outletName||'Медиј није наведен')}</span><strong>${escape(o.finding||'Мерење без резимеа')}</strong><small>${escape(o.periodStart||'?')} до ${escape(o.periodEnd||'?')}</small></button>`).join('');
    const links=(selected?.sourceIds||[]).map(id=>sources.get(id)).filter(Boolean).map(s=>{let url='';try{const u=new URL(s.url);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)url=u.href;}catch{}return url?`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer"><strong>${escape(s.publisher||'Извор')}</strong><span>${escape(s.title||'Извор')}</span><small>Објављено: ${escape(s.publishedAt||'није наведено')} ↗</small></a>`:'';}).join('');
    const detail=selected?`<div class="scene-evidence"><span>МЕРЕЊЕ / МЕТОД / ИЗВОР</span><h2>${escape(selected.outletName||'Избор медија')}</h2><p class="scene-statement">${escape(selected.finding||'Резиме није наведен.')}</p><h3>Шта је мерено</h3><p>${escape(selected.denominator||'Именитељ није наведен.')}</p><p>${escape(selected.methodology||'Метод није наведен.')}</p><h3>Ограничења</h3><p>${escape(selected.limitations||'Ограничења нису наведена.')}</p><h3>Извор</h3><div class="scene-sources">${links||'<p>Извор није повезан.</p>'}</div><p>${escape(selected.evidenceLocator||'Место у извору није наведено.')}</p></div>`:'<div class="scene-empty"><h2>Нема мерења у овом избору.</h2></div>';
    return `<section class="scene" aria-label="Медији и мерења"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b><span> / МЕДИЈИ</span></a><button data-action="search">⌕ Претражи</button><label>МЕДИЈ <select id="scene-outlet"><option value="all">Сви медији</option>${outlets.map(name=>`<option value="${escape(name)}" ${outlet===name?'selected':''}>${escape(name)}</option>`).join('')}</select></label><label>ГОДИНА <select id="scene-media-year"><option value="all">Све године</option>${years.map(y=>`<option value="${y}" ${year===y?'selected':''}>${y}</option>`).join('')}</select></label></header><div class="scene-grid"><div class="scene-stage">${navigation()}<div class="scene-intro"><span>МЕДИЈИ / САДРЖАЈ / ВРЕМЕ</span><h1>Како је извештавано?</h1><p>Изабери мерење за период, метод и извор. Власништво, финансирање и садржај су различита питања.</p></div><h2 class="scene-subheading">Мерења у избору (${visible.length})</h2><div class="scene-measure-list">${cards||'<p>Нема мерења за овај избор.</p>'}</div>${proposals?`<section class="scene-monitoring"><h2 class="scene-subheading">Шта су монитори забележили?</h2><p>Привремени предлози за уредничку проверу. Овај део није ограничен избором медија и године изнад.</p>${proposals}</section>`:''}<p class="scene-note">Проценти не мере утицај власништва или истину појединачне тврдње. Различите периоде и именитеље не сабирамо.</p></div><aside class="scene-drawer" aria-live="polite">${detail}</aside></div></section>`;
  }
  function refresh(){const el=document.querySelector('.scene');if(!el||!current)return;el.outerHTML=current.media?viewMedia(current.data):current.case?viewCase(current.case,current.data,current.caseOptions):view(current.entity,current.data);}
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-scene-unknown]'))return;
    const p=params();p.delete('veza');p.delete('broj');
    if(p.get('nepoznato')==='1')p.delete('nepoznato');else p.set('nepoznato','1');
    history.pushState(null,'',location.hash.split('?')[0]+(p.size?'?'+p.toString():''));
    refresh();document.querySelector('[data-scene-unknown]')?.focus();
  });
  document.addEventListener('click',event=>{const go=event.target.closest('[data-scene-go]');if(go){const section=document.getElementById(go.dataset.sceneGo);if(section){if(section.tagName==='DETAILS')section.open=true;section.scrollIntoView({block:'start'});}return;}if(event.target.closest('[data-scene-close]')){changeURL('veza',null);document.querySelector('[data-scene-group]')?.focus();return;}const measure=event.target.closest('[data-scene-measure]');if(measure){const id=measure.dataset.sceneMeasure;changeURL('merenje',id);[...document.querySelectorAll('[data-scene-measure]')].find(button=>button.dataset.sceneMeasure===id)?.focus();if(matchMedia('(max-width:800px)').matches)document.querySelector('.scene-drawer')?.scrollIntoView({block:'start'});return;}const hit=event.target.closest('[data-scene-edge]');if(hit){const id=hit.dataset.sceneEdge;changeURL('veza',id);[...document.querySelectorAll('[data-scene-edge]')].find(button=>button.dataset.sceneEdge===id)?.focus();if(matchMedia('(max-width:800px)').matches)document.querySelector('.scene-drawer')?.scrollIntoView({block:'start'});return;}const filter=event.target.closest('[data-scene-group]');if(filter){const p=params(),id=filter.dataset.sceneGroup;p.delete('veza');p.delete('broj');if(id==='sve')p.delete('vrsta');else p.set('vrsta',id);history.pushState(null,'',location.hash.split('?')[0]+(p.size?'?'+p.toString():''));refresh();[...document.querySelectorAll('[data-scene-group]')].find(button=>button.dataset.sceneGroup===id)?.focus();return;}const item=event.target.closest('[data-scene-event]');if(item){const id=item.dataset.sceneEvent;changeURL('dogadjaj',id);[...document.querySelectorAll('[data-scene-event]')].find(button=>button.dataset.sceneEvent===id)?.focus();if(matchMedia('(max-width:800px)').matches)document.querySelector('.scene-drawer')?.scrollIntoView({block:'start'});return;}const more=event.target.closest('[data-scene-more]');if(more){changeURL('broj',more.dataset.sceneMore);document.querySelector('[data-scene-more]')?.focus();}});
  document.addEventListener('change',event=>{if(event.target.id==='scene-media-year'){const value=event.target.value,p=params();p.delete('merenje');if(value==='all')p.delete('godina');else p.set('godina',value);history.pushState(null,'',location.hash.split('?')[0]+(p.size?'?'+p.toString():''));refresh();document.getElementById('scene-media-year')?.focus();return;}if(event.target.id==='scene-outlet'){const value=event.target.value,p=params();p.delete('merenje');if(value==='all')p.delete('medij');else p.set('medij',value);history.pushState(null,'',location.hash.split('?')[0]+(p.size?'?'+p.toString():''));refresh();document.getElementById('scene-outlet')?.focus();return;}if(event.target.id==='scene-year'){const p=params();p.delete('veza');const value=event.target.value;if(value==='all')p.delete('godina');else p.set('godina',value);history.pushState(null,'',location.hash.split('?')[0]+(p.size?'?'+p.toString():''));refresh();document.getElementById('scene-year')?.focus();}});
  window.addEventListener('popstate',refresh);
  window.DOSIJE_SCENE={render(entity,data){current={entity,data};return view(entity,data);},renderCase(item,data,options){const caseOptions={historicalStatusCaption:item?.id==='azotara-fertilizer-sales'&&options?.historicalStatusCaption===true};current={case:item,data,caseOptions};return viewCase(item,data,caseOptions);},renderMedia(data){current={media:true,data};return viewMedia(data);},home};
})();
