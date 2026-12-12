(function(root){
  'use strict';
  const schema='dosije.edition-delta.v1';
  const own=(o,k)=>Object.hasOwn(o,k);
  const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
  const token=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._-]{0,95}$/i.test(x);
  const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=500&&!/[\x00-\x1f\x7f]/.test(x);
  const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\dZ$/.test(x)&&day(x.slice(0,10));
  const url=x=>{
    if(typeof x!=='string'||!/^https?:\/\//i.test(x)||/[\s\\\x00-\x1f\x7f]/.test(x))return '';
    try{const u=new URL(x);return u.hostname&&!u.username&&!u.password?u.href:'';}catch{return '';}
  };
  const source=x=>exact(x,['date','publisher','title','url'])&&day(x.date)&&text(x.publisher)&&text(x.title)&&url(x.url);
  const ids=x=>Array.isArray(x)&&x.every(token)&&new Set(x).size===x.length;
  const article=x=>exact(x,['date','publisher','title','url','caseIds','actorIds'])&&source({date:x.date,publisher:x.publisher,title:x.title,url:x.url})&&ids(x.caseIds)&&ids(x.actorIds);
  const finding=x=>exact(x,['id','title','confidence','sources'])&&token(x.id)&&text(x.title)&&['LOW','MEDIUM','HIGH'].includes(x.confidence)&&Array.isArray(x.sources)&&x.sources.length>0&&x.sources.every(source);
  const edition=x=>exact(x,['id','publishedAt','articles','findings'])&&token(x.id)&&instant(x.publishedAt)&&Array.isArray(x.articles)&&x.articles.every(article)&&new Set(x.articles.map(a=>url(a.url))).size===x.articles.length&&Array.isArray(x.findings)&&x.findings.every(finding)&&new Set(x.findings.map(f=>f.id)).size===x.findings.length;
  function validate(data){
    if(!exact(data,['schema','editions'])||data.schema!==schema||!Array.isArray(data.editions)||!data.editions.every(edition)||new Set(data.editions.map(e=>e.id)).size!==data.editions.length)throw Error('Invalid public edition delta');
    return data;
  }
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const cmp=(a,b)=>a===b?0:a<b?-1:1;
  const labels=new Intl.Collator('sr');
  const sortEditions=rows=>[...rows].sort((a,b)=>cmp(b.publishedAt,a.publishedAt)||cmp(a.id,b.id));
  const archive=(caseId,actorId,caseFilterSupported)=>{
    const q=new URLSearchParams();
    if(caseId&&typeof caseFilterSupported==='function'&&caseFilterSupported(caseId))q.set('predmet',caseId);
    if(actorId)q.set('akter',actorId);
    return '#/arhiva'+(q.size?'?'+q:'');
  };
  function layout(entry,cases,actors,followed){
    const groups=new Map(),saved=new Set(followed);
    for(const row of entry.articles){
      const caseIds=row.caseIds.filter(id=>cases.has(id));
      const actorIds=row.actorIds.filter(id=>actors.has(id));
      for(const c of caseIds.length?caseIds:['']){
        if(!groups.has(c))groups.set(c,new Map());
        const group=groups.get(c);
        for(const a of actorIds.length?actorIds:['']){
          if(!group.has(a))group.set(a,[]);
          group.get(a).push(row);
        }
      }
    }
    const compare=(list,a,b)=>Number(saved.has(b))-Number(saved.has(a))||Number(Boolean(b))-Number(Boolean(a))||labels.compare(list.get(a)||'',list.get(b)||'')||cmp(a,b);
    const casePriority=id=>saved.has(id)||[...groups.get(id).keys()].some(actor=>saved.has(actor));
    return [...groups.keys()].sort((a,b)=>Number(casePriority(b))-Number(casePriority(a))||compare(cases,a,b)).map(caseId=>{
      const group=groups.get(caseId);
      return {caseId,groups:[...group.keys()].sort((a,b)=>compare(actors,a,b)).map(actorId=>({actorId,rows:[...group.get(actorId)].sort((a,b)=>cmp(b.date,a.date)||cmp(a.url,b.url))}))};
    });
  }
  const articleLink=x=>'<a rel="noopener noreferrer" href="'+esc(url(x.url))+'"><span data-exact-source-id>'+esc(x.title)+'</span></a> <span data-exact-source-id>'+esc(x.publisher)+'</span> <time datetime="'+esc(x.date)+'">'+esc(x.date)+'</time>';
  const confidence={LOW:'ниско',MEDIUM:'средње',HIGH:'високо'};
  function render(data,{cases=new Map(),actors=new Map(),followed=[],editionId='',caseFilterSupported=false}={}){
    const entries=sortEditions(validate(data).editions),entry=editionId?entries.find(e=>e.id===editionId):entries[0];
    if(!entry)return '<p>Нема доступног издања за овај избор.</p>';
    const group=layout(entry,cases,actors,followed);
    const items=group.map(c=>'<section><h3>'+esc(cases.get(c.caseId)||'Без препознатог предмета')+'</h3><p><a href="'+esc(archive(c.caseId,'',caseFilterSupported))+'">Отвори архиву</a></p>'+
      c.groups.map(a=>'<section><h4>'+esc(actors.get(a.actorId)||'Без препознатог актера')+'</h4>'+(a.actorId?'<p><a href="'+esc(archive(c.caseId,a.actorId,caseFilterSupported))+'">Архива за актера</a></p>':'')+
        '<ul>'+a.rows.map(row=>'<li>'+articleLink(row)+'</li>').join('')+'</ul></section>').join('')+'</section>').join('');
    const findings=[...entry.findings].sort((a,b)=>cmp(a.id,b.id)).map(f=>'<li><strong>'+esc(f.title)+'</strong> · Сигнал; поузданост: '+confidence[f.confidence]+'<ul>'+f.sources.map(s=>'<li>'+articleLink(s)+'</li>').join('')+'</ul></li>').join('');
    return '<div class="prose"><p>Издање <time datetime="'+esc(entry.publishedAt)+'">'+esc(entry.publishedAt.slice(0,10))+'</time> · '+entry.articles.length+' нових записа. „Ново” значи ново у бази, не нужно недавно објављено.</p>'+
      '<p>Везе са предметима и актерима су механички сигнали, не доказ идентитета, радње или одговорности.</p>'+
      (entries.length>1?'<nav aria-label="Издања"><ul>'+entries.map(e=>'<li><a href="#/novo?edition='+encodeURIComponent(e.id)+'"'+(e.id===entry.id?' aria-current="page"':'')+'>'+e.publishedAt.slice(0,10)+'</a></li>').join('')+'</ul></nav>':'')+
      '<h2>Нови чланци по предмету и актеру</h2>'+(items||'<p>Нема нових чланака у овом издању.</p>')+
      '<h2>Нови налази</h2>'+(findings?'<ul>'+findings+'</ul>':'<p>Нема нових налаза у овом издању.</p>')+'</div>';
  }
  const api={validate,layout,render,sortEditions};
  if(typeof module!=='undefined')module.exports=api;
  else root.DOSIJE_EDITION_DELTA=Object.freeze(api);
})(typeof window!=='undefined'?window:globalThis);
