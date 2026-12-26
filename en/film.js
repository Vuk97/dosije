/* English Film: a silent, timed visual sequence of the exact English Priča rows.
   All drawing and optional video encoding happen locally. No audio path. */
(function (root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else api.start(root);
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const FPS=30, PACE=21, ID=/^[a-z0-9][a-z0-9-]{0,120}$/, FORMATS=['9x16','1x1','16x9'];
  const need=(ok,msg)=>{if(!ok)throw Error(msg);};
  const pad=(n,l=2)=>String(n).padStart(l,'0');
  const clock=(ms,mark=',')=>`${pad(Math.floor(ms/3600000))}:${pad(Math.floor(ms/60000)%60)}:${pad(Math.floor(ms/1000)%60)}${mark}${pad(ms%1000,3)}`;
  const displayTime=ms=>`${Math.floor(ms/60000)}:${pad(Math.floor(ms/1000)%60)}`;

  // Preserve every UTF-16 unit, including spaces and long unbreakable tokens.
  // Prefer a word boundary, but never discard, hyphenate or reconstruct text.
  function pieces(text,limit){
    need(typeof text==='string'&&Number.isInteger(limit)&&limit>=2,'text split');
    const out=[];let at=0;
    while(at<text.length){
      let end=Math.min(text.length,at+limit);
      if(end<text.length){
        const prev=text.charCodeAt(end-1),next=text.charCodeAt(end);
        if(prev>=0xd800&&prev<=0xdbff&&next>=0xdc00&&next<=0xdfff)end--;
        const space=text.lastIndexOf(' ',end-1);if(space>=at+Math.floor(limit/2))end=space+1;
      }
      need(end>at,'unbreakable text');out.push(text.slice(at,end));at=end;
    }
    need(out.join('')===text&&out.every(x=>x.length<=limit),'exact text split');return out;
  }
  function sourceLine(ids, sources){
    if(!ids.length)return '';
    const labels=ids.map(id=>{const s=sources[id];need(s&&s.id===id,'source');const label=[s.publisher||s.title,s.date].filter(Boolean).join(', ');return label.length<=72?label:id;});
    const unique=[...new Set(labels)];return (ids.length===1?'Source: ':'Sources: ')+unique[0]+(ids.length>1?' · +'+(ids.length-1)+' (see transcript)':'');
  }
  function script(story){
    need(story&&ID.test(story.id)&&typeof story.title==='string'&&Array.isArray(story.cards),'story');
    const scenes=[],witness=[];let cursor=0;
    function scene({k='sta',head,text='',sub='',ids=[],from=null,chunk=null,note=''}){
      const source=sourceLine(ids,story.sources);
      // Stock layout consumes the same scene shape for preview and file.
      const s={k,id:'scene-'+(scenes.length+1),name:head,head,text,sub,stage:'',note,source,title:'',rows:[],ids,from,chunk};
      if(k==='neznamo')s.rows=[{t:text}];
      if(k==='druga')s.by='';
      const shown=[head,k==='uvod'?sub:text,note,source].filter(Boolean);
      const parts=shown.flatMap(x=>pieces(x,84));need(parts.length,'empty scene');
      const lengths=parts.map(x=>Math.max(1000,Math.ceil(x.length*1000/PACE)));
      const sum=lengths.reduce((a,b)=>a+b,0);if(sum<3000)lengths[lengths.length-1]+=3000-sum;
      s.start=cursor;s.cues=parts.map((text,n)=>{const start=cursor;cursor+=lengths[n];return {start,end:cursor,text};});
      s.duration=cursor-s.start;scenes.push(s);
    }
    scene({k:'uvod',head:story.title,sub:'A silent film from the English case cards',note:'Translation of the Serbian record; not certified.'});
    for(let ci=0;ci<story.cards.length;ci++){
      const card=story.cards[ci];
      for(let ri=0;ri<card.rows.length;ri++){
        const row=card.rows[ri],raw=[row.name,row.date,row.dateNote,row.text].filter(Boolean).join(' · '),chunks=pieces(raw,140);
        const first=scenes.length;
        for(const chunk of chunks)scene({k:card.key==='ne-znamo'?'neznamo':card.key==='druga'?'druga':'sta',head:card.title,text:chunk,ids:[...row.sources],from:[ci,ri],chunk,note:card.key==='ko'?'A role in a case does not establish guilt.':''});
        witness.push({card:ci,row:ri,first,count:chunks.length,raw});
      }
    }
    scene({head:'Check the record',text:'Read the full English case and its sources. The Serbian record applies if the translations differ.'});
    return {id:story.id,title:story.title,edition:story.edition,total:cursor,scenes,witness};
  }
  function srt(reel){return reel.scenes.flatMap(s=>s.cues).map((c,n)=>`${n+1}\r\n${clock(c.start)} --> ${clock(c.end)}\r\n${c.text}\r\n`).join('\r\n');}
  function transcript(story){
    const out=[story.title,'Edition of '+story.edition,'English translation of the Serbian record; not certified.',''];
    for(const card of story.cards){out.push(card.title);for(const r of card.rows){if(r.name)out.push(r.name);if(r.date)out.push(r.date);if(r.dateNote)out.push('Date: '+r.dateNote);out.push(r.text);for(const id of r.sources){const s=story.sources[id];out.push([s.id,s.publisher,s.title,s.date].filter(Boolean).join(' · '),s.url);}out.push('');}}
    return out.join('\r\n');
  }
  function atScene(reel,ms){let n=0;while(n<reel.scenes.length-1&&ms>=reel.scenes[n+1].start)n++;return n;}
  function atCaption(scene,ms){return (scene.cues.find(c=>ms>=c.start&&ms<c.end)||scene.cues[scene.cues.length-1]).text;}
  function plans(E,reel,format,measure){
    need(FORMATS.includes(format)&&E?.FORMATS?.[format]&&typeof E.layout==='function','format');
    const all=reel.scenes.map(s=>E.layout(s,format,measure));
    return all.some(p=>p.over||!Number.isFinite(p.W)||!Number.isFinite(p.H)||p.W<=0||p.H<=0)?null:all;
  }
  // The stock layout's drawing plan is shared by the on-screen preview and
  // every encoded picture; these four item types cover our text-only scenes.
  function paint(ctx,plan,reel,ms){
    const {F,C}=plan;ctx.globalAlpha=1;ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.fillStyle=C.bg;ctx.fillRect(0,0,F.W,F.H);
    for(const item of plan.items){
      ctx.fillStyle=item.fill;
      if(item.k==='text'){ctx.font=item.face;item.lines.forEach((line,n)=>ctx.fillText(line,item.x,item.y+n*item.step+item.step/2+item.size*.34));}
      else if(item.k==='rule'||item.k==='edge'){ctx.fillRect(item.x,item.y,item.w,item.h);}
      else if(item.k==='box'){ctx.fillRect(item.x,item.y,item.w,item.h);ctx.fillStyle=item.edge;ctx.fillRect(item.x,item.y,10,item.h);}
      else throw Error('unsupported visual item');
    }
    ctx.font='800 40px Georgia, serif';ctx.fillStyle=C.strong;ctx.fillText('Dosije.',F.x,F.bar+36);
    ctx.fillStyle=C.line;ctx.fillRect(F.x,F.web-6,F.w,6);ctx.fillStyle=C.accent;ctx.fillRect(F.x,F.web-6,F.w*Math.max(0,Math.min(1,ms/reel.total)),6);
  }
  function configList(format,kind,E){
    const F=E.FORMATS[format],width=F.W,height=F.H,base={width,height,bitrate:Math.round(width*height*1.7),framerate:FPS};
    return (kind==='mp4'?['avc1.640028','avc1.4d0028','avc1.42e028']:['vp09.00.40.08','vp8']).map(codec=>({...base,codec,...(kind==='mp4'?{avc:{format:'avc'}}:{})}));
  }
  function verifyVideo(win,blob,width,height,total){
    return new Promise(resolve=>{
      const video=win.document.createElement('video'),url=win.URL.createObjectURL(blob);let settled=false,timer;
      const finish=ok=>{if(settled)return;settled=true;win.clearTimeout(timer);video.removeAttribute('src');win.URL.revokeObjectURL(url);resolve(ok);};
      timer=win.setTimeout(()=>finish(false),6000);video.preload='metadata';video.onerror=()=>finish(false);
      video.onloadedmetadata=()=>finish(video.videoWidth===width&&video.videoHeight===height&&Number.isFinite(video.duration)&&video.duration>0&&Math.abs(video.duration-total)<.15);
      video.src=url;
    });
  }
  async function encodeSilent(win,E,M,reel,format,all,check,progress){
    if(!win.VideoEncoder||!win.VideoFrame||!win.Blob||!M||!all)return null;
    const frames=Math.ceil(reel.total*FPS/1000);need(Number.isSafeInteger(frames)&&frames>0,'frame count');
    for(const kind of ['mp4','webm']){
      for(const c of configList(format,kind,E)){
        check();let supported;try{supported=await win.VideoEncoder.isConfigSupported(c);}catch{continue;}check();if(supported?.supported!==true)continue;
        const samples=[];let desc=null,failed=null,encoder=null,blob=null;
        try{
          encoder=new win.VideoEncoder({error:e=>{failed=e;},output:(chunk,meta)=>{
            const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);samples.push({data,key:chunk.type==='key',ts:chunk.timestamp,dur:1e6/FPS});
            const d=meta?.decoderConfig?.description;if(d)desc=new Uint8Array(d instanceof ArrayBuffer?d.slice(0):d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength));
          }});
          encoder.configure(c);const canvas=win.document.createElement('canvas');canvas.width=c.width;canvas.height=c.height;const ctx=canvas.getContext('2d',{alpha:false});need(ctx,'canvas');
          for(let n=0;n<frames;n++){
            check();if(failed)throw failed;const ms=n*1000/FPS;paint(ctx,all[atScene(reel,ms)],reel,ms);
            const frame=new win.VideoFrame(canvas,{timestamp:Math.round(n*1e6/FPS),duration:Math.round(1e6/FPS)});try{encoder.encode(frame,{keyFrame:n%(FPS*2)===0});}finally{frame.close();}
            if(n%15===0){progress(n/frames);await new Promise(done=>win.setTimeout(done,0));check();}
            for(let wait=0;encoder.encodeQueueSize>6&&!failed;wait++){need(wait<3000,'encoder stalled');await new Promise(done=>win.setTimeout(done,5));check();}
          }
          await encoder.flush();check();if(failed)throw failed;
          const expected=new Set(Array.from({length:frames},(_,n)=>Math.round(n*1e6/FPS)));
          need(samples.length===frames&&samples.every(s=>s.data.length>0&&expected.delete(s.ts))&&expected.size===0&&(kind!=='mp4'||desc?.length),'incomplete pictures');
          // The mux receives exactly one picture track; never a sound track.
          const video={width:c.width,height:c.height,desc,codec:c.codec==='vp8'?'V_VP8':'V_VP9',samples};
          blob=new win.Blob(kind==='mp4'?M.mp4(video,null):M.webm(video,null),{type:'video/'+kind});
          need(blob.size>1000,'empty video');check();if(!await verifyVideo(win,blob,c.width,c.height,frames/FPS))continue;check();
          return {blob,kind,width:c.width,height:c.height,duration:frames/FPS};
        }catch(e){if(e?.cancelled)throw e;}
        finally{if(encoder&&encoder.state!=='closed')encoder.close();}
      }
    }
    return null;
  }

  function start(win){
    const doc=win.document,T=win.DOSIJE_TISINA,P=win.DOSIJE_EN_PRICA,E=win.DOSIJE_FILM,M=win.DOSIJE_MUX,href=win.location.href;
    const el=id=>doc.getElementById(id),status=el('status'),directory=el('directory'),film=el('film');
    const still=()=>win.location.href===href;
    const safe=x=>typeof x==='string'?!T.hits(x):!x||typeof x!=='object'||Object.entries(x).every(([k,v])=>!T.hits(k)&&safe(v));
    const allowed=x=>T&&typeof T.hits==='function'&&typeof T.quiet==='function'&&(!T.quiet()||safe(x));
    let stop=()=>{},forget=()=>{};
    const hold=()=>{stop();forget();directory.hidden=true;film.hidden=true;status.textContent='This film is not available. Read the English case pages instead.';};
    const add=(parent,tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n;};
    async function read(name){
      const url=new URL(name,href);need(still()&&allowed(url.href),'held');
      const r=await win.fetch(url.href,{credentials:'same-origin',redirect:'error'});
      need(still()&&r?.ok===true&&r.redirected===false&&r.url===url.href,'response');
      const data=await r.json();need(still()&&allowed(data),'held');return data;
    }
    async function open(){
      const url=new URL(href);if(!url.pathname.endsWith('/en/film.html')||!T||typeof T.ready!=='function'||!P)return hold();
      await T.ready();if(!still()||!allowed(href))return hold();
      const ids=url.searchParams.getAll('case');if(ids.length>1||ids.length===1&&!ID.test(ids[0]))return hold();
      const book=P.index(await read('prica-data/index.json'));
      if(!ids.length){
        const list=el('cases'),query=el('query');function draw(){if(!still())return hold();list.textContent='';const q=query.value||'';const found=T.quiet()&&typeof T.question==='function'&&T.question(q)?[]:P.find(book.cases,q);for(const c of found){const a=add(add(list,'li'),'a',c.title);a.href='film.html?case='+encodeURIComponent(c.id);}status.textContent=found.length+' cases';}
        el('search').addEventListener('submit',e=>{e.preventDefault();draw();});query.addEventListener('input',draw);directory.hidden=false;draw();return;
      }
      const row=book.cases.find(c=>c.id===ids[0]);if(!row)return hold();
      const story=P.story(await read('prica-data/'+row.id+'.json'),row,book.edition);if(!still()||!allowed(story))return hold();
      const reel=script(story),safeInSilence=safe(story)&&safe(reel),live=()=>still()&&(!T.quiet()||safeInSilence);
      const check=()=>{if(!live()){const e=Error('Film no longer available');e.cancelled=true;throw e;}};
      el('film-title').textContent=story.title;el('full-case').href='case/'+encodeURIComponent(story.id)+'/';el('cards-link').href='prica.html?case='+encodeURIComponent(story.id);
      const host=el('transcript');host.textContent='';
      for(const c of story.cards){const card=add(host,'article');add(card,'h4',c.title);for(const r of c.rows){if(r.name)add(card,'b',r.name);if(r.date)add(card,'p',r.date);if(r.dateNote)add(card,'p','Date: '+r.dateNote);add(card,'p',r.text);const details=add(card,'details');add(details,'summary','Sources ('+r.sources.length+')');const list=add(details,'ul');for(const id of r.sources){const s=story.sources[id],li=add(list,'li'),a=add(li,'a',s.title);a.href=s.url;a.rel='noopener nofollow';add(li,'span',' · '+[s.publisher,s.date].filter(Boolean).join(' · '));}}}
      const canvas=el('picture'),ctx=canvas.getContext?.('2d',{alpha:false}),format=el('format'),seek=el('seek'),videoButton=el('video-file'),download=el('download'),fileStatus=el('file-status'),cancel=el('cancel');
      let all=null,ms=0,frame=0,playing=false,from=0,generation=0,fileURL=null,busy=false;
      seek.max=String(reel.total);seek.value='0';
      stop=()=>{if(playing){playing=false;win.cancelAnimationFrame?.(frame);}el('play').textContent='Play';};
      forget=()=>{generation++;if(fileURL){win.URL.revokeObjectURL(fileURL);fileURL=null;}download.hidden=true;download.removeAttribute?.('href');};
      function draw(){
        if(!live())return hold();const n=atScene(reel,ms),scene=reel.scenes[n];
        el('caption').textContent=atCaption(scene,ms);const position=displayTime(ms)+' / '+displayTime(reel.total);el('time').textContent=position;seek.value=String(ms);if(seek.getAttribute?.('aria-valuetext')!==position)seek.setAttribute?.('aria-valuetext',position);el('prev').disabled=n===0;el('next').disabled=n===reel.scenes.length-1;
        if(ctx&&all)paint(ctx,all[n],reel,ms);
      }
      function prepare(){
        if(!live())return hold();stop();forget();const key=FORMATS.includes(format.value)?format.value:FORMATS[0];format.value=key;
        if(ctx&&E?.FORMATS?.[key]){canvas.width=E.FORMATS[key].W;canvas.height=E.FORMATS[key].H;all=plans(E,reel,key,(text,face)=>{ctx.font=face;return ctx.measureText(text).width;});}
        else all=null;
        canvas.hidden=!all;videoButton.disabled=!all||busy;el('visual-status').textContent=all?'':'The picture does not fit in this browser. Captions and the full transcript are available.';draw();
      }
      function tick(now){if(!playing)return;if(!live())return hold();ms=Math.min(reel.total,Math.max(0,Math.round(now-from)));draw();if(ms>=reel.total)stop();else frame=win.requestAnimationFrame(tick);}
      el('play').addEventListener('click',()=>{if(!live())return hold();if(playing)return stop();if(ms>=reel.total)ms=0;playing=true;from=win.performance.now()-ms;el('play').textContent='Pause';frame=win.requestAnimationFrame(tick);});
      function jump(delta){if(!live())return hold();stop();const n=atScene(reel,ms)+delta;if(n>=0&&n<reel.scenes.length)ms=reel.scenes[n].start;draw();}
      el('prev').addEventListener('click',()=>jump(-1));el('next').addEventListener('click',()=>jump(1));seek.addEventListener('input',()=>{stop();ms=Math.max(0,Math.min(reel.total,Number(seek.value)||0));draw();});
      // The range retains millisecond precision for pointer and native input.
      // Keyboard arrows seek by one meaningful second, without changing focus.
      seek.addEventListener('keydown',event=>{
        if(event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        const delta=event.key==='ArrowLeft'||event.key==='ArrowDown'?-1000:event.key==='ArrowRight'||event.key==='ArrowUp'?1000:0;
        if(!delta)return;
        event.preventDefault();if(!live())return hold();
        stop();ms=Math.max(0,Math.min(reel.total,ms+delta));draw();
      });
      format.addEventListener('change',prepare);
      function saveText(value,name,type){if(!live())return hold();const b=new win.Blob([value],{type}),url=win.URL.createObjectURL(b),a=doc.createElement('a');a.href=url;a.download=name;a.click();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);}
      el('text-file').addEventListener('click',()=>saveText(transcript(story),story.id+'-transcript.txt','text/plain;charset=utf-8'));
      el('caption-file').addEventListener('click',()=>saveText(srt(reel),story.id+'.srt','application/x-subrip;charset=utf-8'));
      cancel.addEventListener('click',()=>{generation++;fileStatus.textContent='Cancelling…';});
      videoButton.addEventListener('click',async()=>{
        if(busy||!all||!live())return;stop();forget();const token=generation,key=format.value,chosen=all;busy=true;videoButton.disabled=true;cancel.hidden=false;fileStatus.textContent='Making a silent video…';
        const current=()=>{check();if(token!==generation||key!==format.value){const e=Error('cancelled');e.cancelled=true;throw e;}};
        try{
          await T.ready();current();const result=await encodeSilent(win,E,M,reel,key,chosen,current,p=>{fileStatus.textContent='Making a silent video: '+Math.round(p*100)+'%';});
          await T.ready();current();
          if(!result){fileStatus.textContent='A video file is not available in this browser. The preview, captions and transcript are still available.';return;}
          fileURL=win.URL.createObjectURL(result.blob);download.href=fileURL;download.download=story.id+'.'+result.kind;download.hidden=false;fileStatus.textContent='Silent video ready: '+result.kind.toUpperCase()+', '+result.width+' × '+result.height+', '+result.duration.toFixed(1)+' seconds.';
        }catch(e){if(!live())hold();else fileStatus.textContent=e?.cancelled?'Cancelled.':'A video file could not be verified. Use the preview, captions or transcript.';}
        finally{busy=false;videoButton.disabled=!all;cancel.hidden=true;}
      });
      download.addEventListener('click',e=>{if(!live()||!fileURL){e.preventDefault();hold();}});
      win.addEventListener?.('pagehide',()=>{stop();forget();});
      film.hidden=false;status.textContent='';prepare();
    }
    return open().catch(hold);
  }
  return Object.freeze({pieces,script,srt,transcript,atScene,plans,paint,encodeSilent,verifyVideo,start});
});
