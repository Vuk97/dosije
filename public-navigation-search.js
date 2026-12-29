/* Independent public navigation index. Query never fetches a graph or raw source. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else {root.DOSIJE_PUBLIC_NAVIGATION_SEARCH=api;api.installEarlyHost(root);}
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const ASSET='public-navigation-search-index.json';
  const MAX_BYTES=12000000;
  const MAX_QUERY=200; // same bound as the submitted reader hash
  const cyr='абвгдђежзијклљмнњопрстћуфхцчџш';
  const lat='a b v g d dj e z z i j k l lj m n nj o p r s t c u f h c c dz s'.split(' ');
  const translit=Object.fromEntries([...cyr].map((c,i)=>[c,lat[i]]));
  const types=Object.freeze({person:'Особа',organization:'Организација',case:'Предмет',event:'Догађај',
    municipality:'Општина',year:'Година',lupa:'Траг Лупе'});
  const safe=/^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/;
  const fold=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/đ/g,'dj')
    .replace(/[абвгдђежзијклљмнњопрстћуфхцчџш]/gu,c=>translit[c])
    .normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
  const words=s=>s?s.split(' ').filter(Boolean):[];
  const setWords=s=>Array.from(new Set(words(s)));
  const enc=encodeURIComponent;
  function href(kind,id){
    if(typeof kind!=='string'||!Object.hasOwn(types,kind))return null;
    if(kind==='person'||kind==='organization'||kind==='case')
      return safe.test(id)?'#/'+({person:'osoba',organization:'subjekt',case:'slucaj'}[kind])+'/'+enc(id):null;
    if(kind==='municipality')return /^[0-9]{5}$/.test(id)?'#/opstina/'+id:null;
    if(kind==='year')return /^20[0-9]{2}$/.test(id)?'#/godine/'+id:null;
    const [a,b,...rest]=id.split(':');
    if(rest.length||typeof b!=='string'||!safe.test(a))return null;
    if(kind==='event')return /^(?:0|[1-9][0-9]{0,4})$/.test(b)?'#/slucaj/'+enc(a)+'?dogadjaj='+b:null;
    return safe.test(b)?'lupa.html#alat='+enc(a)+'&trag='+enc(b):null;
  }
  function parse(query){
    if(typeof query!=='string'||query.length>MAX_QUERY)return null;
    const text=query.trim();
    // Never silently truncate or encode half a surrogate pair in detail links.
    try{enc(text);}catch{return null;}
    const raw=fold(text), tokens=words(raw);
    if(!tokens.length||tokens.length>12)return null;
    const aliases={osoba:'person',osobe:'person',organizacija:'organization',organizacije:'organization',
      predmet:'case',slucaj:'case',dogadjaj:'event',dogadaj:'event',opstina:'municipality',opstine:'municipality',
      lupa:'lupa',trag:'lupa',tragovi:'lupa',godina:'year',godine:'year',godini:'year'};
    let kind=null;
    if(tokens.length>1&&Object.hasOwn(aliases,tokens[0]))kind=aliases[tokens.shift()];
    if(!kind&&tokens.length>1&&['godina','godine','godini'].includes(tokens.at(-1))){
      kind='year';tokens.pop();
    }
    if(!kind&&tokens.length===1&&/^20[0-9]{2}$/.test(tokens[0]))kind='year';
    if(kind==='lupa'&&['trag','tragovi'].includes(tokens[0]))tokens.shift();
    if(kind==='municipality'&&tokens[0]==='grad')tokens.shift();
    if(!tokens.length||tokens.some(t=>t.length>80))return null;
    return {kind,tokens,phrase:tokens.join(' '),text};
  }
  // One bounded Damerau-style edit (substitution, insertion/deletion or
  // adjacent transposition). Numeric keys, short strings, and multiple
  // spelling mistakes do not qualify.
  function oneEdit(a,b){
    if(a===b||Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1||!/^[a-z]+$/.test(a)||!/^[a-z]+$/.test(b))return false;
    let i=0;while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++;
    if(a.length===b.length){
      if(a.slice(i+1)===b.slice(i+1))return true;
      return a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2);
    }
    if(a.length>b.length)[a,b]=[b,a];
    return a.slice(i)===b.slice(i+1);
  }
  // Limited Serbian nominal/adjectival endings only; never an identity join.
  function inflection(q,w){
    if(q===w||Math.min(q.length,w.length)<4||q.slice(0,3)!==w.slice(0,3)||!/^[a-z]+$/.test(q)||!/^[a-z]+$/.test(w))return false;
    const endings=['ovima','evima','ima','ama','oga','ome','emu','om','em','og','oj','ih','im','a','e','i','u'];
    const stems=value=>[value,...endings.filter(end=>value.endsWith(end)).map(end=>value.slice(0,-end.length))]
      .flatMap(stem=>stem.endsWith('ac')?[stem,stem.slice(0,-2)+'c']:[stem]).filter(stem=>stem.length>=4);
    const a=stems(q),b=stems(w);
    if(a.some(stem=>b.includes(stem)))return true;
    if(q.endsWith('og')&&w.endsWith('i')&&q.slice(0,-2)===w.slice(0,-1)&&w.length>=4)return true;
    if(q.endsWith('oga')&&w.endsWith('i')&&q.slice(0,-3)===w.slice(0,-1)&&w.length>=4)return true;
    if(/(ice|ica|ici)$/.test(q)&&/(ice|ica|ici)$/.test(w)&&q.slice(0,-1)===w.slice(0,-1))return true;
    return false;
  }
  function quality(q, tokens){
    if(tokens.includes(q))return [100,0,'exact'];
    if(/^[a-z]+$/.test(q)&&q.length>=3&&tokens.some(t=>t.startsWith(q)))return [78,0,'prefix'];
    if(tokens.some(t=>inflection(q,t)))return [88,0,'inflection'];
    if(tokens.some(t=>oneEdit(q,t)))return [47,1,'typo'];
    return [0,0,''];
  }
  const prefer={person:12,organization:9,case:18,event:1,municipality:16,year:30,lupa:0};
  function why(row,match,context){
    const mode=match==='typo'?'једна исправљива грешка у куцању':match==='inflection'?'подударање падежног облика':
      match==='prefix'?'подударање почетка речи':'подударање речи или назива';
    if(row.kind==='lupa')return 'Објављени сигнал Лупе одговара упиту ('+mode+'); није доказ кривице или незаконитости.';
    if(row.kind==='event')return 'Подударање у прегледаном догађају ('+mode+'); веза води до тачног записа предмета.';
    if(row.kind==='municipality')return 'Подударање назива или званичне шифре општине ('+mode+').';
    if(row.kind==='year')return 'Година се налази међу датираним записима прегледаних предмета.';
    return (context?'Подударање у јавном опису записа':'Подударање јавног назива или идентификатора')+' ('+mode+').';
  }
  function create(data){
    if(!data||data.version!==1||typeof data.revision!=='string'||!/^[a-f0-9]{64}$/.test(data.revision)||
      !Array.isArray(data.rows)||data.rows.length>150000)throw Error('Invalid public search projection');
    const ids=new Set(), rows=[], details=new Map();
    if(data.details!==undefined&&(!data.details||typeof data.details!=='object'||Array.isArray(data.details)))throw Error('Invalid search details');
    const rawDetails=data.details||{};
    const sourceSafe=source=>{
      if(!Array.isArray(source)||source.length!==3||source.some(x=>typeof x!=='string')||!source[0])return false;
      try{const u=new URL(source[2]);return u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname&&!/[\s<>"']/u.test(source[2]);}catch{return false;}
    };
    for(const entry of data.rows){
      if(!Array.isArray(entry)||entry.length!==5)throw Error('Invalid search row');
      const [kind,id,title,context,rank]=entry;
      if(typeof id!=='string'||typeof title!=='string'||!title||typeof context!=='string'||(rank!==0&&rank!==1))throw Error('Invalid search record');
      const target=href(kind,id),key=kind+':'+id;
      if(!target||ids.has(key))throw Error('Invalid or duplicate search identity');
      ids.add(key);
      if(Object.hasOwn(rawDetails,key)){
        const detail=rawDetails[key];
        if(!['municipality','lupa'].includes(kind)||!detail||typeof detail.direct!=='boolean'||
          typeof detail.description!=='string'||!detail.description.trim()||!Array.isArray(detail.sources)||!detail.sources.length||
          detail.sources.some(source=>!sourceSafe(source))||
          (detail.captureDate!=null&&(kind!=='municipality'||typeof detail.captureDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(detail.captureDate)||!Number.isFinite(Date.parse(detail.captureDate))||
            new Date(detail.captureDate).toISOString().slice(0,10)!==detail.captureDate)))throw Error('Invalid public search detail');
        details.set(key,{type:kind,id,title,description:detail.description,sources:detail.sources.map(s=>s.slice()),direct:detail.direct,canonicalHref:target,captureDate:detail.captureDate??null});
      }
      const titleKey=fold(title), ctx=fold(context), idKey=fold(id);
      const acronymForms=[...title.matchAll(/(?:^|\s|\()([A-ZА-ЯЂЉЊЋЏ]{2,8})-([a-zа-яђљњћџ]{1,3})(?=$|[^\p{L}])/gu)].map(m=>fold(m[1]+m[2]));
      rows.push({kind,id,title,rank,target,titleKey,titleWords:Array.from(new Set([...setWords(titleKey),...acronymForms,...setWords(fold(title.replace(/[đĐђЂ]/g,'d')))])),
        ctx,ctxWords:setWords(ctx),idKey,idWords:setWords(idKey)});
    }
    if(Object.keys(rawDetails).length!==details.size)throw Error('Unmatched public search detail');
    function detail(key){
      const record=details.get(key);return record?{...record,sources:record.sources.map(s=>s.slice())}:null;
    }
    function search(query,limit=20){
      const parsed=parse(query);if(!parsed)return [];
      limit=Math.max(1,Math.min(50,Number.isInteger(limit)?limit:20));
      const {kind,tokens,phrase,text}=parsed,found=[];
      for(const row of rows){
        if(kind&&row.kind!==kind)continue;
        let score=0,edits=0,context=false,reason='exact',ok=true;
        const direct=row.titleKey===phrase,identity=row.idKey===phrase;
        if(direct||identity)score=direct?1100:1060;
        else{
          for(const q of tokens){
            const title=quality(q,row.titleWords),id=quality(q,row.idWords),secondary=quality(q,row.ctxWords);
            // Don't invent an identifier from a typo. Context is secondary
            // to names; it still locates source-qualified event/finding text.
            id[0]=id[1]?0:id[0]*0.76;
            secondary[0]*=row.kind==='event'||row.kind==='lupa'?0.72:0.42;
            if(secondary[1]&&tokens.length===1)secondary[0]=0;
            const choices=[title,id,secondary].map((v,i)=>({v,i})).sort((a,b)=>b.v[0]-a.v[0]);
            const {v,i}=choices[0];
            if(!v[0]){ok=false;break;}
            score+=v[0];edits+=v[1];context=context||i===2;
            if(v[2]==='typo'||(v[2]==='inflection'&&reason!=='typo')||(v[2]==='prefix'&&reason==='exact'))reason=v[2];
          }
          if(!ok||edits>1)continue;
          if(row.titleKey.includes(phrase))score+=42;
          else if(row.ctx.includes(phrase))score+=row.kind==='lupa'||row.kind==='event'?35:8;
          // Municipality labels include administrative prefixes; they are the
          // intended result for explicit municipality search.
          if(kind==='municipality'&&row.titleKey.endsWith(' '+phrase))score+=30;
        }
        score+=row.rank*17+prefer[row.kind];
        if(row.kind==='person'&&row.rank===1&&!context&&tokens.length===1)score+=24;
        found.push({row,score,reason,context});
      }
      found.sort((a,b)=>b.score-a.score||a.row.kind.localeCompare(b.row.kind)||a.row.id.localeCompare(b.row.id));
      return found.slice(0,limit).map(({row,reason,context})=>{
        const key=row.kind+':'+row.id, info=details.get(key);
        const direct=(!info||info.direct);
        const target=direct?row.target:'#/pretraga?q='+enc(text)+'&pregled='+enc(key);
        return {type:row.kind,typeLabel:types[row.kind],id:row.id,title:row.title,href:target,
          why:why(row,reason,context),...(info?{direct,canonicalHref:row.target}:{} )};
      });
    }
    return Object.freeze({revision:data.revision,size:rows.length,search,detail});
  }
  const GZIP_MARKER='dosije-public-navigation-search-gzip';
  const immutableFailure=message=>Object.assign(new Error(message),{code:'DOSIJE_NAV_IMMUTABLE'});
  const markerValue=()=>globalThis.document?.querySelector?.('meta[name="'+GZIP_MARKER+'"]')?.content;
  function transportPin(marker){
    const m=typeof marker==='string'&&/^([a-f0-9]{64}):([1-9][0-9]*):([a-f0-9]{64}):([1-9][0-9]*)$/.exec(marker);
    if(!m)throw immutableFailure('Invalid public search gzip marker');
    const gzipBytes=Number(m[2]),rawBytes=Number(m[4]);
    if(!Number.isSafeInteger(gzipBytes)||gzipBytes<20||gzipBytes>MAX_BYTES||!Number.isSafeInteger(rawBytes)||rawBytes<1||rawBytes>MAX_BYTES)
      throw immutableFailure('Public search gzip marker exceeds budget');
    return {gzipSha256:m[1],gzipBytes,rawSha256:m[3],rawBytes};
  }
  const cancelled=signal=>{if(signal?.aborted)throw signal.reason||Error('Public search load aborted');};
  async function readStream(body,limit,declared=0,signal,marked=false){
    if(typeof body?.getReader!=='function')throw Error('Public search projection streaming unavailable');
    const reader=body.getReader();
    const stop=()=>{try{reader.cancel(signal?.reason).catch(()=>{});}catch{}};
    signal?.addEventListener('abort',stop,{once:true});
    let size=0,raw=new Uint8Array(Number.isSafeInteger(declared)&&declared>0?Math.min(declared,limit):Math.min(65536,limit));
    try{
      for(;;){
        cancelled(signal);
        const {done,value}=await reader.read();
        cancelled(signal);
        if(done)break;
        if(Object.prototype.toString.call(value)!=='[object Uint8Array]')throw Error('Invalid public search projection stream');
        if(value.byteLength>limit-size)throw (marked?immutableFailure('Public search projection exceeds budget'):Error('Public search projection exceeds budget'));
        const needed=size+value.byteLength;
        if(needed>raw.length){
          const grown=new Uint8Array(Math.min(limit,Math.max(needed,raw.length*2)));
          grown.set(raw.subarray(0,size));raw=grown;
        }
        raw.set(value,size);size=needed;
      }
    }catch(error){
      try{await reader.cancel();}catch{}
      throw error;
    }finally{signal?.removeEventListener('abort',stop);reader.releaseLock?.();}
    return raw.subarray(0,size);
  }
  async function verified(raw,bytes,pin,signal){
    cancelled(signal);
    if(raw.length!==bytes)throw immutableFailure('Public search projection length differs');
    if(!globalThis.crypto?.subtle)throw Error('Public search digest unavailable');
    const actual=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
    cancelled(signal);
    if(actual!==pin)throw immutableFailure('Public search projection digest differs');
    return raw;
  }
  // The existing public navigation projection is partitioned by its exact
  // authored type. Untyped queries must load every type; an explicit kind
  // parsed by the existing ranker may load only that type without losing any
  // candidate. Never use a partial index for a different kind or bare query.
  const EARLY_SPLIT_MARKER='dosije-early-navigation-split', EARLY_SPLIT_BUDGET=1500000;
  const EARLY_SPLIT_KINDS=['case','event','lupa','municipality','organization','person','year'];
  const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const size=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
  const ownKeys=(v,names)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
  const requireSplit=(ok,message)=>{if(!ok)throw immutableFailure(message);};
  function splitPin(value){
    const p=value&&typeof value==='object'?value:null;
    requireSplit(p&&p.version===1&&hex(p.revision)&&hex(p.splitSha256)&&hex(p.splitSourceSha256)&&
      size(p.splitManifestBytes,1,8192)&&size(p.splitGzipBytes,20,EARLY_SPLIT_BUDGET)&&
      size(p.splitRawBytes,1,12010000)&&size(p.splitSourceBytes,1,MAX_BYTES)&&
      size(p.versionBytes,1,4096)&&size(p.navBytes,1,100000)&&
      p.versionBytes+p.navBytes+p.splitManifestBytes+p.splitGzipBytes<=EARLY_SPLIT_BUDGET,
      'Invalid early split marker or first-result budget');
    return p;
  }
  async function splitMember(fetcher,part,signal,opts){
    cancelled(signal);
    const response=await fetcher('early-navigation/'+part.gzipSha256+'.json.gz',opts);
    if(!response.ok)throw immutableFailure('Early split part unavailable');
    const encoding=(response.headers?.get?.('content-encoding')||'').trim().toLowerCase();
    const codings=encoding?encoding.split(',').map(v=>v.trim()):[];
    requireSplit(!codings.some(v=>!['gzip','x-gzip','br','deflate','zstd','identity'].includes(v)),'Unsupported early split coding');
    const httpDecoded=codings.some(v=>v!=='identity');
    const body=await readStream(response.body,httpDecoded?Math.max(part.rawBytes,part.gzipBytes):part.gzipBytes,0,signal,true);
    if(httpDecoded&&!(body[0]===31&&body[1]===139))return verified(body,part.rawBytes,part.rawSha256,signal);
    const packed=await verified(body,part.gzipBytes,part.gzipSha256,signal);
    const raw=await readStream(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')),part.rawBytes,0,signal,true);
    return verified(raw,part.rawBytes,part.rawSha256,signal);
  }
  async function loadSplit(fetcher=globalThis.fetch,{pin,kind=null,signal=null}={}){
    const p=splitPin(pin);
    requireSplit(kind===null||EARLY_SPLIT_KINDS.includes(kind),'Invalid requested early split kind');
    requireSplit(typeof fetcher==='function'&&globalThis.crypto?.subtle&&typeof DecompressionStream==='function','Early split transport unavailable');
    const opts={cache:'no-store',mode:'same-origin',redirect:'error',...(signal?{signal}:{})};
    const parseRaw=raw=>{try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));}catch{throw immutableFailure('Invalid early split JSON');}};
    const response=await fetcher('early-navigation/'+p.splitSha256+'.json',opts);
    if(!response.ok)throw immutableFailure('Early split manifest unavailable');
    const raw=await verified(await readStream(response.body,p.splitManifestBytes,0,signal,true),p.splitManifestBytes,p.splitSha256,signal);
    const m=parseRaw(raw);
    const dictionary=m?.version===3, factored=m?.version===2||dictionary;
    const fields=['version','revision','sourceSha256','sourceBytes','hasDetails','trailingNewline','rowCount','detailCount','parts'];
    requireSplit(ownKeys(m,factored?[...fields,'encoding']:fields)&&
      (m.version===1||m.version===2&&m.encoding==='row-kind-factored-v1'||dictionary&&m.encoding==='row-kind-context-dictionary-v1')&&m.revision===p.revision&&m.sourceSha256===p.splitSourceSha256&&m.sourceBytes===p.splitSourceBytes&&
      typeof m.hasDetails==='boolean'&&typeof m.trailingNewline==='boolean'&&size(m.rowCount,1,150000)&&
      size(m.detailCount,0,m.rowCount)&&(!m.detailCount||m.hasDetails)&&Array.isArray(m.parts)&&
      size(m.parts.length,1,EARLY_SPLIT_KINDS.length),'Invalid early split manifest');
    let last=-1,rows=0,details=0,packed=0,decoded=0,canonical=0;const seen=new Set();
    for(const d of m.parts){
      const at=EARLY_SPLIT_KINDS.indexOf(d?.kind);
      const keys=['kind','rows','details','rawBytes','rawSha256','gzipBytes','gzipSha256'];
      requireSplit(ownKeys(d,factored?[...keys,'canonicalRawBytes','canonicalRawSha256']:keys)&&at>last&&
        size(d.rows,1,m.rowCount)&&size(d.details,0,d.rows)&&size(d.rawBytes,1,MAX_BYTES)&&
        size(d.gzipBytes,20,EARLY_SPLIT_BUDGET)&&hex(d.rawSha256)&&hex(d.gzipSha256)&&!seen.has(d.gzipSha256)&&
        (!factored||size(d.canonicalRawBytes,1,MAX_BYTES)&&hex(d.canonicalRawSha256)),
        'Invalid early split member descriptor');
      last=at;seen.add(d.gzipSha256);rows+=d.rows;details+=d.details;packed+=d.gzipBytes;decoded+=d.rawBytes;
      if(factored)canonical+=d.canonicalRawBytes;
    }
    requireSplit(rows===m.rowCount&&details===m.detailCount&&packed===p.splitGzipBytes&&decoded===p.splitRawBytes&&(!factored||canonical<=12010000),
      'Early split aggregate inventory differs');
    // Admission is complete before any shard request. Failed required members
    // reject atomically; there is no partial-result or raw-index retry.
    const selected=kind===null?m.parts:m.parts.filter(d=>d.kind===kind);
    const loaded=await Promise.all(selected.map(d=>splitMember(fetcher,d,signal,opts)));
    const combined={version:1,revision:p.revision,rows:[]};
    if(m.hasDetails)combined.details={};
    for(let i=0;i<selected.length;i++){
      cancelled(signal);const d=selected[i],v=parseRaw(loaded[i]);
      const shardFields=['version','revision','rows',...(dictionary?['kind','contexts']:[]),...(m.hasDetails?['details']:[])];
      requireSplit(ownKeys(v,shardFields)&&
        v.version===m.version&&v.revision===p.revision&&(!dictionary||v.kind===d.kind)&&Array.isArray(v.rows)&&v.rows.length===d.rows&&
        v.rows.every(r=>Array.isArray(r)&&(factored?r.length===4:r.length===5&&r[0]===d.kind))&&
        (!m.hasDetails||v.details&&typeof v.details==='object'&&!Array.isArray(v.details)&&Object.keys(v.details).length===d.details&&
          Object.keys(v.details).every(k=>k.startsWith(d.kind+':'))),'Early split shard scope differs');
      let shard=v;
      if(factored){
        let previous='',nextContext=0;const ids=new Set(),usedContexts=new Set();
        requireSplit(!dictionary||Array.isArray(v.contexts)&&size(v.contexts.length,1,d.rows)&&
          v.contexts.every(x=>typeof x==='string')&&new Set(v.contexts).size===v.contexts.length,'Invalid literal context dictionary');
        const encoder=new TextEncoder();
        // A compact dictionary can otherwise expand the same long string many
        // times before verified() sees the declared canonical byte cap.
        const contextBytes=dictionary?v.contexts.map(x=>encoder.encode(JSON.stringify(x)).length):[];
        let canonicalBytes=dictionary?encoder.encode(JSON.stringify({version:1,revision:p.revision,rows:[],...(m.hasDetails?{details:v.details}:{})})).length:0;
        requireSplit(!dictionary||canonicalBytes<=d.canonicalRawBytes,'Expanded literal context exceeds canonical byte pin');
        const rows=v.rows.map((r,i)=>{
          requireSplit(typeof r[0]==='string'&&r[0]&&previous<r[0]&&!ids.has(r[0]),'Invalid factored row identity or order');
          previous=r[0];ids.add(r[0]);
          if(!dictionary)return [d.kind,...r];
          const index=r[2];
          requireSplit(size(index,0,v.contexts.length-1),'Invalid literal context index');
          if(!usedContexts.has(index)){
            requireSplit(index===nextContext++,'Invalid literal context first-use order');
            usedContexts.add(index);
          }
          requireSplit(typeof r[1]==='string'&&(r[3]===0||r[3]===1),'Invalid literal context row fields');
          // Subtract the four-byte null placeholder and add the exact
          // JSON-escaped UTF-8 context length before expanded serialization.
          canonicalBytes+=(i?1:0)+encoder.encode(JSON.stringify([d.kind,r[0],r[1],null,r[3]])).length-4+contextBytes[index];
          requireSplit(canonicalBytes<=d.canonicalRawBytes,'Expanded literal context exceeds canonical byte pin');
          return [d.kind,r[0],r[1],v.contexts[index],r[3]];
        });
        requireSplit(!dictionary||nextContext===v.contexts.length,'Unused literal context dictionary entry');
        requireSplit(!dictionary||canonicalBytes===d.canonicalRawBytes,'Expanded literal context canonical byte pin differs');
        requireSplit(!m.hasDetails||Object.keys(v.details).every(k=>ids.has(k.slice(d.kind.length+1))),'Unmatched factored shard detail');
        const exact=new TextEncoder().encode(JSON.stringify(v));
        await verified(exact,d.rawBytes,d.rawSha256,signal);
        shard={version:1,revision:p.revision,rows,...(m.hasDetails?{details:v.details}:{})};
        await verified(new TextEncoder().encode(JSON.stringify(shard)),d.canonicalRawBytes,d.canonicalRawSha256,signal);
      }
      combined.rows.push(...shard.rows);
      for(const [key,value] of Object.entries(shard.details||{})){
        requireSplit(!Object.hasOwn(combined.details,key),'Duplicate early split detail');
        combined.details[key]=value;
      }
    }
    if(kind===null){
      const source=new TextEncoder().encode(JSON.stringify(combined)+(m.trailingNewline?'\n':''));
      await verified(source,p.splitSourceBytes,p.splitSourceSha256,signal);
    }
    const index=create(combined);
    // A scoped index is safe only for queries the native parser binds to
    // the same kind; callers must not transfer it as a complete index.
    return {index,kind,complete:kind===null,requests:1+selected.length,bytes:p.splitManifestBytes+selected.reduce((n,d)=>n+d.gzipBytes,0)};
  }
  async function load(fetcher=globalThis.fetch,{signal=null,marker=markerValue()}={}){
    if(typeof fetcher!=='function')throw Error('Search projection fetch unavailable');
    cancelled(signal);
    const splitNode=globalThis.document?.querySelector?.('meta[name="'+EARLY_SPLIT_MARKER+'"]');
    // Respect the explicit existing gzip transport when it is configured.
    // Otherwise, the generated current-edition split avoids a multi-MB raw
    // typed-navigation fetch, with the same complete rank and source scope.
    if(marker==null&&splitNode){
      let pin;try{pin=splitPin(JSON.parse(globalThis.document?.querySelector?.('meta[name="dosije-early-navigation"]')?.content));}
      catch{throw immutableFailure('Invalid early split authority');}
      requireSplit(splitNode.content===pin.splitSha256,'Early split marker differs');
      return (await loadSplit(fetcher,{pin,signal})).index;
    }
    const parse=raw=>{try{return create(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)));}catch(error){if(marker!=null&&!(error instanceof RangeError))throw immutableFailure(error.message);throw error;}};
    if(marker==null){
      // The unmarked stock path remains exactly one ordinary JSON fetch.
      const response=signal?await fetcher(ASSET,{signal}):await fetcher(ASSET);
      if(!response.ok)throw Error('Public search projection unavailable');
      const declared=Number(response.headers?.get?.('content-length')||0);
      if(declared>MAX_BYTES)throw Error('Public search projection exceeds budget');
      return parse(await readStream(response.body,MAX_BYTES,declared,signal));
    }
    const pin=transportPin(marker),opts={cache:'no-store',mode:'same-origin',redirect:'error',...(signal?{signal}:{})};
    if(!globalThis.crypto?.subtle)throw Error('Public search digest unavailable');
    if(typeof globalThis.DecompressionStream!=='function'){
      // Explicit capability fallback: never request gzip and JSON for one load.
      const response=await fetcher(ASSET,opts);
      if(!response.ok)throw Error('Public search projection unavailable');
      return parse(await verified(await readStream(response.body,pin.rawBytes,0,signal,true),pin.rawBytes,pin.rawSha256,signal));
    }
    const response=await fetcher('public-navigation-search-index-'+pin.gzipSha256+'.json.gz',opts);
    if(!response.ok)throw Error('Public search gzip projection unavailable');
    // HTTP codings may describe the stored gzip itself or outer transfer
    // encodings. Fetch exposes only the decoded HTTP body. Raw JSON proves
    // the exact raw pin (not the original compressed octets); a remaining
    // gzip carrier must prove its exact packed pin before one decode.
    // Neither branch may issue a second request on corruption.
    const encoding=(response.headers?.get?.('content-encoding')||'').trim().toLowerCase();
    const codings=encoding?encoding.split(',').map(value=>value.trim()):[];
    if(codings.some(value=>!['gzip','x-gzip','br','deflate','zstd','identity'].includes(value)))
      throw Error('Unsupported public search HTTP content encoding');
    const httpDecoded=codings.some(value=>value!=='identity');
    const body=await readStream(response.body,httpDecoded?Math.max(pin.rawBytes,pin.gzipBytes):pin.gzipBytes,0,signal,true);
    if(httpDecoded&&!(body[0]===0x1f&&body[1]===0x8b))
      return parse(await verified(body,pin.rawBytes,pin.rawSha256,signal));
    const packed=await verified(body,pin.gzipBytes,pin.gzipSha256,signal);
    const raw=await readStream(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')),pin.rawBytes,0,signal,true);
    return parse(await verified(raw,pin.rawBytes,pin.rawSha256,signal));
  }
  // Optional standalone landing Find. The generated stage alone installs the
  // marker and live SRI-pinned module; marker-free stock has no new host or
  // listeners. Light owns all data verification/fetch coalescing, and the
  // ordinary application still owns its full ranking and explicit graph work.
  function installEarlyHost(root=globalThis){
    const doc=root.document,selector='meta[name="dosije-early-navigation"]';
    if(!doc?.querySelector?.(selector)||root.DOSIJE_EARLY_NAV_HOST||!doc.createElement)return null;
    let active=null,sequence=0,deferredIdle=null;
    const observedHash=()=>root.location?.hash??'';
    const home=hash=>hash===''||hash==='#'||hash==='#/';
    const stamp=()=>{
      const node=doc.querySelector(selector),marker=node?.content;
      if(typeof marker!=='string')return null;
      try{
        const parsed=JSON.parse(marker);
        if(!parsed||parsed.version!==1||typeof parsed.revision!=='string'||!/^[a-f0-9]{64}$/.test(parsed.revision)||
          typeof parsed.gzipSha256!=='string'||!/^[a-f0-9]{64}$/.test(parsed.gzipSha256)||
          parsed.path!=='route-slices/'+parsed.gzipSha256+'.json.gz')return null;
        const splitNode=doc.querySelector('meta[name="'+EARLY_SPLIT_MARKER+'"]');
        const extended=['splitSha256','splitManifestBytes','splitGzipBytes','splitRawBytes','splitSourceSha256','splitSourceBytes'].some(k=>Object.hasOwn(parsed,k));
        // A genuine v1 marker has neither extension nor activation. A split
        // edition must have both, otherwise limited signs are not its scope.
        if(extended!==Boolean(splitNode))return null;
        if(splitNode){splitPin(parsed);if(splitNode.content!==parsed.splitSha256)return null;}
        return {node,marker,revision:parsed.revision,path:parsed.path,splitNode:splitNode??null,splitMarker:splitNode?.content??null};
      }catch{return null;}
    };
    const current=s=>active===s&&!s.closed&&observedHash()===s.hash&&doc.querySelector(selector)===s.markerNode&&s.markerNode.content===s.marker&&
      (doc.querySelector('meta[name="'+EARLY_SPLIT_MARKER+'"]')??null)===s.splitNode&&(!s.splitNode||s.splitNode.content===s.splitMarker);
    const scoped=(s,scope)=>current(s)&&scope&&scope.hash===s.hash&&scope.revision===s.revision&&scope.marker===s.marker;
    const element=(tag,cls,text)=>{
      const node=doc.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;
    };
    const releaseIdle=()=>{
      const callback=deferredIdle;deferredIdle=null;
      if(callback)callback();
    };
    function discard(s,{focus=false,resume=false}={}){
      if(active!==s)return;
      active=null;s.closed=true;s.previewEpoch++;s.observer?.disconnect();
      // Close first (native dialog restores modal document state). On takeover
      // the application, not the old launcher, owns the next focus target.
      try{if(s.dialog.open)s.dialog.close();}catch{}
      if(s.dialog.parentNode)s.dialog.parentNode.removeChild(s.dialog);
      if(focus&&s.opener?.isConnected!==false)s.opener?.focus?.();
      if(resume)releaseIdle();else deferredIdle=null;
    }
    const alive=s=>{if(current(s))return true;if(active===s)discard(s,{resume:true});return false;};
    const scopeOf=s=>Object.freeze({hash:s.hash,revision:s.revision,marker:s.marker});
    const focusOf=s=>{
      const position=s.links.findIndex(link=>link===doc.activeElement||link.contains?.(doc.activeElement));
      const hit=s.hits[position];return hit?Object.freeze({type:hit.type,id:hit.id,href:hit.href}):null;
    };
    const queryReceipt=s=>({scope:scopeOf(s),query:s.query,opener:s.opener,session:s.id,
      lateRequested:s.lateRequested,explicitRegularSearch:s.explicitRegularSearch,fullRequested:false});
    const verified=s=>{try{return !!s.receipt&&root.DOSIJE_LIGHT?.earlyNavigationVerified?.(s.receipt)===true;}catch{return false;}};
    function readyReceipt(scope,transfer){
      const s=active;
      if(!s||!alive(s)||!scoped(s,scope)||!s.index)return null;
      if(!verified(s)){previewFailure(s);return null;}
      // The app's later ordinary Find may receive a different query. Keep
      // the typed query but never transfer a single-kind index as complete.
      const transferable=!(s.splitNode&&s.receipt?.kind);
      const receipt=Object.freeze({...queryReceipt(s),revision:s.revision,marker:s.marker,path:s.path,
        index:transferable?s.index:null,orderedHits:transferable?s.hits:[],focus:transferable?focusOf(s):null});
      if(transfer)discard(s);
      return receipt;
    }
    function pendingReceipt(scope,transfer){
      const s=active;
      if(!s||!alive(s)||!scoped(s,scope)||s.index)return null;
      const receipt=Object.freeze({...queryReceipt(s),previewState:s.previewState});
      if(transfer)discard(s);
      return receipt;
    }
    // A normal ranked finder follows the first painted, non-empty early
    // query (also if its bounded selection has zero hits). This is NOT the
    // whole graph / document-number action. Explicit close in either frame
    // cancels the intent; generated home-first rechecks current at opener.click.
    function scheduleLate(s){
      if(!current(s)||!s.index||!s.query.trim()||s.lateRequested||s.lateFailed)return;
      const epoch=s.previewEpoch,query=s.query;
      const guarded=()=>current(s)&&s.previewEpoch===epoch&&s.query===query&&!s.lateRequested&&!s.lateFailed;
      const run=()=>{if(guarded())startLate(s,false);};
      if(typeof root.requestAnimationFrame==='function')root.requestAnimationFrame(()=>{if(guarded())root.requestAnimationFrame(run);});
      else if(typeof root.setTimeout==='function')root.setTimeout(run,0);
      else Promise.resolve().then(run);
    }
    function lateStatus(s){
      if(!current(s))return;
      s.regular.disabled=s.lateRequested;
      s.regular.textContent=s.lateFailed?'Понови отварање редовне претраге':'Отвори редовну претрагу';
      s.lateStatus.textContent=s.lateRequested?'Учитавање редовне рангиране претраге… Рани избор остаје видљив.':
        s.lateFailed?'Редовна претрага није доступна. Рани избор остаје ограничен; покушајте поново.':
        'Редовни рангирани списак следи после брзог избора.';
    }
    function startLate(s,explicit){
      if(!current(s)||s.lateRequested||s.lateFailed&&!explicit)return;
      s.lateRequested=true;s.lateFailed=false;s.explicitRegularSearch=explicit;lateStatus(s);
      const fail=()=>{if(!current(s))return;s.lateRequested=false;s.lateFailed=true;lateStatus(s);};
      try{
        const result=s.loadLegacy({scope:scopeOf(s),current:()=>current(s)});
        if(result===false)fail();else if(result&&typeof result.then==='function')Promise.resolve(result).then(value=>{if(value===false)fail();},fail);
      }catch{fail();}
    }
    function previewFailure(s){
      if(!current(s))return;
      s.index=null;s.receipt=null;s.previewEpoch++;s.previewState='error';s.hits=Object.freeze([]);s.links=[];s.results.replaceChildren();
      s.status.textContent='Брзи навигациони избор није доступан. Отворите редовну претрагу или покушајте поново.';
      s.retry.hidden=false;
    }
    function safeHit(hit,query){
      if(!hit||typeof hit.type!=='string'||typeof hit.id!=='string'||typeof hit.title!=='string'||typeof hit.typeLabel!=='string'||typeof hit.why!=='string'||typeof hit.href!=='string')return false;
      const target=href(hit.type,hit.id);
      if(!target)return false;
      if(hit.href===target)return true;
      const parsed=parse(query);
      return !!parsed&&hit.direct===false&&hit.canonicalHref===target&&hit.href==='#/pretraga?q='+enc(parsed.text)+'&pregled='+enc(hit.type+':'+hit.id);
    }
    function render(s){
      if(!current(s))return;
      s.previewEpoch++;s.links=[];s.hits=Object.freeze([]);s.results.replaceChildren();
      if(s.previewState==='error'){previewFailure(s);return;}
      if(!s.index){
        s.status.textContent=s.splitNode&&!s.query.trim()?'Упишите име, назив, предмет, општину или годину.':'Проверавамо ограничени јавни навигациони избор…';
        return;
      }
      if(!verified(s)){previewFailure(s);return;}
      const query=s.query;
      if(!query.trim()){
        s.status.textContent='Упишите име, назив, предмет, општину или годину.';
        return;
      }
      let hits;
      try{
        hits=s.index.search(query,20);
        if(!Array.isArray(hits)||hits.length>20||hits.some(hit=>!safeHit(hit,query)))throw Error('Invalid early navigation hits');
      }catch{previewFailure(s);return;}
      s.hits=Object.freeze(hits.map(hit=>Object.freeze({...hit})));
      // Literal native rank order, type, why and exact canonical/summary link;
      // no sorting, identity merging, inferred source or extra fetch here.
      for(const hit of s.hits){
        const link=element('a','public-navigation-search-result search-result');
        link.setAttribute('href',hit.href);link.setAttribute('data-result-type',hit.type);link.setAttribute('data-result-id',hit.id);
        const body=element('div'),title=element('strong','',hit.title),detail=element('small','',hit.typeLabel+' · '+hit.why+
          (hit.direct===false?' · Сажетак са извором; пуни приказ није у издању.':''));
        body.append(title,detail);link.append(body);s.results.append(link);s.links.push(link);
      }
      s.status.textContent=s.hits.length?'Ограничени навигациони избор ('+s.hits.length+'); није цео регистар нити рангирани списак.':
        'У брзом избору нема погодака; ово није цео списак.';
      scheduleLate(s);
    }
    function loadEarly(s){
      if(!current(s))return;
      const kind=s.splitNode?parse(s.query)?.kind??null:null;
      if(s.splitNode&&!s.query.trim()){s.attempt++;s.index=null;s.receipt=null;s.previewState='idle';s.requestedKind=null;render(s);return;}
      const attempt=++s.attempt;s.requestedKind=kind;s.previewState='pending';s.index=null;s.receipt=null;s.retry.hidden=true;render(s);
      Promise.resolve().then(()=>{
        if(!alive(s)||s.attempt!==attempt)return null;
        return root.DOSIJE_LIGHT.earlyNavigation({hash:s.hash,revision:s.revision,...(s.splitNode?{query:s.query}:{}),current:()=>current(s)&&s.attempt===attempt});
      }).then(receipt=>{
        if(!alive(s)||s.attempt!==attempt)return;
        if(!receipt||receipt.revision!==s.revision||receipt.marker!==s.marker||receipt.path!==s.path||
          receipt.index?.revision!==s.revision||typeof receipt.index.search!=='function'||(s.splitNode&&(receipt.kind!==kind||receipt.complete!==(kind===null))))throw Error('Early navigation receipt mismatch');
        s.receipt=receipt;if(!verified(s))throw Error('Unverified early navigation receipt');
        s.index=receipt.index;s.previewState='ready';s.retry.hidden=true;render(s);
      }).catch(()=>{if(current(s)&&s.attempt===attempt)previewFailure(s);});
    }
    function open({opener,loadLegacy}={}){
      if(active){
        if(current(active)){active.input.focus();return true;}
        discard(active);
      }
      const hash=observedHash(),pin=stamp();
      if(!home(hash)||!pin||typeof root.DOSIJE_LIGHT?.earlyNavigation!=='function'||typeof root.DOSIJE_LIGHT?.earlyNavigationVerified!=='function'||typeof loadLegacy!=='function'||!doc.body)return false;
      const dialog=element('dialog','modal search-dialog');
      if(typeof dialog.showModal!=='function')return false;
      const id='dosije-early-find-'+(++sequence),box=element('div','search-box'),title=element('h2','sr-only','Брза претрага јавних путоказа');
      title.id=id+'-title';dialog.setAttribute('aria-labelledby',title.id);
      const input=element('input');input.type='search';input.maxLength=MAX_QUERY;input.autocomplete='off';input.placeholder='Име, компанија, предмет, година…';
      input.setAttribute('aria-label','Брза претрага јавних путоказа');input.setAttribute('aria-controls',id+'-results');input.setAttribute('aria-describedby',id+'-status');
      const close=element('button','','Затвори');close.type='button';close.setAttribute('aria-label','Затвори претрагу');box.append(input,close);
      const status=element('p','search-foot');status.id=id+'-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
      const results=element('div','search-results');results.id=id+'-results';results.setAttribute('aria-label','Брзи навигациони избор');
      const foot=element('div','search-foot'),boundary=element('p','','Цео регистар функција, потпуни списак догађаја и рангирана претрага још нису учитани. ↑ ↓ бира резултат · Enter отвара · Esc затвара.');
      const late=element('p');late.setAttribute('role','status');late.setAttribute('aria-live','polite');
      const regular=element('button','button secondary','Отвори редовну претрагу');regular.type='button';
      const retry=element('button','button secondary','Понови брзи избор');retry.type='button';retry.hidden=true;
      foot.append(boundary,late,regular,retry);dialog.append(title,box,status,results,foot);
      const s={id,hash,revision:pin.revision,marker:pin.marker,path:pin.path,markerNode:pin.node,splitNode:pin.splitNode,splitMarker:pin.splitMarker,requestedKind:null,opener,loadLegacy,dialog,input,status,results,regular,retry,lateStatus:late,
        query:'',previewState:'pending',index:null,receipt:null,hits:Object.freeze([]),links:[],attempt:0,previewEpoch:0,lateRequested:false,lateFailed:false,explicitRegularSearch:false,closed:false};
      active=s;
      const exit=()=>discard(s,{focus:true,resume:true});
      close.addEventListener('click',exit);
      dialog.addEventListener('cancel',event=>{event.preventDefault();exit();});
      dialog.addEventListener('close',()=>{if(active===s)exit();});
      input.addEventListener('input',()=>{if(current(s)){
        s.query=input.value;
        if(s.splitNode){
          const kind=parse(s.query)?.kind??null;
          if(!s.query.trim()||s.requestedKind!==kind||!s.index&&s.previewState!=='pending')return loadEarly(s);
        }
        render(s);
      }});
      retry.addEventListener('click',()=>{if(current(s))loadEarly(s);});
      regular.addEventListener('click',()=>startLate(s,true));
      dialog.addEventListener('keydown',event=>{
        if(!current(s))return;
        if(event.key==='Escape'){event.preventDefault();exit();return;}
        const position=s.links.findIndex(link=>link===doc.activeElement||link.contains?.(doc.activeElement)),onInput=doc.activeElement===input;
        if((event.key==='ArrowDown'||event.key==='ArrowUp')&&(onInput||position!==-1)&&s.links.length){
          event.preventDefault();
          if(event.key==='ArrowUp'&&position===0){input.focus();return;}
          const next=onInput?(event.key==='ArrowDown'?0:s.links.length-1):Math.max(0,Math.min(s.links.length-1,position+(event.key==='ArrowDown'?1:-1)));
          s.links[next].focus();
        }else if(event.key==='Enter'&&onInput&&s.links.length){event.preventDefault();s.links[0].click();}
      });
      try{doc.body.append(dialog);dialog.showModal();input.focus();}
      catch{discard(s);return false;}
      lateStatus(s);
      // Any mutation of this exact marker node (even content restored before
      // the observer runs) invalidates the active session. Unrelated app
      // scripts/head elements are not a marker mutation.
      if(typeof root.MutationObserver==='function'&&doc.head){
        s.observer=new root.MutationObserver(records=>{
          if(active===s&&(!current(s)||records.some(record=>record.type==='attributes'&&(record.target===s.markerNode||record.target===s.splitNode)||
              record.type==='childList'&&Array.from(record.removedNodes||[]).some(node=>node===s.markerNode||node.contains?.(s.markerNode)||s.splitNode&&(node===s.splitNode||node.contains?.(s.splitNode))))))
            discard(s,{resume:true});
        });
        s.observer.observe(doc.head,{subtree:true,childList:true,attributes:true,attributeFilter:['content','name']});
      }
      loadEarly(s);return true;
    }
    // Hashchange/popstate invalidates even an ABA route transition that has
    // returned to the original hash by the time an async result arrives.
    const routeChanged=()=>{if(active)discard(active,{resume:true});};
    root.addEventListener?.('hashchange',routeChanged);root.addEventListener?.('popstate',routeChanged);
    root.DOSIJE_EARLY_FIND=Object.freeze({current:scope=>readyReceipt(scope,false),takeover:scope=>readyReceipt(scope,true),
      pending:scope=>pendingReceipt(scope,false),takeoverPending:scope=>pendingReceipt(scope,true)});
    root.DOSIJE_EARLY_NAV_HOST=Object.freeze({open,deferIdle(callback){
      if(!active||!alive(active))return false;
      if(typeof callback==='function'&&!deferredIdle)deferredIdle=callback;
      return true;
    }});
    return root.DOSIJE_EARLY_NAV_HOST;
  }
  return Object.freeze({ASSET,MAX_BYTES,MAX_QUERY,create,load,loadSplit,splitPin,queryKind:query=>parse(query)?.kind??null,installEarlyHost});
});
