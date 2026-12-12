// Route and presentation only: availability comes from owner selectors, never route input.
((w)=>{
 'use strict';
 const root='#/istrazivanje?view=evidence-outcomes';
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const modes=Object.freeze({all:'Сви изабрани ланци',open:'Неутврђени исходи',next:'Следећи документ',roles:'По врсти документа'});
 // Deliberate released-roster lookup only; the owner still decides all visibility.
 const members=Object.freeze({
  B92:['court','s-245f6e3ce','source-3e32632b01a50618f54c'],
  DRI:['audit','source-e4523545da96c579c2b2','source-b96c8a3c5a33ab7384e0'],
  AERS:['regulatory','source-e2e2f47278a0b29f26ba','source-e0f36702ef27e0e76fcb'],
  EXPO_JN49:['procurement','source-c78aa644990b05deb0a8','source-736a1ceb0ed78e2c7b2e'],
  NS_PERMIT_AMENDMENT:['permit','source-a10b82db1f3d72396346','source-279c96e869c6ad8291fd'],
  JADAR_ACCESS_RECOMMENDATION:['access','source-45914b1a34dd9b7237f6'],
  TIRSOVA_FINANCING_ADOPTION:['financing','source-eaaee6a53c83468134ab','source-581c506d0c13fc8a75b5','source-4a92b4249c15d1848e6e'],
  VRSAC_SALE_CANCELLATION:['sale','source-217c7e408a4ded018ff2','source-03e62e4c29d550f97694'],
  'kzk-telekom-2014-2017':['regulatory','source-d07b97efb37e447083a1','source-72058d26fed0a2bd8e00','source-7f9e0a0bb8cf655ad497'],
  'kzk-roaming-winwin-conditional-approval':['regulatory','source-7e27b9b35c3663eecd12','source-6eae679e95aedb2f20d6']
 });
 const exactReady=chain=>Array.isArray(chain?.steps)&&chain.steps.length>0&&!chain.steps.some(s=>s?.state==='held')&&
   chain.steps.some(s=>['verified','reported'].includes(s?.state)&&Array.isArray(s.sources)&&s.sources.length);
 function sourceReturn({sourceId,sources,resolve}={}){
  if(typeof sourceId!=='string'||typeof resolve!=='function'||!Array.isArray(sources))return '';
  const matches=Object.entries(members).filter(([id,[scope,...ids]])=>ids.includes(sourceId));
  if(matches.length!==1)return ''; // No owner work on unrelated source routes.
  const [[chainId,[scope]]]=matches;
  const rows=sources.filter(s=>s?.id===sourceId);
  if(rows.length!==1||typeof rows[0].url!=='string'||!rows[0].url||
      sources.filter(s=>s?.url===rows[0].url).length!==1)return '';
  try{
   const model=resolve(),selection={mode:'roles',scope,role:'all'};
   if(model?.automaticGraphFacts!==0||!Array.isArray(model.chains))return '';
   const expected='#/izvori?source='+encodeURIComponent(sourceId);
   const actual=model.chains.filter(c=>exactReady(c)&&c.steps.some(s=>['verified','reported'].includes(s.state)&&s.sources?.some(v=>v.href===expected)));
   const admitted=w.DOSIJE_EVIDENCE_QUERY?.select?.(model,selection)?.chains;
   if(actual.length!==1||actual[0].id!==chainId||admitted?.filter(c=>c.id===chainId&&exactReady(c)).length!==1)return '';
   const target=root+'&filter=roles&scope='+encodeURIComponent(scope)+'&role=all&chain='+encodeURIComponent(chainId);
   return '<a class="text-link" href="'+esc(target)+'">Отвори доказни ланац за овај извор</a> ';
  }catch{return '';}
 }
 const exactPair=Object.freeze(['kzk-telekom-2014-2017','kzk-roaming-winwin-conditional-approval']);
 const compareRoute=(left,right)=>root+'&amp;filter=compare&amp;scope=regulatory&amp;left='+encodeURIComponent(left)+'&amp;right='+encodeURIComponent(right);
 function compareModel(model,selection){
  try{return w.DOSIJE_KZK_COMPARISON?.select?.(model,selection)||null;}catch{return null;}
 }
 function parse(params){
  if(params.getAll('filter').includes('compare')){
   const pair=w.DOSIJE_KZK_COMPARISON?.parse?.(params);
   return pair?{...pair,mode:'compare'}:null;
  }
  if(params.getAll('view').length!==1||params.get('view')!=='evidence-outcomes')return null;
  const mm=params.getAll('filter'),ss=params.getAll('scope'),rr=params.getAll('role'),ff=params.getAll('chain');
  if(mm.length>1||ss.length>1||rr.length>1||ff.length>1||params.size!==1+mm.length+ss.length+rr.length+ff.length)return null;
  const mode=mm[0]??'all',scope=ss[0]??'all',role=rr[0]??'all';
  if(!Object.hasOwn(modes,mode)||mm[0]==='all'||mode!=='roles'&&(ss.length||rr.length))return null;
  if(mode==='roles'&&(!Object.hasOwn(w.DOSIJE_EVIDENCE_QUERY?.scopes||{},scope)||!Object.hasOwn(w.DOSIJE_EVIDENCE_QUERY?.roles||{},role)))return null;
  if(ff.length&&!(mode==='roles'&&ss.length===1&&rr[0]==='all'&&Object.hasOwn(members,ff[0])&&members[ff[0]][0]===scope))return null;
  return ff.length?{mode,scope,role,chain:ff[0]}:{mode,scope,role};
 }
 function render(model,selection){
  if(selection.mode==='compare'){
   const painter=w.DOSIJE_KZK_DOCUMENT_COMPARISON?.render;
   if(typeof painter!=='function')return '';
   const found=compareModel(model,selection);
   const back=root+'&amp;filter=roles&amp;scope=regulatory&amp;role=official_outcome_or_status';
   const controls='<nav class="proof-chain__filters" aria-label="Поређење поступака"><a data-evidence-compare-action="back" href="'+back+'">Назад на документе КЗК и друге регулаторне одлуке</a>'+
     (found?'<a data-evidence-compare-action="swap" href="'+compareRoute(selection.right,selection.left)+'">Замени редослед колона</a>':'')+'</nav>';
   return '<section data-evidence-workbench>'+controls+painter(found)+'</section>';
  }
  const q=w.DOSIJE_EVIDENCE_QUERY, paint=w.DOSIJE_EVIDENCE_CHAIN_SCENE?.render;
  let result=q?.select?.(model,selection);
  if(!result||typeof paint!=='function')return '';
  if(selection.chain){
   const focused=result.chains.filter(c=>c.id===selection.chain&&exactReady(c));
   if(focused.length!==1)return '<p role="status">Тачан доказни ланац није доступан. Избор није проширен.</p>';
   result={...result,chains:focused,requests:(result.requests||[]).filter(r=>r.chainId===selection.chain)};
  }
  const {mode,scope,role}=selection;
  const href=(m,s,r)=>root+(m==='all'?'':'&amp;filter='+encodeURIComponent(m))+(m==='roles'&&s!==undefined?'&amp;scope='+encodeURIComponent(s)+'&amp;role='+encodeURIComponent(r):'');
  const links=(list,current,to)=>Object.entries(list).map(([key,label])=>'<a href="'+to(key)+'"'+(key===current?' aria-current="page"':'')+'>'+esc(label)+'</a>').join(' ');
  const nav=(label,items,marker='')=>'<nav class="proof-chain__filters" aria-label="'+label+'"'+marker+'>'+items+'</nav>';
  const top=nav('Приказ доказних ланаца',links(modes,mode,m=>href(m)));
  const choices=mode==='roles'?nav('Област',links(q.scopes,scope,s=>href(mode,s,role)),' data-evidence-role-filter="scope"')+
   nav('Врста траженог документа',links(q.roles,role,r=>href(mode,scope,r)),' data-evidence-role-filter="role"'):'';
  const requests=result.requests?.length?'<h3>Документи за следећу проверу</h3><ul>'+result.requests.map(r=>'<li>'+esc(r.label)+' · '+esc(result.chains.find(c=>c.id===r.chainId)?.title??'')+'</li>').join('')+'</ul>':'';
  const content=result.chains.length?paint({...model,chains:result.chains},undefined,'summaries'):'<p>Нема приказивих ланаца у овом избору. Ово није доказ да документ не постоји.</p>';
  if(!content)return '';
  let compareEntry='';
  if(mode==='roles'&&scope==='regulatory'&&['all','official_outcome_or_status'].includes(role)&&!selection.chain&&
     typeof w.DOSIJE_KZK_DOCUMENT_COMPARISON?.render==='function'&&compareModel(model,{scope:'regulatory',left:exactPair[0],right:exactPair[1]}))
    compareEntry='<p><a class="text-link" data-evidence-compare-action="entry" href="'+compareRoute(...exactPair)+'">Упореди хронологије два поступка КЗК</a></p>';
  return '<section aria-label="Радни сто доказних ланаца" data-evidence-workbench><p>Изабрани документарни ланци, не преглед целе базе. Следећи документ је захтев за проверу, не налаз о исходу.</p>'+
   top+choices+'<p role="status"'+(mode==='roles'&&scope==='regulatory'&&role==='official_outcome_or_status'?' data-evidence-compare-return tabindex="-1"':'')+'>Приказано: '+result.chains.length+' од '+result.total+
   (mode==='roles'?' · Захтеви за проверу: '+(result.requests?.length??0)+' · Неразрешени у овој области: '+(result.held??0):'')+'</p>'+compareEntry+requests+content+'</section>';
 }
 w.DOSIJE_ROLE_WORKBENCH=Object.freeze({parse,render,sourceReturn});
})(typeof window==='undefined'?globalThis:window);
