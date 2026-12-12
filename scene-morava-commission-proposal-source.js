// Conditional Commission proposal, source-only draft. Not Council or Ministerial decision.
(function(w){'use strict';
const exact={
  "source": {
    "id": "source-46fedf094d6086a4cc30",
    "url": "https://publications.europa.eu/resource/cellar/9e7f535f-d451-11f1-9458-01aa75ed71a1.0001.03/DOC_1",
    "title": "Evropska komisija: predlog odluke Saveta EU o stavu Unije, COM(2026) 593 final, 2026/0341(NLE)",
    "publisher": "Evropska komisija",
    "kind": "document",
    "note": "Bibliografski zapis predloga Evropske komisije, ne usvojena odluka Saveta EU."
  },
  "bibliography": {
    "sourceId": "source-46fedf094d6086a4cc30",
    "sourceUrl": "https://publications.europa.eu/resource/cellar/9e7f535f-d451-11f1-9458-01aa75ed71a1.0001.03/DOC_1",
    "title": "Evropska komisija: predlog odluke Saveta EU o stavu Unije, COM(2026) 593 final, 2026/0341(NLE)",
    "publisher": "Evropska komisija",
    "sourceCredit": "Evropska komisija; službeno izdanje preko Ureda za publikacije Evropske unije",
    "sourceDate": "2026-10-30",
    "dateKind": "document-date-not-verified-publication",
    "kind": "commission-proposal-bibliography",
    "documentStage": "PROPOSAL_NOT_ADOPTED",
    "metadataOnly": true,
    "publicNarrative": false,
    "publicRaw": false,
    "publicSummary": null,
    "caseIds": [],
    "actorIds": [],
    "questionIds": [],
    "rights": "Kratak originalni bibliografski opis uz atribuciju i zvanični link; bez prenosa dokumenta ili priloga."
  },
  "metadataApprovalSha256": "ca1e2badee249a530505863a20dab731367b891fa8835f1c5066948a050b485d",
  "nativeProof": {
    "role": "RETAINED_OFFICIAL_NATIVE_HTML",
    "sha256": "a537f38273872900fbd7e493fe904bdab12b685001f2b04bfb85beed4844e76f",
    "locatorSha256": "f025d0e3de77d5ba4692f3fd8a732a8e3da68bec9ae4de677196d58e0235e5e3"
  },
  "observation": {
    "scope": "MORAVA_ECS_9_23_CONDITIONAL_COMMISSION_PROPOSAL_ONLY",
    "work": "COM(2026)593 final",
    "procedure": "2026/0341(NLE)",
    "institutionalCaseReference": "ECS-9/23",
    "documentRole": "COMMISSION_PROPOSAL_NOT_ADOPTED_COUNCIL_POSITION",
    "documentDate": "2026-10-30",
    "dateRole": "DOCUMENT_HEADER_DATE_NOT_VERIFIED_PUBLICATION",
    "publicationDate": null,
    "proposedPosition": "SUPPORT_DRAFT_ENERGY_COMMUNITY_DECISION_ONLY_IF_CONDITION_MET",
    "condition": {
      "status": "FULFILMENT_NOT_ESTABLISHED",
      "kind": "SUPPORTIVE_ADVISORY_COMMITTEE_OPINION_BEFORE_MINISTERIAL_COUNCIL_MEETING"
    },
    "recountedResponse": {
      "date": "2026-05-29",
      "issuer": "Serbia",
      "dateRole": "REPLY_DATE_AS_RECOUNTED_BY_COMMISSION",
      "originalIndependentlyReviewed": false
    },
    "councilAdoption": "NOT_ESTABLISHED",
    "ministerialDecision": "NOT_ESTABLISHED",
    "breachFinding": "NOT_ESTABLISHED_BY_PROPOSAL",
    "currentCaseStatus": "NOT_ESTABLISHED",
    "rawPublic": false,
    "automaticGraphFacts": 0,
    "closedGaps": 0,
    "locators": [
      {
        "role": "MORAVA_SCOPE",
        "xpath": "/html/body/div/div[6]/p[18]",
        "textSha256": "f380d00d8ae35669def0d5f410e48782bcb9cdecb2ddb6c9643ad925ff6eda38"
      },
      {
        "role": "MORAVA_SCOPE",
        "xpath": "/html/body/div/div[6]/p[19]",
        "textSha256": "dfaff821a42e5df2fdcd514b2ef494c1232100126724d843f6183b4453946d75"
      },
      {
        "role": "MORAVA_SCOPE",
        "xpath": "/html/body/div/div[6]/p[20]",
        "textSha256": "4cbf08d98a2ce29fba62b5d3ec74b0702306e69d341e898bace17fef3a796385"
      },
      {
        "role": "DOCUMENT_IDENTITY",
        "xpath": "/html/body/div/div[1]/p[2]",
        "textSha256": "e1f16c1433cbe38676ae7c22cf63b68f0f091bba2b7396e8f78f69a9482d59eb"
      },
      {
        "role": "DOCUMENT_IDENTITY",
        "xpath": "/html/body/div/div[1]/p[3]",
        "textSha256": "0874ab74fad1b9b1714491e0297464c1cbbd0db39cad51dc4074bbde0438ba07"
      },
      {
        "role": "DOCUMENT_IDENTITY",
        "xpath": "/html/body/div/div[1]/p[4]",
        "textSha256": "bd8ceac999f8dfd09155da165ce6b96cf7c6287148d5a838df88d36067377a24"
      }
    ],
    "draftSummary": "Evropska komisija je u predlogu od 30. oktobra 2026. za predmet ECS-9/23 o TE Morava predložila podršku nacrtu odluke, samo ako Savetodavni odbor Energetske zajednice pre sednice Ministarskog saveta dostavi mišljenje kojim podržava nalaze Sekretarijata. Iz predloga nije utvrđeno da je to mišljenje dato ili da je odluka usvojena."
  }
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function selectForExactSource(o){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
 if(!o||o.sourceId!==exact.source.id||!Array.isArray(o.sources)||!Array.isArray(o.metadata)||Object.hasOwn(o,'caseId')||Object.hasOwn(o,'caseAssociation'))return no;
 if(Object.hasOwn(o,'nativeProofSha256')&&o.nativeProofSha256!==exact.nativeProof.sha256)return no;
 if(Object.hasOwn(o,'condition')&&!same(o.condition,exact.observation.condition))return no;
 const candidates=o.sources.filter(x=>{
  if(x?.id===exact.source.id)return true;
  try{const u=new URL(x?.url);return u.hostname.replace(/^www\./,'')==='publications.europa.eu'&&
    u.pathname.startsWith('/resource/cellar/9e7f535f-d451-11f1-9458-01aa75ed71a1');}catch{return false;}
 });
 if(candidates.length!==1||!Object.keys(exact.source).every(k=>candidates[0][k]===exact.source[k]))return no;
 const metadata=o.metadata.filter(x=>x?.sourceId===exact.source.id||x?.sourceUrl===exact.source.url);
 if(metadata.length!==1||!same(metadata[0],exact.bibliography))return no;
 let m;try{m=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource({sourceId:o.sourceId,sources:o.sources,metadata:o.metadata});}catch{return no;}
 const r=m?.records?.[0];
 if(m?.automaticGraphFacts!==0||m?.unresolvedCount!==0||m?.records?.length!==1||
    r?.sourceId!==exact.source.id||r.sourceUrl!==exact.source.url||r.kind!=='commission-proposal-bibliography'||
    r.documentStage!=='PROPOSAL_NOT_ADOPTED'||r.sourceDate!=='2026-10-30'||r.dateKind!=='document-date-not-verified-publication'||
    r.metadataOnly!==true||r.publicNarrative!==false||r.publicRaw!==false)return no;
 return {status:'AVAILABLE_EXACT_SOURCE_CONDITIONAL_PROPOSAL_ONLY',sourceId:o.sourceId,sourceRoute:'#/izvori?source='+encodeURIComponent(o.sourceId),
  ...JSON.parse(JSON.stringify(exact.observation))};
}
w.DOSIJE_MORAVA_COMMISSION_PROPOSAL_SOURCE=Object.freeze({selectForExactSource});
})(window);
