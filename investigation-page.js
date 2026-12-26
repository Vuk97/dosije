/* Bridge the investigation workspace into the existing hash-routed Dosije app. */
(function (root) {
  'use strict';
  let cached = null;
  const entry = '#/trag';
  const parts = ['entities','relations','sources','cases'];
  const nativeRecords = Object.freeze({slucaj:'case',osoba:'person',subjekt:'entity'});
  const typeOf = node => node?.kind === 'case' ? 'case' : node?.kind === 'person' ? 'person' : node?.kind ? 'entity' : '';
  function context(data) {
    if (cached?.data===data && cached.revision===data.meta?.revision &&
        parts.every(k=>cached.arrays[k]===data[k] && cached.sizes[k]===data[k]?.length)) return cached;
    const model=root.DOSSIER_INVESTIGATION_MODEL?.create(data,{makeSearchIndex:root.DOSSIER_PUBLIC_SEARCH?.makeSearchIndex});
    if (!model || !root.DosijeTrailNav?.registry) return null;
    const ids={case:[],person:[],entity:[]};
    for (const node of model.identities()){
      const kind=typeOf(node);
      if(kind)ids[kind].push(node.id);
    }
    const index=root.DosijeTrailNav.registry(ids);
    const arrays=Object.fromEntries(parts.map(k=>[k,data[k]]));
    const sizes=Object.fromEntries(parts.map(k=>[k,data[k]?.length]));
    cached={data,revision:data.meta?.revision,arrays,sizes,model,index};
    return cached;
  }
  // Only exact native public record routes, no loose labels or encoded route aliases.
  function nativeStep(index, href) {
    if(typeof href!=='string')return null;
    const match=/^#\/(slucaj|osoba|subjekt)\/([a-z0-9][a-z0-9._-]{0,95})$/i.exec(href);
    if(!match || match[0]!==href)return null;
    const step={kind:nativeRecords[match[1]],id:match[2]};
    return index.href(step)===href?step:null;
  }
  function carry(index, steps, native) {
    const step=nativeStep(index,native), clean=index.normalize(steps);
    if(!step||!clean)return native;
    // A revisited record moves to the end without deleting every later stop.
    const next=[...clean.filter(x=>x.kind!==step.kind||x.id!==step.id),step].slice(-root.DosijeTrailNav.MAX_STEPS);
    const trail=index.encode(next);
    return trail?native+'?'+new URLSearchParams({trag:trail.slice(2)}):native;
  }
  function carried(index, hash) {
    if(typeof hash!=='string'||hash.length>1200)return null;
    const parts=hash.split('?');
    if(parts.length!==2)return null;
    const target=nativeStep(index,parts[0]);
    if(!target)return null;
    const q=new URLSearchParams(parts[1]), v=q.get('trag');
    if(q.size!==1||!v)return null;
    const steps=index.parse('#/'+v), last=steps?.at(-1);
    if(!last||last.kind!==target.kind||last.id!==target.id)return null;
    return steps;
  }
  function decorateDetails(host,data,hash) {
    if(!host?.querySelectorAll||typeof hash!=='string'||!hash.includes('?trag='))return;
    const env=context(data), steps=env&&carried(env.index,hash);
    if(!steps)return;
    for(const anchor of host.querySelectorAll('a[href]')){
      if(anchor.hasAttribute('download')||anchor.target&&anchor.target!=='_self')continue;
      const old=anchor.getAttribute('href');
      const next=carry(env.index,steps,old);
      if(next!==old)anchor.setAttribute('href',next);
    }
  }
  function mount(host,data,{localize}={}) {
    if(!host?.ownerDocument)return null;
    const env=context(data), doc=host.ownerDocument;
    const make=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
    const notify=make('p');notify.setAttribute('role','status');
    if(!env || typeof root.DOSSIER_INVESTIGATION_WORKSPACE?.mount!=='function'){
      notify.textContent='Истраживачки сто није учитан. Освежите страницу.';
      host.replaceChildren(notify);return null;
    }
    const {model,index}=env;
    const trailUI=make('section');
    trailUI.className='investigation-path-controls';
    trailUI.setAttribute('aria-label','Путања истраживања');
    const trailTitle=make('h2','Ваша путања');
    const trail=make('ol');
    const shareLabel=make('label','Линк за ручно копирање');
    const shareInput=make('input');
    shareInput.readOnly=true;shareInput.hidden=true;shareLabel.hidden=true;shareLabel.append(shareInput);
    notify.className='investigation-path-notice';
    const hostUI=make('div');
    const hash=root.location.hash;
    const valid=hash===entry || Boolean(index.parse(hash));
    let steps=index.parse(hash)||[], destroyed=false;
    let briefUI=null;
    if(!valid)notify.textContent='Линк није важећи за тренутно доступне записе. Изаберите нови досије.';
    const paintTrail=()=>{
      trail.replaceChildren();
      for (let i=0;i<steps.length;i++){
        const step=steps[i];
        const node=model.get(step.id)?.node;
        if(!node)continue;
        const li=make('li');
        if(i===steps.length-1){
          const label=make('span',node.title);label.setAttribute('aria-current','step');li.append(label);
        }else{
          const anchor=make('a',node.title);anchor.href=index.encode(steps.slice(0,i+1));li.append(anchor);
        }
        trail.append(li);
      }
      trailUI.hidden=steps.length===0;
      if(steps.length===0){shareInput.hidden=true;shareLabel.hidden=true;}
      briefUI?.refresh();
      if(typeof localize==='function')localize(trailUI);
    };
    trailUI.append(trailTitle,trail,shareLabel);
    const briefModel=root.DOSSIER_INVESTIGATION_BRIEF;
    if(typeof root.DosijeTrailBriefUI?.mount==='function'&&typeof briefModel?.build==='function'&&typeof briefModel?.serialize==='function'){
      const briefHost=make('div');
      trailUI.append(briefHost);
      briefUI=root.DosijeTrailBriefUI.mount(briefHost,{
        buildBrief:()=>briefModel.serialize(briefModel.build({steps,model,routeIndex:index,resolveCitationHref:id=>typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/u.test(id)?'#/izvori?source='+id:null}))
      });
    }
    host.replaceChildren(hostUI,trailUI,notify);
    function select(id,kind,detail) {
      const node=detail?.node||model.get(id)?.node;
      const next={kind:typeOf(node),id};
      if(!index.allow(next))return;
      const old=steps.findIndex(s=>s.kind===next.kind&&s.id===next.id);
      const max=root.DosijeTrailNav.MAX_STEPS;
      const truncated=old<0&&steps.length===max;
      const candidate=old>=0?steps.slice(0,old+1):[...steps.slice(1-max),next];
      const href=index.encode(candidate);
      if(!href)return;
      steps=candidate;
      if(root.location.hash!==href)root.history.pushState(null,'',href);
      shareInput.hidden=true;shareLabel.hidden=true;notify.textContent=truncated?'Линк чува последњих осам корака.':'';
      if(typeof localize==='function')localize(notify);
      paintTrail();
    }
    let copying=false;
    async function copy(){
      if(!steps.length||copying||destroyed)return false;
      const snapshot=steps, focused=doc.activeElement;
      copying=true;
      let result;
      try{result=await root.DosijeTrailNav.copy(root,index,snapshot,{});}
      catch{result='unavailable';}
      finally{copying=false;}
      if(destroyed||snapshot!==steps)return false;
      const manual=result==='manual'&&index.shareUrl(snapshot,root.location.href);
      shareInput.hidden=!manual;shareLabel.hidden=!manual;
      if(manual){
        shareInput.value=manual;
        // A denied clipboard request may finish after the reader moves to another control.
        if(doc.activeElement===focused){shareInput.focus();shareInput.select();}
      }
      notify.textContent=result==='copied'?'Веза је копирана.':manual?'Копирајте везу из поља.':'Линк није могао да се копира.';
      if(typeof localize==='function')localize(notify);
      return result==='copied';
    }
    const mounted=root.DOSSIER_INVESTIGATION_WORKSPACE.mount(hostUI,model,{
      initialId:steps.at(-1)?.id,onSelect:select,onCopy:copy,
      onOpenBrief:typeof briefUI?.open==='function'?()=>!destroyed&&steps.length>0&&briefUI.open():undefined,
      recordHref:native=>carry(index,steps,native)
    });
    paintTrail();
    if(typeof localize==='function')localize(host);
    return {destroy(){destroyed=true;briefUI?.dispose();mounted?.destroy?.();}};
  }
  function detailHref(kind,id,data,hash){
    if(data&&typeof hash==='string'&&hash.includes('?trag=')){
      const env=context(data), steps=env&&carried(env.index,hash), last=steps?.at(-1);
      if(last?.kind===kind&&last?.id===id)return env.index.encode(steps);
    }
    return ['case','person','entity'].includes(kind)&&typeof id==='string'&&/^[a-z0-9][a-z0-9._-]{0,95}$/i.test(id)
      ? entry+'/v1/'+kind+':'+id : entry;
  }
  root.DOSSIER_INVESTIGATION_PAGE=Object.freeze({mount,detailHref,decorateDetails});
})(typeof globalThis==='object'?globalThis:this);
