// Explicit opt-in source-library navigation: no graph, case membership or derived chronology.
((w)=>{
 'use strict';
 const trust=Object.freeze({
  'ADOPTED_AMENDMENT_CITES_EARLIER_LAW':Object.freeze(['DOSIJE_EXPO_EARLIER_LAW_REFERENCE','select',null,'review']),
  'PLAN_ATTACHMENT_CITES_HISTORICAL_LAW':Object.freeze(['DOSIJE_PIS_PHASEIV_READING','selectCitedLaw',null,'review']),
  'AERS_DECISION_CITES_SECRETARIAT_OPINION_READING_ONLY':Object.freeze(['DOSIJE_AERS_OPINION_REFERENCE','selectForExactSource','AVAILABLE_SOURCE_REFERENCE','both']),
  'DRI_POST_AUDIT_CITES_BELGRADE_PERFORMANCE_AUDIT':Object.freeze(['DOSIJE_DRI_POST_AUDIT_CITATION','selectForExactSource','AVAILABLE_OUTGOING_DRI_POST_AUDIT_REFERENCE','bibliography']),
  'EXECUTION_SUPERVISION_RESOLUTION_REFERENCES_EXACT_ECHR_JUDGMENT':Object.freeze(['DOSIJE_B92_EXECUTION_RESOLUTION_SOURCE','selectJudgmentReference','AVAILABLE_OUTGOING_EXACT_ACT_REFERENCE','bibliography'])
 });
 const safeId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]+$/.test(v);
 const own=(record,key)=>Object.getOwnPropertyDescriptor(record??{},key)?.value;
 function adapt({kind,sourceId,sources,context,metadata}={}){
  try{
   if(!Object.hasOwn(trust,kind)||!safeId(sourceId)||!Array.isArray(sources))return null;
   const [namespace,method,status,scope]=trust[kind],module=w[namespace];
   if(typeof module?.[method]!=='function')return null;
   const opts={sourceId,sources};
   if(scope==='review'||scope==='both')opts.context=context;
   if(scope==='bibliography'||scope==='both')opts.metadata=metadata;
   const r=module[method](opts);
   if(!r||own(r,'sourceId')!==sourceId||own(r,'kind')!==kind||own(r,'automaticGraphFacts')!==0||
      (status!==null?own(r,'status')!==status:Object.hasOwn(r,'status')))return null;
   const b92=kind==='EXECUTION_SUPERVISION_RESOLUTION_REFERENCES_EXACT_ECHR_JUDGMENT';
   const target=b92?own(r,'target'):null;
   if(b92&&(own(r,'application')!=='67369/16'||own(r,'closedGaps')!==0||own(target,'role')!=='ECHR_JUDGMENT'))return null;
   const to=b92?own(target,'sourceId'):own(r,'targetId');
   if(!safeId(to)||to===sourceId||sources.filter(x=>own(x,'id')===sourceId).length!==1||sources.filter(x=>own(x,'id')===to).length!==1)return null;
   const targetRoute='#/izvori?source='+encodeURIComponent(to);
   if(b92?own(target,'sourceRoute')!==targetRoute:Object.hasOwn(r,'targetRoute')&&own(r,'targetRoute')!==targetRoute)return null;
   return Object.freeze({kind,sourceId,targetId:to,targetRoute,scope:'EDITORIAL_READING_ONLY',automaticGraphFacts:0});
  }catch{return null;}
 }

 const byOrigin=Object.freeze({
  'source-6111a81b151fe4a2ec92':Object.freeze(['PLAN_ATTACHMENT_CITES_HISTORICAL_LAW','source-6c409f850c5e5b79cec2']),
  'source-03047407ca99b069d208':Object.freeze(['ADOPTED_AMENDMENT_CITES_EARLIER_LAW','source-6c409f850c5e5b79cec2']),
  'source-e0f36702ef27e0e76fcb':Object.freeze(['AERS_DECISION_CITES_SECRETARIAT_OPINION_READING_ONLY','source-e2e2f47278a0b29f26ba']),
  'source-b96c8a3c5a33ab7384e0':Object.freeze(['DRI_POST_AUDIT_CITES_BELGRADE_PERFORMANCE_AUDIT','source-e4523545da96c579c2b2']),
  'source-3e32632b01a50618f54c':Object.freeze(['EXECUTION_SUPERVISION_RESOLUTION_REFERENCES_EXACT_ECHR_JUDGMENT','s-245f6e3ce'])
 });
 function route(query){
  try{
   const p=new URLSearchParams(query);
   return [...p].length===1&&p.get('document-citations')==='verified';
  }catch{return false;}
 }
 const href=id=>'#/izvori?source='+encodeURIComponent(id);
 function select({query,sources,context,metadata}={}){
  if(!route(query))return null;
  const miss=Object.freeze({status:'UNAVAILABLE',scope:'ONE_HOP_ALLOWLIST',rows:Object.freeze([]),automaticGraphFacts:0});
  if(!Array.isArray(sources))return miss;
  const rows=[];
  for(const [sourceId,[kind,expectedTargetId]] of Object.entries(byOrigin)){
   try{
    const proof=adapt({kind,sourceId,sources,context,metadata});
    if(proof?.kind!==kind||proof.sourceId!==sourceId||proof.scope!=='EDITORIAL_READING_ONLY'||proof.automaticGraphFacts!==0||
       proof.targetId!==expectedTargetId||proof.targetRoute!==href(expectedTargetId))continue;
    rows.push(Object.freeze({kind,sourceHref:href(sourceId),targetHref:proof.targetRoute}));
   }catch{}
  }
  return Object.freeze({status:rows.length===Object.keys(byOrigin).length?'RESOLVED':rows.length?'PARTIAL':'UNAVAILABLE',scope:'ONE_HOP_ALLOWLIST',rows:Object.freeze(rows),automaticGraphFacts:0});
 }
 const labels=Object.freeze({
  'PLAN_ATTACHMENT_CITES_HISTORICAL_LAW':Object.freeze(['Приложени план IV фазе Националног стадиона','Ранији посебни закон EXPO','Закон наведен у приложеном плану, не цитат из члана уредбе.']),
  'ADOPTED_AMENDMENT_CITES_EARLIER_LAW':Object.freeze(['Измене посебног закона EXPO','Ранији посебни закон EXPO','Ранији закон наведен у изменама.']),
  'AERS_DECISION_CITES_SECRETARIAT_OPINION_READING_ONLY':Object.freeze(['Одлука АЕРС-а о сертификацији Transportgas Srbija','Мишљење Секретаријата 3/24','Мишљење наведено у одлуци, не потврда садашњег стања.']),
  'DRI_POST_AUDIT_CITES_BELGRADE_PERFORMANCE_AUDIT':Object.freeze(['Послеревизиони извештај ДРИ о информационом систему градског превоза','Ранији извештај о ревизији информационог система градског превоза','Ранији извештај наведен у послеревизионом извештају.']),
  'EXECUTION_SUPERVISION_RESOLUTION_REFERENCES_EXACT_ECHR_JUDGMENT':Object.freeze(['Резолуција Комитета министара о надзору над извршењем','Пресуда ЕСЉП у предмету B92, представка 67369/16','Пресуда наведена у резолуцији.'])
 });
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 function render(input){
  const model=select(input);
  if(!model)return '';
  const notice=model.status==='UNAVAILABLE'?'<p role="status">У учитаном пакету ниједна упутница у овом уређеном избору није разрешена. То не значи да упутнице не постоје.</p>':
   model.status==='PARTIAL'?'<p role="status">Приказан је само разрешени део уређеног избора.</p>':'';
  const rows=model.rows.map(r=>{
   const [from,to,role]=labels[r.kind];
   return '<li><p><a href="'+esc(r.sourceHref)+'">'+esc(from)+'</a> → <a href="'+esc(r.targetHref)+'">'+esc(to)+'</a></p><p>'+esc(role)+'</p></li>';
  }).join('');
  return '<section aria-label="Проверене документарне упутнице" data-document-citations><h2>Прати цитате</h2><p>Ово је уређени избор изричитих упутница у документима, један корак од извора до наведеног документа. Не приказује све цитате у библиотеци, не оцењује важење и не додаје везу у граф.</p>'+notice+(rows?'<ul>'+rows+'</ul>':'')+'</section>';
 }
 w.DOSIJE_OPTIN_CITATIONS=Object.freeze({route,select,render});
})(typeof window!=='undefined'?window:globalThis);
