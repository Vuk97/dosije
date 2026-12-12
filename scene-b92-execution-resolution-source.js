// Draft source-only projection; no retained native body, no current case or action-report relation.
((w)=>{
'use strict';
const row={
  "exactSource": {
    "id": "source-3e32632b01a50618f54c",
    "url": "https://hudoc.exec.coe.int/eng?i=001-240274",
    "title": "Komitet ministara Saveta Evrope: rezolucija CM/ResDH(2024)399, Radio Broadcasting Company B92 AD protiv Srbije",
    "publisher": "Komitet ministara Saveta Evrope",
    "kind": "document",
    "note": "Bibliografski zapis rezolucije o izvršenju presude Evropskog suda za ljudska prava; nije ishod postupka o nabavci vakcina."
  },
  "exactBibliography": {
    "sourceId": "source-3e32632b01a50618f54c",
    "sourceUrl": "https://hudoc.exec.coe.int/eng?i=001-240274",
    "title": "Komitet ministara Saveta Evrope: rezolucija CM/ResDH(2024)399, Radio Broadcasting Company B92 AD protiv Srbije",
    "publisher": "Komitet ministara Saveta Evrope",
    "sourceCredit": "Savet Evrope, Komitet ministara, HUDOC-EXEC",
    "sourceDate": "2024-12-11",
    "dateKind": "resolution-adoption-date-not-verified-publication",
    "kind": "execution-supervision-resolution-bibliography",
    "documentStage": "COMMITTEE_OF_MINISTERS_EXECUTION_RESOLUTION_NOT_DOMESTIC_JUDGMENT",
    "documentIdentifier": "CM/ResDH(2024)399",
    "metadataOnly": true,
    "publicNarrative": false,
    "publicRaw": false,
    "publicSummary": null,
    "caseIds": [],
    "actorIds": [],
    "questionIds": [],
    "rights": "Kratak originalni bibliografski opis uz atribuciju Savetu Evrope i zvanični link; bez prenosa teksta ili priloga."
  },
  "observation": {
    "status": "AVAILABLE_EXECUTION_SUPERVISION_CLOSURE_ONLY",
    "scope": "COMMITTEE_OF_MINISTERS_EXECUTION_SUPERVISION_ONLY",
    "authority": "Komitet ministara Saveta Evrope",
    "credit": "Savet Evrope, Komitet ministara, HUDOC-EXEC",
    "instrument": "CM/ResDH(2024)399",
    "application": "67369/16",
    "adoptionDate": "2024-12-11",
    "membership": "1515TH_MINISTERS_DEPUTIES_MEETING",
    "dateRole": "RESOLUTION_ADOPTION_DATE_NOT_VERIFIED_PUBLICATION",
    "publicationDate": null,
    "legalBasis": "ARTICLE_46_2",
    "executionExamination": "CLOSED_BY_THIS_RESOLUTION",
    "committeeAssessmentScope": "REQUIRED_MEASURES_UNDER_ARTICLE_46_1_AS_STATED_BY_COMMITTEE",
    "sourceReadKind": "OFFICIAL_INDEXED_TEXT_NOT_RETAINED_NATIVE_ORIGINAL",
    "nativeBodyRetained": false,
    "publicRaw": false,
    "translationRole": "INFORMAL_SERBIAN_SUMMARY_NOT_OFFICIAL_TRANSLATION",
    "actionReport": {
      "reference": "DH-DD(2024)437",
      "originalIndependentlyReviewed": false
    },
    "domesticProcurementOutcome": "NOT_ESTABLISHED",
    "generalProcurementLegality": "NOT_ESTABLISHED",
    "currentMediaFreedom": "NOT_ESTABLISHED",
    "automaticGraphFacts": 0,
    "closedGaps": 0,
    "summary": "Komitet ministara Saveta Evrope je rezolucijom CM/ResDH(2024)399, usvojenom 11. decembra 2024, zaključio nadzor nad izvršenjem presude u predmetu Radio Broadcasting Company B92 AD protiv Srbije, predstavka 67369/16. Rezolucija navodi da se Komitet uverio da su preduzete mere potrebne po članu 46 stav 1 i zatvara razmatranje u okviru člana 46 stav 2 Konvencije."
  }
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function selectForExactSource(options){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
 if(!options||options.sourceId!==row.exactSource.id||Reflect.ownKeys(options).some(k=>!['sourceId','sources','metadata'].includes(k))||!Array.isArray(options.sources)||!Array.isArray(options.metadata))return no;
 const sources=options.sources.filter(s=>{
   if(s?.id===row.exactSource.id||s?.url===row.exactSource.url)return true;
   try { const u=new URL(s?.url);return u.hostname.replace(/^www\./,'')==='hudoc.exec.coe.int'&&u.searchParams.getAll('i').includes('001-240274'); }catch{return false;}
 });
 const metadata=options.metadata.filter(s=>s?.sourceId===row.exactSource.id||s?.sourceUrl===row.exactSource.url);
 if(sources.length!==1||metadata.length!==1||!Object.keys(row.exactSource).every(k=>sources[0][k]===row.exactSource[k])||!same(metadata[0],row.exactBibliography))return no;
 let gate;try{gate=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource(options);}catch{return no;}
 const b=gate?.records?.[0];
 if(gate?.records?.length!==1||!b||gate?.unresolvedCount!==0||gate?.automaticGraphFacts!==0||!Object.keys(row.exactBibliography).every(k=>same(b[k],row.exactBibliography[k])))return no;
 return {sourceId:row.exactSource.id,sourceRoute:'#/izvori?source='+row.exactSource.id,...JSON.parse(JSON.stringify(row.observation))};
}
// Draft source-reading reference only. Separate relation qualification required.
const judgmentIdentity={"id":"s-245f6e3ce","url":"https://hudoc.echr.coe.int/rum?i=001-226417","title":"Radio Broadcasting Company B92 AD v. Serbia"};
const judgmentReference={"sourceId":"source-3e32632b01a50618f54c","application":"67369/16","kind":"EXECUTION_SUPERVISION_RESOLUTION_REFERENCES_EXACT_ECHR_JUDGMENT","notificationDate":"2023-09-05","finalDate":"2023-12-05"};
function selectJudgmentReference(options){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
 let base;try{base=selectForExactSource(options);}catch{return no;}
 if(base.status!=='AVAILABLE_EXECUTION_SUPERVISION_CLOSURE_ONLY'||base.sourceId!==judgmentReference.sourceId||
    base.application!==judgmentReference.application||base.instrument!=='CM/ResDH(2024)399')return no;
 const hits=options.sources.filter(entry=>{
   if(entry?.id===judgmentIdentity.id||entry?.url===judgmentIdentity.url)return true;
   try{
     const url=new URL(entry?.url);
     return url.hostname.replace(/^www\./,'')==='hudoc.echr.coe.int'&&['i','id'].some(key=>url.searchParams.getAll(key).includes('001-226417'));
   }catch{return false;}
 });
 if(hits.length!==1||!Object.keys(judgmentIdentity).every(key=>hits[0]?.[key]===judgmentIdentity[key]))return no;
 return {status:'AVAILABLE_OUTGOING_EXACT_ACT_REFERENCE',kind:judgmentReference.kind,sourceId:base.sourceId,
  application:base.application,target:{sourceId:judgmentIdentity.id,sourceRoute:'#/izvori?source='+judgmentIdentity.id,title:judgmentIdentity.title,
   role:'ECHR_JUDGMENT',notificationDate:judgmentReference.notificationDate,notificationDateRole:'JUDGMENT_NOTIFICATION_DATE',
   finalDate:judgmentReference.finalDate,finalDateRole:'FINAL_DATE_RECOUNTED_IN_RESOLUTION'},
  automaticGraphFacts:0,closedGaps:0};
}
function selectIncomingJudgment(options){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
 if(!options||options.sourceId!==judgmentIdentity.id||Reflect.ownKeys(options).some(k=>!['sourceId','sources','metadata'].includes(k)))return no;
 let forward;try{forward=selectJudgmentReference({...options,sourceId:judgmentReference.sourceId});}catch{return no;}
 if(forward?.status!=='AVAILABLE_OUTGOING_EXACT_ACT_REFERENCE'||forward.kind!==judgmentReference.kind||forward.sourceId!==judgmentReference.sourceId||forward.target?.sourceId!==judgmentIdentity.id||forward.automaticGraphFacts!==0||forward.closedGaps!==0)return no;
 return {status:'AVAILABLE_INCOMING_SUPERVISION_READING',sourceId:judgmentIdentity.id,application:forward.application,
  kind:'INCOMING_NAVIGATION_FROM_QUALIFIED_EXECUTION_RESOLUTION_NOT_REVERSE_CITATION',
  target:{sourceId:row.exactSource.id,sourceRoute:'#/izvori?source='+row.exactSource.id,title:row.exactBibliography.title,documentIdentifier:row.exactBibliography.documentIdentifier},
  automaticGraphFacts:0,closedGaps:0};
}
function renderIncomingJudgment(options){
 const selected=selectIncomingJudgment(options);
 if(selected.status!=='AVAILABLE_INCOMING_SUPERVISION_READING')return '';
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return '<section data-b92-incoming-supervision aria-label="Надзор над извршењем ове пресуде"><h3>Надзор над извршењем ове пресуде</h3>'+
  '<p>Представка '+esc(selected.application)+'. Резолуција Комитета министара Савета Европе наводи ову пресуду. Комитет је том резолуцијом закључио надзор над извршењем. Ово је навигација ка резолуцији која је наводи, а не цитат резолуције у пресуди.</p>'+
  '<p><a href="'+esc(selected.target.sourceRoute)+'">'+esc(selected.target.title)+'</a></p>'+
  '<p>Веза се односи на надзор над извршењем пресуде Европског суда за људска права. Не утврђује исход било ког домаћег поступка, општу законитост или садашњи статус предмета.</p></section>';
}
w.DOSIJE_B92_EXECUTION_RESOLUTION_SOURCE=Object.freeze({selectForExactSource,selectJudgmentReference,selectIncomingJudgment,renderIncomingJudgment});
})(window);
