(function(root){
'use strict';
const role='official_outcome_or_status', scope='regulatory';
const pins=new Map([
 ['kzk-telekom-2014-2017',[
  ['source-d07b97efb37e447083a1','5/0-02-50/2014-33','2014-09-04'],
  ['source-72058d26fed0a2bd8e00','5/0-02-50/2014-38','2014-11-14'],
  ['source-7f9e0a0bb8cf655ad497','5/0-02-62/2017-3','2017-02-27']
 ]],
 ['kzk-roaming-winwin-conditional-approval',[
  ['source-7e27b9b35c3663eecd12','6/0-03-600/2019-1','2019-07-02'],
  ['source-6eae679e95aedb2f20d6','6/0-03-600/2019-162','2019-10-17']
 ]]
]);
const isPair=x=>x?.scope===scope&&pins.has(x.left)&&pins.has(x.right)&&x.left!==x.right;
const keys=['view','filter','scope','left','right'];
function parse(params){
 if(!(params instanceof URLSearchParams)||params.size!==keys.length||keys.some(k=>params.getAll(k).length!==1)||
  params.get('view')!=='evidence-outcomes'||params.get('filter')!=='compare')return null;
 const selection={scope:params.get('scope'),left:params.get('left'),right:params.get('right')};
 return isPair(selection)?selection:null;
}
const safeText=x=>typeof x==='string'&&x.trim().length>0;
function select(model,selection,query=root.DOSIJE_EVIDENCE_QUERY){
 if(!isPair(selection)||model?.automaticGraphFacts!==0||!Array.isArray(model.chains)||model.chains.length!==10)return null;
 let admitted;
 try{admitted=query?.select?.(model,{mode:'roles',scope,role});}catch{return null;}
 if(!Array.isArray(admitted?.chains)||!Array.isArray(admitted?.requests))return null;
 const columns=[];
 for(const id of [selection.left,selection.right]){
  const found=model.chains.filter(c=>c?.id===id), matching=admitted.chains.filter(c=>c?.id===id);
  if(found.length!==1||matching.length!==1||matching[0]!==found[0]||!admitted.requests.some(r=>r.chainId===id))return null;
  const chain=found[0], dates=pins.get(id);
  if(!safeText(chain.title)||!Array.isArray(chain.steps)||chain.steps.length!==4)return null;
  const steps=[];
  for(const [i,step] of chain.steps.entries()){
   if(!safeText(step?.label)||!safeText(step.limit)||!Array.isArray(step.sources))return null;
   const pin=dates[i];
   if(pin){
    const [sid,act,date]=pin, expected='#/izvori?source='+encodeURIComponent(sid);
    const receipt=step.sources[0];
    if(step.state!=='verified'||step.sources.length!==1||receipt?.href!==expected||receipt.label!==act||!safeText(receipt.locator))return null;
    steps.push({label:step.label,limit:step.limit,state:step.state,date,dateKind:'native-act-date',sources:step.sources});
   }else{
    if(step.sources.length!==0||step.state!==(i===3?'next':'open'))return null;
    steps.push({label:step.label,limit:step.limit,state:step.state,sources:[]});
   }
  }
  columns.push({id,title:chain.title,steps});
 }
 return {scope:'kzk-document-comparison',role,columns,automaticGraphFacts:0};
}
const api=Object.freeze({parse,select});
if(typeof module==='object'&&module.exports)module.exports=api;else root.DOSIJE_KZK_COMPARISON=api;
})(typeof window==='undefined'?globalThis:window);
