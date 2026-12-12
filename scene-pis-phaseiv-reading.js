// Exact same-topic editorial navigation, not a citation or a version comparison.
((w)=>{
 'use strict';
 const [draft,adopted]=[{"id":"source-723f482261acf5fdeb8f","url":"https://mgsi.gov.rs/sites/default/files/Nacrt%20PPPPN%20Nacionalni%20fudbalski%20stadion.pdf","title":"Nacrt prostornog plana područja posebne namene Nacionalnog fudbalskog stadiona (2021)","publisher":"Ministarstvo građevinarstva, saobraćaja i infrastrukture","kind":"document"},{"id":"source-6111a81b151fe4a2ec92","url":"https://slgl.pravno-informacioni-sistem.rs/api/Prins/viewdoc?actId=1039261&doctype=slgl&uuid=619248f5-495b-4f95-95bb-2799cc3e3d91","title":"Vlada Republike Srbije: uredba o prostornom planu područja posebne namene Nacionalnog fudbalskog stadiona, IV faza (05 broj 110-7203/2025-1)","publisher":"Vlada Republike Srbije","kind":"document"}];
 const actId='1039261',uuid='619248f5-495b-4f95-95bb-2799cc3e3d91';
 const parse=value=>{
  try{
   if(typeof value!=='string')return null;
   const u=new URL(value);
   if(!['https:','http:'].includes(u.protocol))return null;
   return {host:u.hostname.toLowerCase().replace(/\.+$/,'').replace(/^www\./,''),path:decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/,''),query:u.searchParams};
  }catch{return null;}
 };
 const a=parse(adopted.url),d=parse(draft.url);
 const at=(r,p)=>r&&r.host===p.host&&r.path===p.path;
 const possibleAdopted=r=>at(r,a)&&
  r.query.getAll('actId').includes(actId)&&r.query.getAll('uuid').some(v=>v.toLowerCase()===uuid);
 const projection=Object.freeze({kind:'EDITORIAL_CONTEXT_DISTINCT_PLANNING_INSTRUMENT',sourceId:draft.id,targetId:adopted.id,sourceRole:'DRAFT_PLAN',targetRole:'ADOPTED_GOVERNMENT_INSTRUMENT',targetArticle:1,targetPhase:'IV',automaticGraphFacts:0});
 const exact=(row,pin)=>Object.keys(pin).every(k=>Object.hasOwn(row,k)&&row[k]===pin[k]);
 function select({sourceId,sources}={}){
  try{
   if(sourceId!==draft.id||!Array.isArray(sources))return null;
   let draftFound=false,adoptedFound=false;
   for(const row of sources){
    if(!row)continue;
    const u=parse(row.url);
    if(row.id===draft.id||at(u,d)){
     if(draftFound||!exact(row,draft))return null;
     draftFound=true;
    }
    if(row.id===adopted.id||possibleAdopted(u)){
     if(adoptedFound||!exact(row,adopted))return null;
     adoptedFound=true;
    }
   }
   return draftFound&&adoptedFound?projection:null;
  }catch{return null;}
 }
 function render(input){
  const p=select(input);if(!p)return '';
  return '<section aria-label="Нацрт и засебан акт о IV фази" data-pis-phaseiv-editorial-reading><h2>Нацрт и засебан акт о IV фази</h2>'+
   '<p>Овај запис је нацрт плана из 2021. За читање о истој теми: <a href="#/izvori?source='+p.targetId+'">Засебна усвојена уредба Владе, 05 број 110-7203/2025-1</a>. Члан '+p.targetArticle+' те уредбе односи се на IV фазу плана Националног фудбалског стадиона.</p>'+
   '<p>Ово је уредничка упутница, не цитат из нацрта. Овде није утврђено да је уредба верзија или замена овог нацрта, нити да имају исти катастарски обухват. Не доноси се закључак о важењу или правном дејству уредбе.</p></section>';
 }

 const law={id:'source-6c409f850c5e5b79cec2',url:'https://www.parlament.gov.rs/upload/archive/files/cir/pdf/zakoni/13_saziv/1948-23.pdf',title:'EXPO: izvorni posebni zakon iz 2023.',publisher:'Narodna skupština Republike Srbije',kind:'document',note:'Istorijski izvorni tekst, ne prečišćen prikaz nakon izmena 2025.'};
 function selectCitedLaw({sourceId,sources,context}={}){
  try {
   if(sourceId!==adopted.id||!Array.isArray(sources)||!Array.isArray(context?.records))return null;
   const origin=sources.filter(r=>r&&(r.id===adopted.id||possibleAdopted(parse(r.url))));
   if(origin.length!==1||!exact(origin[0],adopted))return null;
   const lp=parse(law.url),targets=sources.filter(r=>r&&(r.id===law.id||at(parse(r.url),lp)));
   if(targets.length!==1||!exact(targets[0],law))return null;
   const result=w.DOSIJE_SOURCE_REVIEWS?.selectForSource?.({sourceId:law.id,sources,context});
   if(result?.automaticGraphFacts!==0||result.unresolvedCount!==0||result.records?.length!==1)return null;
   const record=result.records[0];
   if(record.sourceId!==law.id||record.sourceUrl!==law.url||record.sourceType!=='adopted-law'||record.title!==law.title||record.author!==law.publisher||record.sourceDate!==null||record.dateKind!==null||record.automaticGraphFacts!==0||record.canonicalProcessedArticles!==0)return null;
   return {kind:'PLAN_ATTACHMENT_CITES_HISTORICAL_LAW',sourceId:adopted.id,targetId:law.id,locator:'Приложени план, Уводне напомене',gazetteReference:'92/23',automaticGraphFacts:0};
  }catch{return null;}
 }
 function renderCitedLaw(input){
  const r=selectCitedLaw(input);if(!r)return '';
  return '<section aria-label="Закон наведен у приложеном плану" data-pis-phaseiv-cited-law><h2>Закон наведен у приложеном плану</h2><p>Уводне напомене плана приложеног уредби о IV фази наводе посебни закон за EXPO BELGRADE 2027 (Службени гласник РС, 92/23). <a href="#/izvori?source='+r.targetId+'">Отвори запис историјског текста закона у архиви Народне скупштине</a>.</p><p>Ово је уредничка веза на основу навода у приложеном плану, не изворни хиперлинк. Скупштински текст није овде представљен као факсимил гласника или важећи пречишћени текст. Веза не потврђује усаглашеност плана, садашњу применљивост одредаба или исход конкретног поступка.</p></section>';
 }

 function selectPlanRelationship({sourceId,sources}={}){
  try {
   if(sourceId!==adopted.id||!Array.isArray(sources))return null;
   const hits=sources.filter(r=>r&&(r.id===adopted.id||possibleAdopted(parse(r.url))));
   if(hits.length!==1||!exact(hits[0],adopted)||hits[0].note!=='Tekst uredbe dostupan je u Pravno-informacionom sistemu Republike Srbije. Uz broj akta naveden je 3. jul 2025. Ovim zapisom nisu utvrđeni datum objave, stupanje na snagu niti važenje uredbe.')return null;
   return {kind:'ATTRIBUTED_PLAN_SECTION_RELATIONSHIP_NOTE',sourceId:adopted.id,locator:'Приложени план, одељак 3: Однос према постојећој планској документацији',automaticGraphFacts:0};
  }catch{return null;}
 }
 function renderPlanRelationship(input){
  const r=selectPlanRelationship(input);if(!r)return '';
  return '<section aria-label="Однос према ранијим фазама у тексту плана" data-pis-phaseiv-section3><h2>Однос према ранијим фазама у тексту плана</h2><p>Извор: '+r.locator+'.</p><p>Текст везује измене и допуне ранијих планова за ступање IV фазе на снагу и за границе њеног обухвата. За III фазу наводи одређене делове текста и графике: саобраћај, инфраструктуру, водне и зелене површине, комплекс EXPO, спортске садржаје, школу и вртић. Предвиђа примену у делу који није у супротности са IV фазом и допуну текста новим условима ималаца јавних овлашћења.</p><p>Ово је ограничен приказ одредбе у приложеном плану, не утврђење данашњег важења, потпуног укидања или непромењеног наставка раније фазе. Нису проверени конкретна примена, карте, својина или дозволе.</p></section>';
 }
 const consultation={"id":"source-bbfd34e8507b4122b11f","url":"https://www.mgsi.gov.rs/cir/dokumenti/javni-uvid-u-nacrt-prostornog-plana-podruchja-posebne-namene-nacionalnog-fudbalskog-0","title":"MGSI: javni uvid u nacrt prostornog plana Nacionalnog stadiona, III faza","publisher":"Ministarstvo građevinarstva, saobraćaja i infrastrukture","kind":"document","note":"Kataloška stranica javnog uvida u nacrt i stratešku procenu uticaja na životnu sredinu. Stranica navodi pet priloga. Ovaj zapis ne potvrđuje datum objave, sadržaj priloga, usvajanje ili važenje plana."};
 const stripLocale=path=>path.replace(/^\/(?:cir|lat|sr)\//,'/');
 const mgsiAt=(r,p)=>r&&p&&r.host==='mgsi.gov.rs'&&p.host===r.host&&stripLocale(r.path)===stripLocale(p.path);
 function selectConsultationContext(input){
  try{
   if(!input||Reflect.ownKeys(input).some(k=>!['sourceId','sources'].includes(k))||!selectPlanRelationship(input))return null;
   const cp=parse(consultation.url),hits=input.sources.filter(r=>r&&(r.id===consultation.id||mgsiAt(parse(r.url),cp)));
   if(hits.length!==1||Reflect.ownKeys(hits[0]).length!==Object.keys(consultation).length||!exact(hits[0],consultation))return null;
   return {kind:'EDITORIAL_SAME_TOPIC_CONSULTATION_CATALOGUE_NOT_CITATION',sourceId:adopted.id,targetId:consultation.id,targetRoute:'#/izvori?source='+consultation.id,targetRole:'DRAFT_PHASE_III_PUBLIC_CONSULTATION_CATALOGUE',directCitationEstablished:false,adoptedPhaseIIIIdentityEstablished:false,automaticGraphFacts:0};
  }catch{return null;}
 }
 function renderConsultationContext(input){
  const r=selectConsultationContext(input);if(!r)return '';
  return '<section data-pis-phaseiv-consultation-context aria-label="Засебан каталог јавног увида у нацрт III фазе"><h2>Засебан каталог јавног увида у нацрт III фазе</h2>'+
   '<p>За читање о истој теми: <a href="'+r.targetRoute+'">Каталошка страница МГСИ о јавном увиду у нацрт III фазе</a>.</p>'+
   '<p>Ово је уредничка тематска упутница, не цитат или изворна хипервеза из плана IV фазе. Каталог нацрта није овде идентификован као усвојени план III фазе наведен у одељку 3. Нису утврђени истоветност прилога, упоредивост карата, катастарски обухват или садашње важење.</p></section>';
 }
 const consultationNotice={"id":"source-dbe9fb638bb8ad9d0821","url":"https://www.mgsi.gov.rs/sites/default/files/oglas_ju_ppppn_nacionalni_fudbalski_stadion_-_treca_faza.pdf","title":"MGSI: oglas o javnom uvidu u nacrt plana Nacionalnog stadiona, III faza","publisher":"Ministarstvo građevinarstva, saobraćaja i infrastrukture","kind":"document","note":"U oglasu je najavljen javni uvid od 19. decembra 2023. do 17. januara 2024. To je najavljeni period, ne datum objave niti potvrda da je postupak završen ili da je plan usvojen."};
 function selectPhaseIIIConsultationNotice(input){
  try{
   if(!input||input.sourceId!==consultation.id||!Array.isArray(input.sources)||Reflect.ownKeys(input).some(k=>!['sourceId','sources'].includes(k)))return null;
   for(const pin of [consultation,consultationNotice]){
    const pp=parse(pin.url),hits=input.sources.filter(r=>r&&(r.id===pin.id||mgsiAt(parse(r.url),pp)));
    if(hits.length!==1||Reflect.ownKeys(hits[0]).length!==Object.keys(pin).length||!exact(hits[0],pin))return null;
   }
   return {kind:'OBSERVED_PUBLISHER_CATALOGUE_LINK_TO_CONSULTATION_NOTICE',sourceId:consultation.id,targetId:consultationNotice.id,targetRoute:'#/izvori?source='+consultationNotice.id,targetRole:'PUBLIC_CONSULTATION_NOTICE_NOT_ADOPTED_PLAN',observedPublisherLink:true,automaticGraphFacts:0};
  }catch{return null;}
 }
 function renderPhaseIIIConsultationNotice(input){
  const r=selectPhaseIIIConsultationNotice(input);if(!r)return '';
  return '<section data-phaseiii-consultation-notice aria-label="Оглас повезан са каталошке странице"><h2>Оглас повезан са каталошке странице</h2>'+
   '<p>Каталошка страница МГСИ садржи линк ка <a href="'+r.targetRoute+'">огласу о јавном увиду у нацрт III фазе</a>.</p>'+
   '<p>Ово је навигација заснована на уоченом линку издавача. Оглас најављује јавни увид; не потврђује његов завршетак, усвајање или важење плана. Овде нису приказани садржај нацрта, карте или други прилози.</p></section>';
 }
 w.DOSIJE_PIS_PHASEIV_READING=Object.freeze({select,render,selectCitedLaw,renderCitedLaw,selectPlanRelationship,renderPlanRelationship,selectConsultationContext,renderConsultationContext,selectPhaseIIIConsultationNotice,renderPhaseIIIConsultationNotice});
})(typeof window!=='undefined'?window:globalThis);
