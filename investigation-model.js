/* Deterministic read-only investigation navigation over the public scene registry. */
(function (host, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else host.DOSSIER_INVESTIGATION_MODEL = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const kinds = new Set(['person','institution','company','media','party','organization','platform','electoral_list','parliamentary_group']);
  const statusToken = s => typeof s === 'string' ? s.trim().toLowerCase().replace(/[ -]+/g,'_') : '';
  const nonpublicStatus = s => /(?:^|_)(?:private|not_public|internal|draft|hidden|unpublished|unreviewed|pending|withheld|blocked|suppressed|failed|rejected|hold|lead)(?:_|$)/u.test(statusToken(s));
  const leadKind = v => /(?:^|_)(?:lead|leads)(?:_|$)/u.test(statusToken(v));
  const roles = {FACT:'source_fact',ALLEGATION:'attributed_claim',DISPUTED:'disputed_claim',INFERENCE:'inference',HYPOTHESIS:'hypothesis'};
  const arr = x => Array.isArray(x) ? x : [];
  const str = x => typeof x === 'string' ? x.trim() : '';
  const id = x => typeof x === 'string' && x.trim()===x && /^[^\s#?/<>&\u0000-\u001f]+$/u.test(x) && x.length<=200 ? x : '';
  const sortKey = (a,b) => a<b?-1:a>b?1:0;
  const publicRow = x => x && typeof x==='object' && !Array.isArray(x) &&
    ![x.private,x.withheld,x.suppressed,x.draft,x.hidden].includes(true) &&
    ![x.published,x.public,x.isPublic,x.publicAllowed,x.publicationApproved,x.eligibleForPublication].includes(false) &&
    ![x.visibility,x.reviewState,x.reviewStatus,x.publicationStatus,x.verificationStatus,x.status].some(nonpublicStatus);
  const explicitPublic = x => [x.public,x.isPublic,x.publicationApproved,x.publicAllowed].includes(true);
  const declaredRefs = values => {
    if (!Array.isArray(values)) return null;
    const seen=new Set();
    for(const value of values){
      const key=id(value);
      if(!key)return null;
      seen.add(key);
    }
    return seen.size;
  };
  // An explicit privacy hold excludes the source before flags are stripped from evidence rows.
  // Bibliographic-only / publicRaw:false records may still have a public source entry.
  const approvedSource = x => publicRow(x) && x.isPrivate !== true &&
    ![x.kind,x.sourceKind,x.sourceType,x.type].some(leadKind);
  const roleOf = x => {
    if (x.claimClass==='DISPUTED') return roles.DISPUTED;
    if (x.kind==='attributed' && (!x.claimClass || x.claimClass==='FACT')) return roles.ALLEGATION;
    return Object.hasOwn(roles,x.claimClass)?roles[x.claimClass]:'unspecified';
  };
  const refs = (values, sources) => Object.freeze([...new Set(arr(values).filter(v=>typeof v==='string' && sources.has(v)))].sort(sortKey));
  const compareNodes = (a,b) => sortKey(a.kind,b.kind)||sortKey(a.title,b.title)||sortKey(a.id,b.id);
  function unique(rows) {
    const map=new Map(), clashes=new Set();
    for (const x of rows) {
      const k=id(x?.id);
      if (!k || clashes.has(k)) continue;
      if (map.has(k)) {map.delete(k);clashes.add(k);} else map.set(k,x);
    }
    return map;
  }
  function outward(value) {
    if(typeof value!=='string'||/[\u0000-\u0020\u007f\\]/u.test(value))return '';
    try {const u=new URL(value);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:'';} catch{return '';}
  }
  function date(value) {
    const x=str(value);
    if (x.startsWith('0000-') || !/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(x)) return '';
    const iso=new Date(x);
    return Number.isFinite(+iso)&&iso.toISOString().slice(0,10)===x?x:'';
  }
  function timelineDate(value) {
    const x=str(value);
    return /^(?!0000)\d{4}(?:-(?:0[1-9]|1[0-2]))?$/.test(x)?x:date(x);
  }
  function create(registry, options={}) {
    if (!registry || typeof registry!=='object') throw new TypeError('public investigation registry required');
    const actorRows=arr(registry.entities),caseRows=arr(registry.cases);
    const input=unique([...actorRows,...caseRows]);
    const cases=new Set(caseRows);
    const displayTitleCounts=new Map();
    const nodes=new Map(), sources=new Map(), adjacent=new Map(), nodeRefs=new Map(), timeline=new Map(), coverage=new Map();
    {
      const sourceRows=arr(registry.sources), literalUrlCounts=new Map();
      // Match the exact public source page's ambiguity check. All raw catalogue
      // rows count, including withheld/uncited aliases; only a literal match counts.
      for (const row of sourceRows) {
        const url=row?.url;
        if (typeof url==='string' && url) literalUrlCounts.set(url,(literalUrlCounts.get(url)||0)+1);
      }
      for (const [k,x] of unique(sourceRows)) {
        if (!approvedSource(x)) continue;
        const href=outward(x.url), title=str(x.title);
        if (!href || !title) continue;
        const day=date(x.publishedAt);
        sources.set(k,Object.freeze({id:k,title,catalogLinkEligible:literalUrlCounts.get(x.url)===1,publisher:str(x.publisher),href,date:day,publishedAt:day,dateKind:day?'publication':'',role:'reference',
          titleKind:str(x.note).startsWith('Urednička tematska oznaka, nije izvorni naslov.')?'editorial_topic':''}));
      }
    }
    for (const [k,x] of input) {
      if (!publicRow(x)) continue;
      const kind=cases.has(x)?'case':x.type;
      if (kind!=='case' && !kinds.has(kind)) continue;
      const title=str(kind==='case'?x.title:x.name);
      if (!title) continue;
      const href='#/'+(kind==='case'?'slucaj':kind==='person'?'osoba':'subjekt')+'/'+encodeURIComponent(k);
      const aliases=Object.freeze(arr(x.aliases).filter(a=>publicRow(a)&&a.approved===true&&str(a.label))
        .map(a=>({label:str(a.label),approved:true,sourceIds:refs([a.sourceId,...arr(a.sourceIds)],sources)}))
        .filter(a=>a.sourceIds.length).sort((a,b)=>sortKey(a.label,b.label)||sortKey(a.sourceIds.join(),b.sourceIds.join())).map(Object.freeze));
      nodes.set(k,Object.freeze({id:k,kind,title,description:str(kind==='case'?x.subtitle:x.role),href,aliases}));
      // Search transliteration and folded matches do not resolve a displayed label.
      const shown=title.normalize('NFC');
      displayTitleCounts.set(shown,(displayTitleCounts.get(shown)||0)+1);
      adjacent.set(k,[]);

    }
    function edge(id, from, to, kind, role, sourceIds, extra) {
      return Object.freeze({id,from,to,kind,role,sourceIds,...extra});
    }
    function connect(e) {
      // A complete bipartite graph is not derived from shared citations.
      adjacent.get(e.from).push(Object.freeze({node:nodes.get(e.to),edge:e}));
      adjacent.get(e.to).push(Object.freeze({node:nodes.get(e.from),edge:e}));
    }
    const edges=new Set();
    for (const [rid,x] of unique(arr(registry.relations))) {
      if (!publicRow(x) || !nodes.has(x.from) || !nodes.has(x.to) || x.from===x.to) continue;
      const ids=refs(x.sourceIds,sources);
      if (!ids.length) continue;
      const k='relation:'+rid;
      connect(edge(k,x.from,x.to,str(x.kind)||'registered_relation',roleOf(x),ids,{
        sourceScope:'relation',label:str(x.label),period:str(x.period),claimClass:str(x.claimClass),
        evidenceLocator:str(x.evidenceLocator).slice(0,400)
      }));
      edges.add(k);
    }
    for (const [k,x] of input) {
      if (!nodes.has(k)) continue;
      const own=refs(x.sourceIds,sources);
      if(own.length)nodeRefs.set(k,own);
      if (cases.has(x)) {
        // Duplicate participant rows are ambiguous; do not choose one.
        for (const [aid,p] of unique(arr(x.participants))) {
          if (!nodes.has(aid) || aid===k || !publicRow(p)) continue;
          const direct=refs(p.sourceIds,sources);
          const sourceIds=direct.length?direct:own;
          if (!sourceIds.length)continue;
          const eid='case:'+JSON.stringify([k,aid]);
          connect(edge(eid,aid,k,'case_participant','context',sourceIds,{
            sourceScope:direct.length?'participant':'case',label:str(p.role),period:'',claimClass:'',
            evidenceLocator:direct.length?str(p.evidenceLocator).slice(0,400):''
          }));
          edges.add(eid);
        }
      }
      const isCase=cases.has(x);
      const eventRows=arr(isCase?x.events:x.timeline);
      const inventory=isCase&&Array.isArray(x.events)?new Map():null;
      const eventIds=new Set();
      for (const xev of eventRows) {
        if (!publicRow(xev))continue;
        const ids=refs(xev.sourceIds,sources);
        const day=timelineDate(xev.date), dateKind=str(xev.dateKind);
        const rowTitle=str(xev.title)||str(xev.text)||str(xev.summary);
        const title=rowTitle||(day?'Запис хронологије':'');
        const coverageEligible=inventory&&!leadKind(xev.kind)&&!leadKind(xev.type)&&
          (ids.length>0||Boolean(rowTitle&&explicitPublic(xev)));
        if (!title||(!ids.length&&!coverageEligible))continue;
        const evRole=roleOf(xev);
        const evID=JSON.stringify([day,title,dateKind,ids,xev.scheduled===true,evRole]);
        if(coverageEligible){
          const declared=declaredRefs(xev.sourceIds);
          const citation=!ids.length?'withoutAdmittedCitation':
            declared===ids.length?'fullyCited':'partiallyCited';
          const datePrecision=!day?'dateUnavailable':day.length===10?'dateExact':'datePartial';
          const previous=inventory.get(evID);
          // A duplicate carrying an unresolved slot cannot be promoted by an
          // otherwise identical entry carrying only the admitted references.
          if(!previous||citation==='partiallyCited')inventory.set(evID,{citation,datePrecision});
        }
        if (!ids.length)continue;
        if (eventIds.has(evID))continue;
        eventIds.add(evID);
        if(!timeline.has(k))timeline.set(k,[]);
        timeline.get(k).push(Object.freeze({id:'event:'+evID,title,date:day,dateKind,scheduled:xev.scheduled===true,href:nodes.get(k).href,role:evRole,sourceIds:ids}));
      }
      if(isCase){
        const declared=declaredRefs(x.sourceIds);
        const caseReferences=declared===null?null:Object.freeze({declared,admitted:own.length,unavailable:declared-own.length});
        let events=null;
        if(inventory){
          events={eligible:inventory.size,fullyCited:0,partiallyCited:0,withoutAdmittedCitation:0,dateExact:0,datePartial:0,dateUnavailable:0};
          for(const {citation,datePrecision} of inventory.values()){
            events[citation]++;
            events[datePrecision]++;
          }
          Object.freeze(events);
        }
        coverage.set(k,Object.freeze({caseReferences,events}));
      }
    }
    const empty=Object.freeze([]);
    const sortedConnections=new Set();
    const cards=new Map();
    function connectionRows(k) {
      const a=adjacent.get(k);
      if(!a.length)return empty;
      if(!sortedConnections.has(k)) {
        Object.freeze(a.sort((x,y)=>compareNodes(x.node,y.node)||sortKey(x.edge.id,y.edge.id)));
        sortedConnections.add(k);
      }
      return a;
    }
    function getCard(k) {
      if (!nodes.has(k))return null;
      if (cards.has(k))return cards.get(k);
      const node=nodes.get(k), connections=connectionRows(k);
      const uses=new Map();
      function add(ids,use) {
        for(const sid of ids) {
          if(!uses.has(sid))uses.set(sid,new Set());
          uses.get(sid).add(use);
        }
      }
      const events=timeline.get(k)||empty;
      add(nodeRefs.get(k)||empty,'node_reference');
      for(const {edge} of connections) add(edge.sourceIds,edge.sourceScope==='case'?'case_context':'edge_reference');
      for(const item of events)add(item.sourceIds,'timeline_reference');
      const evidence=[...uses].sort(([a],[b])=>sortKey(a,b)).map(([sid,refUses])=>Object.freeze({...sources.get(sid),uses:Object.freeze([...refUses].sort(sortKey))}));
      const chronological=events===empty?empty:Object.freeze([...events].sort((a,b)=>sortKey(b.date,a.date)||sortKey(a.id,b.id)));
      const card=Object.freeze({node,connections,evidence:Object.freeze(evidence),timeline:chronological,...(coverage.has(k)?{coverage:coverage.get(k)}:{})});
      if(cards.size>=256)cards.delete(cards.keys().next().value);
      cards.set(k,card);
      return card;
    }
    const ordered=Object.freeze([...nodes.values()].sort(compareNodes));
    const external=typeof options.makeSearchIndex==='function'?options.makeSearchIndex(ordered):null;
    function fallback(query,kind,max) {
      const needle=query.toLowerCase(),out=[];
      for(const n of ordered) {
        if(kind&&kind!=='all'&&n.kind!==kind)continue;
        if(!needle||n.id.toLowerCase().includes(needle)||n.title.toLowerCase().includes(needle)||
           n.aliases.some(a=>a.label.toLowerCase().includes(needle)))out.push(n);
        if(out.length===max)break;
      }
      return out;
    }
    function search(query,{kind,limit=30}={}) {
      const needle=str(query), max=Number.isInteger(limit)?Math.min(100,Math.max(0,limit)):30;
      if (!max)return Object.freeze([]);
      const scope=kind==='all'?undefined:kind;
      const found=external&&needle?(typeof external==='function'?external(needle,{kind:scope,limit:max}):external.search(needle,{kind:scope,limit:max})):fallback(needle,kind,max);
      const safe=[],seen=new Set();
      for (const entry of arr(Array.isArray(found)?found:found?.items)) {
        const node=nodes.get(typeof entry==='string'?entry:(entry?.id||entry?.node?.id));
        if (!node || (kind && kind!=='all' && node.kind!==kind) || seen.has(node.id))continue;
        seen.add(node.id);safe.push(node);
        if(safe.length===max)break;
      }
      return Object.freeze(safe);
    }
    function path(from,to,{maxDepth=3,includeContext=false}={}) {
      if (!nodes.has(from)||!nodes.has(to)||!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>5)return null;
      if(from===to)return Object.freeze({role:'navigation_only',nodes:Object.freeze([nodes.get(from)]),edges:Object.freeze([])});
      const queue=[{k:from,sequence:[nodes.get(from)],steps:[]}],seen=new Set([from]);
      for(let i=0;i<queue.length;i++) {
        const item=queue[i];if(item.steps.length>=maxDepth)continue;
        for(const {node,edge} of connectionRows(item.k)) {
          if(edge.role!=='source_fact'&&!(includeContext&&edge.role==='context'))continue;
          if (seen.has(node.id))continue;
          const sequence=[...item.sequence,node],steps=[...item.steps,edge];
          if(node.id===to)return Object.freeze({role:'navigation_only',nodes:Object.freeze(sequence),edges:Object.freeze(steps)});
          seen.add(node.id);
          queue.push({k:node.id,sequence,steps});
        }
      }
      return null;
    }
    let briefUniqueSources;
    function directReferences(k) {
      const node=nodes.get(k);
      if (!node) return null;
      const ids=nodeRefs.get(k)||empty;
      if (ids.length&&!briefUniqueSources) {
        const address=new Map(), uniqueIds=new Set();
        for (const [sid,source] of sources) {
          // Source href was normalized and validated at admission.
          const token=source.href.split('#',1)[0], existing=address.get(token);
          if (existing) uniqueIds.delete(existing);
          else {address.set(token,sid);uniqueIds.add(sid);}
        }
        briefUniqueSources=uniqueIds;
      }
      let held=false;
      // Avoid building the merged card: only the node's own declared references.
      const references=Object.freeze(ids.flatMap(sid=>{
        if(!briefUniqueSources.has(sid)) {held=true;return [];}
        const {id,title,publisher,publishedAt,titleKind}=sources.get(sid);
        return [Object.freeze({id,title,publisher,publishedAt,titleKind})];
      }));
      return Object.freeze({node:Object.freeze({id:node.id,kind:node.kind,title:node.title,href:node.href}),sources:references,held});
    }
    const visibleIdentities=Object.freeze(ordered.map(n=>Object.freeze({id:n.id,kind:n.kind})));
    function displayCollisionCount(id) {
      const node=nodes.get(id);
      return node?displayTitleCounts.get(node.title.normalize('NFC'))||0:0;
    }
    return Object.freeze({search,displayCollisionCount,identities:()=>visibleIdentities,directReferences,get:getCard,path,stats:Object.freeze({nodes:nodes.size,edges:edges.size,sources:sources.size})});
  }
  return Object.freeze({create});
});
