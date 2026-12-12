// Source-only navigation from the report's exact request reference, not new findings.
((w)=>{
'use strict';
const pins=[
  {
    "source": {
      "id": "source-3cf10e02f3681fd3ba5c",
      "url": "https://www.ebrd.com/content/dam/ebrd_dxp/assets/pdfs/ipam/project-complaints-mechanism-pcm-registry/2013/2013-02-eps-power-ii/2013-02-Compliance-Review-Report.pdf",
      "title": "EPS Power II: Compliance Review Report — PCM 2013/02",
      "publisher": "European Bank for Reconstruction and Development (EBRD)",
      "kind": "document",
      "note": "Bibliografski zapis izveštaja mehanizma PCM, ne sudska odluka ili potvrda sadašnjeg stanja."
    },
    "meta": {
      "sourceId": "source-3cf10e02f3681fd3ba5c",
      "sourceUrl": "https://www.ebrd.com/content/dam/ebrd_dxp/assets/pdfs/ipam/project-complaints-mechanism-pcm-registry/2013/2013-02-eps-power-ii/2013-02-Compliance-Review-Report.pdf",
      "title": "EPS Power II: Compliance Review Report — PCM 2013/02",
      "publisher": "European Bank for Reconstruction and Development (EBRD)",
      "sourceCredit": "Source: EBRD, Project Complaint Mechanism",
      "sourceDate": null,
      "coverMonth": "2015-07",
      "dateKind": "cover-month-not-verified-publication",
      "kind": "compliance-review-report",
      "requestNumber": "2013/02",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak pripisani bibliografski opis i link ka službenom izveštaju EBRD; bez prenosa teksta, slika ili priloga."
    }
  },
  {
    "source": {
      "id": "source-bcbfd4fb08cb4760a8dd",
      "url": "https://www.ebrd.com/content/dam/ebrd_dxp/assets/pdfs/ipam/project-complaints-mechanism-pcm-registry/2013/2013-02-eps-power-ii/2013-02-Eligibility-Assessment-Report.pdf",
      "title": "Project Complaint Mechanism: Eligibility Assessment Report — Complaint: EPS Power II Project",
      "publisher": "European Bank for Reconstruction and Development (EBRD)",
      "kind": "document",
      "note": "Bibliografski identitet i zvanični link; naslov je pripisan izdavaču, ne nezavisna potvrda finansijskih ili proceduralnih navoda."
    },
    "meta": {
      "title": "Project Complaint Mechanism: Eligibility Assessment Report — Complaint: EPS Power II Project",
      "publisher": "European Bank for Reconstruction and Development (EBRD)",
      "sourceCredit": "Source: EBRD",
      "requestNumber": "2013/02",
      "sourceUrl": "https://www.ebrd.com/content/dam/ebrd_dxp/assets/pdfs/ipam/project-complaints-mechanism-pcm-registry/2013/2013-02-eps-power-ii/2013-02-Eligibility-Assessment-Report.pdf",
      "kind": "eligibility-assessment",
      "publishedAt": null,
      "capturedAt": "2026-11-14T08:07:17.235897+00:00",
      "publicSummary": null,
      "publicRaw": false,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "sourceId": "source-bcbfd4fb08cb4760a8dd",
      "metadataOnly": true,
      "publicNarrative": false,
      "rights": "Bibliographic identification and credited official link only; no narrative, raw reproduction, images, financial assertions or inferred relationships."
    }
  }
];
const own=(o,k)=>{const d=o&&Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const exact=(o,p)=>!!o&&Reflect.ownKeys(o).length===Object.keys(p).length&&Object.keys(p).every(k=>eq(own(o,k),p[k]));
function issuerAlias(v,canonical){
 try{
  const u=new URL(v),t=new URL(canonical);
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'')!=='ebrd.com')return false;
  const leaf=decodeURIComponent(u.pathname).replace(/\/+$/,'').split('/').at(-1).toLowerCase();
  return leaf===t.pathname.split('/').at(-1).toLowerCase();
 }catch{return false;}
}
function qualified(p,sources,metadata){
 const s=p.source,m=p.meta;
 const ss=sources.filter(r=>own(r,'id')===s.id||own(r,'url')===s.url||issuerAlias(own(r,'url'),s.url));
 const mm=metadata.filter(r=>own(r,'sourceId')===m.sourceId||own(r,'sourceUrl')===m.sourceUrl||issuerAlias(own(r,'sourceUrl'),m.sourceUrl));
 if(ss.length!==1||mm.length!==1||!exact(ss[0],s)||!exact(mm[0],m))return false;
 const q=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
 return q?.automaticGraphFacts===0&&q.unresolvedCount===0&&q.records?.length===1&&Object.keys(m).every(k=>eq(q.records[0][k],m[k]));
}
function selectForExactSource(o){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
  if(!o||Reflect.ownKeys(o).some(k=>!['sourceId','sources','metadata'].includes(k)))return miss;
  const sourceId=own(o,'sourceId'),sources=own(o,'sources'),metadata=own(o,'metadata');
  if(sourceId!==pins[0].source.id||!Array.isArray(sources)||!Array.isArray(metadata)||!pins.every(p=>qualified(p,sources,metadata)))return miss;
  const targetId=pins[1].source.id;
  return {status:'AVAILABLE_PCM_PRIOR_ELIGIBILITY_READING',kind:'PCM_REPORT_REFERENCES_ELIGIBILITY_ASSESSMENT_SAME_REQUEST',
   sourceId,targetId,targetRoute:'#/izvori?source='+targetId,requestNumber:'2013/02',referencePhysicalPage:4,
   directHyperlinkEstablished:false,exactTargetVersionEstablished:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_PCM_ELIGIBILITY_REFERENCE=Object.freeze({selectForExactSource});
})(window);
