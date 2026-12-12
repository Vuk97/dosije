/* Compact entry for the same scoped Corpus Atlas. */
((w)=>{
'use strict';
const host=w.document.getElementById('corpus-atlas-compact');if(!host)return;
const loader=w.DOSIJE_CORPUS_ATLAS_LOADER;
const status=text=>{host.innerHTML='<p role="status">'+text+'</p>';};
const no='Мапа није доступна за овај избор. Ово не значи да записа нема.';
if(!loader){status(no);return;}
const effective=()=>w.location.search?'':w.location.hash||loader.route;
let generation=0,dispose;
function render(focusId=null){
 const turn=++generation;
 if(dispose){dispose();dispose=null;}
 const hash=effective();
 if(!loader.parse(hash)){status(no);return;}
 status('Учитава се мапа јавног корпуса.');
 loader.load().then(data=>{
  if(turn!==generation||hash!==effective())return;
  try{
   dispose=w.DOSIJE_CORPUS_ATLAS.mount(host,{data,compact:true,readHash:effective,navigate:h=>{
    if(loader.parse(h))w.location.hash=h;
   }});
   if(typeof dispose!=='function'){dispose=null;status(no);}
   else if(focusId)w.DOSIJE_CORPUS_ATLAS.focusCoverageHeading(host,focusId);
  }catch{status(no);}
 }).catch(()=>{if(turn===generation&&hash===effective())status(no);});
}
w.addEventListener('hashchange',event=>render(w.DOSIJE_CORPUS_ATLAS?.takeCoverageFocus?.(event,w.location.href)));render();
})(window);
