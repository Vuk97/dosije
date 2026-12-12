// Exact source-only reference; independently scoped physical P12/L485–488 and P22.
((w)=>{
'use strict';
const pins={
  "decision": {
    "id": "source-e0f36702ef27e0e76fcb",
    "url": "https://www.aers.rs/media/Files/Odluke/Sertifikati/2025-03-21%20Konacna%20odluka%20o%20sertifiakciji%20TransportGas%20Srbija.pdf",
    "title": "AERS: odluka o sertifikaciji Transportgas Srbija od 21. marta 2025.",
    "publisher": "Agencija za energetiku Republike Srbije",
    "kind": "document",
    "note": "Bibliografski zapis akta; datum dokumenta nije potvrđeni datum objave."
  },
  "opinion": {
    "id": "source-e2e2f47278a0b29f26ba",
    "url": "https://www.energy-community.org/dam/jcr:8fb25a67-d085-4668-9ca5-774e16157f0e/Opinion%203_24%20on%20certification%20Transportgas%20RS.pdf",
    "publisher": "Energy Community Secretariat",
    "kind": "document",
    "title": "Transportgas: mišljenje Sekretarijata Energetske zajednice 3/24",
    "note": "Ograničen pregled mišljenja o sertifikaciji; nije konačna odluka AERS-a niti potvrda današnje usklađenosti."
  },
  "bibliography": {
    "sourceId": "source-e0f36702ef27e0e76fcb",
    "sourceUrl": "https://www.aers.rs/media/Files/Odluke/Sertifikati/2025-03-21%20Konacna%20odluka%20o%20sertifiakciji%20TransportGas%20Srbija.pdf",
    "title": "AERS: odluka o sertifikaciji Transportgas Srbija od 21. marta 2025.",
    "publisher": "Agencija za energetiku Republike Srbije",
    "sourceCredit": "Agencija za energetiku Republike Srbije, službeni akt",
    "sourceDate": "2025-03-21",
    "dateKind": "act-date-not-verified-publication",
    "kind": "official-act-bibliography",
    "metadataOnly": true,
    "publicNarrative": false,
    "publicRaw": false,
    "publicSummary": null,
    "caseIds": [],
    "actorIds": [],
    "questionIds": [],
    "rights": "Kratak pripisani bibliografski opis i link ka zvaničnom izvoru AERS; bez prenosa sadržaja, slika ili priloga."
  }
};
const own=(o,k)=>{const d=o&&Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const exact=(o,p)=>o&&Reflect.ownKeys(o).length===Object.keys(p).length&&
  (Object.getPrototypeOf(o)===null||Object.getPrototypeOf(Object.getPrototypeOf(o))===null)&&Object.keys(p).every(k=>eq(own(o,k),p[k]));
function alias(raw,role){
 try{
  const u=new URL(raw);
  if(!/^https?:$/.test(u.protocol)||u.username||u.password)return false;
  const host=u.hostname.replace(/[.]$/,'').replace(/^www[.]/,''),path=decodeURI(u.pathname).replace(/\/{2,}/g,'/').replace(/\/$/,'').toLowerCase();
  if(role==='opinion')return host==='energy-community.org'&&/^\/dam\/jcr(?::|%3a)8fb25a67-d085-4668-9ca5-774e16157f0e(?:\/[^/]+)?$/.test(path);
  return host==='aers.rs'&&path===decodeURI(new URL(pins.decision.url).pathname).toLowerCase();
 }catch{return false;}
}
function selectForExactSource(o){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try {
  if(!o||Reflect.ownKeys(o).some(k=>!['sourceId','sources','metadata','context'].includes(k))||
     own(o,'sourceId')!==pins.decision.id)return miss;
  const sources=own(o,'sources'),metadata=own(o,'metadata'),context=own(o,'context');
  if(![sources,metadata].every(Array.isArray)||context?.schema!=='dosije.public.source-scoped-reviews.v1'||
     context.automaticGraphFacts!==0||![context.sources,context.records].every(Array.isArray))return miss;
  for(const role of ['decision','opinion']){
   const p=pins[role],matches=sources.filter(s=>own(s,'id')===p.id||own(s,'url')===p.url||alias(own(s,'url'),role));
   const rows=metadata.filter(m=>own(m,'sourceId')===p.id||own(m,'sourceUrl')===p.url||alias(own(m,'sourceUrl'),role));
   if(matches.length!==1||'publishedAt' in matches[0]||!exact(matches[0],p))return miss;
   if(role==='opinion'&&rows.length!==0)return miss;
   if(role==='decision'&&(rows.length!==1||!exact(rows[0],pins.bibliography)||!eq(rows[0],pins.bibliography)))return miss;
  }
  const api=w.DOSIJE_SOURCE_REVIEWS,b=api?.selectBibliographicForSource?.({sourceId:pins.decision.id,sources,metadata});
  if(b?.automaticGraphFacts!==0||b.unresolvedCount!==0||b.records?.length!==1||
      !Object.keys(pins.bibliography).every(k=>eq(b.records[0][k],pins.bibliography[k])))return miss;
  const p=pins.opinion,ds=context.sources.filter(x=>own(x,'id')===p.id||own(x,'url')===p.url||alias(own(x,'url'),'opinion'));
  const rs=context.records.filter(x=>own(x,'sourceId')===p.id||own(x,'sourceUrl')===p.url||alias(own(x,'sourceUrl'),'opinion'));
  if(ds.length!==1||rs.length!==1||!exact(ds[0],p)||own(rs[0],'sourceId')!==p.id||own(rs[0],'sourceUrl')!==p.url)return miss;
  const reviewed=api.selectForSource({sourceId:p.id,sources,context}),r=reviewed?.records?.[0];
  if(reviewed?.automaticGraphFacts!==0||reviewed.unresolvedCount!==0||reviewed.records?.length!==1||
     r?.matchedSource?.id!==p.id||r.matchedSource.url!==p.url||r.sourceType!=='institutional-policy-report'||
     r.sourceDate!==null||r.dateKind!==null||!eq(r.visualReviewedPages,[14,15])||!eq(r.textReviewedPages,[14,15]))return miss;
  return {status:'AVAILABLE_SOURCE_REFERENCE',kind:'AERS_DECISION_CITES_SECRETARIAT_OPINION_READING_ONLY',
    sourceId:pins.decision.id,targetId:p.id,targetRoute:'#/izvori?source='+p.id,opinionIdentifier:'3/24',
    decisionLocators:[{physicalPdfPage:12,firstParsedLine:485,lastParsedLine:488},{physicalPdfPage:22}],
    recountedDateIsNotTransmittalOrPublication:true,directHyperlinkEstablished:false,
    ownershipOrCurrentStatusEstablished:false,automaticGraphFacts:0};
 }catch{return miss;}
}
const noticePins=[
  {
    "source": {
      "id": "source-bdcf490bfd0ba94922d7",
      "url": "https://www.energy-community.org/news/Energy-Community-News/2026/4/6.html",
      "title": "Serbia advances gas market reform as its energy regulator licenses the Transimssion System Operator, Transportgas Srbija",
      "publisher": "Energy Community Secretariat",
      "kind": "document",
      "note": "Bibliografski zapis veb-saopštenja Sekretarijata, ne izvorna odluka ili potvrda sadašnjeg stanja."
    },
    "metadata": {
      "sourceId": "source-bdcf490bfd0ba94922d7",
      "sourceUrl": "https://www.energy-community.org/news/Energy-Community-News/2026/4/6.html",
      "title": "Serbia advances gas market reform as its energy regulator licenses the Transimssion System Operator, Transportgas Srbija",
      "publisher": "Energy Community Secretariat",
      "sourceCredit": "Energy Community Secretariat, veb-saopštenje",
      "sourceDate": "2026-04-06",
      "dateKind": "website-notice-date",
      "kind": "institutional-statement",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak pripisani bibliografski opis i link ka službenom saopštenju; bez prenosa teksta, slika ili priloga."
    }
  },
  {
    "source": {
      "id": "source-d3949e4a6b5023021b7d",
      "url": "https://www.aers.rs/%D0%B0%D0%B3%D0%B5%D0%BD%D1%86%D0%B8%D1%98%D0%B0-%D0%B7%D0%B0-%D0%B5%D0%BD%D0%B5%D1%80%D0%B3%D0%B5%D1%82%D0%B8%D0%BA%D1%83-%D1%80%D0%B5%D0%BF%D1%83%D0%B1%D0%BB%D0%B8%D0%BA%D0%B5-%D1%81%D1%80%D0%B1%D0%B8%D1%98%D0%B5/%D0%B0%D0%B5%D1%80%D1%81-%D1%82%D1%80%D0%B0%D0%BD%D1%81%D0%BE%D0%BF%D0%BE%D1%80%D1%82%D0%B3%D0%B0%D1%81-%D1%81%D1%80%D0%B1%D0%B8%D1%98%D0%B0-%D0%B8%D1%81%D0%BF%D1%83%D0%BD%D0%B8%D0%BE-%D1%83%D1%81%D0%BB%D0%BE%D0%B2%D0%B5-%D0%B7%D0%B0-%D1%81%D0%B5%D1%80%D1%82%D0%B8%D1%84%D0%B8%D0%BA%D0%B0%D1%86%D0%B8%D1%98%D1%83-%D0%BA%D0%B0%D0%BE-%D0%BD%D0%B5%D0%B7%D0%B0%D0%B2%D0%B8%D1%81%D0%BD%D0%B8-%D0%BE%D0%BF%D0%B5%D1%80%D0%B0%D1%82%D0%BE%D1%80-%D1%81%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D0%B0-1",
      "title": "AERS: Transportgas Serbia Meets Conditions for Certification as an Independent System Operator",
      "publisher": "Energy Agency of the Republic of Serbia",
      "kind": "document",
      "note": "Bibliografski zapis saopštenja; datum sa stranice nije potvrda datuma akta ili izvršenja."
    },
    "metadata": {
      "sourceId": "source-d3949e4a6b5023021b7d",
      "sourceUrl": "https://www.aers.rs/%D0%B0%D0%B3%D0%B5%D0%BD%D1%86%D0%B8%D1%98%D0%B0-%D0%B7%D0%B0-%D0%B5%D0%BD%D0%B5%D1%80%D0%B3%D0%B5%D1%82%D0%B8%D0%BA%D1%83-%D1%80%D0%B5%D0%BF%D1%83%D0%B1%D0%BB%D0%B8%D0%BA%D0%B5-%D1%81%D1%80%D0%B1%D0%B8%D1%98%D0%B5/%D0%B0%D0%B5%D1%80%D1%81-%D1%82%D1%80%D0%B0%D0%BD%D1%81%D0%BE%D0%BF%D0%BE%D1%80%D1%82%D0%B3%D0%B0%D1%81-%D1%81%D1%80%D0%B1%D0%B8%D1%98%D0%B0-%D0%B8%D1%81%D0%BF%D1%83%D0%BD%D0%B8%D0%BE-%D1%83%D1%81%D0%BB%D0%BE%D0%B2%D0%B5-%D0%B7%D0%B0-%D1%81%D0%B5%D1%80%D1%82%D0%B8%D1%84%D0%B8%D0%BA%D0%B0%D1%86%D0%B8%D1%98%D1%83-%D0%BA%D0%B0%D0%BE-%D0%BD%D0%B5%D0%B7%D0%B0%D0%B2%D0%B8%D1%81%D0%BD%D0%B8-%D0%BE%D0%BF%D0%B5%D1%80%D0%B0%D1%82%D0%BE%D1%80-%D1%81%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D0%B0-1",
      "title": "AERS: Transportgas Serbia Meets Conditions for Certification as an Independent System Operator",
      "publisher": "Energy Agency of the Republic of Serbia",
      "sourceCredit": "Energy Agency of the Republic of Serbia, službeno saopštenje",
      "sourceDate": "2026-03-31",
      "dateKind": "website-notice-date",
      "kind": "institutional-statement",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak pripisani bibliografski opis i link ka zvaničnom izvoru AERS; bez prenosa sadržaja, slika ili priloga."
    }
  }
];
function noticeAlias(raw,role){
 try{
  const u=new URL(raw);
  if(!/^https?:$/.test(u.protocol)||u.username||u.password)return false;
  const host=u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'');
  const path=decodeURIComponent(u.pathname).replace(/\/{2,}/g,'/').replace(/\/$/,'').toLowerCase();
  if(role===0)return host==='energy-community.org'&&/^\/news\/energy-community-news\/2026\/0?4\/0?6[.]html$/.test(path);
  const pinned=new URL(noticePins[1].source.url);
  return host==='aers.rs'&&path===decodeURIComponent(pinned.pathname).toLowerCase();
 }catch{return false;}
}
function selectPublisherNoticeDestination(o){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
  if(!o||Reflect.ownKeys(o).some(k=>!['sourceId','sources','metadata'].includes(k)))return miss;
  const sourceId=own(o,'sourceId'),sources=own(o,'sources'),metadata=own(o,'metadata');
  if(sourceId!==noticePins[0].source.id||!Array.isArray(sources)||!Array.isArray(metadata))return miss;
  for(const [role,p] of noticePins.entries()){
   const s=p.source,m=p.metadata;
   const sourceMatches=sources.filter(r=>own(r,'id')===s.id||own(r,'url')===s.url||noticeAlias(own(r,'url'),role));
   const metadataMatches=metadata.filter(r=>own(r,'sourceId')===m.sourceId||own(r,'sourceUrl')===m.sourceUrl||noticeAlias(own(r,'sourceUrl'),role));
   if(sourceMatches.length!==1||metadataMatches.length!==1||!exact(sourceMatches[0],s)||!exact(metadataMatches[0],m))return miss;
   const q=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
   if(q?.automaticGraphFacts!==0||q.unresolvedCount!==0||q.records?.length!==1||!Object.keys(m).every(k=>eq(q.records[0][k],m[k])))return miss;
  }
  const targetId=noticePins[1].source.id;
  return {status:'AVAILABLE_OBSERVED_NOTICE_DESTINATION',kind:'PUBLISHER_LICENCE_LINK_RESOLVES_TO_ISSUER_NOTICE_NOT_LICENCE',
   sourceId,targetId,targetRoute:'#/izvori?source='+targetId,targetNoticeDate:'2026-03-31',
   observedPublisherLink:true,targetIsSignedLicence:false,underlyingLicenceReviewed:false,
   automaticGraphFacts:0};
 }catch{return miss;}
}
function selectIncomingOpinion(o){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
  if(!o||own(o,'sourceId')!==pins.opinion.id||Reflect.ownKeys(o).some(k=>!['sourceId','sources','metadata','context'].includes(k)))return miss;
  const r=selectForExactSource({sourceId:pins.decision.id,sources:own(o,'sources'),metadata:own(o,'metadata'),context:own(o,'context')});
  if(r.status!=='AVAILABLE_SOURCE_REFERENCE'||r.kind!=='AERS_DECISION_CITES_SECRETARIAT_OPINION_READING_ONLY'||r.sourceId!==pins.decision.id||r.targetId!==pins.opinion.id||r.automaticGraphFacts!==0)return miss;
  return {status:'AVAILABLE_INCOMING_OPINION_READING',kind:'INCOMING_NAVIGATION_NOT_REVERSE_CITATION',sourceId:pins.opinion.id,
   target:{sourceId:pins.decision.id,sourceRoute:'#/izvori?source='+pins.decision.id,title:pins.decision.title},
   opinionIdentifier:r.opinionIdentifier,decisionLocators:r.decisionLocators.map(x=>({...x})),directHyperlinkEstablished:false,ownershipOrCurrentStatusEstablished:false,automaticGraphFacts:0};
 }catch{return miss;}
}
function renderIncomingOpinion(o){
 const r=selectIncomingOpinion(o);if(r.status!=='AVAILABLE_INCOMING_OPINION_READING')return '';
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return '<section data-aers-opinion-incoming aria-label="Одлука која наводи ово мишљење"><h2>Одлука која наводи ово мишљење</h2>'+
  '<p>Одлука АЕРС-а на физичкој страни 12 PDF-а наводи Мишљење Секретаријата Енергетске заједнице 3/24; навод се поново појављује на физичкој страни 22.</p>'+
  '<p><a href="'+esc(r.target.sourceRoute)+'">'+esc(r.target.title)+'</a></p>'+
  '<p>Ово је уредничка навигација ка одлуци која наводи мишљење, не непосредан линк из мишљења нити обрнути цитат. Не потврђује прихватање или извршење препорука, промену власништва, коначност поступка или садашње стање.</p></section>';
}
w.DOSIJE_AERS_OPINION_REFERENCE=Object.freeze({selectForExactSource,selectPublisherNoticeDestination,selectIncomingOpinion,renderIncomingOpinion});
})(window);
