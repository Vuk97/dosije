/* Side-by-side comparison over the existing reviewed public investigation model.
 * Shared citations never create links. A registered source-fact edge is not an
 * assertion of independent corroboration, current validity, or legal outcome. */
(function (root,factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DOSSIER_INVESTIGATION_COMPARE=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const array=x=>Array.isArray(x)?x:[];
  const str=x=>typeof x==='string'?x:'';
  const cmp=(a,b)=>a<b?-1:a>b?1:0;
  const sortedUnique=x=>[...new Set(array(x).filter(y=>typeof y==='string'&&y))].sort(cmp);
  const freeze=x=>Object.freeze(x);
  const statuses=new Set(['source_fact','attributed_claim','disputed_claim','inference','hypothesis','unspecified','context']);
  function safeHref(value){
    if(typeof value!=='string'||/[\u0000-\u0020\u007f\\]/.test(value))return '';
    try{const u=new URL(value);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}
  }
  function evidence(card){
    const rows=new Map();
    for(const s of array(card.evidence)){
      const href=safeHref(s?.href);
      if(!href||!str(s.id)||!str(s.title))continue;
      // Exact URL equality only: do not collapse mirrors, translated editions,
      // similarly-titled pages or endpoint variations into corroboration.
      let row=rows.get(href);
      if(!row){row={href,ids:new Set(),uses:new Set(),records:[]};rows.set(href,row);}
      row.ids.add(s.id);
      for(const use of sortedUnique(s.uses))row.uses.add(use);
      row.records.push(freeze({id:s.id,title:s.title,publisher:str(s.publisher),date:str(s.date),dateKind:str(s.dateKind)}));
    }
    return rows;
  }
  function useOf(row){
    return freeze({ids:freeze([...row.ids].sort(cmp)),uses:freeze([...row.uses].sort(cmp)),
      records:freeze([...row.records].sort((a,b)=>cmp(a.id,b.id)||cmp(a.title,b.title)||cmp(a.publisher,b.publisher)||cmp(a.date,b.date)||cmp(a.dateKind,b.dateKind)))});
  }
  function getPair(model,leftId,rightId){
    if(!model||typeof model.get!=='function'||!str(leftId)||!str(rightId)||leftId===rightId)return null;
    const a=model.get(leftId),b=model.get(rightId);
    return a?.node?.id===leftId&&b?.node?.id===rightId?[a,b]:null;
  }
  function compare(model,leftId,rightId){
    const pair=getPair(model,leftId,rightId);
    if(!pair)return null;
    const [left,right]=pair, l=evidence(left),r=evidence(right);
    const shared=[],leftOnly=[],rightOnly=[];
    for(const href of [...new Set([...l.keys(),...r.keys()])].sort(cmp)){
      const a=l.get(href),b=r.get(href);
      if(a&&b)shared.push(freeze({role:'shared_citation_only',href,left:useOf(a),right:useOf(b)}));
      else if(a)leftOnly.push(freeze({role:'left_citation',href,left:useOf(a)}));
      else rightOnly.push(freeze({role:'right_citation',href,right:useOf(b)}));
    }
    const allowedSources=card=>new Set([...card.values()].flatMap(x=>[...x.ids]));
    const lIds=allowedSources(l),rIds=allowedSources(r);
    function direct(card,other){
      const matches=new Map(),seen=new Set();
      for(const row of array(card.connections)){
        const e=row?.edge;
        if(row?.node?.id!==other||!str(e?.id)||seen.has(e.id)||
           !((e.from===leftId&&e.to===rightId)||(e.from===rightId&&e.to===leftId)))continue;
        if(matches.has(e.id)){matches.delete(e.id);seen.add(e.id);continue;}
        matches.set(e.id,e);
      }
      return matches;
    }
    const directLeft=direct(left,rightId),directRight=direct(right,leftId);
    const documented=[],otherClaims=[],context=[];
    for(const [edgeId,a] of [...directLeft].sort(([x],[y])=>cmp(x,y))){
      const b=directRight.get(edgeId);
      if(!b||!['from','to','kind','role','label','claimClass','period','sourceScope','evidenceLocator'].every(k=>a[k]===b[k]))continue;
      const aRefs=sortedUnique(a.sourceIds),bRefs=sortedUnique(b.sourceIds);
      if(!aRefs.length||aRefs.join('\u0000')!==bRefs.join('\u0000')||aRefs.some(s=>!lIds.has(s)||!rIds.has(s)))continue;
      const record=freeze({id:a.id,from:a.from,to:a.to,label:str(a.label),period:str(a.period),
        sourceIds:freeze(aRefs),role:statuses.has(a.role)?a.role:'unspecified',
        sourceScope:str(a.sourceScope),evidenceLocator:str(a.evidenceLocator),independence:'not_assessed'});
      if(a.kind==='case_participant'||a.sourceScope==='case'||a.sourceScope==='participant'||a.role==='context'){
        context.push(record);
      }else if(a.sourceScope==='relation'&&a.role==='source_fact'&&a.claimClass==='FACT'){
        documented.push(record);
      }else{
        otherClaims.push(record);
      }
    }
    const identity=x=>freeze({id:x.id,kind:str(x.kind),title:str(x.title),description:str(x.description),href:str(x.href)});
    return freeze({
      left:identity(left.node),right:identity(right.node),
      sharedCitations:freeze(shared),leftOnlyCitations:freeze(leftOnly),rightOnlyCitations:freeze(rightOnly),
      sourceDocumentedRelations:freeze(documented),otherRegisteredClaims:freeze(otherClaims),
      participantOrCaseContext:freeze(context),independentCorroboration:'not_assessed',
      notes:freeze({
        sharedCitations:'Исти извор се цитира на оба места. То није доказ везе нити независна потврда.',
        sourceDocumentedRelations:'Ово су засебно унете везе са изворима и периодом. Независност извора и данашње стање нису утврђени.',
        participantOrCaseContext:'Улога или заједнички предмет су контекст, не доказ међусобне везе.'
      })
    });
  }
  return freeze({compare});
});
