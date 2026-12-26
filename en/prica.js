/* English Priča: only the generated eligible-case directory and one case file. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_EN_PRICA = api; if (root.location.pathname.endsWith('/en/prica.html')) api.start(root); }
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const ID = /^[a-z0-9][a-z0-9-]{0,120}$/;
  const KEYS = ['sta','pocetak','ko','novac','prelom','druga','organi','ne-znamo'];
  const validId = id => typeof id === 'string' && ID.test(id);
  const text = x => typeof x === 'string' && x.length > 0;
  const shape = (x, keys) => x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
  function literalURL(x) {
    try { const u = new URL(x); return typeof x === 'string' && /^https:\/\/[^\s<>"\x00-\x1f]+$/.test(x) && u.protocol === 'https:' && !u.username && !u.password && !!u.hostname; }
    catch { return false; }
  }
  function index(raw) {
    if (!shape(raw,['version','edition','cases']) || raw.version !== 1 || !text(raw.edition) || !Array.isArray(raw.cases)) throw Error('directory');
    const seen = new Set();
    for (const c of raw.cases) {
      if (!shape(c,['id','title']) || !validId(c.id) || !text(c.title) || seen.has(c.id)) throw Error('directory row');
      seen.add(c.id);
    }
    return raw;
  }
  function story(raw, row, edition) {
    if (!shape(raw,['version','id','title','edition','cards','sources']) || raw.version !== 1 || raw.id !== row.id || raw.title !== row.title || raw.edition !== edition || !Array.isArray(raw.cards) || !raw.cards.length || !raw.sources || typeof raw.sources !== 'object' || Array.isArray(raw.sources)) throw Error('story');
    const used = new Set(); let last = -1;
    for (const c of raw.cards) {
      const at = KEYS.indexOf(c?.key);
      if (!shape(c,['key','title','rows']) || at <= last || !text(c.title) || !Array.isArray(c.rows) || !c.rows.length) throw Error('card');
      last = at;
      for (const r of c.rows) {
        if (!r || Object.keys(r).some(k => !['text','sources','date','dateNote','name'].includes(k)) || !text(r.text) || !Array.isArray(r.sources) || !r.sources.length || new Set(r.sources).size !== r.sources.length || ['date','dateNote','name'].some(k=>Object.hasOwn(r,k)&&typeof r[k]!=='string')) throw Error('row');
        for (const id of r.sources) {
          const s = raw.sources[id];
          if (!Object.hasOwn(raw.sources,id) || !shape(s,['id','url','title','publisher','date']) || s.id !== id || !text(s.title) || typeof s.publisher !== 'string' || typeof s.date !== 'string' || !literalURL(s.url)) throw Error('source');
          used.add(id);
        }
      }
    }
    if (!raw.cards.some(c=>c.key==='sta') || !raw.cards.some(c=>c.key==='organi') || Object.keys(raw.sources).length !== used.size) throw Error('incomplete story');
    return raw;
  }
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function find(rows, query) { const words = plain(query).split(/[^a-z0-9]+/).filter(Boolean); return rows.filter(r=>words.every(w=>plain(r.title).includes(w))); }
  function start(win) {
    const doc=win.document,T=win.DOSIJE_TISINA, el=id=>doc.getElementById(id), href=win.location.href;
    const status=el('status'), directory=el('directory'), section=el('story');
    const hold=()=>{directory.hidden=true;section.hidden=true;status.textContent='This story is not available. Read the English case pages instead.';};
    const still=()=>win.location.href===href;
    const allowed=x=>T && typeof T.hits==='function' && typeof T.quiet==='function' && (!T.quiet() || !T.hits(x));
    const dataAllowed=x=>typeof x==='string'?allowed(x):!x||typeof x!=='object'||Object.entries(x).every(([k,v])=>allowed(k)&&dataAllowed(v));
    function add(parent, tag, value) { const n=doc.createElement(tag);if(value!==undefined)n.textContent=value;parent.append(n);return n; }
    async function read(name) {
      const url=new URL(name,href);
      if(!still()||!allowed(url.href))throw Error('held');
      const r=await win.fetch(url.href,{credentials:'same-origin',redirect:'error'});
      if(!still()||!r||r.ok!==true||r.redirected!==false||r.url!==url.href)throw Error('response');
      const data=await r.json();
      if(!still()||!dataAllowed(data))throw Error('held');
      return data;
    }
    async function open() {
      const url=new URL(href);if(!url.pathname.endsWith('/en/prica.html')||!T||typeof T.ready!=='function')return hold();
      await T.ready();if(!still()||!allowed(href))return hold();
      const params=url.searchParams, ids=params.getAll('case');
      if(ids.length>1 || (ids.length===1&&!validId(ids[0])))return hold();
      const book=index(await read('prica-data/index.json')); if(!still())return hold();
      if(!ids.length) {
        const list=el('cases'), query=el('query');
        function draw(){ if(!still())return hold();list.textContent='';const q=query.value||'';const rows=T.quiet()&&typeof T.question==='function'&&T.question(q)?[]:find(book.cases,q);for(const c of rows){const a=add(add(list,'li'),'a',c.title);a.href='prica.html?case='+encodeURIComponent(c.id);}status.textContent=rows.length+' cases'; }
        el('search').addEventListener('submit',e=>{e.preventDefault();draw();});query.addEventListener('input',draw);directory.hidden=false;draw();return;
      }
      const row=book.cases.find(c=>c.id===ids[0]);if(!row)return hold();
      const value=story(await read('prica-data/'+row.id+'.json'),row,book.edition);
      if(!still()||!dataAllowed(value))return hold();
      el('story-title').textContent=value.title;el('edition').textContent='Edition of '+value.edition;
      el('full-case').href='case/'+encodeURIComponent(value.id)+'/';
      const host=el('cards'), cards=[];host.textContent='';
      for(const c of value.cards){
        const article=add(host,'article');article.className='card';article.tabIndex=-1;add(article,'h3',c.title);
        const rows=add(article,'ul');
        for(const r of c.rows){const li=add(rows,'li');if(r.date)add(li,'time',r.date);if(r.name)add(li,'b',r.name+': ');add(li,'p',r.text);if(r.dateNote)add(li,'p','Date: '+r.dateNote);
          const details=add(li,'details');add(details,'summary','Sources ('+r.sources.length+')');const sources=add(details,'ul');
          for(const id of r.sources){const s=value.sources[id],item=add(sources,'li'),a=add(item,'a',s.title);a.href=s.url;a.rel='noopener nofollow';add(item,'span',' · '+[s.publisher,s.date].filter(Boolean).join(' · '));}
          // Printing closed details is browser-dependent. A separate print-only
          // list preserves every exact row citation and its literal URL on paper.
          const printed=add(li,'div');printed.className='print-sources';add(printed,'p','Sources ('+r.sources.length+')');
          const printList=add(printed,'ul');
          for(const id of r.sources){const s=value.sources[id],item=add(printList,'li'),a=add(item,'a',s.title);a.href=s.url;a.rel='noopener nofollow';add(item,'span',' · '+[s.publisher,s.date].filter(Boolean).join(' · '));const url=add(item,'span',s.url);url.className='source-url';}
        }
        cards.push(article);
      }
      let at=0;const prev=el('prev'),next=el('next');
      function show(focus){if(!still()||!dataAllowed(value))return hold();cards.forEach((c,i)=>c.hidden=i!==at);prev.disabled=at===0;next.disabled=at===cards.length-1;el('progress').textContent=(at+1)+' / '+cards.length;if(focus)cards[at].focus?.();}
      prev.addEventListener('click',()=>{if(at>0){at--;show(true);}});next.addEventListener('click',()=>{if(at<cards.length-1){at++;show(true);}});
      const print=el('print-story');
      const printCurrent=()=>still()&&dataAllowed(value);
      print.disabled=typeof win.print!=='function';
      print.addEventListener('click',()=>{if(!printCurrent())return hold();if(typeof win.print==='function')win.print();});
      win.addEventListener?.('beforeprint',()=>{if(!printCurrent())hold();});
      section.hidden=false;status.textContent='';show(false);
    }
    return open().catch(hold);
  }
  return Object.freeze({index,story,find,start});
});
