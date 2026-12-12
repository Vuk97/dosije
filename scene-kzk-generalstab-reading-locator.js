// Exact public source reading pointer. Does not describe the underlying agreement.
((w)=>{
'use strict';
const source={
  "id": "source-58bec5c02e3751848326",
  "url": "https://kzk.gov.rs/kzk/wp-content/uploads/2026/02/Atlantic-Incubation-zajednicko-ulaganje.pdf",
  "title": "Zaključak o odbacivanju prijave koncentracije: Atlantic Incubation Partners, Republika Srbija, br. 6/0-02-675/2024-5",
  "publisher": "Komisija za zaštitu konkurencije Republike Srbije",
  "kind": "document",
  "note": "Bibliografska identifikacija akta Komisije, ne potvrda realizacije ili sadašnjeg stanja ugovora."
};
const bibliography={
  "sourceId": "source-58bec5c02e3751848326",
  "sourceUrl": "https://kzk.gov.rs/kzk/wp-content/uploads/2026/02/Atlantic-Incubation-zajednicko-ulaganje.pdf",
  "title": "Zaključak o odbacivanju prijave koncentracije: Atlantic Incubation Partners, Republika Srbija, br. 6/0-02-675/2024-5",
  "publisher": "Komisija za zaštitu konkurencije Republike Srbije",
  "sourceCredit": "Komisija za zaštitu konkurencije, službeni akt",
  "authorInstitution": "Komisija za zaštitu konkurencije Republike Srbije",
  "kind": "official-act-bibliography",
  "sourceDate": "2024-06-21",
  "dateKind": "act-date-not-verified-publication",
  "documentIdentifier": "6/0-02-675/2024-5",
  "metadataOnly": true,
  "publicNarrative": false,
  "publicRaw": false,
  "publicSummary": null,
  "caseIds": [],
  "actorIds": [],
  "questionIds": [],
  "rights": "Kratak bibliografski opis i atribuirani link ka službenom aktu; bez prenosa PDF dokumenta ili ugovora."
};
const own=(row,key)=>{const d=row&&Object.getOwnPropertyDescriptor(row,key);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const key=v=>{try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'')==='kzk.gov.rs'?decodeURI(u.pathname).replace(/\/{2,}/g,'/').toLowerCase():null;}catch{return null;}};
function selectForExactSource(opts){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
  if(!opts||Reflect.ownKeys(opts).some(k=>!['sourceId','sources','metadata'].includes(k))||own(opts,'sourceId')!==source.id)return miss;
  const sources=own(opts,'sources'),metadata=own(opts,'metadata'),canonical=key(source.url);
  if(!canonical||![sources,metadata].every(Array.isArray))return miss;
  const sr=sources.filter(x=>own(x,'id')===source.id||own(x,'url')===source.url||key(own(x,'url'))===canonical);
  const mr=metadata.filter(x=>own(x,'sourceId')===source.id||own(x,'sourceUrl')===source.url||key(own(x,'sourceUrl'))===canonical);
  if(sr.length!==1||mr.length!==1||'publishedAt' in sr[0]||!Object.keys(source).every(k=>own(sr[0],k)===source[k])||
     !Object.keys(bibliography).every(k=>equal(own(mr[0],k),bibliography[k]))||!equal(mr[0],bibliography))return miss;
  const r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:source.id,sources,metadata});
  if(r?.records?.length!==1||r.unresolvedCount!==0||r.automaticGraphFacts!==0||!Object.keys(bibliography).every(k=>equal(r.records[0][k],bibliography[k])))return miss;
  return {status:'AVAILABLE_EXACT_READING_LOCATOR',kind:'KZK_REASONING_RECOUNTED_AGREEMENT_LOCATOR_ONLY',sourceId:source.id,sourceUrl:source.url,
   physicalPdfPage:2,underlyingAgreementIndependentlyReviewed:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_KZK_GENERALSTAB_READING_LOCATOR=Object.freeze({selectForExactSource});
})(window);
