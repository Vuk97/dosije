// Staged source-only navigation. Separate metadata admission and final gate required.
((w)=>{'use strict';
const pins=[{"sourceAddition":{"id":"source-03b482bdfea10e256021","url":"https://www.energy-community.org/enc-lex/cases/registry/2020/case0120RS.html","title":"Case ECS-01/20: Serbia / environment","publisher":"Energy Community Secretariat","kind":"document","note":"Bibliografski zapis stranice službenog registra, ne potpisani akt ili potvrda sadašnjeg stanja."},"bibliographyCandidate":{"sourceId":"source-03b482bdfea10e256021","sourceUrl":"https://www.energy-community.org/enc-lex/cases/registry/2020/case0120RS.html","title":"Case ECS-01/20: Serbia / environment","publisher":"Energy Community Secretariat","sourceCredit":"Energy Community Secretariat, evidencija predmeta","sourceDate":null,"dateKind":"UNKNOWN","kind":"registry-entry-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka zvaničnoj stranici registra; bez prenosa teksta ili priloga."}},{"sourceAddition":{"id":"source-cb112b5718c1588c9c57","url":"https://www.energy-community.org/enc-lex/cases/registry/2021/case1021RS.html","title":"Case ECS-10/21: Serbia / environment","publisher":"Energy Community Secretariat","kind":"document","note":"Bibliografski zapis stranice službenog registra, ne potpisani akt ili potvrda sadašnjeg stanja."},"bibliographyCandidate":{"sourceId":"source-cb112b5718c1588c9c57","sourceUrl":"https://www.energy-community.org/enc-lex/cases/registry/2021/case1021RS.html","title":"Case ECS-10/21: Serbia / environment","publisher":"Energy Community Secretariat","sourceCredit":"Energy Community Secretariat, evidencija predmeta","sourceDate":null,"dateKind":"UNKNOWN","kind":"registry-entry-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka zvaničnoj stranici registra; bez prenosa teksta ili priloga."}}];
function runtime(w,pins){
 const own=(o,k)=>{const d=o&&Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
 const equal=(o,p)=>!!o&&Reflect.ownKeys(o).length===Object.keys(p).length&&Object.keys(p).every(k=>JSON.stringify(own(o,k))===JSON.stringify(p[k]));
 const alias=(v,canon)=>{try{const u=new URL(v),t=new URL(canon);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname.toLowerCase().replace(/\.$/,'').replace(/^www\./,'')===t.hostname.replace(/^www\./,'')&&decodeURIComponent(u.pathname).replace(/\/+$/,'')===t.pathname;}catch{return false;}};
 function qualifies(p,sources,metadata){
  const s=p.sourceAddition,m=p.bibliographyCandidate;
  const a=sources.filter(x=>own(x,'id')===s.id||alias(own(x,'url'),s.url));
  const b=metadata.filter(x=>own(x,'sourceId')===s.id||alias(own(x,'sourceUrl'),s.url));
  if(a.length!==1||b.length!==1||!equal(a[0],s)||!equal(b[0],m))return false;
  const q=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
  return q?.automaticGraphFacts===0&&q.unresolvedCount===0&&q.records?.length===1&&Object.keys(m).every(k=>JSON.stringify(own(q.records[0],k))===JSON.stringify(m[k]));
 }
 function selectForExactSource(o){
  const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
  try{
   if(!o||Reflect.ownKeys(o).some(k=>!['sourceId','sources','metadata'].includes(k)))return miss;
   const id=own(o,'sourceId'),sources=own(o,'sources'),metadata=own(o,'metadata');
   if(id!==pins[0].sourceAddition.id||!Array.isArray(sources)||!Array.isArray(metadata)||!pins.every(p=>qualifies(p,sources,metadata)))return miss;
   return {status:'AVAILABLE',kind:'EDITORIAL_READING_FROM_LITERAL_REGISTRY_REFERENCE',sourceId:id,targetId:pins[1].sourceAddition.id,targetRoute:'#/izvori?source='+pins[1].sourceAddition.id,directHyperlinkEstablished:false,automaticGraphFacts:0};
  }catch{return miss;}
 }
 return {selectForExactSource};
}
w.DOSIJE_ECS_REGISTRY_REFERENCE=Object.freeze(runtime(w,pins));
})(window);
