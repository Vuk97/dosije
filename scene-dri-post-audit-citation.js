// Draft exact official cross-reference, source-only. No narrative or graph.
((w)=>{
'use strict';
const pin={
  "pairs": [
    {
      "sourceAddition": {
        "id": "source-b96c8a3c5a33ab7384e0",
        "url": "https://www.dri.rs/storage/newaudits/2024-5-PR%20SV%20Informacioni%20sistemi%20JGP%20Beograd.pdf",
        "title": "Послеревизиони извештај ДРИ о мерама исправљања: информациони систем у јавном градском превозу у граду Београду",
        "publisher": "Državna revizorska institucija",
        "kind": "document",
        "note": "Bibliografski zapis DRI, ne sudska odluka niti dokaz ishoda tendera ili sadašnje usklađenosti."
      },
      "bibliographyCandidate": {
        "sourceId": "source-b96c8a3c5a33ab7384e0",
        "sourceUrl": "https://www.dri.rs/storage/newaudits/2024-5-PR%20SV%20Informacioni%20sistemi%20JGP%20Beograd.pdf",
        "title": "Послеревизиони извештај ДРИ о мерама исправљања: информациони систем у јавном градском превозу у граду Београду",
        "publisher": "Državna revizorska institucija",
        "sourceCredit": "Državna revizorska institucija, službeni izveštaj",
        "kind": "post-audit-report-bibliography",
        "documentStage": "POST_AUDIT_REPORT_NOT_COMPLIANCE_OR_JUDGMENT",
        "sourceDate": "2024-04-19",
        "dateKind": "cover-document-date-not-publication",
        "issuerListedDate": "2024-05-24",
        "issuerListedDateKind": "issuer-report-label-date-not-publication",
        "documentIdentifier": "400-488/2023-07/55",
        "metadataOnly": true,
        "publicNarrative": false,
        "publicRaw": false,
        "publicSummary": null,
        "caseIds": [],
        "actorIds": [],
        "questionIds": [],
        "rights": "Kratak izvorni bibliografski opis i pripisani link ka Državnoj revizorskoj instituciji; bez prenosa sadržaja PDF dokumenta."
      }
    },
    {
      "sourceAddition": {
        "id": "source-e4523545da96c579c2b2",
        "url": "https://www.dri.rs/storage/newaudits/2023-5-SV%20Informacioni%20sistem%20u%20javnom%20gradskom%20prevozu%20u%20Beogradu.pdf",
        "title": "Извештај о ревизији сврсисходности пословања: информациони систем у јавном градском превозу у граду Београду",
        "publisher": "Državna revizorska institucija",
        "kind": "document",
        "note": "Bibliografski zapis DRI, ne sudska odluka niti dokaz ishoda tendera ili sadašnje usklađenosti."
      },
      "bibliographyCandidate": {
        "sourceId": "source-e4523545da96c579c2b2",
        "sourceUrl": "https://www.dri.rs/storage/newaudits/2023-5-SV%20Informacioni%20sistem%20u%20javnom%20gradskom%20prevozu%20u%20Beogradu.pdf",
        "title": "Извештај о ревизији сврсисходности пословања: информациони систем у јавном градском превозу у граду Београду",
        "publisher": "Državna revizorska institucija",
        "sourceCredit": "Državna revizorska institucija, službeni izveštaj",
        "kind": "performance-audit-report-bibliography",
        "documentStage": "PERFORMANCE_AUDIT_REPORT_NOT_JUDGMENT",
        "sourceDate": "2024-01-09",
        "dateKind": "cover-document-date-not-publication",
        "issuerListedDate": "2024-01-12",
        "issuerListedDateKind": "issuer-report-label-date-not-publication",
        "documentIdentifier": "400-488/2023-07/43",
        "metadataOnly": true,
        "publicNarrative": false,
        "publicRaw": false,
        "publicSummary": null,
        "caseIds": [],
        "actorIds": [],
        "questionIds": [],
        "rights": "Kratak izvorni bibliografski opis i pripisani link ka Državnoj revizorskoj instituciji; bez prenosa sadržaja PDF dokumenta."
      }
    }
  ],
  "sourceLocator": {
    "physicalPdfPage": 4,
    "section": "Опис ревизије и одзивног извештаја",
    "proofKind": "OFFICIAL_PDF_PARSED_READBACK"
  },
  "targetLocator": {
    "physicalPdfPage": 1,
    "proofKind": "OFFICIAL_PDF_PARSED_COVER_READBACK"
  },
  "referenceMatch": {
    "documentIdentifier": "400-488/2023-07/43",
    "citedDate": "2024-01-09",
    "dateRole": "REFERENCED_REPORT_DATE_MATCHES_TARGET_COVER_NOT_PUBLICATION"
  }
};
const own=(x,k)=>x&&Object.getOwnPropertyDescriptor(x,k);
const value=(x,k)=>{const p=own(x,k);return p&&Object.hasOwn(p,'value')?p.value:undefined;};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const issuerPath=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname.replace(/^www\./i,'')==='dri.rs'?decodeURI(u.pathname).toLowerCase():null;}catch{return null;}};
function endpoint({sourceAddition:s,bibliographyCandidate:m},opts){
 const arg=issuerPath(s.url);
 if(!arg)return false;
 const same=opts.sources.filter(row=>value(row,'id')===s.id||value(row,'url')===s.url||issuerPath(value(row,'url'))===arg);
 if(same.length!==1||'publishedAt' in same[0]||!Object.keys(s).every(k=>value(same[0],k)===s[k]))return false;
 const meta=opts.metadata.filter(row=>value(row,'sourceId')===s.id||value(row,'sourceUrl')===s.url);
 if(meta.length!==1||Object.hasOwn(meta[0],'toJSON')||!Object.keys(m).every(k=>eq(value(meta[0],k),m[k]))||!eq(meta[0],m))return false;
 const g=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources:opts.sources,metadata:opts.metadata}), record=g?.records?.[0];
 return g?.records?.length===1&&g.automaticGraphFacts===0&&g.unresolvedCount===0&&record&&Object.keys(m).every(k=>eq(record[k],m[k]));
}
function selectForExactSource(opts){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 const [from,to]=pin.pairs;
 try {
   if(!opts||Reflect.ownKeys(opts).some(k=>!['sourceId','sources','metadata'].includes(k))||
      value(opts,'sourceId')!==from.sourceAddition.id||![value(opts,'sources'),value(opts,'metadata')].every(Array.isArray)||
      !endpoint(from,opts)||!endpoint(to,opts))return miss;
   const targetId=to.sourceAddition.id;
   return {status:'AVAILABLE_OUTGOING_DRI_POST_AUDIT_REFERENCE',kind:'DRI_POST_AUDIT_CITES_BELGRADE_PERFORMANCE_AUDIT',
    sourceId:from.sourceAddition.id,targetId,targetRoute:'#/izvori?source='+targetId,relationScope:'OUTGOING_SOURCE_NAVIGATION_ONLY',
    sourceLocator:{...pin.sourceLocator},targetLocator:{...pin.targetLocator},referenceMatch:{...pin.referenceMatch},automaticGraphFacts:0};
 }catch{return miss;}
}
function selectIncomingReport(opts){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 const [from,to]=pin.pairs;
 try{
  if(!opts||value(opts,'sourceId')!==to.sourceAddition.id||Reflect.ownKeys(opts).some(k=>!['sourceId','sources','metadata'].includes(k)))return miss;
  const ref=selectForExactSource({sourceId:from.sourceAddition.id,sources:value(opts,'sources'),metadata:value(opts,'metadata')});
  if(ref.status!=='AVAILABLE_OUTGOING_DRI_POST_AUDIT_REFERENCE'||ref.kind!=='DRI_POST_AUDIT_CITES_BELGRADE_PERFORMANCE_AUDIT'||ref.sourceId!==from.sourceAddition.id||ref.targetId!==to.sourceAddition.id||ref.automaticGraphFacts!==0)return miss;
  return {status:'AVAILABLE_INCOMING_DRI_REPORT_READING',kind:'INCOMING_NAVIGATION_NOT_REVERSE_CITATION',sourceId:to.sourceAddition.id,
   target:{sourceId:from.sourceAddition.id,sourceRoute:'#/izvori?source='+from.sourceAddition.id,title:from.bibliographyCandidate.title,documentIdentifier:from.bibliographyCandidate.documentIdentifier},
   sourceLocator:{...ref.sourceLocator},referenceMatch:{...ref.referenceMatch},automaticGraphFacts:0};
 }catch{return miss;}
}
function renderIncomingReport(opts){
 const r=selectIncomingReport(opts);if(r.status!=='AVAILABLE_INCOMING_DRI_REPORT_READING')return '';
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return '<section data-dri-post-audit-incoming aria-label="Послеревизиони извештај који наводи овај извештај"><h2>Послеревизиони извештај који наводи овај извештај</h2>'+
  '<p>Према издвојеном тексту 4. стране PDF-а, послеревизиони извештај наводи извештај 400-488/2023-07/43 од 9. јануара 2024. Датум одговара насловној страни наведеног извештаја, не утврђеном датуму објаве.</p>'+
  '<p><a href="'+esc(r.target.sourceRoute)+'">'+esc(r.target.title)+' · '+esc(r.target.documentIdentifier)+'</a></p>'+
  '<p>Обрнути смер служи навигацији, не значи да ранији извештај цитира каснији. Ово није приказ налаза, оцена планираних мера, потврда њиховог спровођења или окончања поступка.</p></section>';
}
w.DOSIJE_DRI_POST_AUDIT_CITATION=Object.freeze({selectForExactSource,selectIncomingReport,renderIncomingReport});
})(window);
