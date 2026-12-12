// Exact source-only editorial catalogue reading. No original PDF or graph inference.
((w)=>{
'use strict';
const pins={"origin":{"sourceAddition":{"id":"source-eca98a33cdbe2b9f4694","url":"https://www.energy-community.org/enc-lex/cases/registry/2023/case0923RS.html","title":"Case ECS-09/23: Serbia / environment","publisher":"Energy Community Secretariat","kind":"document","note":"Bibliografski zapis stranice službenog registra, ne potpisani akt ili potvrda sadašnjeg stanja."},"bibliographyCandidate":{"sourceId":"source-eca98a33cdbe2b9f4694","sourceUrl":"https://www.energy-community.org/enc-lex/cases/registry/2023/case0923RS.html","title":"Case ECS-09/23: Serbia / environment","publisher":"Energy Community Secretariat","sourceCredit":"Energy Community Secretariat, evidencija predmeta","sourceDate":null,"dateKind":"UNKNOWN","kind":"registry-entry-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka zvaničnoj stranici registra; bez prenosa teksta ili priloga."}},"catalogue":{"sourceAddition":{"id":"source-d23c7ed1b9302769b589","url":"https://www.energy-community.org/enc-lex/law/measures.html","title":"Energy Community: registar mera i pravnih akata","publisher":"Energy Community","kind":"document","note":"Bibliografski zapis zvaničnog kataloga, ne pojedinačni akt."},"bibliographyCandidate":{"sourceId":"source-d23c7ed1b9302769b589","sourceUrl":"https://www.energy-community.org/enc-lex/law/measures.html","title":"Energy Community: registar mera i pravnih akata","publisher":"Energy Community","sourceCredit":"Energy Community","sourceDate":null,"dateKind":"UNKNOWN","kind":"official-catalogue-bibliography","metadataOnly":true,"publicNarrative":false,"publicRaw":false,"publicSummary":null,"caseIds":[],"actorIds":[],"questionIds":[],"rights":"Kratak pripisani bibliografski opis i link ka zvaničnom katalogu; bez prenosa sadržaja ili priloga."}}};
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
 return {status:'AVAILABLE',kind:'EDITORIAL_CATALOGUE_READING_FROM_LITERAL_IDENTIFIER',sourceId:pins.origin.sourceAddition.id,targetId:pins.catalogue.sourceAddition.id,targetRoute:'#/izvori?source='+pins.catalogue.sourceAddition.id,identifier:'2016/19/MC-EnC',title:'Наведени број одлуке у службеном каталогу',text:'Регистар предмета ECS-09/23 помиње одлуку 2016/19/MC-EnC. Исти број наведен је у службеном каталогу мера и аката Енергетске заједнице.',cta:'Отвори каталог мера и аката',limit:'Уредничка навигација ка каталогу, не изворна хипервеза из регистра. Изворни PDF одлуке није независно потврђен овим приказом.',publisherHyperlinkEstablished:false,originalPdfVerified:false,automaticGraphFacts:0};
 }catch{return hold;}
}
w.DOSIJE_ECS0923_CATALOGUE_REFERENCE=Object.freeze({selectForExactSource:inspect,render(input){const v=inspect(input);if(v.status!=='AVAILABLE')return '';return '<section data-source-reference="ECS0923_CATALOGUE_READING_ONLY"><h3>'+v.title+'</h3><p>'+v.text+'</p><p><a href="'+v.targetRoute+'">'+v.cta+'</a></p><p>'+v.limit+'</p></section>';}});
})(typeof window!=='undefined'?window:globalThis);
