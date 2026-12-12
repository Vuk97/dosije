(function(root){
'use strict';
function create(profiles){
 if(!Array.isArray(profiles)||!profiles.length)throw new TypeError('Missing profiles');
 const catalogue=new Map(), domains=new Set(['all']), families=new Set(['all']);
 const safe=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(s);
 for(const row of profiles){
  if(!safe(row?.id)||!safe(row.domain)||row.domain==='all'||catalogue.has(row.id)||!Array.isArray(row.requests))throw new TypeError('Invalid profile');
  const kinds=new Set();
  for(const r of row.requests){
   if(!safe(r?.kind)||!safe(r.family)||r.family==='all'||typeof r.label!=='string'||!r.label.trim()||kinds.has(r.kind))throw new TypeError('Invalid request');
   kinds.add(r.kind); families.add(r.family);
  }
  const stages=row.stages;
  if(stages!==undefined&&(!Array.isArray(stages)||stages.length!==4||
    !stages.slice(0,2).every(x=>['verified','reported'].includes(x))||
    !['verified','open'].includes(stages[2])||stages[3]!=='next'))throw new TypeError('Invalid exact stage policy');
  domains.add(row.domain);
  catalogue.set(row.id,{domain:row.domain,stages:stages?.slice(),requests:row.requests.map(({kind,family,label})=>({kind,family,label}))});
 }
 function parse(input){
  if(typeof input!=='string'||input.startsWith('#'))return null;
  const p=new URLSearchParams(input), allowed=new Set(['view','filter','scope','role']);
  if([...p.keys()].some(k=>!allowed.has(k)||p.getAll(k).length!==1)||
     p.get('view')!=='evidence-outcomes'||p.get('filter')!=='roles')return null;
  const scope=p.get('scope')??'all',role=p.get('role')??'all';
  return domains.has(scope)&&families.has(role)?{scope,role}:null;
 }
 function select(model,{mode='roles',scope='all',role='all'}={}){
  if(model?.automaticGraphFacts!==0||!Array.isArray(model.chains)||model.chains.length!==catalogue.size||
     !domains.has(scope)||!families.has(role)||!['all','open','next','roles'].includes(mode)||
      (mode!=='roles'&&(scope!=='all'||role!=='all')))return null;
  const seen=new Set(),rows=[],requests=[];let held=0;
  for(const chain of model.chains){
   const approved=catalogue.get(chain?.id),steps=chain?.steps;
   if(!approved||seen.has(chain.id)||!Array.isArray(steps)||steps.length!==4||
      steps.some(s=>!s||!Array.isArray(s.sources)))return null;
   seen.add(chain.id);
   const isHeld=steps.slice(0,3).some(x=>x.state==='held');
   if(isHeld){
    if(!steps.slice(0,3).every(x=>x.state==='held'&&x.sources.length===0)||
       !['held','next'].includes(steps[3].state)||steps[3].sources.length)return null;
   }else if(!steps.slice(0,2).every(x=>['verified','reported'].includes(x.state)&&x.sources.length)||
      !['verified','open'].includes(steps[2].state)||(steps[2].state==='open')!==(steps[2].sources.length===0)||
      steps[3].state!=='next'||steps[3].sources.length)return null;
   if(approved.stages&&(isHeld?!steps.every(x=>x.state==='held'):!steps.every((x,i)=>x.state===approved.stages[i])))return null;
   if(mode!=='roles'){
    if(mode==='all'||(mode==='open'?steps[2].state==='open':!isHeld))rows.push(chain);
    if(isHeld)held++;
    continue;
   }
   if(scope!=='all'&&approved.domain!==scope)continue;
   const relevant=approved.requests.filter(x=>role==='all'||x.family===role);
   if(!relevant.length)continue;
   if(isHeld){held++;continue;}
   rows.push(chain);
   requests.push(...relevant.map(x=>({chainId:chain.id,...x})));
  }
  return {scope,role,total:model.chains.length,chains:rows,requests,held,automaticGraphFacts:0};
 }
 return Object.freeze({parse,select});
}
const scopes=Object.freeze({all:'Све области',court:'Судски надзор',audit:'Јавна ревизија',regulatory:'Регулаторне одлуке',procurement:'Јавне набавке',permit:'Грађевинске дозволе',access:'Приступ документима',financing:'Споразуми о финансирању',sale:'Приватизација и надметање'});
const roles=Object.freeze({all:'Све врсте',official_outcome_or_status:'Службени исход или садашњи статус',execution_or_acceptance:'Спровођење, извршење или преглед',signed_original:'Потписани оригинал',payment_record:'Доказ исплате',drawdown_record:'Запис о повлачењу средстава'});
const profiles=[
 ['B92','court',[['domestic_outcome_act','official_outcome_or_status','Тачан акт домаћег поступка'],['measure_execution_record','execution_or_acceptance','Запис о спровођењу конкретне мере']]],
 ['DRI','audit',[['recommendation_execution_record','execution_or_acceptance','Запис о спровођењу тачно наведене препоруке']]],
 ['AERS','regulatory',[['current_registry_record','official_outcome_or_status','Запис надлежног регистра о промени или садашњем стању']]],
 ['EXPO_JN49','procurement',[['signed_original','signed_original','Потписани оквирни и појединачни уговори'],['contract_execution_record','execution_or_acceptance','Документ о извршењу који наводи тачан уговор'],['contract_payment_record','payment_record','Доказ исплате који наводи тачан уговор']]],
 ['NS_PERMIT_AMENDMENT','permit',[['as_built_record','execution_or_acceptance','Документација о изведеним радовима за тачан надвожњак'],['acceptance_record','execution_or_acceptance','Записник о прегледу за тачан надвожњак']]],
 ['JADAR_ACCESS_RECOMMENDATION','access',[['commission_opinion_on_november_recommendation','official_outcome_or_status','Мишљење Комисије које се позива на новембарску препоруку'],['record_of_approved_access','execution_or_acceptance','Запис о стварно одобреном приступу пријави и пратећим документима']]],
 ['TIRSOVA_FINANCING_ADOPTION','financing',[['arrangement_drawdown_record','drawdown_record','Запис о повлачењу средстава по тачном споразуму'],['arrangement_payment_record','payment_record','Запис о исплати по тачном споразуму']]],
 ['VRSAC_SALE_CANCELLATION','sale',[['signed_sale_cancellation_act','signed_original','Потписана одлука о поништењу 10-2725/13-115/01 за Р-260713-3438']]],
 ['kzk-telekom-2014-2017','regulatory',[['judicial_status_of_discontinuation','official_outcome_or_status','Судски акт који изричито упућује на закључак 5/0-02-62/2017-3']],['verified','verified','verified','next']],
 ['kzk-roaming-winwin-conditional-approval','regulatory',[['record_of_divestiture_measures','execution_or_acceptance','Запис о спровођењу мера дезинвестирања из одлуке 6/0-03-600/2019-162'],['judicial_status_of_conditional_approval','official_outcome_or_status','Судски акт који изричито упућује на одлуку 6/0-03-600/2019-162']],['verified','verified','open','next']]
].map(([id,domain,requests,stages])=>({id,domain,stages,requests:requests.map(([kind,family,label])=>({kind,family,label}))}));
const api=Object.freeze({...create(profiles),scopes,roles,create});
if(typeof module==='object'&&module.exports)module.exports=api;else root.DOSIJE_EVIDENCE_QUERY=api;
})(typeof window==='undefined'?globalThis:window);
