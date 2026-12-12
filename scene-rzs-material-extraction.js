// Exact publisher observation only, not a review of the full release or dataset.
((w)=>{
 'use strict';
 const pins={"sourceAddition":{"id":"source-35ef7263acce4435d6d5","url":"https://publikacije.stat.gov.rs/G2025/Html/G20251334.html","title":"Индикатори материјалних токова, 2024.","publisher":"Republički zavod za statistiku","kind":"document","note":"Bibliografski zapis statističkog saopštenja izdavača.","publishedAt":"2025-12-05"},"bibliographyCandidate":{"sourceId":"source-35ef7263acce4435d6d5","sourceUrl":"https://publikacije.stat.gov.rs/G2025/Html/G20251334.html","title":"Индикатори материјалних токова, 2024.","publisher":"Republički zavod za statistiku","sourceCredit":"Republički zavod za statistiku","sourceDate":"2025-12-05","dateKind":"visible-publication-date","kind":"official-statistical-release-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka saopštenju Republičkog zavoda za statistiku; bez prenosa sadržaja ili priloga.","publishedAt":"2025-12-05"}};
 const observation=Object.freeze({period:2024,geography:'Република Србија',value:145713,unit:'хиљада тона',metric:'Домаћи екстраховани ресурси',locator:'Табела 1 · Укупно · 2024. · Домаћи екстраховани ресурси',representation:'OFFICIAL_HTML_RELEASE_TABLE_CELL',publicRaw:false,automaticGraphFacts:0});
 const normalize=url=>{try{const u=new URL(url);return /^https?:$/.test(u.protocol)?u.hostname.toLowerCase().replace(/^www[.]/,'')+decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/,''):'';}catch{return '';}};
 const stable=x=>x&&typeof x==='object'?(Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}'):JSON.stringify(x);
 const same=(a,b)=>stable(a)===stable(b);
 function select({sourceId,sources,metadata}={}){
   try{
     const s=pins.sourceAddition,m=pins.bibliographyCandidate;
     if(sourceId!==s.id||!Array.isArray(sources)||!Array.isArray(metadata))return null;
     const rows=sources.filter(x=>x&&(x.id===s.id||normalize(x.url)===normalize(s.url)));
     const meta=metadata.filter(x=>x&&(x.sourceId===s.id||normalize(x.sourceUrl)===normalize(s.url)));
     if(rows.length!==1||meta.length!==1||!same(rows[0],s)||!same(meta[0],m))return null;
     const r=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId,sources,metadata});
     if(r?.automaticGraphFacts!==0||r.unresolvedCount!==0||r.records?.length!==1||!Object.keys(m).every(k=>same(r.records[0][k],m[k])))return null;
     return observation;
   }catch{return null;}
 }
 const previous=Object.freeze({...observation,period:2023,value:152611,locator:'Табела 1 · Укупно · 2023. · Домаћи екстраховани ресурси'});
 const comparison=Object.freeze({scope:'SAME_RELEASE_LITERAL_ROWS',publicationDate:'2025-12-05',earlierVintageIndependentlyVerified:false,derivedValues:false,publicRaw:false,automaticGraphFacts:0,rows:Object.freeze([previous,observation])});
 function comparisonFrom(selected,earlier=previous){
   try{return selected&&same(earlier,previous)?comparison:null;}catch{return null;}
 }
 function selectComparison(input,earlier){return comparisonFrom(select(input),earlier);}
 const formatValue=value=>String(value).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
 function renderComparisonView(view){
   if(!view)return '';
   const lines=view.rows.map(row=>'<tr><th scope="row">'+row.period+'</th><td>'+formatValue(row.value)+'</td><td><a href="'+pins.sourceAddition.url+'" target="_blank" rel="noopener noreferrer">'+row.locator+' (нова картица)</a></td></tr>').join('');
   return '<details data-rzs-same-release-comparison><summary>Вредности за 2023. и 2024. у истом саопштењу РЗС</summary><p>Република Србија, домаћи екстраховани ресурси. Две одабране, непрерачунате вредности из саопштења објављеног 5. децембра 2025.</p><table><caption>Исти показатељ за две изабране године у Табели 1; није приказ целе серије</caption><thead><tr><th scope="col">Статистичка година</th><th scope="col">Хиљада тона</th><th scope="col">Место у извору</th></tr></thead><tbody>'+lines+'</tbody></table><p>Вредност за 2023. је наведена у овом саопштењу; раније издање и евентуалне ревизије нису проверени. Приказ не израчунава промену и не односи се на појединачни пројекат или локацију.</p></details>';
 }
 function renderComparison(input,earlier){return renderComparisonView(selectComparison(input,earlier));}
 function render(input,earlier){
   const r=select(input);if(!r)return '';
   const number=formatValue(r.value);
   return '<section aria-label="Изабрани статистички податак РЗС" data-rzs-material-extraction><h2>Домаћи екстраховани ресурси: РЗС</h2><p>'+r.geography+' · статистичка 2024. година</p><p><strong>'+number+' '+r.unit+'</strong></p><p>Извор: Републички завод за статистику, <a href="'+pins.sourceAddition.url+'" target="_blank" rel="noopener noreferrer">'+r.locator+' (нова картица)</a>. Датум објаве саопштења: 5. децембар 2025.</p><p>Приказана је једна непрерачуната вредност националног збира из HTML саопштења. Не односи се на појединачни пројекат или локацију. Овај приказ не потврђује другу дистрибуцију података.</p><p>РЗС наводи да од 1999. не располаже појединим подацима за АП Косово и Метохија, па ти подаци нису укључени у приказани укупан обухват.</p><p><a href="https://www.stat.gov.rs/sr-latn/copyright/" target="_blank" rel="noopener noreferrer">Услови коришћења података РЗС (нова картица)</a></p></section>'+renderComparisonView(comparisonFrom(r,earlier));
 }
 w.DOSIJE_RZS_MATERIAL_EXTRACTION=Object.freeze({select,render,selectComparison,renderComparison});
})(typeof window!=='undefined'?window:globalThis);
