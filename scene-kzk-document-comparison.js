/* Presentation for the exact, already reviewed pair; not a source owner. */
((w)=>{
 'use strict';
 const scope='kzk-document-comparison';
 const columns=['kzk-telekom-2014-2017','kzk-roaming-winwin-conditional-approval'];
 const status=Object.freeze({verified:'Проверено у извору',open:'Није потврђено у овим изворима',next:'Следећи документ'});
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const text=s=>typeof s==='string'&&!!s.trim();
 const heading='<h3 data-evidence-compare-focus tabindex="-1">Упоредна хронологија КЗК</h3>';
 const hold=heading+'<p role="status">Поређење није доступно без оба прегледана низа докумената.</p>';
 const validRoute=/^#\/izvori\?source=source-[0-9a-f]{20}$/;
 function nativeDate(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000'))return false;
  const d=new Date(s+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
 }
 function originalLinks(receipt,id){
  let o;
  try{o=w.DOSIJE_EVIDENCE_HISTORY_OUTCOME?.originalForKzkReceipt?.(receipt);}catch{return '';}
  if(!o||receipt.href!=='#/izvori?source='+o.sourceId||typeof o.originalUrl!=='string'||
     !/^https:\/\/kzk\.gov\.rs\/kzk\/wp-content\/uploads\/[A-Za-z0-9_%./-]+\.pdf$/.test(o.originalUrl)||
     !Array.isArray(o.pages)||!o.pages.length||new Set(o.pages).size!==o.pages.length||
     !o.pages.every(page=>Number.isSafeInteger(page)&&page>0))return '';
  return '<details class="kzk-compare-original"><summary>Прегледане стране оригинала · '+escape(receipt.label)+'</summary>'+
   '<small id="'+id+'-new">Линкови ка PDF-у КЗК отварају се у новој картици.</small>'+
   '<ul class="evidence-chain-source-list">'+o.pages.map(page=>'<li><a href="'+escape(o.originalUrl)+'#page='+page+
    '" target="_blank" rel="noopener noreferrer" aria-describedby="'+id+'-new">Физичка страна PDF-а '+page+'</a></li>').join('')+'</ul></details>';
 }
 function render(model){
  if(model?.scope!==scope||model.automaticGraphFacts!==0||!Array.isArray(model.columns)||
     model.columns.length!==columns.length)return hold;
  const seen=new Set();
  const cards=[];
  const keys=new Set();
  for(const [i,col] of model.columns.entries()){
   const key=col?.id;
   if(!columns.includes(key)||keys.has(key)||!text(col.title)||!Array.isArray(col.steps)||col.steps.length!==4)return hold;
   keys.add(key);
   const expected=key===columns[0]?['verified','verified','verified','next']:['verified','verified','open','next'];
   let priorDate='';
   const steps=[];
   for(const [j,s] of col.steps.entries()){
    if(!s||s.state!==expected[j]||!text(s.label)||!text(s.limit)||!Array.isArray(s.sources))return hold;
    let date='', sources='';
    if(s.state==='verified'){
     if(s.dateKind!=='native-act-date'||!nativeDate(s.date)||s.date<=priorDate||s.sources.length!==1)return hold;
     priorDate=s.date;
     date='<p class="kzk-compare-date"><time datetime="'+s.date+'">'+s.date.slice(8)+'.'+s.date.slice(5,7)+'.'+s.date.slice(0,4)+'.</time> · датум на документу</p>';
     const r=s.sources[0];
     if(!r||typeof r.href!=='string'||!validRoute.test(r.href)||seen.has(r.href)||!text(r.label)||!text(r.locator))return hold;
     seen.add(r.href);
     const id='kzk-comparison-locator-'+i+'-'+j;
     sources='<ul class="evidence-chain-source-list"><li><a href="'+escape(r.href)+'" aria-describedby="'+id+'">'+escape(r.label)+'</a><small id="'+id+'">'+escape(r.locator)+'</small></li></ul>'+originalLinks(r,id);
    } else if(s.sources.length||s.date!=null||s.dateKind!=null)return hold;
    steps.push('<li data-chain-state="'+s.state+'"><h5>'+escape(s.label)+'</h5>'+date+
      '<span class="evidence-chain-status">'+status[s.state]+'</span><p>'+escape(s.limit)+'</p>'+sources+'</li>');
   }
   cards.push('<article class="evidence-chain-card"><h4>'+escape(col.title)+'</h4><ol class="evidence-chain-walk">'+steps.join('')+'</ol></article>');
  }
  return '<section class="kzk-compare" aria-label="Упоредна хронологија КЗК">'+heading+
   '<p>Два засебна поступка. Свака колона има свој редослед: положај картице не значи да су кораци упоредиви нити да су поступци повезани.</p>'+
   '<p>Датуми су са докумената, не датуми објављивања, ступања на снагу или спровођења.</p>'+
   '<div class="evidence-chain-grid kzk-compare-columns">'+cards.join('')+'</div></section>';
 }
 w.DOSIJE_KZK_DOCUMENT_COMPARISON=Object.freeze({render});
})(typeof window==='undefined'?globalThis:window);
