// Bounded reading guide for two bibliographic entries, not an act or a graph join.
((w)=>{
 'use strict';
 const bulletin=Object.freeze({id:'source-20ef1df9a5901ba7bc46',url:'https://www.uzzpro.gov.rs/doc/biblioteka/BILTENI%202024/bilten%202.doc.pdf',title:'UZZPRO: Informativni bilten, br. 2/2024 (ISSN 2738-0343)',publisher:'Uprava za zajedničke poslove republičkih organa',kind:'document'});
 const ministry=Object.freeze({id:'s-7aa832885',url:'https://www.mfin.gov.rs/sr/propisi-1/uredba-o-pravilima-postupka-nabavke-dobara-usluga-ili-radova-potrebnih-za-realizaciju-meunarodne-specijalizovane-izlobe-expo-belgrade-2027-slubeni-glasnik-rs-br-82024-1',title:'Uredba o pravilima postupka nabavke za EXPO BELGRADE 2027, nezvanično prečišćen tekst'});
 const aliasKey=value=>{
  try{
   if(typeof value!=='string')return '';
   const u=new URL(value),host=u.hostname.toLowerCase().replace(/\.+$/,'').replace(/^www\./,'');
   if(!['https:','http:'].includes(u.protocol)||!['uzzpro.gov.rs','mfin.gov.rs'].includes(host))return '';
   return host+decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/,'');
  }catch{return '';}
 };
 const exact=(sources,pin)=>{
  const key=aliasKey(pin.url);let match=null;
  for(const row of sources){
   if(!row||!(row.id===pin.id||aliasKey(row.url)===key))continue;
   if(match||!Object.keys(pin).every(k=>Object.hasOwn(row,k)&&row[k]===pin[k]))return false;
   match=row;
  }
  return match!==null;
 };
 const projection=Object.freeze({
  kind:'BULLETIN_BIBLIOGRAPHIC_REFERENCES_ONLY',sourceId:bulletin.id,
  section:'Финансије и привреда',
  references:Object.freeze([Object.freeze({topic:'EXPO_PROCUREMENT',gazetteIssue:'8/2024'}),Object.freeze({topic:'NATIONAL_STADIUM_PHASE_III_PLAN',gazetteIssue:'13/2024'})]),
  automaticGraphFacts:0
 });
 const differentEdition=Object.freeze({
  kind:'EDITORIAL_LINK_TO_UNOFFICIAL_CONSOLIDATED_TEXT',sourceId:ministry.id,
  issues:Object.freeze(['8/2024','43/2026'])
 });
 function select({sourceId,sources}={}){
  if(sourceId!==bulletin.id||!Array.isArray(sources))return null;
  try{if(!exact(sources,bulletin))return null;}catch{return null;}
  let link=null;try{if(exact(sources,ministry))link=differentEdition;}catch{}
  return Object.freeze({...projection,editorialLink:link});
 }
 function render(input){
  const p=select(input);if(!p)return '';
  const link=p.editorialLink;
  return '<section aria-label="Библиографске упутнице у Билтену 2/2024" data-uzzpro-bulletin02><h2>Библиографске упутнице у Билтену 2/2024</h2>'+
   '<p>Рубрика <strong>'+p.section+'</strong>: овде су издвојене две засебне упутнице.</p>'+
   '<ul><li>Правила EXPO набавки: Службени гласник РС, бр. '+p.references[0].gazetteIssue+'.</li>'+
   '<li>Просторни план Националног фудбалског стадиона, III фаза: Службени гласник РС, бр. '+p.references[1].gazetteIssue+'.</li></ul>'+
   '<p>Ово су библиографске упутнице, не текстови аката. Ознаке бројева гласника нису датуми објаве.</p>'+
   (link?'<p>Посебна уредничка упутница за набавке: <a href="#/izvori?source='+link.sourceId+'">Незванични пречишћени текст на сајту Министарства финансија (гласник '+link.issues.join(' и ')+')</a>. То није линк из Билтена нити исто издање као у Билтену. Ова веза не потврђује важење.</p>':'')+'</section>';
 }
 function renderMinistryDateNotice({sourceId,sources}={}){
  try{
   if(sourceId!==ministry.id||!Array.isArray(sources)||!exact(sources,ministry))return '';
   return '<section aria-label="Датум на страници Министарства" data-mfin-unofficial-edition-date><h2>Датум на страници Министарства</h2>'+
    '<p>Страница Министарства финансија носи ознаку „Објављено: 6. фебруара 2024.“ При провери 16. новембра 2026. на истој страници наведен је незванични пречишћени текст са ознакама „Службени гласник РС“, бр. 8/2024 и 43/2026.</p>'+
    '<p>Ово је ознака приказана на страници. Не утврђује када је каснија пречишћена верзија постављена, нити датум објаве броја 43/2026 или важење текста.</p></section>';
  }catch{return '';}
 }
 w.DOSIJE_UZZPRO_BULLETIN02=Object.freeze({select,render,renderMinistryDateNotice});
})(typeof window!=='undefined'?window:globalThis);
