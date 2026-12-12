/* Exact source-level navigation. Never qualifies the selected corpus body version. */
(function(root){
'use strict';
const text=x=>typeof x==='string'?x:'';
const usable=x=>{try{return typeof x==='string'&&x.trim()===x&&!!x&&!!encodeURIComponent(x);}catch{return false;}};
const url=x=>{try{const u=new URL(x);return usable(x)&&['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
const count=(rows,key)=>{const m=new Map();for(const r of rows){const v=r?.[key];m.set(v,(m.get(v)||0)+1);}return m;};
const structuralPositions=['blockIndex','segmentIndex','paragraphIndex'];
const position=x=>Number.isSafeInteger(x)&&x>0;
// A printed label is literal, never a physical PDF coordinate. Preserve admitted decimal labels as-is.
const printedLabel=x=>position(x)||(typeof x==='string'&&/^[1-9][0-9]{0,15}$/.test(x));
// Ordinary published notice reviews bind a segment to exactly one native position kind.
function noticePositions(x,record){
 if(record.sourceFormat==='html-br-blocks')return position(x?.blockIndex)&&Array.isArray(record.reviewedBrBlocks)&&record.reviewedBrBlocks.includes(x.blockIndex)?['blockIndex']:[];
 if(!position(x?.segmentIndex))return [];
 if(x.kind==='paragraph'&&position(x.paragraphIndex))return ['segmentIndex','paragraphIndex'];
 if(x.kind==='list-item'&&position(x.listIndex)&&position(x.itemIndex))return ['segmentIndex','listIndex','itemIndex'];
 if(x.kind==='table-row'&&position(x.tableIndex)&&position(x.rowIndex))return ['segmentIndex'];
 return [];
}
const locatorKeys=['section','page','paragraph','ooxmlParagraph','headingId','headingText','headingTag','kind','tableIndex','rowIndex','segmentSha256','paragraphSha256','worksheet','selector','cells'];
const recordReady=r=>r&&['summary','qualification','countercontext','rights'].every(k=>typeof r[k]==='string'&&r[k].trim())&&Array.isArray(r.locators)&&r.locators.length>0;
function cleanRecord(r){
 const o={};for(const k of ['sourceId','sourceUrl','sourceType','title','summary','qualification','countercontext','rights','contextRole','contextRoleLabel','contextLabel','dateKind','sourceDate','publishedAt'])if(typeof r[k]==='string')o[k]=r[k];
 o.locators=Array.isArray(r.locators)?r.locators.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).map(x=>Object.fromEntries([...locatorKeys.filter(k=>typeof x[k]==='string'||Number.isSafeInteger(x[k])||(k==='cells'&&Array.isArray(x[k])&&x[k].every(c=>typeof c==='string'))),...(r.sourceType==='official-statement'?structuralPositions.filter(k=>position(x[k])):[]),...(r.sourceType==='official-notice-review'?noticePositions(x,r):[]),...(position(x.physicalPage)?['physicalPage']:[]),...(printedLabel(x.printedPage)?['printedPage']:[])].map(k=>[k,Array.isArray(x[k])?[...x[k]]:x[k]]))):[];
 return o;
}
function buildSourceEvidenceIndex({sources,signals,selectReviews,resolveQuestion,caution=(source,scope)=>root.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(source,scope)}={}){
 const result={available:false,reviewAvailable:typeof selectReviews==='function',questionsAvailable:typeof resolveQuestion==='function',byUrl:new Map(),held:0,directReferenceUnresolved:0,directReferencesAvailable:Array.isArray(signals),automaticGraphFacts:0};
 if(!Array.isArray(sources))return result;
 const ids=count(sources,'id'),urls=count(sources,'url'),byId=new Map();
 for(const s of sources){if(!usable(s?.id)||!url(s?.url)||ids.get(s.id)!==1||urls.get(s.url)!==1){result.held++;continue;}
  const entry={sourceId:s.id,url:s.url,title:text(s.title)||s.url,records:[],questions:[],directReferenceQuestions:[],directReferenceAvailability:Array.isArray(signals)?'AVAILABLE':'UNKNOWN',reviewAvailability:result.reviewAvailable?'AVAILABLE':'UNKNOWN',questionAvailability:result.questionsAvailable&&Array.isArray(signals)?'AVAILABLE':'UNKNOWN',scope:'SOURCE_LEVEL_NOT_SELECTED_BODY_VERSION',questionPathKind:'EXPLICIT_QUALIFIED_BINDINGS_ONLY',bodyVersionReviewed:false};
  if(result.reviewAvailable){try{const selected=selectReviews(s.id);if(selected?.automaticGraphFacts!==0||!Array.isArray(selected?.records))entry.reviewAvailability='UNKNOWN';else {if(selected.unresolvedCount>0)entry.reviewAvailability='PARTIAL_UNKNOWN';for(const r of selected.records){if(recordReady(r)&&r.sourceId===s.id&&r.sourceUrl===s.url)entry.records.push(cleanRecord(r));else{result.held++;entry.reviewAvailability='PARTIAL_UNKNOWN';}}}}catch{entry.reviewAvailability='UNKNOWN';}}
  byId.set(s.id,entry);result.byUrl.set(s.url,entry);
 }
 if(Array.isArray(signals)){const qi=count(signals,'id');for(const q of signals){
  if(!usable(q?.id)||qi.get(q.id)!==1){result.directReferenceUnresolved++;continue;}
  if(!Array.isArray(q.evidenceRefs)){result.directReferenceUnresolved++;continue;}
  const refs=[...new Set(q.evidenceRefs)], accepted=[];let held=0;
  for(const ref of refs){const entry=byId.get(ref);let blocked=false;try{blocked=!!(entry&&caution({id:entry.sourceId,url:entry.url,title:entry.title},q.id));}catch{blocked=true;}
   if(!usable(ref)||!entry||blocked){held++;continue;}accepted.push(entry);
  }
  result.directReferenceUnresolved+=held;
  for(const entry of accepted)entry.directReferenceQuestions.push({questionId:q.id,label:text(q.label),sourceId:entry.sourceId,sourceUrl:entry.url,pathKind:'DECLARED_EVIDENCE_REFERENCE_NOT_QUALIFIED_BINDING',unresolvedRefs:held,classification:text(q.classification),bodyVersionReviewed:false,automaticGraphFacts:0});
 }if(result.directReferenceUnresolved)for(const entry of byId.values())entry.directReferenceAvailability='PARTIAL_UNKNOWN';}
 if(Array.isArray(signals)&&result.questionsAvailable){const ranks={AVAILABLE:0,PARTIAL_UNKNOWN:1,UNKNOWN:2};
  const degrade=(entry,status)=>{if(ranks[status]>ranks[entry.questionAvailability])entry.questionAvailability=status;};
  const degradeAll=status=>{for(const entry of byId.values())degrade(entry,status);};
  const qi=count(signals,'id');for(const q of signals){if(!usable(q?.id)||qi.get(q.id)!==1){result.held++;degradeAll('PARTIAL_UNKNOWN');continue;}try{const resolved=resolveQuestion(q.id);if(resolved?.automaticGraphFacts!==0||!Array.isArray(resolved?.records)){degradeAll('UNKNOWN');continue;}if(resolved.unresolvedCount>0)degradeAll('PARTIAL_UNKNOWN');for(const r of resolved.records){const entry=byId.get(r?.sourceId);if(!recordReady(r)||!entry||r.sourceUrl!==entry.url||!Array.isArray(r.questionIds)||r.questionIds.length!==1||r.questionIds[0]!==q.id){result.held++;if(entry)degrade(entry,'PARTIAL_UNKNOWN');continue;}entry.questions.push({questionId:q.id,label:text(q.label),classification:text(q.classification),evidenceStatus:text(q.evidenceStatus),...cleanRecord(r)});}}catch{degradeAll('UNKNOWN');}}}
 result.available=true;return result;
}
function pathsForDocument(index,document){
 const out={available:index?.available===true,paths:[],automaticGraphFacts:0,bodyVersionReviewed:false,scope:'SOURCE_LEVEL_NOT_SELECTED_BODY_VERSION'};
 if(!out.available||!Array.isArray(document?.urls))return out;
 const seen=new Set();for(const u of document.urls){if(!url(u)||seen.has(u))continue;seen.add(u);const p=index.byUrl.get(u);if(p)out.paths.push(p);}return out;
}
function balancedQualifiedSearch(paths){
 const fields=[];for(const p of paths?.paths||[]){fields.push(p.title,p.sourceId,p.url);for(const r of [...p.records,...p.questions]){for(const k of ['summary','qualification','countercontext','rights','contextRole','contextRoleLabel','contextLabel','title','label'])fields.push(text(r[k]));for(const loc of r.locators||[])fields.push(text(loc.section));}}
 return fields.filter(Boolean).join('\n');
}
const api=Object.freeze({buildSourceEvidenceIndex,pathsForDocument,balancedQualifiedSearch});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DOSIJE_CORPUS_SOURCE_PATHS=api;
})(typeof window!=='undefined'?window:globalThis);
