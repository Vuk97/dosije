window.DOSIJE_RECORD_FIRST_CASE_STATUS={"rev":"9936b90a4c861de6ae37da0e9bba5c75efb67ec36685f61024f69fe97ee0c060","rows":{"subotic-cigarette-smuggling":["2016-06-02","acquittal","Правоснажно ослобођење од дела оптужби; преостали део одбијен због застарелости","Апелациони суд је 2016. правноснажно ослободио окривљене дела оптужби, а остатак одбио због застарелости."],"galenika1-procurement":["2022-02-21","judgment","Правоснажна осуђујућа пресуда и делимично одбијена оптужба, 2022-02-21","Огњеновић и Вучићевић су правноснажно осуђени 2022. Оптужба против Павловића за прање новца је одбијена. Галеника 2 је посебан предмет."],"veterinarski-zavod-privatization":["2017-05-29","judgment","Суд прихватио споразум о признању кривице, 2017-05-23","Суд је прихватио споразум о признању кривице. Извор не наводи да ли је одлука правноснажна."],"zrenjanin-land-case":["2013-12-13","overturned","Ослобађање главних оптужених правоснажно; једна осуда укинута за поновно суђење","Кнежевић и сарадници су правноснажно ослобођени. Осуда Халаса је укинута 2013. ради поновног суђења, чији исход овде није утврђен."],"doljevac-crash":["2024-01-31","judgment","Правоснажна осуђујућа пресуда возачу; спор о снимку није разјашњен у овом изворном пресеку.","Возач је правноснажно осуђен. Спор о два минута снимка који недостају није разјашњен у наведеним изворима."]},"stageOnly":{"hrkalovic-influence-trial-appeal":"cce231f42ed51eef16b202bad9d9f6269b85408658bcff68ecc55b236868b65f","savamala-police-response":"2aaba4ee8310d14bc2d89d01ae0b22d1f06353efad45a581a6f5aef515b3f19f","sapic-trieste-villa-asset-report":"49fab1ba30eb215d7f9ce4329a67db96d72781dd1179396dbc38af75701b45b3","vjt-beograd-supreme-prosecutor-commission-2026":"cfb710abe3b4c6e77efec3cf900d9641f7bf844a7b249ce7ed56b238d7144abd","hotel-jugoslavija-site-construction-without-permit-2026":"1d3bef7a7440ffb3b431539838dcab08483700b4e818e889469ab51e207c7bc7"},"az":[["s-b26b63014","https://www.bg.ap.sud.rs/tekst/433/donete-odluke.php"],["s-be1b83b03","https://bg.ap.sud.rs/tekst/433/donete-odluke.php"]],"p":[["s-822087fad","https://bg.vi.sud.rs/vest/5499/centers-a-o-p-s-t-e-nj-er-center-odluke-o-pomilovanjucenter.php"],["s-6f90659cf","https://rts.rs/vesti/hronika/6074768/visi-sud-u-beogradu-dijana-hrkalovic-i-jos-cetiri-osobe-pomilovane-vucicevom-odlukom.html"]]};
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
  const authority=window.DOSIJE_RECORD_FIRST_CASE_STATUS;
  const exactSources=(refs,rows)=>refs.every(([sid,url])=>{
    const hits=rows.filter(x=>x?.id===sid);return hits.length===1&&hits[0].url===url;
  });
  function historical(c,data){
    if(c.id==='azotara-fertilizer-sales'){
      const refs=authority.az,aliases=data.sources.filter(x=>{try{const u=new URL(x.url);return u.hostname.replace(/^www\./,'')==='bg.ap.sud.rs'&&u.pathname==='/tekst/433/donete-odluke.php';}catch{return false;}});
      return data.cases.filter(x=>x?.id===c.id).length===1&&!data.sources.some(x=>x?.id===c.id)&&aliases.length===2&&
        !data.cases.some(x=>refs.some(r=>x?.id===r[0]))&&exactSources(refs,aliases)&&exactSources(refs,data.sources);
    }
    if(c.id!=='hrkalovic-influence-trial-appeal'||c.status?.asOf!=='2026-05-13')return false;
    const refs=authority.p;
    return array(c.events).filter(e=>e?.date==='2026-09-27'&&e.eventKind==='institution'&&Array.isArray(e.sourceIds)&&refs.every(r=>e.sourceIds.includes(r[0]))).length===1&&exactSources(refs,data.sources);
  }
  function caseStatus(c,data){
    const s=c.status, row=Object.hasOwn(authority.rows,c.id)?authority.rows[c.id]:null;
    const override=row&&s&&Object.keys(s).sort().join(',')==='asOf,kind,label'&&['asOf','kind','label'].every((k,i)=>typeof s[k]==='string'&&s[k]===row[i])?text(row[3]):'';
    return '<section data-record-first-case-status><h2>'+(historical(c,data)?'ИСТОРИЈСКИ СТАТУС У БАЗИ':'ПОСЛЕДЊЕ СТАЊЕ У ИЗВОРУ')+' · '+esc(text(s?.asOf)||'ДАТУМ НИЈЕ НАВЕДЕН')+'</h2><strong>'+esc(text(s?.label)||'Стање није утврђено')+'</strong><p>'+esc(text(c.unknownNote))+'</p>'+(override?'<p>'+esc(override)+'</p>':'')+'</section>';
  }
  function render(hash, data, stamp) {
    const r=intent(hash);
    if(!r||!data||!stamp||data.meta?.revision!==stamp.revision||!Array.isArray(data.cases)||
       !Array.isArray(data.entities)||!Array.isArray(data.sources))return null;
    const cases=r.family==='slucaj';
    const validRefs=refs=>Array.isArray(refs)&&refs.length===2&&refs.every(r=>Array.isArray(r)&&r.length===2&&r.every(x=>typeof x==='string'&&x));
    if(cases&&(!authority||authority.rev!==stamp.revision||!authority.rows||typeof authority.rows!=='object'||Array.isArray(authority.rows)||!validRefs(authority.az)||!validRefs(authority.p)))return null;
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
      // A recorded date may qualify a report/publication rather than establish
      // the underlying event day. Keep authored roles exactly and separately.
      const dateNote=cases?text(event?.dateNote):'',published=cases?text(event?.publishedAt):'';
      const dateRoles=(cases&&event?.scheduled===true?'<p class="scope-badge" data-record-first-scheduled>Најављено; сам датум не потврђује да се догађај одржао.</p>':'')+
        (dateNote?'<p class="scope-badge" data-record-first-date-note>Напомена о датуму: '+esc(dateNote)+'</p>':'')+
        (published?'<p class="scope-badge" data-record-first-published>Датум објављивања наведен уз запис: '+esc(published)+'</p>':'');
      return '<li'+(selected?' id="record-first-selected-event" aria-current="true"':'')+'><time>'+esc(text(event?.date))+'</time>'+
        (text(event?.endDate)?' – '+esc(event.endDate):'')+eventLink+dateRoles+'<p>'+esc(text(event?.text))+'</p>'+sourceLinks(event?.sourceIds)+'</li>';
    }).join('');
    // A linked case is not a personal finding. Add only the matched person's
    // own unique authored role; keep ambiguous and policy-held roles silent.
    const ownCaseRole=c=>{
      if(c.id==='izbori-za-predsednika-republike-2026'||data.cases.filter(x=>x?.id===c.id).length!==1)return '';
      const rows=array(c.participants).filter(x=>x?.id===r.id);
      if(rows.length!==1||!rows[0]||typeof rows[0]!=='object'||Array.isArray(rows[0])||!text(rows[0].role).trim())return '';
      const own=rows[0],held=['sourceIds','judgmentSourceIds'].some(k=>Object.hasOwn(own,k)&&
        (!Array.isArray(own[k])||own[k].some(sid=>{
          const refs=byId.get(sid),source=refs?.[0];
          return !sourceId(sid)||refs?.length!==1||!safe(source?.url)||urlCounts.get(sourceKey(source))!==1;
        })));
      return '<span data-record-first-own-case-role> · Улога у предмету: '+esc(own.role)+
        '. Изворе, правни исход и одговоре проверите у запису предмета; наведена улога није лични правни исход.</span>'+
        (held?'<p class="scope-badge" data-record-first-own-case-held>Неке референце нису једнозначно разрешене; то не значи да извор не постоји.</p>':'');
    };
    const participantRows=cases?array(record.participants).map(x=>{
      const actor=anEntity(x?.id);
      return actor?'<li>'+actor+(text(x.role)?': '+esc(x.role):'')+'</li>':'';
    }).join(''):data.cases.filter(c=>id(c?.id)&&text(c.title)&&array(c.participants).some(p=>p?.id===r.id))
      .map(c=>'<li><a href="#/slucaj/'+esc(c.id)+'">'+esc(c.title)+'</a>'+ownCaseRole(c)+'</li>').join('');
    const attribution=cases?text(record.subtitle):text(record.role);
    const narrative=cases?text(record.summary):text(record.bio);
    const date=cases?'':text(record.roleAsOf);
    const rebuttal=cases&&text(record.rebuttal?.text)?'<section><h2>Одговор и оспоравање</h2><p>'+esc(text(record.rebuttal.by))+
        (text(record.rebuttal.date)?' · '+esc(record.rebuttal.date):'')+': '+esc(record.rebuttal.text)+'</p>'+sourceLinks(record.rebuttal.sourceIds)+'</section>':'';
    const html='<main id="main" class="wrap" tabindex="-1" data-record-first><nav aria-label="Досије"><a href="#/">Почетак</a> · <a href="#/'+(cases?'slucajevi':'ljudi')+'">'+(cases?'Случајеви':'Људи')+'</a></nav>'+
      '<p class="scope-badge">Први приказ записа. Пун интерактивни приказ се учитава одвојено.</p><h1>'+esc(title)+'</h1>'+
      (attribution?'<p>'+esc(attribution)+(date?' · '+esc(date):'')+'</p>':'')+
      (cases?caseStatus(record,data):'')+(narrative?'<p>'+esc(narrative)+'</p>':'')+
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
