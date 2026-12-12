/* Browser-only public workspace navigation; no body, inbox or private corpus reads. */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.DOSSIER_PUBLIC_SEARCH = api;
})(function () {
  'use strict';
  const SR = Object.fromEntries([...('абвгдђежзијклљмнњопрстћуфхцчџш')].map((c,i) =>
    [c, ['a','b','v','g','d','đ','e','ž','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','ć','u','f','h','c','č','dž','š'][i]]));
  const GROUP = Object.freeze({person:'people',case:'cases',organization:'organizations',company:'organizations',institution:'organizations',party:'organizations',media:'organizations',platform:'organizations',electoral_list:'organizations',parliamentary_group:'organizations'});
  const CATS=['people','cases','organizations'];
  const SAFE_ID=/^[a-z0-9][a-z0-9_-]{0,159}$/i;
  const blocked=/^(?:hidden|private|draft|pending|unpublished|editorial[_ -]?hold|ai_source_review_pending_editorial)$/i;
  const list = value => Array.isArray(value) ? value : [];
  const compare=new Intl.Collator('sr-Latn-RS',{sensitivity:'variant',numeric:true});
  const clean=(v,cap=240)=>typeof v==='string'?v.trim().slice(0,cap):'';
  const foldNormalized=v=>v.replace(/đ/g,'dj').normalize('NFD').replace(/\p{M}+/gu,'');
  function normalize(value,{fold=false}={}) {
    const v=clean(value).normalize('NFKC').toLowerCase().replace(/[\u0430-\u044fђјљњћџ]/gu,ch=>SR[ch]||ch);
    return (fold?foldNormalized(v):v).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  }
  const words=s=>s?Array.from(new Set(s.split(' '))):[];
  function visible(record) {
    if (!record || record.public===false || record.published===false || record.isPublic===false || record.draft===true) return false;
    return ![record.visibility,record.status,record.reviewStatus,record.verificationStatus,record.publicationStatus].some(s=>typeof s==='string'&&blocked.test(s));
  }
  function safeHref(record,kind,id) {
    if (kind==='person') return '#/osoba/'+encodeURIComponent(id);
    if (kind==='case') return '#/slucaj/'+encodeURIComponent(id);
    // Match existing render entityRoute exactly; supplied URLs are ignored.
    return '#/subjekt/'+encodeURIComponent(id);
  }
  function publicAlias(alias) {
    if (typeof alias!=='object' || !alias || alias.approved!==true || !visible(alias)) return null;
    const label=clean(alias.label), sources=[alias.sourceId,...list(alias.sourceIds)].filter(x=>typeof x==='string'&&SAFE_ID.test(x));
    return label&&sources.length?{label,sourceIds:Array.from(new Set(sources)).sort()}:null;
  }
  function fromPublicData(data) {
    // An already-approved site snapshot only. Nothing evaluates bodies or graph relations.
    const entities=list(data?.entities).flatMap(e=>visible(e)&&GROUP[e.type]?[
      {id:e.id,kind:e.type,title:e.name,description:e.role,href:e.href,aliases:e.aliases}
    ]:[]);
    const cases=list(data?.cases).flatMap(c=>visible(c)?[
      {id:c.id,kind:'case',title:c.title,description:c.subtitle,aliases:c.aliases}
    ]:[]);
    if(!entities.length&&Array.isArray(data?.people)) {
      for(const person of data.people)if(visible(person))entities.push({id:person.id,kind:'person',title:person.title||person.name,description:person.description||person.role,aliases:person.aliases});
    }
    return entities.concat(cases);
  }
  function makeSearchIndex(nodes) {
    const byId=new Map(), folded=new Map();
    const exactStrict=new Map(), exactFolded=new Map(), identifiers=new Map();
    const duplicateKeys=new Set();
    const add=(map,key,id)=>{
      if(!key)return;
      if(!map.has(key))map.set(key,new Set());
      map.get(key).add(id);
    };
    for(const n of list(nodes)) {
      if(!visible(n)||!Object.hasOwn(GROUP,n.kind)||typeof n.id!=='string'||!SAFE_ID.test(n.id))continue;
      const title=clean(n.title||n.name), key=n.kind+':'+n.id;
      const primary=normalize(title);
      if(!primary)continue;
      // Contradictory duplicate IDs fail closed; do not create an inferred identity.
      if(byId.has(key)) {duplicateKeys.add(key);continue;}
      const alias=list(n.aliases).map(publicAlias).filter(Boolean);
      const labels=[{label:title,kind:'canonical',sourceIds:[]},...alias.map(a=>({...a,kind:'alias'}))].map(v=>{
        const normal=v.kind==='canonical'?primary:normalize(v.label);
        return {...v,normal,soft:foldNormalized(normal)};
      }).filter(v=>v.normal);
      const entry={key,id:n.id,kind:n.kind,group:GROUP[n.kind],title,description:clean(n.description||n.role),href:safeHref(n,n.kind,n.id),labels};
      byId.set(key,entry);
      add(identifiers,normalize(n.id),key);
      for(const l of labels) {
        add(exactStrict,l.normal,key);add(exactFolded,l.soft,key);
        // Folded prefixes are a superset. Strict vs fallback rank still uses
        // each original normalized label, not a match inferred from the posting.
        for(const token of words(l.soft)) {
          for(let i=2;i<=Math.min(26,token.length);i++)add(folded,token.slice(0,i),key);
        }
      }
    }
    for(const k of duplicateKeys)byId.delete(k);
    function findIds(map, tokens) {
      const sets=tokens.map(t=>map.get(t.slice(0,26))).sort((a,b)=>(a?.size||0)-(b?.size||0));
      const first=sets[0];
      return first?Array.from(first).filter(x=>sets.every(p=>p&&p.has(x))):[];
    }
    function score(label,q,ts,softQ,softTs) {
      const {kind,normal,soft}=label, canonical=kind==='canonical';
      if(normal===q)return [canonical?1000:850,'exact'];
      if(soft===softQ)return [canonical?750:650,'folded_exact'];
      if(normal.startsWith(q))return [canonical?575:515,'prefix'];
      if(soft.startsWith(softQ))return [canonical?475:430,'folded_prefix'];
      const nw=words(normal),sw=words(soft);
      if(ts.every(x=>nw.some(w=>w===x || (x.length>=2&&w.startsWith(x)))))return [canonical?335:285,'token_prefix'];
      if(softTs.every(x=>sw.some(w=>w===x || (x.length>=2&&w.startsWith(x)))))return [canonical?225:175,'folded_token_prefix'];
      return [0,null];
    }
    function simple(entry) {
      return {id:entry.id,key:entry.key,kind:entry.kind,title:entry.title,description:entry.description,href:entry.href};
    }
    function search(query,options={}) {
      const q=normalize(query), softQ=normalize(query,{fold:true}), ts=words(q),fs=words(softQ);
      const limit=Number.isInteger(options.limit)?Math.max(0,Math.min(100,options.limit)):12;
      const mode=options.kind||null, supported=mode===null||CATS.includes(mode)||Object.hasOwn(GROUP,mode);
      const inScope=e=>!mode||e.kind===mode||e.group===mode;
      const items=[],groups={people:[],cases:[],organizations:[]},totals={people:0,cases:0,organizations:0};
      const base={query:typeof query==='string'?query:'',groups,items,total:0,totals,ambiguities:[]};
      if(!supported||q.length<2||ts.length>16)return base;
      const sExact=exactStrict.get(q)||new Set(), fExact=exactFolded.get(softQ)||new Set();
      const idExact=identifiers.get(q)||new Set();
      const set=new Set([...sExact,...fExact,...idExact,...findIds(folded,fs)]);
      for(const key of set) {
        const e=byId.get(key);if(!e||!inScope(e))continue;
        let best=null;
        for(const label of e.labels) {
          const [rank,mode]=score(label,q,ts,softQ,fs);
          if(rank>0&&(!best||rank>best.rank))best={rank,mode,label};
        }
        if(idExact.has(key)&&(!best||best.rank<590))best={rank:590,mode:'identifier_exact',label:{kind:'identifier',label:e.id,sourceIds:[]}};
        if(best)items.push({...simple(e),score:best.rank,match:{kind:best.label.kind,mode:best.mode,label:best.label.label,sourceIds:[...best.label.sourceIds]}});
      }
      items.sort((a,b)=>b.score-a.score||compare.compare(a.title,b.title)|| (a.key<b.key?-1:a.key>b.key?1:0));
      for(const item of items) {const group=GROUP[item.kind]; totals[group]++;if(groups[group].length<limit)groups[group].push(item);}
      const ambiguities=[];
      for(const [type,exact] of [['exact',sExact],['folded_search',fExact]]) {
        const matches=items.filter(x=>exact.has(x.key)).map(x=>({id:x.id,key:x.key,kind:x.kind,title:x.title,href:x.href}));
        if(matches.length>1&&(type==='exact'||matches.length!==ambiguities[0]?.matches.length))ambiguities.push({type,matches,doesNotResolveIdentity:true});
      }
      return {...base,items:items.slice(0,limit),total:items.length,ambiguities};
    }
    return Object.freeze({search,size:byId.size});
  }
  return Object.freeze({normalize,fromPublicData,makeSearchIndex,buildSearchIndex:data=>makeSearchIndex(fromPublicData(data))});
});
