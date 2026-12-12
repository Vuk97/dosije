// Source navigation for a checked CINS article hyperlink. The target is a hosted copy.
((w)=>{
'use strict';
const from=Object.freeze({"id":"s-09ef9a129","url":"https://www.cins.rs/grad-novi-pazar-mimo-zakona-ulozio-milion-i-po-evra-u-izgradnju-stadiona/"});
const copy={
  "id": "source-06081e4d215958f1b563",
  "url": "https://www.cins.rs/uploads/useruploads/Documents/2011.09.13-Re%C5%A1enje-Komisije-UJN.pdf",
  "title": "Rešenje 4-00-431/2011 o javnoj nabavci za stadione u Novom Pazaru (kopija na sajtu CINS-a)",
  "publisher": "CINS",
  "kind": "document",
  "note": "Bibliografski zapis kopije akta na sajtu CINS-a, ne izdanje na domenu donosioca niti potvrda današnjeg ishoda."
};
const bibliography={
  "sourceId": "source-06081e4d215958f1b563",
  "sourceUrl": "https://www.cins.rs/uploads/useruploads/Documents/2011.09.13-Re%C5%A1enje-Komisije-UJN.pdf",
  "title": "Rešenje 4-00-431/2011 o javnoj nabavci za stadione u Novom Pazaru (kopija na sajtu CINS-a)",
  "publisher": "CINS",
  "sourceCredit": "Domaćin kopije: CINS; donosilac naveden u dokumentu",
  "authorInstitution": "Republička komisija za zaštitu prava u postupcima javnih nabavki",
  "sourceDate": "2011-09-13",
  "dateKind": "act-date-not-verified-publication",
  "kind": "official-act-bibliography",
  "documentIdentifier": "4-00-431/2011",
  "metadataOnly": true,
  "publicNarrative": false,
  "publicRaw": false,
  "publicSummary": null,
  "caseIds": [],
  "actorIds": [],
  "questionIds": [],
  "rights": "Kratak pripisani bibliografski opis i link ka kopiji koju objavljuje CINS; bez prenosa PDF sadržaja ili povezanih akata.",
  "sourceRepresentation": "editorial-hosted-act-copy"
};
const own=(row,key)=>{const d=row&&Object.getOwnPropertyDescriptor(row,key);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const aliasKey=value=>{
 try{
   const u=new URL(value),host=u.hostname.replace(/[.]$/,'').replace(/^www[.]/,'');
   if(!/^https?:$/.test(u.protocol)||u.username||u.password||host!=='cins.rs')return null;
   const path=decodeURI(u.pathname).replace(/\/{2,}/g,'/').replace(/\/$/,'');
   return path;
 }catch{return null;}
};
function selectForExactSource(opts){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try{
   if(!opts||Reflect.ownKeys(opts).some(k=>!['sourceId','sources','metadata'].includes(k))||
      own(opts,'sourceId')!==from.id)return miss;
   const sources=own(opts,'sources'),metadata=own(opts,'metadata');
   if(![sources,metadata].every(Array.isArray))return miss;
   const matches=p=>{
    const key=aliasKey(p.url);if(!key)return [];
    return sources.filter(s=>own(s,'id')===p.id||own(s,'url')===p.url||aliasKey(own(s,'url'))===key);
   };
   const origin=matches(from),copies=matches(copy),copyKey=aliasKey(copy.url);
   if(origin.length!==1||copies.length!==1||origin[0]===copies[0]||
      !Object.keys(from).every(k=>own(origin[0],k)===from[k])||
      !Object.keys(copy).every(k=>own(copies[0],k)===copy[k])||'publishedAt' in copies[0])return miss;
   const metadataMatches=metadata.filter(m=>own(m,'sourceId')===copy.id||own(m,'sourceUrl')===copy.url||aliasKey(own(m,'sourceUrl'))===copyKey);
   if(metadataMatches.length!==1||!Object.keys(bibliography).every(k=>equal(own(metadataMatches[0],k),bibliography[k]))||
      !equal(metadataMatches[0],bibliography))return miss;
   const r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:copy.id,sources,metadata});
   if(r?.records?.length!==1||r.automaticGraphFacts!==0||r.unresolvedCount!==0||
      !Object.keys(bibliography).every(k=>equal(r.records[0][k],bibliography[k])))return miss;
   return {status:'AVAILABLE_OUTGOING_HOSTED_COPY_NAVIGATION',kind:'ARTICLE_LINKS_PUBLISHER_HOSTED_ACT_COPY_ONLY',
     sourceId:from.id,targetId:copy.id,targetRoute:'#/izvori?source='+copy.id,
     proofKind:'PUBLISHER_ARTICLE_HYPERLINK_FOLLOWED',issuerHostedOriginalVerified:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_CINS_NOVI_PAZAR_ACT_COPY=Object.freeze({selectForExactSource});
})(window);
