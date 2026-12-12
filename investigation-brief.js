/* Deterministic current public trail brief. Bookmarks are not evidence edges. */
(function (host,factory) {
  'use strict';
  const api=factory();
  if (typeof module==='object'&&module.exports) module.exports=api;
  else host.DOSSIER_INVESTIGATION_BRIEF=api;
})(typeof globalThis==='object'?globalThis:this,function () {
  'use strict';
  const admitted=new WeakSet();
  const text=value=>typeof value==='string'?value.replace(/[\s\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/gu,' ').trim():'';
  const types=Object.freeze({case:'Предмет',person:'Особа',entity:'Субјект'});
  const entityKinds=new Set(['institution','company','media','party','organization','platform','electoral_list','parliamentary_group']);
  const safeId=/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/u;
  const disclaimer='Редослед је за навигацију, не доказ везе. Извори су наведени уз појединачне записе; нису независна потврда тврдње, исхода или одговорности.';
  function publication(value) {
    if(typeof value!=='string'||!/^(?!0000)\d{4}-\d{2}-\d{2}$/u.test(value)) return '';
    const stamp=new Date(value);
    return Number.isFinite(+stamp)&&stamp.toISOString().slice(0,10)===value?value:'';
  }
  function build({steps,model,routeIndex,resolveCitationHref}={}) {
    if(typeof routeIndex?.normalize!=='function'||typeof model?.directReferences!=='function'||(resolveCitationHref!=null&&typeof resolveCitationHref!=='function')) return null;
    const normalized=routeIndex.normalize(steps);
    if(!normalized) return null;
    const stops=[];
    for(const step of normalized) {
      if(!Object.hasOwn(types,step.kind)) return null;
      const exact=model.directReferences(step.id), node=exact?.node, title=text(node?.title);
      const href=routeIndex.href?.(step);
      if(!title||node.id!==step.id||!href||href!==node.href||
           (step.kind==='entity'?!entityKinds.has(node.kind):node.kind!==step.kind)||!Array.isArray(exact.sources)) return null;
      const seen=new Map();
      for(const source of exact.sources) seen.set(source?.id,(seen.get(source?.id)||0)+1);
      const sources=[];
      let held=exact.held===true;
      for(const source of exact.sources) {
        const sid=source?.id, sourceTitle=text(source?.title);
        if(typeof sid!=='string'||!safeId.test(sid)||sid.trim()!==sid||seen.get(sid)!==1||!sourceTitle) {held=true;continue;}
        const canonical='#/izvori?source='+sid;
        if(resolveCitationHref&&resolveCitationHref(sid)!==canonical) {held=true;continue;}
        sources.push(Object.freeze({title:sourceTitle,href:canonical,publisher:text(source.publisher),publishedAt:publication(source.publishedAt),
          titleKind:source.titleKind==='editorial_topic'?'editorial_topic':''}));
      }
      stops.push(Object.freeze({kind:step.kind,title,href,sources:Object.freeze(sources),held}));
    }
    const brief=Object.freeze({stops:Object.freeze(stops)});
    admitted.add(brief);
    return brief;
  }
  function cite(source) {
    return 'Наслов у Досијеу: '+source.title+(source.titleKind==='editorial_topic'?' (уредничка тематска ознака, није изворни наслов)':'')+
      (source.publisher?' · '+source.publisher:'')+(source.publishedAt?' · датум објаве: '+source.publishedAt:'')+' · '+source.href;
  }
  function serialize(brief) {
    if(!admitted.has(brief)) return null;
    const out=['Досије · преглед извора са јавног трага',disclaimer];
    brief.stops.forEach((stop,i)=>{
      out.push('',(i+1)+'. '+types[stop.kind]+': '+stop.title,'   Запис у Досијеу: '+stop.href);
      if(!stop.sources.length) out.push('   Нема видљивих, непосредно наведених извора за овај запис у учитаном избору.');
      else {
        out.push('   Извори непосредно наведени уз овај запис:');
        stop.sources.forEach(source=>out.push('   • '+cite(source)));
      }
      if(stop.held) out.push('   Неки извори нису могли једнозначно да се прикажу.');
    });
    return out.join('\n');
  }
  return Object.freeze({build,serialize});
});
