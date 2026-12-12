(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const levels = {HYPOTHESIS:'Хипотеза за проверу', ANALYTIC_FINDING:'Аналитички налаз', DOCUMENTED_IRREGULARITY:'Документована неправилност', DOCUMENTED_FACT:'Документована чињеница', DOCUMENTED_ACT:'Документована радња', ALLEGATION:'Навод извора', SUBSTANTIATED_SUSPICION:'Истраживачка сумња', CONVICTED_FINAL:'Судски исход у повезаном предмету'};
  const ids = (records, field, map) => [...new Set(records.flatMap(record => Array.isArray(record[field]) ? record[field] : []))].filter(id => map.has(id)).sort((a,b) => String(map.get(a).name || map.get(a).title).localeCompare(String(map.get(b).name || map.get(b).title), 'sr'));
  const options = (values, selected, label) => values.map(value => `<option value="${escape(value)}" ${selected === value ? 'selected' : ''}>${escape(label(value))}</option>`).join('');

  // Duplicate IDs cannot be repaired by Map's last-write-wins behavior:
  // retaining either row would silently attribute evidence to an arbitrary URL.
  function buildSourceRegistry(rows) {
    const unique = new Map(), ambiguous = new Set();
    for (const source of Array.isArray(rows) ? rows : []) {
      const id = source?.id;
      if (typeof id !== 'string' || !id.trim() || ambiguous.has(id)) continue;
      if (unique.has(id)) { unique.delete(id); ambiguous.add(id); }
      else unique.set(id, source);
    }
    return unique;
  }

  function sourceOverlap(records, sources) {
    const postings = new Map(), refs = new Map(), exactUrls=new Map();
    for(const [id,source] of sources){
      if(typeof source?.url!=='string')continue;
      try{const url=new URL(source.url);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)continue;}catch{continue;}
      if(!exactUrls.has(source.url))exactUrls.set(source.url,new Set());exactUrls.get(source.url).add(id);
    }
    for (const record of records) {
      const declared = new Map();
      const add = (values, path) => { for (const id of Array.isArray(values) ? values : []) {
        if (!sources.has(id)) continue;
        if (!declared.has(id)) declared.set(id, new Set());
        declared.get(id).add(path);
      }};
      const addUrls=(node,path)=>{
        for(const raw of [...(Array.isArray(node?.sourceURLs)?node.sourceURLs:[]),node?.sourceURL,node?.sourceUrl]){
          const value=typeof raw==='string'?raw:raw?.url;
          const matches=exactUrls.get(value);
          // A direct URL resolves only to one existing registry ID. Ambiguous
          // duplicate registry rows stay unjoined, never silently choose one.
          if(matches?.size===1)add([...matches],path);
        }
      };
      add(record.sourceIds, 'record');addUrls(record,'record-url');
      (Array.isArray(record.evidence) ? record.evidence : []).filter(item=>item&&typeof item.text==='string').forEach((item,index)=>{add(item.sourceIds,`evidence:${index+1}`);addUrls(item,`evidence-url:${index+1}`);});
      refs.set(record, declared);
      for (const id of declared.keys()) {
        if (!postings.has(id)) postings.set(id, []);
        postings.get(id).push(record);
      }
    }
    const result = new Map(), order = new Map(records.map((record,index)=>[record,index]));
    // A source's first seven postings contain its first six non-self neighbors.
    // Union these bounded prefixes, then select the first five globally. No
    // dense all-pairs map or hidden full list is constructed.
    for (const record of records) {
      const candidates = new Set();
      for (const id of refs.get(record).keys()) for (const other of postings.get(id).slice(0,7)) {
        if(other !== record)candidates.add(other);
      }
      const ranked=[...candidates].sort((a,b)=>order.get(a)-order.get(b));
      const neighbors=ranked.slice(0,5).map(other=>({record:other,shared:[...refs.get(record)].filter(([id])=>refs.get(other).has(id)).map(([id,paths])=>({sourceId:id,here:[...paths].sort(),there:[...refs.get(other).get(id)].sort()})).sort((a,b)=>String(a.sourceId).localeCompare(String(b.sourceId)))}));
      neighbors.hasMore=ranked.length>5;
      result.set(record,neighbors);
    }
    return result;
  }
  function overlapSection(record, connections, sources, positions) {
    if (!connections.length) return '';
    const role = paths => paths.map(path=>path.startsWith('evidence-url:')?`доказна тачка ${path.slice(13)} (тачна URL адреса)`:path.startsWith('evidence:')?`доказна тачка ${path.slice(9)}`:path==='record-url'?'општа тачна URL адреса записа':'општи списак извора записа').join(', ');
    const rows = connections.map(({record:other, shared}) => `<li><button type="button" data-finding-jump="${positions.get(other)}">${escape(other.title || 'Налаз без наслова')}</button><small>${escape(levels[other.level] || 'Ниво није наведен')}</small><ul>${shared.map(ref=>{
      const source=sources.get(ref.sourceId); let url=''; try { const parsed=new URL(source.url); if(['https:','http:'].includes(parsed.protocol)&&!parsed.username&&!parsed.password)url=parsed.href; } catch {}
      const label=escape(source.title || source.publisher || ref.sourceId);
      return `<li>${url?`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:label}<small>Овде: ${role(ref.here)}. Други запис: ${role(ref.there)}.</small></li>`;
    }).join('')}</ul></li>`);
    return `<details class="findings-source-overlap"><summary>Други налази са истим унетим извором (${connections.length}${connections.hasMore?'+':''})</summary><p>Навигација по истом ID извора у овом избору. Заједнички извор није независна потврда, веза између актера ни доказ одговорности. Директна URL адреса повезује записе само ако тачно одговара једном ID извора у библиотеци. Преусмерења, варијанте адреса и двосмислени дупликати нису спојени.</p><ul>${rows.slice(0,5).join('')}</ul>${connections.hasMore?'<p>Приказано је првих 5 повезаних налаза у редоследу табле, не укупан број. Сузите избор актером, предметом или нивоом за друге записе.</p>':''}</details>`;
  }

  function evidenceProvenance(record,sources) {
    const points=(Array.isArray(record.evidence)?record.evidence:[]).filter(item=>item&&typeof item.text==='string');
    const rows=points.map((item,index)=>{
      const refs=new Set(),missingIds=new Set();let rejected=0;
      const add=raw=>{if(typeof raw!=='string'||!raw.trim())return;try{const url=new URL(raw);if(!['http:','https:'].includes(url.protocol)||url.username||url.password){rejected++;return;}refs.add(raw);}catch{rejected++;}};
      for(const id of new Set(Array.isArray(item.sourceIds)?item.sourceIds:[])){const source=sources.get(id);if(source)add(source.url);else missingIds.add(id);}
      for(const value of [...(Array.isArray(item.sourceURLs)?item.sourceURLs:[]),item.sourceURL,item.sourceUrl])add(typeof value==='string'?value:value?.url);
      const locator=typeof item.evidenceLocator==='string'&&item.evidenceLocator.trim().length>0;
      return {point:index+1,declaredSafeUrls:refs.size,missingSourceIds:missingIds.size,rejectedUrls:rejected,hasLocator:Boolean(locator)};
    });
    return {points:rows.length,withDirectReference:rows.filter(row=>row.declaredSafeUrls>0).length,
      withoutDirectReference:rows.filter(row=>row.declaredSafeUrls===0).length,
      withLocator:rows.filter(row=>row.hasLocator).length,
      unresolvedPoints:rows.filter(row=>row.missingSourceIds||row.rejectedUrls).length,rows};
  }
  function provenanceSection(record,sources) {
    const report=evidenceProvenance(record,sources);
    if(!report.points)return '<p class="findings-caution">Доказне тачке нису унете у овај запис. Општи списак извора није замена за тачну везу тврдње и извора.</p>';
    const gaps=report.rows.filter(row=>!row.declaredSafeUrls||!row.hasLocator||row.missingSourceIds||row.rejectedUrls);
    return `<details class="findings-evidence-provenance"><summary>Како су доказне тачке повезане са изворима?</summary><p>${report.points} тачака · ${report.withDirectReference} са директно наведеном HTTP(S) адресом · ${report.withLocator} са унетим локатором.</p><p>Ово је провера структуре записа, не потврда садржаја, доступности странице или истинитости тврдње. Различите адресе не значе независне изворе. Општи извори налаза нису приписани свакој тачки.</p>${gaps.length?`<ul>${gaps.slice(0,10).map(row=>`<li>Тачка ${row.point}: ${!row.declaredSafeUrls?'директна адреса није доступна у запису; ':''}${!row.hasLocator?'локатор није унет; ':''}${row.missingSourceIds?`${row.missingSourceIds} ID референци није пронађено у библиотеци; `:''}${row.rejectedUrls?`${row.rejectedUrls} адреса није приказано због неважећег формата; `:''}проверите оригиналну доказну тачку испод.</li>`).join('')}</ul>${gaps.length>10?`<p>Приказано првих 10 од ${gaps.length} тачака са недостајућим или неразјашњеним подацима.</p>`:''}`:'<p>За сваку тачку су унети адреса и локатор. Садржај и значење и даље треба проверити у извору.</p>'}</details>`;
  }

  function findingsForSource({sourceId,sources,records}={}) {
    if(typeof sourceId!=='string'||!Array.isArray(sources)||!Array.isArray(records))return [];
    const selected=sources.filter(source=>source?.id===sourceId);
    if(selected.length!==1||sources.filter(source=>source?.url===selected[0].url).length!==1)return [];
    const url=selected[0].url;if(typeof url!=='string')return [];
    try {const parsed=new URL(url);if(!['https:','http:'].includes(parsed.protocol)||parsed.username||parsed.password)return [];}catch{return [];}
    const cites=node=>{
      if(Array.isArray(node?.sourceIds)&&node.sourceIds.includes(sourceId))return true;
      return [...(Array.isArray(node?.sourceURLs)?node.sourceURLs:[]),node?.sourceURL,node?.sourceUrl].some(raw=>(typeof raw==='string'?raw:raw?.url)===url);
    };
    const result=[];
    records.forEach((record,index)=>{
      if(!record||typeof record!=='object')return;
      const general=cites(record);
      const evidence=Array.isArray(record.evidence)?record.evidence:[];
      const points=evidence.map((item,position)=>({item,point:position+1})).filter(row=>row.item&&typeof row.item.text==='string'&&cites(row.item));
      if(general||points.length)result.push({record,position:index,general,points});
    });
    return result;
  }

  function renderSourceCitations(input) {
    const rows=findingsForSource(input);
    if(!rows.length)return '';
    return '<section class="source-finding-citations"><h2>Постојећи налази који наводе овај извор ('+rows.length+')</h2><p>Ово су изричито унете референце, не нове везе актера или потврда навода. Општа референца записа није приписана свакој доказној тачки. Заједнички извор није независна потврда.</p>'+rows.slice(0,5).map(({record,general,points})=>'<details><summary>'+escape(record.title||'Налаз без наслова')+' · '+escape(levels[record.level]||'Ниво није наведен')+'</summary>'+(record.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'<p class="source-finding-review-status"><strong>Радни налаз:</strong> потребан је уреднички преглед извора. Ова ознака није потврда тачности доказне тачке.</p>':'')+(general?'<p>Извор је наведен у општем списку овог налаза.</p>':'')+(points.length?'<ol>'+points.slice(0,5).map(({point,item})=>'<li value="'+point+'"><strong>Доказна тачка '+point+'</strong>: '+escape(item.text.slice(0,500))+(item.text.length>500?'…':'')+'<small>Унети локатор: '+escape(typeof item.evidenceLocator==='string'&&item.evidenceLocator.trim()?item.evidenceLocator:'Није наведен')+'</small></li>').join('')+'</ol>'+(points.length>5?'<p>Приказано првих 5 од '+points.length+' директно повезаних тачака.</p>':''):'<p>Нема изричито повезане појединачне доказне тачке у овом запису.</p>')+'</details>').join('')+(rows.length>5?'<p>Приказано првих 5 налаза у редоследу табле, не по доказној снази.</p>':'')+'<p><a href="#/nalazi">Отвори целу таблу налаза и ограничења →</a></p></section>';
  }

  function renderPage({records = [], entities = new Map(), cases = new Map(), actor = 'all', caseId = 'all', level = 'all', renderRecord = () => '', sources = buildSourceRegistry(window.DOSIJE_DATA?.sources)}) {
    records = Array.isArray(records) ? records : [];
    const actors = ids(records, 'entityIds', entities), caseIds = ids(records, 'caseIds', cases);
    const presentLevels = [...new Set(records.map(record => record.level).filter(Boolean))];
    const filtered = records.filter(record => (actor === 'all' || (Array.isArray(record.entityIds)&&record.entityIds.includes(actor))) && (caseId === 'all' || (Array.isArray(record.caseIds)&&record.caseIds.includes(caseId))) && (level === 'all' || record.level === level));
    const overlaps = sourceOverlap(filtered, sources), positions = new Map(filtered.map((record,index)=>[record,index]));
    const cards = filtered.map((record, index) => {
      const evidence = Array.isArray(record.evidence) ? record.evidence.filter(item => item && typeof item.text === 'string') : [];
      const names = (Array.isArray(record.entityIds)?record.entityIds:[]).filter(id => entities.has(id)).map(id => entities.get(id).name);
      const namesText = names.length ? names.join(' · ') : 'Актери нису наведени';
      return `<details class="findings-file" data-finding-position="${index}"><summary><span class="findings-file-number">${String(index + 1).padStart(2, '0')}</span><span class="findings-file-name"><small>${escape(levels[record.level] || 'Ниво није наведен')}</small><strong>${escape(record.title || 'Наслов није наведен')}</strong><span>${escape(namesText)}</span></span><span class="findings-file-open">Отвори <b aria-hidden="true">+</b></span></summary><div class="findings-file-body">${provenanceSection(record,sources)}${renderRecord(record)}${overlapSection(record, overlaps.get(record), sources, positions)}</div></details>`;
    }).join('');
    return `<section class="findings-scene" aria-label="Сумње и налази"><header class="findings-board-head"><div><span class="findings-kicker">ИСТРАЖИВАЧКА ТАБЛА / СУМЊЕ И НАЛАЗИ</span><h1>Отвори налаз.</h1><p>Изабери актера, предмет или ниво. Затим отвори запис и провери доказе, поступање институција и отворена питања.</p></div><div class="findings-total"><strong>${records.length}</strong><span>унетих записа</span></div></header>
      <p class="findings-caution"><strong>Налаз није пресуда.</strong> Хипотеза је питање за проверу. Присуство особе или организације у запису не утврђује одговорност.</p>
      <div class="findings-workspace"><aside class="findings-controls"><span class="findings-step">01 / СУЗИ ИЗБОР</span><h2>Изабери траг</h2><label for="finding-actor">Актер<select id="finding-actor"><option value="all">Сви актери</option>${options(actors, actor, id => entities.get(id).name)}</select></label><label for="finding-case">Предмет<select id="finding-case"><option value="all">Сви предмети</option>${options(caseIds, caseId, id => cases.get(id).title)}</select></label><label for="finding-level">Ниво налаза<select id="finding-level"><option value="all">Сви нивои</option>${options(presentLevels, level, value => levels[value] || value)}</select></label><p>Филтери се комбинују. Ниво описује запис, не особу.</p></aside>
      <div class="findings-files"><div class="findings-files-head"><div><span class="findings-step">02 / ОТВОРИ И ПРОВЕРИ</span><h2>Записи на табли</h2></div><p aria-live="polite">${filtered.length} у избору</p></div><div class="findings-file-list">${cards || '<p class="findings-empty">Нема налаза у овом избору. Промени актера, предмет или ниво налаза.</p>'}</div><p class="findings-footnote">Записи су део обраде у току. Извори, ограничења и евентуални одговори доступни су у отвореном запису.</p></div></div></section>`;
  }
  if (typeof document !== 'undefined') document.addEventListener('click', event => {
    const button=event.target.closest?.('[data-finding-jump]'); if(!button)return;
    const scene=button.closest('.findings-scene');
    const target=[...(scene?.querySelectorAll('.findings-file') || [])].find(node=>node.dataset.findingPosition===button.dataset.findingJump);
    if(!target)return;
    target.open=true; const summary=target.querySelector('summary');summary?.focus();target.scrollIntoView?.({block:'start',behavior:'smooth'});
  });
  window.DOSIJE_FINDINGS_SCENE = Object.freeze({renderPage, sourceOverlap, evidenceProvenance, buildSourceRegistry, findingsForSource, renderSourceCitations});
})();




