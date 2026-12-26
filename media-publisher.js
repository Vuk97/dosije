(() => {
  'use strict';
  const scope = 'STORED_ANALYZED_CASE_SOURCE_LINKS_ONLY';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key = value => typeof value==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,179}$/.test(value);
  const fmt = new Intl.NumberFormat('sr-RS', {maximumFractionDigits:2});
  const put = (map,k,number) => map.set(k,(map.get(k)||0)+number);
  const record = (data,id) => data?.scope===scope && key(id) && Object.prototype.hasOwnProperty.call(data.publishers||{},id);

  function model(id, snapshot, frequency) {
    if (!record(snapshot,id)||frequency?.scope!=='ANALYZED_ARTICLE_CHECKPOINT'
        ||!Array.isArray(frequency.buckets)||!Array.isArray(frequency.sources)) return null;
    const months = new Map(), cohort = new Map(), index = new Map();
    for (const [sourceAt,month,total] of frequency.buckets) {
      const publisher=frequency.sources[sourceAt];
      if (!key(publisher)||typeof month!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Number.isSafeInteger(total)||total<1) continue;
      const cohortKey=month+'/'+total;
      if (!cohort.has(cohortKey)) cohort.set(cohortKey,new Set());
      cohort.get(cohortKey).add(publisher);
      if (!index.has(publisher)) index.set(publisher,new Map());
      index.get(publisher).set(month,total);
      if (publisher===id) months.set(month,total);
    }
    const findings=new Map(), linkedByPublisherMonth=new Map();
    for (const [publisher,month,caseId,count] of snapshot.observed||[]) {
      const total=index.get(publisher)?.get(month);
      if (!key(caseId)||!total||!Number.isSafeInteger(count)||count<1||count>total) continue;
      const publisherMonth=publisher+'/'+month;
      if (!linkedByPublisherMonth.has(publisherMonth)) linkedByPublisherMonth.set(publisherMonth,new Map());
      linkedByPublisherMonth.get(publisherMonth).set(caseId,count);
      if (publisher===id) put(findings,caseId,count);
    }
    const comparison=new Map(), monthsWithPeers=new Set();
    for (const [month,total] of months) {
      const peers=[...cohort.get(month+'/'+total)].filter(p=>p!==id);
      if (peers.length) monthsWithPeers.add(month);
      const own=linkedByPublisherMonth.get(id+'/'+month);
      for (const peer of peers) for (const [caseId,count] of linkedByPublisherMonth.get(peer+'/'+month)||[]) {
        if (own?.has(caseId)) continue;
        if (!comparison.has(caseId)) comparison.set(caseId,new Map());
        const byMonth=comparison.get(caseId);
        if (!byMonth.has(month)) byMonth.set(month,{total,peers:[]});
        byMonth.get(month).peers.push({id:peer,count});
      }
    }
    return {months,findings,comparison,monthsWithPeers};
  }

  const exactName=(id,name)=>'<span translate="no" data-exact-source-id="'+esc(key(id)?id:'')+'">'+esc(name)+'</span>';
  const link=id=>`#/mediji/${encodeURIComponent(id)}`;
  function roster(snapshot, ownership=[]) {
    const names = new Map(ownership.filter(e=>key(e.id)).map(e=>[e.id,e.name]));
    if(snapshot?.scope===scope)for(const [id,name] of Object.entries(snapshot.publishers||{}))if(key(id)&&!names.has(id))names.set(id,name);
    const entries=[...names].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'sr'));
    return entries.length?`<details class="media-index"><summary>Досијеи медија</summary><ul class="publisher-directory">${entries.map(([id,name])=>`<li><a href="${link(id)}">${exactName(id,name)}</a></li>`).join('')}</ul></details>`:'';
  }
  function render(id,{snapshot,frequency,frequencyView,ownership=[],cases,entities,archiveEnabled=false}={}) {
    const owner=ownership.find(row=>row.id===id);
    const known=record(snapshot,id)||!!owner;
    const heading=known?(owner?.name||snapshot.publishers[id]):'Медиј није једнозначно пронађен';
    if(!known)return {heading,html:'<p>Нема података за тај идентификатор. <a href="#/mediji">Назад на медије</a></p>'};
    const data=model(id,snapshot,frequency);
    const src = source => {
      try {
        const url=new URL(source?.url);
        if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return '';
        return `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${source.publisher||source.title?exactName(source.id,source.publisher||source.title):'Извор'} ↗</a>`;
      } catch {return '';}
    };
    const chainSteps=(owner?.chains||[]).flatMap(chain=>chain.steps||[]);
    const holdings=owner?.holdings||[], approvals=owner?.approvalEvidence||[];
    const edgesOf=step=>(step.edges||[]).filter(edge=>key(edge.relationId));
    const pair=step=>key(step.ownerId)&&key(step.toId)?step.ownerId+'/'+step.toId:null;
    const variants=new Map();
    for(const step of [...chainSteps,...holdings,...approvals]){
      const at=pair(step),edges=edgesOf(step);
      if(!at||!edges.length)continue;
      if(!variants.has(at))variants.set(at,new Set());
      variants.get(at).add(JSON.stringify([step.period,step.percent,edges.map(edge=>edge.relationId).sort()]));
    }
    const approvalIds=new Set(approvals.flatMap(step=>edgesOf(step).map(edge=>edge.relationId)));
    const seenRelations=new Set(), seenLegacyRows=new Set();
    const ownershipRows=[], approvalRows=[];
    let separateEvidence=false;
    function append(step,target,explicit=false){
      const edges=edgesOf(step), isApproval=target===approvalRows;
      const unseen=edges.filter(edge=>!seenRelations.has(edge.relationId)&&(isApproval||!approvalIds.has(edge.relationId)));
      if(edges.length&&!unseen.length)return;
      // A path may contain only part of a source step already displayed. Never
      // attach its old aggregate citation list to an unseen relation.
      if(edges.length&&unseen.length!==edges.length){
        for(const edge of unseen)append({...step,edges:[edge],percent:edge.percent,period:edge.period,
          claimLevel:edge.claimLevel,sources:edge.sources},target,true);
        return;
      }
      const cited=(step.sources||[]).map(src).filter(Boolean);
      if(!cited.length||!step.ownerName||!step.toName)return;
      const showEvidence=edges.length&&(explicit||isApproval||(variants.get(pair(step))?.size||0)>1);
      const labels=showEvidence?[...new Set(edges.map(edge=>edge.label).filter(label=>typeof label==='string'&&label))]:[];
      const row=`<li${showEvidence?` data-ownership-relations="${esc(edges.map(edge=>edge.relationId).join(' '))}"`:''}>${exactName(step.ownerId,step.ownerName)} → ${exactName(step.toId,step.toName)}${step.percent==null?'':` · ${esc(fmt.format(step.percent))}%`} · ${esc(step.period||'период није утврђен')} · ${esc(step.claimLevel||'према извору')}${labels.length?` · ${labels.map(label=>esc(label)).join(' ; ')}`:''} · ${cited.join(' · ')}</li>`;
      if(!edges.length){
        if(seenLegacyRows.has(row))return;
        seenLegacyRows.add(row);
      }else edges.forEach(edge=>seenRelations.add(edge.relationId));
      if(showEvidence)separateEvidence=true;
      target.push(row);
    }
    // Keep the established chain order, then show direct retained evidence
    // even when no qualified chain can be derived from it.
    chainSteps.forEach(step=>append(step,ownershipRows));
    holdings.forEach(step=>append(step,ownershipRows,true));
    approvals.forEach(step=>append(step,approvalRows,true));
    const coverage=data?.months.size?`<p>${data.months.size} месеци са датираним чланцима у обрађеном узорку; остали месеци су непознати.</p><details><summary>Чланци у узорку по месецима</summary>${archiveEnabled?'<p>Јавна архива је засебан избор и не мора обухватити све чланке у обрађеном узорку.</p>':''}<ul>${[...data.months].sort(([a],[b])=>b.localeCompare(a)).map(([month,total])=>`<li>${esc(month)} · ${fmt.format(total)}${archiveEnabled?` · <a data-publisher-month-archive href="#/arhiva?medij=${encodeURIComponent(id)}&amp;mesec=${encodeURIComponent(month)}">Јавна архива: ${esc(month)}</a>`:''}</li>`).join('')}</ul></details>`:'<p>Број обрађених чланака по месецу није доступан за овај медиј у овом издању.</p>';
    const frequencyMonths=data?.months.size&&frequencyView?.publisherRows?[...data.months.keys()].sort().reverse().map(month=>{
      const result=frequencyView.publisherRows(id,month,frequency);
      if(!result)return '';
      const rows=result.rows.filter(row=>entities?.get(row.actorId)?.name).map(row=>
        `<li>${['company','media','platform','institution'].includes(entities.get(row.actorId).type)?exactName(row.actorId,entities.get(row.actorId).name):esc(entities.get(row.actorId).name)} · ${fmt.format(row.mentions)} / ${fmt.format(result.total)} (${fmt.format(100*row.mentions/result.total)}%)</li>`);
      return `<details><summary>${esc(month)} · ${fmt.format(result.total)} чланака</summary>${rows.length?`<ul>${rows.join('')}</ul>`:'<p>Нема препознатих помена у овом узорку.</p>'}</details>`;
    }).join(''):'';
    const caseTitle=caseId=>cases?.get(caseId)?.title||'';
    const caseLink=caseId=>`<a href="#/slucaj/${encodeURIComponent(caseId)}">${esc(caseTitle(caseId))}</a>`;
    const linked=[...(data?.findings||[])].filter(([c])=>caseTitle(c)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
    const positives=linked.map(([c,count])=>`<li>${caseLink(c)} · ${fmt.format(count)} повезаних чланака</li>`);
    const relative=[...(data?.comparison||[])].filter(([c])=>caseTitle(c)).sort((a,b)=>a[0].localeCompare(b[0])).map(([c,months])=>
      `<li>${caseLink(c)}<ul>${[...months].sort(([a],[b])=>b.localeCompare(a)).map(([month,{total,peers}])=>`<li>${esc(month)}: нема повезаног извора у узорку; ${fmt.format(total)} чланака по медију · ${peers.map(peer=>`<a href="${link(peer.id)}">${snapshot.publishers[peer.id]?exactName(peer.id,snapshot.publishers[peer.id]):esc(peer.id)}</a> (${fmt.format(peer.count)})`).join(' · ')}</li>`).join('')}</ul></li>`);
    return {heading,headingHtml:exactName(id,heading),html:`<p><a href="#/mediji">Сви медији</a>${archiveEnabled?` · <a href="#/arhiva?medij=${encodeURIComponent(id)}">Чланци овог медија у архиви</a>`:''}</p>
      <h2>Власништво према изворима</h2>${ownershipRows.length?`<ul>${ownershipRows.join('')}</ul>`:'<p>Власничка веза са проверљивим извором није унета за овај идентификатор.</p>'}${separateEvidence?'<p>Ово су засебни записи извора за наведене периоде, не утврђивање садашњег власника.</p>':''}${approvalRows.length?`<h2>Регулаторна одобрења — закључење није потврђено</h2><p>Одобрење предложеног стицања није доказ да је продаја или пренос удела завршен.</p><ul>${approvalRows.join('')}</ul>`:''}
      <h2>Обрађени чланци</h2>${coverage}
      <h2>Учесталост помена у обрађеном узорку</h2><p>Механички препознати помени су сигнали ниске поузданости. Удео је број чланака са поменом подељен бројем обрађених датираних чланака тог месеца.</p>
      ${frequencyMonths?`<details><summary>Отворите месечне уделе</summary>${frequencyMonths}</details>`:'<p>Учесталост није доступна за овај медиј у овом издању.</p>'}
      <h2>Предмети са повезаним чланком</h2>${positives.length?`<ul>${positives.join('')}</ul>`:data?.months.size?'<p>Нема потврђене везе са извором предмета у овом узорку.</p>':'<p>Покривеност предмета није позната без обрађеног узорка.</p>'}
      <h2>Поређење истог месеца и истог обима узорка</h2><p>Поређење показује само директне везе чланака са унетим изворима предмета. Неповезан чланак није доказ да медиј није извештавао. Не оцењују се тон, став, намера нити уређивачка одлука.</p>
      ${relative.length?`<details><summary>Разлике у директним везама (${relative.length} предмета)</summary><ul>${relative.join('')}</ul></details>`:data?.monthsWithPeers?.size?'<p>Нема упоредиве разлике у везама; покривеност није потврђена ван узорка.</p>':'<p>Нема упоредивог месеца истог обима; поређење је непознато.</p>'}`};
  }
  let monthReturn = null;
  if (window.navigation?.addEventListener && window.document?.addEventListener) {
    window.document.addEventListener('click', event => {
      if (!event.isTrusted || event.detail !== 0 || event.button !== 0 ||
          event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const link = event.target.closest?.('a[data-publisher-month-archive]');
      const originKey = window.navigation.currentEntry?.key;
      const origin = window.location.href;
      if (!link || !originKey || !window.location.hash.startsWith('#/mediji/')) return;
      monthReturn = {originKey, origin, destination: link.href, stage: 0};
    });
    window.navigation.addEventListener('navigate', event => {
      if (!monthReturn) return;
      const {originKey, origin, destination, stage} = monthReturn;
      const next = event.destination;
      if (stage === 0 && next.url === destination && event.hashChange) monthReturn.stage = 1;
      else if (stage === 1 && event.navigationType === 'traverse' && event.hashChange &&
               next.key === originKey && next.url === origin && window.location.href === destination) monthReturn.stage = 2;
      else monthReturn = null;
    });
  }
  function restoreMonthReturn(root) {
    if (monthReturn?.stage !== 2 || monthReturn.origin !== window.location.href) return;
    const {destination} = monthReturn;
    monthReturn = null;
    const links = [...root.querySelectorAll('a[data-publisher-month-archive]')].filter(link => link.href === destination);
    if (links.length !== 1) return;
    const link = links[0], disclosure = link.closest('details');
    if (!disclosure) return;
    disclosure.open = true;
    link.focus({preventScroll:true});
    link.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  window.DOSIJE_MEDIA_PUBLISHER_VIEW={model,render,roster,restoreMonthReturn};
})();
