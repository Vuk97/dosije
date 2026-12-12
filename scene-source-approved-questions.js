/* Navigation only: project existing, explicitly resolved question bindings. */
(function(root){
'use strict';
const roles=Object.freeze({
  'approved-supplemental':'Изричито одобрена допунска веза',
  'institutional-context-not-resolution':'Институционални контекст, не разрешење питања',
  'institutional-counterstatement-not-resolution':'Институционални одговор, не разрешење питања',
  'normative-context-not-legality':'Нормативни контекст, не оцена законитости',
  'judicial-record-not-case-closure':'Судски запис, не окончање предмета'
});
const usable=x=>typeof x==='string'&&x.length>0&&x.trim()===x;
const urlKey=x=>{
  try{
    if(!usable(x))return null;
    const u=new URL(x);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;
    const params=[...u.searchParams].map(([k,v])=>JSON.stringify([k.toLowerCase(),v])).sort();
    return JSON.stringify([u.host.toLowerCase().replace(/^www\./,''),decodeURIComponent(u.pathname).replace(/\/{2,}/g,'/').replace(/\/$/,'').toLowerCase(),params]);
  }catch{return null;}
};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function exactSource(sourceId,sources){
  if(!usable(sourceId)||!Array.isArray(sources))return null;
  const candidates=sources.filter(s=>s?.id===sourceId);if(candidates.length!==1)return null;
  const candidate=candidates[0], key=urlKey(candidate.url);
  return key&&sources.filter(s=>urlKey(s?.url)===key).length===1?candidate:null;
}
function requestCandidate({sourceId,sources}={}){
  try {
    const approved=root.DOSIJE_APPROVED_QUESTION_BINDINGS;
    if(!usable(sourceId)||!Array.isArray(approved))return false;
    const candidates=approved.filter(row=>usable(row?.questionId)&&row?.record?.sourceId===sourceId&&
      (row.context===undefined||row.context?.relationKind!=='approved-supplemental'&&Object.hasOwn(roles,row.context?.relationKind)));
    if(!candidates.length)return false;
    const candidate=exactSource(sourceId,sources);
    return candidate&&candidates.some(row=>row.record.sourceUrl===candidate.url&&!root.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(candidate,row.questionId))?candidate:null;
  } catch {return false;}
}
function canRequest(options){return !!requestCandidate(options);}
function parsedRequestCandidate(query,{sources}={}){
  try {
    const params=new URLSearchParams(query), ids=params.getAll('source'), checks=params.getAll('approved-questions');
    if([...params].length!==2||ids.length!==1||checks.length!==1||checks[0]!=='1')return null;
    return requestCandidate({sourceId:ids[0],sources})||null;
  } catch {return null;}
}
function requestId(query,options){return parsedRequestCandidate(query,options)?.id||null;}
function requestHref(options){
  try{return canRequest(options)?'#/izvori?source='+encodeURIComponent(options.sourceId)+'&approved-questions=1':'';}catch{return '';}
}
function renderRequest(options){
  const href=requestHref(options);
  return href?'<a class="text-link" href="'+esc(href)+'">Провери одобрене везе ка питањима</a>':'';
}
function selectQualified({sourceId,sources},checkedCandidate){
  try {
    const resolver=root.DOSIJE_CURATED_QUESTION_BINDINGS, signals=root.DOSIJE_SIGNALS?.signals;
    if(!usable(sourceId)||!Array.isArray(sources)||!Array.isArray(signals)||typeof resolver?.resolveForSource!=='function'||typeof resolver.resolve!=='function')return [];
    const candidate=checkedCandidate??exactSource(sourceId,sources);if(!candidate)return [];
    const url=candidate.url;
    const result=resolver.resolveForSource({sourceId,sources});
    if(result?.automaticGraphFacts!==0||!Array.isArray(result.records))return [];
    const entries=[],counts=new Map();
    for(const row of result.records)counts.set(row?.questionId,(counts.get(row?.questionId)||0)+1);
    for(const row of result.records){
      const {questionId,questionLabel,record,bindingKind}=row||{};
      if(!usable(questionId)||!usable(questionLabel)||counts.get(questionId)!==1||record?.sourceId!==sourceId||record.sourceUrl!==url)continue;
      const matches=signals.filter(q=>q?.id===questionId);
      if(matches.length!==1||matches[0].label!==questionLabel||root.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(candidate,questionId))continue;
      const role=record.contextRole===undefined?bindingKind:bindingKind===undefined?record.contextRole:null;
      if(!Object.hasOwn(roles,role))continue;
      const proof=resolver.resolve(matches[0],sources);
      if(proof?.automaticGraphFacts!==0||proof.unresolvedCount!==0||!Array.isArray(proof.records))continue;
      const same=proof.records.filter(r=>r?.sourceId===sourceId&&r?.sourceUrl===url);
      if(same.length!==1||same[0].contextRole!==record.contextRole)continue;
      let href;try{href='#/signali?pitanje='+encodeURIComponent(questionId);}catch{continue;}
      entries.push({questionId,questionLabel,role,href});
    }
    return entries;
  } catch {return [];}
}
function select(options={}){return selectQualified(options);}
function renderEntries(entries){
  if(!entries.length)return '';
  return '<section class="source-approved-questions" aria-label="Одобрена упућивања на истраживачка питања"><h2>Одобрена упућивања на истраживачка питања</h2><p>Ове везе служе за читање контекста. Не потврђују наводе, преглед ове верзије текста или исход.</p><ul>'+entries.map(r=>'<li><a href="'+esc(r.href)+'">'+esc(r.questionLabel)+'</a><p>'+roles[r.role]+'</p></li>').join('')+'</ul></section>';
}
function render(options){return renderEntries(select(options));}
function renderRequested(query,{sources}={}){
  try{
    const candidate=parsedRequestCandidate(query,{sources});
    if(!candidate)return null;
    const sourceId=candidate.id;
    return {sourceId,html:renderEntries(selectQualified({sourceId,sources},candidate))};
  }catch{return null;}
}
root.DOSIJE_SOURCE_APPROVED_QUESTIONS=Object.freeze({select,render,canRequest,requestId,requestHref,renderRequest,renderRequested});
})(window);
