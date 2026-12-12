// Prototype: exact source navigation only; not a graph/case edge.
((w)=>{
'use strict';
const from={"sourceAddition":{"id":"source-581c506d0c13fc8a75b5","url":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/14_saziv/2217-25.pdf","title":"Narodna skupština: zakon o potvrđivanju okvirnog sporazuma o zajmu LD 2009 ADD 1 (2025) za Tiršovu 2","publisher":"Narodna skupština Republike Srbije","kind":"document","note":"Bibliografski zapis zakona; datum je datum usvajanja naveden u skupštinskom registru, ne datum potpisa, objave ili stupanja na snagu."},"bibliographyCandidate":{"sourceId":"source-581c506d0c13fc8a75b5","sourceUrl":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/14_saziv/2217-25.pdf","title":"Narodna skupština: zakon o potvrđivanju okvirnog sporazuma o zajmu LD 2009 ADD 1 (2025) za Tiršovu 2","publisher":"Narodna skupština Republike Srbije","sourceCredit":"Narodna skupština Republike Srbije, registar donetih zakona","sourceDate":"2025-12-03","dateKind":"act-date-not-gazette-publication","kind":"official-act-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak izvorni bibliografski opis uz atribuciju i službeni link; bez prenosa akta ili njegovih priloga."}}, to={"sourceAddition":{"id":"source-4a92b4249c15d1848e6e","url":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/2020/3064-19.pdf","title":"Narodna skupština: zakon o potvrđivanju okvirnog sporazuma o zajmu LD 2009 (2019) za Tiršovu 2","publisher":"Narodna skupština Republike Srbije","kind":"document","note":"Bibliografski zapis zakona; datum je datum usvajanja naveden u skupštinskom registru, ne datum potpisa, objave ili stupanja na snagu."},"bibliographyCandidate":{"sourceId":"source-4a92b4249c15d1848e6e","sourceUrl":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/2020/3064-19.pdf","title":"Narodna skupština: zakon o potvrđivanju okvirnog sporazuma o zajmu LD 2009 (2019) za Tiršovu 2","publisher":"Narodna skupština Republike Srbije","sourceCredit":"Narodna skupština Republike Srbije, registar donetih zakona","sourceDate":"2020-02-03","dateKind":"act-date-not-gazette-publication","kind":"official-act-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak izvorni bibliografski opis uz atribuciju i službeni link; bez prenosa akta ili njegovih priloga."}};
const optionKeys=["sourceId","sources","metadata"];
const jsonEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const aliases=(s,target)=>{try{const u=new URL(s?.url);if(u.hostname.replace(/^www\./i,'')!=='parlament.gov.rs')return false; const stem=new URL(target.url).pathname.split('/').pop().slice(0,-4);const leaf=decodeURIComponent(u.pathname).split('/').pop().toLowerCase(); const base=stem.toLowerCase(); return [base+'.pdf',base+' - lat..pdf',base+'-lat..pdf'].includes(leaf);}catch{return false;}};
function qualifies(row,{sources,metadata}){
 const s=row.sourceAddition,m=row.bibliographyCandidate;
 const registry=sources.filter(x=>x?.id===s.id||x?.url===s.url||aliases(x,s));
 const data=metadata.filter(x=>x?.sourceId===s.id||x?.sourceUrl===s.url);
 if(registry.length!==1||data.length!==1||Object.hasOwn(registry[0],'publishedAt')||!Object.keys(s).every(k=>registry[0][k]===s[k])||!jsonEqual(data[0],m))return false;
 const gate=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
 return gate?.records?.length===1&&gate.unresolvedCount===0&&gate.automaticGraphFacts===0&&Object.keys(m).every(k=>jsonEqual(gate.records[0][k],m[k]));
}
function selectForExactSource(o){
 const no=()=>({status:'UNAVAILABLE',automaticGraphFacts:0});
 if(!o||Reflect.ownKeys(o).some(k=>!optionKeys.includes(k))||o.sourceId!==from.sourceAddition.id||!Array.isArray(o.sources)||!Array.isArray(o.metadata))return no();
 try{if(!qualifies(from,o)||!qualifies(to,o))return no();}catch{return no();}
 const target=to.sourceAddition.id;
 return {status:'AVAILABLE_EXACT_AGREEMENT_REFERENCE',kind:'RECITAL_NAMES_AGREEMENT_IDENTIFIED_IN_EARLIER_RATIFICATION_LAW',sourceId:o.sourceId,targetId:target,targetRoute:'#/izvori?source='+target,relationScope:'OUTGOING_SOURCE_READING_ONLY',citationLocator:{physicalPage:5,section:'Preambula, tačka A'},targetLocator:{physicalPage:1,section:'Član 1'},citedDate:'2019-11-20',citedDateRole:'AGREEMENT_DATE_AS_STATED_IN_ADDENDUM_PREAMBLE',targetAdoptionDate:'2020-02-03',sourceAdoptionDate:'2025-12-03',lawDateRole:'PARLIAMENT_REGISTRY_ADOPTION_NOT_PUBLICATION',automaticGraphFacts:0};
}
const committee={
  "sourceAddition": {
    "id": "source-eaaee6a53c83468134ab",
    "url": "https://www.parlament.gov.rs/29._%D1%81%D0%B5%D0%B4%D0%BD%D0%B8%D1%86%D0%B0_%D0%9E%D0%B4%D0%B1%D0%BE%D1%80%D0%B0_%D0%B7%D0%B0_%D1%83%D1%81%D1%82%D0%B0%D0%B2%D0%BD%D0%B0.52187.43.html",
    "title": "29. седница Одбора за уставна питања и законодавство, са тачком о Тиршовој 2",
    "publisher": "Narodna skupština Republike Srbije",
    "kind": "document",
    "note": "Bibliografski zapis saopštenja o sednici odbora, ne usvojeni zakon, ugovor, dodela nabavke ili isplata."
  },
  "bibliographyCandidate": {
    "sourceId": "source-eaaee6a53c83468134ab",
    "sourceUrl": "https://www.parlament.gov.rs/29._%D1%81%D0%B5%D0%B4%D0%BD%D0%B8%D1%86%D0%B0_%D0%9E%D0%B4%D0%B1%D0%BE%D1%80%D0%B0_%D0%B7%D0%B0_%D1%83%D1%81%D1%82%D0%B0%D0%B2%D0%BD%D0%B0.52187.43.html",
    "title": "29. седница Одбора за уставна питања и законодавство, са тачком о Тиршовој 2",
    "publisher": "Narodna skupština Republike Srbije",
    "sourceCredit": "Narodna skupština Republike Srbije, opis sednice odbora",
    "sourceDate": "2025-11-24",
    "dateKind": "committee-meeting-date-not-publication-or-adoption",
    "kind": "institutional-statement",
    "metadataOnly": true,
    "publicNarrative": false,
    "publicRaw": false,
    "publicSummary": null,
    "caseIds": [],
    "actorIds": [],
    "questionIds": [],
    "rights": "Kratak pripisani bibliografski opis i link ka skupštinskom obaveštenju; bez kopiranja teksta ili priloga."
  }
};
function processAlias(value,kind){
 try{
  const u=new URL(value);
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'')!=='parlament.gov.rs')return false;
  const path=decodeURI(u.pathname).toLowerCase();
  if(kind==='committee')return /[.]52187[.]43[.]html$/.test(path);
  return /\/zakoni\//.test(path)&&/\/2217-25(?:\s*-\s*lat[.])?[.]pdf$/.test(path);
 }catch{return false;}
}
function qualifiesProcess(pin,kind,sources,metadata){
 const s=pin.sourceAddition,m=pin.bibliographyCandidate;
 const rows=sources.filter(x=>x?.id===s.id||x?.url===s.url||processAlias(x?.url,kind));
 const records=metadata.filter(x=>x?.sourceId===m.sourceId||x?.sourceUrl===m.sourceUrl||processAlias(x?.sourceUrl,kind));
 if(rows.length!==1||records.length!==1||'publishedAt' in rows[0]||
    !Object.keys(s).every(k=>Object.hasOwn(rows[0],k)&&rows[0][k]===s[k])||!jsonEqual(records[0],m))return false;
 const r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
 return r?.records?.length===1&&r.unresolvedCount===0&&r.automaticGraphFacts===0&&Object.keys(m).every(k=>jsonEqual(r.records[0][k],m[k]));
}
function selectCommitteeToAdoptedLaw(o){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
   if(!o||Reflect.ownKeys(o).some(k=>!optionKeys.includes(k))||o.sourceId!==committee.sourceAddition.id||
      !Array.isArray(o.sources)||!Array.isArray(o.metadata)||!qualifiesProcess(committee,'committee',o.sources,o.metadata)||
      !qualifiesProcess(from,'adopted',o.sources,o.metadata))return miss;
   return {status:'AVAILABLE_COMMITTEE_TO_ADOPTED_LAW_READING',kind:'COMMITTEE_TO_ADOPTED_LAW_SAME_NAMED_AGREEMENT_ONLY',sourceId:committee.sourceAddition.id,
     targetId:from.sourceAddition.id,targetRoute:'#/izvori?source='+from.sourceAddition.id,
     agreementLabel:'LD 2009 ADD 1 (2025)',committeeItem:41,committeeMeetingDate:committee.bibliographyCandidate.sourceDate,
     lawAdoptionDate:from.bibliographyCandidate.sourceDate,proposalTextIdentityVerified:false,directCitationEstablished:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_TIRSOVA_AGREEMENT_REFERENCE=Object.freeze({selectForExactSource,selectCommitteeToAdoptedLaw});
})(window);
