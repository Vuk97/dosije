// Detached exact publisher-document reading module. No application/loader hook.
((w)=>{
'use strict';
const pins={"origin":{"sourceAddition":{"id":"source-c93ad3e86440f11060dc","url":"https://crta.rs/monitoring_media/monitoring-medija/","title":"CRTA: stranica o monitoringu medija (januar 2026)","publisher":"CRTA","kind":"document","note":"Neutralni bibliografski naslov koji nije prepis izvornog naslova."},"bibliographyCandidate":{"sourceId":"source-c93ad3e86440f11060dc","sourceUrl":"https://crta.rs/monitoring_media/monitoring-medija/","title":"CRTA: stranica o monitoringu medija (januar 2026)","publisher":"CRTA","sourceCredit":"CRTA","sourceDate":"2026-01-28","dateKind":"publisher-webpage-displayed-date-not-verified-publication","kind":"publisher-report-webpage-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Neutralni bibliografski naslov, ne prepis izvornog naslova. Kratak pripisani bibliografski opis i link ka stranici izdavača; bez prenosa sadržaja ili priloga."}},"catalogue":{"sourceAddition":{"id":"source-84533d9b84cdc7ede167","url":"https://crta.rs/wp-content/uploads/2026/01/Media-Monitoring_2025_SRB.pdf","title":"CRTA: PDF izveštaja sa stranice o monitoringu medija","publisher":"CRTA","kind":"document","note":"Neutralni bibliografski naslov za PDF koji je povezao izdavač; nije prepis izvornog naslova."},"bibliographyCandidate":{"sourceId":"source-84533d9b84cdc7ede167","sourceUrl":"https://crta.rs/wp-content/uploads/2026/01/Media-Monitoring_2025_SRB.pdf","title":"CRTA: PDF izveštaja sa stranice o monitoringu medija","publisher":"CRTA","sourceCredit":"CRTA","sourceDate":null,"dateKind":"UNKNOWN","kind":"publisher-report-document-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Neutralni bibliografski naslov, ne prepis izvornog naslova. Kratak pripisani bibliografski opis i link ka PDF-u koji je povezao izdavač; bez prenosa sadržaja ili priloga."}}};
const stable=x=>x&&typeof x==='object'?(Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}'):JSON.stringify(x);
const same=(a,b)=>stable(a)===stable(b);
const urlKey=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)?u.hostname.toLowerCase().replace(/^www\./,'')+decodeURIComponent(u.pathname).replace(/\/+$/,''):'';}catch{return '';}};
function inspect(input){
 const hold={status:'HOLD'};
 try{
 if(!input||Object.keys(input).some(k=>!['sourceId','sources','metadata'].includes(k))||input.sourceId!==pins.origin.sourceAddition.id||!Array.isArray(input.sources)||!Array.isArray(input.metadata))return hold;
 for(const p of Object.values(pins)){
 const s=p.sourceAddition,b=p.bibliographyCandidate;
 const sr=input.sources.filter(x=>x&&(x.id===s.id||urlKey(x.url)===urlKey(s.url)));
 const br=input.metadata.filter(x=>x&&(x.sourceId===s.id||urlKey(x.sourceUrl)===urlKey(s.url)));
 if(sr.length!==1||br.length!==1||!same(sr[0],s)||!same(br[0],b))return hold;
 const selected=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources:input.sources,metadata:input.metadata});
 if(selected?.automaticGraphFacts!==0||selected?.unresolvedCount!==0||selected?.records?.length!==1||!Object.keys(b).every(k=>same(selected.records[0][k],b[k])))return hold;
 }
 return {status:'AVAILABLE',kind:'OBSERVED_PUBLISHER_DOCUMENT_NAVIGATION_VIA_VIEWER',sourceId:pins.origin.sourceAddition.id,targetId:pins.catalogue.sourceAddition.id,targetRoute:'#/izvori?source='+pins.catalogue.sourceAddition.id,title:'PDF наведен на страници издавача',cta:'Отвори запис PDF документа',limit:'Веза прати документ наведен на страници издавача; садржај извештаја није квалификован овим приказом.',literalHrefBytesVerified:false,documentBodyReviewed:false,automaticGraphFacts:0};
 }catch{return hold;}
}
w.DOSIJE_CRTA_PUBLISHER_PDF_REFERENCE=Object.freeze({selectForExactSource:inspect,render(input){const v=inspect(input);if(v.status!=='AVAILABLE')return '';return '<section data-source-reference="CRTA_PUBLISHER_PDF_READING_ONLY"><h3>'+v.title+'</h3><p><a href="'+v.targetRoute+'">'+v.cta+'</a></p><p>'+v.limit+'</p></section>';}});
})(typeof window!=='undefined'?window:globalThis);
