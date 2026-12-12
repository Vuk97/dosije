(function(w){
 'use strict';
 const id='EXPO_JN49';
 const title='EXPO ЈН49/2025: оквирни споразум и појединачни уговори';
 const rows=[
  {id:'source-c78aa644990b05deb0a8',url:'https://www.mfin.gov.rs//upload/media/tl0D41_6981be510cbb7.pdf',type:'framework-award-notice',label:'Обавештење о оквирном споразуму',limit:'Министарство наводи закључење оквирног споразума 2.2.2026. Обавештење није потписани споразум.'},
  {id:'source-736a1ceb0ed78e2c7b2e',url:'https://www.mfin.gov.rs//upload/media/zLUI4w_698ae893c9c70.pdf',type:'framework-calloff-notice',label:'Обавештење о појединачном уговору',limit:'Министарство наводи квартал, без тачног датума и броја појединачног уговора. Обавештење није потписани уговор.'},
 ];
 const publisher='Ministarstvo finansija Republike Srbije';
 const packed=x=>JSON.stringify(x);
 function exact(sources,context){
  return Array.isArray(sources)&&rows.every(p=>{
   const matches=sources.filter(s=>s?.id===p.id||s?.url===p.url);
   if(matches.length!==1||matches[0].id!==p.id||matches[0].url!==p.url)return false;
   const v=w.DOSIJE_SOURCE_REVIEWS?.selectForSource?.({sourceId:p.id,sources,context}), r=v?.records?.[0];
   return v?.unresolvedCount===0&&v.records.length===1&&r.sourceId===p.id&&r.sourceUrl===p.url&&r.sourceType===p.type&&r.procurementId==='JN 49/2025'&&
    r.matchedSource?.id===p.id&&r.matchedSource.url===p.url&&r.matchedSource.publisher===publisher&&r.author===publisher&&
    r.sourceDate===null&&r.dateKind===null&&r.automaticGraphFacts===0&&r.canonicalProcessedArticles===0&&
    r.rights==='Originalan kratak sažetak sa atribucijom i linkom; bez objave celog PDF-a ili tuđih priloga.'&&
    packed(r.visualReviewedPages)==='[1,6,7]'&&packed(r.textReviewedPages)==='[3]'&&packed(r.locators?.map(x=>x.page))==='[1,3,7,6]';
  });
 }
 const step=(label,state,limit,sources=[])=>Object.freeze({label,state,limit,sources:Object.freeze(sources)});
 function chain({requested,sources,context}={}){
  if(requested!==true)return null;
  let ok=false;
  try{ok=exact(sources,context);}catch{}
  const hold='Тачна обавештења нису једнозначно потврђена у учитаним изворима.';
  const steps=rows.map(p=>step(p.label,ok?'reported':'held',ok?p.limit:hold,ok?[Object.freeze({
   label:p.label,href:'#/izvori?source='+p.id,locator:'Физичке стране 1 и 6',
   originalPages:Object.freeze([1,6].map(page=>Object.freeze({url:p.url,page})))
  })]:[]));
  steps.push(step('Потписани акти, извршење и исплата',ok?'open':'held',ok?'Ова обавештења не утврђују потписане акте, извршење услуге или исплату. Исти износи у два обрасца се не сабирају као два расхода.':hold));
  steps.push(step('Шта проверити даље','next','Тражити потписани оквирни споразум и појединачне уговоре за ЈН49/2025, а затим засебну евиденцију извршења и исплате.'));
  return Object.freeze({id,title,steps:Object.freeze(steps)});
 }
 w.DOSIJE_EXPO_NOTICE_CHAIN=Object.freeze({chain});
})(typeof window!=='undefined'?window:globalThis);
