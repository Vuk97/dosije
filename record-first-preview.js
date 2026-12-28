/* Read the exact already-admitted scoped record before starting the interactive app. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._~-]*$/.test(value);
  const text = value => typeof value === 'string' ? value : '';
  const array = value => Array.isArray(value) ? value : [];
  const safe = value => {try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}};
  function intent(hash) {
    const m = /^#\/(slucaj|osoba)\/([A-Za-z0-9][A-Za-z0-9._~-]*)(?:\?dogadjaj=(0|[1-9][0-9]*))?$/.exec(hash);
    if (!m || (m[1] === 'osoba' && m[3] !== undefined)) return null;
    const ordinal = m[3]===undefined?null:Number(m[3]);
    if (ordinal!==null&&!Number.isSafeInteger(ordinal)) return null;
    return {family:m[1],id:m[2],ordinal,route:m[1]+'/'+m[2],hash};
  }
  function render(hash, data, stamp) {
    const r=intent(hash);
    if(!r||!data||!stamp||data.meta?.revision!==stamp.revision||!Array.isArray(data.cases)||
       !Array.isArray(data.entities)||!Array.isArray(data.sources))return null;
    const cases=r.family==='slucaj';
    if(cases?stamp.route!==r.route:stamp.light!=='profile'||stamp.profile!==r.id)return null;
    const matches=(cases?data.cases:data.entities).filter(x=>x?.id===r.id);
    if(matches.length!==1||(!cases&&(matches[0].type!=='person'||data.cases.some(x=>x?.id===r.id))))return null;
    const record=matches[0], title=text(cases?record.title:record.name);
    if(!title)return null;
    const byId=new Map(),urlCounts=new Map();
    // Match the existing reader authorities: case scenes count canonical safe
    // destinations; person timelines count exact literal URLs. Both count
    // every source row, including a row whose ID cannot resolve.
    const sourceKey=s=>cases?safe(s?.url):typeof s?.url==='string'?s.url:'';
    const sourceId=value=>{
      if(typeof value!=='string'||!(cases?value:value.trim()))return false;
      if(!cases)try{encodeURIComponent(value);}catch{return false;}
      return true;
    };
    for(const s of data.sources){
      const key=sourceKey(s);
      if(key)urlCounts.set(key,(urlCounts.get(key)||0)+1);
      if(!sourceId(s?.id))continue;
      const rows=byId.get(s.id)||[];rows.push(s);byId.set(s.id,rows);
    }
    const sourceLinks=refs=>{
      let held=!Array.isArray(refs);
      const links=[];
      for(const sid of new Set(array(refs))){
        const rows=byId.get(sid),s=rows?.[0],url=safe(s?.url);
        if(!sourceId(sid)||rows?.length!==1||!url||urlCounts.get(sourceKey(s))!==1){held=true;continue;}
        links.push('<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text(s.title)||url)+'</a>'+
          (text(s.publisher)?' · '+esc(s.publisher):'')+(text(s.publishedAt)?' · '+esc(s.publishedAt):'')+'</li>');
      }
      return (links.length?'<ul class="record-first-sources">'+links.join('')+'</ul>':'')+
        (held?'<p class="scope-badge">Неке референце нису једнозначно разрешене; то не значи да извор не постоји.</p>':'');
    };
    const anEntity=target=>{
      const rows=data.entities.filter(x=>x?.id===target);
      if(!id(target)||rows.length!==1||!text(rows[0].name))return '';
      return '<a href="#/'+(rows[0].type==='person'?'osoba':'subjekt')+'/'+esc(target)+'">'+esc(rows[0].name)+'</a>';
    };
    const events=array(cases?record.events:record.timeline);
    // The existing case renderer owns unavailable selected event addresses.
    // Do not present an in-range null/array/primitive row as a verified event.
    if(cases&&r.ordinal!==null&&r.ordinal<events.length&&
       (!events[r.ordinal]||typeof events[r.ordinal]!=='object'||Array.isArray(events[r.ordinal])))return null;
    const timeline=events.map((event,i)=>{
      const selected=r.ordinal===i, eventLink=cases?' <a href="#/'+r.route+'?dogadjaj='+i+'"'+(selected?' aria-current="location"':'')+'>Догађај '+(i+1)+'</a>':'';
      return '<li'+(selected?' id="record-first-selected-event" aria-current="true"':'')+'><time>'+esc(text(event?.date))+'</time>'+
        (text(event?.endDate)?' – '+esc(event.endDate):'')+eventLink+'<p>'+esc(text(event?.text))+'</p>'+sourceLinks(event?.sourceIds)+'</li>';
    }).join('');
    const participantRows=cases?array(record.participants).map(x=>{
      const actor=anEntity(x?.id);
      return actor?'<li>'+actor+(text(x.role)?': '+esc(x.role):'')+'</li>':'';
    }).join(''):data.cases.filter(c=>id(c?.id)&&text(c.title)&&array(c.participants).some(p=>p?.id===r.id))
      .map(c=>'<li><a href="#/slucaj/'+esc(c.id)+'">'+esc(c.title)+'</a></li>').join('');
    const attribution=cases?text(record.subtitle):text(record.role);
    const narrative=cases?text(record.summary):text(record.bio);
    const date=cases?'':text(record.roleAsOf);
    const rebuttal=cases&&text(record.rebuttal?.text)?'<section><h2>Одговор и оспоравање</h2><p>'+esc(text(record.rebuttal.by))+
        (text(record.rebuttal.date)?' · '+esc(record.rebuttal.date):'')+': '+esc(record.rebuttal.text)+'</p>'+sourceLinks(record.rebuttal.sourceIds)+'</section>':'';
    const html='<main id="main" class="wrap" tabindex="-1" data-record-first><nav aria-label="Досије"><a href="#/">Почетак</a> · <a href="#/'+(cases?'slucajevi':'ljudi')+'">'+(cases?'Случајеви':'Људи')+'</a></nav>'+
      '<p class="scope-badge">Први приказ записа. Пун интерактивни приказ се учитава одвојено.</p><h1>'+esc(title)+'</h1>'+
      (attribution?'<p>'+esc(attribution)+(date?' · '+esc(date):'')+'</p>':'')+
      (narrative?'<p>'+esc(narrative)+'</p>':'')+
      '<button type="button" data-record-first-open>Отвори пун приказ</button><p role="status" data-record-first-status></p>'+
      '<p>Присуство у бази не значи да је неко оптужен или осуђен. Наводи и правни исходи проверавају се уз изворе.</p>'+
      (r.ordinal!==null&&r.ordinal>=events.length?'<p role="status">Тражени догађај није доступан у овом запису.</p>':'')+
      (events.length?'<section><h2>Хронологија</h2><ol>'+timeline+'</ol></section>':'')+
      (participantRows?'<section><h2>'+(cases?'Учесници наведени у запису':'Повезани предмети')+'</h2><ul>'+participantRows+'</ul></section>':'')+
      rebuttal+'<section><h2>Извори записа</h2>'+sourceLinks(record.sourceIds)+'</section></main>';
    return {html,title,selected:r.ordinal!==null&&r.ordinal<events.length};
  }
  window.DOSIJE_RECORD_FIRST=Object.freeze({intent,render});
})();
