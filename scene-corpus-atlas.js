/* Read-only route-local atlas of qualified public corpus metadata. */
((root)=>{
'use strict';
const loader=typeof module==='object'&&module.exports?require('./corpus-atlas-loader.js'):root.DOSIJE_CORPUS_ATLAS_LOADER;
if(!loader)return;
const {route,workbench,parse}=loader;
const axes=Object.freeze({theme:'Теме',coverage:'Обухват по теми',outlet:'Извори × године',year:'Године × извори',resources:'Обухват прикупљања',publisher:'Домаћини URL-ова',date:'Каталошки датуми',topic:'Ознаке из URL путања'});
const topicLabels=Object.freeze({judiciary:'Правосуђе',energy:'Енергетика',procurement:'Јавне набавке',infrastructure:'Инфраструктура',environment:'Животна средина'});
const axisFields=Object.freeze({publisher:'byPublisher',date:'byDate',topic:'topics'});
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const text=(s,max=180)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\p{Cc}]/u.test(s);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const tx=s=>s.normalize('NFKC').toLocaleLowerCase('sr').trim();
const invalid='<p role="status">Квалификована мапа корпуса није доступна. Ово не значи да записа нема.</p>';
const coverageKeys=['versions','urls','hosts','versionUrlPairs','multiVersionUrls','inventoryHeld','currentBody','legacy','canonicalMatchedVersions','knownPublicationVersions','unknownPublicationVersions'];
const historicalAxes=new Set(['theme','outlet','year']);
const yearLabel=k=>k==='UNKNOWN'?'година непозната':k;
const identifier=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,119}$/.test(x);
const yearValid=x=>x==='UNKNOWN'||typeof x==='string'&&/^\d{4}$/.test(x);
const fields=['resourceName','knownUrls','discovered','referenced','queued','done','pending','failed','storedObjectPresent','indexedStoredHash','analyzedStoredHash'];
// Match displayed human labels across Serbian scripts; identifiers remain literal search tokens.
const cyrillic=Object.freeze({а:'a',б:'b',в:'v',г:'g',д:'d',ђ:'đ',е:'e',ж:'ž',з:'z',и:'i',ј:'j',к:'k',л:'l',љ:'lj',м:'m',н:'n',њ:'nj',о:'o',п:'p',р:'r',с:'s',т:'t',ћ:'ć',у:'u',ф:'f',х:'h',ц:'c',ч:'č',џ:'dž',ш:'š'});
const human=s=>tx(s).replace(/[а-яђјљњћџ]/g,c=>cyrillic[c]||c);
const labelOnly=s=>/^[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+$/u.test(s)?'':s;
const matches=(labels,q,display=[])=>{
 const literal=tx(labels.join(' ')),folded=human(display.join(' '));
 return q.split(/\s+/u).every(t=>literal.includes(t)||(display.length>0&&folded.includes(human(t))));
};
function read(data,hash=route){
 const request=parse(hash),c=data?.coverage,h=data?.historicalCues,r=data?.historicalResources;
 if(!request||data?.schema!=='dosije.public-corpus-census.v1'||data?.automaticGraphFacts!==0||data?.scope!=='PUBLIC_METADATA_CENSUS_NOT_CONTENT_ANALYSIS'||!c||!coverageKeys.every(k=>count(c[k]))||
   c.knownPublicationVersions+c.unknownPublicationVersions!==c.versions||c.currentBody+c.legacy!==c.versions||
   c.multiVersionUrls>c.urls||c.canonicalMatchedVersions>c.versions||
   h?.scope!=='HISTORICAL_MECHANICAL_CUES_NOT_CURRENT_OR_EVIDENCE'||h.status!=='UNREVIEWED'||
   !Array.isArray(h.categories)||!Array.isArray(h.outlets)||
   r?.scope!=='HISTORICAL_RESOURCE_COVERAGE_NOT_CURRENT_OR_ADDITIVE'||JSON.stringify(r.fields)!==JSON.stringify(fields)||!Array.isArray(r.rows))return null;
 const summary=h.summary;
 if(!summary||!['processedDocuments','documentsWithCues','documentsWithoutCues','undatedDocuments','savedUrls','processedUrls','notProcessedUrls','duplicateBodyUrls'].every(k=>count(summary[k]))||
   summary.documentsWithCues+summary.documentsWithoutCues!==summary.processedDocuments||summary.undatedDocuments>summary.processedDocuments||
   summary.processedUrls+summary.notProcessedUrls!==summary.savedUrls||summary.processedUrls-summary.duplicateBodyUrls!==summary.processedDocuments)return null;
 for(const axis of Object.keys(axisFields)){
  const list=data[axisFields[axis]],keys=new Set();
  if(!Array.isArray(list)||list.length>10000)return null;
  for(const item of list){
   const k=axis==='publisher'&&item?.kind==='url-host'&&typeof item.key==='string'&&/^[a-z0-9.-]{1,253}$/i.test(item.key)?item.key:
    axis==='date'&&item?.dateKind==='canonical-source-publication'&&/^\d{4}-(?:0[1-9]|1[0-2])$/.test(item.month)?item.month:
    axis==='topic'&&item?.kind==='literal-url-path-token'&&Object.hasOwn(topicLabels,item.topic)?item.topic:null;
   if(!k||keys.has(k)||!Array.isArray(item.representatives)||item.representatives.length!==0||
    !count(item.versions)||item.versions<1||item.versions>c.versions||!count(item.urls)||item.urls>c.urls)return null;
   keys.add(k);
  }
 }
 const names=new Map(),themes=[],groups=[],themeIds=new Set();
 for(const row of h.outlets){
  if(!Array.isArray(row)||row.length!==5||(row[0]!=='UNKNOWN'&&!identifier(row[0]))||!text(row[1])||names.has(row[0])||!row.slice(2).every(n=>n===null||count(n)))return null;
  names.set(row[0],row[1]);
 }
 for(const t of h.categories){
  if(!identifier(t?.id)||themeIds.has(t.id)||!text(t.label)||!count(t.documentCount)||t.documentCount>summary.documentsWithCues||
    !count(t.paragraphCueCount)||!Array.isArray(t.byOutletYear))return null;
  themeIds.add(t.id);themes.push({label:t.label,id:t.id,value:t.documentCount,paragraphs:t.paragraphCueCount,buckets:t.byOutletYear.length});
  const seen=new Set();let total=0;
  for(const row of t.byOutletYear){
   if(!Array.isArray(row)||row.length!==3||!names.has(row[0])||!yearValid(row[1])||!count(row[2])||row[2]<1||row[2]>t.documentCount)return null;
   const [id,year,value]=row,key=id+' '+year;
   if(seen.has(key))return null;
   seen.add(key);total+=value;if(total>t.documentCount)return null;groups.push({theme:t.label,themeId:t.id,outlet:names.get(id),outletId:id,year,value});
  }
  if(total!==t.documentCount)return null;
 }
 for(const row of r.rows)if(!Array.isArray(row)||row.length!==fields.length||!text(row[0])||!row.slice(1).every(count))return null;
 const q=tx(request.q),axis=request.axis;
 const scope=request.theme===undefined?null:themes.find(t=>t.id===request.theme);
 if(request.theme!==undefined&&(!scope||!groups.some(g=>g.themeId===request.theme&&g.outletId===request.outlet)))return null;
 if(axis==='coverage'){
  const theme=request.q?themes.find(t=>t.id===request.q):themes[0];
  if(!theme)return null;
  const counts=new Map();
  let unknownYear=0,unknownOutlet=0,bothUnknown=0;
  for(const row of groups){
   if(row.themeId!==theme.id)continue;
   if(row.year==='UNKNOWN')unknownYear+=row.value;
   if(row.outletId==='UNKNOWN'){unknownOutlet+=row.value;if(row.year==='UNKNOWN')bothUnknown+=row.value;continue;}
   const prior=counts.get(row.outletId)||{id:row.outletId,label:row.outlet,value:0};
   prior.value+=row.value;counts.set(row.outletId,prior);
  }
  const outlets=[...counts.values()].sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));
  if(outlets.reduce((sum,row)=>sum+row.value,unknownOutlet)!==theme.value)return null;
  const lead=outlets[0],uniqueLead=lead&&lead.value!==(outlets[1]?.value??null);
  const URLs=uniqueLead?h.outlets.find(r=>r[0]===lead.id)?.[3]:null;
  const concentration=uniqueLead&&Number.isSafeInteger(URLs)&&URLs>0&&URLs<=summary.processedUrls&&lead.value<=theme.value?
   {source:lead.label,URLs,allURLs:summary.processedUrls,cued:lead.value,allCued:theme.value}:null;
  return {c,summary,request,theme,choices:themes,outlets,unknownYear,unknownOutlet,bothUnknown,concentration};
 }
 let hits=[];
 if(axis==='theme'){
  hits=themes.filter(t=>matches([t.label,t.id],q,[t.label])).sort((a,b)=>b.value-a.value);
 }else if(historicalAxes.has(axis)){
  const byValue=(a,b)=>b.value-a.value;
  hits=groups.filter(g=>(!scope||(g.themeId===request.theme&&g.outletId===request.outlet))&&matches([g.theme,g.themeId,g.outlet,g.outletId,g.year,yearLabel(g.year)],q,[g.theme,labelOnly(g.outlet),yearLabel(g.year)])).sort(axis==='outlet'?byValue:(a,b)=>(a.year==='UNKNOWN')-(b.year==='UNKNOWN')||b.year.localeCompare(a.year)||byValue(a,b));
 }else if(axis==='resources'){
  hits=r.rows.map(([label,value,...metrics])=>({label,value,metrics})).filter(g=>matches([g.label],q,[labelOnly(g.label)])).sort((a,b)=>b.value-a.value);
 }else{
  hits=data[axisFields[axis]].map(x=>({label:axis==='publisher'?x.key:axis==='date'?x.month:topicLabels[x.topic],token:x.topic,value:x.versions,urls:x.urls}))
    .filter(x=>matches([x.label,x.token||''],q,axis==='topic'?[x.label]:[]))
    .sort(axis==='date'?(a,b)=>b.label.localeCompare(a.label):(a,b)=>b.value-a.value);
 }
 const scale=hits.reduce((max,x)=>Math.max(max,x.value),1);
 const pageSize=20,pages=Math.max(1,Math.ceil(hits.length/pageSize));
 if(request.page>pages)return null;
 return {c,summary,request,rows:hits.slice((request.page-1)*pageSize,request.page*pageSize),total:hits.length,pages,scale,themeCount:themes.length,groupCount:groups.length,resourceCount:r.rows.length,...(scope?{scope:{theme:scope.label,outlet:names.get(request.outlet)}}:{})};
}
const href=({axis='theme',q='',page=1,theme,outlet}={})=>route+'&axis='+encodeURIComponent(axis)+(theme?'&theme='+encodeURIComponent(theme)+'&outlet='+encodeURIComponent(outlet):'')+(q?'&q='+encodeURIComponent(q):'')+(page!==1?'&page='+page:'');
const descriptions={
 theme:'Механички препознати трагови у историјским текстовима. Изаберите тему да видите расподелу по извору и години.',
 outlet:'Редови показују тему, извор и годину, по броју текстова са трагом. Упишите име извора, годину или тему да сузите поређење.',
 year:'Исти пресек, по години од новије ка старијој. Непознате године приказане су посебно на крају.',
 resources:'Историјско стање прикупљања по ресурсима, не тренутно стање. Показатељи се преклапају; не сабирају се.',
 publisher:'Домаћин је технички део адресе, не потврђени издавач.',
 date:'Месец објаве наведен у каталошком запису извора, за једнозначно повезане верзије. То није утврђен датум објаве тих верзија.',
 topic:'Дословне ознаке из URL путања, не налази анализе текста нити утврђене теме.'
};
const metricLabels=['Откривено','Референцирано','Стављено у ред','Означено као завршено','На чекању','Неуспело','Сачувани објекти','Индексирани хешеви','Анализирани хешеви'];
function renderCoverage(m,compact){
 const {theme,choices,outlets,unknownYear,unknownOutlet,bothUnknown,concentration:c,summary}=m;
 const bar=(n,max)=>'<meter min="0" max="'+max+'" value="'+n+'" aria-hidden="true"></meter>';
 const table=outlets.map(r=>'<li><a href="'+esc(href({axis:'outlet',theme:theme.id,outlet:r.id}))+'">'+esc(r.label)+'</a> · '+r.value+' текстова'+bar(r.value,outlets[0].value)+'</li>').join('');
 const focus=c?'<aside class="atlas-concentration"><h3>Водећи именовани извор у овом узорку</h3><p><strong>'+esc(c.source)+'</strong></p><ul>'+
 '<li><strong>'+c.URLs+' / '+c.allURLs+'</strong> обрађених адреса у историјском снимку'+bar(c.URLs,c.allURLs)+'</li>'+
 '<li><strong>'+c.cued+' / '+c.allCued+'</strong> текстова са трагом ове теме, приписаних извору'+bar(c.cued,c.allCued)+'</li></ul>'+
 '<p>Адресе и текстови са трагом нису иста јединица. Ово није стопа или мера учесталости теме у медијима, ни потврда догађаја.</p></aside>':'';
 return '<section class="corpus-atlas atlas-coverage" aria-labelledby="atlas-coverage-title">'+
 '<p><a href="'+esc((compact?'./index.html':'')+workbench)+'">Отвори каталог корпуса</a> · <a href="'+esc(href({axis:'theme'}))+'">Све теме</a></p>'+
 '<h1 id="atlas-coverage-title">Обухват историјских трагова</h1><p>Број текстова са механички препознатим трагом, не број догађаја или налаза.</p>'+
 '<form data-atlas-coverage-form><label>Тема <select name="theme">'+choices.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===theme.id?' selected':'')+'>'+esc(x.label)+'</option>').join('')+
 '</select></label> <button type="submit">Прикажи обухват</button></form><h2 tabindex="-1" data-atlas-coverage-theme="'+esc(theme.id)+'">'+esc(theme.label)+'</h2>'+
 '<p>У целом историјском узорку: <strong>'+theme.value+' / '+summary.processedDocuments+'</strong> обрађених текстова. Именилац важи само за цео узорак.</p>'+
 '<p>Непозната година: '+unknownYear+'; непознат извор: '+unknownOutlet+'; оба непозната: '+bothUnknown+'. Категорије се преклапају; бројеви се не сабирају.</p>'+
 focus+'<section><h3>Број текстова по именованом извору</h3>'+(table?'<ol>'+table+'</ol>':'<p>Нема именованих извора за ову тему.</p>')+'</section></section>';
}
function render(data,hash=route,{compact=false}={}){
 const m=read(data,hash);
 if(!m)return invalid;
 if(m.request.axis==='coverage')return renderCoverage(m,compact);
 const {c,summary,request,rows,total,pages,scale}=m,{axis}=request;
 const axesHtml=(keys,label)=>'<nav aria-label="'+label+'"><ul>'+keys.map(k=>'<li><a href="'+esc(href({axis:k}))+'"'+(k===axis?' aria-current="page"':'')+'>'+axes[k]+'</a></li>').join('')+'</ul></nav>';
 const meter=value=>'<meter min="0" max="'+scale+'" value="'+value+'" aria-hidden="true"></meter>';
 const title=v=>'<strong>'+esc(v)+'</strong>';
 const cards=rows.map(v=>{
  const bar=meter(v.value);
  if(axis==='theme')return '<li>'+title(v.label)+'<p>'+v.value+' текстова · '+v.paragraphs+' трагова у пасусима</p>'+bar+'<a href="'+esc(href({axis:'outlet',q:v.id}))+'">Извори и године за тему: '+esc(v.label)+'</a> · <a href="'+esc(href({axis:'coverage',q:v.id}))+'">Обухват за тему: '+esc(v.label)+'</a></li>';
  if(axis==='outlet'||axis==='year')return '<li>'+title(v.theme)+'<p>'+esc(v.outlet)+' · '+esc(yearLabel(v.year))+' · '+v.value+' текстова</p>'+bar+'</li>';
  if(axis==='resources')return '<li>'+title(v.label)+'<p>'+v.value+' познатих URL-ова</p>'+bar+'<details><summary>Стање прикупљања: '+esc(v.label)+'</summary><dl>'+v.metrics.map((n,i)=>'<dt>'+metricLabels[i]+'</dt><dd>'+n+'</dd>').join('')+'</dl></details></li>';
  return '<li>'+title(v.label)+(v.token?' ('+esc(v.token)+')':'')+'<p>'+v.value+' верзија'+(axis==='publisher'?' · '+v.urls+' URL-ова':'')+'</p>'+bar+'</li>';
 }).join('');
 const nav=(request.page>1?'<a href="'+esc(href({...request,page:request.page-1}))+'">Претходна страна</a> ':'')+
  (request.page<pages?'<a href="'+esc(href({...request,page:request.page+1}))+'">Следећа страна</a>':'');
 return '<section class="corpus-atlas" aria-labelledby="corpus-atlas-title"><p><a href="'+esc((compact?'./index.html':'')+workbench)+'">Отвори каталог корпуса</a></p><h1 id="corpus-atlas-title">Мапа јавног корпуса</h1>'+
  '<p><strong>'+m.themeCount+' тема · '+m.groupCount+' пресека теме, извора и године</strong> у '+summary.processedDocuments+' историјски обрађених текстова, по јединственом хешу низа извучених пасуса. Траг је механички препознато помињање, не потврђена тврдња или догађај.</p>'+
  '<p>'+summary.documentsWithCues+' текстова са траговима · '+summary.documentsWithoutCues+' без трагова · '+summary.undatedDocuments+' без утврђене године. Година се односи на метаподатке објаве извора, не на догађај. Неусаглашен извор или датум не добија претпостављену вредност. Категорије се могу преклапати; не сабирају се као јединствени текстови.</p>'+
  axesHtml(['theme','coverage','outlet','year','resources'],'Историјска анализа')+
  '<h2>'+axes[axis]+'</h2><p>'+descriptions[axis]+(axis==='resources'?' Укупно '+m.resourceCount+' група ресурса.':'')+'</p>'+
  (m.scope?'<p>Тачан избор: '+esc(m.scope.theme)+' · '+esc(m.scope.outlet)+' · <a href="'+esc(href({axis:'outlet',q:request.q}))+'">Уклони тачан избор</a></p>':'')+
  '<form data-corpus-atlas-search><label for="corpus-atlas-query">Претражи приказ: '+axes[axis]+'</label> <input type="search" id="corpus-atlas-query" name="q" maxlength="96" value="'+esc(request.q)+'"> <button type="submit">Претражи</button></form>'+
  '<p role="status">Групе у избору: '+total+'. Страна '+request.page+' од '+pages+'.</p>'+
  (cards?'<ol class="corpus-atlas-clusters">'+cards+'</ol>':'<p>Нема подударања у овом приказу.</p>')+
  (nav?'<nav aria-label="Стране резултата">'+nav+'</nav>':'')+
  '<h2>Засебни метаподаци јавног каталога</h2><p>'+c.versions+' верзија, '+c.urls+' јавних URL-ова, '+c.hosts+' домаћина. Каталошки датум извора повезан је са '+c.knownPublicationVersions+' верзија; за '+c.unknownPublicationVersions+' нема тог датума. Ово није исти узорак као историјски пресеци и не мери независну потврду.</p>'+
  axesHtml(['publisher','date','topic'],'Метаподаци јавног каталога')+'</section>';
}
let pendingCoverageFocus=null;
root.addEventListener?.('pagehide',()=>{pendingCoverageFocus=null;});
function takeCoverageFocus(event,currentHref){
 const intent=pendingCoverageFocus;pendingCoverageFocus=null;
 if(!intent||!event?.isTrusted)return null;
 try{
  const old=new URL(event.oldURL),next=new URL(event.newURL),now=new URL(currentHref);
  if(old.hash!==intent.from||next.hash!==intent.to||next.href!==now.href)return null;
  old.hash='';next.hash='';
  return old.href===next.href?intent.id:null;
 }catch{return null;}
}
function focusCoverageHeading(host,id){
 if(!identifier(id))return false;
 const matches=[...(host?.querySelectorAll?.('h2[data-atlas-coverage-theme][tabindex="-1"]')||[])];
 if(matches.length!==1||matches[0].getAttribute('data-atlas-coverage-theme')!==id)return false;
 matches[0].focus();return true;
}
function mount(host,{data,readHash,navigate,compact=false}={}){
 if(!host||typeof readHash!=='function'||typeof navigate!=='function')return null;
 host.innerHTML=render(data,readHash(),{compact});
 const submit=e=>{
  const form=e.target;
  if(form?.matches?.('[data-atlas-coverage-form]')&&host.contains(form)){
   e.preventDefault();pendingCoverageFocus=null;
   const from=readHash(),request=parse(from),id=form.elements?.theme?.value;
   if(request?.axis!=='coverage'||!identifier(id))return;
   const to=href({axis:'coverage',q:id}),previous=read(data,from),next=read(data,to);
   if(!previous||!next||previous.theme.id===next.theme.id)return;
   if(e.isTrusted)pendingCoverageFocus={from,to,id};
   navigate(to);return;
  }
  if(!form?.matches?.('[data-corpus-atlas-search]')||!host.contains(form))return;
  const request=parse(readHash()),q=form.elements?.q?.value;
  if(!request||typeof q!=='string'||q.length>96||/[\p{Cc}]/u.test(q))return;
  e.preventDefault();navigate(href({...request,page:1,q:q.trim()}));
 };
 host.addEventListener('submit',submit);
 return ()=>host.removeEventListener('submit',submit);
}
const api=Object.freeze({route,workbench,parse,read,render,mount,takeCoverageFocus,focusCoverageHeading});
if(typeof module==='object'&&module.exports)module.exports=api;else root.DOSIJE_CORPUS_ATLAS=api;
})(typeof window==='undefined'?globalThis:window);
