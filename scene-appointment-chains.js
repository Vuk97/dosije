/* Public appointment evidence. Registry role intervals and authority names are not appointment acts. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DOSIJE_APPOINTMENT_CHAINS = factory();
})(globalThis, function () {
  'use strict';
  const types = new Set(['institution','organization','company','party']);
  const person = 'person';
  const acts = {APPOINTMENT:'appointment', ELECTION:'election', DISMISSAL:'dismissal', REMOVAL:'dismissal'};
  const exactId = v => typeof v==='string' && /^[a-z0-9][a-z0-9._-]{0,95}$/i.test(v);
  const rows = v => Array.isArray(v)?v:[];
  const plain = v => typeof v === 'string' ? v.trim() : '';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const unique = items => {
    const index=new Map(), duplicates=new Set();
    for (const item of rows(items)) if(exactId(item?.id)){
      if(index.has(item.id))duplicates.add(item.id);
      index.set(item.id,item);
    }
    for(const id of duplicates)index.delete(id);
    return index;
  };
  function publicUrl(value) {
    try {
      const result=new URL(value);
      const h=result.hostname.toLowerCase();
      return ['http:','https:'].includes(result.protocol)&&!result.username&&!result.password
        &&h.includes('.')&&!h.endsWith('.local')&&!/^\d+(?:\.\d+){3}\.?$/.test(h)?result.href:'';
    } catch { return ''; }
  }
  function bounds(date) {
    if(typeof date!=='string'||!/^\d{4}(?:-\d{2}){0,2}$/.test(date))return null;
    const [y,m,d]=date.split('-').map(Number);
    if(!y||(m!==undefined&&(m<1||m>12)))return null;
    const days=[31,(y%4===0&&(y%100!==0||y%400===0))?29:28,31,30,31,30,31,31,30,31,30,31];
    if(d!==undefined&&(d<1||d>days[m-1]))return null;
    const prefix=date.slice(0,4), first=m===undefined?'01':date.slice(5,7);
    if(d!==undefined)return [date,date];
    return [prefix+'-'+first+'-01',prefix+'-'+(m===undefined?'12-31':first+'-'+days[m-1])];
  }
  function build(data) {
    const entities=unique(data?.entities), sources=unique(data?.sources);
    const byProfile=new Map(), unresolved=new Set(), outgoing=new Map();
    function profile(id) {
      if(!byProfile.has(id))byProfile.set(id,{appointed:[],appointedBy:[],institutionActs:[],chains:[]});
      return byProfile.get(id);
    }
    const steps=[], dismissals=new Map();
    const roleKey = s => JSON.stringify([s.institutionId,s.appointeeId,s.legalRole]);
    for(const rel of unique(data?.relations).values()){
      const m=rel.metadata, action=m&&Object.hasOwn(acts,m.relationshipType)?acts[m.relationshipType]:null;
      if(!action)continue;
      const who=entities.get(rel.from), where=entities.get(rel.to), by=entities.get(m.appointingAuthorityId);
      if(who?.type!==person||!types.has(where?.type))continue;
      // Graph contract: subject -> institution. Authority is separately authored as an exact ID.
      // eventDate explicitly dates the appointment/dismissal act, not a role's validity or source publication.
      const span=bounds(m.eventDate), label=plain(rel.label);
      const sourceIds=[...new Set(rows(rel.sourceIds))];
      const provenance=sourceIds.map(id=>sources.get(id)).filter(Boolean)
        .map(s=>({id:s.id,title:plain(s.title)||s.id,url:publicUrl(s.url)})).filter(s=>s.url);
      // A collective election may be shown as a direct event, never as an appointment-chain hop.
      const invalidElection=action==='election'&&
        (by?.type!=='institution'||span?.[0]!==span?.[1]||provenance.length!==sourceIds.length);
      if(invalidElection||!by||!(by.type===person||types.has(by.type))||by.id===who.id||!span||!label||!provenance.length||
         (m.appointeeId!==undefined&&m.appointeeId!==who.id)||
         (m.institutionId!==undefined&&m.institutionId!==where.id)){
        unresolved.add(who.id);unresolved.add(where.id);continue;
      }
      const step={relationId:rel.id, authorityId:by.id, appointeeId:who.id, institutionId:where.id,
        action,date:m.eventDate,first:span[0],last:span[1],label,sources:provenance,
        legalRole: typeof m.legalRole==='string'&&m.legalRole.trim()?m.legalRole:'',
        confidence:rel.claimClass==='FACT'&&rel.kind==='documented'?'documented':'attributed'};
      if(rel.claimClass&& !['FACT','ALLEGATION','DISPUTED'].includes(rel.claimClass)) {
        unresolved.add(who.id);unresolved.add(where.id);continue;
      }
      if(rel.claimClass==='DISPUTED')step.confidence='disputed';
      steps.push(step);
      profile(by.id).appointed.push(step);
      profile(who.id).appointedBy.push(step);
      profile(where.id).institutionActs.push(step);
      if(action==='appointment'){
        const k=where.id+'|'+by.id;
        if(!outgoing.has(k))outgoing.set(k,[]);
        outgoing.get(k).push(step);
      } else if(action==='dismissal'&&step.legalRole&&step.first===step.last&&step.confidence==='documented'){
        const k=roleKey(step);
        if(!dismissals.has(k))dismissals.set(k,[]);
        dismissals.get(k).push(step);
      }
    }
    const order=(a,b)=>b.date.localeCompare(a.date)||a.relationId.localeCompare(b.relationId);
    // Different relation/source IDs can describe the same observation. Collapse
    // exact observations only for chain ranking, retaining direct audit rows.
    // Labels, confidence and exact URL locators keep distinct evidence separate.
    const observation = s => JSON.stringify([s.authorityId,s.appointeeId,s.institutionId,
      s.action,s.date,s.label,s.legalRole,s.confidence,[...new Set(s.sources.map(v=>v.url))].sort()]);
    const observations=new Map(steps.map(s=>[s,observation(s)]));
    const seenChains=new Set();
    for(const [k,items] of dismissals)
      dismissals.set(k,[...new Map(items.sort(order).map(s=>[observations.get(s),s])).values()]);
    for(const items of outgoing.values())items.sort(order);
    for (const a of [...steps].sort(order)) {
      if(a.action!=='appointment')continue;
      for(const b of outgoing.get(a.institutionId+'|'+a.appointeeId)||[]){
        if(a.last>=b.first||a.authorityId===b.appointeeId)continue;
        const key=JSON.stringify([observations.get(a),observations.get(b)]);
        if(seenChains.has(key))continue;
        seenChains.add(key);
        // An act date is not an effective end date. Disclose the documented
        // dismissal, not a conclusion that the later act was unauthorized.
        const continuityEvidence=a.legalRole?(dismissals.get(roleKey(a))||[])
          .filter(s=>a.last<s.first&&s.first<=b.first):[];
        const chain={steps:[a,b],continuityEvidence,confidence:[a,b].some(s=>s.confidence==='disputed')?'disputed':
          [a,b].every(s=>s.confidence==='documented')?'documented':'attributed'};
        for(const id of new Set([a.authorityId,a.appointeeId,b.appointeeId,a.institutionId]))profile(id).chains.push(chain);
      }
    }
    for(const p of byProfile.values()){
      for(const k of ['appointed','appointedBy','institutionActs'])p[k].sort(order);
      p.chains.sort((a,b)=>order(a.steps[1],b.steps[1])||order(a.steps[0],b.steps[0]));
    }
    return {entities,byProfile,unresolved,steps};
  }
  const confidence={documented:'документовано по извору',attributed:'приписано извору',disputed:'оспорено по извору'};
  let cached;
  function render(data,id) {
    if(!exactId(id)||!data||typeof data!=='object')return '';
    // A same-edition scoped context is separate from ordinary dossier graph rows.
    // Full hydration removes the window marker, so any leftover field is ignored.
    const graph=globalThis.DOSIJE_ROUTE_SLICE&&data.appointmentChainContext||data;
    if(!cached||cached.data!==graph||cached.entities!==graph.entities||cached.sources!==graph.sources||
       cached.relations!==graph.relations||cached.size!==graph.relations?.length){
      cached={data:graph,entities:graph.entities,sources:graph.sources,relations:graph.relations,size:graph.relations?.length,model:build(graph)};
    }
    const {entities,byProfile,unresolved}=cached.model, e=entities.get(id);
    if(!e||!(e.type===person||types.has(e.type)))return '';
    const p=byProfile.get(id), name=key=>esc(entities.get(key)?.name||key);
    const step=s=>`<li><strong>${name(s.authorityId)} → ${name(s.appointeeId)}</strong> · ${name(s.institutionId)} · <time datetime="${esc(s.date)}">${esc(s.date)}</time> · ${s.action==='dismissal'?'разрешење':s.action==='election'?'избор':'именовање'} · ${confidence[s.confidence]}<p>${esc(s.label)}</p><ul>${s.sources.map(v=>`<li><a href="${esc(v.url)}" rel="noopener noreferrer">${esc(v.title)}</a></li>`).join('')}</ul></li>`;
    const list=(title,items)=>items?.length?`<h3>${title}</h3><ol>${items.map(step).join('')}</ol>`:'';
    const direct=p&&list('Поставио / разрешио',p.appointed)+list('Постављен / разрешен од',p.appointedBy)+list('Записи за институцију',p.institutionActs);
    const continuity=items=>items.length?'<p>Наставак овлашћења по тој функцији није утврђен. Забележен је засебан акт о разрешењу; ово није оцена ваљаности каснијег акта.</p><ol>'+items.map(step).join('')+'</ol>':'';
    const chains=p?.chains.length?`<h3>Ланци по институцији и датуму</h3><ul>${p.chains.map(c=>`<li><strong>Сигнал · ${confidence[c.confidence]}</strong><ol>${c.steps.map(step).join('')}</ol>${continuity(c.continuityEvidence)}</li>`).join('')}</ul>`:
      '<p>Није приказан ланац именовања по институцији и датуму.</p>';
    return `<details class="scene-archive appointment-chains"><summary>Поставио / постављен од</summary><div><p>Ово су сигнали из јавног графа, не доказ утицаја, контроле или кривице. Датум означава радњу из извора, не трајање функције.</p>${direct||''}${chains}${unresolved.has(id)?'<p>Део записа о функцијама нема засебно датован акт или тачан идентификатор органа који је одлучио; они се не спајају по имену.</p>':''}</div></details>`;
  }
  return {build,render};
});
