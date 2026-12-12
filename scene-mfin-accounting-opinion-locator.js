// Exact bulletin reading pointer; no opinion result or contract terms.
((w)=>{
'use strict';
const source={
  "id": "source-b4ab7573d2cc4f1913dc",
  "url": "https://www.mfin.gov.rs/upload/media/zkd4Gy_6257ef535d981.pdf",
  "title": "Bilten Ministarstva finansija, broj 3 (mart 2022)",
  "publisher": "Ministarstvo finansija Republike Srbije",
  "kind": "document",
  "note": "Bibliografski zapis celog broja biltena; mesec iz oznake izdanja nije potvrđen datum objave."
};
const bibliography={
  "sourceId": "source-b4ab7573d2cc4f1913dc",
  "sourceUrl": "https://www.mfin.gov.rs/upload/media/zkd4Gy_6257ef535d981.pdf",
  "title": "Bilten Ministarstva finansija, broj 3 (mart 2022)",
  "publisher": "Ministarstvo finansija Republike Srbije",
  "sourceCredit": "Ministarstvo finansija Republike Srbije, bilten",
  "sourceDate": null,
  "dateKind": "UNKNOWN",
  "kind": "newsletter",
  "metadataOnly": true,
  "publicNarrative": false,
  "publicRaw": false,
  "publicSummary": null,
  "caseIds": [],
  "actorIds": [],
  "questionIds": [],
  "rights": "Kratak pripisani bibliografski opis i link ka izdanju; bez prenosa sadržaja biltena ili priloga."
};
const own=(row,key)=>{const d=row&&Object.getOwnPropertyDescriptor(row,key);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const key=v=>{try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'')==='mfin.gov.rs'?decodeURI(u.pathname).replace(/\/{2,}/g,'/').toLowerCase():null;}catch{return null;}};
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
  return {status:'AVAILABLE_EXACT_READING_LOCATOR',kind:'MFIN_ACCOUNTING_OPINION_RECOUNTED_REQUEST_LOCATOR_ONLY',sourceId:source.id,sourceUrl:source.url,
   physicalPdfPage:145,printedPdfPage:144,proofKind:'OFFICIAL_PDF_PARSED_PAGE_READBACK',underlyingRequestAndAgreementIndependentlyReviewed:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_MFIN_ACCOUNTING_OPINION_LOCATOR=Object.freeze({selectForExactSource});
})(window);
