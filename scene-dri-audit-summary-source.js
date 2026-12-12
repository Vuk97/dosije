// Exact DRI source navigation (issuer listing pair; no source, case or graph admission).
((w)=>{
'use strict';
// A source-page navigation projector. Registry rows and live gates are prepared by separately qualified adapters.
const contracts=Object.freeze({
 OFFICIAL_SUMMARY_OF_SAME_AUDIT:Object.freeze({
  proof:'RECIPROCAL_PUBLISHER_LISTING_EXACT_ARTIFACTS',roles:['FULL_REGULARITY_AUDIT','PUBLISHER_SUMMARY_OF_SAME_AUDIT']
 })
});
const sourceRoute=id=>'#/izvori?source='+encodeURIComponent(id);
const no=(reason='OUT_OF_SCOPE')=>({status:'UNAVAILABLE',reason,automaticGraphFacts:0});
function createExactReadingSelector(qualified){
 if(!Array.isArray(qualified))throw new TypeError('series');
 const copies=qualified.map(x=>{
  const {id,kind,proof,from,to,qualifies}=x??{}, c=contracts[kind];
  if(typeof id!=='string'||!id||!Object.hasOwn(contracts,kind)||proof!==c.proof||typeof qualifies!=='function'||
     from?.id===to?.id||from?.url===to?.url||![from,to].every((r,i)=>r?.role===c.roles[i]&&
       ['id','url','title'].every(k=>typeof r[k]==='string'&&r[k])&&
       typeof r.matchesAlias==='function'))throw new TypeError('individual exact row rejected');
  const endpoint=({id,url,title,role,matchesAlias})=>Object.freeze({id,url,title,role,matchesAlias});
  return Object.freeze({id,kind,proof,from:endpoint(from),to:endpoint(to),qualifies});
 });
 if(new Set(copies.map(x=>x.id)).size!==copies.length||new Set(copies.map(x=>x.from.id)).size!==copies.length)throw new TypeError('ambiguous row');
 const bySource=new Map(copies.map(x=>[x.from.id,x]));
 return function select(options){
  if(!options||Reflect.ownKeys(options).some(k=>!['sourceId','sources','metadata'].includes(k))||!Array.isArray(options.sources))return no();
  const rec=bySource.get(options.sourceId);if(!rec)return no();
  const {from,to}=rec, hits=[[],[]];
  const endpoints=[from,to];
  for(const s of options.sources){
   if(!s)continue;
   let parsed;try { if(typeof s.url==='string')parsed=new URL(s.url); }catch {}
   for(let i=0;i<endpoints.length;i++){
    const ep=endpoints[i];
    if(s.id===ep.id||s.url===ep.url){hits[i].push(s);continue;}
    try{if(parsed&&ep.matchesAlias(parsed))hits[i].push(s);}
    catch{return no('UNVERIFIABLE_ALIAS');}
   }
  }
  for(let i=0;i<2;i++){
   const e=i?to:from, found=hits[i];
   if(found.length===0)return no('ENDPOINT_OMITTED');
   if(found.length!==1||!['id','url','title'].every(k=>found[0]?.[k]===e[k]))return no('AMBIGUOUS_OR_DRIFTED_ENDPOINT');
  }
  try { if(rec.qualifies(options)!==true)return no('QUALIFICATION_UNAVAILABLE'); }catch{return no('QUALIFICATION_UNAVAILABLE');}
  return {status:'AVAILABLE_OUTGOING_EXACT_READING_LINK',kind:rec.kind,proof:rec.proof,
   sourceId:from.id,sourceRole:from.role,target:{sourceId:to.id,role:to.role,title:to.title,sourceRoute:sourceRoute(to.id)},automaticGraphFacts:0};
 };
}


const pin={
  "from": {
    "id": "s-95d8107d7",
    "url": "https://www.dri.rs/storage/newaudits/2025_%D0%A1%D0%95%D0%9A%D0%A2%D0%9E%D0%A0%204_IZV_%D0%88%D0%90%D0%92%D0%9D%D0%9E%20%D0%9F%D0%A0%D0%95%D0%94%D0%A3%D0%97%D0%95%D0%8B%D0%95%20%22%D0%A1%D0%A0%D0%91%D0%98%D0%88%D0%90%D0%93%D0%90%D0%A1%22%2C%20%D0%9D%D0%9E%D0%92%D0%98%20%D0%A1%D0%90%D0%94_P_C64BD099-FC26-42FC-9571-80331F39FDF7.pdf",
    "title": "Извештај о ревизији правилности пословања ЈП „Србијагас“ за 2024. годину",
    "role": "FULL_REGULARITY_AUDIT"
  },
  "to": {
    "id": "s-d7ff32d51",
    "url": "https://www.dri.rs/storage/newaudits/2025_%D0%A1%D0%95%D0%9A%D0%A2%D0%9E%D0%A0%204_RI_%D0%88%D0%90%D0%92%D0%9D%D0%9E%20%D0%9F%D0%A0%D0%95%D0%94%D0%A3%D0%97%D0%95%D0%8B%D0%95%20%22%D0%A1%D0%A0%D0%91%D0%98%D0%88%D0%90%D0%93%D0%90%D0%A1%22%2C%20%D0%9D%D0%9E%D0%92%D0%98%20%D0%A1%D0%90%D0%94_P_0B38CBF0-8E5B-4F3D-BC38-CAB141337564.pdf",
    "title": "Резиме: Извештај о ревизији правилности пословања Јавног предузећа „Србијагас“, Нови Сад, за 2024. годину, у делу који се односи на мере исправљања по Извештају о ревизији правилности пословања из 2021. године",
    "role": "PUBLISHER_SUMMARY_OF_SAME_AUDIT"
  },
  "kind": "OFFICIAL_SUMMARY_OF_SAME_AUDIT",
  "proof": "RECIPROCAL_PUBLISHER_LISTING_EXACT_ARTIFACTS"
};
const affidavit={
  "kind": "audit-report-bibliography",
  "documentStage": "AUDIT_REPORT_NOT_JUDGMENT",
  "documentIdentifier": "400-55/2025-06/9",
  "metadataOnly": true,
  "publicNarrative": false,
  "publicRaw": false
};
const withAliases=entry=>{
 const uuid=new URL(entry.url).pathname.match(/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}/i)[0].toLowerCase();
 return {...entry,matchesAlias:url=>url.hostname.replace(/^www\./,'')==='dri.rs'&&url.pathname.toLowerCase().includes(uuid)};
};
const exact=createExactReadingSelector([{...pin,id:'dri-srbijagas-audit-and-summary',from:withAliases(pin.from),to:withAliases(pin.to),qualifies:options=>{
 if(!Array.isArray(options.metadata)||options.metadata.filter(x=>x?.sourceId===pin.from.id||x?.sourceUrl===pin.from.url).length!==1)return false;
 const qualified=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.(options), record=qualified?.records?.[0];
 return qualified?.automaticGraphFacts===0&&qualified.unresolvedCount===0&&qualified.records?.length===1&&record?.sourceId===pin.from.id&&record.sourceUrl===pin.from.url&&
  Object.keys(affidavit).every(k=>record[k]===affidavit[k]);
}}]);
function selectForExactSource(options){
 const result=exact(options);
 return result.status==='AVAILABLE_OUTGOING_EXACT_READING_LINK'?{...result,sameAudit:true,distinctDocuments:true,independentCorroboration:false,successorProcess:false}:result;
}
w.DOSIJE_DRI_AUDIT_SUMMARY_SOURCE=Object.freeze({selectForExactSource});
})(window);
