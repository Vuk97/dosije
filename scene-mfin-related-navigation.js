// Publisher navigation between exact catalogue records, never a legal relationship.
((w)=>{
 'use strict';
 const pins=[{"id":"source-25c815fd06db7d2b469b","url":"https://www.mfin.gov.rs/sr/propisi-1/uredba-o-pravilima-za-postavljanje-i-uklanjanje-paviljona-za-uesnike-1","title":"Ministarstvo finansija: kataloški zapis o uredbi o postavljanju i uklanjanju paviljona za učesnike (Službeni glasnik RS 45/2026)","publisher":"Ministarstvo finansija Republike Srbije","kind":"document"},{"id":"source-50835c3988d964697f8d","url":"https://www.mfin.gov.rs/sr/propisi-1/uredba-o-uslovima-nainu-i-postupku-za-korienje-odnosno-putanje-u-rad-objekata-u-vezi-sa-realizacijom-meunarodne-specijalizovane-izlobe-expo-belgrade-2027-i-o-sadrini-izvetaja-komisije-za-tehniki-pregled-1","title":"Ministarstvo finansija: kataloški zapis o uredbi o korišćenju i puštanju u rad objekata EXPO 2027 i sadržini izveštaja o tehničkom pregledu (Službeni glasnik RS 45/2026)","publisher":"Ministarstvo finansija Republike Srbije","kind":"document"}];
 const aliasKey=value=>{
  try{
   if(typeof value!=='string')return '';
   const u=new URL(value),host=u.hostname.toLowerCase().replace(/\.+$/,'').replace(/^www\./,'');
   if(!['https:','http:'].includes(u.protocol)||host!=='mfin.gov.rs')return '';
   return decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/,'');
  }catch{return '';}
 };
 const keys=pins.map(x=>aliasKey(x.url));
 const projections=pins.map((pin,i)=>Object.freeze({kind:'PUBLISHER_RELATED_NAVIGATION',sourceId:pin.id,targetId:pins[1-i].id,observedOn:'2026-11-16',automaticGraphFacts:0}));
 function select({sourceId,sources}={}){
  try{
   const at=pins.findIndex(x=>x.id===sourceId);if(at<0||!Array.isArray(sources))return null;
   const seen=[false,false];
   for(const row of sources){
    if(!row)continue;
    const key=aliasKey(row.url);
    for(let i=0;i<2;i++){
     const pin=pins[i];
     if(row.id!==pin.id&&key!==keys[i])continue;
     if(seen[i]||!Object.keys(pin).every(k=>Object.hasOwn(row,k)&&row[k]===pin[k]))return null;
     seen[i]=true;
    }
   }
   return seen.every(Boolean)?projections[at]:null;
  }catch{return null;}
 }
 function render(input){
  const p=select(input);if(!p)return '';
  const label=p.targetId===pins[0].id?'Правила за постављање и уклањање павиљона за учеснике':'Услови и поступак за коришћење и пуштање у рад објеката EXPO 2027';
  return '<section aria-label="Сличне теме на сајту Министарства" data-mfin-related-navigation><h2>Сличне теме на сајту Министарства</h2>'+
   '<p>На страници Министарства финансија, у рубрици „Сличне теме“, 16. новембра 2026. затекли смо везу ка засебном каталошком запису: <a href="#/izvori?source='+p.targetId+'">'+label+'</a>.</p>'+
   '<p>Ово је навигација издавача, а не цитат из прописа. Не потврђује да су акти исти, да је обављен технички преглед, нити да је утврђено важење или правно дејство.</p></section>';
 }
 w.DOSIJE_MFIN_RELATED_NAVIGATION=Object.freeze({select,render});
})(typeof window!=='undefined'?window:globalThis);
