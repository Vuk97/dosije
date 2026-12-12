// Exact administrative source navigation only, not a graph edge.
((w)=>{
'use strict';
const pins={
  "committee": {
    "sourceAddition": {
      "id": "source-5aa218600e221205f200",
      "url": "https://www.parlament.gov.rs/36._%D1%81%D0%B5%D0%B4%D0%BD%D0%B8%D1%86%D0%B0_%D0%9E%D0%B4%D0%B1%D0%BE%D1%80%D0%B0_%D0%B7%D0%B0_%D1%84%D0%B8%D0%BD%D0%B0%D0%BD%D1%81%D0%B8%D1%98%D0%B5,.52127.43.html",
      "title": "36. седница Одбора за финансије, са тачком о Моравском коридору",
      "publisher": "Narodna skupština Republike Srbije",
      "kind": "document",
      "note": "Bibliografski zapis saopštenja o sednici odbora, ne potvrda plenarnog usvajanja, isplate ili ukupnog troška projekta."
    },
    "bibliographyCandidate": {
      "sourceId": "source-5aa218600e221205f200",
      "sourceUrl": "https://www.parlament.gov.rs/36._%D1%81%D0%B5%D0%B4%D0%BD%D0%B8%D1%86%D0%B0_%D0%9E%D0%B4%D0%B1%D0%BE%D1%80%D0%B0_%D0%B7%D0%B0_%D1%84%D0%B8%D0%BD%D0%B0%D0%BD%D1%81%D0%B8%D1%98%D0%B5,.52127.43.html",
      "title": "36. седница Одбора за финансије, са тачком о Моравском коридору",
      "publisher": "Narodna skupština Republike Srbije",
      "sourceCredit": "Narodna skupština Republike Srbije, opis sednice odbora",
      "sourceDate": "2025-11-20",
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
  },
  "law": {
    "sourceAddition": {
      "id": "source-015e787ebddec5dc607c",
      "url": "https://www.parlament.gov.rs/upload/archive/files/lat/pdf/zakoni/14_saziv/2223-25.%20-%20Lat..pdf",
      "title": "Narodna skupština: zakon o potvrđivanju kreditnog aranžmana 0020022188 za Moravski koridor",
      "publisher": "Narodna skupština Republike Srbije",
      "kind": "document",
      "note": "Bibliografski zapis zakona; datum usvajanja iz registra nije datum potpisa, objave, stupanja na snagu ili isplate."
    },
    "bibliographyCandidate": {
      "sourceId": "source-015e787ebddec5dc607c",
      "sourceUrl": "https://www.parlament.gov.rs/upload/archive/files/lat/pdf/zakoni/14_saziv/2223-25.%20-%20Lat..pdf",
      "title": "Narodna skupština: zakon o potvrđivanju kreditnog aranžmana 0020022188 za Moravski koridor",
      "publisher": "Narodna skupština Republike Srbije",
      "sourceCredit": "Narodna skupština Republike Srbije, registar donetih zakona",
      "sourceDate": "2025-12-03",
      "dateKind": "act-date-not-gazette-publication",
      "kind": "official-act-bibliography",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak pripisani bibliografski opis i link ka usvojenom zakonu; bez prenosa teksta ili priloga."
    }
  }
};
const value=(o,k)=>{const d=o&&Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const exact=(o,p)=>!!o&&Reflect.ownKeys(o).length===Object.keys(p).length&&Object.keys(p).every(k=>eq(value(o,k),p[k]));
function ambiguityAlias(raw,role){
 try{
  const u=new URL(raw);
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||
      u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'')!=='parlament.gov.rs')return false;
  const p=decodeURI(u.pathname).replace(/\/{2,}/g,'/').replace(/\/$/,'').toLowerCase();
  if(role==='committee')return /[.]52127[.]43[.]html$/.test(p);
  return /\/zakoni\//.test(p)&&/\/2223-25[.]?(?:\s*-\s*lat[.])?[.]pdf$/.test(p);
 }catch{return false;}
}
function endpoint(role,sources,metadata){
 const {sourceAddition:s,bibliographyCandidate:m}=pins[role];
 const ss=sources.filter(x=>value(x,'id')===s.id||value(x,'url')===s.url||ambiguityAlias(value(x,'url'),role));
 const mm=metadata.filter(x=>value(x,'sourceId')===m.sourceId||value(x,'sourceUrl')===m.sourceUrl||ambiguityAlias(value(x,'sourceUrl'),role));
 if(ss.length!==1||mm.length!==1||!exact(ss[0],s)||!exact(mm[0],m))return false;
 const review=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
 return review?.records?.length===1&&review.unresolvedCount===0&&review.automaticGraphFacts===0&&
        Object.keys(m).every(k=>eq(review.records[0][k],m[k]));
}
function selectForExactSource(o){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
  if(!o||Reflect.ownKeys(o).some(k=>!['sourceId','sources','metadata'].includes(k)))return miss;
  const sourceId=value(o,'sourceId'),sources=value(o,'sources'),metadata=value(o,'metadata');
  if(sourceId!==pins.committee.sourceAddition.id||!Array.isArray(sources)||!Array.isArray(metadata)||
     !endpoint('committee',sources,metadata)||!endpoint('law',sources,metadata))return miss;
  const targetId=pins.law.sourceAddition.id;
  return {status:'AVAILABLE_MORAVA_CORRIDOR_LEGISLATIVE_READING',kind:'MORAVA_CORRIDOR_COMMITTEE_TO_ENACTED_LAW_SAME_NAMED_ARRANGEMENT_ONLY',
    sourceId,targetId,targetRoute:'#/izvori?source='+targetId,committeeItem:22,arrangementIdentifier:'0020022188',
    committeeMeetingDate:pins.committee.bibliographyCandidate.sourceDate,assemblyAdoptionDate:pins.law.bibliographyCandidate.sourceDate,
    directCitationEstablished:false,proposalTextIdentityVerified:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_MORAVA_CORRIDOR_LEGISLATIVE_READING=Object.freeze({selectForExactSource});
})(window);
