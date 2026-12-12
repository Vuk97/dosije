// Exact document navigation only: the notices report a common contract identifier.
((w)=>{
'use strict';
const pins={
  "award": {
    "sourceAddition": {
      "id": "source-1f4eee1e9012371de777",
      "url": "https://www.mfin.gov.rs/upload/media/Hs5AQX_683eaca41dc1b.pdf",
      "title": "JN 9/2025: Obaveštenje o dodeli ugovora za studiju opravdanosti Nacionalnog paviljona EXPO 2027",
      "publisher": "Ministarstvo finansija Republike Srbije",
      "kind": "document",
      "note": "Bibliografski zapis službenog obaveštenja, ne potvrda izvršenja, isplate ili sadašnjeg stanja ugovora."
    },
    "bibliographyCandidate": {
      "sourceId": "source-1f4eee1e9012371de777",
      "sourceUrl": "https://www.mfin.gov.rs/upload/media/Hs5AQX_683eaca41dc1b.pdf",
      "title": "JN 9/2025: Obaveštenje o dodeli ugovora za studiju opravdanosti Nacionalnog paviljona EXPO 2027",
      "publisher": "Ministarstvo finansija Republike Srbije",
      "sourceDate": "2025-05-30",
      "dateKind": "notice-dispatch-date-not-verified-publication",
      "sourceCredit": "Ministarstvo finansija Republike Srbije, Obaveštenje o dodeli ugovora, JN 9/2025",
      "kind": "official-procurement-notice-bibliography",
      "metadataOnly": true,
      "publicNarrative": false,
      "publicRaw": false,
      "publicSummary": null,
      "caseIds": [],
      "actorIds": [],
      "questionIds": [],
      "rights": "Kratak pripisani bibliografski opis i link ka službenom obaveštenju; bez prenosa PDF sadržaja, priloga ili potpisanih akata."
    }
  },
  "amendments": [
    {
      "sourceAddition": {
        "id": "source-ae9fc36484c4a4aad0ea",
        "url": "https://www.mfin.gov.rs/upload/media/vUkPjd_6878a451ba6be.pdf",
        "title": "JN 9/2025: Obaveštenje o izmeni ugovora za studiju opravdanosti Nacionalnog paviljona EXPO 2027 (poslato 16. jula 2025.)",
        "publisher": "Ministarstvo finansija Republike Srbije",
        "kind": "document",
        "note": "Bibliografski zapis službenog obaveštenja, ne potvrda izvršenja, isplate ili sadašnjeg stanja ugovora."
      },
      "bibliographyCandidate": {
        "sourceId": "source-ae9fc36484c4a4aad0ea",
        "sourceUrl": "https://www.mfin.gov.rs/upload/media/vUkPjd_6878a451ba6be.pdf",
        "title": "JN 9/2025: Obaveštenje o izmeni ugovora za studiju opravdanosti Nacionalnog paviljona EXPO 2027 (poslato 16. jula 2025.)",
        "publisher": "Ministarstvo finansija Republike Srbije",
        "sourceDate": "2025-07-16",
        "dateKind": "notice-dispatch-date-not-verified-publication",
        "sourceCredit": "Ministarstvo finansija Republike Srbije, Obaveštenje o izmeni ugovora, JN 9/2025",
        "kind": "official-procurement-notice-bibliography",
        "metadataOnly": true,
        "publicNarrative": false,
        "publicRaw": false,
        "publicSummary": null,
        "caseIds": [],
        "actorIds": [],
        "questionIds": [],
        "rights": "Kratak pripisani bibliografski opis i link ka službenom obaveštenju; bez prenosa PDF sadržaja, priloga ili potpisanih akata."
      }
    },
    {
      "sourceAddition": {
        "id": "source-28bcf2909f38ce8f5ea3",
        "url": "https://www.mfin.gov.rs/upload/media/mnx22b_68ca996b4fcaf.pdf",
        "title": "JN 9/2025: Obaveštenje o izmeni ugovora za studiju opravdanosti Nacionalnog paviljona EXPO 2027 (poslato 15. septembra 2025.)",
        "publisher": "Ministarstvo finansija Republike Srbije",
        "kind": "document",
        "note": "Bibliografski zapis službenog obaveštenja, ne potvrda izvršenja, isplate ili sadašnjeg stanja ugovora."
      },
      "bibliographyCandidate": {
        "sourceId": "source-28bcf2909f38ce8f5ea3",
        "sourceUrl": "https://www.mfin.gov.rs/upload/media/mnx22b_68ca996b4fcaf.pdf",
        "title": "JN 9/2025: Obaveštenje o izmeni ugovora za studiju opravdanosti Nacionalnog paviljona EXPO 2027 (poslato 15. septembra 2025.)",
        "publisher": "Ministarstvo finansija Republike Srbije",
        "sourceDate": "2025-09-15",
        "dateKind": "notice-dispatch-date-not-verified-publication",
        "sourceCredit": "Ministarstvo finansija Republike Srbije, Obaveštenje o izmeni ugovora, JN 9/2025",
        "kind": "official-procurement-notice-bibliography",
        "metadataOnly": true,
        "publicNarrative": false,
        "publicRaw": false,
        "publicSummary": null,
        "caseIds": [],
        "actorIds": [],
        "questionIds": [],
        "rights": "Kratak pripisani bibliografski opis i link ka službenom obaveštenju; bez prenosa PDF sadržaja, priloga ili potpisanih akata."
      }
    }
  ]
};
const contract='1891999-5 2025 10520 008 003 000 001';
const own=(row,key)=>{const d=row&&Object.getOwnPropertyDescriptor(row,key);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const aliasKey=value=>{
 try {
   const u=new URL(value);
   // Recognize benign address variants only to veto ambiguous duplicates. Acceptance below remains exact HTTPS.
   if(!/^https?:$/.test(u.protocol)||u.username||u.password||!['www.mfin.gov.rs','mfin.gov.rs'].includes(u.hostname.replace(/[.]$/,'')))return null;
   const part=u.pathname.match(/^\/{1,2}upload\/media\/([^/]+)$/)?.[1];
   if(!part)return null;
   const basename=decodeURIComponent(part);
   return /^[A-Za-z0-9_]+[.]pdf$/.test(basename)?basename:null;
 }catch{return null;}
};
function endpoint(pin,sources,metadata){
 const a=pin.sourceAddition,b=pin.bibliographyCandidate,key=aliasKey(a.url);if(!key)return false;
 const sr=sources.filter(x=>own(x,'id')===a.id||own(x,'url')===a.url||aliasKey(own(x,'url'))===key);
 const mr=metadata.filter(x=>own(x,'sourceId')===b.sourceId||own(x,'sourceUrl')===b.sourceUrl||aliasKey(own(x,'sourceUrl'))===key);
 if(sr.length!==1||mr.length!==1||'publishedAt' in sr[0]||
    !Object.keys(a).every(k=>own(sr[0],k)===a[k])||!Object.keys(b).every(k=>equal(own(mr[0],k),b[k]))||!equal(mr[0],b))return false;
 const r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:a.id,sources,metadata});
 return r?.records?.length===1&&r.unresolvedCount===0&&r.automaticGraphFacts===0&&Object.keys(b).every(k=>equal(r.records[0][k],b[k]));
}
function selectForExactSource(opts){
 const miss={status:'UNAVAILABLE',automaticGraphFacts:0};
 try {
   if(!opts||Reflect.ownKeys(opts).some(k=>!['sourceId','sources','metadata'].includes(k)))return miss;
   const id=own(opts,'sourceId'),sources=own(opts,'sources'),metadata=own(opts,'metadata');
   const from=pins.amendments.find(x=>x.sourceAddition.id===id),target=pins.award;
   if(!from||![sources,metadata].every(Array.isArray)||!endpoint(from,sources,metadata)||!endpoint(target,sources,metadata))return miss;
   return {status:'AVAILABLE_RELATED_NOTICE',kind:'EXPO_RELATED_CONTRACT_NOTICE_NAVIGATION_ONLY',sourceId:id,targetId:target.sourceAddition.id,
    targetRoute:'#/izvori?source='+target.sourceAddition.id,procedure:'JN 9/2025',literalContractIdentifier:contract,
    sourceLocator:{physicalPdfPage:3,field:'V'},targetLocator:{physicalPdfPage:6,field:'V'},
    directCitationConfirmed:false,signedOriginalRead:false,automaticGraphFacts:0};
 }catch{return miss;}
}
w.DOSIJE_EXPO_PAVILION_PROCUREMENT_REFERENCE=Object.freeze({selectForExactSource});
})(window);
