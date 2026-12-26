/* Single exact parser and resource loader for both Corpus Atlas hosts. */
((w)=>{
'use strict';
const route='#/istrazivanje?view=korpus-mapa', workbench='#/istrazivanje?view=korpus';
const defaults=Object.freeze({axis:'theme',q:'',page:1});
function routeValue(hash){
    if(typeof hash!=='string')return 0;
    const at=hash.indexOf('?');if(at<0||!['#/istrazivanje','#istrazivanje'].includes(hash.slice(0,at)))return 0;
    const raw=hash.slice(at+1),params=new URLSearchParams(raw);
    if(hash===route)return defaults;
    if(!params.getAll('view').includes('korpus-mapa')&&!new URLSearchParams(raw.split('?',1)[0]).getAll('view').includes('korpus-mapa')&&!hash.startsWith(route+'&'))return 0;
    if(!hash.startsWith(route+'&')||hash.length>320||/[?#]/.test(raw)||raw.split('&').some(part=>!part.includes('=')||part.startsWith('=')))return -1;
    const keys=[...params.keys()], axis=params.get('axis'),q=params.get('q'),page=params.get('page'),theme=params.get('theme'),outlet=params.get('outlet');
    if(keys.some(k=>!['view','axis','q','page','theme','outlet'].includes(k)||params.getAll(k).length!==1)||
       axis!==null&&!['theme','outlet','year','resources','publisher','date','topic','coverage'].includes(axis)||q!==null&&(q.length>96||/[\u0000-\u001f\u007f-\u009f]/.test(q))||
       page!==null&&!/^[1-9][0-9]{0,4}$/.test(page))return -1;
    if(axis==='coverage'&&(q!==null&&!/^[a-z0-9][a-z0-9_-]{0,119}$/.test(q)||page!==null&&page!=='1'))return -1;
    if((theme!==null||outlet!==null)&&(axis!=='outlet'||!theme||!outlet||
       !/^[a-z0-9][a-z0-9_-]{0,119}$/.test(theme)||!/^[a-z0-9][a-z0-9_-]{0,119}$/.test(outlet)))return -1;
    return {axis:axis||'theme',q:q||'',page:page===null?1:Number(page),...(theme!==null?{theme,outlet}:{})};
}
const parse=hash=>{const result=routeValue(hash);return result&&typeof result==='object'?result:null;};
const classify=hash=>{const result=routeValue(hash);return typeof result==='object'?1:result;};
let promise;
function load(){
  if(promise)return promise;
    const pin='2ca57996cbd4208a3dfadc8ef3aa0053f2a503e380ddbd2e2e846163ee2cd563', ceiling=98304;
    const asset=(tag,attrs)=>new Promise((resolve,reject)=>{
      const node=w.document.createElement(tag);
      for(const [k,v] of Object.entries(attrs))node[k]=v;
      node.onload=()=>{if(tag==='script')node.remove();resolve();};
      node.onerror=()=>{node.remove();reject(Error('atlas asset'));};w.document.head.append(node);
    });
    const data=(async()=>{
      if(!w.crypto?.subtle)throw Error('atlas crypto unavailable');
      const response=await w.fetch('corpus-atlas-data.json',{credentials:'same-origin',redirect:'error'});
      if(!response.ok||!response.body?.getReader||Number(response.headers.get('content-length')||0)>ceiling)throw Error('atlas data response');
      const read=response.body.getReader(),chunks=[];let size=0;
      for(;;){const next=await read.read();if(next.done)break;size+=next.value.byteLength;if(size>ceiling){await read.cancel();throw Error('atlas data ceiling');}chunks.push(next.value);}
      const bytes=new Uint8Array(size);let offset=0;
      for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
      const sum=Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
      if(sum!==pin)throw Error('atlas data integrity');
      return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    })();
  promise=Promise.all([asset('script',{src:'scene-corpus-atlas.js',integrity:'sha256-ePcFdYUMs54J2oQwv03mh5lCg52MEijtOGNXKN/365A='}),asset('link',{rel:'stylesheet',href:'scene-corpus-atlas.css',integrity:'sha256-DwuWxGhZ1pTDcjf644e8iB9cqW4Mgu8DDuMFpPmR0IQ='}),data])
    .then(([, ,value])=>{if(w.DOSIJE_CORPUS_ATLAS?.route!==route)throw Error('atlas module');return value;});
  return promise;
}
const api=Object.freeze({route,workbench,parse,classify,load});
if(typeof module==='object'&&module.exports)module.exports=api;else w.DOSIJE_CORPUS_ATLAS_LOADER=api;
})(typeof window==='undefined'?globalThis:window);
