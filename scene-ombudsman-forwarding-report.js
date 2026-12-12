// Draft source-only typed report projection. Not loaded by the site, no case attachment.
(function(w){'use strict';
const exact={
  "source": {
    "id": "source-7cac7e92a0aa528b93ec",
    "title": "Redovan godišnji izveštaj Zaštitnika građana za 2025. godinu",
    "publisher": "Zaštitnik građana Republike Srbije",
    "url": "https://ombudsman.rs/attachments/article/8413/%D0%A0%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%20%D0%93%D0%BE%D0%B4%D0%B8%D1%88%D1%9A%D0%B8%20%D0%B8%D0%B7%D0%B2%D0%B5%D1%88%D1%82%D0%B0%D1%98%20%D0%97%D0%B0%D1%88%D1%82%D0%B8%D1%82%D0%BD%D0%B8%D0%BA%D0%B0%20%D0%B3%D1%80%D0%B0%D1%92%D0%B0%D0%BD%D0%B0%20%D0%B7%D0%B0%202025.%20%D0%B3%D0%BE%D0%B4%D0%B8%D0%BD%D1%83.pdf",
    "kind": "document",
    "note": "Godišnji izveštaj za 2025, datiran 13. marta 2026; nije pojedinačna odluka po žalbi."
  },
  "bibliography": {
    "sourceId": "source-7cac7e92a0aa528b93ec",
    "sourceUrl": "https://ombudsman.rs/attachments/article/8413/%D0%A0%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%20%D0%93%D0%BE%D0%B4%D0%B8%D1%88%D1%9A%D0%B8%20%D0%B8%D0%B7%D0%B2%D0%B5%D1%88%D1%82%D0%B0%D1%98%20%D0%97%D0%B0%D1%88%D1%82%D0%B8%D1%82%D0%BD%D0%B8%D0%BA%D0%B0%20%D0%B3%D1%80%D0%B0%D1%92%D0%B0%D0%BD%D0%B0%20%D0%B7%D0%B0%202025.%20%D0%B3%D0%BE%D0%B4%D0%B8%D0%BD%D1%83.pdf",
    "title": "Redovan godišnji izveštaj Zaštitnika građana za 2025. godinu",
    "publisher": "Zaštitnik građana Republike Srbije",
    "sourceCredit": "Zaštitnik građana Republike Srbije, zvanični godišnji izveštaj",
    "sourceDate": "2026-03-13",
    "dateKind": "document-date-not-verified-publication",
    "kind": "institutional-annual-report-bibliography",
    "reportingYear": 2025,
    "metadataOnly": true,
    "publicNarrative": false,
    "publicRaw": false,
    "publicSummary": null,
    "caseIds": [],
    "actorIds": [],
    "questionIds": [],
    "rights": "Kratak originalni bibliografski opis i link ka zvaničnom izveštaju. Nije potvrđeno opšte pravo na prenos sadržaja."
  },
  "proof": {
    "nativeSha256": "9fb0a2519410efd7d73e5f919c05e2e775f0a3fa09b19777f538c9c52554744d",
    "candidateSha256": "3a8ace3edde15285db0eeb87bcee3aacf22a01df2b638d6475e2d5c2ee99a0e6",
    "metadataSha256": "9c409c1d359262ae4b84c528afbd125bcf53ec39f477e6620ee46ef9feb4a376",
    "sourceScopeGateSha256": "c5ce7b9ce6fd361ae54dde1ca804e4d1c52eaea3751daa7d65ee4965760891b9"
  },
  "projection": {
    "scope": "OMBUDSMAN_ANNUAL_REPORT_ATTRIBUTING_MINISTRY_FORWARDING_ONLY",
    "reportIdentifier": "446-5/26",
    "ombudsmanReference": "4219-65/25",
    "reportedAction": "FORWARDED_TO_GOVERNMENT_AS_SECOND_INSTANCE_AS_REPORTED",
    "appealSet": "ALL_TIMELY_AND_PROPER_APPEALS_ONLY_AS_REPORTED",
    "documentDate": "2026-03-13",
    "documentDateRole": "DOCUMENT_COVER_DATE_NOT_PROVEN_UPLOAD_DATE",
    "reportingYear": 2025,
    "forwardingDate": null,
    "publicationDate": null,
    "governmentDisposition": "NOT_ESTABLISHED_BY_REPORT",
    "eiaInstrumentJoin": "NOT_ESTABLISHED",
    "currentProjectStatus": "NOT_ESTABLISHED",
    "locator": {
      "physicalPage": 60,
      "printedPage": "58",
      "footnote": 122
    },
    "summary": "Према годишњем извештају Заштитника грађана за 2025. годину, Министарство заштите животне средине је после препорука у предмету 4219-65/25 проследило све благовремене и уредне жалбе у вези са пројектом Јадар Влади као другостепеном органу. Извештај се бави условљавањем разматрања жалби административном таксом.",
    "limits": [
      "Ово је извештај Заштитника о поступању Министарства, не непосредни акт о прослеђивању.",
      "Није потврђена одлука Владе о жалбама, њихово усвајање или одбијање, EIA сагласност нити садашњи статус пројекта.",
      "Датум прослеђивања и посебан изворни извештај са препорукама нису прибављени.",
      "Овај пасус не утврђује везу са појединачним решењем у поступку процене утицаја."
    ],
    "publicRaw": false,
    "automaticGraphFacts": 0,
    "closedGaps": 0
  }
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function selectForExactSource(o){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
 if(!o||o.sourceId!==exact.source.id||!Array.isArray(o.sources)||!Array.isArray(o.metadata)||
    Object.hasOwn(o,'caseId')||Object.hasOwn(o,'caseAssociation'))return no;
 if(Object.hasOwn(o,'nativeProofSha256')&&o.nativeProofSha256!==exact.proof.nativeSha256)return no;
 const s=o.sources.filter(x=>x?.id===exact.source.id||x?.url===exact.source.url);
 if(s.length!==1||!Object.keys(exact.source).every(k=>s[0][k]===exact.source[k]))return no;
 const rows=o.metadata.filter(x=>x?.sourceId===exact.source.id||x?.sourceUrl===exact.source.url);
 if(rows.length!==1||!same(rows[0],exact.bibliography))return no;
 let r;try{r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource({sourceId:o.sourceId,sources:o.sources,metadata:o.metadata});}catch{return no;}
 const m=r?.records?.[0];
 if(r?.automaticGraphFacts!==0||r.unresolvedCount!==0||r.records?.length!==1||
    m?.sourceId!==o.sourceId||m.sourceUrl!==exact.source.url||m.kind!=='institutional-annual-report-bibliography'||
    m.publicNarrative!==false||m.publicRaw!==false||m.metadataOnly!==true||
    m.sourceDate!==exact.projection.documentDate||m.dateKind!=='document-date-not-verified-publication')return no;
 return {...JSON.parse(JSON.stringify(exact.projection)),status:'AVAILABLE_SOURCE_ATTRIBUTED_FORWARDING',sourceId:o.sourceId,
    sourceRoute:'#/izvori?source='+encodeURIComponent(o.sourceId)};
}
w.DOSIJE_OMBUDSMAN_FORWARDING_REPORT=Object.freeze({selectForExactSource});
})(window);
