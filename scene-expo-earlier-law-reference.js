// Editorial reading link from an exact, literal earlier-law citation.
((w)=>{
 'use strict';
 const pins=[{"source":{"id":"source-03047407ca99b069d208","url":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/14_saziv/1710-25.pdf","title":"EXPO: usvojene izmene posebnog zakona iz 2025.","publisher":"Narodna skupština Republike Srbije","kind":"document","note":"Usvojeni tekst sa liste donetih zakona, odvojen od nacrta javne rasprave. Datum stupanja na snagu nije izveden iz datuma usvajanja."},"review":{"rights":"Originalni kratak sažetak usvojenog zvaničnog akta sa atribucijom; bez ličnih identifikatora ili potpisa.","sourceDate":null,"dateKind":null,"sourceType":"adopted-law-amendment","sourceId":"source-03047407ca99b069d208","sourceUrl":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/14_saziv/1710-25.pdf","canonicalProcessedArticles":0,"automaticGraphFacts":0}},{"source":{"id":"source-6c409f850c5e5b79cec2","url":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/13_saziv/1948-23.pdf","title":"EXPO: izvorni posebni zakon iz 2023.","publisher":"Narodna skupština Republike Srbije","kind":"document","note":"Istorijski izvorni tekst, ne prečišćen prikaz nakon izmena 2025."},"review":{"rights":"Originalni kratak sažetak usvojenog zvaničnog akta sa atribucijom; bez ličnih identifikatora ili potpisa.","sourceDate":null,"dateKind":null,"sourceType":"adopted-law","sourceId":"source-6c409f850c5e5b79cec2","sourceUrl":"https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/13_saziv/1948-23.pdf","canonicalProcessedArticles":0,"automaticGraphFacts":0}}];
 const relation=Object.freeze({kind:'ADOPTED_AMENDMENT_CITES_EARLIER_LAW',sourceId:pins[0].source.id,targetId:pins[1].source.id,citation:'Службени гласник РС, број 92/23',locator:'Измене посебног закона, члан 1, страна 1',automaticGraphFacts:0});
 const stable=x=>x&&typeof x==='object'?(Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}'):JSON.stringify(x);
 const same=(a,b)=>stable(a)===stable(b);
 const urlKey=value=>{try{const u=new URL(value);return /^https?:$/.test(u.protocol)?u.hostname.toLowerCase().replace(/^www[.]/,'')+decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/,''):'';}catch{return '';}};
 function select({sourceId,sources,context}={}){
  try{
   if(sourceId!==relation.sourceId||!Array.isArray(sources)||!Array.isArray(context?.records))return null;
   for(const {source,review} of pins){
    const hit=sources.filter(x=>x&&(x.id===source.id||urlKey(x.url)===urlKey(source.url)));
    if(hit.length!==1||!same(hit[0],source))return null;
    const r=w.DOSIJE_SOURCE_REVIEWS?.selectForSource?.({sourceId:source.id,sources,context});
    if(r?.automaticGraphFacts!==0||r.unresolvedCount!==0||r.records?.length!==1||
      !Object.keys(review).every(k=>same(r.records[0][k],review[k])))return null;
   }
   return relation;
  }catch{return null;}
 }
 function render(input){
  const r=select(input);if(!r)return '';
  return '<section aria-label="Ранији закон наведен у изменама EXPO" data-expo-earlier-law-reference><h2>Ранији закон наведен у изменама EXPO</h2><p>'+r.locator+': наведен је ранији посебни закон ('+r.citation+'). <a href="#/izvori?source='+r.targetId+'">Отвори запис ранијег закона</a>.</p><p>Уредничка веза до историјског текста у архиви Народне скупштине. Тај текст није овде потврђен као факсимил гласника или важећи пречишћени текст. Веза не потврђује садашњу применљивост одредаба или исход поступка.</p></section>';
 }

 function selectIncoming({sourceId,sources,context}={}){
  if(sourceId!==pins[1].source.id)return [];
  const entries=[];
  try {
   const r=select({sourceId:pins[0].source.id,sources,context});
   if(r?.kind==='ADOPTED_AMENDMENT_CITES_EARLIER_LAW'&&r.sourceId===pins[0].source.id&&r.targetId===sourceId&&r.automaticGraphFacts===0)
    entries.push({fromSourceId:r.sourceId,toSourceId:sourceId,direction:'incoming-navigation',kind:r.kind,automaticGraphFacts:0});
  }catch{}
  try {
   const r=w.DOSIJE_PIS_PHASEIV_READING?.selectCitedLaw?.({sourceId:'source-6111a81b151fe4a2ec92',sources,context});
   if(r?.kind==='PLAN_ATTACHMENT_CITES_HISTORICAL_LAW'&&r.sourceId==='source-6111a81b151fe4a2ec92'&&r.targetId===sourceId&&r.automaticGraphFacts===0)
    entries.push({fromSourceId:r.sourceId,toSourceId:sourceId,direction:'incoming-navigation',kind:r.kind,automaticGraphFacts:0});
  }catch{}
  return entries;
 }
 function renderIncoming(input){
  const rows=selectIncoming(input);if(!rows.length)return '';
  const items=rows.map(r=>r.kind==='ADOPTED_AMENDMENT_CITES_EARLIER_LAW'
   ?'<li><a href="#/izvori?source='+r.fromSourceId+'">Измене посебног закона из 2025.</a><p>Ранији закон наведен је у члану 1, на страни 1 измена.</p></li>'
   :'<li><a href="#/izvori?source='+r.fromSourceId+'">Уредба о IV фази плана Националног фудбалског стадиона</a><p>Закон је наведен у Уводним напоменама приложеног плана, не као цитат из члана уредбе.</p></li>');
  return '<section aria-label="Документи који наводе овај закон" data-expo-law-incoming-citations><h2>Документи који наводе овај закон</h2><p>Одвојена долазна навигација на основу проверених навода у сваком документу.</p><ul>'+items.join('')+'</ul><p>Ранији закон не цитира ове касније документе. Везе нису независне потврде навода, оцена усаглашености или приказ сада важећег пречишћеног текста.</p></section>';
 }
 w.DOSIJE_EXPO_EARLIER_LAW_REFERENCE=Object.freeze({select,render,selectIncoming,renderIncoming});
})(typeof window!=='undefined'?window:globalThis);
