// Observed publisher navigation only; no applicability or distribution equivalence.
((w)=>{
 'use strict';
 const pins={"origin":{"sourceAddition":{"id":"source-35ef7263acce4435d6d5","url":"https://publikacije.stat.gov.rs/G2025/Html/G20251334.html","title":"Индикатори материјалних токова, 2024.","publisher":"Republički zavod za statistiku","kind":"document","note":"Bibliografski zapis statističkog saopštenja izdavača.","publishedAt":"2025-12-05"},"bibliographyCandidate":{"sourceId":"source-35ef7263acce4435d6d5","sourceUrl":"https://publikacije.stat.gov.rs/G2025/Html/G20251334.html","title":"Индикатори материјалних токова, 2024.","publisher":"Republički zavod za statistiku","sourceCredit":"Republički zavod za statistiku","sourceDate":"2025-12-05","dateKind":"visible-publication-date","kind":"official-statistical-release-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka saopštenju Republičkog zavoda za statistiku; bez prenosa sadržaja ili priloga.","publishedAt":"2025-12-05"}},"target":{"sourceAddition":{"id":"source-1a081bfcbfee02543180","url":"https://data.stat.gov.rs/Metadata/25_Zivotna%20sredina/Html/09020302_ESMS_G0_2019_1.html","title":"РЗС: Индикатори материјалних токова — референтни метаподаци за 2019.","publisher":"Републички завод за статистику","kind":"document","note":"Референтна година метаподатака је 2019; датум објављивања није квалификован."},"bibliographyCandidate":{"sourceId":"source-1a081bfcbfee02543180","sourceUrl":"https://data.stat.gov.rs/Metadata/25_Zivotna%20sredina/Html/09020302_ESMS_G0_2019_1.html","title":"РЗС: Индикатори материјалних токова — референтни метаподаци за 2019.","publisher":"Републички завод за статистику","sourceCredit":"Републички завод за статистику","sourceDate":null,"dateKind":"UNKNOWN","kind":"statistical-methodology-bibliography","metadataReferenceYear":"2019","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Кратка приписана библиографска идентификација и веза; без преноса тела документа или закључка о применљивости на другу годину."}}};
 const navigation=Object.freeze({kind:'OBSERVED_PUBLISHER_METHODOLOGY_LINK',targetId:pins.target.sourceAddition.id,referenceYear:'2019',isPublicationDate:false,applicabilityTo2024Verified:false,sameDistributionVerified:false,automaticGraphFacts:0});
 const norm=url=>{try{const u=new URL(url);return /^https?:$/.test(u.protocol)?u.hostname.toLowerCase().replace(/^www[.]/,'')+decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/,''):'';}catch{return '';}};
 const stable=x=>x&&typeof x==='object'?(Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}'):JSON.stringify(x);
 const same=(a,b)=>stable(a)===stable(b);
 function select({sourceId,sources,metadata}={}){
   try{
     if(sourceId!==pins.origin.sourceAddition.id||!Array.isArray(sources)||!Array.isArray(metadata))return null;
     for(const {sourceAddition:s,bibliographyCandidate:m} of Object.values(pins)){
       const sr=sources.filter(x=>x&&(x.id===s.id||norm(x.url)===norm(s.url)));
       const mr=metadata.filter(x=>x&&(x.sourceId===s.id||norm(x.sourceUrl)===norm(s.url)));
       if(sr.length!==1||mr.length!==1||!same(sr[0],s)||!same(mr[0],m))return null;
       const r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:s.id,sources,metadata});
       if(r?.automaticGraphFacts!==0||r.unresolvedCount!==0||r.records?.length!==1||!Object.keys(m).every(k=>same(r.records[0][k],m[k])))return null;
     }
     return navigation;
   }catch{return null;}
 }
 function render(input){
   const r=select(input);if(!r)return '';
   return '<section aria-label="Методолошка објашњења која повезује саопштење" data-rzs-methodology-reference><h2>Методолошка објашњења која повезује саопштење</h2><p><a href="#/izvori?source='+r.targetId+'">Отвори запис о методолошким метаподацима за 2019.</a></p><p>Саопштење РЗС упућује на ову старију верзију метаподатака. Година 2019. је референтна година, не датум објаве. Веза не потврђује применљивост на податке за 2024. нити да је проверена друга дистрибуција података.</p></section>';
 }
 w.DOSIJE_RZS_METHODOLOGY_REFERENCE=Object.freeze({select,render});
})(typeof window!=='undefined'?window:globalThis);
