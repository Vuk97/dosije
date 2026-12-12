// Qualified exact source-local physical PDF page locator. No event or finding projection.
((w)=>{
'use strict';
const pin={"sourceAddition":{"id":"source-5b43c804b075b22a0568","url":"https://www.dri.rs/storage/upload/documents/revision/2020/2020-4-PKB%20Beograd%20.pdf","title":"Извештај о ревизији финансијских извештаја „ПКБ Корпорација“ АД, Београд за 2019. годину","publisher":"Državna revizorska institucija","kind":"document","note":"Bibliografski zapis revizije finansijskih izveštaja; nije prikaz nalaza ili potvrda sadašnjeg stanja."},"bibliographyCandidate":{"sourceId":"source-5b43c804b075b22a0568","sourceUrl":"https://www.dri.rs/storage/upload/documents/revision/2020/2020-4-PKB%20Beograd%20.pdf","title":"Извештај о ревизији финансијских извештаја „ПКБ Корпорација“ АД, Београд за 2019. годину","publisher":"Državna revizorska institucija","sourceCredit":"Državna revizorska institucija, službeni revizorski izveštaj","documentIdentifier":"400-2632/2019-06/9","sourceDate":"2020-12-24","dateKind":"cover-document-date-not-publication","kind":"financial-statement-audit-report-bibliography","documentStage":"FINANCIAL_STATEMENT_AUDIT_REPORT_NOT_JUDGMENT","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka službenom izveštaju; bez prenosa teksta ili priloga."}};
const stable=v=>v&&typeof v==='object'?(Array.isArray(v)?'['+v.map(stable).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}'):JSON.stringify(v);
const equal=(a,b)=>stable(a)===stable(b);
const key=u=>{try{const x=new URL(u);if(!/^https?:$/.test(x.protocol))return '';return x.hostname.toLowerCase().replace(/^www\./,'')+decodeURIComponent(x.pathname).replace(/\/+$/,'');}catch{return '';}};
function select(input){
 const held={status:'HOLD'};
 if(!input||Object.keys(input).some(k=>!['sourceId','sources','metadata'].includes(k))||input.sourceId!==pin.sourceAddition.id||!Array.isArray(input.sources)||!Array.isArray(input.metadata))return held;
 const sources=input.sources.filter(s=>s&&(s.id===pin.sourceAddition.id||key(s.url)===key(pin.sourceAddition.url)));
 const metadata=input.metadata.filter(m=>m&&(m.sourceId===pin.sourceAddition.id||key(m.sourceUrl)===key(pin.sourceAddition.url)));
 if(sources.length!==1||metadata.length!==1||!equal(sources[0],pin.sourceAddition)||!equal(metadata[0],pin.bibliographyCandidate))return held;
 const b=w.DOSIJE_SOURCE_REVIEWS?.selectBibliographicForSource?.({sourceId:input.sourceId,sources:input.sources,metadata:input.metadata});
 if(b?.automaticGraphFacts!==0||b?.unresolvedCount!==0||b?.records?.length!==1||!Object.keys(pin.bibliographyCandidate).every(k=>equal(b.records[0][k],pin.bibliographyCandidate[k])))return held;
 return {status:'AVAILABLE',sourceId:pin.sourceAddition.id,kind:'SOURCE_LOCAL_PAGE_LOCATOR',page:43,href:pin.sourceAddition.url+'#page=43',label:'Отвори PDF на страни 43',limit:'Локатор за читање у извештају; није приказ налаза или потврда правног исхода.'};
}
function render(input){const v=select(input);if(v.status!=='AVAILABLE')return '';return '<section data-kind="DRI_PKB_PAGE43_LOCATOR"><a target="_blank" rel="noopener noreferrer" href="'+v.href+'">'+v.label+' (нова картица)</a><p>'+v.limit+'</p></section>';}
w.DOSIJE_DRI_PKB_PAGE43=Object.freeze({select,render});
})(typeof window!=='undefined'?window:globalThis);
