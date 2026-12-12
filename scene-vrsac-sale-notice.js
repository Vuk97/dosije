// Rehearsal only: source-only reading sequence, substantive approval pending.
(function(w){'use strict';
const p={
  "records": [
    {
      "sourceAddition": {
        "id": "source-217c7e408a4ded018ff2",
        "url": "https://privatizacija.privreda.gov.rs/Ministarstvo-privrede/10024/Javni-Poziv-za-ucesce-na-JAVNOM-NADMETANjU-za.shtml",
        "title": "Vršački vinogradi: javni poziv za nadmetanje",
        "publisher": "Agencija za privatizaciju Republike Srbije",
        "kind": "document",
        "note": "Bibliografski zapis javnog poziva, ne dokaz prodaje."
      },
      "bibliographyCandidate": {
        "sourceId": "source-217c7e408a4ded018ff2",
        "sourceUrl": "https://privatizacija.privreda.gov.rs/Ministarstvo-privrede/10024/Javni-Poziv-za-ucesce-na-JAVNOM-NADMETANjU-za.shtml",
        "title": "Vršački vinogradi: javni poziv za nadmetanje",
        "publisher": "Agencija za privatizaciju Republike Srbije",
        "sourceCredit": "Agencija za privatizaciju Republike Srbije; arhiva Ministarstva privrede",
        "sourceDate": "2013-07-08",
        "dateKind": "publisher-visible-notice-date",
        "kind": "privatization-notice-bibliography",
        "documentStage": "PUBLIC_AUCTION_CALL",
        "metadataOnly": true,
        "publicNarrative": false,
        "publicRaw": false,
        "publicSummary": null,
        "caseIds": [],
        "actorIds": [],
        "questionIds": [],
        "rights": "Kratak originalni bibliografski opis i link ka zvaničnoj arhivi; bez prenosa sadržaja ili priloga."
      }
    },
    {
      "sourceAddition": {
        "id": "source-03e62e4c29d550f97694",
        "url": "https://privatizacija.privreda.gov.rs/Ministarstvo-privrede/10281/Obavestenje-o-ponistenju-Javnog-poziva-i-Javnog.shtml",
        "title": "Vršački vinogradi: obaveštenje o poništenju javnog poziva i nadmetanja",
        "publisher": "Agencija za privatizaciju Republike Srbije",
        "kind": "document",
        "note": "Bibliografski zapis obaveštenja, ne potpisana odluka o poništenju."
      },
      "bibliographyCandidate": {
        "sourceId": "source-03e62e4c29d550f97694",
        "sourceUrl": "https://privatizacija.privreda.gov.rs/Ministarstvo-privrede/10281/Obavestenje-o-ponistenju-Javnog-poziva-i-Javnog.shtml",
        "title": "Vršački vinogradi: obaveštenje o poništenju javnog poziva i nadmetanja",
        "publisher": "Agencija za privatizaciju Republike Srbije",
        "sourceCredit": "Agencija za privatizaciju Republike Srbije; arhiva Ministarstva privrede",
        "sourceDate": "2013-12-20",
        "dateKind": "publisher-visible-notice-date",
        "kind": "privatization-notice-bibliography",
        "documentStage": "AUCTION_CANCELLATION_NOTICE_NOT_SIGNED_DECISION",
        "metadataOnly": true,
        "publicNarrative": false,
        "publicRaw": false,
        "publicSummary": null,
        "caseIds": [],
        "actorIds": [],
        "questionIds": [],
        "rights": "Kratak originalni bibliografski opis i link ka zvaničnoj arhivi; bez prenosa sadržaja ili priloga."
      }
    }
  ],
  "proof": {
    "candidateSha256": "76d7ebb59f63d54ee1ef8f6d8151cca46768b483847648b0517817c315231a2a",
    "locatorsSha256": "2aba5287ed7592284b2ccb45e9eefed1604340156b144d444635f5e5d072ee73",
    "native": [
      "cb64dcbd980b79499fbe773384e7561dae2d0871c9e7a107dff2aee4138767e7",
      "61b982fecab799ed8a8379d0ff0f4eefd4a56d7c1074f4d84d5f024136ec536a"
    ]
  },
  "projection": {
    "scope": "SAME_EXACT_SALE_PROCEDURE_INVITATION_AND_ISSUER_NOTICE_ONLY",
    "saleCode": "Р-260713-3438",
    "issuer": "Agencija za privatizaciju Republike Srbije",
    "archiveHost": "Ministarstvo privrede Republike Srbije",
    "reportedCancellation": {
      "decisionId": "10-2725/13-115/01",
      "decisionDate": "2013-12-06",
      "dateRole": "ACT_DATE_RECOUNTED_IN_NOTICE",
      "signedOriginalIndependentlyReviewed": false
    },
    "noticeDateRole": "PUBLICATION_DATE_VISIBLE_ON_ISSUER_NOTICE",
    "callDateRole": "PUBLICATION_DATE_VISIBLE_ON_PUBLIC_CALL",
    "summary": "Prema obaveštenju Agencije za privatizaciju objavljenom 20. decembra 2013, odlukom od 6. decembra poništeni su javni poziv i nadmetanje za deo imovine Vršačkih vinograda, šifra Р-260713-3438. Ta šifra je potvrđena u ranijem zvaničnom pozivu od 8. jula 2013.",
    "completedTransfer": "NOT_ESTABLISHED",
    "payment": "NOT_ESTABLISHED",
    "currentProcedureStatus": "NOT_ESTABLISHED",
    "publicRaw": false,
    "automaticGraphFacts": 0
  }
};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function selectForExactSource(o){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0};
 if(!o||o.sourceId!==p.records[1].sourceAddition.id||!Array.isArray(o.sources)||!Array.isArray(o.metadata)||Object.hasOwn(o,'caseId')||Object.hasOwn(o,'caseAssociation'))return no;
 if(Object.hasOwn(o,'saleCode')&&o.saleCode!==p.projection.saleCode)return no;
 for(const {sourceAddition:s,bibliographyCandidate:b} of p.records){
  const candidates=o.sources.filter(x=>{
   if(x?.id===s.id)return true;
   try{const a=new URL(x?.url),u=new URL(s.url);return a.hostname.replace(/^www\./,'')===u.hostname&&a.pathname.replace(/\/$/,'')===u.pathname;}catch{return false;}
  });
  if(candidates.length!==1||!Object.keys(s).every(k=>candidates[0][k]===s[k]))return no;
  const raw=o.metadata.filter(m=>m?.sourceId===s.id||m?.sourceUrl===s.url);
  if(raw.length!==1||!eq(raw[0],b))return no;
  let x;try{x=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource({sourceId:s.id,sources:o.sources,metadata:o.metadata});}catch{return no;}
  const r=x?.records?.[0];if(x?.automaticGraphFacts!==0||x.unresolvedCount!==0||x.records?.length!==1||r?.sourceId!==s.id||r.sourceUrl!==s.url||r.publicNarrative!==false||
    r.publicRaw!==false||r.metadataOnly!==true||r.sourceDate!==b.sourceDate||r.documentStage!==b.documentStage)return no;
 }
 return {...JSON.parse(JSON.stringify(p.projection)),status:'AVAILABLE_TWO_ISSUER_DOCUMENTS_EXACT_SALE_CODE',
   sourceId:o.sourceId,events:p.records.map(({sourceAddition:s,bibliographyCandidate:b})=>({sourceId:s.id,sourceRoute:'#/izvori?source='+encodeURIComponent(s.id),stage:b.documentStage,publicationDate:b.sourceDate}))};
}
w.DOSIJE_VRSAC_SALE_NOTICE=Object.freeze({selectForExactSource});
})(window);
