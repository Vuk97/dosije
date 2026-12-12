// Exact source-only rehearsal; no historical case association.
(function(w){
'use strict';
// Proposed scope generic enough for extraordinary review without substituting the original earlier judgment.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().startsWith(x+'T');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const publicKeys=['kind','disposition','scope'];
const roles=['ACT_HEADER','OPERATIVE_DISPOSITION','REASONING_SCOPE_LIMIT'];
const scopes=[
 ['PARTIAL_GRANT','ESSENTIAL_PROCEDURAL_VIOLATION_FOUND','IDENTIFIED_PROCEDURAL_GROUND_ONLY'],
 ['REMAINDER','REJECTED_AS_UNFOUNDED','REMAINING_EXTRAORDINARY_REMEDY_GROUNDS'],
 ['PRIOR_JUDGMENT','FINALITY_LEFT_UNDISTURBED_AS_STATED','REASONING_ONLY_NOT_A_NEW_FINALITY_DATE']
];
function create(d,approval){
 if(approval?.pass!==true||approval.scope!=='EXACT_DEIDENTIFIED_OPERATIVE_AND_REASONING_SCOPE'||
    !exact(d,['source','proof','projection'])||!exact(d.proof,['candidateSha256','nativeSha256','scopeApprovalSha256'])||
    !Object.values(d.proof).every(sha)||d.proof.candidateSha256!==approval.candidateSha256||d.proof.nativeSha256!==approval.nativeSha256||
    d.proof.scopeApprovalSha256!==approval.scopeApprovalSha256)throw TypeError('exact independent scope gate missing');
 const p=d.projection;
 if(!exact(d.source,['id','url'])||d.source.id!=='s-a9df2437d'||d.source.url!=='https://www.vrh.sud.rs/sr-lat/kzz-ok-382024-241211232'||
    !exact(p,['docket','sourceRole','decisionDate','dateRole','publicationDate','findings','priorAct','locators','summary','limits','automaticGraphFacts','closedGaps','currentCaseStatus'])||
    p.docket!=='Kzz OK 38/2024'||p.sourceRole!=='SUPREME_COURT_OPERATIVE_WEB_JUDGMENT_EXTRAORDINARY_REMEDY'||
    !date(p.decisionDate)||p.dateRole!=='DATE_ON_ACT_HEADER_NOT_WEBSITE_PUBLICATION'||p.publicationDate!==null||
    p.automaticGraphFacts!==0||p.closedGaps!==0||p.currentCaseStatus!=='NOT_ESTABLISHED'||
    !Array.isArray(p.findings)||!p.findings.every(x=>exact(x,publicKeys))||!same(p.findings.map(x=>[x.kind,x.disposition,x.scope]),scopes)||
    !exact(p.priorAct,['issuer','docket','date','originalIndependentlyReviewed','sourceOfAttribution'])||!date(p.priorAct.date)||p.priorAct.date>=p.decisionDate||
    p.priorAct.originalIndependentlyReviewed!==false||p.priorAct.sourceOfAttribution!=='IDENTITY_CITED_IN_SUPREME_COURT_JUDGMENT'||
    !Array.isArray(p.locators)||p.locators.length!==3||!p.locators.every((x,i)=>exact(x,['role','xpath','normalizedTextSha256'])&&x.role===roles[i]&&typeof x.xpath==='string'&&x.xpath.startsWith('/html/body/')&&sha(x.normalizedTextSha256))||
    typeof p.summary!=='string'||p.summary.length<30||p.summary.length>700||
    !Array.isArray(p.limits)||!same(p.limits,['NO_NEW_GUILT_OR_RETRIAL','NO_NEW_FINALITY_DATE','NO_LATER_OR_CURRENT_OUTCOME','NO_RAW_OR_PERSONAL_DETAILS']))throw TypeError('invalid public projection');
 const definition=JSON.parse(JSON.stringify(d));
 return function selectForExactSource(o){
  const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
  if(!o||o.sourceId!==definition.source.id||!Array.isArray(o.sources)||Object.hasOwn(o,'caseId')||Object.hasOwn(o,'caseAssociation'))return no;
  const matches=o.sources.filter(x=>x?.id===definition.source.id||x?.url===definition.source.url);
  if(matches.length!==1||matches[0].id!==definition.source.id||matches[0].url!==definition.source.url)return no;
  if(Object.hasOwn(o,'nativeProofSha256')&&o.nativeProofSha256!==definition.proof.nativeSha256)return no;
  return {status:'AVAILABLE_EXACT_SOURCE_PROCEDURAL_ONLY',sourceId:o.sourceId,sourceRoute:'#/izvori?source='+encodeURIComponent(o.sourceId),
   ...JSON.parse(JSON.stringify(definition.projection))};
 };
}


const definition={
  "source": {
    "id": "s-a9df2437d",
    "url": "https://www.vrh.sud.rs/sr-lat/kzz-ok-382024-241211232"
  },
  "proof": {
    "candidateSha256": "bc4f923ecab05e8228cdd0b4821e5acb0bd9bc6fb2b49b261bae23ec566758bb",
    "nativeSha256": "c19affefd0aca99cd48632e052a85abd3ebf563861a0322ae652e019e535bd66",
    "scopeApprovalSha256": "e5dd0b47bd19aaf93ddc8de4c0971d1c303ef81e39bc450ce547fea338132954"
  },
  "projection": {
    "docket": "Kzz OK 38/2024",
    "sourceRole": "SUPREME_COURT_OPERATIVE_WEB_JUDGMENT_EXTRAORDINARY_REMEDY",
    "decisionDate": "2025-10-13",
    "dateRole": "DATE_ON_ACT_HEADER_NOT_WEBSITE_PUBLICATION",
    "publicationDate": null,
    "findings": [
      {
        "kind": "PARTIAL_GRANT",
        "disposition": "ESSENTIAL_PROCEDURAL_VIOLATION_FOUND",
        "scope": "IDENTIFIED_PROCEDURAL_GROUND_ONLY"
      },
      {
        "kind": "REMAINDER",
        "disposition": "REJECTED_AS_UNFOUNDED",
        "scope": "REMAINING_EXTRAORDINARY_REMEDY_GROUNDS"
      },
      {
        "kind": "PRIOR_JUDGMENT",
        "disposition": "FINALITY_LEFT_UNDISTURBED_AS_STATED",
        "scope": "REASONING_ONLY_NOT_A_NEW_FINALITY_DATE"
      }
    ],
    "priorAct": {
      "issuer": "Apelacioni sud u Beogradu, Posebno odeljenje za organizovani kriminal",
      "docket": "Kž1-Po1 9/22",
      "date": "2023-04-19",
      "originalIndependentlyReviewed": false,
      "sourceOfAttribution": "IDENTITY_CITED_IN_SUPREME_COURT_JUDGMENT"
    },
    "locators": [
      {
        "role": "ACT_HEADER",
        "xpath": "/html/body/div[2]/div/div[4]/div/div/div/div/div/section/div[2]/div/article/div/div/div/div/p",
        "normalizedTextSha256": "3e0a1943b9419317268872499171f7c64a68d4a19ce7248e607bb195ae42b7bd"
      },
      {
        "role": "OPERATIVE_DISPOSITION",
        "xpath": "/html/body/div[2]/div/div[4]/div/div/div/div/div/section/div[2]/div/article/div/div/div/div/div[1]/p[4]",
        "normalizedTextSha256": "7ef5e2ad7c0f14198ac2df21e5de8325f44514d21da4c1ef6ea655e85657466c"
      },
      {
        "role": "REASONING_SCOPE_LIMIT",
        "xpath": "/html/body/div[2]/div/div[4]/div/div/div/div/div/section/div[2]/div/article/div/div/div/div/div[7]/p[7]",
        "normalizedTextSha256": "be42a8e0dd5300086db96ae02b6bbcbc34049efdfe81c23a9b34e4fba4f3c336"
      }
    ],
    "summary": "Vrhovni sud je 13. oktobra 2025. u predmetu Kzz OK 38/2024 delimično usvojio zahtev za zaštitu zakonitosti i utvrdio jednu bitnu povredu odredaba krivičnog postupka. Ostatak zahteva odbio je kao neosnovan. U obrazloženju navodi da nije dirao u pravnosnažnost ranije presude.",
    "limits": [
      "NO_NEW_GUILT_OR_RETRIAL",
      "NO_NEW_FINALITY_DATE",
      "NO_LATER_OR_CURRENT_OUTCOME",
      "NO_RAW_OR_PERSONAL_DETAILS"
    ],
    "automaticGraphFacts": 0,
    "closedGaps": 0,
    "currentCaseStatus": "NOT_ESTABLISHED"
  }
};
const selectExact=create(definition,{"pass":true,"scope":"EXACT_DEIDENTIFIED_OPERATIVE_AND_REASONING_SCOPE","candidateSha256":"bc4f923ecab05e8228cdd0b4821e5acb0bd9bc6fb2b49b261bae23ec566758bb","nativeSha256":"c19affefd0aca99cd48632e052a85abd3ebf563861a0322ae652e019e535bd66","scopeApprovalSha256":"e5dd0b47bd19aaf93ddc8de4c0971d1c303ef81e39bc450ce547fea338132954"});
const publicLimitation="Ovom presudom nije dirano u pravnosnažnost navedene ranije presude; kasniji postupci i sadašnje stanje nisu utvrđeni ovim prikazom.";
function selectForExactSource(o){
 const no={status:'UNAVAILABLE',automaticGraphFacts:0,closedGaps:0};
 if(!o||!Array.isArray(o.sources))return no;
 const family=o.sources.filter(x=>{
  if(x?.id===definition.source.id)return true;
  try{const u=new URL(x?.url);return u.hostname.replace(/^www\./,'')==='vrh.sud.rs'&&u.pathname.replace(/\/$/,'')==='/sr-lat/kzz-ok-382024-241211232';}catch{return false;}
 });
 if(family.length!==1)return no;
 const m=selectExact(o);
 if(m.status!=='AVAILABLE_EXACT_SOURCE_PROCEDURAL_ONLY')return no;
 return {...m,publicLimitation};
}
w.DOSIJE_CURUVIJA_KZZ_SOURCE=Object.freeze({selectForExactSource});
})(window);
