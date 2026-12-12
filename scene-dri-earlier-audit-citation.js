// Draft separate exact predecessor citation; relation not admitted based on metadata alone.
((w)=>{
'use strict';
const pins={
  "ids": [
    {
      "id": "s-95d8107d7",
      "url": "https://www.dri.rs/storage/newaudits/2025_%D0%A1%D0%95%D0%9A%D0%A2%D0%9E%D0%A0%204_IZV_%D0%88%D0%90%D0%92%D0%9D%D0%9E%20%D0%9F%D0%A0%D0%95%D0%94%D0%A3%D0%97%D0%95%D0%8B%D0%95%20%22%D0%A1%D0%A0%D0%91%D0%98%D0%88%D0%90%D0%93%D0%90%D0%A1%22%2C%20%D0%9D%D0%9E%D0%92%D0%98%20%D0%A1%D0%90%D0%94_P_C64BD099-FC26-42FC-9571-80331F39FDF7.pdf",
      "title": "Извештај о ревизији правилности пословања ЈП „Србијагас“ за 2024. годину"
    },
    {
      "id": "source-f93792316271268eac2d",
      "url": "https://dri.rs/storage/upload/documents/revision/2021/2021-4-JP%20Srbijagas%20Novi%20Sad.pdf",
      "title": "DRI: revizija pravilnosti poslovanja JP Srbijagas, izveštaj 400-83/2021-06/12"
    }
  ],
  "exactBibliographies": [
    {
      "sourceId": "s-95d8107d7",
      "sourceUrl": "https://www.dri.rs/storage/newaudits/2025_%D0%A1%D0%95%D0%9A%D0%A2%D0%9E%D0%A0%204_IZV_%D0%88%D0%90%D0%92%D0%9D%D0%9E%20%D0%9F%D0%A0%D0%95%D0%94%D0%A3%D0%97%D0%95%D0%8B%D0%95%20%22%D0%A1%D0%A0%D0%91%D0%98%D0%88%D0%90%D0%93%D0%90%D0%A1%22%2C%20%D0%9D%D0%9E%D0%92%D0%98%20%D0%A1%D0%90%D0%94_P_C64BD099-FC26-42FC-9571-80331F39FDF7.pdf",
      "title": "Извештај о ревизији правилности пословања Јавног предузећа „Србијагас“, Нови Сад, за 2024. годину, у делу који се односи на мере исправљања по Извештају о ревизији правилности пословања из 2021. године",
      "publisher": "Državna revizorska institucija",
      "sourceCredit": "Državna revizorska institucija, službeni izveštaj",
      "kind": "audit-report-bibliography",
      "documentStage": "AUDIT_REPORT_NOT_JUDGMENT",
      "sourceDate": "2025-09-15",
      "dateKind": "cover-document-date-not-publication",
      "issuerListedDate": "2025-09-17",
      "issuerListedDateKind": "issuer-report-label-date-not-publication",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak izvorni bibliografski opis i pripisani link ka Državnoj revizorskoj instituciji; bez prenosa sadržaja PDF dokumenta.",
      "documentIdentifier": "400-55/2025-06/9"
    },
    {
      "sourceId": "source-f93792316271268eac2d",
      "sourceUrl": "https://dri.rs/storage/upload/documents/revision/2021/2021-4-JP%20Srbijagas%20Novi%20Sad.pdf",
      "title": "DRI: revizija pravilnosti poslovanja JP Srbijagas, izveštaj 400-83/2021-06/12",
      "publisher": "Državna revizorska institucija",
      "sourceCredit": "Državna revizorska institucija, službeni izveštaj",
      "kind": "audit-report-bibliography",
      "documentStage": "AUDIT_REPORT_NOT_JUDGMENT",
      "sourceDate": "2021-12-27",
      "dateKind": "cover-document-date-not-publication",
      "documentIdentifier": "400-83/2021-06/12",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak izvorni bibliografski opis i pripisani link ka Državnoj revizorskoj instituciji; bez prenosa sadržaja PDF dokumenta."
    }
  ],
  "label": "IV.1 Predmet revizije",
  "physicalPage": 17
};
function selectForExactSource(options){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0};
 const [from,to]=pins.ids;
 if(!options||options.sourceId!==from.id||Reflect.ownKeys(options).some(k=>!['sourceId','sources','metadata'].includes(k))||
    ![options.sources,options.metadata].every(Array.isArray))return no;
 const found=[[],[]], fromUuid='c64bd099-fc26-42fc-9571-80331f39fdf7', toPath=decodeURI(new URL(to.url).pathname).toLowerCase();
 for(const row of options.sources){
   if(!row)continue;
   let aliases=[false,false];try{
    const u=new URL(row.url);
    if(u.hostname.replace(/^www\./,'')==='dri.rs'){
      const path=decodeURI(u.pathname).toLowerCase();aliases=[path.includes(fromUuid),path===toPath];
    }
   }catch{}
   pins.ids.forEach((expected,i)=>{if(row.id===expected.id||row.url===expected.url||aliases[i])found[i].push(row);});
 }
 for(let i=0;i<2;i++){
   const ep=pins.ids[i], expected=pins.exactBibliographies[i];
   if(found[i].length!==1||!Object.keys(ep).every(k=>found[i][0][k]===ep[k]))return no;
   const rows=options.metadata.filter(m=>m?.sourceId===ep.id||m?.sourceUrl===ep.url);
   if(rows.length!==1||JSON.stringify(rows[0])!==JSON.stringify(expected))return no;
   try{
     const gate=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({...options,sourceId:ep.id}), record=gate?.records?.[0];
     if(gate?.automaticGraphFacts!==0||gate?.unresolvedCount!==0||gate?.records?.length!==1||!record||
        !Object.keys(expected).every(k=>JSON.stringify(record[k])===JSON.stringify(expected[k])))return no;
   }catch{return no;}
 }
 return {status:'AVAILABLE_OUTGOING_AUDIT_CITATION_ONLY',kind:'AUDIT_CITES_EARLIER_AUDIT_REPORT',
  sourceId:from.id,scope:'DISTINCT_HISTORICAL_AUDIT_CITED_IN_SECTION_IV_1',locator:{label:pins.label,physicalPage:pins.physicalPage,method:'EXTRACTED_TEXT'},
  target:{sourceId:to.id,sourceRoute:'#/izvori?source='+to.id,role:'SEPARATELY_IDENTIFIED_EARLIER_AUDIT_REPORT',
   documentIdentifier:pins.exactBibliographies[1].documentIdentifier,documentDate:pins.exactBibliographies[1].sourceDate,dateRole:'REPORT_COVER_DATE_NOT_PUBLICATION'},
  sameAudit:false,independentCorroboration:false,findingsEstablished:false,automaticGraphFacts:0};
}
w.DOSIJE_DRI_EARLIER_AUDIT_CITATION=Object.freeze({selectForExactSource});
})(window);
