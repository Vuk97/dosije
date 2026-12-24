/* Independent public navigation index. Query never fetches a graph or raw source. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DOSIJE_PUBLIC_NAVIGATION_SEARCH=api;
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
  async function load(fetcher=globalThis.fetch,{signal=null,marker=markerValue()}={}){
    if(typeof fetcher!=='function')throw Error('Search projection fetch unavailable');
    cancelled(signal);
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
  return Object.freeze({ASSET,MAX_BYTES,MAX_QUERY,create,load});
});
