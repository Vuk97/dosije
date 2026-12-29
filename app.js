(() => {
  'use strict';
  const D = window.DOSIJE_DATA;
  const E = new Map([...D.entities.map(e => [e.id, e]),...D.cases.map(c=>[c.id,{id:c.id,type:'case',name:c.title,role:c.status.label,bio:c.summary,sourceIds:c.sourceIds,timeline:c.events}])]);
  const C = new Map(D.cases.map(c => [c.id, c]));
  const S = new Map(D.sources.map(s => [s.id, s]));
  const TERR = window.DOSIJE_TERRITORIES || null;
  let atlasModelCache = { revision: null, model: null };
  let actorMetricsIndex = null;
  function actorMetrics(){return actorMetricsIndex ||= window.DOSIJE_ACTOR_METRICS?.build(D) || null;}
  // Територије се изводе из текућег data.js; нова ревизија податка поништава резултат.
  function territoryModel(){
    if(!TERR)return null;
    if(atlasModelCache.revision!==D.meta.revision)atlasModelCache={revision:D.meta.revision,model:TERR.compute(D)};
    return atlasModelCache.model;
  }
  let routeSlice = window.DOSIJE_ROUTE_SLICE || null;
  let refreshFlight = null;
  let sliceHydration = null;
  let leavingSlice = false;
  let compactSearchController=null,compactSearchResult=null,compactSearchHash=null,compactSearchFailed=false;
  function retireCompactSearch(){
    compactSearchController?.close();compactSearchController=null;compactSearchResult=null;compactSearchHash=null;
  }
  function syncCompactSearch(){
    if(!routeSlice?.compactSearch||compactSearchFailed)return;
    const session=window.DOSIJE_COMPACT_SEARCH_SESSION,revision=D.meta?.revision,stamp=routeSlice;
    if(!compactSearchController){
      const current=receipt=>routeSlice===stamp&&!compactSearchFailed&&receipt.hash===location.hash&&receipt.edition===D.meta?.revision;
      const fallback=receipt=>{if(current(receipt)){compactSearchFailed=true;Promise.resolve().then(()=>render(false));}};
      try{
        compactSearchController=session.bind({rank:window.DOSIJE_SEARCH,
          render:receipt=>{if(current(receipt)){compactSearchResult=receipt;render(false);}},
          legacyFallback:fallback,normalHydrate:fallback,
          loadArchive:async()=>{const view=window.DOSIJE_ARCHIVE_VIEW;if(!view?.load||!view?.loaded)throw Error('Archive unavailable');await view.load();const data=view.loaded();if(!Array.isArray(data?.rows))throw Error('Archive unavailable');return data;},
          archiveStatus:status=>{if(status.state==='error'&&routeSlice===stamp){const button=app.querySelector('[data-action="search-load-archive"]');button?.removeAttribute('aria-disabled');if(button)button.textContent=tr('Покушајте поново');}}
        });
      }catch{compactSearchFailed=true;Promise.resolve().then(()=>render(false));return;}
    }
    if(compactSearchHash!==location.hash){compactSearchHash=location.hash;compactSearchResult=null;compactSearchController.enter(location.hash,revision);}
  }
  async function performVisibleRefresh(force){
    if(!force&&(document.hidden||document.querySelector('dialog[open]')))return false;
    try{
      const versionResponse=await fetch('data-version.json',{cache:'no-store'});if(!versionResponse.ok)return false;
      const version=await versionResponse.json();
      if(!force&&routeSlice&&defaultRecordRoute(location.hash)&&!activeSliceRoute())return false;
      if(!force&&routeSlice?.compactSearch){
        const valid=['revision','coreSha256','relationsSha256'].every(k=>typeof version[k]==='string'&&/^[a-f0-9]{64}$/.test(version[k]));
        if(!valid||['revision','coreSha256','relationsSha256'].every(k=>version[k]===routeSlice[k]))return false;
        const previous=routeSlice,at=location.hash,next=await window.DOSIJE_LIGHT.snapshot(at);
        if(previous!==routeSlice||at!==location.hash||document.hidden||document.querySelector('dialog[open]'))return false;
        if(next?.stamp.compactSearch&&['revision','coreSha256','relationsSha256'].every(k=>next.stamp[k]===version[k])){installSlice(next);render(false);return true;}
        compactSearchFailed=true;render(false);return false;
      }
      if(!force&&routeSlice&&!routeSlice.light&&caseRouteEntry(location.hash)){
        if(caseRouteEntry(location.hash).route!==routeSlice.route)return false;
        const keys=['revision','coreSha256','relationsSha256'];
        if(!keys.every(k=>typeof version[k]==='string'&&/^[a-f0-9]{64}$/.test(version[k]))||keys.every(k=>version[k]===routeSlice[k]))return false;
        const previous=routeSlice,at=location.hash,light=window.DOSIJE_LIGHT;
        const next=await light?.record?.(caseRouteEntry(at).route,at);
        if(!next||previous!==routeSlice||at!==location.hash||document.hidden||document.querySelector('dialog[open]')||!keys.every(k=>next.stamp?.[k]===version[k]))return false;
        installSlice(next);render(false);return true;
      }
      if(!force&&routeSlice?.light&&version.revision!==D.meta.revision){
        const previous=routeSlice,at=location.hash,next=await window.DOSIJE_LIGHT.snapshot(at);
        if(!next||previous!==routeSlice||at!==location.hash||!activeSliceRoute()||document.hidden||document.querySelector('dialog[open]'))return false;
        installSlice(next);render(false);return true;
      }
      if(!force&&routeSlice&&defaultRecordRoute(location.hash))return false;
      if(!version.revision||(!force&&version.revision===D.meta.revision)||!version.coreSha256||!version.relationsSha256)return;
      const [coreResponse,relationsResponse]=await Promise.all([fetch('data-core.js'),fetch('data-relations.js')]);
      if(!coreResponse.ok||!relationsResponse.ok)return;
      const [coreRaw,relationsRaw]=await Promise.all([coreResponse.text(),relationsResponse.text()]);
      const digest=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
      if(await digest(coreRaw)!==version.coreSha256||await digest(relationsRaw)!==version.relationsSha256)return;
      const latestResponse=await fetch('data-version.json',{cache:'no-store'});if(!latestResponse.ok)return false;
      const latest=await latestResponse.json();
      if(latest.revision!==version.revision||latest.coreSha256!==version.coreSha256||latest.relationsSha256!==version.relationsSha256)return;
      const corePrefix='window.DOSIJE_DATA = ',relationsPrefix='window.DOSIJE_DATA.relations = ';
      if(!coreRaw.startsWith(corePrefix)||!relationsRaw.startsWith(relationsPrefix))return;
      const next=JSON.parse(coreRaw.slice(corePrefix.length).trim().replace(/;$/,''));
      next.relations=JSON.parse(relationsRaw.slice(relationsPrefix.length).trim().replace(/;$/,''));
      if(next.meta?.revision!==version.revision||!['entities','cases','sources','relations'].every(k=>Array.isArray(next[k])))return;
      window.DOSIJE_SOURCE_ADDITIONS?.apply(next);
      window.DOSIJE_LOOP_FINDINGS?.apply(next);
      // Build all derived indexes before replacing the visible snapshot.
      const nextE=new Map(next.entities.map(e=>[e.id,e])),nextC=new Map(),nextS=new Map(next.sources.map(s=>[s.id,s]));
      next.cases.forEach(c=>{nextC.set(c.id,c);nextE.set(c.id,{id:c.id,type:'case',name:c.title,role:c.status.label,bio:c.summary,sourceIds:c.sourceIds,timeline:c.events});});
      if(!force&&(document.hidden||document.querySelector('dialog[open]')))return false;
      for(const key of Object.keys(D))if(!Object.hasOwn(next,key))delete D[key];
      Object.assign(D,next);actorMetricsIndex=null;atlasModelCache={revision:null,model:null};registryAssetIndexCache={revision:null,index:null};E.clear();C.clear();S.clear();
      for(const [id,record] of nextE)E.set(id,record);for(const [id,record] of nextC)C.set(id,record);for(const [id,record] of nextS)S.set(id,record);
      for(const record of registryEnrichments.values())installRegistryGraph(record);
      if(routeSlice?.compactSearch){retireCompactSearch();compactSearchFailed=false;delete window.DOSIJE_COMPACT_SEARCH_SESSION;}
      if(wholeRegistryPayload)installWholeRegistryGraph(wholeRegistryPayload);
      routeSlice=null;
      delete window.DOSIJE_ROUTE_SLICE;
      if(!force)render(false);
      return true;
    }catch{return false;}
  }
  function refreshVisibleData(force=false){
    if(refreshFlight)return force?refreshFlight.then(ok=>ok&&!routeSlice?true:refreshVisibleData(true)):refreshFlight;
    refreshFlight=performVisibleRefresh(force).finally(()=>{refreshFlight=null;});
    return refreshFlight;
  }
  function hydrateRouteSlice(){
    if(!routeSlice)return Promise.resolve(true);
    if(leavingSlice){leavingSlice=false;return leaveRouteSlice().catch(()=>false);}
    if(!sliceHydration)sliceHydration=Promise.resolve(window.DOSIJE_LIGHT?.rest()).then(()=>refreshVisibleData(true)).then(ok=>{if(ok&&window.DOSIJE_LIGHT)forgetDerived();return ok;}).catch(()=>false).finally(()=>{sliceHydration=null;});
    return sliceHydration;
  }
  // Models built from a slice carry the same edition mark as the whole graph, so they are dropped by hand.
  function forgetDerived(){
    actorMetricsIndex=null;atlasModelCache={revision:null,model:null};registryAssetIndexCache={revision:null,index:null};
    homeMapCache={revision:null,degree:null,adj:null};ownCache={rev:null,model:null};vezaGraphCache=null;rankedFindCache=null;peopleIndexCache=null;
  }
  function caseRouteEntry(hash){
    const light=window.DOSIJE_LIGHT;
    if(typeof light?.caseOf==='function')return light.caseOf(hash);
    const match=/^#\/(slucaj\/([a-zA-Z0-9][a-zA-Z0-9._~-]*))(?:\?(?:(dogadjaj=(?:0|[1-9][0-9]*))|(source-reference=encoded(?:&dogadjaj=(?:0|[1-9][0-9]*)(?:&event-revision=[a-f0-9]{64})?)?)))?$/.exec(hash);
    if(!match)return null;
    const query=new URLSearchParams((match[3]||match[4]||'')),raw=query.get('dogadjaj');
    const ordinal=raw===null?null:Number(raw);
    if(ordinal!==null&&!Number.isSafeInteger(ordinal))return null;
    return {route:match[1],id:match[2],ordinal,hash,sourceReference:!!match[4],revision:query.get('event-revision')};
  }
  function storedWorkspaceHasGraphIntent(raw){
    try{
      const value=JSON.parse(raw||'null');
      if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1||!Array.isArray(value.saved)||!Array.isArray(value.drafts)||
        value.saved.length>1000||value.drafts.length>2000||!(value.saved.length||value.drafts.length))return false;
      const storedId=id=>typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/.test(id);
      const literalUrl=url=>{if(typeof url!=='string')return false;try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
      const validDraft=d=>d&&typeof d==='object'&&!Array.isArray(d)&&typeof d.id==='string'&&typeof d.title==='string'&&d.title.length>0&&d.title.length<=240&&
        typeof d.publisher==='string'&&d.publisher.length<=200&&typeof d.note==='string'&&d.note.length<=6000&&literalUrl(d.url)&&
        typeof d.caseId==='string'&&(!d.caseId||storedId(d.caseId))&&typeof d.createdAt==='string'&&
        ['publishedAt','eventDate'].every(k=>typeof d[k]==='string'&&(d[k]===''||/^\d{4}-\d{2}-\d{2}$/.test(d[k])));
      return value.saved.every(storedId)&&value.drafts.every(validDraft);
    }catch{return false;}
  }
  function recordRouteSection(hash){
    const family=/^#\/(slucaj|osoba|subjekt)(?:[/?]|$)/.exec(hash)?.[1];
    return ({slucaj:'slucajevi',osoba:'ljudi',subjekt:'subjekti'})[family]||'';
  }
  function defaultRecordRoute(hash){
    if(!window.DOSIJE_LIGHT||routeSlice?.interactivePerson||!/^#\/(?:slucaj|osoba|subjekt)(?:[/?]|$)/.test(hash))return false;
    if(/^#\/osoba(?:[/?]|$)/.test(hash)&&/^[a-f0-9]{64}$/.test(document.querySelector?.('meta[name="dosije-interactive-person-index-sha256"]')?.content||''))return false;
    try{return !storedWorkspaceHasGraphIntent(globalThis.localStorage?.getItem('dosije.workspace.v1'));}catch{return true;}
  }
  // Leaving a slice: another small slice if the next route has one, otherwise the whole graph.
  async function leaveRouteSlice(){
    const light=window.DOSIJE_LIGHT,at=location.hash;
    if(light){
      const caseEntry=caseRouteEntry(at);
      const record=caseEntry?.route||(light.profileOf?.(at)?null:at.match(/^#\/((?:slucaj|subjekt|osoba)\/[a-zA-Z0-9][a-zA-Z0-9._~-]*)$/)?.[1]);
      const [snapshot]=await Promise.all([record?light.record?.(record,at):light.snapshot(at),record&&!caseEntry?light.rest():light.need?.(at)]);
      if(at!==location.hash)return !routeSlice||activeSliceRoute()?true:leaveRouteSlice();
      if(!routeSlice)return true;
      if(snapshot){installSlice(snapshot);return true;}
      if(defaultRecordRoute(at))return false;
    }
    return hydrateRouteSlice();
  }
  function installSlice({data:next,stamp,session}){
    if(stamp.compactSearch&&typeof session?.bind!=='function')throw Error('Compact search session missing');
    if(routeSlice?.compactSearch){retireCompactSearch();delete window.DOSIJE_COMPACT_SEARCH_SESSION;compactSearchFailed=false;}
    if(!stamp.compactSearch){window.DOSIJE_SOURCE_ADDITIONS?.apply(next);window.DOSIJE_LOOP_FINDINGS?.apply(next);}
    else window.DOSIJE_COMPACT_SEARCH_SESSION=session;
    for(const key of Object.keys(D))if(!Object.hasOwn(next,key))delete D[key];
    Object.assign(D,next);forgetDerived();E.clear();C.clear();S.clear();
    for(const e of D.entities)E.set(e.id,e);for(const s of D.sources)S.set(s.id,s);
    for(const c of D.cases){C.set(c.id,c);E.set(c.id,{id:c.id,type:'case',name:c.title,role:c.status.label,bio:c.summary,sourceIds:c.sourceIds,timeline:c.events});}
    routeSlice=window.DOSIJE_ROUTE_SLICE=stamp;
  }
  function activeSliceRoute(){
    if(!routeSlice)return false;
    if(routeSlice.compactSearch&&compactSearchFailed)return false;
    if(routeSlice.light)return window.DOSIJE_LIGHT.covers(routeSlice,location.hash);
    const base='#/'+routeSlice.route;
    return location.hash===base || routeSlice.route.startsWith('slucaj/')&&caseRouteEntry(location.hash)?.route===routeSlice.route;
  }
  function sliceIntentStatus(anchor,message){
    const next=anchor.nextElementSibling;
    const node=next?.matches('[data-slice-intent-status]')?next:document.createElement('span');
    if(!node.isConnected){node.dataset.sliceIntentStatus='';node.setAttribute('role','status');anchor.after(node);}
    node.textContent=message;
    return node;
  }
  setInterval(()=>refreshVisibleData(),30000);
  const storeKey = 'dosije.workspace.v1';
  const letters = {"Ђ":"Đ","Ј":"J","Љ":"Lj","Њ":"Nj","Ћ":"Ć","Џ":"Dž","А":"A","Б":"B","В":"V","Г":"G","Д":"D","Е":"E","Ж":"Ž","З":"Z","И":"I","Й":"Й","К":"K","Л":"L","М":"M","Н":"N","О":"O","П":"P","Р":"R","С":"S","Т":"T","У":"U","Ф":"F","Х":"H","Ц":"C","Ч":"Č","Ш":"Š","Щ":"Щ","Ъ":"Ъ","Ы":"Ы","Ь":"Ь","Э":"Э","Ю":"Ю","Я":"Я","а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ж":"ž","з":"z","и":"i","й":"й","к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f","х":"h","ц":"c","ч":"č","ш":"š","щ":"щ","ъ":"ъ","ы":"ы","ь":"ь","э":"э","ю":"ю","я":"я","ђ":"đ","ј":"j","љ":"lj","њ":"nj","ћ":"ć","џ":"dž"};
  const latin = (replaceChar => text => String(text).replace(/[А-Яа-яЂђЈјЉљЊњЋћЏџ]/g, replaceChar))(c => letters[c] ?? c);
  const normalize = text => latin(text).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Lookup keys only: spelling equivalence must not change record IDs or joins.
  const searchLetters={...letters,Đ:'dj',đ:'dj',Ђ:'dj',ђ:'dj',
    Ǆ:'dz',ǅ:'dz',ǆ:'dz',Ǉ:'lj',ǈ:'lj',ǉ:'lj',Ǌ:'nj',ǋ:'nj',ǌ:'nj'};
  const searchLetter=c=>searchLetters[c]??c;
  function normalizeSearch(text){
    return String(text).trim()
      .replace(/[А-Яа-яЂђЈјЉљЊњЋћЏџĐđ\u01c4-\u01cc]/g,searchLetter)
      .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }
  const esc = text => String(text ?? '').replace(/[\u2013\u2014]/g,'-').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeUrl = value => { try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol)&&!u.username&&!u.password ? u.href : ''; } catch { return ''; } };
  const uid = () => globalThis.crypto?.randomUUID?.() || `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const app = document.getElementById('app');
  let workspace = {version:1, saved:[], drafts:[], script:'cyr', follow:{}};
  let storageAvailable = true;
  // Stored ids are checked by shape when the browser's own copy is read: a record that
  // a later edition no longer has (or a route slice does not carry) must not wipe the desk.
  const storedId = id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/.test(id);
  function validDraft(d, known=true) {
    return d && typeof d.id === 'string' && typeof d.title === 'string' && d.title.length > 0 && d.title.length <= 240 && typeof d.publisher === 'string' && d.publisher.length <= 200 && typeof d.note === 'string' && d.note.length <= 6000 && safeUrl(d.url) && typeof d.caseId === 'string' && (!d.caseId || (known ? C.has(d.caseId) : storedId(d.caseId))) && typeof d.createdAt === 'string' && ['publishedAt','eventDate'].every(k => d[k] === '' || /^\d{4}-\d{2}-\d{2}$/.test(d[k]));
  }
  // version 1 stays: `follow` (per followed id: when it was last seen) is optional, so
  // older copies and older code read each other's data.
  function parseWorkspace(value, known=true) {
    if (!value || value.version !== 1 || !Array.isArray(value.saved) || !Array.isArray(value.drafts) || value.saved.length > 1000 || value.drafts.length > 2000) throw new Error('Неподржан формат резервне копије.');
    if (value.saved.some(id => !storedId(id) || (known && !C.has(id) && !E.has(id))) || value.drafts.some(d => !validDraft(d, known))) throw new Error('Резервна копија садржи неисправне или непознате податке.');
    const saved=[...new Set(value.saved)];
    const follow=window.DOSIJE_FOLLOW?.normalizeFollow(value.follow, saved) || {};
    return {version:1, saved, drafts:[...new Map(value.drafts.map(d => [d.id,d])).values()], script:value.script === 'lat' ? 'lat' : 'cyr', follow};
  }
  try { const raw = localStorage.getItem(storeKey); if (raw) workspace = parseWorkspace(JSON.parse(raw), false); } catch { storageAvailable = false; }
  const state = {personFilter:'all', caseFilter:'all', sourceFilter:'all', entityFilter:'all', organizationFacet:'all', query:'', graphMode:'politics', graphFocus:'', graphSelection:null, graphHistory:[], graphYear:'all',graphUnknownPeriods:false,graphCompare:false,graphBefore:2005,graphAfter:2020,findingActor:'all',findingCase:'all',findingLevel:'all',accusedTier:'all',accusedSort:'imena', graphCase:'all', graphKind:'all', graphRelation:'all', graphPage:0, zoom:1, year:'all', timelineCase:'all',leadFocus:'',leadEdge:null,leadPage:0,signalMethod:'all',signalPage:0,auditQuery:'',auditStatus:'all',auditPage:0,auditOrganization:null,atlasTerritory:'',registryCategory:'all',registryYear:'all',registryOrganization:'all',registryFilingType:'all',registryAssetQuery:'',compareA:'',compareB:'',compareQueryA:'',compareQueryB:'',homeSeed:'',homeMapSize:8,homePanel:null,homePanelStack:[],contributeQuestions:6,accusedShown:40};
  const isMobileViewport=()=>typeof window.matchMedia==='function'&&window.matchMedia('(max-width:850px)').matches;
  let returnFocus = null;
  const viewAssets=new Map();
  // The local server answers asset-register-record-*.json; the static edition (GitHub Pages)
  // ships each profile as a small gzip file that the browser unpacks itself.
  async function fetchAssetRegisterRecord(kind,id){
    if(!['person','organization','declaration'].includes(kind)||!/^\d+$/.test(String(id)))return {pending:true};
    try{const response=await fetch(`asset-register-record-${kind}-${id}.json`);if(response.ok&&(response.headers.get('content-type')||'').includes('json'))return await response.json();}catch{}
    try{
      const response=await fetch(`registry-profiles/${kind}-${id}.json.gz`);if(!response.ok)return {pending:true};
      const bytes=new Uint8Array(await response.arrayBuffer());
      let text;
      if(bytes[0]===0x1f&&bytes[1]===0x8b){
        if(typeof DecompressionStream!=='function')return {pending:true};
        text=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      }else text=new TextDecoder().decode(bytes);
      const payload=JSON.parse(text);return payload&&typeof payload==='object'&&!Array.isArray(payload)?payload:{pending:true};
    }catch{return {pending:true};}
  }
  const corpusCoverageEnabled=()=>document.querySelector('meta[name="dosije-corpus-coverage"]')?.content==='1';
  const archiveEnabled=()=>document.querySelector('meta[name="dosije-archive"]')?.content==='1';
  const conclusionsEnabled=()=>document.querySelector('meta[name="dosije-conclusions"]')?.content==='1';
  const profileBriefEnabled=()=>document.querySelector('meta[name="dosije-profile-brief"]')?.content==='1';
  function withProfileBrief(html,id){const brief=profileBriefEnabled()&&window.DOSIJE_PROFILE_BRIEF_VIEW?.renderProfile(id)||'';if(!brief)return html;const at=html.indexOf('<div class="profile-tabs"');return at<0?brief+html:html.slice(0,at)+brief+html.slice(at);}
  const gapsEnabled=()=>document.querySelector('meta[name="dosije-gaps"]')?.content==='1';
  function gapsContext(){return {...patternContext(),caseTitle:id=>C.get(id)?.title||'',entityName:id=>E.get(id)?.name||'',entityText:(id,index)=>E.get(id)?.timeline?.[index]?.text||''};}
  function gapsSection(kind,id){return gapsEnabled()&&window.DOSIJE_GAPS_VIEW?(kind==='case'?window.DOSIJE_GAPS_VIEW.renderCase(id,gapsContext()):window.DOSIJE_GAPS_VIEW.renderEntity(id,gapsContext()))||'':'';}
  const promisesEnabled=()=>document.querySelector('meta[name="dosije-promises"]')?.content==='1';
  const promiseContext=()=>({entityHref:id=>E.has(id)?entityRoute(E.get(id)):'',caseHref:id=>C.has(id)?'#/slucaj/'+encodeURIComponent(id):'',caseTitle:id=>C.get(id)?.title||id});
  const affiliationSignalsEnabled=()=>document.querySelector('meta[name="dosije-affiliation-signals"]')?.content==='1';
  const tiesTimelineEnabled=()=>document.querySelector('meta[name="dosije-ties-timeline"]')?.content==='1';
  const patternsEnabled=()=>document.querySelector('meta[name="dosije-patterns"]')?.content==='1';
  const patternsReady=()=>patternsEnabled()&&window.DOSIJE_PATTERNS_VIEW&&window.DOSIJE_PATTERNS_DATA;
  function patternContext(){return {entityHref:id=>E.has(id)?entityRoute(E.get(id)):'',caseHref:id=>C.has(id)?'#/slucaj/'+encodeURIComponent(id):'',eventText:(caseId,index)=>C.get(caseId)?.events?.[index]?.text||''};}
  function patternSection(scope){return patternsReady()?window.DOSIJE_PATTERNS_VIEW.section(window.DOSIJE_PATTERNS_DATA,scope,patternContext()):'';}
  const officialRegistersEnabled=()=>document.querySelector('meta[name="dosije-official-registers"]')?.content==='1';
  const brojkeEnabled=()=>document.querySelector('meta[name="dosije-brojke"]')?.content==='1';
  const brojkeRoute=()=>brojkeEnabled()&&location.hash==='#/brojke';
  const opstinaDossierEnabled=()=>document.querySelector('meta[name="dosije-opstina-dosije"]')?.content==='1';
  const opstinaDossierCode=hash=>/^#\/opstina\/([789][0-9]{4})$/.exec(hash)?.[1]||'';
  const opstinaDossierTarget=hash=>hash==='#/opstina'?'index':opstinaDossierCode(hash);
  const publisherInArchive=id=>archiveEnabled()&&
    (document.querySelector('meta[name="dosije-archive-publisher-ids"]')?.content||'').split(' ').includes(id);
  function mediaFrequencyEnabled(){
    return document.querySelector('meta[name="dosije-media-frequency"]')?.content==='1';
  }
  function profileCorpusAsset(actor){
    const version=document.querySelector('meta[name="dosije-profile-corpus"]')?.content;
    if(!actor||!/^[a-f0-9]{16}$/.test(version||''))return null;
    let hash=2166136261;
    for(const byte of new TextEncoder().encode(actor))hash=Math.imul(hash^byte,16777619);
    return 'profile-corpus-'+version+'-'+((hash>>>0)%64).toString(16).padStart(2,'0')+'.js';
  }
  function profileCorpusOptions(actor){
    const part=window.DOSIJE_PROFILE_CORPUS?.[profileCorpusAsset(actor)];
    return part?{corpus:part.corpus,mentions:part.mentions}:{};
  }
  function profileCorpusRouteActor(route){
    const [,rawId]=location.hash.replace(/^#\/?/,'').split('?')[0].split('/');
    const id=routeRecordId(route,rawId,new URLSearchParams(location.hash.split('?')[1]||'').get('source-reference')==='encoded');
    return E.has(id)?id:null;
  }
  const ugovoriEnabled=()=>document.querySelector('meta[name="dosije-ugovori"]')?.content==='1';
  function ugovoriRouteId(route){if(!ugovoriEnabled()||location.hash.includes('?trag=')||!['slucaj','subjekt'].includes(route))return null;const [actual,rawId,...extra]=location.hash.replace(/^#\/?/,'').split('?')[0].split('/');if(actual!==route||extra.length)return null;const id=routeRecordId(route,rawId,new URLSearchParams(location.hash.split('?')[1]||'').get('source-reference')==='encoded');return route==='slucaj'?C.has(id)?id:null:['company','organization','institution'].includes(E.get(id)?.type)?id:null;}
  function ugovoriSection(route,id){if(id!==ugovoriRouteId(route)||!id)return '';return (route==='slucaj'?window.DOSIJE_UGOVORI_VIEW?.renderCase(id):window.DOSIJE_UGOVORI_VIEW?.renderActor(id))||'';}
  function mediaLensRouteId(){
    const match=/^#\/mediji\/([A-Za-z0-9][A-Za-z0-9_-]{0,179})$/.exec(location.hash);
    return match?match[1]:null;
  }
  function mediaLensAdmitted(id=mediaLensRouteId()){
    if(!id||id!==mediaLensRouteId())return false;
    const revision=document.querySelector('meta[name="dosije-media-lens"]')?.content;
    if(!revision||!/^[a-f0-9]{64}$/.test(revision)||D.meta?.revision!==revision)return false;
    const roster=document.querySelector('meta[name="dosije-media-lens-ids"]')?.content;
    if(!roster||! /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}(?: [A-Za-z0-9][A-Za-z0-9_-]{0,179})*$/.test(roster))return false;
    const ids=roster.split(' ');
    if(ids.some((value,index)=>index>0&&ids[index-1]>=value)||!ids.includes(id))return false;
    return ['media','company','platform','institution'].includes(E.get(id)?.type)&&
      (D.mediaActors||[]).some(row=>row.id===id&&['Медиј или редакција','Медиј','Емитер','Издавач'].includes(row.role));
  }
  function loadViewAssets(route){
    if(route==='revizija'){
      const cohort=auditCohortView(location.hash);
      if(cohort)return cohort===1&&loadAuditCohort();
    }
    if(route==='istrazivanje'){
      const atlas=corpusAtlasEntry(location.hash);
      if(atlas)return atlas===1&&loadCorpusAtlas();
    }
    if(route==='istrazivanje'){
      const queryStart=location.hash.indexOf('?');
      const search=queryStart<0?'':location.hash.slice(queryStart+1);
      if([search,search.split('?',1)[0]].some(query=>new URLSearchParams(query).getAll('view').includes('evidence-outcomes')))return false;
    }
    const carryTrail=['slucaj','osoba','subjekt'].includes(route)&&location.hash.includes('?trag=');
    const files=({novo:['scene-edition-delta.js'],podaci:['scene-datasets.js'],veza:['comention-data.js'],mediji:['media-data.js','media-orientation-data.js','media-timeline-data.js','media-source-coverage-data.js','media-events-data.js','headline-events-data.js','resource-status-data.js'],novac:['finance-data.js'],poredjenje:['comparison-data.js'],istrazivanje:['research-state.js','analysis-signals.js','corpus-candidates.js','corpus-discovery-metadata.js'],mreza:['corpus-candidates.js','analysis-signals.js','comention-data.js'],tragovi:['research-state.js'],trag:['public-investigation-search.js','investigation-model.js','investigation-trail-nav.js','scene-investigation-evidence.js','investigation-compare.js','investigation-compare-panel.js','investigation-workspace.js','investigation-brief.js','investigation-brief-ui.js','investigation-page.js'],signali:['analysis-signals.js','comention-data.js'],doprinesi:['analysis-signals.js'],revizija:['audit-data.js'], 'radni-sto':['inbox.js'],imovina:['asset-logic.js'],'registar-imovine':['asset-logic.js'],osoba:['asset-logic.js','finance-data.js','media-data.js','corpus-candidates.js','corpus-mentions-data.js','comention-data.js'],subjekt:['finance-data.js','media-data.js','corpus-candidates.js','corpus-mentions-data.js','comention-data.js']})[carryTrail?'trag':route]||[];
    const profileAsset=!carryTrail&&['osoba','subjekt'].includes(route)&&profileCorpusAsset(profileCorpusRouteActor(route));
    if(profileAsset&&viewAssets.get(profileAsset)!=='failed'&&(viewAssets.get(profileAsset)!=='ready'||window.DOSIJE_PROFILE_CORPUS?.[profileAsset])){
      for(const full of ['corpus-candidates.js','corpus-mentions-data.js']){const idx=files.indexOf(full);if(idx>=0)files.splice(idx,1);}
      files.push(profileAsset);
    }
    if(route==='mreza'&&lightNetwork()){const part=profileCorpusAsset(networkCenter());files.splice(0,files.length,...(part?[part]:[]),'comention-data.js');}
    if(route==='istrazivanje'&&new URLSearchParams(location.hash.split('?')[1]||'').get('view')==='korpus')
      files.push('scene-corpus-workbench.js','corpus-workbench-adapter.js');
    if(['osoba','subjekt'].includes(route)&&document.querySelector('meta[name="dosije-speech-available"][content="1"]'))files.push('speech-profile.js','speech-data.js');
    if(route==='izvori'){
      const sepaScripts=document.getElementById?.('dosije-source-sepa-scripts');
      if(sepaScripts)for(const item of sepaScripts.content.querySelectorAll('script[src]'))files.push(item.getAttribute('src'));
      const query=location.hash.split('?')[1]||'';
      if(new URLSearchParams(query).get('reviewed')==='visual'||window.DOSIJE_SOURCE_APPROVED_QUESTIONS?.requestId?.(query,{sources:typeof D!=='undefined'?D.sources:[]}))
        files.push('analysis-signals.js');
    }
    if(route==='slucaj')files.push('case-timeline-view.js','case-gaps.js');
    if(['slucaj','subjekt'].includes(route)&&document.querySelector?.('meta[name="dosije-ugovori"]')?.content==='1'&&ugovoriRouteId(route))files.push('ugovori-view.js','ugovori-data.js');
    if(route==='registar-imovine'&&/^#\/registar-imovine\/(person|nelogicnosti)(\/|$)/.test(location.hash))files.push('asset-declarations-view.js','asset-question-reviews.js','asset-articles.js');
    if(route==='slucaj'&&document.querySelector('meta[name="dosije-office-at-time"]')?.content==='1')files.push('scene-office-at-time.js','office-at-time-data.js');
    if(['mediji','osoba','subjekt','slucaj'].includes(route)&&mediaFrequencyEnabled())
      files.push('media-frequency-data.js','media-frequency.js');
    if(['osoba','subjekt','slucaj'].includes(route)&&!window.DOSIJE_SCENE)files.push('scene.js');
    if(['osoba','subjekt'].includes(route)&&document.querySelector('meta[name="dosije-actor-chronology"]')?.content==='1')files.push('actor-chronology-scene.js');
    if(['osoba','subjekt','signali'].includes(route)&&affiliationSignalsEnabled())files.push('affiliation-signals.js');
    if(['subjekt','izbori','konkursi','opstina'].includes(route)&&officialRegistersEnabled()){files.push('official-registers.js');if(route==='izbori')files.push('municipality-geo-data.js');}
    if(route==='opstina'&&opstinaDossierEnabled()&&opstinaDossierTarget(location.hash))files.push('opstina-dosije.js');
    if(route==='mediji')files.push('media-publisher.js');
    if(route==='mediji'&&mediaLensAdmitted())files.push('media-lens.js','media-lens-data.js');
    if(route==='mediji'&&mediaFrequencyEnabled())files.push('media-publisher-data.js');
    if((route==='arhiva'||route==='pretraga')&&archiveEnabled())files.push('archive-view.js');
    if(route==='pretraga'&&publicNavigationEnabled()&&!window.DOSIJE_LIGHT?.earlyNavigationAvailable?.()){const params=new URLSearchParams(location.hash.split('?')[1]||''),raw=params.get('q');if(typeof raw==='string'&&raw.length<=publicNavigationQueryLimit&&raw.trim()&&!window.DOSIJE_SEARCH?.SECTIONS?.some(([key])=>key===params.get('vrsta')))files.push('public-navigation-search.js');}
    if(route==='veze-kroz-vreme'&&tiesTimelineEnabled())files.push('ties-timeline-view.js');
    if(['obrasci','osoba','subjekt','slucaj'].includes(route)&&patternsEnabled())files.push('patterns-view.js','patterns-data.js');
    if((route==='slucaj'||route==='zakljucci')&&conclusionsEnabled())files.push('conclusions-view.js','conclusions-data.js');
    if(['osoba','subjekt','uporedi'].includes(route)&&profileBriefEnabled())files.push('profile-brief-view.js','profile-brief-data.js');
    if(['praznine','slucaj','osoba','subjekt'].includes(route)&&gapsEnabled())files.push('gaps-view.js','gaps-data.js');
    if(['rokovi','osoba','subjekt','slucaj'].includes(route)&&promisesEnabled())files.push('promises-view.js','promises-data.js');
    if(route==='pokrivenost'&&corpusCoverageEnabled())files.push('corpus-coverage-view.js');
    if(route==='brojke'&&brojkeRoute())files.push('brojke-view.js');
    if(typeof D!=='undefined'&&D.brief&&files.includes('profile-brief-data.js'))files.splice(files.indexOf('profile-brief-data.js'),1); // a small profile record brings its own brief
    files.forEach(filename=>{if(viewAssets.has(filename))return;viewAssets.set(filename,'loading');const script=document.createElement('script');if(/^sepa-data(?:-part-[0-9]+)?\.js$/.test(filename))script.async=false;script.src=filename;script.onload=()=>{if(filename==='analysis-signals.js'&&window.DOSIJE_SIGNALS?.signals){const signals=window.DOSIJE_SIGNALS.signals;window.DOSIJE_SIGNALS.signals=signals.filter(s=>!(s.method==='corpus-pattern-detector'&&s.label?.startsWith('TEMPORAL_SEQUENCE:')&&!s.corpusEvidence));}viewAssets.set(filename,'ready');script.remove();if(!corpusAtlasEntry(location.hash))render(false);};script.onerror=()=>{viewAssets.set(filename,'failed');script.remove();if(!corpusAtlasEntry(location.hash)){toast('Додатни подаци нису учитани. Освежите страницу.');render(false);}};document.head.append(script);});
    return files.some(name=>viewAssets.get(name)==='loading');
  }
  const corpusAtlasEntry=hash=>{
    const loader=window.DOSIJE_CORPUS_ATLAS_LOADER;
    if(loader)return loader.classify(hash);
    // Without the shared authority, only reserve the namespace; accept no Atlas selection.
    const at=hash?.indexOf('?')??-1;
    if(at<0||!['#/istrazivanje','#istrazivanje'].includes(hash.slice(0,at)))return 0;
    return new URLSearchParams(hash.slice(at+1).split('?',1)[0]).getAll('view').includes('korpus-mapa')?-1:0;
  };
  let corpusAtlasState='new',corpusAtlasData=null,corpusAtlasMount=null;
  let investigationMount=null;
  function loadCorpusAtlas(){
    if(corpusAtlasState!=='new')return corpusAtlasState==='loading';
    corpusAtlasState='loading';
    window.DOSIJE_CORPUS_ATLAS_LOADER.load()
      .then(data=>{corpusAtlasData=data;corpusAtlasState='ready';})
      .catch(()=>{corpusAtlasState='failed';})
      .then(()=>{if(corpusAtlasEntry(location.hash)===1)render(false);});
    return true;
  }
  const auditCohortRoute='#/revizija?view=korpusi';
  function auditCohortView(hash){
    if(hash===auditCohortRoute)return 1;
    if(typeof hash!=='string')return 0;
    const at=hash.indexOf('?');
    if(at<0||!['#/revizija','#revizija'].includes(hash.slice(0,at)))return 0;
    const raw=hash.slice(at+1);
    return [raw,raw.split('?',1)[0]].some(q=>new URLSearchParams(q).getAll('view').includes('korpusi'))?-1:0;
  }
  function loadAuditCohort(){
    const src='scene-dri-cohorts.js';
    if(viewAssets.has(src))return viewAssets.get(src)==='loading';
    viewAssets.set(src,'loading');
    const node=document.createElement('script');node.src=src;node.integrity='sha256-HXQUpKgzWnF5XnDF6TLUEcNmsW6pWkfsHARUIDx9UQ8=';
    const done=ok=>{node.remove();viewAssets.set(src,ok?'ready':'failed');if(auditCohortView(location.hash)===1)render(false);};
    node.onload=()=>done(window.DOSIJE_DRI_COHORTS?.route===auditCohortRoute);
    node.onerror=()=>done(false);document.head.append(node);return true;
  }
  const authoredTranslations = Object.entries(D.uiTranslations || {}).sort((a,b)=>b[0].length-a[0].length);
  const translateAuthored = value => authoredTranslations.reduce((text,[original,translated])=>text.split(original).join(translated),String(value));
  function localize(root = document) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n => n.parentElement?.closest('script,style,textarea,input,[data-exact-source-id]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => { const text=n.parentElement?.closest('[data-original-source]')?n.nodeValue:translateAuthored(n.nodeValue); n.nodeValue=workspace.script==='lat'?latin(text):text; });
    root.querySelectorAll?.('[placeholder],[aria-label],[title]').forEach(el => ['placeholder','aria-label','title'].forEach(k => { if (el.hasAttribute(k)) { const text=translateAuthored(el.getAttribute(k));el.setAttribute(k,workspace.script==='lat'?latin(text):text); } }));
  }
  const tr = text => workspace.script === 'lat' ? latin(text) : text;
  function persist(quiet=false) {
    try { localStorage.setItem(storeKey, JSON.stringify(workspace)); storageAvailable = true; return true; }
    catch { storageAvailable = false; if(!quiet)toast('Меморија прегледача није доступна. Извезите резервну копију.'); return false; }
  }
  /* ═══ ПРАЋЕЊЕ: шта је ново од последње посете ═════════════════════════════
     За сваки праћени запис прегледач памти када је последњи пут прегледан
     (workspace.follow). Промене долазе из статичног follow-feed/ издања;
     ништа се не шаље, а без localStorage ознаке важе до затварања странице. */
  const FOLLOW=window.DOSIJE_FOLLOW||null;
  const followFeedEnabled=()=>Boolean(FOLLOW)&&/^[0-9a-f]{8}$/.test(document.querySelector('meta[name="dosije-follow-feed"]')?.content||'');
  const followState={status:'idle',items:new Map(),loadedIds:new Set(),requested:'',edition:'',loader:null};
  const followNow=()=>new Date().toISOString();
  const followRevision=()=>/^[0-9a-f]{1,64}$/.test(D.meta?.revision||'')?D.meta.revision:'';
  const followExtraKeys=id=>C.has(id)&&FOLLOW?FOLLOW.caseEventKeys(C.get(id)):[];
  let followCaseId='';
  function ensureFollowEntries(){
    if(!FOLLOW)return false;
    if(!workspace.follow||typeof workspace.follow!=='object')workspace.follow={};
    return FOLLOW.ensureEntries(workspace.follow,workspace.saved,followNow());
  }
  function followEntryForNewFollow(id){
    const loaded=followState.status==='ready'&&followState.loadedIds.has(id);
    // Without the feed a case still has its own events, so its markers can start now.
    if(loaded||!followFeedEnabled())return FOLLOW.seenEntry(followState.items.get(id),followNow(),followRevision(),followExtraKeys(id));
    return {seenAt:followNow(),baseline:true};
  }
  function followSummary(){
    if(!FOLLOW||followState.status!=='ready')return null;
    return FOLLOW.summarize(workspace.saved.filter(id=>followState.loadedIds.has(id)),workspace.follow,followState.items);
  }
  function followBadge(){
    const total=followSummary()?.total||0;
    return total?`<b class="follow-unseen" data-follow-badge title="${total} ${esc(FOLLOW.countLabel(total).replace(/^\d+ /,''))} од последње посете">${total}<span class="sr-only"> ${esc(FOLLOW.countLabel(total).replace(/^\d+ /,''))}</span></b>`:'';
  }
  function followResolveItem(id){
    if(C.has(id))return {title:C.get(id).title,href:'#/slucaj/'+id,kind:'Предмет'};
    const e=E.get(id);
    return e&&e.type!=='case'?{title:e.name,href:entityRoute(e),kind:kindName(e.type)}:null;
  }
  function followResolveRow(row,itemId){
    const [key,,,kind,,,,ref]=row;
    if(kind!=='event'&&kind!=='case-event')return null;
    const caseId=kind==='event'?itemId:Array.isArray(ref)?ref[0]:'';
    const c=C.get(caseId);if(!c)return null;
    const keys=FOLLOW.caseEventKeys(c);let index=keys.indexOf(key);
    if(index<0&&Number.isInteger(kind==='event'?ref:ref?.[1])&&c.events[kind==='event'?ref:ref[1]])index=kind==='event'?ref:ref[1];
    const event=c.events[index];if(!event)return null;
    const source=(event.sourceIds||[]).map(sid=>S.get(sid)).find(x=>x&&safeUrl(x.url));
    const text=String(event.text||'').replace(/\s+/g,' ').trim();
    return {label:text.length>220?text.slice(0,219).trimEnd()+'…':text,url:source?safeUrl(source.url):'',publisher:source?.publisher||'',href:`#/slucaj/${caseId}?dogadjaj=${index}`,context:kind==='case-event'?c.title:''};
  }
  function followNewsHTML(){
    if(!FOLLOW||!workspace.saved.length)return '';
    const ready=followState.status==='ready';
    return FOLLOW.renderNews({ids:workspace.saved,follow:workspace.follow||{},ready,error:!followFeedEnabled()||followState.status==='error',summary:ready?followSummary():null,storageAvailable},{esc,date,resolveItem:followResolveItem,resolveRow:followResolveRow});
  }
  function decorateFollowedCase(id=followCaseId){
    const c=C.get(id);if(!FOLLOW||!c||!app.querySelector('.scene-events'))return;
    app.querySelectorAll('[data-follow-new-marker],[data-follow-case-strip]').forEach(node=>node.remove());
    const saved=workspace.saved.includes(id),entry=workspace.follow?.[id];
    const fresh=saved?FOLLOW.newEventIndexes(c,entry,S,followState.edition):[];
    const marker='<span class="follow-new-marker" data-follow-new-marker>Ново од ваше последње посете</span>';
    for(const i of fresh){
      app.querySelector(`.scene-events [data-scene-event="${i}"]`)?.insertAdjacentHTML('beforeend',marker);
      app.querySelectorAll('.scene-archive-content .timeline-event')[i]?.querySelector('.timeline-date')?.insertAdjacentHTML('beforeend','<br>'+marker);
    }
    const since=entry?.seenAt&&!entry.baseline?date(entry.seenAt.slice(0,10)):'';
    const feed=itemFeedLink(id);
    const body=!saved?`<p>Пратите предмет и при следећој посети видећете који су записи нови.</p>${followButton(id)}${feed}`
      :fresh.length?`<p><strong>${esc(FOLLOW.countLabel(fresh.length))}</strong> у хронологији од ваше последње посете${since?' ('+esc(since)+')':''}. Нови записи су означени.</p><button type="button" class="button secondary" data-action="follow-seen" data-id="${esc(id)}">Означи као прегледано</button>${feed}`
      :`<p>Пратите овај предмет. ${entry?.baseline?'Нове записе означићемо при следећој посети.':`Нема нових записа у хронологији од последње посете${since?' ('+esc(since)+')':''}.`}</p>${followButton(id)}${feed}<a class="text-link" href="#/radni-sto">Шта је ново на радном столу</a>`;
    const heading=app.querySelector('.scene-events')?.previousElementSibling;
    (heading||app.querySelector('.scene-events')).insertAdjacentHTML('beforebegin',`<div class="follow-case-strip${fresh.length?' has-news':''}" data-follow-case-strip role="status">${body}</div>`);
    localize(app.querySelector('[data-follow-case-strip]')||app);
    app.querySelectorAll('[data-follow-new-marker]').forEach(node=>localize(node));
  }
  function refreshFollowViews(){
    document.querySelectorAll('[data-follow-badge-host]').forEach(host=>{host.querySelector('[data-follow-badge]')?.remove();host.insertAdjacentHTML('beforeend',followBadge());localize(host);});
    const news=document.querySelector('[data-follow-news]');
    if(news){const focused=news.contains(document.activeElement);news.outerHTML=followNewsHTML();const next=document.querySelector('[data-follow-news]');if(next){localize(next);if(focused)next.querySelector('h2')?.setAttribute('tabindex','-1'),next.querySelector('h2')?.focus();}}
    if(followCaseId&&location.hash.split('?')[0].startsWith('#/slucaj/'))decorateFollowedCase();
  }
  function loadFollowFeed(){
    if(!followFeedEnabled()||!workspace.saved.length)return;
    const ids=workspace.saved.slice(),key=ids.slice().sort().join('|');
    if(followState.requested===key&&followState.status!=='error')return;
    followState.loader||=FOLLOW.createLoader((url,options)=>fetch(url,options));
    followState.status='loading';followState.requested=key;
    followState.loader.load(ids).then(({index,items})=>{
      if(followState.requested!==key)return;
      for(const id of ids){if(items.has(id))followState.items.set(id,items.get(id));else followState.items.delete(id);}
      followState.loadedIds=new Set(ids);followState.edition=/^\d{4}-\d{2}-\d{2}$/.test(index.edition||'')?index.edition:'';followState.status='ready';
      if(FOLLOW.captureBaselines(workspace.follow,followState.items,followNow(),followRevision(),followExtraKeys,followState.loadedIds))persist(true);
      refreshFollowViews();
    }).catch(()=>{if(followState.requested!==key)return;followState.status='error';refreshFollowViews();});
  }
  function markFollowSeen(ids){
    if(!FOLLOW)return;
    const now=followNow();
    for(const id of ids)if(workspace.saved.includes(id))workspace.follow[id]=FOLLOW.seenEntry(followState.loadedIds.has(id)?followState.items.get(id):null,now,followRevision(),followExtraKeys(id));
    const ok=persist(true);
    refreshFollowViews();
    toast(ok?'Означено као прегледано.':'Означено као прегледано док је страница отворена; меморија прегледача није доступна.');
  }
  if(ensureFollowEntries()&&storageAvailable)persist(true);
  // Once the case-details panel has been filled by its own listener, mark its new events too.
  function markFollowedCaseDetails(event){const details=event.target;if(details?.matches?.('details[data-case-details]')&&details.open)setTimeout(()=>decorateFollowedCase(details.dataset.caseDetails),0);}
  document.addEventListener('toggle',markFollowedCaseDetails,true);
  let toastTimer;
  function toast(message) {
    const element = document.getElementById('toast'); element.textContent = tr(message); element.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('visible'), 3800);
  }
  const icons = {
    arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>', search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', close:'<path d="m6 6 12 12M6 18 18 6"/>', bookmark:'<path d="M6 4h12v17l-6-4-6 4Z"/>', file:'<path d="M14 3H5v18h14V8Z"/><path d="M14 3v6h5M8 13h8M8 17h6"/>', network:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m10 8-4 7m8-7 4 7M8 18h8"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>', external:'<path d="M14 3h7v7m0-7L11 13M10 5H4v15h15v-6"/>', check:'<path d="m5 12 4 4L20 5"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/>', people:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-16a3 3 0 0 1 0 6m2 4a5 5 0 0 1 2 4v2"/>', building:'<path d="M3 21h18M5 21V6l7-3 7 3v15M9 8h1m4 0h1M9 12h1m4 0h1M9 16h1m4 0h1M10 21v-3h4v3"/>', download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>', reset:'<path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/>', chevron:'<path d="m9 5 7 7-7 7"/>', globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>', back:'<path d="M20 12H5m5-5-5 5 5 5"/>', flag:'<path d="M6 21V4M6 5h12l-2.5 4L18 13H6"/>', scale:'<path d="M12 4v16M6 20h12M5 8h14M8 8l-3 6a3.2 3.2 0 0 0 6 0L8 8Zm8 0-3 6a3.2 3.2 0 0 0 6 0l-3-6Z"/>', coins:'<circle cx="8.5" cy="8.5" r="5.5"/><path d="M17.5 13.5a5.5 5.5 0 1 1-7-7"/>', home:'<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>', car:'<path d="M4 15h16l-1.6-5.2a2 2 0 0 0-1.9-1.3H7.5a2 2 0 0 0-1.9 1.3L4 15Z"/><path d="M4 15v3h3v-3m10 0v3h3v-3M4 15h16"/>', warning:'<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10.5V15m0 3v.5"/>', shield:'<path d="m12 3 7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6l7-3Z"/>', link:'<path d="m9 15 6-6"/><path d="m11 5 1.5-1.5a4.2 4.2 0 0 1 6 6L17 11m-4 8-1.5 1.5a4.2 4.2 0 0 1-6-6L7 13"/>', chart:'<path d="M4 20V7m5 13V11m5 9V4m5 16V9"/>'
  };
  const icon = (name, size=16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.file}</svg>`;
  const date = value => {
    if (!value) return 'датум није наведен';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) { const [y,m,d] = value.split('-'); return `${Number(d)}.${Number(m)}.${y}.`; }
    return value.replace('-Q4','. / IV квартал');
  };
  const entityRoute = e => `#/${e.type==='case'?'slucaj':e.type === 'person' ? 'osoba' : 'subjekt'}/${e.id}`;
  const kindName = kind => ({person:'Особа',company:'Компанија',institution:'Институција',organization:'Организација, врста за проверу',party:'Странка',media:'Медиј',platform:'Платформа',electoral_list:'Изборна листа',parliamentary_group:'Посланичка група',case:'Предмет'}[kind] || 'Врста није утврђена');
  const symbol = e => e.logo||(e.id==='skupstina'?'assets/parliament.jpg':`assets/${['company','platform','case'].includes(e.type)?e.type:['party','electoral_list','parliamentary_group'].includes(e.type)?'party':'institution'}.svg`);
  const sourceKindName = kind => ({document:'Институционални документ',reporting:'Новинарски извор',platform:'Извештај платформе',lead:'Траг за проверу',monitoring:'Извештај мониторинга'}[kind]||'Извор за проверу');
  const personCategory = e => ({politics:'Јавна функција',business:'Пословне везе',whistleblower:'Узбуњивач'}[e.category] || 'Јавни интерес');
  const caseLinks = id => D.cases.filter(c => c.participants.some(p => p.id === id));
  const relationsFor = id => D.relations.filter(r => r.from === id || r.to === id);
  const initials = name => name.split(' ').slice(0,2).map(s => s[0]).join('');
  const badge = c => `<span class="badge ${c.status.kind}">${c.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'По извору: ':''}${esc(c.status.label)}</span>`;
  function followButton(id, small=false) {
    const saved = workspace.saved.includes(id);
    return `<button data-action="save" data-id="${id}" aria-pressed="${saved}" aria-label="${saved?'Уклони из праћења':'Прати'}: ${esc(C.get(id)?.title || E.get(id)?.name)}" class="${small?'bookmark-small'+(saved?' saved':''):'button'+(saved?' followed':' secondary')}">${icon(saved?'check':'bookmark',small?16:14)}${small?'':saved?'Пратим':'Прати '+(C.has(id)?'случај':E.get(id)?.type==='person'?'особу':'субјект')}</button>`;
  }
  // Канал вести (Atom) по запису (feeds/): веза „Претплати се“ поред дугмета за праћење. Индекс
  // feeds/index.json каже који записи имају канал, па веза никад не води на непостојећу датотеку.
  const itemFeedState={status:'idle',index:null};
  const itemFeedsEnabled=()=>Boolean(FOLLOW?.itemFeedPath)&&/^[0-9a-f]{8}$/.test(document.querySelector('meta[name="dosije-item-feeds"]')?.content||'');
  function itemFeedLink(id){
    if(!itemFeedsEnabled())return '';
    if(itemFeedState.status==='ready')return FOLLOW.itemFeedLinkHTML(FOLLOW.itemFeedPath(itemFeedState.index,id),{esc},C.get(id)?.title||E.get(id)?.name||'');
    loadItemFeeds();
    return itemFeedState.status==='error'?'':`<span data-item-feed-slot="${esc(id)}" hidden></span>`;
  }
  function itemFeedHelpHTML(){
    if(!itemFeedsEnabled())return '';
    if(itemFeedState.status==='idle')loadItemFeeds();
    return FOLLOW.renderItemFeedHelp({ids:workspace.saved,ready:itemFeedState.status==='ready',index:itemFeedState.index},{esc,resolveItem:followResolveItem});
  }
  function loadItemFeeds(){
    if(itemFeedState.status!=='idle')return;
    itemFeedState.status='loading';
    FOLLOW.loadItemFeedIndex((url,options)=>fetch(url,options)).then(index=>{itemFeedState.index=index;itemFeedState.status='ready';refreshItemFeedViews();})
      .catch(()=>{itemFeedState.status='error';refreshItemFeedViews();});
  }
  function refreshItemFeedViews(){
    document.querySelectorAll('[data-item-feed-slot]').forEach(slot=>{const host=slot.parentElement,html=itemFeedState.status==='ready'?itemFeedLink(slot.dataset.itemFeedSlot):'';if(html)slot.insertAdjacentHTML('afterend',html);slot.remove();if(html&&host)localize(host);});
    const help=document.querySelector('[data-item-feed-help]');
    if(help){help.outerHTML=itemFeedHelpHTML();const next=document.querySelector('[data-item-feed-help]');if(next)localize(next);}
  }
  // Трагови Лупе уз актера: учитава се само део индекса за тај ID (lupa-actors/<део>.json).
  const lupaTraceState=new Map();
  function lupaShard(id){let h=0x811c9dc5;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return (h%16).toString(16).padStart(2,'0');}
  function lupaTracesHTML(id,part){
    const rows=part?.actors?.[id];
    if(!Array.isArray(rows)||!rows.length)return '';
    const items=rows.map(([tool,finding,level,text])=>`<li><a href="lupa.html#alat=${encodeURIComponent(tool)}&amp;trag=${encodeURIComponent(finding)}">${esc(text)}</a> <small>${esc(part.tools?.[tool]||tool)} · поузданост: ${esc(level)}</small></li>`).join('');
    return `<section class="lupa-traces" aria-label="Трагови Лупе"><h3>Лупа: питања за проверу</h3><p>Механички трагови из јавних записа. Сваки је питање за уредника, не тврдња о кривици или неправилности.</p><ul>${items}</ul></section>`;
  }
  function lupaTraces(id){
    if(document.querySelector('meta[name="dosije-lupa-actors"]')?.content!=='1')return '';
    if(typeof id!=='string'||!/^[A-Za-z0-9._-]+$/.test(id))return '';
    const shard=lupaShard(id),state=lupaTraceState.get(shard);
    if(state&&state.status==='ready')return lupaTracesHTML(id,state.part);
    if(state&&state.status==='error')return '';
    if(!state){
      lupaTraceState.set(shard,{status:'loading'});
      fetch(`lupa-actors/${shard}.json`).then(r=>r.ok?r.json():Promise.reject(new Error('missing'))).then(part=>{lupaTraceState.set(shard,{status:'ready',part});refreshLupaTraces(shard);})
        .catch(()=>{lupaTraceState.set(shard,{status:'error'});refreshLupaTraces(shard);});
    }
    return `<span data-lupa-slot="${esc(id)}" hidden></span>`;
  }
  let lupaCaseState=null;
  function lupaCaseTraces(id){
    if(!document.querySelector('meta[name="dosije-lupa-cases"][content="1"]'))return '';
    if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]*$/.test(id))return '';
    if(lupaCaseState?.status==='ready')return lupaTracesHTML(id,{tools:lupaCaseState.part.tools,actors:lupaCaseState.part.cases});
    if(lupaCaseState?.status==='error')return '';
    if(!lupaCaseState){
      lupaCaseState={status:'loading'};
      fetch('lupa-cases/all.json').then(r=>r.ok?r.json():Promise.reject(new Error('missing'))).then(part=>{lupaCaseState={status:'ready',part:part&&typeof part.cases==='object'?part:{tools:{},cases:{}}};refreshLupaCaseTraces();})
        .catch(()=>{lupaCaseState={status:'error'};refreshLupaCaseTraces();});
    }
    return `<span data-lupa-case-slot="${esc(id)}" hidden></span>`;
  }
  function refreshLupaCaseTraces(){
    document.querySelectorAll('[data-lupa-case-slot]').forEach(slot=>{const id=slot.dataset.lupaCaseSlot,html=lupaCaseState?.status==='ready'?lupaTracesHTML(id,{tools:lupaCaseState.part.tools,actors:lupaCaseState.part.cases}):'';const host=slot.parentElement;if(html)slot.insertAdjacentHTML('afterend',html);slot.remove();if(html&&host)localize(host);});
  }
  function refreshLupaTraces(shard){
    document.querySelectorAll('[data-lupa-slot]').forEach(slot=>{const id=slot.dataset.lupaSlot;if(lupaShard(id)!==shard)return;const state=lupaTraceState.get(shard),html=state?.status==='ready'?lupaTracesHTML(id,state.part):'';const host=slot.parentElement;if(html)slot.insertAdjacentHTML('afterend',html);slot.remove();if(html&&host)localize(host);});
  }
  // Претрага: иста реч у траговима Лупе. Веза постоји само ако издање има Лупу (lupa-summary/all.json), провера једном.
  let lupaSearchState=null;
  function lupaSearchLinkHTML(query){const q=String(query||'').trim().slice(0,200);return q?`<p class="search-notice search-lupa"><a class="text-link" href="${esc('lupa.html#alat=pregled&q='+encodeURIComponent(q))}">Тражи исти појам у трагу Лупе</a></p>`:'';}
  function lupaSearchLink(query){
    if(!String(query||'').trim())return '';
    if(lupaSearchState==='ready')return lupaSearchLinkHTML(query);
    if(lupaSearchState==='missing')return '';
    if(!lupaSearchState){
      lupaSearchState='loading';
      fetch('lupa-summary/all.json',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(summary=>{lupaSearchState=summary&&typeof summary==='object'?'ready':'missing';},()=>{lupaSearchState='missing';}).then(refreshLupaSearchLink);
    }
    return `<span data-lupa-search-slot="${esc(query)}" hidden></span>`;
  }
  function refreshLupaSearchLink(){
    document.querySelectorAll('[data-lupa-search-slot]').forEach(slot=>{const html=lupaSearchState==='ready'?lupaSearchLinkHTML(slot.dataset.lupaSearchSlot):'';const host=slot.parentElement;if(html)slot.insertAdjacentHTML('afterend',html);slot.remove();if(html&&host)localize(host);});
  }
  function portrait(e, tag=true) {
    return `<div class="portrait">${e.image?`<img src="${esc(e.image)}" alt="${esc(e.name)}" loading="lazy">`:`<span class="initials" aria-hidden="true">${esc(initials(e.name))}</span>`}${tag?`<span class="portrait-tag">${personCategory(e)}</span>`:''}</div>`;
  }
  function personCard(e) {
    return `<article class="person-card"><a href="${entityRoute(e)}" tabindex="-1" aria-hidden="true">${portrait(e)}</a><div class="person-card-head"><h3><a href="${entityRoute(e)}">${esc(e.name)}</a></h3>${followButton(e.id,true)}</div><p class="person-role">${esc(e.role)}</p><div class="person-card-footer"><span>${icon('file',12)} ${caseLinks(e.id).length} предмета</span><span>${icon('network',12)} ${relationsFor(e.id).length} веза у бази</span><span>${icon('external',11)} ${e.sourceIds.length} извора</span></div></article>`;
  }
  function entityMini(e, role='') {
    return `<a class="person-mini" href="${entityRoute(e)}">${e.image?`<img class="avatar" src="${e.image}" alt="" loading="lazy">`:`<div class="avatar">${icon(e.type==='person'?'people':'building',18)}</div>`}<div><strong>${esc(e.name)}</strong><span>${esc(role || e.role)}</span></div></a>`;
  }
  function sourceCard(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return '<article class="source-card"><div><h3>Запис извора није доступан</h3><p>Извор није пронађен у учитаној бази. То не значи да документ не постоји.</p></div></article>';
    const url = safeUrl(s.url), recordHref = sourceRecordHref(s.id);
    return `<article class="source-card"><div class="source-icon">${icon(s.kind==='reporting'?'globe':'file',17)}</div><div><h3 data-original-source>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ${icon('external',11)}</a>` : esc(s.title)}</h3><p>${esc(s.publisher)} · Објављено: ${date(s.publishedAt)}</p><span class="source-kind">${sourceKindName(s.kind)}</span>${recordHref ? `<p><a href="${esc(recordHref)}">Запис извора и повезани предмети</a></p>` : ''}${s.note?`<p>${esc(s.note)}</p>`:''}${url ? '' : '<p>Линк није доступан</p>'}</div></article>`;
  }
  function caseRow(c, index) {
    return `<a class="case-row" href="#/slucaj/${c.id}"><span class="case-number">${String(index+1).padStart(2,'0')}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.subtitle)}</p><div class="case-row-meta">${badge(c)}<span>${c.sourceIds.length} извора</span><span>Стање у извору: ${date(c.status.asOf)}</span></div></div>${icon('arrow',19)}</a>`;
  }
  function empty(title, subtitle, action='') {
    return `<div class="empty-state">${icon('file',28)}<h2>${title}</h2><p>${subtitle}</p>${action}</div>`;
  }
  function pageHeader(eyebrow,title,description,action='') {
    return `<header class="page-header"><div class="eyebrow">${eyebrow}</div><div class="page-title-row"><h1>${title}</h1>${action}</div><p>${description}</p></header>`;
  }
  function filterButtons(group, items, active) {
    return `<div class="filters">${items.map(([value,label])=>`<button class="filter ${active===value?'active':''}" data-action="filter" data-group="${group}" data-value="${value}" aria-pressed="${active===value}">${label}</button>`).join('')}</div>`;
  }
  function directorySearch(placeholder, descriptionId) { const description=descriptionId==='source-search-scope'?' aria-describedby="source-search-scope"':''; return `<label class="field-search">${icon('search',14)}<input id="directory-search" type="search" aria-label="${placeholder}" placeholder="${placeholder}" value="${esc(state.query)}" autocomplete="off"${description}></label>`; }
  function fitNavigation() {
    const nav=document.querySelector('.global-navigation'), links=nav?.querySelector('.global-links'), more=nav?.querySelector('.global-more'), menu=nav?.querySelector('.global-more-menu');
    if(!links||!more||!menu)return;
    const focused=document.activeElement;
    while(menu.firstElementChild)links.append(menu.firstElementChild);
    more.hidden=false;
    while(links.scrollWidth>links.clientWidth && links.lastElementChild)menu.prepend(links.lastElementChild);
    more.hidden=!menu.children.length;
    more.classList.toggle('contains-current',Boolean(menu.querySelector('[aria-current="page"]')));
    if(more.hidden)more.open=false;
    if(focused && menu.contains(focused) && !more.open)more.querySelector('summary').focus();
  }
  function scheduleNavigation() { if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(fitNavigation); }
  window.addEventListener('resize',scheduleNavigation);
  document.addEventListener('click',event=>{document.querySelectorAll('.qnav-group[open]').forEach(g=>{if(!g.contains(event.target)||event.target.closest('a')){g.open=false;qnavOpen=null;}});});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const g=document.querySelector('.qnav-group[open]');if(g){g.open=false;g.querySelector('summary').focus();}}});
  let qnavOpen=null;
  // Standalone pages that turn records into something a reader can use: an answer, a dossier, a request.
  const actionTools=[['pitaj.html','Питај Досије','постави питање обичним речима и добиј одговор са изворима'],['prica.html','Предмет за два минута','сваки предмет у неколико картица: шта је било, ко је у причи и шта не знамо'],['film.html','Предмет као филм','кратак видео са изворима, који правиш на свом телефону'],['sudnica.html','Судница','докле је стигао сваки предмет, од пријаве до правоснажне пресуде, и колико дуго нема новог корака'],['sklopi.html','Склопи досије','споји људе, фирме и предмете у једну хронологију за дељење и штампу'],
    ['trazi.html','Затражи документ','готов захтев органу за оно што још не знамо'],['vlast.html','Власт на дан','ко је држао кључне функције било ког дана од 2000. године'],
    ['dodatak.html','Досије уз вест','док читаш вест, поред ње видиш шта о људима и предметима пише у запису'],['skener.html','Скенер докумената','отвори уговор, одлуку или слику папира и види шта јавни запис зна о њему'],['novine.html','Зидне новине','лист о твом месту на једној страни, за штампу и огласну таблу'],
    ['rentgen.html','Рентген чланка','налепи вест и види шта јавни запис каже о људима, установама и предметима у њој'],['nadlezni.html','Ко је надлежан','опиши проблем и види који орган мора да поступи, у ком року и шта да му напишеш'],
    ['sef.html','Сеф за доказе','очисти слике и документе, закључај их и опиши пре него што их неком даш'],
    ['prati-novac.html','Прати новац','упиши фирму, медиј или општину и види сваки забележен траг јавног новца'],['posle-promene.html','Шта се померило','који предмети имају нов корак после избора 25. октобра 2026, а који стоје'],
    ['dzep.html','Досије у џепу','предмети, праћење промена и пет питања дана на телефону, и без интернета']];
  // Ready requests per case (trazi-cases.json), fetched once. Without the file the plain link stays.
  let traziCounts=null,traziAsked=false;
  function traziLinkText(id){
    if(!traziCounts)return 'Затражи документ који недостаје →';
    const n=Object.hasOwn(traziCounts,id)?traziCounts[id]:0;
    return Number.isSafeInteger(n)&&n>0?`Затражи документ (${n}) →`:'Напиши свој захтев →';
  }
  function loadTraziCounts(){
    if(traziAsked||typeof fetch!=='function')return;
    traziAsked=true;
    fetch('trazi-cases.json').then(r=>r.ok?r.json():null).then(counts=>{
      if(!counts||typeof counts!=='object'||Array.isArray(counts))return;
      traziCounts=counts;
      document.querySelectorAll('[data-trazi-case]').forEach(link=>{link.textContent=traziLinkText(link.dataset.traziCase);localize(link);});
    }).catch(()=>{});
  }
  function actionLinksHTML(kind,id){if(kind==='case')loadTraziCounts();const q=encodeURIComponent(id);return `<p class="archive-jump action-jump"><a href="sklopi.html?${kind==='case'?'predmet='+q:'s=a.'+q}">Склопи досије од овог ${kind==='case'?'предмета':'записа'} →</a>${kind==='case'?` <a href="trazi.html?predmet=${q}" data-trazi-case="${esc(id)}">${traziLinkText(id)}</a> <a href="prica.html?predmet=${q}">Предмет за два минута →</a>`:''}</p>`;}
  document.addEventListener("toggle",event=>{const g=event.target;if(!g.classList?.contains('qnav-group'))return;if(!g.open){if(qnavOpen===g.dataset.qnav&&g.isConnected)qnavOpen=null;return;}qnavOpen=g.dataset.qnav;document.querySelectorAll('.qnav-group[open]').forEach(o=>{if(o!==g)o.open=false;});g.querySelectorAll('[data-optional-page]').forEach(item=>{if(item.dataset.checked)return;item.dataset.checked='1';fetch(item.dataset.optionalPage,{method:'HEAD'}).then(r=>{if(r.ok)item.hidden=false;}).catch(()=>{});});},true);
  document.addEventListener('click',event=>{const more=document.querySelector('.global-more');if(more?.open&&!more.contains(event.target))more.open=false;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const more=document.querySelector('.global-more[open]');if(more){more.open=false;more.querySelector('summary').focus();}}});
  function questionNav(section) {
    // Main navigation by the question a reader brings, not by data type. Every route of the old flat list is here.
    const groups=[
      ['ko','Ко је ко','људи, институције и везе међу њима',[
        ['ljudi','Људи','функционери и јавне личности, функције кроз време'],['subjekti','Организације','фирме, јавна тела, странке и медији'],
        ['mreza','Мрежа веза','ко је с ким повезан и на основу ког извора'],['veze-kroz-vreme','Везе кроз време','везе једног актера година по година'],
        ...(profileBriefEnabled()?[['uporedi','Упоредни преглед','два профила један поред другог']]:[]),['registar','Регистар','регистар функционера и њихове функције'],
        ['optuzeni','Јавна одговорност','поступци и пресуде по особи']]],
      ['sta','Шта се десило','предмети и догађаји са изворима',[
        ['slucajevi','Предмети','досијеи са датираним записима и исходом'],['godine','Године моћи','свака година: шта се десило и ко је тада имао функцију'],['hronologija','Хронологија','догађаји кроз године'],
        ['nalazi','Сумње и налази','навод, налаз органа и пресуда одвојено'],...(promisesEnabled()?[['rokovi','Најаве и рокови','шта је обећано и шта се десило']]:[]),
        ['novo','Ново у издању','шта је додато од прошлог издања']]],
      ['novac','Новац и власт','јавни новац, имовина и избори',[
        ['novac','Новац','токови јавног новца и уговори'],['imovina','Имовина','пријављена имовина функционера'],['opstine','Општине','трагови по општинама'],
        ...(opstinaDossierEnabled()?[['opstina','Досијеи општина','извори по званичној шифри општине']]:[]),
        ...(officialRegistersEnabled()?[['izbori','Избори 2026','збирни резултати РИК-а'],['konkursi','Јавни новац за медије','доделе на конкурсима 2015–2022']]:[]),
        ...(brojkeEnabled()?[['brojke','Бројке','званичне статистичке серије и извори']]:[]),
        ['revizija','Ревизија','налази ревизора']]],
      ['istrazi','Истражи','питај, склопи досије, затражи документ',[
        ['trag','Прати траг','од имена до предмета, извора и веза'],['veza','Како су повезани','путања између два актера, корак по корак'],['signali','Питања','истраживачки трагови из корпуса'],
        ...(patternsEnabled()?[['obrasci','Обрасци','исти актери у више предмета']]:[]),...(conclusionsEnabled()?[['zakljucci','Закључци из доказа','шта правила изводе из записа']]:[]),
        ...(gapsEnabled()?[['praznine','Празнине','где хронологија ћути']]:[]),['tragovi','Предлози веза','везе које чекају проверу'],['istrazivanje','Истраживање','отворена питања']]],
      ['mediji','Медији','ко шта објављује и о коме',[
        ['mediji','Медији','власништво, мерења и извештавање'],['arhiva','Архива чланака','наслов, медиј, датум и линк'],['izvori','Извори','библиотека јавних извора']]],
    ];
    const lupa=`<li hidden data-optional-page="lupa.html"><a href="lupa.html"><strong>Лупа</strong><span>питај базу као истраживач</span></a></li>`;
    const group=([key,label,hint,links])=>{const current=links.some(([path])=>path===section);
      return `<details class="qnav-group${current?' current':''}" name="qnav" data-qnav="${key}"${qnavOpen===key?' open':''}><summary>${label}<span aria-hidden="true">▾</span></summary><div class="qnav-panel"><p>${hint}</p><ul>${links.map(([path,name,text])=>`<li><a href="#/${path}" ${section===path?'aria-current="page"':''}><strong>${name}</strong><span>${text}</span></a></li>`).join('')}${key==='istrazi'?lupa+actionTools.map(([href,name,text])=>`<li><a href="${href}"><strong>${name}</strong><span>${text}</span></a></li>`).join(''):''}</ul></div></details>`;};
    return `<nav class="global-navigation qnav" aria-label="Главна навигација"><a class="qnav-home${section===''?' current':''}" href="#/" ${section===''?'aria-current="page"':''}>Почетна</a>${groups.map(group).join('')}<a class="qnav-home qnav-ask" href="pitaj.html">Питај</a><span class="qnav-spacer"></span><a class="qnav-plain${section==='o-projektu'?' current':''}" href="#/o-projektu">О пројекту</a><a class="qnav-plain" href="#/metodologija">Методологија</a><a class="qnav-plain" href="#/doprinesi">Допринеси</a><button type="button" class="qnav-plain" data-action="add">Додај извор</button></nav>`;
  }
  function shell(content, section) {
    scheduleNavigation();
  const nav = [['','ПОЧЕТНА'],['ljudi','ЉУДИ'],['subjekti','ОРГАНИЗАЦИЈЕ'],['slucajevi','ПРЕДМЕТИ'],['trag','ИСТРАЖИ'],['mediji','МЕДИЈИ'],['arhiva','АРХИВА']];
  const more = [['novac','Новац'],['imovina','Имовина'],['opstine','Општине'],['mreza','Мрежа веза'],['veze-kroz-vreme','Везе кроз време'],['hronologija','Хронологија'],['signali','Питања'],['obrasci','Обрасци'],...(promisesEnabled()?[['rokovi','Најаве и рокови']]:[]),['tragovi','Предлози веза'],['istrazivanje','Истраживање'],['izvori','Извори'],['podaci','Подаци'],['nalazi','Сумње и налази'],['optuzeni','Јавна одговорност'],['registar','Регистар'],['revizija','Ревизија'],['radni-sto','Мој радни сто'],['doprinesi','Допринеси'],['o-projektu','О пројекту']];
    return `<header class="global-shell"><div class="global-top"><a class="global-brand" href="#/" aria-label="Досије, насловна">досије<b>.</b></a><div class="global-actions"><button type="button" class="global-search" data-action="search" aria-label="Претражи базу">${icon('search',17)}<span>Претрага</span></button><a class="global-workspace" href="#/radni-sto" data-follow-badge-host>Радни сто <span>${workspace.saved.length}</span>${followBadge()}</a><button type="button" class="global-script" data-action="script" aria-label="Промени писмо">${workspace.script==='lat'?'ЋИР':'LAT'}</button></div></div>${questionNav(section)}</header><main id="main" class="wrap" tabindex="-1">${content}</main><footer class="wrap"><div class="site-footer"><div class="footer-top"><a class="footer-brand" href="#/">досије<span>.</span></a><p>Јавност има право да зна.</p><div class="footer-links"><a href="#/radni-sto" data-follow-badge-host>Мој радни сто <span class="inline-count">${workspace.saved.length}</span>${followBadge()}</a><a href="#/o-projektu">О пројекту</a><a href="#/metodologija">Методологија</a><a href="#/zasluge">Фотографије</a><a href="#/pravno">Правна напомена и приватност</a><a href="https://github.com/Vuk97/dosije" target="_blank" rel="noopener noreferrer">GitHub</a><a href="https://github.com/Vuk97/dosije/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Како допринети</a></div></div><div class="footer-bottom"><span data-registry-footer>${editionFooter(routeSlice?.people??D.entities.filter(e=>e.type==='person').length)}</span><span>Датум извора одређује шта знамо. Непознат исход остаје непознат.</span></div></div></footer>`;
  }
  function legacyHome() {
    const focus = ['novi-sad','24-stana','onlajn-kampanje'].map(id=>C.get(id));
    return `<div class="edition-strip"><span><strong>ИЗДАЊЕ / 02</strong><i class="dot"></i> ЈАВНИ ИНТЕРЕС, ДОКУМЕНТОВАН.</span><span class="edition-date">БЕОГРАД, СРБИЈА · 12. ДЕЦЕМБАР 2026.</span></div><section class="intro"><div><h1>Јавност има право да зна.</h1><p class="subhead">Пратимо моћ у Србији кроз године: документоване трагове криминала, корупције и злоупотребе власти, ко с ким ради и како се догађаји повезују са актерима.<br>Свака тврдња има јавни извор. <a href="#/o-projektu"><u>О пројекту</u></a></p></div><div class="stats">${[[D.entities.filter(e=>e.type==='person').length,'ОСОБА У БАЗИ'],[D.cases.length,'ДОСИЈЕА'],[D.sources.filter(s=>s.kind!=='lead').length,'ИЗВОРА']].map(([n,l])=>`<div class="stat"><strong>${n}</strong><span>${l}</span></div>`).join('')}</div></section><section class="home-start" aria-label="Претрага и почетна питања"><button class="hero-search" data-action="search" aria-label="Отвори претрагу базе">${icon('search',20)}<span class="hero-search-text">Претражите име, фирму, предмет или везу...</span><span class="hero-search-keys"><kbd class="kbd">/</kbd><kbd class="kbd">⌘ K</kbd></span></button><div class="question-row"><button class="question-btn" data-action="home-question-map">${icon('network',15)}<span>Ко је повезан са ким?</span></button><a class="question-btn" href="#/slucajevi">${icon('clock',15)}<span>Како се овај случај развијао?</span></a><a class="question-btn" href="#/mediji">${icon('file',15)}<span>Ко обликује извештавање овог медија?</span></a></div></section>${homeSignals()}${homeMapSection()}<section class="lead-layout"><article class="lead-story"><div class="lead-image"><img src="assets/parliament.jpg" alt="Дом Народне скупштине у Београду"><div class="photo-label">ДОМ НАРОДНЕ СКУПШТИНЕ<br>БЕОГРАД · ФОТО: WIKIMEDIA COMMONS</div></div><div class="lead-copy"><div class="eyebrow"><i class="dot"></i> КАРТОГРАФИЈА ЈАВНЕ МОЋИ</div><h2>Иза функције<br>стоји читава<br>мрежа.</h2><p>Политика, пословни интереси и институције. Свака веза има значење. Свака тврдња има извор.</p><a class="text-link" href="#/mreza">Истражи мрежу веза ${icon('arrow',16)}</a><div class="lead-footnote">${icon('network',12)} ${D.relations.length} датираних веза · ${D.entities.length} повезаних субјеката</div></div></article><aside class="focus-list"><div class="focus-head"><h2>У фокусу</h2><span class="tiny">ОДАБРАНИ ДОСИЈЕИ</span></div>${focus.map((c,i)=>`<a class="focus-item" href="#/slucaj/${c.id}"><div class="focus-meta"><span>0${i+1} / ${esc(c.category.toUpperCase())}</span></div><h3>${esc(c.title)}</h3><div class="focus-footer"><span>${c.sourceIds.length} извора · ${date(c.status.asOf)}</span>${badge(c)}${icon('arrow',14)}</div></a>`).join('')}</aside></section><section class="people-section"><div class="section-heading"><h2><span class="section-no">01</span>Лица јавне моћи</h2><a href="#/ljudi">Све особе ${icon('arrow',15)}</a></div><div class="people-grid">${['aleksandar-vucic','sinisa-mali','ana-brnabic','aleksandar-vulin'].map(id=>personCard(E.get(id))).join('')}</div></section><section class="lower-layout"><div><div class="section-heading"><h2><span class="section-no">02</span>Шта је било после?</h2><a href="#/slucajevi">Сви случајеви ${icon('arrow',15)}</a></div><div class="cases-list">${['novi-sad','jovanjica','krusik'].map((id,i)=>caseRow(C.get(id),i)).join('')}</div></div><aside class="graph-teaser"><div class="section-heading"><h2><span class="section-no">03</span>Пратите везу.</h2></div><a href="#/mreza" aria-label="Отвори интерактивну мрежу"><div class="mini-graph">${miniGraph()}</div></a><p>Ко је био чији саветник? Ко управља компанијом? Отворите везу да видите период, опис и документ на ком се заснива.</p><a class="text-link" href="#/mreza">Отвори интерактивни граф ${icon('arrow',15)}</a></aside></section><div class="principle-strip">${icon('info',17)}<p><strong>Извор је почетак, а исход је питање.</strong> Навод, институционални налаз, санкција и пресуда имају засебна значења. Приказујемо датум последњег укљученог извора и јасно бележимо шта још није потврђено. <a href="#/metodologija"><u>Како читати Досије</u></a></p></div>`;
  }
  function miniGraph() {
    const positions = [[180,120,'aleksandar-vucic'],[73,58,'sinisa-mali'],[280,57,'ana-brnabic'],[70,189,'grad-beograd'],[288,190,'skupstina']];
    return `<svg width="100%" height="100%" viewBox="0 0 360 245" aria-hidden="true"><path d="M180 120 73 58M180 120 280 57M73 58 70 189M280 57 288 190" fill="none" stroke="#aaa99a" stroke-width="1"/>${positions.map(([x,y,id],i)=>{const e=E.get(id);return `<defs><clipPath id="mini-${i}"><circle cx="${x}" cy="${y}" r="${i===0?27:21}"/></clipPath></defs>${e.image?`<image href="${e.image}" x="${x-30}" y="${y-30}" width="60" height="70" style="filter:grayscale(1)" preserveAspectRatio="xMidYMid meet"/>`:`<rect x="${x-17}" y="${y-17}" width="34" height="34" fill="#636755"/>`}<text x="${x}" y="${y+42}" text-anchor="middle" style="font:9px var(--sans);fill:var(--muted)">${esc(e.name)}</text>`}).join('')}</svg>`;
  }
  function editionFooter(people){
    return `Пилот издање · ${people} особа · ${routeSlice?.caseCount??D.cases.length} случајева · Избор извора је делимичан.`;
  }
  function refreshRegistryHomeCoverage(){
    if(!document.getElementById('registry-home-coverage'))return;
    fetch('asset-register-progress.json').then(response=>response.ok?response.json():null).then(progress=>{
      const element=document.getElementById('registry-home-coverage');
      if(element&&progress?.indexedProfiles!=null)element.innerHTML=`<strong>${progress.indexedProfiles.toLocaleString('sr-RS')} преузетих профила из регистра · ${progress.indexedOfficeRelations.toLocaleString('sr-RS')} веза функција</strong> <a href="#/registar-imovine">Истражи људе и организације ${icon('arrow',12)}</a>`;
    }).catch(()=>{});
  }
  // НАСЛОВНА МАПА (P1): мали број актера у првом екрану, бочни панел за чвор и везу, корак по корак ширење.
  const HOME_MAP_MAX=20,HOME_MAP_STEP=2;
  let homeMapCache={revision:null,degree:null,adj:null};
  function homeMapGraph(){
    if(homeMapCache.revision===D.meta.revision)return homeMapCache;
    const degree=new Map(),adj=new Map();
    const actors=Array.isArray(D.entities)?D.entities:[],rows=Array.isArray(D.relations)?D.relations:[],actorCounts=new Map(),relationCounts=new Map();
    for(const actor of actors){if(typeof actor?.id==='string'&&actor.id.trim())actorCounts.set(actor.id,(actorCounts.get(actor.id)||0)+1);}
    for(const relation of rows){if(typeof relation?.id==='string'&&relation.id.trim())relationCounts.set(relation.id,(relationCounts.get(relation.id)||0)+1);}
    const validActor=id=>typeof id==='string'&&actorCounts.get(id)===1&&E.get(id)?.id===id&&!C.has(id);
    rows.forEach(r=>{
      if(!r||relationCounts.get(r.id)!==1||!validActor(r.from)||!validActor(r.to))return;
      degree.set(r.from,(degree.get(r.from)||0)+1);degree.set(r.to,(degree.get(r.to)||0)+1);
      if(!adj.has(r.from))adj.set(r.from,[]);adj.get(r.from).push(r);
      if(!adj.has(r.to))adj.set(r.to,[]);adj.get(r.to).push(r);
    });
    homeMapCache={revision:D.meta.revision,degree,adj};
    return homeMapCache;
  }
  // Полазни чвор: најповезаније ЛИЦЕ са уреднички утврђеним идентитетом (фотографија); резервa је најповезанији чвор са било којим утврђеним идентитетом.
  function homeMapSeed(){
    if(state.homeSeed){const seeded=E.get(state.homeSeed);if(seeded&&!C.has(state.homeSeed))return state.homeSeed;}
    const {degree}=homeMapGraph();
    const pick=filter=>{
      let seed=null,best=-1;
      for(const [id,n] of degree){
        const e=E.get(id);
        if(!e||!filter(e))continue;
        if(n>best||(n===best&&seed!==null&&id<seed)){best=n;seed=id;}
      }
      return seed;
    };
    return pick(e=>e.type==='person'&&(e.image||e.logo))||pick(e=>e.image||e.logo)||pick(()=>true)||D.entities[0]?.id||null;
  }
  // Избор чворова: полазак од семена, затим најповезанији повезани суседи; институције и странке имају предност да мапа има и „територије“.
  function homeMapModel(){
    const {degree,adj}=homeMapGraph();
    const seed=homeMapSeed(),shown=new Set(),edges=[];
    if(seed){
      const limit=Math.max(5,Math.min(HOME_MAP_MAX,Math.max(5,Number(state.homeMapSize)||8)));
      shown.add(seed);
      // Лица са утврђеним идентитетом воде, институције и странке улазе као 2-3 „територије“; уреднички описани актери испред неуређених профила регистра.
      const weight=e=>(e.image||e.logo?4:0)+(e.type==='person'?3:0)+({institution:2,party:2,company:2,media:2,parliamentary_group:1,electoral_list:1}[e.type]||0)+((e.role&&!String(e.role).startsWith('Профил у јавном регистру'))?1:0);
      while(shown.size<limit){
        const cand=new Map();
        for(const id of shown)for(const r of (adj.get(id)||[])){
          const other=r.from===id?r.to:r.from;
          if(shown.has(other)||!E.has(other)||C.has(other))continue;
          cand.set(other,(cand.get(other)||0)+1);
        }
        if(!cand.size)break;
        let pick=null,score=Number.NEGATIVE_INFINITY;
        for(const [id,common] of cand){
          const s=weight(E.get(id))*1e9+common*1e3+(degree.get(id)||0);
          if(s>score){score=s;pick=id;}
        }
        if(!pick)break;
        shown.add(pick);
      }
      // Квота „територија": поред лица, мапа уноси и до две најповезаније институције или странке из околине.
      const orgTypes=['institution','party','company','media'];
      let orgCount=[...shown].filter(id=>orgTypes.includes(E.get(id)?.type)).length;
      if(orgCount<2){
        const orgCand=new Map();
        for(const id of shown)for(const r of (adj.get(id)||[])){
          const other=r.from===id?r.to:r.from;
          if(shown.has(other)||!E.has(other)||C.has(other)||!orgTypes.includes(E.get(other).type))continue;
          orgCand.set(other,(orgCand.get(other)||0)+1);
        }
        const orgRank=[...orgCand.entries()].sort((a,b)=>(weight(E.get(b[0]))*1e9+b[1]*1e3+(degree.get(b[0])||0))-(weight(E.get(a[0]))*1e9+a[1]*1e3+(degree.get(a[0])||0)));
        for(const [id] of orgRank){
          if(orgCount>=2||shown.size>=limit+2)break;
          shown.add(id);orgCount++;
        }
      }
      for(const r of D.relations)if(shown.has(r.from)&&shown.has(r.to))edges.push(r);
    }
    const nodes=[...shown].map(id=>E.get(id)).filter(Boolean);
    const frontier=new Set();
    for(const id of shown)for(const r of (adj.get(id)||[])){
      const other=r.from===id?r.to:r.from;
      if(!shown.has(other)&&E.has(other)&&!C.has(other))frontier.add(other);
    }
    return {seed,nodes,edges,frontier:frontier.size,canGrow:frontier.size>0&&shown.size<HOME_MAP_MAX};
  }
  // Један извор ознака за ниво тврдње; провера: tools/tests/test-signal-language.cjs.
  const CLAIM_LABELS = Object.freeze({FACT:'Чињеница по извору',ALLEGATION:'Приписани навод',DISPUTED:'Оспорени навод',INFERENCE:'Закључак за проверу',HYPOTHESIS:'Хипотеза'});
  window.DOSIJE_CLAIM_LABELS = CLAIM_LABELS;
  function homeClaimLabel(r){if(r.claimClass==='FACT'&&r.kind==='attributed')return 'Приписани навод';return CLAIM_LABELS[r.claimClass]||'Тврдња из извора';}
  // Кратки глагол за врсту односа; користи се на мапи, у листама и у панелу.
  function homeEdgeVerb(r){
    const rt=r.metadata?.relationshipType,text=normalize(r.label);
    if(rt==='APPOINTMENT')return 'функција / именовање';
    if(rt==='DECLARED_INCOME')return 'пријављени приход';
    if(rt==='DECLARED_SECURITIES')return 'пријављене хартије од вредности';
    if(/podrska|podrz/.test(text))return 'јавно подржава';
    if(/^vlasnik/.test(text))return 'власник';
    if(/zaposlen/.test(text))return 'запослен';
    if(/savetnik|predsednik|ministar|direktor|poslanik|funkcija|izabran|imenovan/.test(text))return 'функција';
    if(r.kind==='attributed')return 'навод извора';
    return 'повезан са';
  }
  // Прва реченица везе: глагол и смер из relationshipType и постојећих описа; „повезан са“ само као граница знања.
  function edgeMeaning(r){
    const from=E.get(r.from),to=E.get(r.to);
    if(!from||!to)return null;
    const rt=r.metadata?.relationshipType,label=String(r.label||'').trim(),text=normalize(label);
    let sentence;
    if(r.claimClass!=='FACT'||r.kind==='attributed'){
      const claim=({...CLAIM_LABELS,FACT:CLAIM_LABELS.ALLEGATION})[r.claimClass]||'Врста тврдње није утврђена';
      sentence=`${claim}: ${from.name} → ${to.name} („${label}“). Овај приказ не потврђује наведени однос.`;
    }else if(rt==='APPOINTMENT'){
      const role=label.match(/^функција према регистру:\s*(.+)$/)?.[1];
      sentence=role?`${from.name} има функцију „${role}" (организација: ${to.name}).`:/^(изабран|именован)/i.test(label)?`${from.name} је ${label} (организација: ${to.name}).`:`${from.name}: ${label} (однос према: ${to.name}).`;
    }else if(rt==='DECLARED_INCOME'){
      sentence=`${from.name} је пријавио приход (јавна пријава прихода; платилац: ${to.name}).`;
    }else if(rt==='DECLARED_SECURITIES'){
      sentence=`${from.name} је пријавио хартије од вредности (издавач: ${to.name}).`;
    }else if(/podrska|podrz/.test(text)){
      sentence=`${from.name} јавно подржава (однос према: ${to.name}).`;
    }else if(/^vlasnik/.test(text)){
      sentence=`${from.name} је власник (предмет власништва: ${to.name}).`;
    }else if(/zaposlen/.test(text)){
      sentence=`${from.name} је запослен (код: ${to.name}).`;
    }else if(/savetnik|predsednik|ministar|direktor|poslanik|funkcija|izabran|imenovan/.test(text)){
      sentence=`${from.name}: ${label} (однос према: ${to.name}).`;
    }else if(r.kind==='attributed'){
      sentence=`Извор наводи однос: ${from.name} и ${to.name}. Навод није утврђен.`;
    }else{
      sentence=`${from.name} је према извору повезан са „${to.name}" („${label}").`;
    }
    return {sentence,verb:homeEdgeVerb(r),fromId:r.from,toId:r.to,fromName:from.name,toName:to.name,claim:homeClaimLabel(r),attributed:r.kind==='attributed'};
  }
  function homeMapSVG(model){
    const {nodes,edges,seed}=model;
    if(!nodes.length)return empty('Мапа није доступна.','Нема веза у тренутном извозу података.');
    const mobile=isMobileViewport(),width=mobile?430:680,height=mobile?600:470,cx=width/2,cy=height/2;
    const central=nodes.find(e=>e.id===seed)||nodes[0],others=nodes.filter(e=>e.id!==central.id);
    const rx=mobile?136:252,ry=mobile?226:170;
    const positions=new Map([[central.id,{x:cx,y:cy}]]);
    others.forEach((e,i)=>{const a=-Math.PI/2+2*Math.PI*i/others.length;positions.set(e.id,{x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)});});
    const selectedEdge=state.homePanel?.edge?D.relations.find(r=>r.id===state.homePanel.edge):null,ends=new Set(selectedEdge?[selectedEdge.from,selectedEdge.to]:[]);
    const wrap=(name,max)=>{const out=[''];for(const word of tr(name).split(' ')){const i=out.length-1;if(out[i].length+word.length>max&&out[i])out.push(word);else out[i]+=(out[i]?' ':'')+word;}return out.slice(0,2).map((line,i)=>line.length>max?line.slice(0,max-1).trim()+'…':(i===1&&out.length>2?line+'…':line));};
    return `<svg class="graph-svg power-graph home-map-svg ${selectedEdge?'has-edge-selection':''}" viewBox="0 0 ${width} ${height}" role="group" aria-label="Мапа актера: ${nodes.length} чворова и ${edges.length} веза. Текстуални приказ је на дну секције."><defs><marker id="home-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="context-stroke"/></marker>${nodes.filter(e=>e.image).map(e=>`<clipPath id="home-photo-${e.id}"><circle cx="0" cy="-14" r="${e.id===central.id?25:19}"/></clipPath>`).join('')}</defs><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="power-orbit"/>${edges.map(r=>{const a=positions.get(r.from),b=positions.get(r.to);if(!a||!b)return '';const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,pairs=edges.filter(x=>(x.from===r.from&&x.to===r.to)||(x.from===r.to&&x.to===r.from)),bend=(pairs.indexOf(r)-(pairs.length-1)/2)*26*(r.from<r.to?1:-1),mx=(a.x+b.x)/2-dy/len*bend,my=(a.y+b.y)/2+dx/len*bend,path=`M ${a.x+dx/len*44} ${a.y+dy/len*44} Q ${mx} ${my} ${b.x-dx/len*48} ${b.y-dy/len*48}`,selected=selectedEdge?.id===r.id,meaning=edgeMeaning(r);return `<g class="power-edge-group"><path d="${path}" class="graph-edge ${r.kind} ${selected?'selected':''}" data-category="${relationCategory(r)}" marker-end="url(#home-arrow)"/><path d="${path}" class="graph-hit" data-edge="${r.id}" role="button" tabindex="0" aria-label="${esc(E.get(r.from)?.name||'')}: ${esc(homeEdgeVerb(r))}: ${esc(E.get(r.to)?.name||'')}. ${esc(homeClaimLabel(r))}. ${esc(r.period||'Период није утврђен')}. Отвори панел везе."><title>${esc(meaning?meaning.sentence:r.label)} · ${esc(r.period||'Период није утврђен')}</title></path>${selected?`<text x="${mx}" y="${my-10}" text-anchor="middle" class="home-edge-verb">${esc(homeEdgeVerb(r))}</text>`:''}</g>`;}).join('')}${nodes.map(e=>{const p=positions.get(e.id),isCenter=e.id===central.id,w=mobile?(isCenter?134:116):(isCenter?196:166),h=mobile?(isCenter?98:92):(isCenter?106:98),asset=e.image||e.logo,caption=personOutcomes(e.id).some(({c})=>scopedPersonCases(e.id,true).some(item=>item.id===c.id))?'Правноснажна осуда':e.type==='person'?'Особа':kindName(e.type);return `<g class="graph-node power-node ${isCenter?'center':''} ${state.homePanel?.node===e.id?'selected':''} ${ends.has(e.id)?'edge-end':''}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})" data-node="${e.id}" role="button" tabindex="0" aria-label="${esc(e.name)}, ${esc(kindName(e.type))}. Отвори преглед у панелу."><title>${esc(e.name)} · ${esc(e.role||'')}</title><rect class="power-node-card" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="7"/>${asset?`<image href="${esc(asset)}" x="-25" y="-40" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`:`<circle cy="-18" r="18" class="power-avatar"/><text y="-13" text-anchor="middle" class="power-initials">${esc(initials(e.name))}</text>`}<text text-anchor="middle" class="power-node-name" y="18">${wrap(e.name,mobile?16:22).map((line,i)=>`<tspan x="0" dy="${i?14:0}">${esc(line)}</tspan>`).join('')}</text><text y="${h/2+16}" text-anchor="middle" class="power-node-type">${esc(caption)}</text></g>`;}).join('')}</svg>`;
  }
  // До три најбитније везе за панел: прво наводи и уреднички описани односи, затим функције, на крају пријаве.
  function homePanelRelations(id,n=3){
    const priority=r=>{
      if(r.kind==='attributed')return 4;
      const rt=r.metadata?.relationshipType;
      if(!rt)return 3;
      if(['OWNERSHIP','BENEFICIAL_OWNERSHIP','FINANCING','PUBLIC_SUPPORT','CONTRACT','PARTY_LEADER'].includes(rt))return 3;
      if(rt==='APPOINTMENT')return /predsednik|ministar|direktor|izabran|imenovan/.test(normalize(r.label))?2:1;
      return 0;
    };
    return relationsFor(id).slice().sort((a,b)=>priority(b)-priority(a)||String(a.id).localeCompare(String(b.id))).slice(0,n);
  }
  function homePanelNodeHTML(id){
    const e=E.get(id);
    if(!e)return '<h3 id="home-map-panel-title" tabindex="-1">Запис није доступан</h3><p class="home-panel-note">Изабрани чвор не постоји у текућем извозу.</p>';
    const rels=relationsFor(id),cases=caseLinks(id),top=homePanelRelations(id,3),bio=String(e.bio||'').trim();
    const sourceSelection=profileSourceSelection(e),sourceCountText=sourceSelection.notice?`разрешених упутница: ${sourceSelection.ids.length}; укупан број извора није утврђен`:`${sourceSelection.ids.length} извора у бази`;
    const status=cases.slice(0,2).map(c=>{const p=c.participants.find(x=>x.id===id);return `<a class="home-panel-case" href="#/slucaj/${c.id}"><strong>${esc(c.title)}</strong><small>${esc(p?.role||'Учесник предмета')}</small><small>Стање у извору: ${esc(c.status.label)} · ${date(c.status.asOf)}</small></a>`;}).join('');
    return `<div class="home-panel-head">${e.image||e.logo?`<img src="${esc(e.image||e.logo)}" alt="" loading="lazy">`:`<span class="home-panel-avatar" aria-hidden="true">${esc(initials(e.name))}</span>`}<div><div class="eyebrow">${kindName(e.type)} / ${e.type==='person'?personCategory(e):'ЈАВНИ ИНТЕРЕС'}</div><h3 id="home-map-panel-title" tabindex="-1">${esc(e.name)}</h3></div></div><p class="home-panel-role">${esc(e.role||'Улоге су наведене уз појединачне везе.')}</p>${bio?`<p class="home-panel-bio">${esc(bio)}</p>`:''}<p class="home-panel-counts">${rels.length} веза · ${cases.length} предмета · ${sourceCountText}</p><div class="home-panel-block"><div class="sidebar-label">СТАТУС ПОСТУПКА</div>${status||'<p class="home-panel-note">Нема повезаних предмета у бази. Односи према изворима остају видљиви у листи веза.</p>'}</div><div class="home-panel-block"><div class="sidebar-label">НАЈБИТНИЈЕ ВЕЗЕ</div><div class="edge-list">${top.map(r=>`<button data-edge="${r.id}"><strong>${esc(E.get(r.from===id?r.to:r.from)?.name||'')}</strong><small>${esc(homeEdgeVerb(r))} · ${esc(r.period||'Период није утврђен')}${relationPeriodUnknown(r)?' · ?':''}</small></button>`).join('')||'<p>Нема веза за овог актера.</p>'}</div></div><div class="home-panel-actions"><a class="button" href="${entityRoute(e)}">Погледај цео досије ${icon('arrow',13)}</a><button class="button secondary" data-action="home-map-center" data-id="${esc(e.id)}">Постави за центар мапе</button><button class="button secondary" data-action="contribute" data-kind="ispravka" data-entity="${esc(e.id)}">Пријави грешку</button></div><a class="text-link" href="#/mreza/${esc(e.id)}">Дели избор: директна адреса у великој мрежи ${icon('external',11)}</a>`;
  }
  function homePanelEdgeHTML(relId){
    const matches=(Array.isArray(D.relations)?D.relations:[]).filter(x=>x&&typeof x.id==='string'&&x.id===relId);
    if(matches.length>1)return '<h3 id="home-map-panel-title" tabindex="-1">Веза није једнозначно разрешена</h3><p class="home-panel-note">ID везе је поновљен у текућем извозу. Тврдња и извори нису приказани.</p>';
    const r=matches[0];
    if(!r)return '<h3 id="home-map-panel-title" tabindex="-1">Веза није доступна</h3><p class="home-panel-note">Изабрана веза не постоји у текућем извозу.</p>';
    const m=edgeMeaning(r);
    if(!m)return '<h3 id="home-map-panel-title" tabindex="-1">Веза није доступна</h3><p class="home-panel-note">Крајеви везе нису познати у бази.</p>';
    const from=E.get(r.from),to=E.get(r.to);
    return `<div class="home-panel-head"><div><div class="eyebrow">ВЕЗА / ${esc(m.verb).toUpperCase()}</div><h3 id="home-map-panel-title" tabindex="-1">Шта ова веза значи</h3></div></div><p class="home-panel-sentence">${esc(m.sentence)}</p><div class="home-panel-meta"><span class="power-outcome">${esc(m.claim)}</span>${m.attributed?'<span class="power-outcome">Навод из извора</span>':''}<small>Глагол односа: ${esc(m.verb)}</small></div><div class="power-edge-actors"><a href="${entityRoute(from)}">${esc(from.name)}</a> → <a href="${entityRoute(to)}">${esc(to.name)}</a></div><p class="power-date">${esc(r.period||'Период није утврђен')}${relationPeriodUnknown(r)?'<small>Распон важења није утврђен. Ово није потврда садашњег односа.</small>':''}</p>${r.description&&r.description!==r.label?`<p>${esc(r.description)}</p>`:''}<div class="home-panel-block"><div class="sidebar-label">ИЗВОРИ ВЕЗЕ</div>${pathSourceLinks(r)}</div><details class="power-evidence"><summary>Порекло и провера</summary><p>${esc(r.evidenceLocator||'Тачан пасус није унет. Проверите наведени извор.')}</p><p>${r.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'Запис чека додатни уреднички преглед.':'Значење односа чита се уз извор и наведени период.'}</p></details><div class="home-panel-actions">${state.homePanelStack.length?`<button class="button secondary" data-action="home-panel-back">${icon('back',12)} Назад на претходни приказ</button>`:''}<a class="button" href="#/mreza">Отвори у великој мрежи ${icon('arrow',13)}</a><button class="button secondary" data-action="contribute" data-kind="ispravka" data-relation="${esc(r.id)}">Пријави грешку на овој вези</button></div>`;
  }
  function homePanelHTML(){
    const sel=state.homePanel;
    const inner=sel?.edge?homePanelEdgeHTML(sel.edge):sel?.node?homePanelNodeHTML(sel.node):`<h3 id="home-map-panel-title" tabindex="-1">Изаберите име или везу</h3><p class="home-panel-note">Кликните чвор за кратки преглед особе или организације: улогу, статус поступка и најбитније везе. Кликните линију за значење везе: глагол, смер, период, врсту тврдње и извор.</p><p class="home-panel-note">Тастатура: Tab кроз чворове и линије, Enter отвара, Esc затвара панел. Текстуални приказ мапе налази се на дну секције.</p>`;
    return `${sel?`<button class="home-panel-close" data-action="home-map-close" aria-label="Затвори панел и врати фокус на мапу">${icon('close',16)}</button>`:''}${inner}`;
  }
  function homeMapFootHTML(model){
    const {nodes,edges,frontier,canGrow}=model;
    return `<div class="home-map-count"><strong>${nodes.length}</strong> чворова · <strong>${edges.length}</strong> веза у приказу${frontier?` · још ${frontier} повезаних суседа`:''}</div><div class="home-map-actions"><button class="button secondary" data-action="home-map-more" ${canGrow?'':'disabled'}>Прикажи још веза ${icon('plus',12)}</button><a class="text-link" href="#/mreza">Цела мрежа са филтерима ${icon('arrow',12)}</a></div><p class="power-period-note">Мапа полази од најповезанијег лица са утврђеним идентитетом (фотографија или знак) и додаје најповезаније институције и странке корак по корак. Редослед је детерминистички. Близина у мрежи не утврђује одговорност; глагол, смер и период сваке везе стоје у панелу и текстуалном приказу.</p>`;
  }
  function homeMapTextHTML(model){
    const {nodes,edges}=model;
    return `<details id="home-map-text" class="home-map-text"><summary>Текстуални приказ мапе (листа чворова и веза)</summary><div class="home-map-text-grid"><div><h3>Чворови (${nodes.length})</h3><ul class="home-map-textlist">${nodes.map(e=>`<li><button data-node="${esc(e.id)}"><strong>${esc(e.name)}</strong><small>${esc(kindName(e.type))} · ${relationsFor(e.id).length} веза у бази</small></button></li>`).join('')}</ul></div><div><h3>Везе (${edges.length})</h3><ul class="home-map-textlist">${edges.map(r=>{const m=edgeMeaning(r);return `<li><button data-edge="${esc(r.id)}"><strong>${esc(E.get(r.from)?.name||r.from)} → ${esc(E.get(r.to)?.name||r.to)}</strong><small>${esc(m?m.sentence:r.label)} · ${esc(r.period||'Период није утврђен')}</small></button></li>`;}).join('')}</ul></div></div></details>`;
  }
  function homeSignals(){
    const H=window.DOSIJE_HOME_SIGNALS;
    if(!H)return '';
    const n=value=>Number(value||0).toLocaleString('sr-RS');
    const strength={jak:'јак',srednji:'средњи',slab:'слаб'};
    const route=id=>`#/${(H.names[id]||[])[0]==='person'?'osoba':'subjekt'}/${encodeURIComponent(id)}`;
    const name=id=>esc((H.names[id]||[])[1]||id);
    const pairs=(H.top||[]).map(([a,b,articles,sentences,level])=>`<li><a href="${route(a)}">${name(a)}</a><span aria-hidden="true">↔</span><a href="${route(b)}">${name(b)}</a><small>${n(articles)} чланака · ${strength[level]||esc(level)} сигнал</small></li>`).join('');
    const lanes=H.coverageLanes;
    const coverageLabels=[[lanes?.live,'живи извоз'],[lanes?.stored,'извоз сачуваног корпуса']]
      .filter(([value])=>Number.isSafeInteger(value)&&value>=0)
      .map(([value,label])=>`${label}: ${n(value)} записа`);
    const coverage=coverageLabels.length?`<p>${coverageLabels.join(' · ')}. Јединствен укупан број није потврђен.</p>`:'';
    return `<section class="home-signals" aria-label="Нови трагови из чланака"><div class="home-signals-head"><div><span class="home-signals-kicker">НОВО У ИЗДАЊУ 02</span><h2>Нови трагови из корпуса.</h2>${coverage}<p>Свако име из базе тражимо у прикупљеним чланцима: где се помиње, уз какве догађаје, на ком месту и са ким. То су трагови за читање, не утврђене чињенице.</p></div><a class="text-link" href="#/signali">Сви сигнали ${icon('arrow',15)}</a></div>
      <div class="home-signals-stats">${[[H.actorsInMedia,'актера са помињањима у медијима','#/ljudi'],[H.placeEvents,`догађаја на мапи ${n(H.places)} места`,'#/opstine'],[H.newPairs,'парова који се често помињу заједно, а веза није у бази','#/signali'],[H.possibleDuplicates,'могућих двоструких записа за уредничку проверу','#/signali']].map(([v,l,h])=>`<a href="${h}"><strong>${n(v)}</strong><span>${l}</span></a>`).join('')}</div>
      ${pairs?`<h3>Најјачи нови парови</h3><ol class="home-signals-pairs">${pairs}</ol>`:''}<p class="home-signals-note">Заједнички помен може значити сарадњу, сукоб или исти судски поступак. <a href="#/metodologija">Како радимо</a></p></section>`;
  }
  function homeMapSection(){
    const model=homeMapModel();
    return `<section id="home-map" class="home-map" aria-label="Мапа: актери и њихове везе"><header class="home-map-head"><div><div class="eyebrow">МАПА / КО ЈЕ ПОВЕЗАН СА КИМ</div><h2>Актери и њихове везе у првом плану.</h2><p>Кликните име за кратки преглед или линију за значење везе. Свака веза има глагол, смер, период, врсту тврдње и извор.</p></div></header><div class="home-map-board"><div id="home-map-canvas" class="home-map-canvas" tabindex="0" role="group" aria-label="Мапа актера. Текстуални приказ чворова и веза налази се на дну секције.">${homeMapSVG(model)}</div><aside id="home-map-panel" class="home-map-panel ${state.homePanel?'open':''}" role="complementary" aria-label="Преглед избора са мапе">${homePanelHTML()}</aside></div><div id="home-map-foot" class="home-map-foot">${homeMapFootHTML(model)}</div>${homeMapTextHTML(model)}</section>`;
  }
  function refreshHomeMap(focusPanel=false){
    const section=document.getElementById('home-map');if(!section)return;
    const model=homeMapModel();
    const canvas=document.getElementById('home-map-canvas');
    if(canvas){canvas.innerHTML=homeMapSVG(model);localize(canvas);}
    const panel=document.getElementById('home-map-panel');
    if(panel){panel.innerHTML=homePanelHTML();panel.classList.toggle('open',!!state.homePanel);localize(panel);}
    const foot=document.getElementById('home-map-foot');
    if(foot){foot.innerHTML=homeMapFootHTML(model);localize(foot);}
    const textEl=document.getElementById('home-map-text');
    if(textEl){const wasOpen=textEl.open;textEl.outerHTML=homeMapTextHTML(model);if(wasOpen)document.getElementById('home-map-text')?.setAttribute('open','');}
    localize(section);
    if(focusPanel){const title=document.getElementById('home-map-panel-title');if(title)title.focus();}
  }
  function homeNowSection() {
    // The three dossiers whose newest dated, non-scheduled event is latest: what is moving now.
    const today=new Date().toISOString().slice(0,10);
    const last=c=>(c.events||[]).filter(e=>e.date&&!e.scheduled&&String(e.date)<=today).map(e=>String(e.date)).sort().pop()||'';
    const moving=D.cases.map(c=>[last(c),c]).filter(([d])=>d).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,3);
    const cards=moving.map(([d,c])=>{const ev=(c.events||[]).filter(e=>String(e.date)===d&&!e.scheduled).pop();const n=(c.events||[]).length;
      return `<a class="home-now-case" href="#/slucaj/${esc(c.id)}"><span class="home-now-date">${esc(d)}</span><strong>${esc(c.title)}</strong><small>${esc(String(ev?.text||c.summary||'').slice(0,170))}${String(ev?.text||c.summary||'').length>170?'…':''}</small><span class="home-now-meta">${n} датираних записа · ${esc(c.status?.label||'стање није наведено')}</span></a>`;}).join('');
    const tools=[
      ...actionTools.map(tool=>[...tool,true]),
      ['lupa.html','Лупа','питај базу као истраживач: одговор из јавних записа и ниво поузданости','optional'],
      ['#/izbori','Избори 2026','збирни резултати РИК-а по општинама и бирачким местима',officialRegistersEnabled()],
      ['#/konkursi','Јавни новац за медије','16.590 додела на конкурсима 2015–2022, по општини и медију',officialRegistersEnabled()],
      ['#/rokovi','Најаве и рокови','шта је обећано, до када, и шта су извори касније забележили',promisesEnabled()],
      ['#/obrasci','Обрасци','исти актери у више предмета и догађаји током функције',patternsEnabled()],
      ['#/zakljucci','Закључци из доказа','шта правила изводе из датираних записа, са нивоом поузданости',conclusionsEnabled()],
      ['#/praznine','Празнине','где хронологија ћути и који предмети су застали',gapsEnabled()],
      ['#/godine','Године моћи','свака година: шта се десило у предметима и ко је тада имао функцију',true],
      ['#/veza','Како су повезани','најкраћа путања између два актера кроз записе са изворима',true],
      ['#/novo','Ново у издању','шта је додато од прошлог издања',true],
    ].filter(t=>t[3]);
    const toolHtml=tools.map(([href,name,text,on])=>`<li${on==='optional'?` hidden data-optional-page="${esc(href)}"`:''}><a href="${esc(href)}"><strong>${name}</strong><span>${esc(text)}</span></a></li>`).join('');
    return `<section class="home-now" aria-labelledby="home-now-title"><div class="home-now-head"><span class="world-kicker">САДА У ФОКУСУ</span><h2 id="home-now-title">Шта се управо мења и чиме то можеш да провериш</h2><p>Предмети са најновијим датираним записом у бази, и алати којима се записи повезују кроз године. Сваки запис води до јавног извора; сигнал није доказ.</p></div><div class="home-now-cases">${cards}</div><ul class="home-now-tools">${toolHtml}</ul></section>`;
  }
  function homeExamples() {
    // Concrete first steps: each starting point gets one live example from this edition's data.
    const box=document.querySelector('.world-hero-console');if(!box||box.dataset.examples)return;box.dataset.examples='1';
    const today=new Date().toISOString().slice(0,10),short=(t,n=58)=>{t=String(t||'');return t.length>n?t.slice(0,n-1).trimEnd()+'…':t;};
    const ex=(href,text)=>`<a class="world-example" href="${esc(href)}"><span>нпр.</span> ${esc(text)} ↗</a>`;
    const counts=new Map();for(const r of D.relations||[]){for(const id of [r.from,r.to])counts.set(id,(counts.get(id)||0)+1);}
    const person=(D.entities||[]).filter(e=>e.type==='person'&&!String(e.id).startsWith('registry-')).map(e=>[counts.get(e.id)||0,e]).sort((a,b)=>b[0]-a[0])[0];
    const last=c=>(c.events||[]).filter(e=>e.date&&!e.scheduled&&String(e.date)<=today).map(e=>String(e.date)).sort().pop()||'';
    const moving=(D.cases||[]).map(c=>[last(c),c]).filter(([d])=>d).sort((a,b)=>b[0].localeCompare(a[0]))[0];
    const add=(href,html)=>{const a=[...box.children].find(el=>el.getAttribute('href')===href||(href==='#/mreza'&&/Ко је повезан/.test(el.textContent)));if(a&&html)a.insertAdjacentHTML('afterend',html);};
    if(person&&person[0])add('#/mreza',ex('#/osoba/'+person[1].id,`${person[1].name}: везе са изворима`));
    if(moving){const c=moving[1],n=(c.events||[]).filter(e=>e.date&&!e.scheduled).length;add('#/slucajevi',ex('#/slucaj/'+c.id,`${short(c.title)} (${n} датираних догађаја)`));}
    const year=today.slice(0,4),yc=(D.cases||[]).filter(c=>(c.events||[]).some(e=>!e.scheduled&&String(e.date||'').startsWith(year))),
      yn=yc.reduce((s,c)=>s+(c.events||[]).filter(e=>!e.scheduled&&String(e.date||'').startsWith(year)).length,0);
    const num=String(Math.max(0,...[...box.querySelectorAll(':scope > * > b')].map(b=>+b.textContent||0))+1).padStart(2,'0');
    const tail=box.lastElementChild;
    const years=`<a href="#/godine"><b aria-hidden="true">${num}</b><span><strong>Шта се дешавало које године?</strong><small>Догађаји по годинама и ко је тада имао функцију</small></span>↗</a>`+(yn?ex('#/godine/'+year,`${year}: ${yn} записа у ${yc.length} предмета`):'');
    let pairEx='';
    try{const top=(D.entities||[]).filter(e=>e.type==='person'&&!String(e.id).startsWith('registry-')).map(e=>[(D.cases||[]).filter(c=>(c.participants||[]).some(p=>p.id===e.id)).length,e]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,6).map(x=>x[1]);
      outer:for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++){const r=vezaPaths(top[i].id,top[j].id,3,1);if(r.dist>=2){pairEx=ex('#/veza/'+top[i].id+'~'+top[j].id,`${top[i].name} и ${top[j].name}: ${r.dist} корака`);break outer;}}}catch{}
    const conn=`<a href="#/veza"><b aria-hidden="true">${String(+num+1).padStart(2,'0')}</b><span><strong>Како су два актера повезана?</strong><small>Путања између два актера, корак по корак, са извором</small></span>↗</a>`+pairEx;
    const q=(n,href,title,sub)=>`<a href="${href}"><b aria-hidden="true">${String(+num+n).padStart(2,'0')}</b><span><strong>${title}</strong><small>${sub}</small></span>↗</a>`;
    const more=q(2,'#/novo','Шта је ново у овом издању?','Нови догађаји, предмети и извори од прошлог издања')+q(3,'#/pokrivenost','Колико знамо и где су празнине?','Покривеност извора по годинама и мере мисије');
    if(tail)tail.insertAdjacentHTML('afterend',years+conn+more);
    homeLiveFigures(box);
  }
  /* Live figures from this edition's mission metrics (mission-metrics.json). A missing measure shows nothing, never 0. */
  function homeLiveFigures(box){
    if(!box||box.dataset.live||typeof fetch!=='function')return;box.dataset.live='1';
    fetch('mission-metrics.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{
      const M=k=>m&&m.measures&&m.measures[k]||{},has=v=>typeof v==='number'&&Number.isFinite(v),n=v=>Number(v).toLocaleString('sr-RS');
      const lines={
        '#/slucajevi':has(M('M4').numerator)&&has(M('M4').denominator)?`${n(M('M4').numerator)} од ${n(M('M4').denominator)} предмета има живу хронологију са извором последњег корака`:'',
        '#/novo':has(M('M7').value)?(M('M7').value===0?'Најновији чланак у архиви је од дана издања':`Најновији чланак у архиви је ${n(M('M7').value)} ${M('M7').value%10===1&&M('M7').value%100!==11?'дан':'дана'} старији од издања`):'',
        '#/arhiva':has(M('M2').denominator)?`${n(M('M2').denominator)} записа у архиви`:'',
        '#/pokrivenost':has(M('M8').numerator)&&has(M('M8').denominator)?`${n(M('M8').numerator)} од ${n(M('M8').denominator)} извора има чланке у свакој години од 2020. до 2026.`:'',
      };
      const date=m&&/^\d{4}-\d{2}-\d{2}$/.test(m.generated||'')?m.generated.split('-').reverse().map(Number).join('. ')+'.':'';
      for(const [href,text] of Object.entries(lines)){if(!text)continue;const a=[...box.children].find(el=>el.getAttribute('href')===href);
        if(a&&!a.querySelector('.world-live'))a.querySelector('span')?.insertAdjacentHTML('beforeend',`<small class="world-live">${esc(text)}${date?` · издање ${esc(date)}`:''}</small>`);}
    }).catch(()=>{});
  }
  // The two maps below draw every record in the base, so on the small home data they wait for the reader.
  function offerWholeMaps(){
    const map=document.getElementById('home-map');if(!map||document.getElementById('home-whole-maps'))return;
    map.insertAdjacentHTML('afterend',`<section id="home-whole-maps" aria-labelledby="home-whole-maps-title" style="margin:1.25rem 0;padding:1.5rem;background:#18392f;color:#eef2e4;border:1px solid #58766b"><div style="color:#f0be78;font-size:.8rem;font-weight:700;letter-spacing:.12em">КАРТА МОЋИ / ЦЕЛА БАЗА</div><h2 id="home-whole-maps-title" style="margin:.6rem 0;color:inherit;font-size:1.7rem;line-height:1.2">Све области на једној карти.</h2><p style="max-width:60ch;margin:0 0 1rem;color:#cedccd;line-height:1.5">Странке, институције, медији, фирме и предмети, са бројем записа и најповезанијим актерима. Карта чита целу базу, па учитавање на телефону може да потраје.</p><button type="button" data-action="whole-maps" style="min-height:44px;padding:.6rem 1.1rem;border:1px solid #f0be78;background:#f0be78;color:#142b2d;font:inherit;font-weight:700;cursor:pointer">Прикажи карту моћи</button></section>`);
    const button=document.querySelector('#home-whole-maps [data-action]');
    // On a wide screen the maps open on their own once the reader scrolls to them.
    if(!isMobileViewport()&&!navigator.connection?.saveData&&typeof IntersectionObserver==='function'){
      const seen=new IntersectionObserver(rows=>{if(rows.some(row=>row.isIntersecting)){seen.disconnect();if(button.isConnected&&routeSlice)button.click();}});
      seen.observe(button);
    }
  }
  function enhanceHome() {
    if(!location.hash.replace(/^#\/?/,'').split(/[/?]/)[0])window.DOSIJE_HOME_CORPUS?.mount(app);
    if(!location.hash.replace(/^#\/?/,'').split(/[/?]/)[0]&&!document.querySelector('.home-now')){const hero=document.querySelector('.world-hero')||document.querySelector('.intro');if(hero){homeExamples();(document.querySelector('.world-actions')||hero).insertAdjacentHTML('afterend',homeNowSection());document.querySelectorAll('.home-now [data-optional-page]').forEach(item=>fetch(item.dataset.optionalPage,{method:'HEAD'}).then(r=>{if(r.ok)item.hidden=false;}).catch(()=>{}));}}
    if(!location.hash.replace(/^#\/?/,'').split(/[/?]/)[0])window.DOSIJE_HOME_LUPA?.mount(app);
    if(routeSlice?.light==='home')offerWholeMaps();
    const intro=document.querySelector('.intro');if(!intro)return;
    intro.classList.add('atlas-summary');
    document.querySelectorAll('.intro .stat span').forEach((label,i)=>{label.textContent=['ПРОФИЛА У ПРЕГЛЕДУ','ДОСИЈЕА','ИЗВОРА'][i];});
    intro.insertAdjacentHTML('beforeend','<p class="registry-source-coverage" id="registry-home-coverage"><a href="#/registar-imovine">Истражи цео регистар функционера и њихове функције</a></p>');
    refreshRegistryHomeCoverage();
    // Мапа је већ рендерована у home(); после пуног рендера враћамо фокус на панел ако је избор остао отворен.
    if(state.homePanel)refreshHomeMap(true);
  }
  // Подаци атласа: територије, везе у текућем избору године, врсте веза и предмета.
  function atlasData(){
    const model=territoryModel();if(!model)return null;
    const member=new Set();
    if(state.atlasTerritory){const zone=model.territories.find(x=>x.id===state.atlasTerritory);zone?.memberIds.forEach(id=>member.add(id));}
    let all=D.relations.filter(r=>E.has(r.from)&&E.has(r.to)&&!C.has(r.from)&&!C.has(r.to));
    if(state.graphRelation!=='all'&&state.graphRelation!=='case')all=all.filter(r=>relationCategory(r)===state.graphRelation);
    all=all.filter(r=>state.graphCompare?(relationAtYear(r,state.graphBefore)||relationAtYear(r,state.graphAfter)):relationInPeriod(r));
    let relations=all,crossRelations=[];
    if(state.atlasTerritory){
      relations=all.filter(r=>member.has(r.from)&&member.has(r.to));
      crossRelations=all.filter(r=>member.has(r.from)!==member.has(r.to));
    }
    const comparisonCounts={before:0,after:0,both:0,unknown:0};
    if(state.graphCompare)[...relations,...crossRelations].forEach(r=>{const group=relationComparison(r);if(group in comparisonCounts)comparisonCounts[group]++;});
    const caseCounts=new Map();
    if(state.graphRelation==='case')(state.atlasTerritory?[...member]:model.connectedIds).forEach(id=>{const n=caseLinks(id).length;if(n)caseCounts.set(id,n);});
    return {model,member,relations,crossRelations,comparisonCounts,caseCounts};
  }
  const atlasLines=(name,max)=>{const out=[''];for(const word of tr(name).split(' ')){const i=out.length-1;if(out[i].length+word.length>max&&out[i])out.push(word);else out[i]+=(out[i]?' ':'')+word;}return out.slice(0,2).map((line,i)=>line.length>max?line.slice(0,max-1).trim()+'…':(i===1&&out.length>2?line+'…':line));};
  const plural=(n,forms)=>{const a=n%10,b=n%100;return a===1&&b!==11?forms[0]:(a>=2&&a<=4&&(b<12||b>14))?forms[1]:forms[2];};
  const ljudi=n=>`${n} ${plural(n,['особа','особе','особа'])}`;
  const organizacije=n=>`${n} ${plural(n,['организација','организације','организација'])}`;
  const veze=n=>`${n} ${plural(n,['веза','везе','веза'])}`;
  const clanova=n=>`${n} ${plural(n,['члан','члана','чланова'])}`;
  const firmi=n=>`${n} ${plural(n,['фирма','фирме','фирми'])}`;
  function atlasSVG(){
    const data=atlasData();if(!data)return empty('Мапа није доступна.','Подаци о територијама нису учитани.');
    if(state.atlasFocus&&E.has(state.atlasFocus))return graphSVG();
    return state.atlasTerritory?atlasTerritorySVG(data):atlasOverviewSVG(data);
  }
  function atlasActorCard(e,data){
    const affiliationIds=new Set(data.model.affiliationsByEntity[e.id]||[]);
    const links=[...data.relations,...data.crossRelations].filter(r=>affiliationIds.has(r.id));
    const asset=e.image||e.logo;
    return `<button class="atlas-actor-card" data-node="${esc(e.id)}"><span class="atlas-actor-image">${asset?`<img src="${esc(asset)}" alt="" loading="lazy">`:`<span>${esc(initials(e.name))}</span>`}</span><span class="atlas-actor-copy"><small>${esc(kindName(e.type))}${data.model.activityRoles[e.id]?' · '+esc(data.model.activityRoles[e.id]):''}</small><strong>${esc(e.name)}</strong><span>${esc(e.role||'')}</span><small>${links.length} веза у избору</small></span></button>`;
  }
  function atlasOverviewSVG(data){
    return `<div class="atlas-type-grid" aria-label="Врсте актера и области деловања">${data.model.territories.filter(t=>t.count).map(t=>`<section class="atlas-type-card" style="--actor-color:${t.color}"><button class="atlas-type-heading" data-territory="${t.id}"><small>${t.groupKind==='ACTIVITY'?'ОБЛАСТ ДЕЛОВАЊА':'ВРСТА АКТЕРА'} · ${t.count} У БАЗИ</small><strong>${esc(t.label)}</strong><span>${esc(t.hint)}</span></button><div class="atlas-type-examples">${t.faceIds.slice(0,2).map(id=>atlasActorCard(E.get(id),data)).join('')}</div><button class="atlas-type-open" data-territory="${t.id}">Прикажи све · ${t.count} ${icon('arrow',12)}</button></section>`).join('')}</div>`;
  }
  function atlasMemberIds(data){
    const t=data.model.territories.find(t=>t.id===state.atlasTerritory);
    if(!t)return [];
    const active=new Set([...data.relations,...data.crossRelations].flatMap(r=>[r.from,r.to]));
    return t.memberIds.filter(id=>state.graphRelation==='case'?data.caseCounts.has(id):(state.graphYear==='all'&&!state.graphCompare)||active.has(id));
  }
  function atlasTerritorySVG(data){
    const ids=atlasMemberIds(data),size=isMobileViewport()?8:12,pages=Math.max(1,Math.ceil(ids.length/size));
    state.graphPage=Math.min(state.graphPage,pages-1);
    return `<div class="atlas-actor-grid">${ids.slice(state.graphPage*size,(state.graphPage+1)*size).map(id=>atlasActorCard(E.get(id),data)).join('')||empty('Нема актера са везама у овом избору.','Промените период или врсту односа.')}</div>`;
  }
  function atlasLegendItems(){
    const model=territoryModel();if(!model)return '';
    return `<button class="atlas-legend-item ${!state.atlasTerritory&&!state.atlasFocus?'active':''}" data-action="atlas-territory" data-id="">Све врсте</button>`+model.territories.filter(t=>t.count).map(t=>`<button class="atlas-legend-item ${state.atlasTerritory===t.id?'active':''}" data-action="atlas-territory" data-id="${t.id}"><i class="atlas-legend-swatch" style="background:${t.color}"></i>${esc(t.label)}<span>${t.count}</span></button>`).join('');
  }
  function atlasCaptionTitle(){
    if(state.atlasFocus)return E.get(state.atlasFocus)?.name||'Везе актера';
    return territoryModel()?.territories.find(t=>t.id===state.atlasTerritory)?.label||'Врсте актера';
  }
  function atlasCaptionPeriod(){return state.graphCompare?state.graphBefore+' / '+state.graphAfter:state.graphYear==='all'?'Везе из свих раздобља':'Везе у години: '+state.graphYear;}
  function atlasPagination(){
    const el=document.getElementById('graph-pagination');if(!el||!territoryModel()||!document.querySelector('.home-atlas.power-atlas'))return;
    const focus=state.atlasFocus?graphData():null,ids=atlasMemberIds(atlasData()),size=isMobileViewport()?8:12;
    const pages=focus?focus.pages:Math.max(1,Math.ceil(ids.length/size)),page=Math.min(state.graphPage,pages-1);
    el.innerHTML=`<span class="scope-badge">${focus?focus.totalEntities+' актера · '+focus.totalRelations+' веза':state.atlasTerritory?ids.length+' актера у избору':'Врста актера не одређује њене афилијације'}</span>${(state.atlasTerritory||focus)&&pages>1?`<button data-action="graph-prev" ${page===0?'disabled':''}>Претходни</button><span>${page+1} / ${pages}</span><button data-action="graph-next" ${page>=pages-1?'disabled':''}>Следећи</button>`:''}`;
  }
  function atlasDetails(){
    if(state.atlasFocus){
      return `<button class="button secondary" data-action="atlas-territory" data-id="${esc(state.atlasTerritory||'')}">Назад на избор актера</button><p class="power-period-note">Свака линија има своје значење, смер, период и извор. Страначка улога, јавна функција и власништво нису исто.</p>`+graphDetails();
    }
    const model=territoryModel();if(!model)return '';
    const selected=model.territories.find(t=>t.id===state.atlasTerritory);
    return `<div class="eyebrow">АКТЕРИ И АФИЛИЈАЦИЈЕ</div><h2>${esc(selected?.label||'Ко је актер, а шта је веза?')}</h2><p>${esc(selected?.hint||'Особа, странка, институција и фирма имају засебне идентитете. Исти актер може имати више различитих веза, у различитим периодима.')}</p><p>Изаберите име. Мапа ће приказати његове везе са свим врстама актера. Отворите линију да видите шта тачно повезује два краја.</p><ul class="atlas-summary-list">${model.territories.filter(t=>t.count).map(t=>`<li><button data-action="atlas-territory" data-id="${t.id}"><i class="atlas-territory-swatch" style="background:${t.color}"></i><span><strong>${esc(t.label)}</strong><small>${t.count} актера у бази</small></span>${icon('arrow',13)}</button></li>`).join('')}</ul><p class="power-period-note">Афилијација се чита из конкретне везе. Ниједан актер није додељен странци или институцији само због положаја на мапи.</p>`;
  }
  function refreshAtlasHome(){
    if(!document.querySelector('.home-atlas.power-atlas'))return;
    const renderEl=document.getElementById('graph-render'),detail=document.getElementById('graph-detail');
    if(renderEl){renderEl.innerHTML=atlasSVG();enhanceSymbols(renderEl);localize(renderEl);}
    if(detail){detail.innerHTML=atlasDetails();selectedCases();enhanceSymbols();localize(detail);}
    const legend=document.getElementById('atlas-legend');if(legend){legend.innerHTML=atlasLegendItems();localize(legend);}
    const title=document.querySelector('.power-board-caption strong');if(title)title.textContent=tr(atlasCaptionTitle());
    atlasPagination();refreshAtlasTime();
  }
  const validNetworkYear=value=>/^\d{4}$/.test(String(value))&&String(value).length===4&&Number(value)>=2005&&Number(value)<=2026;
  function networkDateRoute(hash){
    const match=/^#\/mreza(?:\/([^?/#]+))?(?:\?([^#]+))?$/.exec(hash);
    if(!match||match[0]!==hash)return null;
    let actor='';
    try{actor=decodeURIComponent(match[1]||'');}catch{return null;}
    if(/[\x00-\x1f\x7f]/.test(actor))return null;
    const scope={actor,year:'all',compare:false,before:2005,after:2020,unknown:false};
    if(!match[2])return scope;
    const query=/^(?:godina=(\d{4})|od=(\d{4})&do=(\d{4}))(&nepoznato=1)?$/.exec(match[2]);
    if(!query||query[0]!==match[2])return null;
    const [,year,before,after,unknown]=query;
    if(year&&!validNetworkYear(year)||before&&(!validNetworkYear(before)||!validNetworkYear(after)||Number(before)>Number(after)))return null;
    return {...scope,year:year||after,compare:!!before,before:before?Number(before):2005,after:after?Number(after):2020,unknown:!!unknown};
  }
  function networkDateHref(scope,actor=scope.actor){
    const base='#/mreza'+(actor?'/'+encodeURIComponent(actor):'');
    if(scope.compare&&validNetworkYear(scope.before)&&validNetworkYear(scope.after)&&Number(scope.before)<=Number(scope.after))return base+'?od='+scope.before+'&do='+scope.after+(scope.unknown?'&nepoznato=1':'');
    if(!scope.compare&&validNetworkYear(scope.year))return base+'?godina='+scope.year+(scope.unknown?'&nepoznato=1':'');
    return base;
  }
  // On a small network the articles and questions come for the actor in the middle, not for everyone.
  let networkNames=null,networkNamesFlight=null;
  const lightNetwork=()=>['profile','network'].includes(routeSlice?.light);
  const networkCenter=()=>networkDateRoute(location.hash)?.actor||({campaigns:'srpska-napredna-stranka',business:'slobodan-tesic'})[state.graphMode]||'aleksandar-vucic';
  const wholeNetworkOptions=networkOptions;
  networkOptions=function(){
    const options=wholeNetworkOptions();if(!lightNetwork())return options;
    const id=options.graph.central?.id;
    return {...options,corpus:profileCorpusOptions(id).corpus,investigationHtml:id&&window.DOSIJE_INVESTIGATION_DIMENSIONS?.renderPanel({actorId:id,signals:D.signals||[],entities:E,cases:C,sources:S,year:state.graphYear})};
  };
  let networkBorrowedTime=null;
  const networkTimeState=()=>({actor:state.graphFocus,year:state.graphYear,compare:state.graphCompare,before:state.graphBefore,after:state.graphAfter,unknown:state.graphUnknownPeriods});
  function applyNetworkTime(t){Object.assign(state,{graphYear:t.year,graphCompare:t.compare,graphBefore:t.before,graphAfter:t.after,graphUnknownPeriods:t.unknown});}
  function networkScopeForRender(route,hash){
    if(route!=='mreza'){
      if(networkBorrowedTime){applyNetworkTime(networkBorrowedTime);networkBorrowedTime=null;}
      return null;
    }
    networkBorrowedTime??=networkTimeState();
    const parsed=networkDateRoute(hash);
    const clean=parsed||networkDateRoute('#/mreza');
    if(networkDateHref(networkTimeState())!==networkDateHref(clean))state.graphPage=0;
    applyNetworkTime(clean);
    return {actor:clean.actor,invalid:!parsed};
  }
  function navigateNetworkTime(scope,actor=scope.actor){
    const href=networkDateHref(scope,actor);
    if(location.hash===href)return false;
    location.hash=href;return true;
  }
  function activeNetworkRoute(){return /^#\/mreza(?:[/?]|$)/.test(location.hash);}
  function relationWindow(r){
    const year=v=>{
      if(typeof v!=='string'||!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(v))return null;
      if(v.length>=7&&(Number(v.slice(5,7))<1||Number(v.slice(5,7))>12))return null;
      if(v.length===10){const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v)return null;}
      return Number(v.slice(0,4));
    };
    // Precision is an interval: a year/month ending bound includes that
    // whole year/month. Compare validated ISO bounds, not just their years.
    const bound=(v,end)=>v.length===4?v+(end?'-12-31':'-01-01'):v.length===7?v+(end?'-31':'-01'):v;
    const interval=(a,b)=>{const from=year(a),to=year(b);return from===null||to===null||bound(a,false)>bound(b,true)?null:{from,to,explicit:true};};
    const validity=r.metadata?.validity;
    const rawFrom=r.validFrom??validity?.from,rawTo=r.validTo??validity?.to;
    if((rawFrom!=null&&year(rawFrom)===null)||(rawTo!=null&&year(rawTo)===null))return null;
    const from=year(rawFrom),to=year(rawTo);if(from!==null&&to!==null)return interval(rawFrom,rawTo);if(from!==null||to!==null)return {from:from??-Infinity,to:to??Infinity,uncertain:true};
    const period=String(r.period||'').trim(),range=period.match(/^(\d{4}(?:-\d{2}(?:-\d{2})?)?)\s*[-\u2013\u2014]\s*(\d{4}(?:-\d{2}(?:-\d{2})?)?)$/);
    if(range)return interval(range[1],range[2]);
    const since=period.match(/^од\s+(\d{4})$/i),before=period.match(/^пре\s+(\d{4})$/i);if(since)return {from:Number(since[1]),to:Infinity,uncertain:true};if(before)return {from:-Infinity,to:Number(before[1])-1,uncertain:true};
    const single=year(period);return single===null?null:{from:single,to:single,explicit:true};
  }
  function relationPeriodUnknown(r,network=false){if(network&&networkHeldPeriod(r))return true;const span=relationWindow(r);return !span||span.uncertain;}
  function relationInPeriod(r,network=false){
    if(state.graphYear==='all')return true;
    if(network&&networkHeldPeriod(r))return !!state.graphUnknownPeriods;
    const span=relationWindow(r),year=Number(state.graphYear);
    if(span&&(span.from>year||span.to<year))return false;
    return !!span&&!span.uncertain||state.graphUnknownPeriods;
  }
  function powerYearOptions(){return '<option value="all" '+(state.graphYear==='all'?'selected':'')+'>Сва раздобља</option>'+Array.from({length:57},(_,i)=>2026-i).map(year=>`<option value="${year}" ${String(state.graphYear)===String(year)?'selected':''}>${year}</option>`).join('');}
  function relationAtYear(r,year,network=false){if(network&&networkHeldPeriod(r))return !!state.graphUnknownPeriods;const span=relationWindow(r);if(span&&(span.from>year||span.to<year))return false;return !!span&&!span.uncertain||state.graphUnknownPeriods;}
  function relationComparison(r,network=false){
    if(relationPeriodUnknown(r,network))return 'unknown';
    const before=relationAtYear(r,state.graphBefore,network),after=relationAtYear(r,state.graphAfter,network);
    return before&&after?'both':before?'before':after?'after':'none';
  }
  function atlasTimeControls(){
    return `<div class="atlas-time-controls"><div class="atlas-time-top"><strong>Година односа: <output id="graph-year-output">${state.graphYear==='all'?'сва раздобља':state.graphYear}</output></strong><button data-action="graph-all-years">Сва раздобља</button></div><label for="graph-year">${state.graphCompare?'Друга година':'Померите годину'}</label><input id="graph-year" aria-label="Година односа" type="range" min="${state.graphCompare?state.graphBefore:2005}" max="2026" step="1" value="${state.graphYear==='all'?2026:state.graphYear}"><div class="atlas-time-ticks"><span>2005.</span><span>2015.</span><span>2026.</span></div><label class="atlas-compare-toggle"><input id="graph-compare" type="checkbox" ${state.graphCompare?'checked':''}> Упореди две године</label>${state.graphCompare?`<label for="graph-before">Прва година: <output id="graph-before-output">${state.graphBefore}</output></label><input id="graph-before" aria-label="Прва година" type="range" min="2005" max="${state.graphAfter}" step="1" value="${state.graphBefore}"><p class="atlas-time-context">Лични исходи и налази у панелу односе се на другу годину, ${state.graphAfter}.</p>`:''}<label class="power-unknown-period" ${state.graphYear==='all'?'hidden':''}><input id="graph-unknown-periods" type="checkbox" ${state.graphUnknownPeriods?'checked':''}> Прикажи и односе без утврђеног периода</label><div class="atlas-compare-legend"></div></div>`;
  }
  function refreshAtlasTime(){
    const unknown=document.getElementById('graph-unknown-periods');if(unknown)unknown.closest('label').hidden=state.graphYear==='all';
    const year=document.getElementById('graph-year-output');if(year)year.textContent=state.graphYear==='all'?tr('сва раздобља'):state.graphYear;
    const first=document.getElementById('graph-before-output');if(first)first.textContent=state.graphBefore;
    const slider=document.getElementById('graph-year');if(slider&&slider.type==='range'){slider.min=state.graphCompare?state.graphBefore:2005;slider.value=state.graphYear==='all'?2026:state.graphYear;}
    const before=document.getElementById('graph-before');if(before){before.max=state.graphAfter;before.value=state.graphBefore;}
    const context=document.querySelector('.atlas-time-context');if(context)context.textContent=tr('Лични исходи и налази у панелу односе се на другу годину, '+state.graphAfter+'.');
    const caption=document.querySelector('.power-board-caption span');if(caption)caption.textContent=tr(state.graphCompare?state.graphBefore+' / '+state.graphAfter:state.graphYear==='all'?'Сва доступна раздобља':'Избор године: '+state.graphYear);
    const legend=document.querySelector('.atlas-compare-legend');if(legend){const counts=(document.querySelector('.home-atlas.power-atlas')?atlasData()||{}:graphData()).comparisonCounts||{before:0,after:0,both:0,unknown:0};legend.innerHTML=state.graphCompare?`<span data-comparison="before">Само ${state.graphBefore}: <strong>${counts.before}</strong></span><span data-comparison="after">Само ${state.graphAfter}: <strong>${counts.after}</strong></span><span data-comparison="both">Обе године: <strong>${counts.both}</strong></span>${counts.unknown?`<span data-comparison="unknown">Период није утврђен: <strong>${counts.unknown}</strong></span>`:''}`:'';localize(legend);}
  }
  function accusedRows(){
    const rows=[];
    for(const person of D.entities){
      if(person.type!=='person')continue;
      const d=personDossierData(person.id);
      if(!d)continue;
      const finals=d.convictions.length,navodi=d.allegations.length,dokumentovano=d.documented.length+d.caseEvents.length,predmeti=d.cases.length;
      if(!finals&&!navodi&&!dokumentovano&&!predmeti)continue;
      rows.push({person,d,finals,navodi,dokumentovano,predmeti,
        tier:finals?'osudjen':(predmeti?'postupak':(navodi?'navodi':'dokumentovano'))});
    }
    return rows;
  }
  function accusedPage(){
    const tierLabels={osudjen:'Правноснажно осуђени',postupak:'Повезани са предметом',navodi:'Озбиљни наводи извора',dokumentovano:'Документоване улоге'};
    const rows=accusedRows();
    const counts=rows.reduce((acc,r)=>(acc[r.tier]=(acc[r.tier]||0)+1,acc),{});
    const filtered=(state.accusedTier==='all'?rows:rows.filter(r=>r.tier===state.accusedTier))
      .sort({'navodi':(a,b)=>b.navodi-a.navodi||b.predmeti-a.predmeti,'dokumentovano':(a,b)=>b.dokumentovano-a.dokumentovano,'predmeti':(a,b)=>b.predmeti-a.predmeti,'imena':(a,b)=>a.person.name.localeCompare(b.person.name,'sr')}[state.accusedSort]);
    // Сабијање стране: првих 40 видљиво, остатак слојевито кроз „Прикажи још".
    const limit=Math.min(Number(state.accusedShown)||40,filtered.length);
    const cards=filtered.slice(0,limit).map(r=>{
      const initials=r.person.name.split(/\s+/).slice(0,2).map(w=>w[0]||'').join('');
      const convictionText=r.d.convictions.map(({c,p})=>`${esc(c.title)}${Number.isFinite(p.sentenceMonths)?` · ${esc(sentenceLabel(p))}`:''}`).join('; ');
      return `<article class="accused-card" data-tier="${r.tier}"><div class="accused-portrait" aria-hidden="true">${r.person.image?`<img src="${esc(r.person.image)}" alt="">`:`<span>${esc(initials)}</span>`}</div><div class="accused-body"><h3><a href="#/osoba/${esc(r.person.id)}">${esc(r.person.name)}</a></h3><p class="accused-tier">${tierLabels[r.tier]}${convictionText?` · ${convictionText}`:''}</p><p class="accused-counts"><span>${r.predmeti} предмета</span><span>${r.navodi} навода</span><span>${r.dokumentovano} документованих радњи</span>${r.d.responses.length?`<span>${r.d.responses.length} одговора или деманата</span>`:''}${r.d.open.length?`<span>${r.d.open.length} отворених питања</span>`:''}</p></div></article>`;
    }).join('');
    return pageHeader('ЈАВНА ОДГОВОРНОСТ / НИВОИ ДОКАЗА','Људи и јавна одговорност.','Правноснажне осуде, улоге у предметима, наводи извора и јавне функције приказани су одвојено. Навод није пресуда, а присуство у бази није кривица.')+`<div class="findings-filters"><label for="accused-tier">Ниво<select id="accused-tier" aria-label="Ниво"><option value="all">Сви нивои (${rows.length})</option>${Object.entries(tierLabels).map(([k,label])=>`<option value="${k}" ${state.accusedTier===k?'selected':''}>${label} (${counts[k]||0})</option>`).join('')}</select></label><label for="accused-sort">Поређај<select id="accused-sort" aria-label="Поређај"><option value="navodi" ${state.accusedSort==='navodi'?'selected':''}>по броју навода</option><option value="dokumentovano" ${state.accusedSort==='dokumentovano'?'selected':''}>по документованим радњама</option><option value="predmeti" ${state.accusedSort==='predmeti'?'selected':''}>по броју предмета</option><option value="imena" ${state.accusedSort==='imena'?'selected':''}>по имену</option></select></label></div><p class="results-count">${filtered.length} особа у овом избору · приказаних ${limit}. Повезаност са предметом не значи да је лице оптужено или да је против њега вођен поступак. Тачну улогу и извор проверите у самом предмету. Листа није скор кривичности; редослед зависи од изабраног поређења.</p><div class="accused-grid">${cards||''}</div>${filtered.length>limit?`<p class="accused-more-wrap"><button class="button secondary" data-action="accused-more" data-id="${limit+40}">${icon('plus',12)} Прикажи још (${filtered.length-limit} преостало)</button></p>`:''}`;
  }
  function findingsPage(){
    if(window.DOSIJE_FINDINGS_SCENE)return directoryShell('Сумње и налази','Отвори запис и провери доказе, ограничења и изворе.','',window.DOSIJE_FINDINGS_SCENE.renderPage({records:D.investigations,entities:E,cases:C,actor:state.findingActor,caseId:state.findingCase,level:state.findingLevel,renderRecord:record=>investigationOverview(null,false,[record])}));
    const records=Array.isArray(D.investigations)?D.investigations:[],actors=[...new Set(records.flatMap(record=>record.entityIds||[]))].filter(id=>E.has(id)),cases=[...new Set(records.flatMap(record=>record.caseIds||[]))].filter(id=>C.has(id)),levels=[...new Set(records.map(record=>record.level))],labels={HYPOTHESIS:'Хипотезе за проверу',ANALYTIC_FINDING:'Аналитички налази',DOCUMENTED_IRREGULARITY:'Документоване неправилности'};
    const filtered=records.filter(record=>(state.findingActor==='all'||record.entityIds?.includes(state.findingActor))&&(state.findingCase==='all'||record.caseIds?.includes(state.findingCase))&&(state.findingLevel==='all'||record.level===state.findingLevel));
    return pageHeader('ИСТРАЖИВАЊЕ / ДОКАЗИ И МЕХАНИЗМИ','Сумње и налази.','Шта извори показују, који механизам се проверава, шта су институције предузеле и који доказ недостаје.')+`<div class="findings-filters"><label for="finding-actor">Актер<select id="finding-actor" aria-label="Актер"><option value="all">Сви актери</option>${actors.map(id=>`<option value="${esc(id)}" ${state.findingActor===id?'selected':''}>${esc(E.get(id).name)}</option>`).join('')}</select></label><label for="finding-case">Предмет<select id="finding-case" aria-label="Предмет"><option value="all">Сви предмети</option>${cases.map(id=>`<option value="${esc(id)}" ${state.findingCase===id?'selected':''}>${esc(C.get(id).title)}</option>`).join('')}</select></label><label for="finding-level">Ниво налаза<select id="finding-level" aria-label="Ниво налаза"><option value="all">Сви нивои</option>${levels.map(level=>`<option value="${esc(level)}" ${state.findingLevel===level?'selected':''}>${labels[level]||esc(level)}</option>`).join('')}</select></label></div><p class="results-count">${filtered.length} унетих налаза у овом избору. Налаз и хипотеза нису судска пресуда.</p>${filtered.length?investigationOverview(null,false,filtered):empty('Нема налаза у овом избору.','Промените актера, предмет или ниво налаза.')}`;
  }
  function personOutcomes(id){
    if(E.get(id)?.type!=='person')return [];
    return D.cases.flatMap(c=>c.legalOutcome==='CONVICTED_FINAL'?c.participants.filter(p=>p.id===id&&Number.isFinite(p.sentenceMonths)&&Array.isArray(p.judgmentSourceIds)&&p.judgmentSourceIds.some(sid=>S.has(sid))&&personFinalConviction(p)).map(p=>({c,p})):[]);
  }
  function personFinalConviction(p){
    const status=normalize(p.legalStatus||''),role=normalize(p.role||'');
    if(/acquitt|overturned|oslobodj|ukin|ponisten|nepravnosnaz|nepravosnaz|prvostepen|first.instance|nije.{0,30}prav[n]?osnaz/.test(status))return false;
    if(/\b(?:otac|majka|roditelj|svedok)\b/.test(role)||/nije ucesnik krivicnog dela/.test(role))return false;
    return p.legalStatus==='CONVICTED_FINAL'||/prav[n]?osnaz\w*.{0,30}osudjen|osudjen\w*.{0,30}prav[n]?osnaz/.test(status);
  }
  function scopedPersonCases(id,scoped=false){
    const cases=caseLinks(id);
    return !scoped||state.graphYear==='all'?cases:cases.filter(c=>D.relations.some(r=>relationInPeriod(r)&&((r.from===id&&r.to===c.id)||(r.to===id&&r.from===c.id))));
  }
  function caseOutcomeText(c){return window.DOSIJE_CASE_STATUS_DISPLAY?.(c)?.sr||'';}
  function accountabilityOutcome(c){
    const text=caseOutcomeText(c);if(text)return esc(text);
    return ({CONVICTED_FINAL:'Правноснажна осуда у предмету',ACQUITTED_FINAL:'Правноснажно ослобађање у предмету',DISMISSED:'Поступак обустављен или окончан по извору',OVERTURNED:'Пресуда укинута',MIXED:'Различити исходи за поједина лица',NOT_APPLICABLE:'Некривични предмет',UNKNOWN:'Коначни правни исход није потврђен'})[c.legalOutcome]||'Исход није наведен';
  }
  function pardonNoticeReference(c,p){
    if(p?.id!=='dijana-hrkalovic')return '';
    const index=pardonNoticeEventIndex(c);
    if(index<0)return '';
    return '<p><a class="timeline-source" href="#/slucaj/hrkalovic-influence-trial-appeal?dogadjaj='+index+'">Саопштење суда и пренос РТС-а у хронологији предмета</a></p>';
  }
  function pardonNoticeEventIndex(c){
    if(c.id!=='hrkalovic-influence-trial-appeal')return -1;
    const expectedUrls={ 's-822087fad': 'https://bg.vi.sud.rs/vest/5499/centers-a-o-p-s-t-e-nj-er-center-odluke-o-pomilovanjucenter.php', 's-6f90659cf': 'https://rts.rs/vesti/hronika/6074768/visi-sud-u-beogradu-dijana-hrkalovic-i-jos-cetiri-osobe-pomilovane-vucicevom-odlukom.html' };
    const refs=Object.keys(expectedUrls);
    const hits=(c.events||[]).map((event,index)=>({event,index})).filter(({event})=>
      event?.date==='2026-09-27'&&event.eventKind==='institution'&&Array.isArray(event.sourceIds)
      &&refs.every(sid=>event.sourceIds.includes(sid)));
    if(hits.length!==1||!refs.every(sid=>{
      const matches=(D.sources||[]).filter(s=>s?.id===sid);
      return matches.length===1&&matches[0].url===expectedUrls[sid];
    }))return -1;
    return hits[0].index;
  }
  function accountabilitySources(c,p){
    const refs=[...new Set([...(p?.judgmentSourceIds||[]),...(c.sourceIds||[]),...(c.rebuttal?.sourceIds||[])])].filter(sid=>S.has(sid));
    return `<details class="accountability-sources"><summary>Ограничења и извори</summary>${c.unknownNote?`<p>${esc(c.unknownNote)}</p>`:''}${pardonNoticeReference(c,p)}${refs.map(sid=>{const s=S.get(sid);return `<a class="timeline-source" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.publisher)} · ${esc(s.title)} · ${date(s.publishedAt)} ${icon('external',10)}</a>`;}).join('')}</details>`;
  }
  function accountabilityHelp(id,cases,scoped){
    const allowed=new Set(cases.map(c=>c.id));
    const records=(Array.isArray(D.interventions)?D.interventions:[]).filter(item=>item.personId===id&&allowed.has(item.caseId)&&typeof item.description==='string'&&item.description.trim()&&item.evidenceLocator&&['FACT','ALLEGATION','DISPUTED'].includes(item.claimClass)&&item.sourceIds?.some(sid=>S.has(sid))&&(!scoped||state.graphYear==='all'||(item.eventDate?String(item.eventDate).startsWith(String(state.graphYear)):state.graphUnknownPeriods)));
    if(!records.length)return '<p>Помоћ или интервенција нису утврђени у унетим изворима.</p>';
    return records.map(item=>`<article><strong>${item.claimClass==='FACT'?'Интервенција по извору':item.claimClass==='DISPUTED'?'Оспорен навод о интервенцији':'Навод извора о интервенцији'}</strong><p>${esc(E.get(item.helperId)?.name||item.helperName||'Име није наведено')}: ${esc(item.description)}</p><small>${esc(item.evidenceLocator)} · ${date(item.eventDate)}</small>${item.sourceIds.filter(sid=>S.has(sid)).map(sid=>`<a class="timeline-source" href="${esc(safeUrl(S.get(sid).url))}" target="_blank" rel="noopener noreferrer">${esc(S.get(sid).publisher)} ${icon('external',10)}</a>`).join('')}</article>`).join('');
  }
  function sentenceLabel(p){
    const amount=p.sentenceMonths%12===0?p.sentenceMonths/12+' год.':p.sentenceMonths+' мес.';
    return ['home_confinement','кућни затвор'].includes(p.sentenceType)?amount+' кућног затвора':p.sentenceType==='suspended'?amount+' условно':p.sentenceType==='custodial'?amount+' затвора':amount+' по пресуди';
  }
  function personAccountability(id,scoped=false){
    if(E.get(id)?.type!=='person')return '';
    const cases=scopedPersonCases(id,scoped),allowed=new Set(cases.map(c=>c.id)),convictions=personOutcomes(id).filter(({c})=>allowed.has(c.id));
    const acquittals=cases.filter(c=>{const p=c.participants.find(p=>p.id===id);return p?.judgmentSourceIds?.some(sid=>S.has(sid))&&(p.legalStatus==='ACQUITTED_FINAL'||/prav[n]?osnaz\w*.{0,30}oslobodj/.test(normalize(p.legalStatus||'')));});
    if(!cases.length)return `<section class="person-accountability empty-accountability ${scoped?'compact':''}" aria-label="Предмети и лични исходи"><h3>Предмети и лични исходи.</h3><p>${scoped&&state.graphYear!=='all'?'За изабрану годину нису унети повезани предмети.':'У овој бази нема унетих повезаних предмета за ову особу.'}</p></section>`;
    const primary=convictions[0]?.c||acquittals[0]||cases[0],participant=primary.participants.find(p=>p.id===id);
    const records=cases.map(c=>{const p=c.participants.find(p=>p.id===id),other=c.legalOutcome==='CONVICTED_FINAL'?c.participants.filter(p=>p.id!==id&&E.get(p.id)?.type==='person'&&Number.isFinite(p.sentenceMonths)&&p.judgmentSourceIds?.some(sid=>S.has(sid))&&personFinalConviction(p)):[];return `<article class="accountability-case" data-accountability-case="${esc(c.id)}"><h4><a href="#/slucaj/${c.id}">${esc(c.title)}</a></h4><p><strong>Лична улога:</strong> ${esc(p?.role||'Улога није наведена')}</p><strong class="accountability-outcome">${accountabilityOutcome(c)}</strong><p>${esc(c.status?.label||'Последње стање није наведено')}</p><small>Стање у изворима: ${date(c.status?.asOf)}</small>${other.length?`<p>Осуђено лице у овом предмету: ${other.map(p=>`${esc(E.get(p.id).name)}: ${esc(sentenceLabel(p))}`).join('; ')}.</p>`:''}${c.rebuttal?`<p class="accountability-reply"><strong>Одговор у предмету, ${esc(c.rebuttal.by)}:</strong> ${esc(c.rebuttal.text)}</p>`:''}${accountabilitySources(c,p)}</article>`;}).join('');
    return `<section class="person-accountability ${scoped?'compact':''}" aria-label="Предмети и лични исходи"><header><div class="eyebrow">ПРЕСУДЕ, НАВОДИ И ЛИЧНЕ УЛОГЕ</div><h3>Четири кратка одговора.</h3>${scoped&&state.graphYear!=='all'?`<p class="accountability-scope">Временски избор: ${esc(state.graphYear)}.</p>`:''}</header><div class="accountability-questions"><section><h4>За шта се помиње?</h4><a class="accountability-case-title" href="#/slucaj/${primary.id}">${esc(primary.title)}</a><p><strong>Лична улога:</strong> ${esc(participant?.role||'Улога није наведена')}</p>${primary.status?.kind==='reporting'?'<small>Новинарски наводи и истраживање. Навод није пресуда.</small>':''}${primary.rebuttal?`<p class="accountability-reply"><strong>Одговор, ${esc(primary.rebuttal.by)}:</strong> ${esc(primary.rebuttal.text)}</p>`:''}</section><section><h4>Осуда и казна?</h4>${convictions.map(({c,p})=>`<article class="accountability-verdict" data-personal-conviction="${esc(c.id)}"><strong>Правноснажна осуда: ${esc(sentenceLabel(p))}</strong><p>${esc(c.title)}</p><p>${esc(p.role)}</p>${Number.isFinite(p.fineRsd)?`<small>Новчана казна: ${p.fineRsd.toLocaleString('sr-RS')} динара.</small>`:''}</article>`).join('')}${acquittals.map(c=>`<article class="accountability-exculpation"><strong>Правноснажно ослобођен оптужбе</strong><p>${esc(c.title)}</p></article>`).join('')}${!convictions.length&&!acquittals.length?'<p>Унети извори не потврђују правноснажну осуду овог лица у приказаним предметима.</p>':''}${convictions.length?'<small>Изречена казна. Стварно издржано време није утврђено овим приказом.</small>':''}</section><section><h4>Како је предмет завршен?</h4><strong class="accountability-outcome">${accountabilityOutcome(primary)}</strong><p>${esc(primary.status?.label||'Последње стање није наведено')}</p><small>Стање у изворима: ${date(primary.status?.asOf)}</small>${accountabilitySources(primary,participant)}</section><section><h4>Помоћ или интервенција?</h4>${accountabilityHelp(id,cases,scoped)}</section></div><details class="accountability-records"><summary>Сви повезани предмети и тачне личне улоге (${cases.length})</summary>${records}</details></section>`;
  }
  function judgmentSourceLinks(participant){
    const {ids,notice}=profileSourceSelection({sourceIds:participant?.judgmentSourceIds});
    return ids.map(sid=>`<a class="timeline-source" href="${esc(S.get(sid).url)}" target="_blank" rel="noopener noreferrer">${esc(S.get(sid).publisher)} · ${date(S.get(sid).publishedAt)} ${icon('external',10)}</a>`).join('')+notice;
  }
  function convictionCards(id,scoped=false){const allowed=new Set(scopedPersonCases(id,scoped).map(c=>c.id));return personOutcomes(id).filter(({c})=>allowed.has(c.id)).map(({c,p})=>`<section class="person-conviction"><div class="eyebrow">ПРАВНОСНАЖНА ОСУДА ОВОГ ЛИЦА</div><h3>${esc(E.get(id)?.name)}: ${esc(sentenceLabel(p))}</h3><p>${esc(p.role)}</p><a href="#/slucaj/${c.id}">${esc(c.title)}</a>${judgmentSourceLinks(p)}<small>Изречена казна. Стварно издржано време није утврђено овим приказом.</small></section>`).join('');}
  const DOSSIER_INSTITUTIONAL_STEMS=['tuzila','tuzb','optuzn','sud','presud','oslobodj','osudj','polic','uhaps','hapsenj','prived','zatvor','pritvor','prijav','istraz','apelacion','zalb','obustav','krivicn','prekrsaj','disciplinsk','resenj','revizij','saslus','svedoc','kazn','pretres','agencij','komisij','zastitnik','vestac','osumnj','poternic','skupstin','vlada','ministarstv','inspekcij'];
  const DOSSIER_INSTITUTIONAL_EXCLUDED=['sudar','istraziv'];
  function dossierTokens(text){return normalize(text).split(/[^a-z0-9]+/).filter(Boolean);}
  function institutionalEventText(text){return dossierTokens(text).some(token=>DOSSIER_INSTITUTIONAL_STEMS.some(stem=>token.startsWith(stem))&&!DOSSIER_INSTITUTIONAL_EXCLUDED.some(bad=>token.startsWith(bad)));}
  function institutionalEvent(ev){return ev.eventKind==='institution'||(!ev.eventKind&&institutionalEventText(ev.text));}
  function dossierPrefixLen(a,b){let count=0;for(let i=0;i<Math.min(a.length,b.length);i++){if(a[i]!==b[i])break;count++;}return count;}
  function dossierNameMentioned(name,by){
    if(!name||!by)return false;
    const nameTokens=dossierTokens(name),byTokens=dossierTokens(by);
    if(!nameTokens.length||!byTokens.length)return false;
    if(byTokens.join(' ').includes(nameTokens.join(' ')))return true;
    if(nameTokens.length<2)return byTokens.some(token=>token===nameTokens[0]||token.startsWith(nameTokens[0]));
    const surname=nameTokens[nameTokens.length-1],given=nameTokens[0],stem=given.slice(0,Math.max(4,given.length-2));
    const surnameHit=byTokens.some(token=>token.startsWith(surname)||(surname.length>=5&&dossierPrefixLen(token,surname)>=Math.max(5,surname.length-2)));
    const givenHit=stem.length>=4&&byTokens.some(token=>token.startsWith(stem));
    return surnameHit&&givenHit;
  }
  function personRebuttalsFor(id){
    const actorMatches=(Array.isArray(D.entities)?D.entities:[]).filter(actor=>actor?.id===id);
    const profileResolved=typeof id==='string'&&!!id.trim()&&actorMatches.length===1&&E.get(id)?.id===id&&!C.has(id);
    const derived=Array.isArray(D.personRebuttals?.[id])?D.personRebuttals[id]:null;
    if(derived)return derived.filter(item=>item&&C.has(item.caseId)&&item.text&&Array.isArray(item.sourceIds)&&item.sourceIds.some(sid=>S.has(sid))).map(item=>({...item,attributionKind:profileResolved?'EXPLICIT_PROFILE_ID':'UNRESOLVED_PROFILE_ID',identityQualification:profileResolved?'Одговор је изричито повезан са ID овог профила у унетим подацима; то није независна провера ауторства.':'У подацима постоји веза са овим ID, али идентитет профила није једнозначно разрешен. Одговор није приписан одређеној особи.'}));
    return caseLinks(id).filter(c=>c.rebuttal?.text).flatMap(c=>dossierNameMentioned(E.get(id)?.name,c.rebuttal.by)?[{caseId:c.id,by:c.rebuttal.by||'',date:c.rebuttal.date||'',text:c.rebuttal.text,sourceIds:c.rebuttal.sourceIds||[],basis:'Именски кандидат из повезаног предмета',attributionKind:'UNVERIFIED_NAME_MATCH',identityQualification:'Могући одговор из повезаног предмета пронађен подударношћу имена. Није потврђено да се односи на ову особу нити да га је она дала.'}]:[]);
  }
  function sourceLinks(ids){const {ids:resolved,notice}=profileSourceSelection({sourceIds:ids});return resolved.map(sid=>`<a class="timeline-source" href="${esc(safeUrl(S.get(sid).url))}" target="_blank" rel="noopener noreferrer">${esc(S.get(sid).publisher)} · ${date(S.get(sid).publishedAt)} ${icon('external',10)}</a>`).join('')+notice;}
  function personDossierData(id){
    const person=E.get(id);
    if(person?.type!=='person')return null;
    const cases=caseLinks(id),relations=relationsFor(id);
    const documented=relations.filter(r=>r.kind==='documented'&&r.claimClass==='FACT').map(r=>({kind:'relation',relation:r,other:E.get(r.from===id?r.to:r.from)}));
    const caseEvents=cases.flatMap(c=>c.events.map(ev=>({kind:'event',caseId:c.id,ev})));
    const allegations=relations.filter(r=>r.claimClass==='ALLEGATION'||r.claimClass==='DISPUTED').map(r=>({kind:'relation',relation:r,other:E.get(r.from===id?r.to:r.from)}));
    const responses=personRebuttalsFor(id).map(item=>({kind:'response',item,case:C.get(item.caseId)}));
    const institutionalEvents=caseEvents.filter(({ev})=>institutionalEvent(ev));
    const statuses=cases.map(c=>({kind:'status',case:c,participant:c.participants.find(p=>p.id===id)}));
    const convictions=personOutcomes(id);
    const open=cases.filter(c=>c.legalOutcome==='UNKNOWN').map(c=>({kind:'question',case:c}));
    const unknownPeriods=relations.filter(r=>relationPeriodUnknown(r)).length;
    return {person,cases,documented,caseEvents,allegations,responses,institutionalEvents,statuses,convictions,open,unknownPeriods};
  }
  function dossierRelationRow(id,item){
    const r=item.relation;
    return `<article class="dossier-item" data-relation="${esc(r.id)}"><small>${r.claimClass==='DISPUTED'?'Оспорени навод':r.claimClass==='ALLEGATION'?'Навод извора':'Чињеница по извору'} · ${esc(r.period||'Период није утврђен')}${relationPeriodUnknown(r)?' · ?':''}</small><h5>${item.other?`<a href="${entityRoute(item.other)}">${esc(item.other.name)}</a> · ${esc(r.label)}`:esc(r.label)}</h5>${r.description&&r.description!==r.label?`<p>${esc(r.description)}</p>`:''}${sourceLinks(r.sourceIds)}</article>`;
  }
  function dossierEventRow(item){
    const {ev,caseId}=item;
    return `<article class="dossier-item" data-case="${esc(caseId)}"><small>${date(ev.date)} · <a href="#/slucaj/${esc(caseId)}">${esc(C.get(caseId)?.title||'')}</a></small><p>${esc(ev.text)}</p>${sourceLinks(ev.sourceIds)}</article>`;
  }
  function personDossierSections(id){
    const data=personDossierData(id);
    if(!data)return '';
    const documentedRelations=data.documented.map(item=>dossierRelationRow(id,item)).join('');
    const recentEvents=[...data.caseEvents].sort((a,b)=>b.ev.date.localeCompare(a.ev.date));
    const eventsBlock=recentEvents.length?`${recentEvents.slice(0,8).map(dossierEventRow).join('')}${recentEvents.length>8?`<details class="dossier-more"><summary>Још догађаја из предмета (${recentEvents.length-8})</summary>${recentEvents.slice(8).map(dossierEventRow).join('')}</details>`:''}`:'';
    const allegations=data.allegations.map(item=>dossierRelationRow(id,item)).join('');
    const responses=data.responses.map(({item,case:linked})=>`<article class="dossier-item dossier-response"><small>${item.attributionKind==='EXPLICIT_PROFILE_ID'?'Одговор или демант':item.attributionKind==='UNRESOLVED_PROFILE_ID'?'Одговор из предмета: идентитет профила није разрешен':'Кандидат одговора из предмета: идентитет није потврђен'} · ${esc(item.by||'аутор није наведен')}${item.date?` · ${date(item.date)}`:''}${linked?` · <a href="#/slucaj/${esc(linked.id)}">${esc(linked.title)}</a>`:''}</small><p>${esc(item.text)}</p><small>${esc(item.basis||'')}</small>${item.identityQualification?`<p class="scope-badge">${esc(item.identityQualification)}</p>`:''}${sourceLinks(item.sourceIds)}</article>`).join('');
    const institutionalEvents=data.institutionalEvents.slice(0,5).map(dossierEventRow).join('')+(data.institutionalEvents.length>5?`<details class="dossier-more"><summary>Још догађаја о поступцима органа (${data.institutionalEvents.length-5})</summary>${data.institutionalEvents.slice(5).map(dossierEventRow).join('')}</details>`:'');
    const statuses=data.statuses.map(({case:c,participant})=>`<article class="dossier-item" data-case="${esc(c.id)}"><small><a href="#/slucaj/${esc(c.id)}">${esc(c.title)}</a></small><p><strong>Лична улога:</strong> ${esc(participant?.role||'Улога није наведена')}</p><strong class="accountability-outcome">${accountabilityOutcome(c)}</strong><p>${esc(c.status?.label||'Последње стање није наведено')}</p><small>Стање у изворима: ${date(c.status?.asOf)}</small>${sourceLinks(c.sourceIds)}</article>`).join('');
    const convictions=data.convictions.map(({c,p})=>`<article class="accountability-verdict" data-personal-conviction="${esc(c.id)}"><strong>Правноснажна осуда: ${esc(sentenceLabel(p))}</strong><p>${esc(c.title)}</p><p>${esc(p.role)}</p></article>`).join('');
    const openQuestions=data.open.map(({case:c})=>`<article class="dossier-item" data-case="${esc(c.id)}"><small><a href="#/slucaj/${esc(c.id)}">${esc(c.title)}</a> · стање у изворима: ${date(c.status?.asOf)}</small><p>${esc(c.unknownNote)}</p>${sourceLinks(c.sourceIds)}<button class="text-link contribute-question" data-action="contribute" data-kind="pitanje" data-open-case="${esc(c.id)}" data-open-person="${esc(id)}">Имам извор за ово питање ${icon('plus',12)}</button></article>`).join('');
    const emptyNote=text=>`<p class="scope-badge">${text}</p>`;
    return `<section class="person-dossier" aria-label="Досије особе: документоване радње, наводи, поступање институција и отворена питања"><header><div class="eyebrow">ДОСИЈЕ ОСОБЕ / ЧИЊЕНИЦЕ, НАВОДИ, ПОСТУПАЊЕ, НЕПОЗНАТО</div><h3>Шта је документовано, шта се наводи, шта су органи урадили.</h3><p>Свака тврдња задржава извор и датум. Навод није истакнут као чињеница, а непознат исход остаје непознат.</p></header><div class="dossier-grid"><section class="dossier-block" data-dossier-level="documented"><span class="dossier-badge">ДОКУМЕНТОВАНО ИЗ ИЗВОРА</span><h4>Документоване радње.</h4>${documentedRelations||emptyNote('Унети извори не садрже однос према овој особи означен као чињеницу извора.')}<h5>Догађаји у предметима у којима је особа учесник</h5>${eventsBlock||emptyNote('Особа није учесник ниједног унетог предмета.')}</section><section class="dossier-block" data-dossier-level="alleged"><span class="dossier-badge">НАВОД, НИЈЕ ЧИЊЕНИЦА</span><h4>Озбиљни наводи.</h4>${allegations||emptyNote('Унети извори не садрже озбиљне наводе према овој особи.')}${responses?`<h5>${data.responses.some(({item})=>item.attributionKind!=='EXPLICIT_PROFILE_ID')?'Одговори и могући одговори из предмета':'Одговори и деманти'}</h5>${responses}`:`<p class="scope-badge">Унети извори не садрже одговор или демант везан за име ове особе.</p>`}<p class="scope-badge">Навод је туђа тврдња из датираних извора. Није утврђена чињеница и не подразумева кривицу.</p></section><section class="dossier-block" data-dossier-level="institutional"><span class="dossier-badge">ИНСТИТУЦИЈЕ И ПРОЦЕДУРЕ</span><h4>Поступање институција и исходи.</h4>${convictions}${statuses||emptyNote('Особа није учесник ниједног унетог предмета.')}${data.institutionalEvents.length?`<h5>Догађаји о поступцима органа</h5>${institutionalEvents}<p class="scope-badge">Избор догађаја врши механичко препознавање речи о поступцима органа, попут суда, тужилаштва, полиције и пријаве. Није потпуна листа. Пуну хронологију видите у појединачним предметима.</p>`:''}</section><section class="dossier-block" data-dossier-level="open"><span class="dossier-badge">НИЈЕ УТВРЂЕНО</span><h4>Отворена питања.</h4>${openQuestions||emptyNote('Нема предмета са непотврђеним исходом у овом избору.')}${data.unknownPeriods?`<p class="scope-badge">${data.unknownPeriods} односа ове особе нема утврђен распон важења.</p>`:''}<p class="scope-badge">Недоступан документ или непознат исход не доказује неактивност органа ни кривицу лица. Проверите стање у надлежној институцији.</p></section></div><details class="accountability-records"><summary>Сви повезани предмети и тачне личне улоге (${data.cases.length})</summary>${data.cases.map(c=>{const p=c.participants.find(p=>p.id===id);return `<article class="accountability-case" data-accountability-case="${esc(c.id)}"><h4><a href="#/slucaj/${c.id}">${esc(c.title)}</a></h4><p><strong>Лична улога:</strong> ${esc(p?.role||'Улога није наведена')}</p><strong class="accountability-outcome">${accountabilityOutcome(c)}</strong><p>${esc(c.status?.label||'Последње стање није наведено')}</p><small>Стање у изворима: ${date(c.status?.asOf)}</small>${c.rebuttal?`<p class="accountability-reply"><strong>Одговор у предмету, ${esc(c.rebuttal.by||'аутор није наведен')}:</strong> ${esc(c.rebuttal.text)}</p>`:''}${accountabilitySources(c,p)}</article>`;}).join('')}</details></section>`;
  }
  function investigationSourceIndex(){
    const ids=new Map(),urls=new Map();
    for(const source of Array.isArray(D.sources)?D.sources:[]){
      if(typeof source?.id==='string'&&source.id.trim())ids.set(source.id,ids.has(source.id)?null:source);
      const href=typeof source?.url==='string'?safeUrl(source.url):'';
      if(href)urls.set(href,urls.has(href)?null:source);
    }
    return {ids,urls};
  }
  function investigationRefs(ids,urls=[],singleURL=null,getIndex=investigationSourceIndex){
    const found=new Map();
    let held=(ids!=null&&!Array.isArray(ids))||(urls!=null&&!Array.isArray(urls)),registry;
    const exact=()=>registry||(registry=getIndex());
    for(const sid of new Set(Array.isArray(ids)?ids:[])){
      if(typeof sid!=='string'||!sid.trim()){held=true;continue;}
      const index=exact(),source=index.ids.get(sid),href=typeof source?.url==='string'?safeUrl(source.url):'';
      if(!href||index.urls.get(href)!==source){held=true;continue;}
      found.set(href,source);
    }
    for(const value of [...(Array.isArray(urls)?urls:[]),singleURL]){
      if(value==null)continue;
      const raw=typeof value==='string'?value:value?.url,href=typeof raw==='string'?safeUrl(raw):'';
      if(!href){held=true;continue;}
      if(found.has(href))continue;
      const index=exact(),known=index.urls.get(href),qualified=known&&index.ids.get(known.id)===known;
      if(index.urls.has(href)&&!qualified)held=true;
      found.set(href,qualified?known:{url:href,publisher:new URL(href).hostname,title:'Отворите извор'});
    }
    return [...found.values()].map(source=>`<a class="timeline-source" href="${esc(safeUrl(source.url))}" target="_blank" rel="noopener noreferrer">${esc(source.publisher||'Извор')} · ${esc(source.title||'Отворите извор')} ${icon('external',10)}</a>`).join('')+
      (held?'<small class="scope-badge">Неке референце извора нису једнозначно разрешене. Изричито наведена адреса сама не потврђује идентитет извора.</small>':'');
  }
  function investigationEvidence(record,items,offset=0,getIndex=investigationSourceIndex){
    return items.map((item,index)=>`<li class="investigation-evidence" id="${esc(record.id)}-evidence-${offset+index}" data-evidence-id="${esc(item.id||'')}"><p>${esc(item.text)}</p>${item.eventDate?`<small>Догађај: ${date(item.eventDate)}</small>`:''}${investigationRefs(item.sourceIds,item.sourceURLs,item.sourceURL,getIndex)}${item.evidenceLocator?`<details><summary>Тачно место у извору</summary><p>${esc(item.evidenceLocator)}</p></details>`:''}</li>`).join('');
  }
  function investigationResponse(response,getIndex=investigationSourceIndex){
    const values=Array.isArray(response)?response:[response];
    const rows=values.map(item=>{const text=typeof item==='string'?item:item?.summary||item?.text||item?.status;return text?`<p>${esc(text)}</p>${investigationRefs(item?.sourceIds,item?.sourceURLs,item?.sourceURL,getIndex)}`:'';}).filter(Boolean);
    return rows.join('')||'<p>Поступање институција није разјашњено у овом запису.</p>';
  }
  function investigationOverview(id,scoped=false,selection=null){
    const records=(selection||(Array.isArray(D.investigations)?D.investigations:[])).filter(record=>id==null||record.entityIds?.includes(id)).filter(record=>!scoped||state.graphYear==='all'||(record.evidence||[]).some(item=>String(item.eventDate||'').startsWith(String(state.graphYear)))&&(record.evidence||[]).every(item=>item.eventDate?Number(String(item.eventDate).slice(0,4))<=Number(state.graphYear):state.graphUnknownPeriods));
    if(!records.length)return '';
    let sourceIndex;const getIndex=()=>sourceIndex||(sourceIndex=investigationSourceIndex());
    const levels={DOCUMENTED_FACT:'Документована чињеница',DOCUMENTED_ACT:'Документована радња',ALLEGATION:'Навод извора',DOCUMENTED_IRREGULARITY:'Документована неправилност',ANALYTIC_FINDING:'Аналитички налаз',SUBSTANTIATED_SUSPICION:'Истраживачка сумња',HYPOTHESIS:'Хипотеза за проверу',CONVICTED_FINAL:'Судски утврђена одговорност'};
    const mechanisms={LEGAL_VIOLATION:'Провера могуће повреде прописа',INSTITUTIONAL_CONDUCT:'Поступање институција',BENEFICIARY:'Ко има корист',CROSS_CASE:'Образац кроз више предмета'};
    const texts=items=>(Array.isArray(items)?items:typeof items==='string'?[items]:[]).map(item=>typeof item==='string'?item:item?.text||'').filter(Boolean);
    const ruleEvidence=(record,ids)=>(ids||[]).map(id=>{const evidence=(record.evidence||[]).find(item=>item.id===id);return evidence?investigationRefs(evidence.sourceIds,evidence.sourceURLs,evidence.sourceURL,getIndex):getIndex().ids.has(id)?investigationRefs([id],[],null,getIndex):'<small>Веза са наведеним доказом није разјашњена у овом запису.</small>';}).join('');
    return `<section class="investigations-overview ${scoped?'compact':''}" aria-label="Мапа јавне одговорности"><header><div class="eyebrow">МАПА ЈАВНЕ ОДГОВОРНОСТИ</div><h2>Шта налаз показује. Шта следи.</h2></header>${records.map(record=>{const evidence=(record.evidence||[]).filter(item=>item&&typeof item.text==='string');return `<article class="investigation-card" data-investigation-id="${esc(record.id)}"><span class="investigation-level" data-level="${esc(record.level)}">${record.level==='CONVICTED_FINAL'?(personOutcomes(id).some(({c})=>record.caseIds?.includes(c.id))?'Судски утврђена одговорност овог лица':'Судски исход у повезаном предмету'):levels[record.level]||'Ниво налаза није наведен'}</span><h3>${esc(record.title)}</h3><div class="finding-actors">${(record.entityIds||[]).filter(actor=>E.has(actor)).map(actor=>`<a href="${entityRoute(E.get(actor))}">${esc(E.get(actor).name)}</a>`).join('')}</div><p class="investigation-summary">${esc(record.summary||'Резиме није унет.')}</p>${record.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'<small class="investigation-review">Радни налаз: потребан је уреднички преглед извора.</small>':''}${record.mechanism?`<div class="investigation-mechanism"><strong>${record.level==='HYPOTHESIS'?'Могући механизам':'Механизам који се анализира'}</strong><p>${esc(mechanisms[record.mechanism]||record.mechanism)}</p></div>`:''}<section><h4>На чему се налаз заснива?</h4><ol class="investigation-evidence-list">${investigationEvidence(record,evidence.slice(0,3),0,getIndex)}</ol>${evidence.length>3?`<details><summary>Још доказних тачака (${evidence.length-3})</summary><ol class="investigation-evidence-list">${investigationEvidence(record,evidence.slice(3),3,getIndex)}</ol></details>`:''}${!evidence.length?'<p>Доказне тачке нису унете у овај запис.</p>':''}</section><section class="investigation-response"><h4>Шта су институције предузеле?</h4>${investigationResponse(record.institutionalResponse,getIndex)}</section>${record.ruleAnalysis?.length?`<details class="investigation-rules"><summary>Могуће неправилности и релевантна правила (${record.ruleAnalysis.length})</summary>${record.ruleAnalysis.map(rule=>`<article><h4>${esc(rule.rule)}</h4>${investigationRefs(rule.sourceIds,rule.sourceURLs,null,getIndex)}<ul>${(rule.elements||[]).map(element=>`<li><strong>${esc(element.element)}</strong><span>${({SUPPORTED:'Поткрепљено',ESTABLISHED:'Утврђено по извору',MISSING:'Није поткрепљено',NOT_ESTABLISHED:'Није утврђено',UNKNOWN:'Непознато',DISPUTED:'Оспорено',CONTRADICTED:'Оспорено извором'})[element.status]||esc(element.status||'Статус није наведен')}</span>${ruleEvidence(record,element.evidenceIds)}</li>`).join('')}</ul></article>`).join('')}</details>`:''}${record.alternativeExplanations?.length?`<details class="investigation-alternatives"><summary>Алтернативна објашњења и како их проверити</summary>${record.alternativeExplanations.map(item=>`<p><strong>${esc(item.text)}</strong></p><p>${esc(item.test||'Провера није наведена.')}</p>`).join('')}</details>`:''}${texts(record.unknowns).length?`<details><summary>Шта још није утврђено?</summary><ul>${texts(record.unknowns).map(text=>`<li>${esc(text)}</li>`).join('')}</ul></details>`:''}${texts(record.nextQuestions).length?`<section class="investigation-next"><h4>Следећа истраживачка питања</h4><ul>${texts(record.nextQuestions).slice(0,3).map(text=>`<li>${esc(text)}</li>`).join('')}</ul>${texts(record.nextQuestions).length>3?`<details><summary>Још питања</summary><ul>${texts(record.nextQuestions).slice(3).map(text=>`<li>${esc(text)}</li>`).join('')}</ul></details>`:''}</section>`:''}<details class="investigation-provenance"><summary>Повезани предмети и сви извори</summary>${(record.caseIds||[]).filter(cid=>C.has(cid)&&(!scoped||state.graphYear==='all'||scopedPersonCases(id,true).some(c=>c.id===cid))).map(cid=>`<a href="#/slucaj/${cid}">${esc(C.get(cid).title)}</a>`).join('')}${investigationRefs(record.sourceIds,record.sourceURLs,null,getIndex)}</details></article>`;}).join('')}</section>`;
  }
  function contextualRoles(id){
    const result=[];
    for(const r of D.relations){
      if((r.from!==id&&r.to!==id)||!r.sourceIds?.some(sid=>S.has(sid))||!relationInPeriod(r)||(state.graphRelation!=='all'&&relationCategory(r)!==state.graphRelation))continue;
      const other=E.get(r.from===id?r.to:r.from);if(!other)continue;
      if(r.to===id&&isRegulatorControlInquiry(r))result.push({r,title:'Захтев регулатора по извору',actor:E.get(r.from)});
      else if(r.to===id&&relationCategory(r)==='ownership')result.push({r,title:r.claimClass==='FACT'?'Власништво по извору':'Навод о власништву',actor:E.get(r.from)});
      else if(E.get(id)?.type==='person'&&['party','electoral_list','parliamentary_group'].includes(other.type)&&r.claimClass==='FACT'){
        const text=normalize(r.label+' '+r.description);if(/nije clan|nije pripad|ne pripada|ospor.*clanstv|clanstv.*ospor/.test(text))continue;
        if(!/clan|pripadnost|predlog|list|poslanick.*grup|parlamentarn.*grup|predsednik.*stran|predsednik.*sns/.test(text))continue;
        const title=other.type==='parliamentary_group'?'Посланичка група по извору':other.type==='electoral_list'?'Изборна листа по извору':/predlog|izborn.*list/.test(text)?'Предлог странке по извору':'Страначка улога по извору';
        result.push({r,title,actor:other,role:/predlog|list/.test(text)&&r.description?r.description:r.label});
      }
    }
    return result.slice(0,3).map(({r,title,actor,role})=>`<button class="power-role-badge" data-edge="${r.id}">${actor?.logo||actor?.image?`<img class="power-badge-asset" src="${esc(actor.logo||actor.image)}" alt="" loading="lazy">`:''}<small>${title}</small><strong>${esc(actor?.name)}</strong><span>${esc(role||r.label)} · ${esc(r.period||'Период није утврђен')}${relationPeriodUnknown(r)?' · ?':''}</span><small>${r.sourceIds.filter(sid=>S.has(sid)).map(sid=>esc(S.get(sid).publisher)).join(' · ')}</small></button>`).join('');
  }
  function enhanceAuditSummary(){
    const summary=window.DOSIJE_AUDIT_SUMMARY,atlas=document.querySelector('.home-atlas');if(!summary||!atlas)return;
    const statuses=summary.statusCounts||{},number=value=>Number.isFinite(value)?value:'непознато';
    atlas.insertAdjacentHTML('afterend',`<section class="audit-summary" aria-label="Препоруке Државне ревизорске институције"><div><div class="eyebrow">ДРЖАВНА РЕВИЗИЈА / ПРЕПОРУКЕ ИЗ 2024.</div><h2>Шта је урађено после ревизије?</h2><p>Пријављени статуси на дан ${date(summary.statusAsOf)} · Један објављени скуп ДРИ, са делимичном покривеношћу.</p></div><div class="audit-summary-counts">${[['all',summary.records,'записа о препорукама'],['Није поступљено по препоруци',statuses['Није поступљено по препоруци'],'са статусом „Није поступљено по препоруци“'],['Поступљено по препоруци',statuses['Поступљено по препоруци'],'са статусом „Поступљено по препоруци“']].map(([status,count,label])=>`<a href="#/revizija" data-action="audit-open" data-status="${esc(status)}"><strong>${number(count)}</strong><span>${label}</span></a>`).join('')}</div><div class="audit-summary-foot"><p>${number(summary.organizationNames)} различитих назива организација у извору. Називи нису спојени са субјектима у графу. Статус препоруке није оцена кривичне одговорности.</p><a class="text-link" href="#/revizija" data-action="audit-open" data-status="all">Претражите препоруке ДРИ ${icon('arrow',14)}</a></div></section>`);
  }
  function auditPage(){
    const cohort=typeof auditCohortView==='function'?auditCohortView(location.hash):0;
    if(cohort){
      if(cohort===1&&viewAssets.get('scene-dri-cohorts.js')==='ready'){
        const html=window.DOSIJE_DRI_COHORTS?.render?.(location.hash);if(html)return html;
      }
      return '<section><h1>Корпуси препорука ДРИ</h1><p role="status">Поређење није доступно за овај избор. Ово не значи да записа нема.</p><a href="#/revizija">Назад на регистар</a></section>';
    }
    const data=window.DOSIJE_AUDIT||{meta:{},records:[]},meta=data.meta||{},counts=new Map();
    for(const record of data.records)counts.set(record.status,(counts.get(record.status)||0)+1);
    return pageHeader('ДРЖАВНА РЕВИЗИЈА / ПРЕПОРУКЕ ИЗ 2024.','Шта је урађено по препорукама?','Претражите изворне називе организација и текст препорука. Приказујемо статус који је објавила Државна ревизорска институција.')+`<div class="audit-scope"><strong>Статуси на дан ${date(meta.statusAsOf)} · препоруке из 2024. године</strong><p>Ово је један скуп објављених препорука, са делимичном покривеношћу. Назив организације је преузет из извора и није потврђени идентификатор субјекта у графу. „Није поступљено по препоруци“ описује статус препоруке, а не утврђено кривично дело.</p>${location.hash==='#/revizija'?'<p><a class="text-link" href="#/revizija?view=korpusi">Погледај засебне корпусе препорука ДРИ</a></p>':''}</div>${auditInstitutions(data.records)}<div class="audit-toolbar"><label class="field-search">${icon('search',14)}<input id="audit-search" type="search" aria-label="Претражи организацију или препоруку" placeholder="Организација или текст препоруке" value="${esc(state.auditQuery)}" autocomplete="off"></label><label for="audit-status">Статус из извора<select id="audit-status" aria-label="Статус из извора"><option value="all" ${state.auditStatus==='all'?'selected':''}>Сви статуси (${data.records.length})</option>${[...counts].map(([status,count])=>`<option value="${esc(status)}" ${state.auditStatus===status?'selected':''}>${esc(status||'Статус није наведен')} (${count})</option>`).join('')}</select></label></div><div id="audit-results" aria-live="polite">${auditResults()}</div><section class="audit-dataset-source"><h2>Извор података.</h2><p>${esc(meta.publisher||'Државна ревизорска институција')} · ${esc(meta.resourceTitle||'Препоруке из 2024. године')}</p>${safeUrl(meta.sourceURL)?`<a class="text-link" href="${esc(safeUrl(meta.sourceURL))}" target="_blank" rel="noopener noreferrer">Изворни CSV ДРИ ${icon('external',12)}</a>`:'<p>Адреса изворног CSV-а није наведена.</p>'}<details><summary>Порекло и провера</summary><p>SHA256 извора: <code>${esc(meta.resourceSha256||'није наведен')}</code></p><p>Лиценца: ${esc(meta.license||'није наведена')}</p></details></section><a class="text-link" href="#/">Назад на живу мрежу ${icon('arrow',14)}</a>`;
  }
  function auditInstitutions(records){
    const statuses=['Није поступљено по препоруци','Делимично поступљено','Поступљено по препоруци'],groups=new Map();
    records.forEach(record=>{const name=record.organization??'';if(!groups.has(name))groups.set(name,{name,total:0,notActed:0,partial:0,completed:0});const row=groups.get(name);row.total++;if(record.status===statuses[0])row.notActed++;if(record.status===statuses[1])row.partial++;if(record.status===statuses[2])row.completed++;});
    const rows=[...groups.values()].sort((a,b)=>b.notActed-a.notActed||a.name.localeCompare(b.name,'sr'));
    const escName=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return `<section class="audit-institutions"><h2>Поређење по називу организације</h2><p>Изворни називи нису спојени са идентитетима из графа. Бројеви описују статусе препорука. Укупно укључује и друге статусе из извора. Не утврђују одговорност руководилаца. Статуси су на дан ${date((window.DOSIJE_AUDIT||{}).meta?.statusAsOf)}.</p><div class="audit-institution-list" role="table" aria-label="Број препорука по изворном називу организације"><div class="audit-institution-row audit-institution-head" role="row"><span role="columnheader">Организација</span><span role="columnheader" title="Сви статуси">Укупно</span><span role="columnheader" title="Није поступљено по препоруци">Није</span><span role="columnheader" title="Делимично поступљено">Делим.</span><span role="columnheader" title="Поступљено по препоруци">Поступ.</span></div>${rows.map(row=>`<button class="audit-institution-row${state.auditOrganization===row.name?' selected':''}" role="row" data-action="audit-organization" data-organization="${escName(row.name)}" aria-pressed="${state.auditOrganization===row.name}"><span role="cell" title="${escName(row.name||'Назив није наведен')}">${escName(row.name||'Назив није наведен')}</span><span role="cell">${row.total}</span><span role="cell">${row.notActed}</span><span role="cell">${row.partial}</span><span role="cell">${row.completed}</span></button>`).join('')}</div></section>`;
  }
  function auditResults(){
    const data=window.DOSIJE_AUDIT||{meta:{},records:[]},query=normalize(state.auditQuery),meta=data.meta||{};
    const filtered=data.records.map((record,index)=>({record,ordinal:record.id?.match(/:(\d+)$/)?.[1]||index+1})).filter(({record})=>(state.auditOrganization===null||(record.organization??'')===state.auditOrganization)&&(state.auditStatus==='all'||record.status===state.auditStatus)&&normalize((record.organization||'')+' '+(record.recommendation||'')).includes(query));
    const pages=Math.max(1,Math.ceil(filtered.length/32)),page=Math.min(state.auditPage,pages-1),shown=filtered.slice(page*32,page*32+32);
    return `${state.auditOrganization!==null?`<p class="audit-selected-org">Изабрани назив из извора: <strong>${String(state.auditOrganization||'Назив није наведен').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</strong> <button data-action="audit-clear-organization">Прикажи све организације</button></p>`:''}<p class="results-count">${filtered.length} записа у овом избору · приказ ${filtered.length?page*32+1:0} - ${Math.min((page+1)*32,filtered.length)} од ${data.records.length} записа у извозу.</p><div class="audit-records">${shown.map(({record,ordinal})=>`<article class="audit-record"><header><div><span class="eyebrow">НАЗИВ ОРГАНИЗАЦИЈЕ ИЗ ИЗВОРА</span><h2>${String(record.organization||'Назив није наведен').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</h2></div><span class="audit-status">${esc(record.status||'Статус није наведен')}</span></header><p class="audit-recommendation">${esc(record.recommendation||'Текст препоруке није наведен')}</p><p class="audit-record-meta">Статус на дан ${date(record.statusAsOf||meta.statusAsOf)} · Приоритет из извора: ${esc(record.priority||'није наведен')}</p><details><summary>Порекло и провера</summary><p>Број записа у изворном CSV-у, без заглавља: <strong>${ordinal}</strong>.</p><p>Идентификатор изворног реда: <code>${esc(record.id||'није наведен')}</code></p>${record.sourceRow?`<p>Ред у CSV-у: ${esc(record.sourceRow)}.</p>`:''}<p>SHA256 извора: <code>${esc(meta.resourceSha256||'није наведен')}</code></p>${safeUrl(meta.sourceURL)?`<a class="timeline-source" href="${esc(safeUrl(meta.sourceURL))}" target="_blank" rel="noopener noreferrer">Изворни CSV ДРИ ${icon('external',12)}</a>`:'<p>Адреса извора није наведена.</p>'}</details></article>`).join('')||empty('Нема препорука за овај избор.','Промените појам претраге или статус.')}<div class="live-pagination audit-pagination"><button data-action="audit-prev" ${page===0?'disabled':''}>Претходне препоруке</button><span>Страна ${page+1} / ${pages}</span><button data-action="audit-next" ${page===pages-1?'disabled':''}>Следеће препоруке ${icon('arrow',12)}</button></div></div>`;
  }
  function refreshAuditResults(){
    const target=document.getElementById('audit-results');if(!target)return;target.innerHTML=auditResults();localize(target);
  }
  let peopleParty='',peopleActor='',peopleActorQuery='',peopleIndexCache=null;
  function peopleIndex(){
    if(!window.DOSIJE_PEOPLE_FILTER)return null;
    const key=[D.meta?.revision,D.registryGraph?.revision,D.entities.length,D.relations.length,D.sources.length].join(':');
    if(!peopleIndexCache||peopleIndexCache.key!==key)peopleIndexCache={key,model:window.DOSIJE_PEOPLE_FILTER.create(D,normalize)};
    return peopleIndexCache.model;
  }
  function directoryShell(title,description,controls,results){return `<section class="directory-shell"><div class="directory-shell-body"><div class="directory-shell-intro"><div><span class="directory-shell-kicker">ИСТРАЖИ БАЗУ</span><h1>${title}</h1><p>${description}</p></div></div>${controls?`<div class="directory-controls">${controls}</div>`:''}<div id="directory-results">${results}</div></div></section>`;}
  function peoplePage() {
    const roles=D.registryGraph?.roleCategories||[];
    const options=[['all','Све особе'],['politics','Политика'],['business','Пословни људи'],['whistleblower','Узбуњивачи'],...roles.map(r=>['role:'+r.id,r.label]),['role:unknown','Функција није разврстана'],...roles.map(r=>['income:'+r.id,'Назив у пријави прихода: '+r.label]),['income:unknown','Назив у пријави прихода није разврстан']];
    const model=peopleIndex(), parties=model?.parties||[], actors=model?.actorOptions(peopleActorQuery,30)||[];
    const selected=peopleActor&&E.get(peopleActor);if(selected&&!actors.some(a=>a.id===selected.id))actors.unshift(selected);
    const controls=`<div class="directory-control"><span>Име или функција</span>${directorySearch('Унеси име или функцију')}</div><label class="directory-control"><span>Врста функције</span><select id="directory-category">${options.map(([id,label])=>`<option value="${esc(id)}" ${state.personFilter===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label class="directory-control"><span>Страначка улога према извору</span><select id="directory-party"><option value="">Све странке</option>${parties.map(p=>`<option value="${esc(p.id)}" ${peopleParty===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><div class="directory-control"><label for="directory-related-query">Повезан са ким?</label><input id="directory-related-query" type="search" value="${esc(peopleActorQuery)}" placeholder="Унеси име актера"><select id="directory-related" aria-label="Изабери тачан повезани субјект"><option value="">Сви актери</option>${actors.map(a=>`<option value="${esc(a.id)}" ${peopleActor===a.id?'selected':''}>${esc(a.name)} · ${esc(kindName(a.type))} · ${esc(a.id)}</option>`).join('')}</select></div>`;
    return directoryShell('Људи и њихове везе','Потражи особу, изабери функцију или истражи изворно забележен однос.',controls,peopleResults()+`<details class="scene-archive"><summary>Функције по датуму и органу именовања</summary><div id="office-explorer"></div></details>`);
  }
  function registryOverview(){
    const profiles=D.entities.filter(e=>e.type==='person'&&e.registrySummary),withReports=profiles.filter(e=>e.registrySummary.latestReport),roles=D.registryGraph?.roleCategories||[];
    const propertyTotal=withReports.reduce((n,e)=>n+(e.registrySummary.latestReport.propertyCount||0),0);
    const mostProperties=[...withReports].sort((a,b)=>b.registrySummary.latestReport.propertyCount-a.registrySummary.latestReport.propertyCount).slice(0,12);
    const manyRoles=[...profiles].filter(e=>e.registrySummary.functionCount>1).sort((a,b)=>b.registrySummary.functionCount-a.registrySummary.functionCount).slice(0,12);
    const rows=(items,metric)=>items.map(e=>`<article class="asset-report"><a href="${entityRoute(e)}"><strong>${esc(e.name)}</strong></a><p>${esc(metric(e))}</p><small>${esc(e.role)}</small></article>`).join('');
    return `<section class="asset-declarations"><div class="eyebrow">ЦЕО ПРЕУЗЕТИ РЕГИСТАР У ГЛАВНОЈ БАЗИ</div><h2>${profiles.length} регистарских профила.</h2><p>${withReports.length} профила има прочитану историју пријава. ${propertyTotal} наведених непокретности у последњем приказу по профилу. Исту имовину не сабирамо кроз узастопне пријаве; засебни профили и сувласници могу приказивати исту непокретност.</p><div class="filters">${roles.map(r=>`<button data-action="open-role-category" data-value="role:${r.id}">${esc(r.label)} · ${profiles.filter(e=>(e.roleCategories||[]).includes(r.id)).length}</button>`).join('')}</div><p><a href="#/ljudi">Сви актери по функцији</a> · <a href="#/subjekti">Све организације по врсти</a> · <a href="#/registar-imovine">Цео индекс извора и стање увоза</a> · <a href="#/imovina/poredjenje">Поређење два профила</a></p><details><summary>Највише наведених непокретности у преузетом узорку</summary><p>Број из последње пријаве, без процене тржишне вредности или порекла. Различити датуми пријава нису једновремено стање.</p>${rows(mostProperties,e=>e.registrySummary.latestReport.propertyCount+' непокретности · пријава '+date(e.registrySummary.latestReport.filedAt))}</details><details><summary>Највише евидентираних функција у преузетом узорку</summary><p>Укупан број записа кроз време, не број истовремених функција. Периоди се виде на профилу.</p>${rows(manyRoles,e=>e.registrySummary.functionCount+' записа о функцијама')}</details><p>Категорије су изведене из текста функције. Странка се не изводи из органа именовања, прихода или места рада. Увоз није завршен и овај узорак није репрезентативан попис Србије.</p></section>`;
  }
  let directoryPageNumber=0;
  let chronologyPageNumber=0;
  function matchesPersonCategory(e,filter){return filter==='all'||(filter==='role:unknown'?e.registryRecord&&!(e.roleCategories||[]).length:filter.startsWith('role:')?(e.roleCategories||[]).includes(filter.slice(5)):filter==='income:unknown'?e.registryRecord&&!(e.registrySummary?.incomeRoles?.categories||[]).length:filter.startsWith('income:')?(e.registrySummary?.incomeRoles?.categories||[]).includes(filter.slice(7)):e.category===filter);}
  function directorySlice(list,size=60){const pages=Math.max(1,Math.ceil(list.length/size));directoryPageNumber=Math.min(directoryPageNumber,pages-1);return list.slice(directoryPageNumber*size,(directoryPageNumber+1)*size);}
  // The small first page knows how many records the whole list has; any filter loads the list itself.
  let wholeListTotals=null;
  const directoryTotal=(list,kind)=>{
    if(routeSlice?.light==='directory')wholeListTotals=routeSlice.totals;
    // The register joins a moment after the graph: until then an unfiltered list keeps the total the reader already saw.
    const whole=wholeListTotals&&!wholeRegistryPayload&&(routeSlice||!state.query&&(kind==='people'?state.personFilter==='all'&&!peopleParty&&!peopleActor:state.entityFilter==='all'&&state.organizationFacet==='all'));
    return whole?wholeListTotals[kind]:list.length;
  };
  function directoryPagination(total,size=60){const pages=Math.max(1,Math.ceil(total/size));return `<div class="live-pagination directory-pagination"><button data-action="directory-prev" ${directoryPageNumber===0?'disabled':''}>Претходна страна</button><span>Страна ${directoryPageNumber+1} / ${pages} · ${total} записа</span><button data-action="directory-next" ${directoryPageNumber>=pages-1?'disabled':''}>Следећа страна</button></div>`;}
  function directoryScene(list,kind,filter){
    const slice=directorySlice(list,18), ids=new Set(slice.map(e=>e.id));
    if(!window.DOSIJE_DIRECTORY_SCENE)return `<p class="scope-badge">Нови приказ није учитан. Приказујемо основни списак.</p><div class="people-grid directory-grid">${slice.map(e=>kind==='people'?personCard(e):`<a class="entity-card" href="${entityRoute(e)}"><h3>${esc(e.name)}</h3><p>${esc(e.role)}</p></a>`).join('')}</div>`;
    const related=new Map(slice.map(e=>[e.id,[]])), caseCounts=new Map();
    for(const r of D.relations){if(ids.has(r.from))related.get(r.from).push(r);if(r.to!==r.from&&ids.has(r.to))related.get(r.to).push(r);}
    for(const c of D.cases)for(const p of c.participants||[])if(ids.has(p.id))caseCounts.set(p.id,(caseCounts.get(p.id)||0)+1);
    const categories=new Map((D.registryGraph?.roleCategories||[]).map(r=>[r.id,r.label]));
    const labels={all:'Све категорије',politics:'Политика',business:'Пословни људи',whistleblower:'Узбуњивачи',company:'Компаније',institution:'Институције',party:'Странке',media:'Медијски сектор',electoral_list:'Изборне листе',parliamentary_group:'Посланичке групе',platform:'Платформе',organization:'Организације за разврставање','role:unknown':'Функција није разврстана'};
    const selected=labels[filter]||categories.get(filter.replace(/^role:/,''))||'Изабрана категорија';
    const model=kind==='people'?peopleIndex():null;
    const items=slice.map(e=>{const party=model&&peopleParty?model.partyTies(peopleParty,e.id):[];
      const selected=model&&peopleActor?model.actorRelations(peopleActor,e.id):[];
      const chosen=[...party.map(t=>t.relation),...selected];const unique=[...new Map(chosen.map(r=>[r.id,r])).values()];
      const visible=unique.length?unique:related.get(e.id).slice(0,4);
      const sourceSelection=profileSourceSelection(e);
      return {id:e.id,name:e.name,href:entityRoute(e),type:e.type,typeLabel:kindName(e.type),role:typeof e.sourceEntityId==='string'&&(e.id==='mp-'+e.sourceEntityId||(['dragan-djilas:700','milos-jovanovic:585','marinika-tepic:848'].includes(e.id+':'+e.sourceEntityId)&&Array.isArray(e.sourceIds)&&e.sourceIds.includes('s-224fbc00e')))&&e.role==='народни посланик у 14. сазиву'?'Народни посланик у 14. сазиву према извору; тренутни статус није потврђен':e.role==='народни посланик у актуелном сазиву'?'Народни посланик према извору; период није наведен':e.role,
      image:e.image||e.logo,roles:(e.roleCategories||[]).map(id=>categories.get(id)).filter(Boolean),incomeRoles:e.registrySummary?.incomeRoles,
      relationCount:related.get(e.id).length,caseCount:caseCounts.get(e.id)||0,sourceCount:sourceSelection.ids.length,sourceCountUnresolved:!!sourceSelection.notice,
      relations:visible.slice(0,4).map(r=>`${E.get(r.from)?.name||'Непознат субјект'} → ${E.get(r.to)?.name||'Непознат субјект'}: ${r.label||'однос без описа'} · ${r.period||'период није наведен'} · ${r.claimClass==='HYPOTHESIS'?'хипотеза за проверу':r.claimClass==='INFERENCE'?'закључак за проверу':r.claimClass==='DISPUTED'?'оспорено':r.kind==='attributed'||r.claimClass==='ALLEGATION'?'приписани навод':'према извору'}`),
      evidence:unique.flatMap(r=>profileSourceSelection({sourceIds:r.sourceIds}).ids.map(id=>S.get(id))).filter(Boolean).slice(0,3).map(s=>({title:s.publisher||s.title||'Извор',url:s.url})),evidenceUnresolved:unique.some(r=>!!profileSourceSelection({sourceIds:r.sourceIds}).notice)};});
    return window.DOSIJE_DIRECTORY_SCENE.render({kind,items,total:directoryTotal(list,kind==='people'?'people':'organizations'),page:directoryPageNumber,pageSize:18,query:state.query,filter:selected});
  }
  function peopleResults() {
    const model=peopleIndex();
    const list=model?model.search({query:state.query,partyId:peopleParty,actorId:peopleActor,category:state.personFilter},matchesPersonCategory):D.entities.filter(e=>e.type==='person' && matchesPersonCategory(e,state.personFilter) && normalize(e.name+' '+e.role+' '+(e.registrySearchText||'')).includes(normalize(state.query)));
    return `<div class="directory-results-bar"><strong>${directoryTotal(list,'people').toLocaleString('sr-RS')} особа у избору</strong><span>Имењаци су одвојени.</span></div><p class="scope-badge">Страначки филтер обухвата само чланства и страначке функције које су већ описане у изворима; списак није потпун и не потврђује садашњу припадност. Веза може бити сарадња, изјава или спор; отвори је за опис и извор.</p>${directoryScene(list,'people',state.personFilter)}${directoryPagination(directoryTotal(list,'people'),18)}`;
  }
  // ДОПРИНЕСИ (P2): права страница тока прилога: избор врсте, форма са контекстом, преглед, јаван GitHub образац.
  // Отворена питања су део доприноса: картице из истраживачког извоза воде директно у форму са попуњеним контекстом.
  const clipText=(text,max)=>{const value=String(text||'');return value.length>max?value.slice(0,max-1)+'…':value;};
  function contributionQuestionSignals(){
    return (window.DOSIJE_SIGNALS?.signals||[]).filter(s=>s&&s.id&&s.label&&Array.isArray(s.requiredEvidence)&&s.requiredEvidence.length);
  }
  function doprinesiQuestionsHTML(){
    const all=contributionQuestionSignals(),limit=Math.min(24,Math.max(6,Number(state.contributeQuestions)||6)),shown=all.slice(0,limit);
    if(!shown.length)return `<p class="scope-badge">Отворена питања из истраживачког извоза још нису учитана; у међувремену их погледајте на истраживачком столу.</p>`;
    const cards=shown.map(s=>{
      const payload=JSON.stringify({id:s.id,label:s.label,why:s.why||'',requiredEvidence:s.requiredEvidence||[],subjects:s.subjects||[],evidenceRefs:s.evidenceRefs||[]},null,2);
      return `<article class="doprinesi-question" data-signal="${esc(s.id)}"><h4>${esc(s.label)}</h4><p class="why">${esc(clipText(s.why,220))}</p><p class="required"><strong>Доказ који недостаје:</strong> ${esc(clipText((s.requiredEvidence||[]).join(' '),280))}</p>${(s.subjects||[]).length?`<p class="tiny">СУБЈЕКТИ: ${(s.subjects||[]).map(id=>E.has(id)?esc(E.get(id).name):esc(id)).join(' · ')}</p>`:''}<button class="text-link contribute-question" data-action="contribute" data-kind="pitanje" data-signal="${esc(s.id)}">Имам извор за ово питање ${icon('plus',12)}</button><details class="contribute-machine"><summary>Структурни облик за машине</summary><pre><code>${esc(payload)}</code></pre><small>Овај облик иде и уз GitHub прилог, да одговор остане повезан са питањем.</small></details></article>`;
    }).join('');
    return `<div class="doprinesi-questions-grid">${cards}</div><div class="doprinesi-questions-more">${shown.length<all.length&&shown.length<24?`<button class="button secondary" data-action="contribute-questions-more">Прикажи још питања ${icon('plus',12)}</button>`:''}<a class="text-link" href="#/istrazivanje">Остала питања на истраживачком столу ${icon('arrow',12)}</a><span class="tiny">${all.length} ПИТАЊА СА ТРАЖЕНИМ ДОКАЗОМ У ИЗВОЗУ</span></div>`;
  }
  function doprinesiPage(){
    const cards=[
      ['izvor','Пошаљи извор','Имате чланак, документ, решење или извештај који нешто додаје, мења или оповргава? Форма тражи URL, кратко објашњење, одломак и датум ако је познат.','novi-izvor.md'],
      ['pitanje','Одговори на питање','Неко отворено питање има одговор у документу који сте читали? Дугме „Имам извор“ на картици питања отвара форму са попуњеним питањем и траженим доказом.','odgovor-na-pitanje.md'],
      ['ispravka','Пријави грешку','Нетачан податак, погрешна веза, застарели исход или проблем у приказу? Пријава се отвара са контекстом записа на ком сте приметили грешку.','ispravka.md']
    ].map(([kind,title,text,template],i)=>`<article class="doprinesi-card"><div class="doprinesi-no">0${i+1}</div><h3>${title}</h3><p>${text}</p><div class="doprinesi-actions"><button class="button" data-action="contribute" data-kind="${kind}">${icon('plus',12)} Отвори форму на сајту</button><a class="text-link" href="${GITHUB_NEW_ISSUE}?template=${template}" target="_blank" rel="noopener noreferrer">или одмах отвори празан GitHub образац ${icon('external',11)}</a></div></article>`).join('')
      +`<article class="doprinesi-card"><div class="doprinesi-no">04</div><h3>Пошаљи одговор органа</h3><p>Орган је одговорио на ваш захтев за информације? Нацрт пријаве садржи предмет, орган и датуме. Личне податке уклоните пре слања.</p><div class="doprinesi-actions"><a class="button" href="trazi.html#moji">Моји захтеви</a><a class="text-link" href="${GITHUB_NEW_ISSUE}?template=odgovor-na-zahtev.md" target="_blank" rel="noopener noreferrer">или одмах отвори празан GitHub образац ${icon('external',11)}</a></div></article>`;
    return pageHeader('ДОПРИНОС / ЈАВНИ ТОК','Реч по извор, исправка по доказу.','Свака допуна остаје јавна и везана за извор. Демант, противдоказ, каснији исход или исправка идентитета су подједнако добродошли као нови податак. Присуство у бази не означава кривицу.')+`<div class="doprinesi-grid">${cards}</div><section class="doprinesi-questions"><div class="section-heading"><h2>Одговори на питање: шта истраживање тражи.</h2><span class="tiny">ОТВОРЕНА ПИТАЊА ИЗ ИСТРАЖИВАЧКОГ ИЗВОЗА</span></div>${doprinesiQuestionsHTML()}<p class="scope-badge">Питања настају анализом унетог графа и нису навод о кривици. Свако питање носи и структурни облик за машине, који уз ваш одговор остаје повезив са питањем.</p></section><section class="doprinesi-notes"><h3>Како ток ради</h3><p>Форма се попуњава на сајту. Ако сте је отворили са профила особе, везе, предмета или картице питања, контекст је већ уписан и закључан. Прилог прво прегледате у читком облику; дугме „Отвори GitHub образац“ отвара празан јавни образац у новом језичку. Прилог можете копирати и сами налепити у образац или преузети као .txt. Обрасце покреће GitHub, па је за објаву потребан налог на GitHubу.</p><p>Отварање обрасца не шаље прилог. Он постаје јаван тек када га сами пренесете и објавите на GitHub-у; објава не значи да је прихваћен. Белешку за себе можете сачувати локално кроз „Додај извор“; она остаје на вашем уређају и не шаље се никоме док је сами не пренесете.</p><div class="doprinesi-links"><a class="button secondary" data-action="add">Сачувај белешку локално ${icon('bookmark',13)}</a><a class="button secondary" href="#/pravno">Правна напомена</a></div></section><section class="doprinesi-dev"><div class="eyebrow">ПРОГРАМЕРИ И ИСТРАЖИВАЧИ</div><h3>Алгоритми, конектори и подаци.</h3><p>Предлог детерминистичког детектора, конектора отворених података или исправка кода имају посебан опис у упутству за допринос; тај пут не пролази кроз форму за изворе.</p><div class="doprinesi-links"><a class="button secondary" href="https://github.com/Vuk97/dosije/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener noreferrer">Упутство за допринос ${icon('external',12)}</a></div></section>`;
  }
  // СЛИКОВИЦА (P1): прва прича из постојеће хронологије првог случаја; користи само постојећа поља, без новог садржаја.
  function storySentenceSplit(text){
    return String(text||'').split(/(?<=[.!?])\s+(?=[А-ШA-ZЂЈЉЊЋЏ„«"])/).filter(Boolean);
  }
  // Актер догађаја је само изричито повезани ID, не погодак презимена у тексту.
  function storySceneActors(c,ev){
    const participants=new Set(c.participants.map(p=>p.id));
    return (Array.isArray(ev.actorIds)?ev.actorIds:[]).filter(id=>participants.has(id)).map(id=>E.get(id)).filter(Boolean);
  }
  function storyCardHTML(){
    const c=D.cases[0];
    if(!c||!Array.isArray(c.events)||c.events.length<5)return '';
    const shown=c.events.slice(0,7);
    const scenes=shown.map(ev=>{
      const sentences=storySentenceSplit(ev.text);
      return {date:ev.date,kind:ev.eventKind==='institution'?'ПОСТУПАЊЕ ИНСТИТУЦИЈЕ':String(ev.text||'').includes('граница претраге')?'ГРАНИЦА ПРЕТРАГЕ':'ЗАПИС ПРЕМА ИЗВОРУ',message:ev.title||sentences[0]||'Запис хронологије',body:sentences.length>1?sentences.slice(1).join(' '):'',actors:storySceneActors(c,ev),sources:(ev.sourceIds||[]).filter(sid=>S.has(sid))};
    });
    const strip=(()=>{const W=720,x=i=>36+i*(W-72)/Math.max(1,scenes.length-1);return `<svg class="story-strip" viewBox="0 0 ${W} 46" aria-hidden="true" focusable="false"><line x1="18" y1="23" x2="${W-18}" y2="23" stroke="var(--line)" stroke-width="2"/>${scenes.map((s,i)=>`<circle cx="${x(i)}" cy="23" r="11" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.5"/><text x="${x(i)}" y="27" text-anchor="middle" style="font:600 10px var(--sans)" fill="var(--ink)">${i+1}</text>`).join('')}</svg>`;})();
    return `<section class="story-card" aria-label="Сликовица: прва прича"><header class="story-head"><div><div class="eyebrow">ПРИЧЕ / СЛИКОВИЦА 01</div><h2>${esc(c.title)}</h2><p>${esc(c.subtitle)}</p></div><div class="story-head-side">${badge(c)}<a class="text-link" href="#/slucaj/${esc(c.id)}">Цео досије предмета ${icon('arrow',13)}</a></div></header>${strip}<ol class="story-scenes">${scenes.map((s,i)=>`<li class="story-scene"><div class="story-scene-top"><span class="story-scene-no" aria-hidden="true">${i+1}</span><span class="story-scene-date">${date(s.date)}</span><span class="story-scene-kind">${s.kind}</span></div><h3>${esc(s.message)}</h3>${s.body?`<p>${esc(s.body)}</p>`:''}${s.actors.length?`<div class="story-actors"><span class="tiny">АКТЕРИ СЦЕНЕ</span>${s.actors.map(e=>`<a class="story-actor" href="${entityRoute(e)}" title="${esc(e.role||'')}">${esc(e.name)}</a>`).join('')}</div>`:'<p class="tiny">Имена учесника предмета нису наведена у тексту ове сцене.</p>'}<div class="story-sources">${s.sources.map(sid=>`<a class="timeline-source" href="${esc(safeUrl(S.get(sid).url))}" target="_blank" rel="noopener noreferrer">${esc(S.get(sid).publisher)} · ${date(S.get(sid).publishedAt)} ${icon('external',10)}</a>`).join('')}</div></li>`).join('')}</ol><p class="power-period-note">Сцене користе само постојеће записе хронологије предмета (${scenes.length} од ${c.events.length} догађаја); пун списак догађаја остаје у досијеу предмета. Саопштења институција остају наводи; непознат исход остаје непознат.</p></section>`;
  }
  function casesPage() {
    const labels={investigation:'Истраге и суђења',reporting:'Наводи и истраживања',finding:'Налази',sanction:'Санкције',judgment:'Пресуде по изворима',acquittal:'Ослобађања',overturned:'Укинуте одлуке',electoral:'Изборна документа',integration:'Допуне предмета',reported:'Пријаве у извештајима',dismissed:'Обустављени поступци'};
    const options=[['all','Сви предмети'],['unknown','Непотврђени исходи'],...(window.DOSIJE_CASE_STEPS_DATA?[['older-step','Последњи документовани корак старији од 12 месеци']]:[]),...[...new Set(D.cases.map(c=>c.status.kind))].map(k=>[k,labels[k]||k])];
    const controls=`<div class="directory-control"><span>Назив предмета</span>${directorySearch('Претражи предмет')}</div><label class="directory-control"><span>Врста записа</span><select id="directory-case-category">${options.map(([id,label])=>`<option value="${esc(id)}" ${state.caseFilter===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`;
    return directoryShell('Предмети и приче','Истражи наводе, поступање институција и исходе са датумима и изворима.',controls,casesResults())+`<details class="scene-archive"><summary>Отвори причу: Нови Сад и јавни новац</summary>${storyCardHTML()}</details>`;
  }
  function casesResults() {
    const q=normalizeSearch(state.query);
    const list=D.cases.filter(c=>(state.caseFilter==='all'||(state.caseFilter==='older-step'?window.DOSIJE_CASE_STEPS_DATA?.cases?.[c.id]?.status==='OLDER':state.caseFilter==='unknown'?c.legalOutcome==='UNKNOWN':c.status.kind===state.caseFilter))&&(!q||normalizeSearch(c.title+' '+c.category+' '+c.subtitle).includes(q)));
    const pages=Math.max(1,Math.ceil(list.length/12));directoryPageNumber=Math.min(directoryPageNumber,pages-1);
    const slice=list.slice(directoryPageNumber*12,(directoryPageNumber+1)*12);
    const body=window.DOSIJE_CASES_SCENE?window.DOSIJE_CASES_SCENE.render({items:slice}):`<div class="cases-list">${slice.map(caseRow).join('')}</div>`;
    return `<div class="results-count">${list.length} предмета у избору · страна ${directoryPageNumber+1} од ${pages}.</div>${body}<div class="live-pagination"><button data-action="directory-prev" ${directoryPageNumber===0?'disabled':''}>Претходна страна</button><span>Страна ${directoryPageNumber+1} / ${pages}</span><button data-action="directory-next" ${directoryPageNumber>=pages-1?'disabled':''}>Следећа страна</button></div>`;
  }
  function entityPageList() {
    const types=[['all','Сви субјекти'],['company','Компаније'],['institution','Институције'],['party','Странке'],['media','Медијски сектор'],['electoral_list','Изборне листе'],['parliamentary_group','Посланичке групе'],['platform','Платформе'],['organization','Организације за разврставање']];
    const facets=D.registryGraph?.organizationCategoryLabels||[],classificationAvailable=D.registryGraph?.organizationClassificationAvailable===true,facetCounts=new Map(facets.map(item=>[item.id,0]));let unclassified=0;
    if(classificationAvailable)for(const entity of D.entities){if(!['institution','organization'].includes(entity.type))continue;const categories=entity.organizationCategories||[];if(!categories.length)unclassified++;for(const id of categories)if(facetCounts.has(id))facetCounts.set(id,facetCounts.get(id)+1);}
    if(routeSlice?.light==='directory'){for(const [id,count] of Object.entries(routeSlice.totals.facets||{}))facetCounts.set(id,count);unclassified=routeSlice.totals.unclassified||0;}
    const facetOptions=classificationAvailable?[['all','Све улоге установа'],...facets.map(item=>[item.id,`${item.label} · траг у називу (${facetCounts.get(item.id)||0})`]),['unclassified',`Улога није разврстана (${unclassified})`]]:[['all','Разврставање није доступно']];
    const controls=`<div class="directory-control"><span>Назив</span>${directorySearch('Претражи фирму или институцију')}</div><label class="directory-control"><span>Врста организације</span><select id="directory-entity-category">${types.map(([id,label])=>`<option value="${esc(id)}" ${state.entityFilter===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label><label class="directory-control"><span>Улога установе</span><select id="directory-organization-facet">${facetOptions.map(([id,label])=>`<option value="${esc(id)}" ${state.organizationFacet===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`;
    return directoryShell('Организације и институције','Фирме, установе, странке и медији имају засебне идентитете.',controls,entityResults());
  }
  function matchesEntityType(e,filter){return filter==='all'||(filter==='media'?e.type==='media'||(D.mediaActors||[]).some(m=>m.id===e.id):e.type===filter);}
  function entityResults() {
    const classificationAvailable=D.registryGraph?.organizationClassificationAvailable===true,selectedFacet=classificationAvailable?state.organizationFacet:'all';
    const q=normalizeSearch(state.query);
    const list=D.entities.filter(e=>e.type!=='person'&&matchesEntityType(e,state.entityFilter)&&(selectedFacet==='all'||(selectedFacet==='unclassified'?['institution','organization'].includes(e.type)&&!(e.organizationCategories||[]).length:(e.organizationCategories||[]).includes(selectedFacet)))&&(!q||normalizeSearch(e.name).includes(q)));
    const notice=classificationAvailable?'Улога установе је траг из назива у регистарском запису. То није независна провера делатности. Непрепознат назив остаје неразврстан.':'Тематско разврставање није доступно у овом издању. Приказују се сви субјекти без тог филтера.';
    return `<div class="directory-results-bar"><strong>${directoryTotal(list,'organizations').toLocaleString('sr-RS')} организација у избору</strong></div><p class="scope-badge">${notice}</p>${directoryScene(list,'entities',state.entityFilter)}${directoryPagination(directoryTotal(list,'organizations'),18)}`;
  }
  function timelineEvents(events, showCase=false) {
    return `<div class="timeline">${events.map(ev=>{const resolution=profileSourceSelection({sourceIds:ev.sourceIds});return `<article class="timeline-event"><div class="timeline-date">${date(ev.date)}${ev.endDate?`<br>до ${date(ev.endDate)}`:''}</div><div>${showCase?`<a class="event-case" href="#/slucaj/${ev.caseId}">${esc(C.get(ev.caseId).title)}</a>`:''}${ev.title?`<h3>${esc(ev.title)}</h3>`:''}<p>${esc(ev.text)}</p>${ev.dateNote?`<p class="tiny">${esc(ev.dateNote)}</p>`:''}${resolution.ids.map(id=>{const s=S.get(id);return `<a class="timeline-source" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${icon('file',11)} ${esc(s.publisher)} · ${date(s.publishedAt)} ${icon('external',10)}</a>`}).join('<br>')}${resolution.notice}</div></article>`;}).join('')}</div>`;
  }
  function relationshipRows(id) {
    return relationsFor(id).map(r=>{const other=E.get(r.from===id?r.to:r.from);return `<article class="relation-row"><div class="relation-symbol">${icon(other.type==='person'?'people':'building',17)}</div><div><small>${r.kind==='attributed'?'Навод извора':'Документована улога'} · ${esc(r.period)}</small><h3><a href="${entityRoute(other)}">${esc(other.name)} ${icon('arrow',15)}</a></h3><p>${esc(r.label)}. ${esc(r.description===r.label?'':r.description)}</p>${r.sourceIds.map(sid=>`<a class="timeline-source" href="${esc(S.get(sid).url)}" target="_blank" rel="noopener noreferrer">${esc(S.get(sid).publisher)} ${icon('external',10)}</a>`).join(' ')}</div></article>`}).join('') || `<p class="scope-badge">У овом пилоту нису унети засебни односи за овај субјект.</p>`;
  }
  /* ═══ КАРТА КАРАКТЕРА (игрични приказ профила) ═══════════════════════════
     Приказ је нов; семантика података није промењена: свака вредност остаје везана
     за извор и слој истине. Слојеви: ЗВАНИЧНИ ПОДАТАК (регистар, пресуда, документ),
     ИЗВОРНО (новински налаз са извором), ПРОЦЕНА (приписани навод, није чињеница). */
  const LAYER_META={zvanicno:{label:'ЗВАНИЧНИ ПОДАТАК',note:'регистар, пресуда или институционални документ'},izvorno:{label:'ИЗВОРНО',note:'новински налаз са наведеним извором'},procena:{label:'ПРОЦЕНА',note:'приписани навод или тумачење; није утврђена чињеница'}};
  function relationLayer(r){
    if(r.kind==='attributed'||['ALLEGATION','DISPUTED','INFERENCE','HYPOTHESIS'].includes(r.claimClass))return 'procena';
    const sources=Array.isArray(D.sources)?D.sources:[];
    return (Array.isArray(r.sourceIds)?r.sourceIds:[]).some(sid=>{
      if(typeof sid!=='string'||!sid)return false;
      const matches=sources.filter(source=>source?.id===sid);
      if(matches.length!==1)return false;
      const source=matches[0];
      return source.kind==='document'&&typeof source.url==='string'&&!!source.url&&sources.filter(item=>item?.url===source.url).length===1;
    })?'zvanicno':'izvorno';
  }
  const layerBadge=layer=>LAYER_META[layer]?`<span class="glayer ${layer}">${LAYER_META[layer].label}</span>`:'';
  const zaAnalizu=reason=>`<span class="gza" title="${esc(reason)}">${icon('chevron',11)} ЗА АНАЛИЗУ<span class="gza-tip">${esc(reason)}</span></span>`;
  const layerLegend=()=>`<div class="gcard-legend" role="list" aria-label="Слојеви истине у карти">${Object.entries(LAYER_META).map(([k,m])=>`<span role="listitem"><i class="glayer-dot ${k}" aria-hidden="true"></i><strong>${m.label}</strong><small>${m.note}</small></span>`).join('')}</div><p class="gcard-note">Траке и чипови сабијају приказ; пун опис сваке вредности, са изворима, остаје у доњим секцијама. Присуство у мрежи није кривица.</p>`;
  // Веза са странком је запис са периодом, не претпоставка садашњег чланства.
  function profileFaction(e){
    if(e.type!=='person')return null;
    const year=r=>{const ys=(String(r.period||'').match(/\d{4}/g)||[]).map(Number);return ys.length?Math.max(...ys):0;};
    const rels=relationsFor(e.id).filter(r=>r.from===e.id&&E.get(r.to)?.type==='party'&&r.kind!=='attributed');
    if(!rels.length)return null;
    const best=rels.sort((a,b)=>year(b)-year(a)||String(a.id).localeCompare(String(b.id)))[0];
    return {party:E.get(best.to),relation:best};
  }
  const FACTION_COLORS=['var(--red)','var(--green)','var(--ink)','var(--muted)'];
  const factionColor=id=>FACTION_COLORS[[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%FACTION_COLORS.length];
  // Правни ниво: најтежи статус по предметима, само по унетим подацима.
  function legalLevel(e){
    const cases=caseLinks(e.id);
    const convictions=e.type==='person'?personOutcomes(e.id):[];
    const acquittals=e.type==='person'?cases.filter(c=>{const p=c.participants.find(p=>p.id===e.id);return p?.judgmentSourceIds?.some(sid=>S.has(sid))&&(p.legalStatus==='ACQUITTED_FINAL'||/prav[n]?osnaz\w*.{0,30}oslobodj/.test(normalize(p.legalStatus||'')));}):[];
    const navodi=relationsFor(e.id).filter(r=>r.kind==='attributed'||r.claimClass==='ALLEGATION'||r.claimClass==='DISPUTED');
    const convictionIds=new Set(convictions.map(({c})=>c.id));
    const active=cases.filter(c=>!convictionIds.has(c.id)&&!['reporting','finding'].includes(c.status.kind));
    if(convictions.length)return {level:'osudjen',cls:'alert',ic:'scale',text:`правноснажна осуда · ${convictions.length} предмета`,convictions,cases,acquittals,navodi,active};
    if(active.length)return {level:'postupak',cls:'case',ic:'file',text:`помиње се у ${active.length} предмета; улоге су засебне`,convictions,cases,acquittals,navodi,active};
    if(navodi.length)return {level:'navodi',cls:'warn',ic:'warning',text:`под наводима извора · ${navodi.length} навода`,convictions,cases,acquittals,navodi,active};
    if(cases.length)return {level:'pominjanje',cls:'case',ic:'file',text:`помиње се у предметима · ${cases.length}`,convictions,cases,acquittals,navodi,active};
    return {level:'bez',cls:'ok',ic:'check',text:'без предмета у бази',convictions,cases,acquittals,navodi,active};
  }
  // HUD статусна трака: фракција | статус | предмети | имовина | мрежа; сваки сегмент икона + текст.
  function ghudHTML(e){
    const rel=relationsFor(e.id),cases=caseLinks(e.id);
    const legal=e.type==='person'?legalLevel(e):null;
    const actors=new Set(rel.map(r=>r.from===e.id?r.to:r.from).filter(id=>E.has(id)));
    const reports=e.registrySummary?.reportCount||(D.assetDeclarations?.profiles||[]).find(p=>p.entityId===e.id)?.reports?.length||0;
    const members=e.type==='party'?rel.filter(r=>r.to===e.id&&E.get(r.from)?.type==='person').length:0;
    const faction=e.type==='person'?profileFaction(e):null;
    const seg=(cls,ic,label,text,href='')=>{
      const inner=`<i class="ghud-ic" aria-hidden="true">${icon(ic,15)}</i><span class="ghud-txt"><small>${label}</small><strong>${text}</strong></span>`;
      return href?`<a class="ghud-seg ${cls}" href="${href}">${inner}</a>`:`<span class="ghud-seg ${cls}">${inner}</span>`;
    };
    const parts=[];
    if(faction){
      parts.push(`<a class="ghud-seg faction" href="${entityRoute(faction.party)}"><i class="ghud-flag" aria-hidden="true" style="--fc:${factionColor(faction.party.id)}">${icon('flag',15)}</i><span class="ghud-txt"><small>ВЕЗА СА СТРАНКОМ У БАЗИ</small><strong>${esc(faction.party.name)} · ${esc(faction.relation.label)} · ${esc(faction.relation.period||'период није утврђен')}</strong></span></a>`);
    }else if(e.type==='person'){
      parts.push(`<span class="ghud-seg faction none"><i class="ghud-flag" aria-hidden="true">${icon('flag',15)}</i><span class="ghud-txt"><small>ФРАКЦИЈА / СТРАНКА</small><strong>без страначке везе у подацима</strong></span></span>`);
    }else if(e.type==='party'){
      parts.push(seg('faction self','flag','ФРАКЦИЈА / СТРАНКА',`${e.name} · ${members} повезаних особа`));
    }else{
      parts.push(seg('faction none','building','ВРСТА СУБЈЕКТА',kindName(e.type)));
    }
    if(legal){
      parts.push(seg(legal.cls,legal.ic,'ПРЕДМЕТИ И НАВОДИ',legal.text));
      if(legal.acquittals.length)parts.push(seg('good','shield','ОСЛОБАЂАЈУЋИ ИСХОД',`правноснажно ослобођен · ${legal.acquittals.length}`));
    }
    if(cases.length)parts.push(seg('case','file','ПРЕДМЕТИ',`${cases.length} предмета`));
    if(reports)parts.push(seg('asset','home','ИМОВИНА / ПРИЈАВЕ',`${reports} пријава`));
    if(rel.length)parts.push(seg('net','network','МРЕЖА',`${rel.length} веза · ${actors.size} актера`));
    return `<div class="ghud" role="status" aria-label="Статусна трака профила">${parts.join('')}</div>`;
  }
  // Историја пријава: пуни профил из assetDeclarations ако постоји, иначе последња пријава из registrySummary.
  function declarationHistory(e){
    const profile=(D.assetDeclarations?.profiles||[]).find(p=>p.entityId===e.id);
    if(Array.isArray(profile?.reports)&&profile.reports.length)return profile.reports.map(r=>({filedAt:r.filedAt,propertyCount:Number(r.propertyCount)||0,vehicles:r.vehiclesDisplay,income:r.annualIncomeDisplay}));
    const latest=e.registrySummary?.latestReport;
    return latest?[{filedAt:latest.filedAt,propertyCount:Number(latest.propertyCount)||0,vehicles:latest.vehiclesDisplay,income:latest.annualIncomeDisplay}]:[];
  }
  const parseCountText=display=>{const m=String(display??'').match(/\d+/);return m?Number(m[0]):null;};
  // Имовина по пријавама: хоризонталне траке по годинама; најновијих 5 видљиво, старије у details.
  function wealthBarsHTML(e){
    const hist=declarationHistory(e).slice().sort((a,b)=>String(a.filedAt).localeCompare(String(b.filedAt)));
    if(!hist.length)return '';
    const maxP=Math.max(...hist.map(r=>r.propertyCount),1);
    const row=r=>{
      const vehicles=parseCountText(r.vehicles),year=String(r.filedAt).slice(0,4);
      const width=r.propertyCount?Math.max(8,Math.round(100*r.propertyCount/maxP)):0;
      const inside=r.propertyCount?`${r.propertyCount} непокретности`:'без наведених непокретности';
      return `<div class="gbar-row"><span class="gbar-year">${esc(year)}</span><div class="gbar-mid"><div class="gbar" role="img" aria-label="Пријава ${date(r.filedAt)}: ${r.propertyCount} непокретности${vehicles!=null?`, ${vehicles} возила`:''}${r.income?`, приход по приказу ${r.income}`:''}."><i class="gbar-fill p" style="width:${width}%"><span>${inside}</span></i></div><div class="gbar-sub">${vehicles!=null?`<span>${icon('car',11)} ${vehicles} возила</span>`:''}${r.income?`<span>${icon('coins',11)} ${esc(String(r.income).replace('mil.','милиона'))}</span>`:''}</div></div></div>`;
    };
    const shown=hist.slice(-5),older=hist.slice(0,-5);
    return `<section class="gcard-sec" aria-label="Пријављена имовина кроз време"><span class="gsec-layers">${layerBadge('zvanicno')}</span><h3>${icon('home',15)} Имовина по пријавама. <small>${hist.length} пријава у извору</small></h3>${shown.map(row).join('')}${older.length?`<details class="gchips-more"><summary>Старије пријаве (${older.length})</summary>${older.map(row).join('')}</details>`:''}<p class="gcard-note">Званични податак из јавног регистра пријава. Број наведених непокретности није вредновање; приход је приказ извора, не доказ примљеног новца. Исту имовину не сабирамо кроз пријаве.</p></section>`;
  }
  // Везе по врсти: стекед-бар са легендом; „за разврставање" није равноправна категорија него обележје ЗА АНАЛИЗУ.
  const RELATION_BUCKETS=[
    {key:'imenovanja',label:'именовања и функције',ic:'people',color:'var(--ink)',layer:'izvorno'},
    {key:'prihodi',label:'пријављени приходи',ic:'coins',color:'#54644a',layer:'zvanicno'},
    {key:'udeli',label:'пријављени удели и хартије',ic:'chart',color:'#87978d',layer:'zvanicno'},
    {key:'clanstva',label:'чланства и странке',ic:'flag',color:'#6f7a5e',layer:'izvorno'},
    {key:'navodi',label:'наводи извора',ic:'warning',color:'var(--red)',layer:'procena'},
    {key:'razvrstavanje',label:'за разврставање',ic:'chevron',color:'var(--muted)',layer:null}
  ];
  function relationBucketOf(r,other){
    const rt=r.metadata?.relationshipType;
    if(r.kind==='attributed'||r.claimClass==='ALLEGATION'||r.claimClass==='DISPUTED')return 'navodi';
    if(rt==='APPOINTMENT')return 'imenovanja';
    if(rt==='DECLARED_INCOME')return 'prihodi';
    if(rt==='DECLARED_SECURITIES')return 'udeli';
    if(other?.type==='party')return 'clanstva';
    return 'razvrstavanje';
  }
  function relationTypeBarHTML(e){
    const rel=relationsFor(e.id);
    if(!rel.length)return '';
    const counts={};rel.forEach(r=>{const b=relationBucketOf(r,E.get(r.from===e.id?r.to:r.from));counts[b]=(counts[b]||0)+1;});
    const present=RELATION_BUCKETS.filter(b=>counts[b.key]);
    const segs=present.map(b=>`<i class="gstack-seg" style="width:${Math.round(100*counts[b.key]/rel.length)}%;background:${b.color}" title="${b.label}: ${counts[b.key]}"></i>`).join('');
    const legend=present.map(b=>`<span role="listitem" class="gstack-key ${b.key==='razvrstavanje'?'todo':''} ${b.key==='navodi'?'navod':''}">${b.key==='razvrstavanje'?zaAnalizu('недовољно контекста у подацима; чека разврставање'):`<i class="gstack-dot" style="background:${b.color}"></i>`}${icon(b.ic,11)} ${b.label} <strong>${counts[b.key]}</strong></span>`).join('');
    return `<section class="gcard-sec" aria-label="Везе по врсти"><span class="gsec-layers">${present.some(b=>b.layer==='zvanicno')?layerBadge('zvanicno'):''}${layerBadge('izvorno')}${counts.navodi?layerBadge('procena'):''}</span><h3>${icon('network',15)} Везе по врсти. <small>${rel.length} унетих веза</small></h3><div class="gstack" role="img" aria-label="Састав веза: ${present.map(b=>b.label+' '+counts[b.key]).join(', ')}">${segs}</div><div class="gstack-legend" role="list">${legend}</div></section>`;
  }
  // Чипови веза: првих 12 по значају; чврсто=documented, испрекидано=навод; клик отвара детаље везе.
  function gchipPriority(r){
    if(r.kind==='attributed')return 4;
    const rt=r.metadata?.relationshipType;
    if(!rt)return 3;
    if(['OWNERSHIP','BENEFICIAL_OWNERSHIP','FINANCING','PUBLIC_SUPPORT','CONTRACT','PARTY_LEADER'].includes(rt))return 3;
    if(rt==='APPOINTMENT')return /predsednik|ministar|direktor|izabran|imenovan/.test(normalize(r.label))?2:1;
    return 0;
  }
  function relationChipHTML(e,r){
    const other=E.get(r.from===e.id?r.to:r.from);
    if(!other)return '';
    const meaning=edgeMeaning(r),navod=r.claimClass!=='FACT'||r.kind==='attributed';
    const claimLabel=CLAIM_LABELS[r.claimClass]||'Врста тврдње није утврђена';
    const sourceRecords=Array.isArray(D.sources)?D.sources:[];
    const firstSource=(Array.isArray(r.sourceIds)?r.sourceIds:[]).map(sid=>{
      if(typeof sid!=='string'||!sid)return null;
      const matches=sourceRecords.filter(source=>source?.id===sid);
      if(matches.length!==1)return null;
      const source=matches[0];
      return typeof source.url==='string'&&source.url&&sourceRecords.filter(item=>item?.url===source.url).length===1?source:null;
    }).find(Boolean);
    const years=(String(r.period||'').match(/\d{4}/g)||[]);
    const period=years.length?years.slice(0,2).join('-'):'без датума';
    const disc=other.type==='person'
      ?`<span class="gdisc" aria-hidden="true">${other.image?`<img src="${esc(other.image)}" alt="" loading="lazy">`:esc(initials(other.name))}</span>`
      :`<span class="gdisc org" aria-hidden="true">${icon('building',12)}</span>`;
    return `<button type="button" class="gchip ${navod?'attributed':'documented'}" data-action="gcard-edge" data-id="${esc(r.id)}" aria-haspopup="dialog" title="${esc(other.name)}: ${esc(other.role||'')}">${disc}<span class="gchip-main"><strong>${esc(other.name)}</strong><small>${r.from===e.id?'→':'←'} ${esc(meaning?meaning.verb:'повезан са')} · ${esc(period)} · ${esc(claimLabel)}</small></span><span class="gchip-tip" aria-hidden="true"><strong>${esc(other.name)}</strong><small>${esc(other.role||'Улога није наведена у подацима')}</small>${firstSource?`<small>Извор: ${esc(firstSource.publisher)} · ${date(firstSource.publishedAt)}</small>`:''}<small>Клик: детаљи везе, период и извори</small></span></button>`;
  }
  function relationChipsSectionHTML(e){
    const rel=relationsFor(e.id);
    if(!rel.length)return `<section class="gcard-sec" id="relations" aria-label="Везе">${layerBadge('izvorno')}<h3>${icon('link',15)} Везе.</h3><p class="gcard-note">У овом извозу нема унетих веза за овог актера. Одсуство везе у бази није доказ неповезаности.</p></section>`;
    const sorted=[...rel].sort((a,b)=>gchipPriority(b)-gchipPriority(a)||String(a.id).localeCompare(String(b.id)));
    const top=sorted.slice(0,12),rest=sorted.slice(12);
    return `<section class="gcard-sec" id="relations" aria-label="Везе као чипови"><span class="gsec-layers">${layerBadge('izvorno')}${rel.some(r=>relationLayer(r)==='procena')?layerBadge('procena'):''}</span><h3>${icon('link',15)} Везе по значају. <small>${rel.length} унетих веза</small></h3><div class="gchips">${top.map(r=>relationChipHTML(e,r)).join('')}</div>${rest.length?`<details class="gchips-more"><summary>Прикажи још веза (${rest.length})</summary><div class="gchips">${rest.map(r=>relationChipHTML(e,r)).join('')}</div></details>`:''}<p class="gcard-note">Врста тврдње наведена је на свакој вези. Чврст оквир означава чињеницу по извору; испрекидан оквир навод, тумачење или неутврђену врсту. Ознака није независна потврда садржаја. Клик на чип отвара детаље везе: глагол, смер, период, врсту тврдње и изворе.</p></section>`;
  }
  // Трака времена: преглед година као тачке по слоју истине; листа првих 6, остало у details.
  function timelineDocumentSourceIds(){
    const byId=new Map(),urlCounts=new Map();
    for(const source of Array.isArray(D.sources)?D.sources:[]){
      if(typeof source?.id==='string'&&source.id.trim())byId.set(source.id,byId.has(source.id)?null:source);
      const key=safeUrl(source?.url);if(key)urlCounts.set(key,(urlCounts.get(key)||0)+1);
    }
    const result=new Set();
    for(const [id,source] of byId){
      if(source?.kind!=='document')continue;
      const key=safeUrl(source.url), indexed=S.get(id);
      if(key&&urlCounts.get(key)===1&&indexed?.id===id&&indexed.url===source.url&&indexed.kind===source.kind)result.add(id);
    }
    return result;
  }
  function eventLayerOf(ev,documentIds){
    if(ev.claimClass==='ALLEGATION'||ev.claimClass==='DISPUTED')return 'procena';
    if(ev.eventKind==='institution'||institutionalEvent(ev))return 'zvanicno';
    if(Array.isArray(ev.sourceIds)&&ev.sourceIds.some(sid=>documentIds.has(sid)))return 'zvanicno';
    return 'izvorno';
  }
  function timelineEventLayers(events){
    const documentIds=timelineDocumentSourceIds();
    return events.map(ev=>eventLayerOf(ev,documentIds));
  }
  function timelineStripHTML(events,layers=timelineEventLayers(events)){
    const pts=events.map((ev,i)=>({year:Number(String(ev.date||'').slice(0,4))||null,layer:layers[i]})).filter(p=>p.year);
    if(!pts.length)return '';
    const counts=pts.reduce((acc,p)=>(acc[p.layer]=(acc[p.layer]||0)+1,acc),{});
    const min=Math.min(...pts.map(p=>p.year)),max=Math.max(...pts.map(p=>p.year)),span=Math.max(max-min,1);
    const byYear=new Map();pts.forEach(p=>{if(!byYear.has(p.year))byYear.set(p.year,[]);byYear.get(p.year).push(p.layer);});
    const groups=[...byYear.entries()].map(([year,layers])=>{
      const x=14+((year-min)/span)*572;
      const parts=[];
      const push=(cls,n)=>{if(n)parts.push({cls,dy:parts.length?11:0,n});};
      push('zvanicno',layers.filter(l=>l==='zvanicno').length);push('izvorno',layers.filter(l=>l==='izvorno').length);push('procena',layers.filter(l=>l==='procena').length);
      return `<g class="tl-group">${parts.map(p=>`<circle cx="${x.toFixed(1)}" cy="${19-p.dy}" r="${Math.min(3.5+p.n,8)}" class="tl-dot ${p.cls}"/>`).join('')}${byYear.size<=22?`<text x="${x.toFixed(1)}" y="42" text-anchor="middle" class="tl-year">${year}</text>`:''}</g>`;
    }).join('');
    return `<div class="gstrip-wrap"><svg class="gstrip" viewBox="0 0 600 48" role="img" aria-label="Трака времена од ${min} до ${max}: ${counts.zvanicno||0} званичних, ${counts.izvorno||0} новинских, ${counts.procena||0} навода."><line x1="8" y1="19" x2="592" y2="19" class="tl-axis"/>${groups}</svg><div class="gstrip-legend" role="list"><span role="listitem"><i class="glayer-dot zvanicno" aria-hidden="true"></i>званични догађај ${counts.zvanicno||0}</span><span role="listitem"><i class="glayer-dot izvorno" aria-hidden="true"></i>новински ${counts.izvorno||0}</span><span role="listitem"><i class="glayer-dot procena" aria-hidden="true"></i>навод ${counts.procena||0}</span></div></div>`;
  }
  function timelineGameSectionHTML(e){
    // The reported filing date is evidence of filing, not an operative end.
    const events=Array.isArray(e.timeline)?e.timeline.map(t=>
      e.id==='aleksandar-vulin'&&t.date==='2022-12-01'&&t.endDate==='2023-11-03'
      &&t.text==='Директор Безбедносно-информативне агенције од 1. децембра 2022, према извештају Владе; неопозиву оставку поднео је 3. новембра 2023, према Танјугу'
      &&t.sourceIds?.includes('s-067a2a8eb')&&t.sourceIds?.includes('s-cb3a36dc4')
        ?{...t,endDate:null}:t):[];
    if(!events.length)return '';
    const layers=timelineEventLayers(events),layersPresent=[...new Set(layers)];
    const first=events.slice(0,6),rest=events.slice(6);
    return `<section class="gcard-sec" id="roles" aria-label="Функције и догађаји кроз време"><span class="gsec-layers">${layersPresent.map(layerBadge).join('')}</span><h3>${icon('clock',15)} Време у покрету. <small>${events.length} догађаја</small></h3>${timelineStripHTML(events,layers)}<p class="gcard-note">Слој приказа није независна потврда догађаја. Извор неразрешеног идентитета не одређује слој.</p>${timelineEvents(first)}${rest.length?`<details class="gchips-more"><summary>Још догађаја (${rest.length})</summary>${timelineEvents(rest)}</details>`:''}</section>`;
  }
  // Мини-мапа: центар=актер, до 12 најповезанијих; клик води на профил тог актера.
  function profileMiniMapHTML(e){
    if(e.type!=='person'){const own=orgOwnershipBlockHTML(e);if(own)return own;}
    const rel=relationsFor(e.id);
    if(!rel.length)return '';
    const weights=new Map();
    rel.forEach(r=>{const other=r.from===e.id?r.to:r.from;if(!E.has(other)||other===e.id)return;const w=weights.get(other)||{n:0,attributed:false};w.n++;if(r.kind==='attributed')w.attributed=true;weights.set(other,w);});
    const top=[...weights.entries()].sort((a,b)=>b[1].n-a[1].n||String(a[0]).localeCompare(String(b[0]))).slice(0,12);
    if(!top.length)return '';
    const width=620,height=330,cx=width/2,cy=height/2,rx=228,ry=122;
    const pos=new Map([[e.id,{x:cx,y:cy}]]);
    top.forEach(([id],i)=>{const a=-Math.PI/2+2*Math.PI*i/top.length;pos.set(id,{x:cx+rx*Math.cos(a),y:cy+ry*Math.sin(a)});});
    const center=e.image?`<clipPath id="gmap-c"><circle cx="0" cy="0" r="27"/></clipPath><image href="${esc(e.image)}" x="-27" y="-27" width="54" height="54" preserveAspectRatio="xMidYMid meet" style="filter:grayscale(1)"/>`:`<circle r="27" class="gmap-center-disc"/><text y="5" text-anchor="middle" class="gmap-initials">${esc(initials(e.name))}</text>`;
    const nodes=top.map(([id,w])=>{
      const other=E.get(id),p=pos.get(id);
      const disc=other.type==='person'
        ?(other.image?`<clipPath id="gmap-${id}"><circle cx="0" cy="-9" r="15"/></clipPath><image href="${esc(other.image)}" x="-15" y="-24" width="30" height="30" preserveAspectRatio="xMidYMid meet" style="filter:grayscale(1)"/>`:`<circle cy="-9" r="15" class="gmap-disc"/><text y="-5" text-anchor="middle" class="gmap-tiny-initials">${esc(initials(other.name))}</text>`)
        :`<circle cy="-9" r="15" class="gmap-disc org"/><text y="-4" text-anchor="middle" class="gmap-org-glyph">${icon('building',12)}</text>`;
      return `<a href="${entityRoute(other)}" class="gmap-node" role="link" aria-label="${esc(other.name)}: ${w.n} веза.${w.attributed?' Најмање једна веза је навод извора.':''} Отвори профил."><title>${esc(other.name)} · ${w.n} веза</title><g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})">${disc}<text y="14" text-anchor="middle" class="gmap-name">${esc(clipText(tr(other.name),18))}</text><text y="26" text-anchor="middle" class="gmap-count">${w.n} веза</text></g></a>`;
    }).join('');
    const edges=top.map(([id,w])=>{const p=pos.get(id);return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" class="gmap-edge ${w.attributed?'attributed':''}"/>`;}).join('');
    return `<section class="gcard-sec" aria-label="Мини-мапа најповезанијих актера"><span class="gsec-layers">${layerBadge('izvorno')}${rel.some(r=>r.kind==='attributed')?layerBadge('procena'):''}</span><h3>${icon('network',15)} Са ким је повезан. <small>најповезанијих ${top.length}</small></h3><div class="gmap-wrap"><svg class="gmap" viewBox="0 0 ${width} ${height}" role="group" aria-label="Мини-мапа: ${esc(e.name)} у средини и ${top.length} најповезанијих актера. Листа и чипови у карти су текстуални еквивалент."><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="gmap-orbit"/>${edges}<g transform="translate(${cx},${cy})" class="gmap-center">${center}<text y="44" text-anchor="middle" class="gmap-center-name">${esc(clipText(tr(e.name),22))}</text></g>${nodes}</svg></div><p class="gcard-note">Пуна линија је документована веза; испрекидана је навод извора. Близина у мапи не утврђује контролу ни одговорност.</p></section>`;
  }
  // Власнички блок за организације: ланци и удела из buildMediaOwnership где је у ланцу.
  function orgOwnershipBlockHTML(e){
    let entry=null,asOwner=[];
    try{
      const model=ownershipModel();
      entry=model.media.find(m=>m.id===e.id)||null;
      asOwner=model.media.flatMap(m=>m.chains.filter(c=>c.steps.some(s=>s.ownerId===e.id)).map(c=>({media:m,chain:c})));
    }catch{return '';}
    if(!entry&&!asOwner.length)return '';
    let html=`<span class="gsec-layers">${layerBadge('izvorno')}</span><h3>${icon('building',15)} Власнички ланци и удела.</h3>`;
    if(entry){
      html+=`<p class="gcard-note">${esc(entry.coverageLabel)} · ${esc(entry.classificationNote)}</p>`;
      if(entry.holdings.length){
        html+=`<div class="gchips">${entry.holdings.map(h=>`<span class="gchip owned ${h.claimClass==='FACT'?'documented':'attributed'}" title="${esc(h.ownerName)}: ${esc(h.period)}"><span class="gdisc org" aria-hidden="true">${icon('building',12)}</span><span class="gchip-main"><strong>${esc(h.ownerName)}</strong><small>власник${h.percent!=null?' · '+String(h.percent).replace('.',',')+'%':''} · ${esc(h.claimLevel)}</small></span></span>`).join('')}</div>`;
      }
      const best=entry.chains.find(c=>c.complete&&c.terminalKind==='state')||entry.chains.find(c=>c.complete);
      if(best)html+=`<div class="gown-chain"><span class="gown-step start">${esc(entry.name)}</span>${best.steps.map(s=>`${icon('arrow',11)}<span class="gown-step">${esc(s.ownerName)}${s.percent!=null?` <em>${String(s.percent).replace('.',',')}%</em>`:''}</span>`).join('')}${icon('arrow',11)}<span class="gown-step end">${esc(best.terminalName)}</span></div>`;
    }
    if(asOwner.length){
      html+=`<p class="gcard-note">${asOwner.length} изведених ланаца у којима се овај субјект јавља као власник или посредник.</p><div class="gchips">${asOwner.slice(0,12).map(({media,chain})=>`<a class="gchip documented" href="${entityRoute(media)}"><span class="gdisc org" aria-hidden="true">${icon('globe',12)}</span><span class="gchip-main"><strong>${esc(media.name)}</strong><small>власник у ланцу · ${chain.depth} корака · ${chain.allFacts?'чињеница по извору':'укључује навод'}</small></span></a>`).join('')}</div>`;
    }
    return `<section class="gcard-sec" aria-label="Власништво и ланци">${html}<p class="gcard-note">Ланац до државе значи уписан удео, не и утврђен утицај на уређивање. Пријављене хартије из регистра не чине корак контроле.</p></section>`;
  }
  function gameCardHTML(e){
    const content=[wealthBarsHTML(e),relationTypeBarHTML(e),timelineGameSectionHTML(e),relationChipsSectionHTML(e),profileMiniMapHTML(e)].filter(Boolean);
    if(!content.length)return '';
    return `<section id="game-card" class="game-card" aria-label="Карта карактера: преглед актера по слојевима истине">${ghudHTML(e)}${layerLegend()}${content.join('')}</section>`;
  }
  function profileDetailsPage(e) {
    const cases=caseLinks(e.id), rel=relationsFor(e.id), credit=D.credits.find(c=>c.id===e.creditId);
    const {ids:sources,notice:sourceIdentityNotice}=profileSourceSelection(e);
    const sourcesShown=sources.slice(0,12).map(id=>sourceCard(S.get(id))).join('');
    const sourcesRest=sources.slice(12).map(id=>sourceCard(S.get(id))).join('');
    const faction=e.type==='person'?profileFaction(e):null;
    return `<div class="breadcrumbs"><a href="#/${e.type==='person'?'ljudi':'subjekti'}">${e.type==='person'?'Људи':'Фирме и институције'}</a>${icon('chevron',10)}<span>${esc(e.name)}</span></div><header class="profile-header">${e.type==='person'?portrait(e,false):`<div class="portrait"><span class="initials">${icon('building',55)}</span></div>`}<div><div class="eyebrow">${kindName(e.type)} / ${e.type==='person'?personCategory(e):'ЈАВНИ ИНТЕРЕС'}</div><h1>${esc(e.name)}</h1><p class="role">${esc(e.role)}</p>${faction?`<a class="gfaction" href="${entityRoute(faction.party)}" style="--fc:${factionColor(faction.party.id)}">${icon('flag',13)} ${esc(faction.party.name)} · ${esc(faction.relation.label)} · ${esc(faction.relation.period||'период није утврђен')}</a>`:e.type==='person'?`<p class="gfaction none">${icon('flag',12)} без страначке везе у подацима</p>`:''}<div class="profile-actions">${followButton(e.id)}${itemFeedLink(e.id)}<a class="button secondary" href="#/mreza/${e.id}">${icon('network',14)} Истражи везе</a><button class="button secondary" data-action="contribute" data-kind="ispravka" data-entity="${esc(e.id)}">${icon('info',14)} Пријави грешку на овом запису</button></div><p class="profile-meta">${sources.length} извора · ${rel.length} веза · ${cases.length} повезаних предмета</p></div></header>${gameCardHTML(e)}<div class="detail-layout"><div class="detail-main"><div class="detail-tabs"><a href="#bio" data-anchor="bio">Преглед</a><a href="#roles" data-anchor="roles">Функције кроз време</a><a href="#relations" data-anchor="relations">Везе</a><a href="#documents" data-anchor="documents">Извори</a></div><section id="bio"><h2>Шта бележе извори.</h2><p class="body-copy">${esc(e.bio)}</p></section><section id="documents" class="detail-section"><h2>Порекло података. <small>${sources.length} извора</small></h2>${sourceIdentityNotice}${sourcesShown}${sourcesRest?`<details class="gchips-more"><summary>Још извора (${sources.length-12})</summary>${sourcesRest}</details>`:''}</section></div><aside class="detail-sidebar"><section><div class="sidebar-label">Повезани предмети</div>${cases.length?cases.map((c,i)=>`<a class="graph-case-card" href="#/slucaj/${c.id}"><strong>${esc(c.title)}</strong><small>${esc(c.participants.find(p=>p.id===e.id)?.role||'Предмет са изворима')}</small></a>`).join(''):`<p class="scope-badge">Нема повезаних предмета у овом избору. Присуство у бази је засновано на јавној улози.</p>`}</section><section><div class="sidebar-label">Како читати профил</div><p class="scope-badge">Функција и повезаност саме по себи не утврђују одговорност. Сваки предмет наводи својство у ком се особа помиње.</p>${credit?`<div class="asset-credit">Фотографија: ${esc(credit.author)} · <a href="${esc(credit.url)}" target="_blank" rel="noopener noreferrer">${esc(credit.license)}</a>.</div>`:''}</section></aside></div>`;
  }
  function profileSourceSelection(record){
    const ids=[],rows=Array.isArray(D.sources)?D.sources:[];let held=!Array.isArray(record?.sourceIds);
    for(const id of new Set(Array.isArray(record?.sourceIds)?record.sourceIds:[])){
      if(typeof id!=='string'||!id.trim()){held=true;continue;}
      try{encodeURIComponent(id);}catch{held=true;continue;}
      const matches=rows.filter(source=>source?.id===id);
      if(matches.length!==1||!safeUrl(matches[0].url)||rows.filter(source=>source?.url===matches[0].url).length!==1||S.get(id)?.id!==id||S.get(id)?.url!==matches[0].url){held=true;continue;}
      ids.push(id);
    }
    return {ids,notice:held?'<p class="scope-badge">Неке референце извора нису приказане јер њихов идентитет или списак није једнозначно разрешен. То не значи да извор не постоји.</p>':''};
  }
  function subjectProfilePage(e,metrics) {
    const {ids:sources,notice:sourceIdentityNotice}=profileSourceSelection(e);
    const credit=D.credits.find(c=>c.id===e.creditId);
    const card=gameCardHTML(e);
    const claims=linkedEvidenceSections(e.id),investigations=investigationOverview(e.id);
    const context=(window.DOSIJE_CROSS_LINKS?.render({entityId:e.id,data:D,finance:window.DOSIJE_FINANCE,media:window.DOSIJE_MEDIA,metrics,...profileCorpusOptions(e.id)})||'')+(window.DOSIJE_ACTOR_RESEARCH?.render?.({entityId:e.id,data:D,questions:window.DOSIJE_SIGNALS,caution:(source,scope)=>window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(source,scope)})||'');
    const activity=publicActivitySection(e.id),assets=assetDeclarationSection(e.id);
    const registry=e.registryRecord;
    const categories=new Map((D.registryGraph?.roleCategories||[]).map(r=>[r.id,r.label]));
    const summary=e.registrySummary;
    const registryLink=registry?`<div class="profile-registry"><h3>Повезано са јавним регистром</h3>${summary?`<p>${summary.functionCount} записа о функцијама · ${summary.reportCount} пријава у профилу. ${esc((e.roleCategories||[]).map(k=>categories.get(k)||k).join(' · '))}</p>`:''}<a href="#/registar-imovine/${esc(registry.kind)}/${esc(registry.id)}">Отвори запис регистра</a><p>Функција у институцији, страначко чланство и власништво су различити односи. Непозната припадност није допуњена претпоставком.</p></div>`:'';
    const tabs=[['overview','Преглед'],['relations','Везе'],...(card?[['map','Мапа и време']]:[]),['dossier','Досије'],['context','Предмети, новац и медији'],['sources','Извори']];
    const query=new URLSearchParams(location.hash.split('?')[1]||'');
    const initialTab=['veza','vrsta','godina','nepoznato','broj'].some(key=>query.has(key))?'relations':'overview';
    const tabHTML=tabs.map(([id,label])=>`<button type="button" id="profile-tab-${id}" role="tab" aria-controls="profile-panel-${id}" aria-selected="${id===initialTab}" tabindex="${id===initialTab?0:-1}" data-profile-tab="${id}">${label}</button>`).join('');
    const panel=(id,body)=>`<section id="profile-panel-${id}" class="profile-panel" role="tabpanel" aria-labelledby="profile-tab-${id}" ${id===initialTab?'':'hidden'}>${body}</section>`;
    const fold=(title,body)=>body?`<details class="profile-fold"><summary>${title}</summary><div>${body}</div></details>`:'';
    const sourceGroups=sourceDirectoryRecordLink('actor',e.id)+sources.slice(0,6).map(id=>sourceCard(S.get(id))).join('')+Array.from({length:Math.ceil(Math.max(0,sources.length-6)/6)},(_,i)=>{const first=6+i*6,group=sources.slice(first,first+6);return fold(group.length===1?`Извор ${first+1}`:`Извори ${first+1} - ${first+group.length}`,group.map(id=>sourceCard(S.get(id))).join(''));}).join('');
    const dossier=fold('Тврдње и изворни пасуси',claims)+fold('Истраживачки налази',investigations)+fold('Регистарске пријаве',assets);
    const portrait=`<div class="portrait profile-subject-symbol">${e.type==='media'&&!e.logo?icon('globe',55):`<img src="${esc(symbol(e))}" alt="" loading="lazy">`}</div>`;
    return `<section class="person-profile subject-profile"><div class="profile-hero"><div class="profile-portrait">${portrait}</div><div class="profile-identity"><span class="profile-kicker">ДОСИЈЕ / ${esc(kindName(e.type).toLocaleUpperCase('sr-RS'))}</span><h1>${esc(e.name)}</h1><p>${esc(e.role||'Улога није наведена.')}</p><div class="profile-stats"><span>${sources.length} извора</span><span>${relationsFor(e.id).length} записа односа</span><span>${caseLinks(e.id).length} повезаних предмета</span></div><div class="profile-hero-actions">${followButton(e.id)}${itemFeedLink(e.id)}<button type="button" data-action="contribute" data-kind="ispravka" data-entity="${esc(e.id)}">Пријави грешку</button></div></div></div><p class="profile-scope">Повезаност сама по себи не утврђује контролу ни одговорност. Улоге се односе на конкретне записе и предмете.</p><div class="profile-tabs" role="tablist" aria-label="Делови профила">${tabHTML}</div><div class="profile-content">${panel('overview',`<div class="profile-intro-card"><span class="profile-kicker">01 / ПРЕГЛЕД</span><h2>Шта бележе извори.</h2><p>${esc(e.bio||'Опис није унет у овај избор извора.')}</p></div>${registryLink}`)}${panel('relations',window.DOSIJE_SCENE.render(e,D))}${card?panel('map',card):''}${panel('dossier',dossier||'<p class="profile-empty">У овом избору нема повезаних истраживачких налаза или тврдњи са изворним пасусима.</p>')}${panel('context',`${lupaTraces(e.id)}${fold('Предмети, новац и медијска мерења',context)}${fold('Јавни ставови и интеракције',activity)}`)}${panel('sources',`<div class="profile-source-card"><span class="profile-kicker">ПОРЕКЛО ПОДАТАКА</span><h2>Проверите изворе. <small>${sources.length} извора</small></h2>${sourceIdentityNotice}${sourceGroups||(sourceIdentityNotice?'':'<p>Извори нису повезани са овим записом.</p>')}${credit?`<div class="asset-credit">Фотографија: ${esc(credit.author)} · <a href="${esc(credit.url)}" target="_blank" rel="noopener noreferrer">${esc(credit.license)}</a>.</div>`:''}</div>`)}</div></section>`;
  }
  function personRegistryLabel(e, boardLabel){
    const labels=new Map((D.registryGraph?.roleCategories||[]).map(r=>[r.id,r.label]));
    const s=e.registrySummary;
    return `${s.functionCount} записа о функцијама · ${s.reportCount} пријава у профилу. ${(e.roleCategories||[]).map(k=>(k==='board'&&boardLabel)||labels.get(k)||k).join(' · ')}`;
  }
  function profilePage(e) {
    const metrics=actorMetrics();
    if(e.type==='person'){
      const {ids:sources,notice:sourceIdentityNotice}=profileSourceSelection(e);
      // This exact imported Assembly label described the source snapshot, not current tenure.
      const assemblyIdentity=typeof e.sourceEntityId==='string' && (e.id==='mp-'+e.sourceEntityId ||
        (['dragan-djilas:700','milos-jovanovic:585','marinika-tepic:848'].includes(e.id+':'+e.sourceEntityId) &&
          Array.isArray(e.sourceIds) && e.sourceIds.includes('s-224fbc00e')));
      const assembly14th=assemblyIdentity && e.role==='народни посланик у 14. сазиву';
      const assemblySnapshot=assemblyIdentity && e.role==='народни посланик у актуелном сазиву';
      const profileRole=assembly14th?'Народни посланик у 14. сазиву према извору; тренутни статус није потврђен'
        :assemblySnapshot?'Народни посланик према извору; тренутни статус није потврђен':e.role;
      const profileBio=(assembly14th||assemblySnapshot)&&e.bio==='Народни посланик у актуелном сазиву.'
        ?'Извор бележи посланички статус у тренутку објаве. Овај запис не потврђује тренутни статус.'
        :(assembly14th||assemblySnapshot)&&e.bio==='Народни посланик у 14. сазиву.'
        ?'Извор бележи посланички статус у 14. сазиву. Овај запис не потврђује тренутни статус.':e.bio;
      const credit=D.credits.find(c=>c.id===e.creditId);
      const registry=e.registryRecord;
      const summary=e.registrySummary;
      const boardLabel=routeSlice?.route.endsWith('/'+e.id)?D.registryGraph?.roleCategories?.find(x=>x.id==='board')?.label:null;
      const registryLink=registry?`<section class="profile-registry"><h3>Повезано са јавним регистром</h3>${summary?`<p data-profile-registry-label>${esc(personRegistryLabel(e,boardLabel))}</p>`:''}<a href="#/registar-imovine/${esc(registry.kind)}/${esc(registry.id)}">Отвори запис регистра и историју пријава</a><p>Функција у институцији, страначко чланство и власништво су различити односи. Непозната припадност није допуњена претпоставком.</p></section>`:'';
      const card=gameCardHTML(e);
      const tabs=[['relations','Преглед и везе'],...(card?[['map','Мапа и време']]:[]),['dossier','Досије'],['assets','Имовина'],['context','Шири контекст'],['sources','Извори']];
      const initialTab='relations';
      const tabsHTML=tabs.map(([id,label])=>`<button type="button" id="profile-tab-${id}" role="tab" aria-controls="profile-panel-${id}" aria-selected="${id===initialTab}" tabindex="${id===initialTab?0:-1}" data-profile-tab="${id}">${label}</button>`).join('');
      const panel=(id,body)=>`<section id="profile-panel-${id}" class="profile-panel" role="tabpanel" aria-labelledby="profile-tab-${id}" ${id===initialTab?'':'hidden'}>${body}</section>`;
      const fold=(title,body)=>body?`<details class="profile-fold"><summary>${title}</summary><div>${body}</div></details>`:'';
      const scene=window.DOSIJE_SCENE.render(e,D);
      const context=(window.DOSIJE_CROSS_LINKS?.render({entityId:e.id,data:D,finance:window.DOSIJE_FINANCE,media:window.DOSIJE_MEDIA,metrics,...profileCorpusOptions(e.id)})||'')+(window.DOSIJE_ACTOR_RESEARCH?.render?.({entityId:e.id,data:D,questions:window.DOSIJE_SIGNALS,caution:(source,scope)=>window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(source,scope)})||'');
      const assets=assetDeclarationSection(e.id);
      const sourceGroups=sourceDirectoryRecordLink('actor',e.id)+sources.slice(0,6).map(id=>sourceCard(S.get(id))).join('')+Array.from({length:Math.ceil(Math.max(0,sources.length-6)/6)},(_,i)=>{const first=6+i*6,group=sources.slice(first,first+6);return fold(group.length===1?`Извор ${first+1}`:`Извори ${first+1} - ${first+group.length}`,group.map(id=>sourceCard(S.get(id))).join(''));}).join('');
      return `<section class="person-profile"><div class="profile-hero"><div class="profile-portrait">${portrait(e,false)}</div><div class="profile-identity"><span class="profile-kicker">ДОСИЈЕ / ОСОБА</span><h1>${esc(e.name)}</h1><p>${esc(profileRole||'Улога није наведена.')}</p><div class="profile-stats"><span>${sources.length} извора</span><span>${relationsFor(e.id).length} записа односа</span><span>${caseLinks(e.id).length} повезаних предмета</span></div><div class="profile-hero-actions">${followButton(e.id)}${itemFeedLink(e.id)}<button type="button" data-action="contribute" data-kind="ispravka" data-entity="${esc(e.id)}">Пријави грешку</button></div></div></div><p class="profile-scope">Функција и повезаност саме по себи не утврђују одговорност. Улоге се односе на конкретне записе и предмете.</p><div class="profile-tabs" role="tablist" aria-label="Делови профила">${tabsHTML}</div><div class="profile-content">${panel('relations',`<div class="profile-intro-card"><span class="profile-kicker">01 / ПРЕГЛЕД</span><h2>Шта бележе извори.</h2><p>${esc(profileBio||'Опис није унет у овај избор извора.')}</p></div>${scene}`)}${card?panel('map',card):''}${panel('dossier',`${personDossierSections(e.id)}${fold('Тврдње и изворни пасуси',linkedEvidenceSections(e.id))}${fold('Истраживачки налази',investigationOverview(e.id))}`)}${panel('assets',`${registryLink}<details class="profile-fold" hidden><summary>Пријаве по годинама</summary><div data-profile-asset-timeline></div></details>${assets||'<p class="profile-empty">У овом избору нема посебних пријава имовине. То не утврђује да пријава нема.</p>'}`)}${panel('context',`${lupaTraces(e.id)}${fold('Предмети, новац и медији',context)}${fold('Јавни ставови и интеракције',publicActivitySection(e.id))}`)}${panel('sources',`<div class="profile-source-card"><span class="profile-kicker">ПОРЕКЛО ПОДАТАКА</span><h2>Проверите изворе. <small>${sources.length} извора</small></h2>${sourceIdentityNotice}${sourceGroups||(sourceIdentityNotice?'':'<p>Извори нису повезани са овим записом.</p>')}${credit?`<div class="asset-credit">Фотографија: ${esc(credit.author)} · <a href="${esc(credit.url)}" target="_blank" rel="noopener noreferrer">${esc(credit.license)}</a>.</div>`:''}</div>`)}</div></section>`;
    }
    return subjectProfilePage(e,metrics);
  }
  function linkedEvidenceSections(id) {
    const claims=(D.reviewFacts||[]).filter(f=>f.subjectIds.includes(id));
    if(!claims.length)return '';
    const labels=CLAIM_LABELS;
    const cards=list=>list.map(f=>`<article class="dossier-item" data-review-claim="${esc(f.id)}"><small>${esc(labels[f.claimClass]||'Тврдња извора')} · ${f.verificationStatus==='SOURCE_PASSAGE_CHECKED'?'Пасус проверен у сачуваном извору':'Чека проверу извора'}</small><p>${esc(f.text)}</p>${f.eventDates.filter(Boolean).length?`<small>Догађај или стање: ${f.eventDates.filter(Boolean).map(d=>esc(d)).join('; ')}</small>`:''}${sourceLinks(f.sourceIds)}<details><summary>Доказ и основ повезивања</summary><p>${esc(f.identityBasis)}</p>${f.sourceReviews.map(r=>`<blockquote>${esc(r.passage)}</blockquote><p>${esc(r.reason)}</p><small>${esc(r.location)}</small>`).join('')}<small>Запис: ${esc(f.id)}${f.reviewProvenance.decision==='PENDING'?' · Првобитни предлог чека преглед':''}${f.reviewProvenance.parentGeneration?.supersededParent?' · Историјски истраживачки предлог':''}</small></details></article>`).join('');
    const checked=claims.filter(f=>f.verificationStatus==='SOURCE_PASSAGE_CHECKED'),pending=claims.filter(f=>f.verificationStatus!=='SOURCE_PASSAGE_CHECKED');
    return `<section class="person-dossier linked-evidence" aria-label="Тврдње повезане са изворним пасусима"><header><div class="eyebrow">ИЗ КОРПУСА У ДОСИЈЕ</div><h3>Шта конкретно бележе извори.</h3><p>Провера пасуса потврђује шта извор пише. Истинитост навода и правна одговорност проверавају се одвојено.</p></header>${cards(checked)}${pending.length?`<details class="dossier-more"><summary>Повезани предлози који чекају проверу (${pending.length})</summary><p>Ово су истраживачки предлози, а не потврђене радње особе.</p>${cards(pending)}</details>`:''}</section>`;
  }
  function publicActivitySection(id=null){
    const activity=D.publicActivity;if(!activity)return '';
    const relevant=activity.records.filter(r=>!id||r.actorId===id||r.targetIds.includes(id)||(r.mentionedIds||[]).includes(id));
    const measured=activity.mediaObservations.filter(r=>!id||r.entityId===id||r.outletId===id);
    if(!relevant.length&&!measured.length)return '';
    const years=[...new Set([...relevant.map(r=>r.eventDate?.slice(0,4)),...measured.flatMap(r=>[r.periodStart.slice(0,4),r.periodEnd.slice(0,4)])].filter(Boolean))].sort().reverse();
    const year=id?'all':state.publicActivityYear||'all';
    const records=relevant.filter(r=>year==='all'||(year==='unknown'?!r.eventDate:r.eventDate?.startsWith(year)));
    const observations=measured.filter(r=>year==='all'||year!=='unknown'&&(r.periodStart.slice(0,4)<=year&&r.periodEnd.slice(0,4)>=year));
    const timeControl=id?'':`<label class="public-year">Период догађаја <select id="public-activity-year" aria-label="Период догађаја"><option value="all">Сви периоди</option>${years.map(y=>`<option value="${y}" ${year===y?'selected':''}>${y}</option>`).join('')}${relevant.some(r=>!r.eventDate)?`<option value="unknown" ${year==='unknown'?'selected':''}>Датум није утврђен</option>`:''}</select></label>`;
    const entityLink=ident=>`<a href="${entityRoute(E.get(ident))}">${esc(E.get(ident).name)}</a>`;
    const kinds={PUBLIC_POSITION:'Јавни став',CONGRATULATION:'Честитка',INSTITUTIONAL_ASSESSMENT:'Оцена институције',DECLARED_PURPOSE:'Изјављени циљ',MEETING:'Састанак'};
    const stances={SUPPORTIVE:'Подржавајући став',CRITICAL:'Критички став',NEUTRAL:'Неутралан став'};
    const events=records.map(r=>`<article class="public-event" id="public-${esc(r.id)}"><small>${r.eventDate?date(r.eventDate):'Датум догађаја није утврђен'} · ${esc(kinds[r.kind])}${stances[r.stance]?' · '+stances[r.stance]:''}${r.claimClass==='DISPUTED'?' · Оспорено':r.claimClass==='ALLEGATION'?' · Приписани навод':''}</small><h4>${entityLink(r.actorId)} → ${r.targetIds.length?r.targetIds.map(entityLink).join(', '):esc(r.targetName)}</h4>${id&&(r.mentionedIds||[]).includes(id)?'<p class="scope-badge">Особа је поменута у контексту; није разрешена као појединачни адресат поруке.</p>':''}<p>${esc(r.text)}</p>${r.declaredIntent?`<p class="declared-purpose"><strong>Наведен циљ актера:</strong> ${esc(r.declaredIntent)}</p>`:''}${sourceLinks(r.sourceIds)}<details><summary>Место у извору</summary><p>${esc(r.evidenceLocator)}</p>${r.roleContext?.length?`<h5>Функције и могуће преклапање са догађајем</h5>${r.roleContext.map(role=>`<p>${entityLink(role.entityId)}: ${esc(role.text)}<br><small>${date(role.from)} до ${date(role.to)}${role.overlap==='POSSIBLE'?' · преклапање је могуће, датуми нису довољно прецизни':''}</small>${sourceLinks(role.sourceIds)}</p>`).join('')}`:''}<small>Синтеза сачуваних изворних записа. ${r.caseId?`<a href="#/slucaj/${esc(r.caseId)}">Отвори повезани предмет</a>`:''}</small></details></article>`).join('');
    const tones={POSITIVE:'Позитиван тон',NEGATIVE:'Негативан тон',NEUTRAL:'Неутралан тон'};
    const monitoring=observations.map(r=>`<article class="public-event" data-observation="${esc(r.id)}"><small>${date(r.periodStart)} до ${date(r.periodEnd)} · ${r.measureKind==='TONE'?'КОДИРАНИ ТОН':r.measureKind==='EXPOSURE'?'МЕДИЈСКА ИЗЛОЖЕНОСТ':'МЕТРИКА ИЗВОРА'}</small><h4>${r.outletId&&E.has(r.outletId)?entityLink(r.outletId):esc(r.outletName)} → ${esc(r.targetName)}</h4><p><strong>${esc(r.tone?tones[r.tone]:'Удео према наведеној мери')}: ${esc(String(r.value))}${esc(r.unit)}</strong></p>${r.unit==='%'?`<meter class="public-meter" min="0" max="100" value="${esc(String(r.value))}" aria-label="${esc(r.finding)}">${esc(String(r.value))}%</meter>`:''}<p>${esc(r.finding)}</p><details><summary>Шта је мерено и колико је упоредиво</summary><p><strong>Основа процента:</strong> ${esc(r.denominator)}</p><p>${esc(r.methodology)}</p><p>${esc(r.limitations)}</p><small>${esc(r.evidenceLocator)}</small></details>${sourceLinks(r.sourceIds)}</article>`).join('');
    const changes=(activity.positionChanges||[]).filter(r=>!id||r.actorId===id||r.targetId===id);
    return `<section class="public-activity" aria-label="Јавни ставови, интеракције и медијски контекст"><header><div class="eyebrow">КО ГОВОРИ · О КОМЕ · КАДА</div><h3>Јавни ставови и медијски контекст.</h3><p>Говорник је одвојен од медија који преноси изјаву. Честитка, подршка, изјављени циљ и тон извештавања имају различито значење.</p>${id?'<a class="text-link" href="#/javne-izjave">Сви јавни ставови и мерења</a>':''}</header>${timeControl}<div class="public-events">${events||'<p class="scope-badge">Нема структурираних јавних изјава у овом избору.</p>'}</div>${observations.length?`<details class="public-monitoring" ${id?'':'open'}><summary>Медијски простор и тон: ${observations.length} мерења са периодима и изворима</summary><p>Простор посвећен актеру није исто што и позитиван тон. Збирна мерења нису приписана појединачним редакцијама.</p>${monitoring}</details>`:''}${changes.map(r=>`<aside class="public-event"><strong>Промена става за проверу</strong><p>${esc(r.question)}</p>${r.recordIds.map(rid=>`<a href="#public-${esc(rid)}" data-anchor="public-${esc(rid)}">Повезана изјава</a>`).join(' · ')}</aside>`).join('')}<p class="scope-badge">Образац подршке или критике може отворити питање о интересима и афилијацији. Мотив и контрола остају засебна питања за проверу.</p></section>`;
  }
  let assetRegisterCatalog=null,assetRegisterProgress=null,assetRegisterLoading=false,assetRegisterError='';
  let wholeRegistryPayload=null,wholeRegistryLoading=null,wholeRegistryVersion=null,organizationTaxonomyPayload=null;
  let registryDataDir='shared-data/';
  const organizationDataUrl=path=>new URL(registryDataDir+path,new URL('.',location.href)).href;
  function prepareOrganizationTaxonomy(taxonomy){
    if(!Number.isSafeInteger(taxonomy?.version)||!Array.isArray(taxonomy.dimensions)||taxonomy.dimensions.some(item=>typeof item.id!=='string'||typeof item.label!=='string'||typeof item.pattern!=='string'))return null;
    try{return {...taxonomy,dimensions:taxonomy.dimensions.map(item=>({...item,matcher:new RegExp(normalize(latin(item.pattern)))}))};}catch{return null;}
  }
  function applyOrganizationDimensions(entities,taxonomy){
    if(!taxonomy||!Array.isArray(taxonomy.dimensions))return;
    for(const entity of entities){if(!['institution','organization'].includes(entity.type))continue;const text=normalize(latin(entity.name||'')),categories=taxonomy.dimensions.filter(item=>item.matcher.test(text)).map(item=>item.id);entity.organizationCategories=categories;entity.organizationClassificationStatus=categories.length?'NAME_CANDIDATE':'UNCLASSIFIED';entity.organizationClassificationBasis=categories.length?'NAME_PATTERN':'UNKNOWN';}
  }
  function installWholeRegistryGraph(graph,taxonomy=organizationTaxonomyPayload){
    applyOrganizationDimensions(graph.entities,taxonomy);
    const byUrl=new Map(D.sources.map(s=>[s.url,s.id])),refs=new Map();
    for(const source of graph.sources){let id=byUrl.get(source.url);if(!id){id=source.id;D.sources.push(source);S.set(id,source);byUrl.set(source.url,id);}refs.set(source.id,id);}
    for(const incoming of graph.entities){
      const e={...incoming,sourceIds:incoming.sourceIds.map(id=>refs.get(id)),timeline:incoming.timeline.map(t=>({...t,sourceIds:t.sourceIds.map(id=>refs.get(id))}))};
      const obsolete=e.type==='person'&&e.registryRecord?'registry-person-'+e.registryRecord.id:null;
      if(obsolete&&obsolete!==e.id&&E.has(obsolete)){D.entities=D.entities.filter(x=>x.id!==obsolete);D.relations=D.relations.filter(r=>r.from!==obsolete&&r.to!==obsolete);E.delete(obsolete);}
      const current=E.get(e.id);
      if(current){for(const key of ['registryRecord','registrySummary','registrySearchText','roleCategories','organizationCategories','organizationClassificationStatus','organizationClassificationBasis'])if(key in e)current[key]=e[key];current.sourceIds=[...new Set([...current.sourceIds,...e.sourceIds])];const known=new Set(current.timeline.map(t=>JSON.stringify([t.date,t.text])));current.timeline.push(...e.timeline.filter(t=>!known.has(JSON.stringify([t.date,t.text]))));}
      else{D.entities.push(e);E.set(e.id,e);}
    }
    const key=r=>JSON.stringify([r.from,r.to,r.label,r.metadata?.validity?.from??null,r.metadata?.validity?.to??null]),existing=new Map(D.relations.map(r=>[key(r),r]));
    for(const incoming of graph.relations){const r={...incoming,sourceIds:incoming.sourceIds.map(id=>refs.get(id)),fromName:E.get(incoming.from).name,toName:E.get(incoming.to).name};const current=existing.get(key(r));if(!current){D.relations.push(r);existing.set(key(r),r);}else if(r.metadata?.appointingAuthorityName)current.metadata.appointingAuthorityName=r.metadata.appointingAuthorityName;}
    applyOrganizationDimensions(D.entities,taxonomy);const hasPersistedFacets=graph.entities.some(e=>Array.isArray(e.organizationCategories));
    const organizationCategoryLabels=taxonomy?.dimensions?.map(({id,label})=>({id,label}))||graph.organizationCategoryLabels||[];
    D.registryGraph={revision:graph.revision,roleCategories:graph.roleCategories,organizationCategoryLabels,organizationClassificationAvailable:Boolean(taxonomy||hasPersistedFacets&&organizationCategoryLabels.length),profileCount:graph.entities.filter(e=>e.type==='person').length,organizationCount:graph.entities.filter(e=>e.type!=='person').length,roleCount:graph.relations.filter(r=>r.metadata?.relationshipType==='APPOINTMENT').length,securitiesCount:graph.relations.filter(r=>r.metadata?.relationshipType==='DECLARED_SECURITIES').length};
    atlasModelCache={revision:null,model:null};actorMetricsIndex=null;
    registryAssetIndexCache={revision:null,index:null};
  }
  async function expandRegistryGraph(manifest){
    if(!Array.isArray(manifest.parts))return manifest;
    if(!Array.isArray(manifest.roleCategories)||!/^[a-f0-9]{64}$/.test(manifest.revision)||!globalThis.crypto?.subtle)throw Error('Граф регистра није доступан.');
    const graph={revision:manifest.revision,roleCategories:manifest.roleCategories,organizationCategoryLabels:manifest.organizationCategoryLabels||[],entities:[],relations:[],sources:[]},seen=new Set();
    for(const part of manifest.parts){if(!['entities','relations','sources'].includes(part.kind)||!/^[a-f0-9]{64}$/.test(part.sha256)||part.file!==`asset-register-graph-part-${part.sha256}.json`||seen.has(part.file))throw Error('Неисправан део графа.');seen.add(part.file);const response=await fetch(organizationDataUrl(part.file));if(!response.ok)throw Error('Део графа није доступан.');const bytes=await response.arrayBuffer(),digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==part.sha256)throw Error('Део графа не одговара снимку.');const items=JSON.parse(new TextDecoder().decode(bytes));if(!Array.isArray(items))throw Error('Неисправан део графа.');graph[part.kind].push(...items);}
    if(!manifest.counts||!['entities','relations','sources'].every(k=>Number.isSafeInteger(manifest.counts[k])&&manifest.counts[k]===graph[k].length))throw Error('Непотпун граф регистра.');
    const entities=new Set(graph.entities.map(e=>e.id)),sources=new Set(graph.sources.map(s=>s.id));if(graph.entities.some(e=>!Array.isArray(e.sourceIds)||!Array.isArray(e.timeline)||e.sourceIds.some(id=>!sources.has(id))||e.timeline.some(t=>!Array.isArray(t.sourceIds)||t.sourceIds.some(id=>!sources.has(id))))||graph.relations.some(r=>!entities.has(r.from)||!entities.has(r.to)||!Array.isArray(r.sourceIds)||r.sourceIds.some(id=>!sources.has(id))))throw Error('Непотпун граф регистра.');
    return graph;
  }
  let wholeRegistryExplicit=false;
  function refreshWholeRegistry(explicit=false){
    if(wholeRegistryLoading){
      if(explicit&&!document.hidden)wholeRegistryExplicit=true;
      return wholeRegistryLoading;
    }
    if(document.hidden||(!explicit&&document.querySelector('dialog[open]')))return Promise.resolve();
    wholeRegistryExplicit=explicit;
    wholeRegistryLoading=loadWholeRegistry().finally(()=>{wholeRegistryLoading=null;wholeRegistryExplicit=false;});
    return wholeRegistryLoading;
  }
  async function loadWholeRegistry(){
    if(routeSlice&&(!wholeRegistryExplicit||!await hydrateRouteSlice()))return;
    try{if(!organizationTaxonomyPayload){try{const taxonomyResponse=await fetch(new URL('organization-dimensions.json',new URL('.',location.href)).href);if(taxonomyResponse.ok)organizationTaxonomyPayload=prepareOrganizationTaxonomy(await taxonomyResponse.json());}catch{}}let response=await fetch(organizationDataUrl('asset-register-graph.json'));if(!response.ok&&response.status!==304&&!registryDataDir){registryDataDir='shared-data/';response=await fetch(organizationDataUrl('asset-register-graph.json'));}if(response.status===304||!response.ok)return;const manifest=await response.json(),version=Array.isArray(manifest.parts)?JSON.stringify([manifest.revision,manifest.roleCategories,manifest.counts,manifest.parts]):manifest.revision;if(version&&version===wholeRegistryVersion)return;const graph=await expandRegistryGraph(manifest);if(!['entities','relations','sources','roleCategories'].every(k=>Array.isArray(graph[k])))return;if(document.hidden||(!wholeRegistryExplicit&&document.querySelector('dialog[open]')))return;wholeRegistryPayload=graph;wholeRegistryVersion=version;installWholeRegistryGraph(graph,organizationTaxonomyPayload);if(!document.querySelector('dialog[open]')){const active=document.activeElement?.id,results=document.getElementById('directory-results'),route=location.hash.split('/')[1];if(results&&['directory-search','directory-related-query'].includes(active)&&['ljudi','subjekti'].includes(route)){results.innerHTML=route==='ljudi'?peopleResults():entityResults();localize(results);}else render(false);}else wholeRegistryRenderPending=true;}
    catch{}
  }
  // Search snapshots the data already loaded. A registry route or the
  // explicit search expansion can hydrate it; merely opening search cannot.
  const registryLightRoutes=new Set(['','signali','metodologija','o-projektu','arhiva','obrasci','zakljucci','uporedi','praznine','rokovi','veze-kroz-vreme','slucajevi','brojke','novo','mediji']);
  let wholeRegistryRenderPending=false;
  function maybeRefreshWholeRegistry(){
    if(routeSlice)return;
    const route=location.hash.replace(/^#\/?/,'').split(/[/?]/)[0];
    if(!registryLightRoutes.has(route))refreshWholeRegistry();
  }
  setInterval(maybeRefreshWholeRegistry,30000,true);
  const assetRegisterRecords=new Map();
  const registryEnrichments=new Map();
  const registryConnections=new Map(),registryConnectionPages=new Map();
  let assetRegisterLookup=new Map();
  let assetRegisterQuery='',assetRegisterPageNumber=0;
  async function loadAssetRegister(kind=null,id=null){
    if(assetRegisterLoading)return;
    assetRegisterLoading=true;
    try{
      if(!assetRegisterCatalog){const response=await fetch('asset-register-index.json');if(!response.ok)throw Error('Индекс регистра још није направљен.');assetRegisterCatalog=await response.json();assetRegisterLookup=new Map(assetRegisterCatalog.records.map(r=>[r.kind+':'+r.id,r]));}
      const progress=await fetch('asset-register-progress.json');if(progress.ok)assetRegisterProgress=await progress.json();
      if(id&&['person','organization','declaration'].includes(kind)&&/^\d+$/.test(id)&&!assetRegisterRecords.has(kind+':'+id)){
        assetRegisterRecords.set(kind+':'+id,await fetchAssetRegisterRecord(kind,id));
      }
    }catch(error){assetRegisterError=error.message;}finally{assetRegisterLoading=false;if(location.hash.startsWith('#/registar-imovine'))render(false);}
  }
  setInterval(()=>{
    const [route,kind,id]=location.hash.replace(/^#\/?/,'').split('/');
    if(!route){refreshRegistryHomeCoverage();return;}
    if(route!=='registar-imovine')return;
    for(const [key,value] of assetRegisterRecords)if(value.pending)assetRegisterRecords.delete(key);
    if(kind==='organization')registryConnections.delete(id+':'+(registryConnectionPages.get(id)||0));
    loadAssetRegister(kind,id);
  },30000);
  function installRegistryGraph(record){
    const linkedActor=D.entities.find(e=>e.type==='person'&&e.registryRecord?.id===record.id);
    const ident=record.entityId&&E.has(record.entityId)?record.entityId:linkedActor?.id||'registry-person-'+record.id,sid='registry-source-person-'+record.id;
    const previous=registryEnrichments.get(record.id);
    const functions=new Map([...(previous?.functions||[]),...(record.functions||[])].map(f=>[JSON.stringify([f.organizationId,f.role,f.from,f.to]),f]));
    record={...previous,...record,functions:[...functions.values()]};registryEnrichments.set(record.id,record);
    if(!S.has(sid)){const source={id:sid,title:'Имовина и функције: '+record.name,publisher:'Imovina funkcionera',url:record.url,publishedAt:null,checkedAt:record.retrievedAt.slice(0,10),kind:'registry-mirror',note:'Прочитан приказ огледала; оригинал Агенције није независно проверен.'};D.sources.push(source);S.set(sid,source);}
    if(!E.has(ident)){const person={id:ident,name:record.name,type:'person',role:'Функционер у јавном регистру; улоге и периоди су наведени уз везе.',bio:'Регистарски идентитет '+record.id+'. Није спојен са постојећим актером само на основу имена.',timeline:[],sourceIds:[sid],registryRecord:{kind:'person',id:record.id}};D.entities.push(person);E.set(ident,person);}
    const known=new Map((D.assetDeclarations?.profiles||[]).flatMap(p=>(p.functions||[]).filter(f=>f.entityId).map(f=>[f.organizationId,f.entityId])));
    (record.functions||[]).forEach((f,index)=>{
      const target=known.get(f.organizationId)||'registry-organization-'+f.organizationId;
      if(!E.has(target)){const organization={id:target,name:f.organizationName,type:'organization',role:'Организација наведена уз функцију у регистру.',bio:'Регистарски запис; правни идентитет и врста организације нису независно разјашњени.',timeline:[],sourceIds:[sid],registryRecord:{kind:'organization',id:f.organizationId}};D.entities.push(organization);E.set(target,organization);}
      const label='функција према регистру: '+(f.displayRole||f.role),rid='registry-role-'+encodeURIComponent(JSON.stringify([record.id,f.organizationId,f.role,f.from,f.to]));
      if(!D.relations.some(r=>r.id===rid||r.from===ident&&r.to===target&&r.label===label&&r.metadata?.validity?.from===f.from&&r.metadata?.validity?.to===f.to))D.relations.push({id:rid,from:ident,to:target,fromName:E.get(ident).name,toName:E.get(target).name,label,period:f.from+' до '+(f.to||'престанак није наведен'),asOf:record.retrievedAt.slice(0,10),kind:'documented',claimClass:'FACT',verificationStatus:'SECONDARY_REGISTER_DISPLAY',description:'Однос је наведен у огледалу регистра. Отворен крај није независна потврда садашње функције. Ово није доказ политичке контроле или незаконитости.',sourceIds:[sid],evidenceLocator:'Функције / '+f.role+' / '+f.organizationName,metadata:{relationshipType:'APPOINTMENT',validity:{from:f.from,to:f.to,precision:'DAY',basis:'Период наведен у огледалу регистра.'},observedAt:record.retrievedAt.slice(0,10),ownershipShare:null,legalRole:null}});
    });
    atlasModelCache={revision:null,model:null};actorMetricsIndex=null;return ident;
  }
  // The local server answers one page at a time from SQLite; the static edition ships one file per organisation.
  const staticConnections=new Map();
  async function fetchRegistryConnections(id,offset,limit){
    try{const response=await fetch(`asset-register-connections-${id}.json?offset=${offset}&limit=${limit}`);
      if(response.ok&&(response.headers.get('content-type')||'').includes('json'))return await response.json();}catch{}
    if(!staticConnections.has(id))staticConnections.set(id,fetch(`registry-connections/${id}.json`).then(response=>{
      if(response.status===404)return {status:'INDEXED',organizationId:String(id),records:[],totalRoles:0,totalPeople:0};
      if(!response.ok)throw Error('Подаци о везама нису доступни.');return response.json();}));
    let all;try{all=await staticConnections.get(id);}catch(error){staticConnections.delete(id);throw error;}
    const records=(all.records||[]).slice(offset,offset+limit);
    return {...all,records,offset,limit,hasMore:offset+records.length<(all.records||[]).length};
  }
  async function loadRegistryConnections(id,page){
    const key=id+':'+page;if(registryConnections.has(key))return;
    registryConnections.set(key,{loading:true});
    try{registryConnections.set(key,await fetchRegistryConnections(id,page*100,100));}
    catch(error){registryConnections.set(key,{error:error.message});}
    if(location.hash.startsWith('#/registar-imovine/organization/'+id))render(false);
  }
  function registryConnectionsSection(id,showGraph=false){
    const page=registryConnectionPages.get(id)||0,key=id+':'+page,model=registryConnections.get(key);
    if(!model){loadRegistryConnections(id,page);return '<p role="status">Повезивање функција из преузетих профила...</p>';}
    if(model.loading)return '<p role="status">Учитавање повезаних профила...</p>';
    if(model.error)return `<p>${esc(model.error)}</p>`;
    const rows=model.records||[];
    let body=rows.map(r=>`<article class="asset-report"><a href="#/registar-imovine/person/${esc(r.profile_id)}">${esc(r.name)}</a><p>${esc(r.display_role)} · ${date(r.valid_from)} до ${r.valid_to?date(r.valid_to):'престанак није наведен'}</p><a href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">Извор функције</a></article>`).join('');
    if(showGraph&&rows.length){
      for(const r of rows){const row=assetRegisterLookup.get('person:'+r.profile_id);installRegistryGraph({id:r.profile_id,entityId:row?.entityId,name:r.name,url:r.source_url,sourceSha256:r.source_sha256,retrievedAt:r.retrieved_at,functions:[{organizationId:id,organizationName:r.organization_name,role:r.role,displayRole:r.display_role,from:r.valid_from,to:r.valid_to}]});}
      const known=(D.assetDeclarations?.profiles||[]).flatMap(p=>p.functions||[]).find(f=>f.organizationId===id&&f.entityId);
      const focus=known?.entityId||'registry-organization-'+id;
      if(state.graphFocus!==focus){state.graphCase='all';state.graphKind='all';state.graphRelation='all';state.graphYear='all';state.graphCompare=false;state.graphDepth=1;}
      body=graphPage(focus);
    }
    return `<section class="asset-declarations"><h3>Ко је још имао функцију овде.</h3><p>${model.totalPeople??'Непознато'} преузетих профила · ${model.totalRoles??'Непознато'} записа функција. Периоди су приказани уз сваку везу; различити мандати не значе заједнички рад.</p><a href="#/registar-imovine/organization/${esc(id)}/${showGraph?'':'mreza'}">${showGraph?'Прикажи списак':'Прикажи повезане људе на мрежи'}</a>${body||'<p>За овај орган још нема индексираних функција из преузетих профила.</p>'}<button data-action="registry-connections-prev" data-id="${esc(id)}" ${page===0?'disabled':''}>Претходне везе</button> <button data-action="registry-connections-next" data-id="${esc(id)}" ${!model.hasMore?'disabled':''}>Следеће везе</button><p>Обухват расте током увоза. Ово су наведене функције, не закључци о контроли, сарадњи или кривици.</p></section>`;
  }
  function registryFundingSection(record){
    const screen=record.fundingScreen;if(!screen||screen.status==='NO_PURCHASE_ITEM_EXTRACTED'&&!screen.comparisons?.length)return '';
    const comparisons=(screen.comparisons||[]).map(c=>{
      const headline=c.status==='DOCUMENTED_FUNDING_GAP'?'Документована средства не објашњавају целу уплату':c.status==='DOCUMENTED_FLOWS_COVER_PAYMENT'?'Документовани токови покривају ову уплату':c.status==='FUNDING_DOCUMENTATION_INCOMPLETE'?'Проверити додатне изворе финансирања':'Подаци за поређење нису довољно усаглашени';
      return `<article class="asset-report"><h4>${esc(c.assetReference)}</h4><strong>${headline}</strong>${c.uncoveredInDocuments?`<p>Уплата: ${esc(c.personalPayment)} ${esc(c.currency)} · непокривено у документацији: ${esc(c.uncoveredInDocuments)} ${esc(c.currency)}</p>`:''}${c.differenceAgainstCollectedComponents?`<p>Уплата: ${esc(c.personalPayment)} ${esc(c.currency)} · познате компоненте финансирања: ${esc(c.documentedFundingComponents)} ${esc(c.currency)} · разлика за разјашњење: ${esc(c.differenceAgainstCollectedComponents)} ${esc(c.currency)}</p>`:''}${c.linkBasis?`<details><summary>Зашто су ови извори повезани</summary><p>${esc(c.linkBasis)}</p></details>`:''}${(c.notes||[]).map(t=>`<p>${esc(t)}</p>`).join('')}${(c.missing||[]).map(t=>`<p>${esc(t)}</p>`).join('')}${(c.limitations||[]).map(t=>`<p>${esc(t)}</p>`).join('')}${c.caseId&&C.has(c.caseId)?`<a href="#/slucaj/${esc(c.caseId)}">Предмет, објашњење и поступање институција</a>`:''}</article>`;
    }).join('');
    const sources=(screen.sources||[]).map(s=>`<p><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.title||s.id)}</a> · ${esc(s.locator)}</p><blockquote>${esc(s.passage)}</blockquote>`).join('');
    const pending=screen.status==='FINANCING_NOT_RECONSTRUCTED'?`<h3>Финансирање пријављене куповине није реконструисано.</h3><p>Ставки са наведеном куповином: ${screen.purchaseItems}. ${screen.annualIncomeDisplay?'Годишњи приход по приказу извора: '+esc(screen.annualIncomeDisplay.replace('mil.','милиона'))+'.':''}</p><h4>Документи који недостају за поређење</h4><ul>${screen.missing.map(text=>`<li>${esc(text)}</li>`).join('')}</ul>${screen.limitations.map(text=>`<p>${esc(text)}</p>`).join('')}`:screen.status==='INPUT_NEEDS_REVIEW'?`<h3>Подаци о финансирању чекају проверу.</h3>${screen.missing.map(t=>`<p>${esc(t)}</p>`).join('')}`:'';
    return `<section class="asset-declarations"><div class="eyebrow">ПОРЕКЛО ФИНАНСИРАЊА / ПИТАЊЕ ЗА ПРОВЕРУ</div>${comparisons}${sources}${pending}<p>Цена, лични део плаћања, новчани токови и њихови датуми везују се за исту куповину. Заставица означава питање за истрагу, не утврђену корупцију.</p></section>`;
  }
  function registryDeclaredTablesSection(record){
    if(!record.publicDetailTables)return '';
    const labels={income:'Пријављени приходи и исплатиоци',vehicles:'Возила',securities:'Акције и удели'};
    const headers={'Funkcija i organ':'Функција и орган','Izvor':'Извор','Iznos':'Износ','Godišnje':'Годишње','Pravno lice':'Правно лице','Vrsta':'Врста','Broj / udeo':'Број / удео','Nominalna vrednost':'Номинална вредност','Marka i model':'Марка и модел','Godište':'Годиште','Osnov sticanja':'Основ стицања','U prijavama od':'У пријавама од'};
    return `<section class="asset-declarations"><h3>Детаљи изабране пријаве.</h3><p>Пријава ${esc(record.selectedReportId)}. Пријављена стопа прихода није доказ стварно примљеног новца. Годишњи приказ може бити прерачун извора; номинална вредност хартија није тржишна вредност или контролни удео.</p>${Object.entries(labels).map(([key,label])=>{const table=record.publicDetailTables[key]||{status:'UNKNOWN'};return `<details ${key==='income'?'open':''}><summary>${label} · ${table.status==='PARSED'?table.rows.length:table.status==='EMPTY_REPORTED'?'извор наводи да нема':'није издвојено'}</summary>${table.status==='PARSED'?`<div class="asset-table-scroll"><table><thead><tr>${table.headers.map(h=>`<th>${esc(headers[h]||h)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(row=>`<tr>${row.map(c=>`<td data-original-source>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:table.status==='EMPTY_REPORTED'?'<p>У овој пријави извор изричито наводи да нема ових ставки.</p>':'<p>Ова табела није издвојена из сачуваног приказа. Непознато није нула.</p>'}</details>`;}).join('')}</section>`;
  }
  function assetRegisterPage(kind=null,id=null,showGraph=false,selectedReport=null){
    if(kind==='nelogicnosti')return '<p><a href="#/registar-imovine">Цео регистар</a></p><div id="asset-checks-mount"><p role="status">Учитавање листе питања за проверу...</p></div>';
    if(!assetRegisterCatalog&&!assetRegisterError){loadAssetRegister(kind,id);return '<p role="status">Учитавање целог индекса регистра...</p>';}
    if(assetRegisterError)return `<p role="status">${esc(assetRegisterError)}</p>`;
    const catalog=assetRegisterCatalog,progress=assetRegisterProgress;
    const status=`<p class="scope-badge">Индекс: ${catalog.counts.person.toLocaleString('sr-RS')} профила и ${catalog.counts.organization.toLocaleString('sr-RS')} органа. Преузето страница: ${progress?.queue.done||0}. На чекању: ${progress?.queue.pending||0}. Неуспешно: ${progress?.queue.failed||0}. ${progress?.running?'Увоз је активан.':'Увоз тренутно није активан.'}</p><p>Индекс није исто што и обрађена пријава. Имена из URL-а су приближне ознаке; пуно изворно име се чита из преузетог профила. Присуство у регистру не означава неправилност.</p>`;
    const checksLink='<p><a href="#/registar-imovine/nelogicnosti">Нелогичности у имовинским пријавама: листа питања за проверу →</a></p>';
    const row=id?assetRegisterLookup.get(kind+':'+id):null;
    if(row){
      const record=assetRegisterRecords.get(kind+':'+id);
      if(!record){loadAssetRegister(kind,id);return status+'<p role="status">Учитавање локално преузетог записа...</p>';}
      const source=`<a href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">Отвори изворни профил</a>`+(kind==='person'&&record.functions?.length?` · <a href="#/registar-imovine/person/${esc(id)}/mreza">Прикажи функције на мрежи</a>`:'');
      if(record.pending)return status+`<h2>${esc(row.label)}</h2><p>Овај запис је у целокупном реду за увоз; детаљи још нису преузети.</p>${source}`+(kind==='organization'?registryConnectionsSection(id,showGraph):'');
      if(record.parseStatus==='FAILED')return status+`<h2>${esc(row.label)}</h2><p>Страница је сачувана, али подаци још нису издвојени. Потребна је провера формата.</p>${source}`;
      if(kind==='person'&&selectedReport){
        const summary=(record.reports||[]).find(r=>r.id===selectedReport);
        if(!summary)return '<p>Пријава није повезана са овим профилом у преузетом извору.</p>';
        let detail=record.selectedReportId===selectedReport?record:assetRegisterRecords.get('declaration:'+selectedReport);
        if(!detail){loadAssetRegister('declaration',selectedReport);return '<p role="status">Учитавање локалног приказа пријаве...</p>';}
        if(detail.pending)return `<p>Детаљи ове историјске пријаве чекају преузимање. Збирни подаци су већ доступни на профилу.</p><a href="#/registar-imovine/person/${esc(id)}">Назад на профил</a>`;
        if(detail.parseStatus==='FAILED'||detail.kind==='declaration'&&detail.profileId!==id)return '<p>Приказ пријаве захтева проверу извора.</p>';
        const items=registryDeclaredTablesSection(detail)+registryFundingSection(detail)+(detail.propertyItems||[]).map(item=>`<article class="asset-report"><strong>${esc(item.typeDisplay)}</strong><p>Површина: ${esc(item.areaDisplay)} · удео: ${esc(item.shareDisplay)}</p><p>Основ стицања по приказу: ${esc(item.acquisitionDisplay)}</p><small>У пријавама од: ${esc(item.firstReportedDisplay)}</small></article>`).join('');
        return `<section class="asset-declarations"><a href="#/registar-imovine/person/${esc(id)}">Назад на профил</a><h2>${esc(record.name)} · пријава ${date(summary.filedAt)}</h2><p>${summary.filingType?`Врста пријаве: ${esc(filingTypeLabel(summary.filingType))} · `:''}Непокретности: ${summary.propertyCount} · објекти ${esc(summary.buildingsDisplay)} · земљиште ${esc(summary.landDisplay)} · возила ${esc(summary.vehiclesDisplay)}</p><p>Годишњи приход по приказу: ${esc(summary.annualIncomeDisplay.replace('mil.','милиона'))}</p><h3>Приказ непокретности у изабраној пријави</h3>${items||'<p>Ставке непокретности нису издвојене из овог приказа.</p>'}<p>Ово је снимак једне пријаве, не збир имовине кроз године. Датум првог појављивања у пријавама није аутоматски датум стицања.</p><a href="${esc(summary.originalUrl)}" target="_blank" rel="noopener noreferrer">Оригинал Агенције</a> · <a href="${esc(summary.sourceUrl)}" target="_blank" rel="noopener noreferrer">Приказ извора</a></section>`;
      }
      if(kind==='person'&&showGraph){const focus=installRegistryGraph(record);if(state.graphFocus!==focus){state.graphCase='all';state.graphKind='all';state.graphRelation='all';state.graphYear='all';state.graphDepth=1;}return `<p><a href="#/registar-imovine/person/${esc(id)}">Назад на пријаве</a> · Везе према регистру, са периодима и извором.</p>`+graphPage(focus);}
      const functions=(record.functions||[]).map(f=>`<article class="asset-report"><strong>${esc(f.displayRole||f.role)}</strong><p><a href="#/registar-imovine/organization/${esc(f.organizationId)}">${esc(f.organizationName)}</a></p><small>${date(f.from)} до ${f.to?date(f.to):'престанак није наведен'}</small></article>`).join('');
      const reports=registryDeclaredTablesSection(record)+registryFundingSection(record)+(record.reports||[]).slice().reverse().map(r=>`<article class="asset-report"><strong>${date(r.filedAt)}</strong>${r.filingType?`<p>Врста пријаве: ${esc(filingTypeLabel(r.filingType))}</p>`:''}<p>Непокретности: ${r.propertyCount} · објекти ${esc(r.buildingsDisplay)} · земљиште ${esc(r.landDisplay)} · возила ${esc(r.vehiclesDisplay)}</p><p>Приход по приказу: ${esc(r.annualIncomeDisplay.replace('mil.','милиона'))}</p><a href="#/registar-imovine/person/${esc(id)}/prijava/${esc(r.id)}">Приказ пријаве у Досијеу</a> · <a href="${esc(r.originalUrl)}" target="_blank" rel="noopener noreferrer">Оригинал пријаве</a></article>`).join('');
      const members=(record.linkedPublicProfiles||[]).map(r=>{const actor=assetRegisterLookup.get('person:'+r.id);return actor?`<li><a href="#/registar-imovine/person/${esc(r.id)}">${esc(actor.label)}</a></li>`:'';}).join('');
      if(kind==='organization')return status+`<section class="asset-declarations"><a href="#/registar-imovine">Цео регистар</a><h2>${esc(record.name)}</h2>${source}<p>Орган или организација у евиденцији извора. Прочитано ${date(record.retrievedAt.slice(0,10))}.</p>${registryConnectionsSection(id,showGraph)}<details><summary>Линкови са саме странице органа</summary>${members?`<ul>${members}</ul>`:'<p>Линкови ка профилима нису издвојени из ове странице.</p>'}</details></section>`;
      return status+`<section class="asset-declarations"><a href="#/registar-imovine">Цео регистар</a><h2>${esc(record.name)}</h2>${source}${row.entityId?` · <a href="#/osoba/${esc(row.entityId)}">Повезани досије</a>`:''}<p>Прочитано ${date(record.retrievedAt.slice(0,10))}. Приказ огледала регистра; оригинал Агенције није независно проверен.</p>${window.DOSIJE_ASSET_DECLARATIONS_VIEW?window.DOSIJE_ASSET_DECLARATIONS_VIEW.render(record,{base:'#/registar-imovine/person/'+id,links:window.DOSIJE_ASSET_DECLARATIONS_VIEW.related?.(record,{cases:D.cases,name:ident=>E.get(ident)?.name||'',entityId:row.entityId||null}),reviews:window.DOSIJE_ASSET_REVIEWS||null,articles:(window.DOSIJE_ASSET_ARTICLES||{})[id]||null}):''}<h3>Функције и органи</h3>${functions||'<p>Списак функција није издвојен из овог приказа.</p>'}<h3>Пријаве кроз време</h3>${reports||`<p>${record.reportStatus==='NO_PUBLIC_REPORTS'?'Извор изричито наводи да нема јавно приказане пријаве.':'Пријаве нису издвојене; то није доказ да их нема.'}</p>`}${registryPersonChangesHtml(record)}${members?`<details><summary>Линкови ка профилима на страници органа</summary><ul>${members}</ul><p>Ово су везе са странице извора; за конкретну функцију проверити запис и период.</p></details>`:''}</section>`;
    }
    const query=normalize(assetRegisterQuery),matches=catalog.records.filter(r=>!query||normalize(r.label+' '+r.id).includes(query));
    const pages=Math.max(1,Math.ceil(matches.length/50));assetRegisterPageNumber=Math.min(assetRegisterPageNumber,pages-1);
    const cards=matches.slice(assetRegisterPageNumber*50,assetRegisterPageNumber*50+50).map(r=>`<article class="asset-person"><a href="#/registar-imovine/${r.kind}/${esc(r.id)}">${esc(r.label)}</a><small> · ${r.kind==='person'?'Профил функционера':'Орган или организација'} · број ${esc(r.id)}</small>${r.entityId?` · <a href="#/osoba/${esc(r.entityId)}">Повезани досије</a>`:''}</article>`).join('');
    return status+checksLink+`<form id="asset-register-search"><label>Претрага свих профила и органа <input name="query" value="${esc(assetRegisterQuery)}" placeholder="Име, назив или број у регистру"></label><button type="submit">Претражи</button></form><p>Резултата: ${matches.length.toLocaleString('sr-RS')} · страна ${assetRegisterPageNumber+1} од ${pages}</p>${cards}<button data-action="asset-register-prev" ${assetRegisterPageNumber===0?'disabled':''}>Претходна</button> <button data-action="asset-register-next" ${assetRegisterPageNumber+1>=pages?'disabled':''}>Следећа</button>`;
  }
  function assetDeclarationSection(id=null) {
    const entityLink=ident=>`<a href="${entityRoute(E.get(ident))}">${esc(E.get(ident).name)}</a>`;
    const profiles=(D.assetDeclarations?.profiles||[]).filter(p=>!id||p.entityId===id);
    if(!profiles.length)return '';
    const cards=profiles.map(p=>{
      const reports=[...p.reports].sort((a,b)=>b.filedAt.localeCompare(a.filedAt)||b.id.localeCompare(a.id));
      const latest=reports[0];
      const functions=(p.functions||[]).map(f=>`<article class="asset-report"><strong>${esc(f.displayRole||f.role)}</strong><p>${f.entityId?entityLink(f.entityId):esc(f.organizationName)}</p><small>${date(f.from)} до ${f.to?date(f.to):'престанак није наведен у извору'}</small><p>Запис огледала регистра, прочитан ${date(p.retrievedAt)}. Отворен крај није независна потврда садашњег мандата.</p></article>`).join('');
      const rows=reports.map(r=>`<article class="asset-report"><strong>${date(r.filedAt)}</strong><p>Непокретности: ${r.propertyCount} · објекти ${esc(r.buildingsDisplay)} · земљиште ${esc(r.landDisplay)}</p><p>Возила: ${esc(r.vehiclesDisplay)} · годишњи приход по приказу: ${esc(r.annualIncomeDisplay.replace('mil.','милиона'))}</p><a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener noreferrer">Приказ пријаве</a> · <a href="${esc(r.originalUrl)}" target="_blank" rel="noopener noreferrer">Оригинал Агенције</a></article>`).join('');
      const changesHtml=reports.length>1?assetChangesSection({officialId:p.officialId,reports:p.reports}):'';
      return `<article class="asset-person"><h4>${entityLink(p.entityId)}</h4>
        <div class="asset-summary"><strong>Непокретности: ${latest.propertyCount}</strong><span>Објекти ${esc(latest.buildingsDisplay)}</span><span>Пријава ${date(latest.filedAt)}</span></div>
        <p>Пријава: ${reports.length} · ${date(reports[reports.length-1].filedAt)} до ${date(latest.filedAt)} · разлика за проверу: ${p.changes?.length||0}</p>
        <p><a href="#/registar-imovine/person/${esc(p.officialId)}">Пун преглед пријава и нелогичности за проверу →</a></p>
        <details><summary>Имовинска хронологија и извори</summary>${rows}</details>
        ${changesHtml?`<details><summary>Промене између пријава</summary>${changesHtml}</details>`:''}
        <details><summary>Функције, органи и периоди</summary>${functions||'<p>У преузетом приказу нема засебног списка функција. То није доказ да функција није било.</p>'}</details>
        <details><summary>Повезани предмети и питање за проверу</summary><p>Да ли се промена броја, удела или површине поклапа са документованом одлуком или трансакцијом? Датум пријаве није датум стицања. Веза са предметом показује истог актера, а не порекло имовине.</p>${p.caseIds.map(cid=>`<a href="#/slucaj/${esc(cid)}">${esc(C.get(cid)?.title||cid)}</a>`).join(' · ')||'<p>Нема повезаних предмета у овом скупу.</p>'}</details>
        <details><summary>Идентитет и ограничења извора</summary><p>${esc(p.identityBasis)}</p><p>Број у регистру: ${esc(p.officialId)}. Преузето ${date(p.retrievedAt)}. Прочитан је приказ огледала; оригинали Агенције још нису независно проверени.</p></details>${sourceLinks(p.sourceIds)}</article>`;
    }).join('');
    return `<section class="asset-declarations" aria-label="Пријављена имовина кроз време"><header><div class="eyebrow">ИМОВИНА · ПРИХОДИ · ВРЕМЕ</div><h3>Шта је пријављено и шта се мењало.</h3><p>Свака пријава је засебан снимак. Површине се не сабирају кроз године. Приходи су заокружени прикази извора, без наше процене вредности или порекла имовине.</p>${id?'<a href="#/imovina">Све повезане имовинске пријаве</a>':''}</header>${cards}<p><a href="https://imovina-funkcionera.online/o-podacima" target="_blank" rel="noopener noreferrer">Методологија извора</a> · Промене могу потицати од промета, исправке или различитих образаца. Пријављена имовина није налаз незаконитости.</p></section>`;
  }
  let registryAssetPageNumber=0,declarationDetailsLoading='';
  const declarationDetailsLoaded=new Set();
  let registryAssetIndexCache={revision:null,index:null};
  // Довлачи локалне записе регистра кроз постојеће руте, без нове паралелне истине.
  const assetRecordRequests=new Set();
  async function ensureAssetRecords(requests){
    let changed=false;
    for(const [kind,id] of requests){
      if(!['person','organization','declaration'].includes(kind)||!/^\d+$/.test(id))continue;
      const key=kind+':'+id;
      if(assetRegisterRecords.has(key)||assetRecordRequests.has(key))continue;
      assetRecordRequests.add(key);
      try{assetRegisterRecords.set(key,await fetchAssetRegisterRecord(kind,id));}
      catch{assetRegisterRecords.set(key,{pending:true});}
      finally{assetRecordRequests.delete(key);}
      changed=true;
    }
    if(changed&&(location.hash.startsWith('#/imovina')||location.hash.startsWith('#/registar-imovine')||location.hash.startsWith('#/osoba')))render(false);
  }
  function registryAssetIndex(){
    const logic=window.DOSIJE_ASSET_LOGIC;if(!logic)return null;
    if(registryAssetIndexCache.revision===D.meta.revision&&registryAssetIndexCache.index)return registryAssetIndexCache.index;
    const index=logic.buildRegistryIndex(D.entities,D.relations,normalize);
    registryAssetIndexCache={revision:D.meta.revision,index};
    return index;
  }
  function declarationItemLists(reportId,officialId){
    const logic=window.DOSIJE_ASSET_LOGIC;if(!logic)return null;
    let record=assetRegisterRecords.get('declaration:'+reportId);
    if(!record&&officialId){const person=assetRegisterRecords.get('person:'+officialId);if(person&&String(person.selectedReportId)===String(reportId))record=person;}
    return record?logic.itemLists(record):null;
  }
  function assetChangePairHtml(diff){
    const income=value=>String(value??'').replace('mil.','милиона');
    const summaryChanged=diff.summary.some(s=>s.changed);
    const summaryLine=diff.summary.map(s=>{
      const label={propertyCount:'Непокретности',buildings:'Објекти',land:'Земљиште',vehicles:'Возила',income:'Приход по приказу'}[s.label];
      const from=s.label==='income'?income(s.from):s.from,to=s.label==='income'?income(s.to):s.to;
      return `<span class="${s.changed?'asset-changed':''}">${label}: ${esc(from??'није наведено')} → ${esc(to??'није наведено')}</span>`;
    }).join(' · ');
    const listBlock=(title,items,className,render)=>items&&items.length?`<div class="asset-change-group ${className}"><strong>${title}: ${items.length}</strong><ul>${items.slice(0,8).map(render).join('')}${items.length>8?`<li>… и још ${items.length-8}</li>`:''}</ul></div>`:'';
    const group=(state,addedTitle,removedTitle,renderAdded,renderRemoved,changedTitle,renderChanged)=>{
      if(state.state==='both'){
        return listBlock(addedTitle,state.added,'added',renderAdded)+listBlock(removedTitle,state.removed,'removed',renderRemoved)
          +(state.changed&&state.changed.length?`<div class="asset-change-group changed"><strong>${changedTitle}: ${state.changed.length}</strong><ul>${state.changed.slice(0,8).map(renderChanged).join('')}${state.changed.length>8?`<li>… и још ${state.changed.length-8}</li>`:''}</ul></div>`:'');
      }
      if(state.state==='partial')return `<p class="scope-badge">Ставке су преузете само за једну пријаву овог пара (${state.fromCount??state.toCount} наведених); разлика по ставкама није утврђива.</p>`;
      return '';
    };
    const properties=group(diff.properties,'Ново наведено','Више се не наводи',
      i=>`<li data-original-source>${esc(i.typeDisplay)} · површина ${esc(i.areaDisplay)} · удео ${esc(i.shareDisplay)}</li>`,
      i=>`<li data-original-source>${esc(i.typeDisplay)} · површина ${esc(i.areaDisplay)} · удео ${esc(i.shareDisplay)}</li>`,
      'Могуће поређење приказа исте врсте',
      ([before,after])=>`<li data-original-source>${esc(before.typeDisplay)}: ${esc(before.areaDisplay)} / ${esc(before.shareDisplay)} → ${esc(after.areaDisplay)} / ${esc(after.shareDisplay)}</li>`);
    const vehicles=group(diff.vehicles,'Ново возило','Више се не наводи',
      r=>`<li data-original-source>${esc(r[0])} · ${esc(r[1])} · ${esc(r[2])}</li>`,
      r=>`<li data-original-source>${esc(r[0])} · ${esc(r[1])} · ${esc(r[2])}</li>`, '', null);
    const securities=group(diff.securities,'Ново наведени удео или акције','Више се не наводи',
      r=>`<li data-original-source>${esc(r[0])} · ${esc(r[1])} · ${esc(r[2])} · номинално ${esc(r[3])}</li>`,
      r=>`<li data-original-source>${esc(r[0])} · ${esc(r[1])} · ${esc(r[2])}</li>`,
      'Промењен број или удео',
      ([before,after])=>`<li data-original-source>${esc(before[0])} · ${esc(before[1])}: ${esc(before[2])} → ${esc(after[2])}</li>`);
    const notes=diff.properties.state==='none'?'<p class="scope-badge">Спискови ставки нису преузети за овај пар; приказана је разлика збирног приказа две пријаве.</p>':'';
    return `<aside class="asset-change"><strong>Пријава ${date(diff.from.filedAt)} → ${date(diff.to.filedAt)}</strong>${summaryChanged?`<p class="asset-change-summary">${summaryLine}</p>`:'<p class="asset-change-summary">Збирни приказ без разлике.</p>'}${properties||vehicles||securities?'<h5>Разлика по ставкама</h5>':''}${properties}${vehicles}${securities}${notes}<p><a href="${esc(diff.from.sourceUrl)}" target="_blank" rel="noopener noreferrer">Ранија пријава у огледалу</a> · <a href="${esc(diff.to.sourceUrl)}" target="_blank" rel="noopener noreferrer">Каснија пријава у огледалу</a></p></aside>`;
  }
  function assetChangesSection(profile){
    const logic=window.DOSIJE_ASSET_LOGIC;
    const reports=Array.isArray(profile&&profile.reports)?profile.reports:[];
    if(!logic||reports.length<2)return '';
    const officialId=String(profile.officialId||'');
    const requested=declarationDetailsLoaded.has(officialId),loading=declarationDetailsLoading===officialId;
    const blocks=logic.reportPairs(reports).map(([a,b])=>assetChangePairHtml(logic.declarationDiff({report:a,items:declarationItemLists(a.id,officialId)},{report:b,items:declarationItemLists(b.id,officialId)}))).join('');
    const control=!requested
      ?`<p><button data-action="load-declaration-items" data-id="${esc(officialId)}" data-reports="${esc(reports.map(r=>r.id).join(','))}">Учитај детаље пријава за поређење ставки</button></p><p class="scope-badge">Непокретности, возила и акције повлаче се из локално преузетих записа кроз постојеће руте. Рачуни нису део јавног приказа извора, па се не пореде.</p>`
      :loading?'<p role="status">Учитавање детаља пријава из локалне архиве...</p>'
      :'<p class="scope-badge">Детаљи су укључени тамо где су преузети; остали парови остају упоредиви по збирном приказу.</p>';
    return `${blocks}${control}<p class="scope-badge">Разлика између пријава је описна разлика два снимка приказа, не доказ стицања или отуђења имовине. Промена може потицати од промета, исправке, удела или промене обрасца; датум пријаве није датум стицања.</p>`;
  }
  async function loadDeclarationItems(officialId,reportIds){
    officialId=String(officialId);declarationDetailsLoaded.add(officialId);declarationDetailsLoading=officialId;
    render(false);
    await ensureAssetRecords([['person',officialId],...(reportIds||[]).map(id=>['declaration',String(id)])]);
    declarationDetailsLoading='';
    render(false);
  }
  function registryPersonChangesHtml(record){
    const logic=window.DOSIJE_ASSET_LOGIC;
    if(!logic||!Array.isArray(record.reports)||record.reports.length<2)return '';
    const inner=assetChangesSection({officialId:record.id,reports:record.reports});
    return inner?`<section class="asset-declarations"><h3>Промене између пријава.</h3><p>Свака разлика води до две пријаве у огледалу извора. Ставке су упоредиве када су обе пријаве преузете у детаљу.</p>${inner}</section>`:'';
  }
  function registryAssetResults(){
    const index=registryAssetIndex(),logic=window.DOSIJE_ASSET_LOGIC;
    if(!index||!logic)return '<p>Логика филтрирања није учитана.</p>';
    const filtered=logic.filterRegistryProfiles(index,{category:state.registryCategory,year:state.registryYear,organization:state.registryOrganization,filingType:state.registryFilingType,query:normalize(state.registryAssetQuery)});
    const pageSize=window.DOSIJE_ASSET_INDEX?.PAGE_SIZE||40;
    const pages=Math.max(1,Math.ceil(filtered.length/pageSize));registryAssetPageNumber=Math.min(registryAssetPageNumber,pages-1);
    if(window.DOSIJE_ASSET_INDEX)return window.DOSIJE_ASSET_INDEX.renderResults({profiles:filtered,entities:D.entities,categories:D.registryGraph?.roleCategories||[],organizations:index.organizations,page:registryAssetPageNumber,pageSize,entityRoute});
    const shown=filtered.slice(registryAssetPageNumber*pageSize,(registryAssetPageNumber+1)*pageSize);
    const labels=new Map((D.registryGraph?.roleCategories||[]).map(c=>[c.id,c.label]));
    const orgNames=new Map(index.organizations.map(o=>[o.id,o.name]));
    const rows=shown.map(p=>{
      const e=E.get(p.entityId),latest=e?.registrySummary?.latestReport;
      const cats=p.roleCategories.map(c=>labels.get(c)||c).join(' · ');
      return `<article class="registry-asset-row"><h4>${e?`<a href="${entityRoute(e)}">${esc(p.name)}</a>`:esc(p.name)}${p.officialId?` <small>· регистарски број ${esc(p.officialId)}</small>`:''}</h4><small>${cats?'Категорије функција: '+esc(cats):'Категорија функције није разврстана'} · Пријава у профилу: ${p.reportCount}${latest?` · последња ${date(latest.filedAt)}`:''}</small>${latest?`<small>Непокретности: ${latest.propertyCount} · објекти ${esc(latest.buildingsDisplay)} · земљиште ${esc(latest.landDisplay)} · возила ${esc(latest.vehiclesDisplay)} · приход по приказу ${esc(String(latest.annualIncomeDisplay).replace('mil.','милиона'))}</small><small><a href="${esc(latest.sourceUrl)}" target="_blank" rel="noopener noreferrer">Извор последње пријаве</a>${p.officialId?` · <a href="#/registar-imovine/person/${esc(p.officialId)}">Промене између пријава и целокупан запис</a>`:''}</small>`:'<small>Пријава није прочитана у учитаном запису; то није доказ да их нема.</small>'}${p.orgIds.length?`<small>Организације функција: ${p.orgIds.slice(0,4).map(id=>esc(orgNames.get(id)||id)).join(' · ')}${p.orgIds.length>4?' и још '+(p.orgIds.length-4):''}</small>`:''}</article>`;
    }).join('');
    return `<div class="results-count">${filtered.length.toLocaleString('sr-RS')} профила у избору · страна ${registryAssetPageNumber+1} од ${pages}</div>${rows||empty('Нема профила за овај избор.','Промените филтер или појам претраге.')}<div class="live-pagination"><button data-action="registry-asset-prev" ${registryAssetPageNumber===0?'disabled':''}>Претходна страна</button><span>Страна ${registryAssetPageNumber+1} / ${pages}</span><button data-action="registry-asset-next" ${registryAssetPageNumber>=pages-1?'disabled':''}>Следећа страна</button></div>`;
  }
  const FILING_TYPE_LABELS={'Stupanje na javnu funkciju':'Ступање на јавну функцију','Promene u toku vršenja funkcije':'Промене у току вршења функције','Prestanak javne funkcije':'Престанак јавне функције','Promene posle prestanka funkcije':'Промене после престанка функције','Nepoznat':'Непозната врста по извору'};
  const filingTypeLabel=value=>FILING_TYPE_LABELS[value]||value;
  function registryAssetListSection(){
    const index=registryAssetIndex(),logic=window.DOSIJE_ASSET_LOGIC;
    if(!index||!logic)return '';
    const categories=D.registryGraph?.roleCategories||[];
    const count=fn=>index.profiles.filter(fn).length;
    const options=[['all','Све категорије ('+index.profiles.length.toLocaleString('sr-RS')+')'],...categories.map(c=>['role:'+c.id,c.label+' ('+count(p=>p.roleCategories.includes(c.id))+')']),['unknown','Неразврстане функције ('+count(p=>!p.roleCategories.length)+')']];
    const filingOptions=[['all','Све врсте пријава ('+index.profiles.length.toLocaleString('sr-RS')+')'],...index.filingTypes.map(t=>[t,filingTypeLabel(t)+' ('+count(p=>p.filingTypes.includes(t))+')']),...(index.profiles.some(p=>!p.filingTypes.length)?[['unknown','Без сачуване врсте ('+count(p=>!p.filingTypes.length)+')']]:[])];
    return `<section class="asset-declarations" aria-label="Претрага учитаног узорка регистра"><div class="eyebrow">ПРЕТРАГА / ФИЛТРИ / УЧИТАНИ УЗОРАК</div><h2>Профили регистра са историјом пријава.</h2><p>Филтрира се само учитани узорак од ${index.profiles.length.toLocaleString('sr-RS')} профила са историјом пријава у овој бази. Покривеност увоза није попис: профили без прочитаних пријава остају у регистру, а не у овом избору. Увоз и даље траје.</p>${filterButtons('registryCategory',options,state.registryCategory)}${filterButtons('registryFilingType',filingOptions,state.registryFilingType)}<div class="registry-asset-controls"><label class="field-search">${icon('search',14)}<input id="registry-asset-search" type="search" aria-label="Претражи профиле регистра" placeholder="Име, функција, организација или број" value="${esc(state.registryAssetQuery)}" autocomplete="off"></label><label>Година последње пријаве<select id="registry-year"><option value="all">Све године</option>${index.years.map(y=>`<option value="${esc(y)}" ${state.registryYear===y?'selected':''}>${esc(y)}</option>`).join('')}${index.profiles.some(p=>!p.latestYear)?`<option value="unknown" ${state.registryYear==='unknown'?'selected':''}>Без датума пријаве</option>`:''}</select></label><label>Организација функције<select id="registry-organization"><option value="all">Све организације</option>${index.organizations.map(o=>`<option value="${esc(o.id)}" ${state.registryOrganization===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select></label></div><div id="registry-asset-results">${registryAssetResults()}</div><p class="scope-badge">Категорије су изведене из текста функције; странка се не изводи из органа именовања. Врста пријаве (ступање, промене, престанак) чува се из приказа извора за сваку прочитану пријаву; профили без издвојених пријава остају под „Без сачуване врсте". Број непокретности је из последње пријаве, без процене вредности или порекла.</p></section>`;
  }
  function refreshRegistryAssetResults(){const el=document.getElementById('registry-asset-results');if(el){el.innerHTML=registryAssetResults();localize(el);}}
  function compareCandidatesHtml(slot){
    const index=registryAssetIndex(),logic=window.DOSIJE_ASSET_LOGIC;
    if(!index||!logic)return '';
    const query=state['compareQuery'+slot],picked=state['compare'+slot];
    if(!query||query.trim().length<2)return '<p class="scope-badge">Укуцајте најмање два знака имена, функције, организације или регистарског броја.</p>';
    const matches=logic.filterRegistryProfiles(index,{query:normalize(query)}).filter(p=>p.entityId!==picked).slice(0,8);
    return matches.length?`<div class="compare-candidates">${matches.map(p=>`<button data-action="compare-pick" data-slot="${slot}" data-id="${esc(p.entityId)}"><strong>${esc(p.name)}</strong><span>${p.officialId?'број '+esc(p.officialId)+' · ':''}${Number.isFinite(p.reportCount)?p.reportCount+' пријава':'број пријава није издвојен'}${p.latestYear?' · последња '+esc(p.latestYear):''}</span></button>`).join('')}</div>`:'<p class="scope-badge">Нема профила у учитаном узорку за тај појам.</p>';
  }
  function comparePicker(slot){
    const index=registryAssetIndex();
    const profile=state['compare'+slot]&&index?index.profiles.find(p=>p.entityId===state['compare'+slot]):null;
    return `<div class="compare-picker"><label class="field-search">${icon('search',14)}<input id="compare-${slot.toLowerCase()}-search" type="search" aria-label="${slot==='A'?'Први профил за поређење':'Други профил за поређење'}" placeholder="${slot==='A'?'Први профил: име или број':'Други профил: име или број'}" value="${esc(state['compareQuery'+slot])}" autocomplete="off"></label><div id="compare-candidates-${slot}">${compareCandidatesHtml(slot)}</div>${profile?`<p class="compare-selected">Изабрано: <strong>${esc(profile.name)}</strong>${profile.officialId?' · регистарски број '+esc(profile.officialId):''} <button data-action="compare-clear" data-slot="${slot}">Избриши избор</button></p>`:''}</div>`;
  }
  function registryProfileCard(profile){
    const e=E.get(profile.entityId),latest=e?.registrySummary?.latestReport;
    return `${e?`<a href="${entityRoute(e)}">${esc(profile.name)}</a>`:esc(profile.name)}${profile.officialId?` <small>број ${esc(profile.officialId)}</small>`:''}${latest?`<p class="tiny">Последња пријава ${date(latest.filedAt)} · <a href="${esc(latest.sourceUrl)}" target="_blank" rel="noopener noreferrer">огледало</a> · <a href="${esc(latest.originalUrl)}" target="_blank" rel="noopener noreferrer">оригинал Агенције</a>${profile.officialId?` · <a href="#/registar-imovine/person/${esc(profile.officialId)}">цео запис</a>`:''}</p>`:'<p class="tiny">Пријава није прочитана у учитаном запису.</p>'}`;
  }
  function registryComparisonPage(){
    const index=registryAssetIndex(),logic=window.DOSIJE_ASSET_LOGIC;
    if(!index||!logic)return pageHeader('ИМОВИНА / ПОРЕЂЕЊЕ ПРОФИЛА','Поређење два профила.','Изаберите два профила из учитаног узорка и поредите бројке из пријава.')+'<p role="status">Учитавање логике поређења...</p>';
    const a=index.profiles.find(p=>p.entityId===state.compareA),b=index.profiles.find(p=>p.entityId===state.compareB);
    let table='';
    if(a&&b){
      const missing=[a,b].filter(p=>p.officialId&&!assetRegisterRecords.has('person:'+p.officialId));
      if(missing.length)ensureAssetRecords(missing.map(p=>['person',p.officialId]));
      const labels=new Map((D.registryGraph?.roleCategories||[]).map(c=>[c.id,c.label]));
      const orgNames=new Map(index.organizations.map(o=>[o.id,o.name]));
      const orgLink=o=>E.has(o.id)?`<a href="${entityRoute(E.get(o.id))}">${esc(o.name)}</a>`:esc(o.name);
      const summaryOf=p=>{
        const e=E.get(p.entityId),s=e?.registrySummary||{},latest=s.latestReport||{};
        const record=p.officialId?assetRegisterRecords.get('person:'+p.officialId):null;
        let firstReportYear=null,firstNote=null;
        if(record&&!record.pending&&record.parseStatus!=='FAILED')firstReportYear=logic.firstReportYear(record);
        else firstNote=record&&record.pending?'запис није преузет':'учитава се из локалног записа';
        return {propertyCount:latest.propertyCount,buildingsDisplay:latest.buildingsDisplay,landDisplay:latest.landDisplay,vehiclesDisplay:latest.vehiclesDisplay,annualIncomeDisplay:latest.annualIncomeDisplay,reportCount:s.reportCount,filedAt:latest.filedAt,firstReportYear,firstNote,functionCount:s.functionCount};
      };
      const sa=summaryOf(a),sb=summaryOf(b);
      const rowLabels={propertyCount:'Непокретности (последња пријава)',buildingsDisplay:'Објекти по приказу',landDisplay:'Земљиште по приказу',vehiclesDisplay:'Возила по приказу',annualIncomeDisplay:'Годишњи приход по приказу',reportCount:'Број пријава у профилу',filedAt:'Последња пријава',firstReportYear:'Година прве пријаве',functionCount:'Записи функција'};
      const fmt=(key,value,note)=>value==null?(note||(key==='firstReportYear'?'непозната':'није наведено')):key==='filedAt'?date(value):key==='annualIncomeDisplay'?String(value).replace('mil.','милиона'):String(value);
      const rows=logic.compareSummaries(sa,sb).map(r=>`<tr><th scope="row">${rowLabels[r.label]}</th><td>${esc(fmt(r.label,r.a,sa.firstNote))}</td><td>${esc(fmt(r.label,r.b,sb.firstNote))}</td></tr>`).join('')
        +`<tr><th scope="row">Категорије функција</th><td>${esc(a.roleCategories.map(c=>labels.get(c)||c).join(' · ')||'нису разврстане')}</td><td>${esc(b.roleCategories.map(c=>labels.get(c)||c).join(' · ')||'нису разврстане')}</td></tr>`
        +`<tr><th scope="row">Организације уз функције</th><td>${a.orgIds.length?a.orgIds.slice(0,6).map(id=>orgLink({id,name:orgNames.get(id)||id})).join(' · ')+(a.orgIds.length>6?' и још '+(a.orgIds.length-6):''):'нису наведене'}</td><td>${b.orgIds.length?b.orgIds.slice(0,6).map(id=>orgLink({id,name:orgNames.get(id)||id})).join(' · ')+(b.orgIds.length>6?' и још '+(b.orgIds.length-6):''):'нису наведене'}</td></tr>`;
      table=a.entityId===b.entityId?'<p class="scope-badge">Изабрали сте исти профил на оба места.</p>'
        :`<div class="asset-table-scroll"><table class="compare-table"><thead><tr><th></th><th>${registryProfileCard(a)}</th><th>${registryProfileCard(b)}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="scope-badge">Поређење приказује само бројке из пријава учитаног узорка. Није рангирање имовине нити закључак ко има више, нити мера порекла имовине. Свака бројка важи за датум своје пријаве; различити датуми нису једновремено стање.</p>`;
    }
    return pageHeader('ИМОВИНА / ПОРЕЂЕЊЕ ПРОФИЛА','Два профила, бројке из пријава.','Изаберите два регистарска профила из учитаног узорка и поредите непокретности, возила, функције, организације и године пријава. Свака бројка води до извора.',`<a class="button secondary" href="#/imovina">Цела имовинска секција ${icon('arrow',14)}</a>`)+`<div class="compare-grid-two">${comparePicker('A')}${comparePicker('B')}</div>${table||'<p class="scope-badge">Изаберите два профила да видите поређење.</p>'}<p class="scope-badge">Избор се ограничава на ${index.profiles.length.toLocaleString('sr-RS')} профила са историјом пријава у овој бази; то није попис регистра. Имењаци нису спојени по имену.</p>`;
  }
  function enhanceProfileContext(id) {
    if(!document.querySelector('.profile-header')||!E.has(id))return;
    const registered=E.get(id);
    // Карта карактера стоји одмах испод заглавља; остале секције иду после ње.
    const profileAnchor=document.querySelector('#game-card')||document.querySelector('.profile-header');
    if(registered.registryRecord){const rr=registered.registryRecord,summary=registered.registrySummary,labels=new Map((D.registryGraph?.roleCategories||[]).map(r=>[r.id,r.label]));profileAnchor.insertAdjacentHTML('afterend',`<section class="asset-declarations"><div class="eyebrow">ПОВЕЗАНО СА ЈАВНИМ РЕГИСТРОМ</div><h2>Функције, организације и пријаве.</h2>${summary?`<p>${summary.functionCount} записа о функцијама · ${summary.reportCount} пријава у профилу. ${esc((registered.roleCategories||[]).map(k=>labels.get(k)||k).join(' · '))}</p>`:''}<p><a href="#/registar-imovine/${rr.kind}/${rr.id}">Имовина, приходи и историја пријава</a> · <a href="#/mreza/${esc(id)}">Све везе у главној мрежи</a></p><p>Функција у институцији, страначко чланство и власништво су различити односи. Непозната припадност није допуњена претпоставком.</p></section>`);}
    const entity=E.get(id);const outcomes=linkedEvidenceSections(id)+assetDeclarationSection(id)+publicActivitySection(id)+(entity.type==='person'?personDossierSections(id):'')+investigationOverview(id);if(outcomes)profileAnchor.insertAdjacentHTML('afterend',outcomes);if(entity.logo)document.querySelector('.profile-header .portrait').innerHTML=`<img data-logo src="${entity.logo}" alt="${esc(entity.name)}">`;
    const cases=caseLinks(id),relations=relationsFor(id),unknown=cases.filter(c=>c.legalOutcome==='UNKNOWN');
    const dated=cases.flatMap(c=>c.events.map(ev=>({...ev,caseId:c.id}))).sort((a,b)=>b.date.localeCompare(a.date));
    const groups=[['ownership','Власништво'],['finance','Новац и уговори'],['office','Функције'],['statement','Јавне изјаве'],['case','Предмети']];
    const relationsSection=document.querySelector('#relations');
    if(relationsSection)relationsSection.insertAdjacentHTML('beforebegin',`<section class="detail-section signal-panel"><div class="eyebrow">ПУТОКАЗ КРОЗ ИЗВОРЕ</div><h2>Шта истражити даље.</h2><div class="signal-grid"><div><strong>${cases.length}</strong><span>повезаних предмета</span></div><div><strong>${unknown.length}</strong><span>без потврђеног коначног исхода</span></div><div><strong>${relations.filter(r=>r.claimClass==='FACT').length}</strong><span>односа означених као чињенице извора</span></div></div><div class="signal-links">${groups.map(([key,label])=>{const count=relations.filter(r=>relationCategory(r)===key).length;return count?`<a class="signal-link ${key}" href="#/mreza/${id}">${label}<strong>${count}</strong></a>`:'';}).join('')}</div><p class="scope-badge">Бројеви описују овај избор извора. Улога може бити сведок, доносилац одлуке, оштећени или окривљени. Број веза није оцена кривице.</p>${dated.length?`<details class="context-timeline"><summary>Хронологија повезаних предмета <span>${dated.length} догађаја</span></summary><p class="scope-badge">Догађаји припадају предметима у којима се субјект помиње. Не приписујемо му сваки догађај у тим предметима.</p>${timelineEvents(dated.slice(0,24),true)}${dated.length>24?'<p class="scope-badge">Приказана су последња 24 догађаја. Отворите појединачне предмете за потпуне хронологије.</p>':''}</details>`:''}</section>`);
  }
  function caseArchiveSourceLinks(documentIds,rebuttal){
    const byId=new Map(),urlCounts=new Map();
    for(const source of Array.isArray(D.sources)?D.sources:[]){
      if(typeof source?.id==='string'&&source.id.trim())byId.set(source.id,byId.has(source.id)?null:source);
      const url=safeUrl(source?.url);if(url)urlCounts.set(url,(urlCounts.get(url)||0)+1);
    }
    function qualified(ids){
      const sources=[];let held=!Array.isArray(ids);
      for(const id of new Set(Array.isArray(ids)?ids:[])){
        if(typeof id!=='string'||!id.trim()){held=true;continue;}
        try{encodeURIComponent(id);}catch{held=true;continue;}
        const source=byId.get(id),url=safeUrl(source?.url);
        if(!source||!url||urlCounts.get(url)!==1||S.get(id)!==source){held=true;continue;}
        sources.push({source,url});
      }
      return {sources,notice:held?'<p class="scope-badge">Неке везе ка изворима нису приказане јер идентитет извора или адреса нису могли бити проверени. То не значи да извор не постоји.</p>':''};
    }
    const documents=qualified(documentIds),reply=rebuttal?qualified(rebuttal.sourceIds):null;
    return {documents:documents.sources.map(({source})=>sourceCard(source)).join('')+documents.notice,
      rebuttal:reply?reply.sources.map(({source,url})=>`<a class="timeline-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(source.publisher)} · ${date(rebuttal.date)} ${icon('external',10)}</a>`).join('')+reply.notice:''};
  }
  function caseDetailsPage(c) {
    const citations=caseArchiveSourceLinks(c.sourceIds,c.rebuttal);
    const sourceDateNote=pardonNoticeEventIndex(c)>=0
      ? (c.status.asOf==='2026-05-13'?'Датум 13. мај 2026. односи се на историјски процесни пресек. ':'')+'Касније саопштење наведено је у хронологији.'
      : 'Датум провере извора је 24.10.2026; то не значи да је каснији исход утврђен.';
    return `<div class="breadcrumbs"><a href="#/slucajevi">Случајеви</a>${icon('chevron',10)}<span>${esc(c.title)}</span></div>`+pageHeader(`ДОСИЈЕ / ${esc(c.category)}`,esc(c.title),esc(c.subtitle),`<div class="item-feed-actions">${followButton(c.id)}${itemFeedLink(c.id)}</div>`)+`<div class="detail-layout"><div class="detail-main"><div class="status-box"><div class="status-box-top">${badge(c)}<span class="tiny">СТАЊЕ У ИЗВОРУ: ${date(c.status.asOf)}</span></div>${window.DOSIJE_CASE_STATUS_GLOSSARY?.render?.(c.status?.label)||''}<h3>Последње укључено сазнање.</h3><p>${esc(c.unknownNote)}</p><div class="status-note">${icon('info',15)}<span>${caseOutcomeText(c)?`<strong>${esc(caseOutcomeText(c))}</strong>`:`Актуелни коначни правни исход: <strong>није потврђен у овој бази.</strong> ${esc(sourceDateNote)}`}</span></div></div><div class="detail-tabs"><a href="#summary" data-anchor="summary">Укратко</a><a href="#timeline" data-anchor="timeline">Хронологија</a><a href="#documents" data-anchor="documents">Документи и извори</a></div><section id="summary"><h2>Шта знамо.</h2><p class="body-copy">${esc(c.summary)}</p></section>${c.rebuttal?`<section class="rebuttal"><div class="eyebrow">ОДГОВОР / ${esc(c.rebuttal.by)}</div><p>${esc(c.rebuttal.text)}</p>${citations.rebuttal}</section>`:''}<section id="timeline" class="detail-section"><h2>Како се случај развијао. <small>${c.events.length} догађаја</small></h2>${timelineEvents(c.events)}</section><section id="documents" class="detail-section"><h2>Проверите изворе.</h2>${citations.documents}</section><div class="local-note">${icon('plus',16)}<div>Имате новију вест или документ? Додајте га у свој радни сто као траг за проверу.<br><button class="text-link" data-action="add" data-id="${c.id}">Додај извор овом случају ${icon('arrow',13)}</button><br><button class="text-link" data-action="contribute" data-kind="ispravka" data-case-id="${esc(c.id)}">Пријави грешку на овом запису ${icon('arrow',13)}</button></div></div></div><aside class="detail-sidebar"><section><div class="sidebar-label">Улоге у овом предмету</div>${c.participants.map(p=>entityMini(E.get(p.id),p.role)).join('')}</section><section><div class="sidebar-label">Повезани односи</div><p class="scope-badge">Истражите пословне и институционалне везе субјеката из овог досијеа.</p><a class="text-link" href="#/mreza/slucaj-${c.id}">Погледај мрежу ${icon('network',14)}</a></section><section><div class="sidebar-label">Праћење предмета</div><p class="scope-badge">Чува се у овом прегледачу. Нове изворе додајете ручно; обавештења се не шаљу.</p><a class="text-link" href="#/radni-sto">Мој радни сто ${icon('arrow',13)}</a></section></aside></div>`;
  }
  function casePage(c) { const azotaraNotice=window.DOSIJE_SOURCES_SCENE?.renderAzotaraAppealNotice?.({caseId:c.id,cases:D.cases,sources:D.sources})||''; return (window.DOSIJE_SOURCE_SCOPE_CAUTION?.render(S.get('s-98b29b032'),c.id)||'')+azotaraNotice+window.DOSIJE_SCENE.renderCase(c,D,{historicalStatusCaption:(c.id==='azotara-fertilizer-sales'&&Boolean(azotaraNotice))||(c.status?.asOf==='2026-05-13'&&pardonNoticeEventIndex(c)>=0)})+(window.DOSIJE_TIMELINE_SCENE?.caseLink?.(c,D.cases)||'')+sourceDirectoryRecordLink('case',c.id)+lupaCaseTraces(c.id)+(window.DOSIJE_SOURCES_SCENE?.renderJovanovicEditorialReading?.({caseId:c.id,cases:D.cases,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||'')+(window.DOSIJE_SOURCES_SCENE?.renderNSProceduralNotice?.({caseId:c.id,cases:D.cases,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA})||'')+(window.DOSIJE_SOURCES_SCENE?.renderNSAdministrativeDevelopments?.({caseId:c.id,cases:D.cases,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA})||'')+(window.DOSIJE_SOURCES_SCENE?.renderJadarProcedureDates?.({caseId:c.id,cases:D.cases,sources:D.sources})||'')+(window.DOSIJE_SOURCES_SCENE?.renderVectorEditorialNavigation?.({caseId:c.id,cases:D.cases,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||'')+(window.DOSIJE_SOURCES_SCENE?.renderCaseChecklist?.({caseId:c.id,cases:D.cases,sources:D.sources})||'')+(window.DOSIJE_CASE_RESEARCH?.render?.({caseRecord:c,cases:D.cases,sources:D.sources,data:window.DOSIJE_SIGNALS,caution:(source,scope)=>window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(source,scope),resolveReview:window.DOSIJE_SOURCE_REVIEWS?.selectForSource,reviewContext:window.DOSIJE_SOURCE_REVIEW_DATA,renderReview:window.DOSIJE_SOURCE_REVIEWS_SCENE?.render})||(window.DOSIJE_SIGNALS_SCENE?.renderCaseLink?.(c.id,window.DOSIJE_SIGNALS)||''))+`<details class="scene-archive" data-case-details="${esc(c.id)}"><summary>Детаљна хронологија и извори предмета</summary><div class="scene-archive-content"></div></details>`; }
  /* OWNERSHIP-DERIVE-START
     Механичко извођење власничких ланаца из relations главног графа.
     Блок је чиста функција над data.js; derive-owners.mjs га извлачи између маркера
     и из њега прави owners.json, тако да поглед и извоз долазе из једног извора. */
  function buildMediaOwnership(data){
    const CLAIM_LEVELS={FACT:'чињеница по извору',ALLEGATION:'приписани навод',DISPUTED:'оспорени навод',INFERENCE:'закључак за проверу',HYPOTHESIS:'хипотеза'};
    const TYPE_LABELS={person:'особа',company:'компанија',institution:'институција',party:'странка',platform:'платформа',media:'медиј'};
    const publicationRoles=new Set(['Медиј или редакција','Медиј','Емитер','Издавач']);
    const mediaRegistry=Array.isArray(data.mediaActors)?new Map(data.mediaActors.filter(r=>publicationRoles.has(r.role)).map(r=>[r.id,r.role])):null;
    const OWNERSHIP_POSITIVE=/vlasni|owns\b|owned\b|kontrol|udeo|udela|udelu|akcij|shareholding|shares\b|jedini clan|maticn|sticanje|stecao|stekao|acquired|acquisition|posedov|poseduje|kupc|kupac|prodavc|osnivac/;
    const OWNERSHIP_EXCLUDED=/distribucij|zalog|zalozi|potrazivan|konsult|consulting|success-fee|broadcast rights|prava emitovanj|partnerstvo|partnership|zahtev za podatke|ispitivanje/;
    const CONTROL_REVIEW=/zahtev za podatke|ispitivanje kontrole|kontrolu nad programom|kontrola nad programom/i;
    const FINANCE=/kredit|finans|novac|ugovor|nabav|pores|donac|oglas|zajm|loan|partnerstvo|partnership|zalog|potrazivan|distribucij|konsult|consulting|broadcast rights|prava emitovanj|sporazum|arrangement/;
    const EDITORIAL=/urednik|editor/i;
    const LETTERS={'а':'a','б':'b','в':'v','г':'g','д':'d','ђ':'đ','е':'e','ж':'ž','з':'z','и':'i','ј':'j','к':'k','л':'l','љ':'lj','м':'m','н':'n','њ':'nj','о':'o','п':'p','р':'r','с':'s','т':'t','ћ':'ć','у':'u','ф':'f','х':'h','ц':'c','ч':'č','џ':'dž','ш':'š'};
    const latin=text=>String(text).replace(/[А-Яа-яЂђЈјЉљЊњЋћЏџ]/g,c=>{const v=LETTERS[c.toLowerCase()];return v?(c===c.toUpperCase()?v[0].toUpperCase()+v.slice(1):v):c;});
    const norm=text=>latin(text).toLowerCase().replace(/đ/g,'dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const percentOf=label=>{const values=[...new Set([...norm(label||'').matchAll(/(\d+(?:[.,]\d+)?)\s*(?:%|odsto|od sto)/g)].map(m=>Number(m[1].replace(',','.'))))];return values.length===1?values[0]:null;};
    const entities=new Map(data.entities.map(e=>[e.id,e]));
    const sources=new Map(data.sources.map(s=>[s.id,s]));
    const compactSource=id=>{const s=sources.get(id);return s?{id,publisher:s.publisher,title:s.title,url:s.url,publishedAt:s.publishedAt||null}:null;};
    const isEntity=id=>entities.has(id);
    const isState=id=>id==='republic-of-serbia'||/република србија|republic of serbia/i.test(entities.get(id)?.name||'');
    const relationsTouching=id=>data.relations.filter(r=>r.from===id||r.to===id);
    const ownershipEdge=r=>{const t=norm(r.label||'');return !!t&&!OWNERSHIP_EXCLUDED.test(t)&&OWNERSHIP_POSITIVE.test(t);};
    // Пријава акција из регистра је наведене хартије, не корак контроле: видљива у уделу, не чини ланац.
    const approvalOnly=r=>{if(!/odobren[oa]\s+(?:predlozeno\s+)?sticanj/.test(norm(r.label||'')))return false;const evidence=norm((r.period||'')+' '+(r.description||''));if(/zakljucenje nije (?:zasebno )?potvrdjeno/.test(evidence))return true;return !/zakljucenje(?: kupoprodaje)? (?:je )?potvrdjeno|transakcija (?:je )?zakljucena|sticanje (?:je )?izvrseno/.test(evidence);};
    const chainEdge=r=>ownershipEdge(r)&&!approvalOnly(r)&&(r.metadata||{}).relationshipType!=='DECLARED_SECURITIES';
    const ownershipEdgesInto=id=>data.relations.filter(r=>r.to===id&&isEntity(r.from)&&ownershipEdge(r));
    const mediaCriterion=e=>{
      if(mediaRegistry)return mediaRegistry.get(e.id)||null;
      if(e.type==='media')return 'тип медиј';
      return null;
    };
    const edgeInfo=r=>({relationId:r.id,label:r.label,description:r.description&&r.description!==r.label?r.description:null,period:r.period||'период није утврђен',claimClass:r.claimClass||'UNKNOWN',claimLevel:CLAIM_LEVELS[r.claimClass]||'непознат ниво тврдње',kind:r.kind||null,percent:percentOf(r.label),editorialRole:EDITORIAL.test(r.label||''),evidenceLocator:r.evidenceLocator||null,sourceIds:(r.sourceIds||[]).slice(),sources:(r.sourceIds||[]).map(compactSource).filter(Boolean)});
    const groupByOwner=edges=>{const map=new Map();for(const r of edges){const key=JSON.stringify([r.from,r.to,r.label,r.period||null,r.period&&/\d{4}/.test(r.period)?null:r.id,r.claimClass||null,r.kind||null,r.description||null,r.validFrom||null,r.validTo||null,r.asOf||null,r.evidenceLocator||null,r.verificationStatus||null,r.extractionMethod||null,r.lastCheckedAt||null,r.metadata||null]);if(!map.has(key))map.set(key,{ownerId:r.from,edges:[]});map.get(key).edges.push(r);}return [...map.values()];};
    const terminalKindOf=id=>{if(isState(id))return 'state';const t=entities.get(id)?.type;return t==='person'?'person':t==='institution'?'institution':'company';};
    const stepOf=(ownerId,edges)=>{const infos=edges.map(edgeInfo);const allFacts=infos.every(e=>e.claimClass==='FACT');const lead=infos.find(e=>e.claimClass!=='FACT')||infos[0];return {ownerId,ownerName:entities.get(ownerId)?.name||ownerId,ownerType:entities.get(ownerId)?.type||null,ownerTypeLabel:TYPE_LABELS[entities.get(ownerId)?.type]||'субјект',toId:edges[0].to,toName:entities.get(edges[0].to)?.name||edges[0].to,percent:infos.map(e=>e.percent).find(p=>p!=null)??null,period:infos[0].period,claimClass:allFacts?'FACT':lead.claimClass,claimLevel:allFacts?'чињеница по извору':lead.claimLevel,editorialRole:infos.some(e=>e.editorialRole),edges:infos,sourceIds:[...new Set(infos.flatMap(e=>e.sourceIds))],sources:[...new Map(infos.flatMap(e=>e.sources).map(s=>[s.id,s])).values()]};};
    const yearsOf=p=>[...new Set((String(p||'').match(/\d{4}/g)||[]).map(Number))];
    // Само изричито описан временски распон није низ неповезаних датума.
    const periodYears=p=>{const y=yearsOf(p),t=norm(p||'');if(y.length===2&&(/reported as unchanged since/.test(t)||/(?:\bfrom|\bod)\s+\d{4}.*(?:\bto|\bdo)\s+\d{4}/.test(t)||/^\s*\d{4}(?:-\d{2}(?:-\d{2})?)?\s*[–—]\s*\d{4}(?:-\d{2}(?:-\d{2})?)?\s*$/.test(t))&&Math.abs(y[1]-y[0])<=100)return Array.from({length:Math.abs(y[1]-y[0])+1},(_,i)=>Math.min(...y)+i);return y;};
    const periodsCompatible=(steps,period)=>{const known=[...steps.map(s=>periodYears(s.period)),periodYears(period)].filter(y=>y.length);return !known.length||known[0].some(y=>known.every(part=>part.includes(y)));};
    const MAX_DEPTH=6;
    function chainsFrom(mediaId){
      const out=[];
      const walk=(currentId,steps,used)=>{
        if(steps.length>=MAX_DEPTH){out.push({steps,truncated:true});return;}
        const kind=terminalKindOf(currentId);
        if(kind==='state'||kind==='person'){out.push({steps,truncated:false});return;}
        const groups=groupByOwner(ownershipEdgesInto(currentId).filter(r=>chainEdge(r)&&!used.has(r.id)));
        if(!groups.length){out.push({steps,truncated:false});return;}
        let continued=false,periodConflict=false;
        for(const {ownerId,edges} of groups){
          if(ownerId===mediaId||steps.some(s=>s.ownerId===ownerId))continue;
          const next=new Set(used);edges.forEach(r=>next.add(r.id));
          const step=stepOf(ownerId,edges);
          if(steps.length&&!periodsCompatible(steps,step.period)){periodConflict=true;continue;}
          continued=true;walk(ownerId,steps.concat([step]),next);
        }
        if(!continued&&steps.length)out.push({steps,truncated:false,incompleteReason:periodConflict?'period-conflict':'cycle'});
      };
      walk(mediaId,[],new Set());
      return out.filter(c=>c.steps.length).map(c=>{
        const terminalId=c.steps.at(-1).ownerId,kind=terminalKindOf(terminalId),allFacts=c.steps.every(s=>s.claimClass==='FACT');
        const stateIntermediaries=c.steps.filter(s=>['company','platform'].includes(s.ownerType)).map(s=>s.ownerId);
        return {steps:c.steps,depth:c.steps.length,truncated:c.truncated,...(c.incompleteReason?{incompleteReason:c.incompleteReason}:{}),terminalId,terminalName:entities.get(terminalId)?.name||terminalId,terminalTypeLabel:TYPE_LABELS[entities.get(terminalId)?.type]||'субјект',terminalKind:kind,allFacts,complete:!c.truncated&&!c.incompleteReason&&(kind==='person'||kind==='state')&&allFacts,stateIntermediary:kind==='state'&&stateIntermediaries.length>0,stateIntermediaries:kind==='state'?stateIntermediaries:[],classification:kind==='state'?'државно':kind==='person'?'приватно':'непознато'};
      });
    }
    const mediaEntries=data.entities.map(e=>({entity:e,criterion:mediaCriterion(e)})).filter(x=>x.criterion).map(({entity,criterion})=>{
      const incoming=ownershipEdgesInto(entity.id);
      const holdings=groupByOwner(incoming.filter(r=>!approvalOnly(r))).map(({ownerId,edges})=>stepOf(ownerId,edges));
      const approvalEvidence=groupByOwner(incoming.filter(approvalOnly)).map(({ownerId,edges})=>stepOf(ownerId,edges));
      const chains=chainsFrom(entity.id);
      const best=chains.find(c=>c.complete&&c.terminalKind==='state')||chains.find(c=>c.complete)||null;
      const coverage=!holdings.length&&!approvalEvidence.length?'nepoznat':best?'potpun':'delimican';
      const classification=best?best.classification:'непознато';
      const lastLabel=best?norm(best.steps.at(-1).edges[0].label||''):'';
      const classificationNote=coverage==='nepoznat'?'Власничка веза није унета у главни граф.':coverage==='delimican'?(approvalEvidence.length&&!holdings.length?'Извор потврђује одобрење, не закључење стицања.':chains.some(c=>c.incompleteReason)?'Датирани кораци не потврђују цео ланац власништва.':'Ланац стаје на нивоу компаније; крајњи власник није унет у корпусу.'):best.terminalKind==='state'?`Ланац води до Републике Србије${best.stateIntermediaries.length?' преко државног посредника '+best.stateIntermediaries.map(id=>entities.get(id)?.name||id).join(', '):''}`:`Ланац води до физичког лица${/manjinsk/.test(lastLabel)?' (мањински удео према извору)':''}`;
      const financing=relationsTouching(entity.id).filter(r=>isEntity(r.from)&&isEntity(r.to)&&!ownershipEdge(r)&&FINANCE.test(norm(r.label||''))).map(r=>({relationId:r.id,otherId:r.from===entity.id?r.to:r.from,otherName:entities.get(r.from===entity.id?r.to:r.from)?.name||'',direction:r.from===entity.id?'ка':'од',...edgeInfo(r)}));
      const controlReview=relationsTouching(entity.id).filter(r=>isEntity(r.from)&&isEntity(r.to)&&CONTROL_REVIEW.test(norm(r.label||''))).map(r=>({relationId:r.id,otherId:r.from===entity.id?r.to:r.from,otherName:entities.get(r.from===entity.id?r.to:r.from)?.name||'',...edgeInfo(r)}));
      return {id:entity.id,name:entity.name,type:entity.type,typeLabel:TYPE_LABELS[entity.type]||'субјект',criterion,role:entity.role||null,coverage,coverageLabel:{potpun:'потпун ланац',delimican:'делимичан ланац',nepoznat:'непознат власник'}[coverage],classification,classificationNote,holdings,chains,financing,controlReview,...(approvalEvidence.length?{approvalEvidence}:{})};
    });
    const counts=mediaEntries.reduce((acc,m)=>(acc[m.coverage]=(acc[m.coverage]||0)+1,acc),{});
    const longest=mediaEntries.flatMap(m=>m.chains.filter(c=>c.complete).map(c=>({m,c}))).sort((a,b)=>b.c.depth-a.c.depth)[0]||null;
    return {meta:{generatedAt:new Date().toISOString(),dataRevision:data.meta?.revision||null,edition:data.meta?.edition||null,method:'Механичко извођење из relations главног графа (data.js). Власништво, финансирање, регулаторно испитивање и уређивачка улога остају раздвојени.',rules:{mediaEntity:'Ентитет је медијски ако је type=media; или категорија медији или новинарство уз тип компанија или платформа; или име, улога и биографија означавају медијску делатност (емитер, издавач, дистрибутер, медијска група, пружалац услуге); или га веза извора назива медијем.',ownership:'Веза је власничка ако опис везе садржи ознаке власништва, контроле, удела, акција, стицања, купца или продавца, а не припада искљученим обрасцима (дистрибуција, залога, потраживања, консултације, права емитовања, партнерство, захтев регулатора).',chain:'Ланац се гради узлазно од медија кроз власничке везе до крајњег власника, највише шест корака, са заштитом од циклуса. Ланац је потпун само ако стиже до државе или физичког лица и ако је сваки корак чињеница по извору. Пријаве акција из регистра (DECLARED_SECURITIES) остају видљиве у уделу али не чине корак ланца ка крајњем власнику; кораци морају имати бар једну заједничку годину када су године познате. Различити датуми, удели и улоге се не спајају. Одобрење без потврђеног закључења остаје посебан доказ, не корак власништва. Ланац није потврда данашњег власништва.',claim:'Ниво тврдње прати claimClass сваког корака; наводи и оспорене тврдње остају видљиви, али не чине потпун ланац.'},counts:{media:mediaEntries.length,potpun:counts.potpun||0,delimican:counts.delimican||0,nepoznat:counts.nepoznat||0},longestChain:longest?{mediaId:longest.m.id,mediaName:longest.m.name,depth:longest.c.depth,classification:longest.c.classification,path:[longest.m.name,...longest.c.steps.map(s=>s.ownerName)].reverse()}:null},media:mediaEntries};
  }
  /* OWNERSHIP-DERIVE-END */
  /* MEDIA-CAPTURE-DATA-START */
  const MEDIA_CAPTURE_TIMELINES = {
 "meta": {
  "generatedAt": "2026-10-25T02:56:00Z",
  "edition": "Пилот 01",
  "dataRevision": "a14f715e5613a924f1ab05964ef23d8097b62b43fb707abf6d857c8b8a11df68",
  "method": "Хронологије заокруживања медија изведене су само из постојећег корпуса, без нових интернет претрага: research/media-ownership.json (власнички ланци, финансирање и испитивања контроле изведени из главног графа), research/media-observations.json (мониторинг садржаја) и предмети из data.js: pink-political-support-and-election-coverage, pink-aofi-export-loans, media-ownership-telekom-mondo, telekom-kopernikus-acquisition-2018, telekom-wireless-media-2018-agreement, telekom-premier-league-rights-2021, sns-votr2-comment-voting-2019, happy-tv-official-and-claimed-control, informer-dojcinovic-civil-judgment, adria-news-control-transition-2026, h1n1-vaccine-procurement-and-b92-judgment, mitrovic-fatal-traffic-collision.",
  "hypothesis": "Корисничка хипотеза дат је ради провере и није чињеница: да су Курир, Пинк и слични медији купљени или везани уз СНС и да потом пропагирају.",
  "layers": {
   "ownership": "Власништво и контрола: уписани удови, купопродаје, регистри, регулаторна одобрења и испитивања стварне контроле.",
   "financing": "Финансирање и погодности: кредити, државни уговори, дистрибуциони уговори, заложна права и права преноса.",
   "editorial": "Уређивачке мере и садржај: мониторинзи, упозорења регулатора, изјаве о подршци и судске оцене објављеног садржаја."
  },
  "claimLevels": {
   "FACT": "чињеница по извору",
   "ALLEGATION": "приписани навод",
   "DISPUTED": "оспорени навод",
   "INFERENCE": "закључак за проверу",
   "HYPOTHESIS": "хипотеза"
  },
  "warning": "Власништво и уређивачка мера су различити доказни нивои. Поклапање датума није доказ утицаја. Ланац до државе значи уписан удео, не и утврђен утицај на уређивање. Присуство у хронологији не означава кривицу.",
  "counts": {
   "media": 19,
   "ownership": 44,
   "financing": 22,
   "editorial": 23,
   "eventsTotal": 89,
   "withAllThreeLayers": [
    "platform-kurir",
    "pink-media-group"
   ]
  }
 },
 "sources": {
  "s-f241a3db7": {
   "publisher": "BIRN Serbia",
   "title": "Komisija za zaštitu konkurencije da preispita prodaju Kurira",
   "url": "https://birn.rs/komisija-za-zastitu-konkurencije-da-preispita-prodaju-kurira/",
   "publishedAt": null
  },
  "s-e80b1a443": {
   "publisher": "Media Ownership Monitor Serbia / BIRN",
   "title": "Novim medijskim zakonima legalizovano vlasništvo države nad medijima",
   "url": "https://serbia.mom-gmr.org/sr/nalazi/mediji-pod-opsadom/",
   "publishedAt": null
  },
  "s-d1d02e4b2": {
   "publisher": "Комисија за заштиту конкуренције Републике Србије",
   "title": "Решење Комисије за заштиту конкуренције о концентрацији Мондо инц. и Адриа медиа групе",
   "url": "https://kzk.gov.rs/kzk/wp-content/uploads/2019/05/05122018-728-Mondo-Adriagrupa-sr.pdf",
   "publishedAt": "2018-12-05"
  },
  "s-a90355285": {
   "publisher": "Комисија за заштиту конкуренције Републике Србије",
   "title": "Решење број 6/0-02-735/2024-10 о одобрењу концентрације Телеком Србија - Mondo INC",
   "url": "https://kzk.gov.rs/kzk/wp-content/uploads/2026/02/Telekom-Srbija-ad-MONDO.pdf",
   "publishedAt": "2024-10-07"
  },
  "s-225b867d8": {
   "publisher": "N1",
   "title": "Kurir u rukama Telekoma: Državni operator postao većinski vlasnik Mondo INC",
   "url": "https://n1info.rs/biznis/kurir-u-rukama-telekoma-drzavni-operator-postao-vecinski-vlasnik-mondo-inc/",
   "publishedAt": "2026-01-12"
  },
  "s-441bd781b": {
   "publisher": "Telekom Srbija",
   "title": "STRATEGIC INVESTMENT IN DIGITAL CONTENT FUTURE: Telekom Srbija strengthens digital capacities by taking over Mondo Inc",
   "url": "https://mts.rs/About-Telekom/Media-center/a129321-STRATEGIC-INVESTMENT-IN-DIGITAL-CONTENT-FUTURE.html",
   "publishedAt": "2026-01-13"
  },
  "s-b3b38b4b0": {
   "publisher": "Telekom Srbija",
   "title": "Investitori i akcionari",
   "url": "https://mts.rs/O-Telekomu/Investitori-i-akcionari",
   "publishedAt": null
  },
  "s-4c99f248d": {
   "publisher": "Telekom Srbija",
   "title": "Ownership Structure",
   "url": "https://telekomsrbija.com/about-us/ownership-structure/",
   "publishedAt": null
  },
  "s-05d1f7f8b": {
   "publisher": "Агенција за привредне регистре",
   "title": "Решење Регистра заложног права, Зл. бр. 8358/2022",
   "url": "https://n1info.rs/wp-content/uploads/2024/03/14/1710444839-Ugovor-o-zaloyi-Mondo-AIK-banka-Firefly.pdf",
   "publishedAt": null
  },
  "s-91ba2d57c": {
   "publisher": "Центар за истраживачко новинарство Србије",
   "title": "Активисти СНС-а имали приступ Куриру и Еспресу преко ВотР2",
   "url": "https://www.cins.rs/sns-botovi-imali-pristup-kuriru-i-espresu/",
   "publishedAt": "2019-09-04"
  },
  "s-dd29fcb2a": {
   "publisher": "Мета",
   "title": "Мета: извештај о претњама за четврти квартал 2022.",
   "url": "https://about.fb.com/news/2023/02/metas-adversarial-threat-report-q4-2022/",
   "publishedAt": "2023-02-23"
  },
  "s-cd57dc782": {
   "publisher": "Radio-televizija Srbije, preneto iz Politike",
   "title": "Rat TV Pinka i Blica",
   "url": "https://www.rts.rs/lat/vesti/Prenosimo/1373944/Rat%2BTV%2B%22Pinka%22%2Bi%2B%22Blica%22.html",
   "publishedAt": "2013-08-07"
  },
  "s-6348024a8": {
   "publisher": "Радио-телевизија Србије, пренос Танјуга",
   "title": "Ukinut pritvor sinu Željka Mitrovića",
   "url": "https://www.rts.rs/lat/vesti/Hronika/1409684/Ukinut%2Bpritvor%2Bsinu%2B%C5%BDeljka%2BMitrovi%C4%87a.html",
   "publishedAt": "2013-10-04"
  },
  "s-511f136f5": {
   "publisher": "Centar za istraživačko novinarstvo Srbije",
   "title": "Željko Mitrović: Među najvećim smo izvoznicima u Srbiji",
   "url": "https://www.cins.rs/zeljko-mitrovic-medju-najvecim-smo-izvoznicima-u-srbiji/",
   "publishedAt": "2018-01-25"
  },
  "s-3b9027bc3": {
   "publisher": "Regulatorno telo za elektronske medije",
   "title": "TV Pink, registar pružalaca medijskih usluga",
   "url": "https://www.rem.rs/sr-lat/registar-pruzalaca-medijskih-usluga/1702",
   "publishedAt": null
  },
  "s-cb6802624": {
   "publisher": "Б92, пренос Бете",
   "title": "SNS se žalila RRA na TV Pink",
   "url": "https://www.b92.net/o/info/izbori2012/vesti?dd=10&mm=04&nav_id=599220&version=print&yyyy=2012",
   "publishedAt": "2012-04-10"
  },
  "s-1280e5324": {
   "publisher": "Istinomer, analiza direktora BIRODI-ja Zorana Gavrilovića",
   "title": "Beli i crni medijski perjanici, automedijska i autonovinarska cenzura",
   "url": "https://www.istinomer.rs/analize/beli-i-crni-medijski-perjanici-automedijska-i-autonovinarska-cenzura/",
   "publishedAt": "2015-05-28"
  },
  "s-50708da07": {
   "publisher": "Informer, preneto u UNS-u",
   "title": "Đilas i Mitrović: Totalni rat",
   "url": "https://uns.org.rs/sr/desk/vesti-iz-medija/17598/djilas-i-mitrovic-totalni-rat.html",
   "publishedAt": "2013-06-22"
  },
  "s-bd30c1922": {
   "publisher": "Republička radiodifuzna agencija",
   "title": "TV Pink upozorenje",
   "url": "https://rem.rs/sr-lat/arhiva/vesti/2013/08/tv-pink-upozorenje-a-dozvola-za-mrezu-k5-u-petak",
   "publishedAt": "2013-08-07"
  },
  "s-16da6752b": {
   "publisher": "Istinomer",
   "title": "Pink ima sva prava da me podržava",
   "url": "https://www.istinomer.rs/izjava/pink-ima-sva-prava-da-me-podrzava/",
   "publishedAt": "2016-02-08"
  },
  "s-4eb175b5a": {
   "publisher": "Centar za istraživačko novinarstvo Srbije",
   "title": "Otkrivamo podatke koje REM krije: Kako su u kampanji izveštavali Pink, Hepi, Prva i B92",
   "url": "https://www.uns.org.rs/sr/desk/vesti-iz-medija/155022/cins-otkrivamo-podatke-koje-rem-krije--kako-su-u-kampanji-izvestavali-pink-hepi-prva-i-b92.html",
   "publishedAt": "2024-01-25"
  },
  "s-02e6d2dd6": {
   "publisher": "Regulatorno telo za elektronske medije",
   "title": "Nacionalna Happy TV, registar pružalaca medijskih usluga",
   "url": "https://www.rem.rs/sr/registar-pruzalaca-medijskih-usluga/1471",
   "publishedAt": null
  },
  "s-4608e6e27": {
   "publisher": "BIRN i Reporters Without Borders",
   "title": "Happy TV, Media Ownership Monitor Serbia",
   "url": "https://www.serbia.mom-gmr.org/en/media/detail/outlet/happy-tv/",
   "publishedAt": null
  },
  "s-275ab4ec3": {
   "publisher": "BIRN i Reporters Without Borders",
   "title": "Informer, Media Ownership Monitor Serbia",
   "url": "https://serbia.mom-gmr.org/sr/mediji/detail/outlet/informer-2/",
   "publishedAt": null
  },
  "s-f2b41f75f": {
   "publisher": "KRIK",
   "title": "Potvrđena presuda Informeru zbog neistina o uredniku KRIK-a",
   "url": "https://www.krik.rs/potvrdena-presuda-informeru-zbog-neistina-o-uredniku-krik-a/",
   "publishedAt": "2019-03-11"
  },
  "s-245f6e3ce": {
   "publisher": "Европски суд за људска права",
   "title": "Radio Broadcasting Company B92 AD v. Serbia",
   "url": "https://hudoc.echr.coe.int/rum?i=001-226417",
   "publishedAt": "2023-09-05"
  },
  "s-9bd996530": {
   "publisher": "Комисија за заштиту конкуренције Републике Србије",
   "title": "Decision on approving concentration in summary procedure, 6/0-02-606/2018-12",
   "url": "https://kzk.gov.rs/kzk/wp-content/uploads/2018/12/2018-606-Decision-on-approving-concentration-in-summary-procedure-22okt2018.pdf",
   "publishedAt": "2018-10-22"
  },
  "s-deabb923e": {
   "publisher": "Raskrikavanje",
   "title": "Telekom kupio Kopernikus za 195 miliona evra",
   "url": "https://raskrikavanje.rs/telekom-kupio-kopernikus-za-195-miliona-evra/",
   "publishedAt": "2018-11-06"
  },
  "s-245a15d4a": {
   "publisher": "Комисија за заштиту конкуренције Републике Србије",
   "title": "Решење бр. 6/0-02-294/2017-15, Kopernikus Systems d.o.o. Beograd - Hotelsko ugostiteljsko i turističko preduzeće Prag a.d. Beograd",
   "url": "https://kzk.gov.rs/kzk/wp-content/uploads/2017/08/2017-294-KOPERNIKUS-SYSTEMS-HOTEL-PRAG.pdf",
   "publishedAt": null
  },
  "s-a897dd556": {
   "publisher": "Агенција за електронске медије Црне Горе",
   "title": "Одлука бр. UP I 02-350/24-125/7 о измени и допуни одобрења за аудиовизуелну медијску услугу „MTEL“",
   "url": "https://amu.me/wp-content/uploads/2018/05/UP-I-02-350-24-125-7-Izmjena-odobrenja-Mtel.pdf",
   "publishedAt": null
  },
  "s-3e8f72921": {
   "publisher": "Државна ревизорска институција",
   "title": "Извештај о ревизији финансијских извештаја Министарства финансија, Београд, за 2021. годину",
   "url": "https://www.mfin.gov.rs/upload/media/ImvGFB_633a976e3a44a.pdf",
   "publishedAt": "2022-06-06"
  },
  "s-be773dd83": {
   "publisher": "N1 / Beta",
   "title": "Yet another state Telekom Serbia odd deal - € 100 mil per season for EPL matches",
   "url": "https://n1info.rs/english/news/yet-another-telekom-serbia-odd-deal-e-100-mil-per-season-for-epl-matches/",
   "publishedAt": "2021-07-20"
  },
  "s-6c3cf340b": {
   "publisher": "N1 / SportBusiness",
   "title": "Telekom Srbija platio prava na Premijer ligu uz povećanje od više od 700 odsto",
   "url": "https://n1info.rs/biznis/sportbusiness-o-telekomu-i-kupovini-prava-za-premijer-ligu/",
   "publishedAt": "2021-10-12"
  },
  "s-a44651214": {
   "publisher": "Forbes Srbija",
   "title": "EKSKLUZIVNO Telekom ostao dužan konsultantu za kupovinu prava na Premijer ligu: Britanci morali da traže izvršenje",
   "url": "https://forbes.n1info.rs/novac/ulaganje/ekskluzivno-telekom-ostao-duzan-konsultantu-za-kupovinu-prava-za-premijer-ligu-britanci-morali-da-traze-izvrsenje/",
   "publishedAt": "2024-10-25"
  },
  "s-6bb090a16": {
   "publisher": "Premier League",
   "title": "Premier League Broadcast Deals & Broadcasting Rights 2025-28",
   "url": "https://www.premierleague.com/en/media/broadcasters",
   "publishedAt": null
  },
  "s-31ec3b2ff": {
   "publisher": "United Group",
   "title": "United Group announces leadership changes following strategic re-focus",
   "url": "https://united.group/wp-content/uploads/2025/06/united_group_announces_leadership_changes_following_strategic_re-focus.pdf",
   "publishedAt": "2025-06-16"
  },
  "s-8a6d87b88": {
   "publisher": "United Group",
   "title": "Alpac Capital and United Group announce agreement for the sale of Adria News Network",
   "url": "https://united.group/alpac-capital-and-united-group-announce-agreement-for-the-sale-of-adria-news-network/",
   "publishedAt": "2026-05-29"
  },
  "s-119850933": {
   "publisher": "N1 Srbija, prenosi saopštenje sindikata i odgovor Komisije",
   "title": "Komisija za zaštitu konkurencije: Odobrena prodaja medija ANN",
   "url": "https://n1info.rs/vesti/komisija-za-zastitu-konkurencije-odobrena-prodaja-medija-ann/",
   "publishedAt": "2026-08-27"
  },
  "s-6f42f64f5": {
   "publisher": "Raskrikavanje",
   "title": "United Group obavestio menadžment da je prodaja N1 i Nove završena - luksemburške dozvole još nisu stigle",
   "url": "https://raskrikavanje.rs/united-group-obavestio-menadzment-da-je-prodaja-n1-i-nove-zavrsena-luksemburske-dozvole-jos-nisu-stigle/",
   "publishedAt": "2026-08-26"
  },
  "s-416879325": {
   "publisher": "Udruženje novinara Srbije, izvor Raskrikavanje",
   "title": "Luksemburški regulator ispituje ko zaista kontroliše N1 i odluke njegove redakcije",
   "url": "https://www.uns.org.rs/sr/desk/vesti-iz-medija/191966/luksemburski-regulator-ispituje-ko-zaista-kontrolise-n1-i-odluke-njegove-redakcije.html",
   "publishedAt": "2026-10-05"
  },
  "odihr-serbia-election-final-2023": {
   "publisher": "OSCE Office for Democratic Institutions and Human Rights (ODIHR)",
   "title": "Republic of Serbia: Early Parliamentary Elections, 17 December 2023, ODIHR Election Observation Mission Final Report",
   "url": "https://odihr.osce.org/sites/default/files/f/documents/1/3/563505_0.pdf",
   "publishedAt": "2024-02-28"
  },
  "rem-serbia-election-monitoring-2023-extract": {
   "publisher": "Regulatory Authority for Electronic Media (REM), Serbia",
   "title": "Izbori 2023: Osnovni izvodi iz dela materijala monitoringa medijske kampanje za republičke, pokrajinske i lokalne izbore, 1.11.2023-14.12.2023",
   "url": "https://www.rem.rs/uploads/files/Izbori%202023/Izbori-Javni%20servisi%20i%20kablovci-01%20nov%20do%2014%20dec.pdf",
   "publishedAt": "2023-12-26"
  },
  "crta-media-monitoring-2022-campaign-first-three-weeks": {
   "publisher": "CRTA (Center for Research, Transparency and Accountability)",
   "title": "Preliminarni izveštaj o monitoringu medija: Varljivi pluralizam u izbornoj kampanji, 15. februar-4. mart 2022",
   "url": "https://crta.rs/wp-content/uploads/2022/03/Posmatracka-misija-Crte-Preliminarni-izvestaj-o-monitoringu-medija-Varljivi-pluralizam-u-izbornoj-kampanji.pdf",
   "publishedAt": "2022-03-18"
  }
 },
 "media": [
  {
   "id": "platform-kurir",
   "name": "Курир",
   "role": "Онлајн таблоид. Власничка веза није унета у главни граф; ланац се прати преко издавача Адриа медиа групе и Мондо инц.-а према извештавању и уговору о дистрибуцији Курир ТВ.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2018-10-01",
       "text": "БИРН извештава да су Мондо и Вајерлес медиа потписале споразум о преузимању Адриа медиа групе, у тексту о продаји Курира; цена и извор средстава за стицање остали су необјављени.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7"
       ]
      },
      {
       "date": "2018-12-05",
       "text": "Комисија за заштиту конкуренције одобрила је да Мондо инц. стече појединачну контролу над Адриа медиа групом и наведеним зависним друштвима куповином удела; решење не потврђује засебно закључење.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-d1d02e4b2"
       ]
      },
      {
       "date": "2018-12",
       "text": "Media Ownership Monitor наводи да је Мондо инц. те године постао власник Адриа медиа групе; прегледани извори не утврђују да је куповину финансирао Телеком.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-e80b1a443"
       ]
      },
      {
       "date": "2018-12-05",
       "text": "Исто решење Комисије описује ланац у том тренутку: Игор Жежељ контролор и једини члан Мобил медиа; Мобил медиа једини члан Вајерлес медиа; Вајерлес медиа матично друштво и једини члан Монда. Крајњи власник је физичко лице.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-d1d02e4b2"
       ]
      },
      {
       "date": "2024-07-10",
       "text": "Комисији је као акт о концентрацији достављено писмо о намерама које предвиђа будуће стицање 80 одсто удела у Mondo INC од стране Телекома; решење се на њега позива, а не утврђује датум закључења ни упис.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a90355285"
       ],
       "evidenceLocator": "Изрека, тачка I, стр. 1, редови 14-19; одељак о опису трансакције, стр. 4, редови 165-171."
      },
      {
       "date": "2024-10-07",
       "text": "Комисија је одобрила предложено стицање појединачне контроле Телекома над Мондо инц. куповином 80 одсто удела. У тренутку пријаве ВМГ медиа је држала 100 одсто удела у Мондо инц., а Жежељ је наведен као крајњи власник оба друштва. Одобрење није потврда закључења.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a90355285"
       ]
      },
      {
       "date": "2025-12-31",
       "text": "Н1 је пренео, по подацима АПР-а, да је Телеком Србија уписао 80 одсто удела у Мондо инц., да је ВМГ медиа задржала 20 одсто и да је Жежељ уписан са 20 одсто удела у ВМГ медији; наслов извештаја гласи „Kurir u rukama Telekoma“.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-225b867d8"
       ]
      },
      {
       "date": "2026-01-13",
       "text": "Телеком Србија је објавио преузимање 80 одсто Монда и навео да трансакција обухвата и Фајерфлај продакшнс; саопштење не наводи да ли је коришћена опција из уговора из 2018.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-441bd781b"
       ]
      },
      {
       "date": "2024-10-07",
       "text": "Изнад Монда у ланцу: Република Србија држи 58,11 одсто акција Телекома према његовој страници (наведено као непромењено од 2012), а решење Комисије од 7. октобра 2024. наводи 58,10 одсто и контролу. Ланац вођен до Курира преко Монда тиме формално води до државе.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-4c99f248d",
        "s-a90355285"
       ],
       "evidenceLocator": "Ownership Structure, Stable ownership structure; решење КЗК 6/0-02-735/2024-10."
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2018-10-15",
       "text": "Уговор о стратешком партнерству Телекома и Вајерлес медиа: према БИРН-овој провери уговора, Телеком би исплатио 37,9 милиона евра, уз услове улагања и дистрибуције и петогодишњу клаузулу за стицање удела. Уговорна обавеза не показује извршену исплату.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7"
       ]
      },
      {
       "date": "2018-10-15",
       "text": "Вајерлес медиа се обавезао да у Мондо уложи 27,95 милиона евра у року од пет година.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7"
       ],
       "dateEnd": "2023-10-15"
      },
      {
       "date": "2019-12-27",
       "text": "Уговори о дистрибуцији ТВ програма између Мондо инц. и Телекома заведени 27. и 30. децембра 2019; АПР је 26. октобра 2022. уписао залогу свих садашњих и будућих потраживања Монда из тих уговора за обезбеђење дуга Фајерфлај продакшнса. Није познато колико је фактурисано, исплаћено или наплаћено.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-05d1f7f8b"
       ],
       "dateEnd": "2022-10-26"
      },
      {
       "date": "2020-02-10",
       "text": "Телеком Србија је, према решењу Комисије, ексклузивни дистрибутер Курир ТВ по уговору са Mondo INC за период до 10. фебруара 2025; уговор је одобрен решењем 4/0-03-17/2020-8, а решење не наводи уговорну цену, исплате нити приход Mondo INC.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a90355285"
       ],
       "evidenceLocator": "Страна 2, редови 90-93 решења: ексклузивна дистрибуција Курир ТВ од 10.02.2020. до 10.02.2025.",
       "dateEnd": "2025-02-10"
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2019-09-04",
       "text": "ЦИНС је објавио анализу кода апликације ВотР2, која је омогућавала аутоматизовано позитивно и негативно гласање на коментарима на сајтовима Курира и Еспреса, и преко IP адресе повезао апликацију са интернет тимом СНС-а. Курир је негирао да је дао свој код; судски исход није утврђен.",
       "claimClass": "ALLEGATION",
       "claimLevel": "приписани навод",
       "sourceIds": [
        "s-91ba2d57c"
       ]
      }
     ]
    }
   },
   "gaps": [
    "Главни граф не садржи директну власничку везу Курир и Адриa медиа груп; веза постоји у насловима и текстовима извора БИРН-а и Н1 и у уговору о дистрибуцији Курир ТВ закљученом са Mondo INC.",
    "Мониторинзи у корпусу (ЦРТА 2022, ОДИХР 2023, РЕМ 2023) обухватају телевизије, не онлајн таблоиде; за Курир нема мереног удела ни тона у кампањама.",
    "Уговори о партнерству и дистрибуцији не показују уређивачки утицај Телекома; корпус не бележи уређивачку директиву ни мерење садржаја Курира после промене власништва.",
    "Није пронађен документ о куповини Курира од стране СНС-а, странке или лица повезаног са странком; документовани купци у ланцу су приватна група Жежеља, а потом већински државни Телеком."
   ]
  },
  {
   "id": "pink-media-group",
   "name": "Пинк (ТВ Пинк и Пинк интернешенел компани)",
   "role": "Пружалац услуге ТВ Пинк и придружена компанија Пинк интернешенел. Према регистру РЕМ-а власник и главни уредник Жељко Митровић.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2013",
       "text": "РТС (пренос Политике) и РТС (пренос Танјуга) идентификују Жељка Митровића као власника ТВ Пинк.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-cd57dc782",
        "s-6348024a8"
       ],
       "evidenceLocator": "RTS/Politika, први пасус и пасус о политичкој реконструкцији; RTS, наслов и први пасус од 4. октобра 2013."
      },
      {
       "date": "2018-01-25",
       "text": "ЦИНС описује Митровића као власника фирме Пинк интернешенел компани, емитера Пинка; корпоративни идентитет каснијег назива није утврђен у корпусу.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-511f136f5"
       ],
       "evidenceLocator": "Главни текст, уводни одељак о фирми Pink International Company."
      },
      {
       "date": "2022-08-05",
       "text": "Регистар РЕМ-а наводи Митровића као власника 100 одсто удела пружаоца услуге ТВ Пинк и главног и одговорног уредника.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-3b9027bc3"
       ],
       "evidenceLocator": "Унос ТВ Pink, поља власничка структура ПМУ и главни и одговорни уредник."
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2014-01-01",
       "text": "ЦИНС је, позивајући се на податке Управе за трезор, навео да је државна Агенција за осигурање и финансирање извоза (АОФИ) од 2014. до 2017. одобрила Пинк интернешенел компанији зајмове у укупном износу од готово 10,5 милиона евра; АОФИ није доставио детаље о намени и критеријумима.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-511f136f5"
       ],
       "evidenceLocator": "Одељак о подацима Управе за трезор; параграфи о укупној помоћи и одбијању АОФИ-ја да достави детаље.",
       "dateEnd": "2017-12-31",
       "dateLabel": "2014-2017"
      },
      {
       "date": "2014-12",
       "text": "Ранији извештај ЦИНС-а наводи кредит од 1,4 милиона евра за уговоре са телекомуникационим операторима у Сарајеву и Подгорици.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-511f136f5"
       ]
      },
      {
       "date": "2017-03",
       "text": "Пинк је добио краткорочни зајам од нешто више од 3,2 милиона евра; трезорски подаци указују да је тај износ био део шире помоћи.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-511f136f5"
       ]
      },
      {
       "date": "2018-01-25",
       "text": "Митровић је у истом тексту рекао да је кредит враћен и да фирма извози програм и услуге; демант и тврдња о враћању остају очувани, без документованог доказа о исплати.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-511f136f5"
       ]
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2012-04-10",
       "text": "Б92 преноси Бету: СНС се жалила РРА-у наводећи да је Пинк у изборима 2012. фаворизовао кандидате Демократске странке; извештај не утврђује независно да је телевизија то учинила.",
       "claimClass": "ALLEGATION",
       "claimLevel": "приписани навод",
       "sourceIds": [
        "s-cb6802624"
       ]
      },
      {
       "date": "2012",
       "text": "Ретроспективна анализа директора BIRODI-ja: позитиван тон извештавања ТВ Пинк о Драгану Ђиласу у кампањи 2012. износио је 68 одсто; анализа не документује јавно одобравање кандидата од стране Митровића.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-1280e5324"
       ]
      },
      {
       "date": "2013-06-22",
       "text": "Тадашњи извештај Информера (пренет у УНС) описује јавни спор и приписује Митровићу двонедељне оптужбе на рачун Ђиласа; извештај не утврђује датум почетка критика.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-50708da07"
       ]
      },
      {
       "date": "2013-06",
       "text": "Политика (пренето на РТС) наводи да је приближавање Пинка СНС-у било у току пре саобраћајне несреће, да је телевизија преносила скупове СНС-а и датира јавно писмо против лидера ДС-а у јун 2013. Описује редакцијски контекст и временски редослед, не и узрок промене уређивачког става.",
       "claimClass": "ALLEGATION",
       "claimLevel": "приписани навод",
       "sourceIds": [
        "s-cd57dc782"
       ],
       "dateEnd": "2013-07-18"
      },
      {
       "date": "2013-08-07",
       "text": "РРА је изрекла меру упозорења емитеру ТВ Пинк (Пинк интернешенел компани) због кршења Закона о радиодифузији, Закона о јавном информисању и Кодекса о понашању емитера и наложила прекид кампање против појединаца или организација, у контексту сукоба са Блицом; Митровић је одбацио политичку мотивацију.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-bd30c1922",
        "s-cd57dc782"
       ]
      },
      {
       "date": "2014",
       "text": "Поређење BIRODI-ja забележило је више позитивног извештавања о СНС-у него 2012. и да прилог о изборним активностима Демократске странке није био међу три најзаступљенија на Пинку у последњих 13 дана кампање.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-1280e5324"
       ]
      },
      {
       "date": "2015-12-29",
       "text": "Премијер Вучић је на ТВ Прва рекао да Пинк подржава рад Владе и да на то има право.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-16da6752b"
       ]
      },
      {
       "date": "2022-02-15",
       "text": "ЦРТА мониторинг прве три недеље кампање, збирно за пет канала са националном фреквенцијом (РТС, Пинк, Прва, Хепи, Б92): Вучићу је припало 85 одсто времена међу председничким кандидатима; 80 одсто извештавања о њему оцењено је неутралним, 20 одсто позитивним. Збирни податак, не вредност за Пинк појединачно.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "crta-media-monitoring-2022-campaign-first-three-weeks"
       ],
       "dateEnd": "2022-03-04",
       "dateLabel": "15.2-4.3.2022"
      },
      {
       "date": "2023-11-21",
       "text": "ОДИХР: председник Вучић појавио се у 75 одсто вести ТВ Пинк које нису повезане са изборима; број прилога није наведен и налаз сам по себи не доказује пристрасност, мотив ни утицај власништва.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "odihr-serbia-election-final-2023"
       ],
       "evidenceLocator": "Завршни извештај, одељак X.C, штампана стр. 20, фуснота 98.",
       "dateEnd": "2023-12-14"
      },
      {
       "date": "2023-12",
       "text": "ЦИНС је објавио податке мониторинга кампање 2023. које РЕМ није објавио: преко 18 сати за листу окупљену око СНС-а и око 14 сати за активности председника Вучића на ТВ Пинк (период кампање 1.11-14.12.2023).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-4eb175b5a"
       ]
      }
     ]
    }
   },
   "gaps": [
    "Није пронађен извор који документује куповину Пинка, удео СНС-а, државе или повезаног лица; регистар РЕМ-а, ЦИНС и штампа из 2013. наводе приватног власника без забележене промене.",
    "Мониторинзи мере време и тон, не власнички утицај; РЕМ није објавио појединачне резултате мониторинга 2023. за приватне канале са националном фреквенцијом (Б92, Хепи, Пинк, Прва), па су квантификовани подаци из истраживања ЦИНС-а.",
    "Услови појединачних АОФИ зајмова, разлог избора корисника и документ о коначном враћању нису јавно познати; постоји само власникова изјава да је кредит враћен.",
    "За хипотезу недостаје документ који повезује зајмове или власништво са уређивачким наређењем, сведочење уредника или упоредиво мерење садржаја пре и после сваког финансијског догађаја."
   ],
   "altEntityIds": [
    "pink-media-group",
    "pink-international-company"
   ]
  },
  {
   "id": "platform-espreso",
   "name": "Еспресо",
   "role": "Онлајн медиј; власничка веза није унета у главни граф.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": []
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2019-09-04",
       "text": "ЦИНС: апликација ВотР2 омогућавала је аутоматизовано гласање и на коментарима Еспреса и повезана са интернет тимом СНС-а преко IP адресе; директорка Еспреса негирала је да је дала код. Судски исход није утврђен.",
       "claimClass": "ALLEGATION",
       "claimLevel": "приписани навод",
       "sourceIds": [
        "s-91ba2d57c"
       ]
      }
     ]
    }
   },
   "gaps": [
    "Без податка о власништву и финансирању у корпусу; навод о гласању је новинарски налаз са сачуваним негирањем."
   ]
  },
  {
   "id": "platform-local-news",
   "name": "Локални информативни медији",
   "role": "Скуп локалних информативних сајтова према извештају платформе Мета.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": []
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2022-Q4",
       "text": "Извештај Мете за четврти квартал 2022. приписује мрежи повезаној са запосленима СНС-а медијску активност међу локалним информативним медијима (обрасци координисане неаутентичности); приписани навод, не утврђена чињеница.",
       "claimClass": "ALLEGATION",
       "claimLevel": "приписани навод",
       "sourceIds": [
        "s-dd29fcb2a"
       ]
      }
     ]
    }
   },
   "gaps": [
    "Без идентификованих појединачних медија, власништва и финансирања у корпусу."
   ]
  },
  {
   "id": "b92",
   "name": "Радиодифузно предузеће Б92 а.д.",
   "role": "Радиодифузно предузеће; власничка веза није унета у главни граф.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": []
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2022-02-15",
       "text": "ЦРТА мониторинг 2022, збирно за пет канала са националном фреквенцијом укључујући Б92: Вучићу 85 одсто времена међу председничким кандидатима; 80 одсто неутралан и 20 одсто позитиван тон. Збирни податак, не вредност за Б92 појединачно.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "crta-media-monitoring-2022-campaign-first-three-weeks"
       ],
       "dateEnd": "2022-03-04",
       "dateLabel": "15.2-4.3.2022"
      },
      {
       "date": "2023-09-05",
       "text": "Европски суд за људска права једногласно је утврдио повреду члана 10 Конвенције у предмету Б92 против Србије: домаће санкције због извештавања о набавци вакцина против Х1Н1 биле су несразмерне, а медиј је поступао у доброј вери уз дужну новинарску пажњу. Пресуда се тиче слободе изражавања, не кривице за набавку.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-245f6e3ce"
       ]
      },
      {
       "date": "2023-11-21",
       "text": "ОДИХР: председник Вучић појавио се у 72 одсто вести ТВ Б92 које нису повезане са изборима; број прилога није наведен и налаз не доказује пристрасност ни утицај власништва.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "odihr-serbia-election-final-2023"
       ],
       "evidenceLocator": "Завршни извештај, одељак X.C, штампана стр. 20, фуснота 98.",
       "dateEnd": "2023-12-14"
      }
     ]
    }
   },
   "gaps": [
    "Власништво и финансирање Б92 нису унети у корпус; РЕМ није објавио резултате мониторинга 2023. за Б92, на шта упозорава ОДИХР."
   ]
  },
  {
   "id": "happy-tv",
   "name": "Хепи ТВ",
   "role": "Пружалац услуге Хепи ТВ; у регистру власник Идеограм д.о.о., крајњи власник није утврђен у корпусу.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2024-01-31",
       "text": "Регистар РЕМ-а наводи Идеограм д.о.о. као власника 100 одсто удела пружаоца услуге Хепи ТВ.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-02e6d2dd6"
       ]
      },
      {
       "date": "2024-01-31",
       "text": "Профил Media Ownership Monitor-а наводи Владану Ћировић као власницу Идеограма, али бележи и јавна помињања Предрага Ранковића као стварног власника и Вучићеву опаску, уз изричиту ограду да име Ранковића није у званичним документима о власништву. Непотврђена и оспорена тврдња, не доказ контроле.",
       "claimClass": "DISPUTED",
       "claimLevel": "оспорени навод",
       "sourceIds": [
        "s-4608e6e27"
       ],
       "dateLabel": "профил МОМ, недатиран"
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2022-02-15",
       "text": "ЦРТА мониторинг 2022, збирно за пет канала укључујући Хепи: Вучићу 85 одсто времена међу кандидатима; 80 одсто неутралан, 20 одсто позитиван тон. Збирни податак, не вредност за Хепи појединачно.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "crta-media-monitoring-2022-campaign-first-three-weeks"
       ],
       "dateEnd": "2022-03-04",
       "dateLabel": "15.2-4.3.2022"
      },
      {
       "date": "2023-12",
       "text": "ОДИХР наводи да је Хепи ТВ у последњој недељи кампање 2023. емитовао гостовања Вучића у емисијама, али објављени извештај не даје упоредив бројчани удео за Хепи; ЦИНС је објавио податке за Пинк, Хепи, Прву и Б92 које РЕМ није објавио, а корпус чува квантификовану вредност само за Пинк.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "odihr-serbia-election-final-2023",
        "s-4eb175b5a"
       ]
      }
     ]
    }
   },
   "gaps": [
    "Ланац власништва стаје на Идеограми (крајњи власник није унет); квантитативни налаз мониторинга за Хепи недостаје."
   ]
  },
  {
   "id": "insajder-tim",
   "name": "Информер (Инсајдер тим д.о.о.)",
   "role": "Издавач Информера; власништво према недатираном профилу Media Ownership Monitor-а.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": null,
       "text": "Профил Media Ownership Monitor-а наводи Драгана Ј. Вучићевића као власника 99 одсто удела и главног уредника, а Дамира Драгића као власника једног одсто.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-275ab4ec3"
       ],
       "dateLabel": "профил МОМ, недатиран"
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2016-04",
       "text": "Стеван Дојчиновић је покренуо грађанску парницу против Инсајдер тима и уредника због низа текстова Информера.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f2b41f75f"
       ]
      },
      {
       "date": "2018-05",
       "text": "Виши суд у Београду досудио је 130.000 динара због повреде части и угледа и 20.000 динара због повреде приватности.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f2b41f75f"
       ]
      },
      {
       "date": "2019-03-11",
       "text": "Апелациони суд је одбио жалбу као неосновану и потврдио пресуду; КРИК наводи да је утврђена и повреда претпоставке невиности. Грађанска пресуда за конкретне објаве, не кривична осуда за уређивачку политику.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f2b41f75f"
       ]
      }
     ]
    }
   },
   "gaps": [
    "Без податка о финансирању у корпусу; пресуде се односе на конкретне текстове, не на политичку контролу издавача."
   ]
  },
  {
   "id": "kopernikus-technology",
   "name": "Коперникус технолоџи",
   "role": "Кабловски оператор и оператор широкопојасног приступа; од 2018. у контроли Телекома Србија.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2016-12-21",
       "text": "Kopernikus Corporation B.V. уписан је као једини члан са 100 одсто удела (стање описано у решењу Комисије из 2017).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-245a15d4a"
       ],
       "evidenceLocator": "PDF страна 3, редови 102-111."
      },
      {
       "date": "2017",
       "text": "Комисија у поступку из 2017. наводи Срђана Миловановића као јединог власника Kopernikus Corporation B.V.; описано стање из 2017, без потврде каснијег власништва.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-245a15d4a"
       ]
      },
      {
       "date": "2018-10-22",
       "text": "Комисија за заштиту конкуренције одобрила је стицање контроле Телекома Србија над Коперникус технолоџи куповином удела.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-9bd996530"
       ]
      },
      {
       "date": "2018-11-01",
       "text": "Раскривање је из пратећих докумената везаних за продају израчунало цену од 195 милиона евра; главни уговор није био јаван, а прегледани извори не дају налаз о незаконитости.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-deabb923e"
       ],
       "evidenceLocator": "Решење Комисије, одељци I-II; Раскривање, пасуси о пратећим документима и одбијеним понудама сувласника."
      },
      {
       "date": "2024-10-07",
       "text": "Изнад у ланцу: Република Србија држи 58,11 одсто акција Телекома према његовој страници, а решење Комисије наводи 58,10 одсто и контролу; ланац Коперникус технолоџи води до државне већине.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-4c99f248d",
        "s-a90355285"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Кабловски оператор: корпус не бележи мерење садржаја његових канала ни уређивачке мере; власнички слој је документован, садржајни није."
   ]
  },
  {
   "id": "arena-channels-group",
   "name": "Арена каналс груп",
   "role": "Оператер Арена спорт канала у власништву Телекома Србија према Media Ownership Monitor-у.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": null,
       "text": "Media Ownership Monitor идентификује Арену каналс груп као Телекомову компанију и оператера Арена спорт канала; власнички и дистрибутивни однос, не уређивачка контрола других издавача.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-e80b1a443",
        "s-6bb090a16"
       ],
       "dateLabel": "профил МОМ, до ажурирања 2024"
      },
      {
       "date": "2024-10-07",
       "text": "Преко Телекома ланац води до Републике Србије (58,11 одсто према страници Телекома, 58,10 одсто према решењу Комисије).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-4c99f248d",
        "s-a90355285"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2021-07-20",
       "text": "Бета/Н1 извештава о шестогодишњим правима Првијер лиге за Телеком/Арену по око 100 милиона евра по сезони; директор Телекома цену назвао пословном тајном.",
       "claimClass": "DISPUTED",
       "claimLevel": "оспорени навод",
       "sourceIds": [
        "s-be773dd83"
       ]
      },
      {
       "date": "2021-10-12",
       "text": "СпортБизнис/Н1: пријављена цена око 700 одсто већа од претходног циклуса (око 12 милиона евра по сезони), уз објашњење надметањем са Јунајтед медијом.",
       "claimClass": "DISPUTED",
       "claimLevel": "оспорени навод",
       "sourceIds": [
        "s-6c3cf340b"
       ]
      },
      {
       "date": "2024-09",
       "text": "Форбс: Фјучр медија сервисис тражио је принудно извршење фактуре од 620.000 евра по уговору о naknadi за успех; суд дозволио извршење, поверилац повукао предлог за око две недеље. Форбс закључује да је дуг вероватно плаћен, што је закључак, не потврђена изјава страна.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a44651214"
       ]
      },
      {
       "date": "2025",
       "text": "Текућа листа емитера Првијер лиге наводи Арена спорт за Србију и суседне територије за сезоне 2025/26 до 2027/28.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-6bb090a16"
       ]
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Корпус не мерљиво уређивачки садржај Арена спорт канала; спортска права и консултантски спор нису доказ пропаганде ни злоупотребе."
   ]
  },
  {
   "id": "english-premier-league",
   "name": "Премијер лига Енглеске",
   "role": "Спортско такмичење чија су права преноса у корпусу везана за Телеком и Арену; није издавач, укључена јер је у регистру медијских ентитета корпуса и носи новчане догађаје.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": []
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2021-07-20",
       "text": "Бета/Н1: шестогодишња права преноса за Телеком по око 100 милиона евра по сезони; цена није потврђена од Телкома.",
       "claimClass": "DISPUTED",
       "claimLevel": "оспорени навод",
       "sourceIds": [
        "s-be773dd83"
       ]
      },
      {
       "date": "2021-10-12",
       "text": "СпортБизнис/Н1: пријављено повећање од преко 700 одсто у односу на претходни циклус.",
       "claimClass": "DISPUTED",
       "claimLevel": "оспорени навод",
       "sourceIds": [
        "s-6c3cf340b"
       ]
      },
      {
       "date": "2025",
       "text": "Листа емитера Првијер лиге наводи Арена спорт за Србију и суседне територије 2025/26 до 2027/28.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-6bb090a16"
       ]
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Није медијски издавач; без власничког и уређивачког слоја у корпусу."
   ]
  },
  {
   "id": "wmg-media",
   "name": "WMG Media д.о.о.",
   "role": "Друштво из групе Вајерлес медиа; упис власништва према Н1 и пријави концентрације.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2024-10-07",
       "text": "Према пријави концентрације, ВМГ медиа (WMG Media) држала је 100 одсто удела у Мондо инц., а Игор Жежељ је наведен као крајњи власник оба друштва; стање при пријави, не тренутни упис.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a90355285"
       ]
      },
      {
       "date": "2025-12-31",
       "text": "Н1 према упису АПР-а: Жежељ уписан са 20 одсто удела у ВМГ медији са улогом од 439,9 милиона динара.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-225b867d8"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Преосталих 80 одсто ВМГ медије није разложено у корпусу."
   ]
  },
  {
   "id": "united-group",
   "name": "United Group B.V.",
   "role": "Матично друштво групе; према саопштењима већински власник BC Partners, а оснивач и мањински акционар Драган Шолак.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2025-06-16",
       "text": "Саопштење United Group: BC Partners већински власник; Драган Шолак оснивач и мањински акционар који се повлачи са функције.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-31ec3b2ff"
       ]
      },
      {
       "date": "2026-05-29",
       "text": "Summer Parent (наведен као крајњи акционар United Group) и Alpac Capital објавили су споразум о продаји Adria News мреже, уз очекивање завршетка након регулаторних одобрења.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-8a6d87b88"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Корпус не бележи финансирање ни мониторинг садржаја канала групе у Србији изван предмета Adria News."
   ]
  },
  {
   "id": "adria-news",
   "name": "Adria News S.à r.l.",
   "role": "Луксембуршка компанија носилац дозвола мреже којој припада Н1; у 2026. предмет промене контроле.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2026-05-29",
       "text": "Објављен споразум о продаји Adria News (Н1, Нова С и осталих) купцу European Future Media Investments, уз услов регулаторних одобрења и очекивање завршетка у другој половини 2026.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-8a6d87b88"
       ]
      },
      {
       "date": "2026-06-08",
       "text": "Пријављена концентрација EFMI и Adria News; Н1 је 27. августа пренео да је Комисија одобрила. Према подацима АПР-а које је пренео Раскривање, Педро Варгас Дејвид је 17. августа уписан као директор више српских медијских компанија.",
       "claimClass": "ALLEGATION",
       "claimLevel": "приписани навод",
       "sourceIds": [
        "s-119850933",
        "s-6f42f64f5"
       ]
      },
      {
       "date": "2026-08-24",
       "text": "Интерно обавештење United Group описало је продају више медија као у највећој мери спроведену, уз пренос дозвола као засебан корак; 28. августа група је навела да је продаја послова знатно спроведена.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-6f42f64f5",
        "s-8a6d87b88"
       ]
      },
      {
       "date": "2026-09-29",
       "text": "Луксембуршки регулатор АЛИА захтевао је од Adria News документа о власништву и одлучивању о програму, са роком до 9. октобра 2026; исход захтева није познат у корпусу (испитивање стварне контроле отворено).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-416879325"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": [
      {
       "date": "2023-11-01",
       "text": "РЕМ извод мониторинга кампање 2023. за Н1, који припада мрежи Adria News према предмету продаје: 2 сата, 13 минута и 4 секунде за листу Александра Вучића, односно 1,09 одсто кодираног садржаја прилога кампање и појављивања државних функционера; плаћене политичке поруке искључене.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "rem-serbia-election-monitoring-2023-extract"
       ],
       "evidenceLocator": "REM extract, printed p. 28, N1 participant table; правила обухвата и искључења на printed p. 2.",
       "dateEnd": "2023-12-14"
      },
      {
       "date": "2023-11-21",
       "text": "ОДИХР за Н1: 23 одсто садржаја главних информативних програма било је посвећено председнику; 55 одсто тог садржаја кодирано је као негативног тона.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "odihr-serbia-election-final-2023"
       ],
       "evidenceLocator": "Завршни извештај, одељак X.C, стр. 21, фуснота 102.",
       "dateEnd": "2023-12-14"
      }
     ]
    }
   },
   "gaps": [
    "Власничка структура EFMI и Алпак капитала и стварна контрола над програмом нису утврђене; исход поступка АЛИА непознат; урађено је само да Н1 остане приказан с ознаком мреже Adria News."
   ]
  },
  {
   "id": "mobil-media",
   "name": "Мобил медиа д.о.о.",
   "role": "Друштво у ланцу Жежељ, Вајерлес медиа, Мондо.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2018-12-05",
       "text": "Решење Комисије описује Игора Жежеља као контролора и јединог члана Мобил медиа.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-d1d02e4b2"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Мобил медиа је једини члан Вајерлес медије; без засебних финансијских и уређивачких података у корпусу."
   ]
  },
  {
   "id": "wireless-media",
   "name": "Вајерлес медиа д.о.о.",
   "role": "Друштво из групе Жежељ; страна у уговору са Телекомом из 2018.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2018-12-05",
       "text": "Решење Комисије: Мобил медиа једини члан Вајерлес медије (стање описано у поступку из 2018).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-d1d02e4b2"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2018-10-15",
       "text": "Уговор о стратешком партнерству са Телекомом: исплата 37,9 милиона евра, обавеза улагања 27,95 милиона евра у Мондо током пет година, право прече куповине дистрибуције Мондовог садржаја и петогодишња клаузула за стицање удела, према БИРН-овој провери уговора.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7"
       ]
      },
      {
       "date": "2021-03-11",
       "text": "Извештај Државне ревизорске институције: Вајерлес медиа други добављач у групи са Телекомом по уговору Министарства финансија бр. 08 404-02-369/5/2020 о централном информативном систему за обрачун зарада; извештај не разлаже вредност по појединачним добављачима.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-3e8f72921"
       ]
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Уговор из 2018. је документован преко БИРН-овог прегледа; исплате по годинама и евентуална употреба опције нису познате."
   ]
  },
  {
   "id": "mondo-inc",
   "name": "Мондо инц. д.о.о.",
   "role": "Друштво из групе Жежељ, касније већински Телекомово; повезано са Куриром преко издавачке групе и уговора о дистрибуцији.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2018-12-05",
       "text": "Пријава концентрације из 2018: Вајерлес медиа матично друштво и једини члан Мондо инц.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-d1d02e4b2"
       ]
      },
      {
       "date": "2018-10",
       "text": "БИРН описује Вајерлес медију као јединог власника и контролора Монда у контексту уговора из 2018; каснији трансфер унутар групе пријављен до 2024. без утврђеног датума.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7",
        "s-e80b1a443"
       ],
       "dateEnd": "2024"
      },
      {
       "date": "2024-10-07",
       "text": "Решење Комисије: ВМГ медиа непосредни власник са 100 одсто удела при пријави, Жежељ крајњи власник; одобрено предложено стицање 80 одсто Телкому, без потврде закључења.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a90355285"
       ]
      },
      {
       "date": "2025-12-31",
       "text": "Упис по Н1 (АПР): Телеком Србија 80 одсто удела, ВМГ медиа задржала 20 одсто.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-225b867d8",
        "s-b3b38b4b0"
       ]
      },
      {
       "date": "2026-01-13",
       "text": "Телеком је објавио преузимање 80 одсто Монда, уз Фајерфлај продакшнс; није навео да ли је коришћена опција из уговора из 2018.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-441bd781b"
       ]
      },
      {
       "date": "2024-10-07",
       "text": "Ланац изнад Монда води до Републике Србије преко Телекома (58,11 одсто према страници Телекома, 58,10 одсто према решењу Комисије).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-4c99f248d",
        "s-a90355285"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2018-10-15",
       "text": "Обавеза улагања 27,95 милиона евра у Мондо у року од пет година према уговору о партнерству; обавеза не доказује извршену исплату.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7"
       ],
       "dateEnd": "2023-10-15"
      },
      {
       "date": "2019-12-27",
       "text": "Уговори о дистрибуцији ТВ програма са Телекомом (заведени 27. и 30. децембра 2019); АПР је 26. октобра 2022. уписао залогу потраживања из тих уговора за дуг Фајерфлај продакшнса.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-05d1f7f8b"
       ],
       "dateEnd": "2022-10-26"
      },
      {
       "date": "2020-02-10",
       "text": "Телеком ексклузивни дистрибутер Курир ТВ по уговору са Mondo INC, период до 10. фебруара 2025, према решењу Комисије; цена није наведена.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a90355285"
       ],
       "dateEnd": "2025-02-10"
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Корпус не бележи мерење садржаја Монда ни уређивачке мере; веза са Куриром је преко издавачке групе и уговора о дистрибуцији."
   ]
  },
  {
   "id": "adria-media-group",
   "name": "Адриа медиа груп д.о.о.",
   "role": "Издавачка група; издавач Курира према извештавању БИРН-а и Н1.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2018-10-01",
       "text": "Мондо и Вајерлес медиа потписале споразум о преузимању Адриа медиа групе према БИРН-у; цена и извор средстава нису објављени.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-f241a3db7"
       ]
      },
      {
       "date": "2018-12-05",
       "text": "Комисија је одобрила стицање појединачне контроле Монда над Адриа медиа групом куповином удела.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-d1d02e4b2"
       ]
      },
      {
       "date": "2018-12",
       "text": "Media Ownership Monitor наводи да је Мондо инц. постао власник Адриа медиа групе.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-e80b1a443"
       ]
      },
      {
       "date": "2025-12-31",
       "text": "Преко Монда: Телеком Србија уписан са 80 одсто удела (Н1 према АПР), ВМГ медиа задржала 20 одсто; ланац води до Републике Србије преко Телекома.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-225b867d8",
        "s-4c99f248d"
       ]
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": []
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Уређивачки догађаји везани за Курир (ВотР2) чувају се под Куриром; за саму Адриa медиа груп нема засебног мерења садржаја."
   ]
  },
  {
   "id": "kopernikus-systems",
   "name": "Kopernikus Systems d.o.o. Beograd",
   "role": "Друштво из групе Коперникус пре продаје оператора Телекомому.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": [
      {
       "date": "2016-12-23",
       "text": "Kopernikus Corporation B.V. уписан је као једини члан са 100 одсто удела (стање из поступка из 2017).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-245a15d4a"
       ]
      },
      {
       "date": "2017-07-28",
       "text": "Срђан Миловановић описан је као директор и законски заступник Kopernikus Systems (стање 2017); почетак и крај мандата нису утврђени.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-245a15d4a"
       ],
       "evidenceLocator": "PDF страна 3, редови 102-111."
      }
     ]
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2019-03-12",
       "text": "Основни уговор о дистрибуцији телевизијских канала са MTEL d.o.o. Podgorica закључен 12. марта 2019, анекс 1. јула 2019, наведено важење до 30. јуна 2025, према одлуци црногорске Агенције за електронске медије; без податка о исплатама.",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a897dd556"
       ],
       "dateEnd": "2025-06-30"
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Ставка о куповини хотела Праг 2017. није медијски догађај и није укључена; без уређивачких података у корпусу."
   ]
  },
  {
   "id": "mtel-podgorica",
   "name": "MTEL d.o.o. Podgorica",
   "role": "Оператор у Црној Гори; страна у дистрибуционом уговору са Коперникус системсом.",
   "layers": {
    "ownership": {
     "label": "Власништво и контрола",
     "events": []
    },
    "financing": {
     "label": "Финансирање и погодности",
     "events": [
      {
       "date": "2019-03-12",
       "text": "Страна у уговору о дистрибуцији телевизијских канала са Kopernikus Systems (одлука Агенције за електронске медије Црне Горе о измени одобрења).",
       "claimClass": "FACT",
       "claimLevel": "чињеница по извору",
       "sourceIds": [
        "s-a897dd556"
       ],
       "dateEnd": "2025-06-30"
      }
     ]
    },
    "editorial": {
     "label": "Уређивачке мере и садржај",
     "events": []
    }
   },
   "gaps": [
    "Власништво МТЕЛ-а није унето у корпус."
   ]
  }
 ]
};
  /* MEDIA-CAPTURE-DATA-END */
/* MEDIA-CAPTURE-SECTION-START
     Хронологије заокруживања медија за поглед #/mediji. Три раздвојена слоја
     доказа (власништво и контрола, финансирање и погодности, уређивачке мере
     и садржај). Подаци су уграђени између маркера MEDIA-CAPTURE-DATA-START/END
     и морају остати једнаки извозу capture-timelines.json; test_media_capture.mjs
     проверава једнакост извода из app.js и извоза. */
  function mediaCaptureSection(){
    const data=MEDIA_CAPTURE_TIMELINES;
    const LAYERS=[['ownership','Власништво и контрола','mcap-own','Уписани удови, купопродаје, регистри, регулаторна одобрења и испитивања контроле. Ово није мерење садржаја.'],['financing','Финансирање и погодности','mcap-fin','Кредити, државни уговори, дистрибуциони уговори, залоге и права преноса. Ово није власништво ни уређивање.'],['editorial','Уређивачке мере и садржај','mcap-edi','Мониторинзи, упозорења регулатора, изјаве о подршци и судске оцене садржаја. Ниво доказа је различит од власништва.']];
    const srcLink=id=>{const s=data.sources[id];if(!s)return '';const url=safeUrl(s.url);return url?`<a class="timeline-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.publisher)} · ${esc(s.title)}${s.publishedAt?` · објављено: ${date(s.publishedAt)}`:''} ${icon('external',10)}</a>`:'';};
    const evRow=ev=>`<li class="mcap-event"><span class="mcap-date">${esc(ev.date||ev.dateLabel||'без датума')}${ev.dateEnd?`<small>до ${esc(ev.dateEnd)}</small>`:''}</span><div class="mcap-event-body"><p>${esc(ev.text)}</p><div class="mcap-event-meta"><i class="mcap-claim ${(ev.claimClass||'').toLowerCase()}">${esc(ev.claimLevel||'непознат ниво тврдње')}</i>${ev.evidenceLocator?`<small>Тачно место: ${esc(ev.evidenceLocator)}</small>`:''}</div><div class="mcap-sources">${(ev.sourceIds||[]).map(srcLink).join('')}</div></div></li>`;
    const cards=data.media.map(m=>{
      const layers=LAYERS.map(([key,label,cls,note])=>{
        const evs=[...m.layers[key].events].sort((a,b)=>String(a.date||'zzzz').localeCompare(String(b.date||'zzzz')));
        return `<details class="mcap-layer ${cls}"${key==='ownership'?' open':''}><summary><i class="mcap-dot ${cls}"></i>${label}<span class="mcap-count">${evs.length}</span></summary><p class="scope-badge">${note}</p>${evs.length?`<ul class="mcap-events">${evs.map(evRow).join('')}</ul>`:`<p class="scope-badge">Нема документованог догађаја у корпусу за овај слој. Одсуство записа није доказ да се ништа није догодило.</p>`}</details>`;
      }).join('');
      const gaps=(m.gaps||[]).length?`<details class="mcap-gaps"><summary>Шта недостаје за проверу хипотезе (${m.gaps.length})</summary><ul>${m.gaps.map(g=>`<li>${esc(g)}</li>`).join('')}</ul></details>`:'';
      const badges=LAYERS.map(([key,label,cls])=>`<span class="mcap-badge ${cls}" title="${label}"><i class="mcap-dot ${cls}"></i>${m.layers[key].events.length}</span>`).join('');
      return `<article class="mcap-media"><details><summary><span class="mcap-media-name">${esc(m.name)}</span><span class="mcap-badges">${badges}</span></summary><p class="own-role">${esc(m.role||'')}</p>${layers}${gaps}</details></article>`;
    }).join('');
    return `<style>.mcap-section .mcap-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:14px;margin-top:12px}.mcap-media{border:1px solid rgba(15,23,42,.14);border-radius:10px;background:#fff;padding:0 14px}.mcap-media summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;font-weight:600}.mcap-media summary::-webkit-details-marker{display:none}.mcap-badges{display:flex;gap:6px;flex-shrink:0}.mcap-badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#475569;border:1px solid rgba(15,23,42,.12);border-radius:999px;padding:2px 7px}.mcap-dot{width:8px;height:8px;border-radius:50%;display:inline-block}.mcap-dot.mcap-own{background:#b45309}.mcap-dot.mcap-fin{background:#1d4ed8}.mcap-dot.mcap-edi{background:#047857}.mcap-layer{border-top:1px solid rgba(15,23,42,.08);padding:10px 0 12px}.mcap-layer summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;font-weight:600;color:#0f172a}.mcap-layer summary::-webkit-details-marker{display:none}.mcap-count{margin-left:auto;font-size:11px;color:#64748b}.mcap-events{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:10px}.mcap-event{display:grid;grid-template-columns:92px 1fr;gap:10px;border-left:3px solid rgba(15,23,42,.08);padding-left:10px}.mcap-date{font-size:12px;font-weight:600;color:#334155}.mcap-date small{display:block;font-weight:400;color:#64748b}.mcap-event-body p{margin:0 0 4px;font-size:13px;line-height:1.5}.mcap-event-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:4px}.mcap-event-meta small{color:#64748b;font-size:11px}.mcap-claim{font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;border-radius:4px;padding:2px 6px}.mcap-claim.fact{background:#dcfce7;color:#166534}.mcap-claim.allegation{background:#fef3c7;color:#92400e}.mcap-claim.disputed{background:#fee2e2;color:#991b1b}.mcap-sources{display:flex;flex-wrap:wrap;gap:6px}.mcap-gaps{border-top:1px solid rgba(15,23,42,.08);padding:10px 0 12px}.mcap-gaps summary{cursor:pointer;font-weight:600;color:#92400e}.mcap-gaps ul{margin:8px 0 0;padding-left:18px;font-size:13px;color:#334155;display:grid;gap:6px}.mcap-warning{margin-top:12px}</style><section class="mcap-section"><div class="section-heading"><h2>Хронологије заокруживања медија.</h2><span class="tiny">ТРИ РАЗДВОЈЕНА СЛОЈА ДОКАЗА · ИЗВОР СВАКОГ ДОГАЂАЈА</span></div><div class="local-note mcap-warning">${icon('info',16)}<span><strong>Различити доказни нивои.</strong> Власништво и уређивачка мера нису исти доказ: уписан удео, државни зајам, упозорење регулатора и број сати прилога имају различиту снагу и различито шта могу да докажу. Поклапање датума није доказ утицаја. Приказ служи провери корисничке хипотезе (није чињеница): да су Курир, Пинк и слични медији купљени или везани уз СНС и да потом пропагирају. Хронологија показује шта је документовано, а шта недостаје.</span></div><p class="scope-badge">Слојеви су раздвојени: власништво и контрола; финансирање и погодности; уређивачке мере и садржај. Сваки догађај носи извор и ниво тврдње. Одсуство догађаја у слоју значи да корпус нема податак, не да се ништа није догодило. Присуство у хронологији не означава кривицу.</p><div class="mcap-grid">${cards}</div></section>`;
  }
  /* MEDIA-CAPTURE-SECTION-END */
  let ownCache={rev:null,model:null};
  function ownershipModel(){
    if(ownCache.rev!==D.meta.revision)ownCache={rev:D.meta.revision,model:buildMediaOwnership(D)};
    return ownCache.model;
  }
  function ownershipSources(list){
    const seen=new Map();list.forEach(s=>{if(!seen.has(s.id))seen.set(s.id,s);});
    return [...seen.values()].map(s=>`<a class="timeline-source" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.publisher)} · ${esc(s.title)} ${icon('external',10)}</a>`).join(' ');
  }
  function ownershipSection(){
    const model=ownershipModel(),order={potpun:0,delimican:1,nepoznat:2},cov={potpun:['ПОТПУН ЛАНАЦ','potpun'],delimican:['ДЕЛИМИЧАН ЛАНАЦ','delimican'],nepoznat:['СТРУКТУРА НИЈЕ УНЕТА','nepoznat']},kls={'државно':['ДРЖАВНО','state'],'приватно':['ПРИВАТНО','private'],'непознато':['НИЈЕ ПОПУЊЕНО','unknown']};
    const cards=[...model.media].sort((a,b)=>order[a.coverage]-order[b.coverage]||a.name.localeCompare(b.name,'sr')).map(m=>{
      const chains=m.chains.map(c=>`<div class="own-chain"><div class="own-chain-steps"><span class="own-origin">${esc(m.name)}</span>${c.steps.map(s=>`<span class="own-arrow">${icon('arrow',11)}</span><span class="own-step"><strong>${esc(s.ownerName)}</strong>${s.percent!=null?`<em class="own-percent">${String(s.percent).replace('.',',')}%</em>`:''}<small>${esc(s.period)}</small><i class="own-claim ${(s.claimClass||'').toLowerCase()}">${esc(s.claimLevel)}${s.editorialRole?' · уредничка улога према извору':''}</i></span>`).join('')}</div><div class="own-terminal ${c.terminalKind}">${esc(c.terminalName)} <small>${c.terminalKind==='state'?'крајњи власник: држава':c.terminalKind==='person'?'крајњи власник: физичко лице':'крајњи власник није унет у корпус'}${c.truncated?' · достигнуто ограничење дубине':''}${c.stateIntermediary?` · државни посредник: ${esc(c.stateIntermediaries.map(id=>E.get(id)?.name||id).join(', '))}`:''}</small></div><div class="own-sources">${ownershipSources(c.steps.flatMap(s=>s.sources))}</div></div>`).join('');
      const fin=m.financing.length?`<details class="own-fin"><summary>Финансирање и уговори (${m.financing.length}) · није власништво</summary>${m.financing.map(f=>`<p class="own-fin-row">${esc(f.otherName)} (${esc(f.direction)}) · ${esc(f.label)} · ${esc(f.period)} · <i class="own-claim ${(f.claimClass||'').toLowerCase()}">${esc(f.claimLevel)}</i></p>${ownershipSources(f.sources)}`).join('')}</details>`:'';
      const ctrl=m.controlReview.length?`<details class="own-fin"><summary>Регулаторно испитивање контроле (${m.controlReview.length})</summary>${m.controlReview.map(f=>`<p class="own-fin-row">${esc(f.otherName)} · ${esc(f.label)} · ${esc(f.period)}</p>${ownershipSources(f.sources)}`).join('')}</details>`:'';
      return `<article class="own-card cov-${m.coverage}"><div class="own-card-head"><h3><a href="#/mreza/${esc(m.id)}">${esc(m.name)} ${icon('arrow',12)}</a></h3><span class="own-badge ${cov[m.coverage][1]}">${cov[m.coverage][0]}</span><span class="own-badge ${kls[m.classification][1]}">${kls[m.classification][0]}</span></div><p class="own-role">${esc(m.role||'')}</p><p class="own-note">${esc(m.classificationNote)}</p>${chains||`<p class="own-note">${m.coverage==='nepoznat'?'Нису унети подаци о оснивачу или власнику овог актера.':'Нема изведеног ланца.'}</p>`}${fin}${ctrl}</article>`;
    }).join('');
    const counts=model.meta.counts;
    return `<section class="own-section"><div class="section-heading"><h2>Ко држи које медије.</h2><span class="tiny">ЛАНАЦИ ИЗ ГЛАВНОГ ГРАФА · ИЗВОР СВАКОГ КОРАКА</span></div><div class="own-summary"><span><strong>${counts.potpun}</strong> медијских и издавачких актера са потпуним ланцем</span><span><strong>${counts.delimican}</strong> са делимичним</span><span><strong>${counts.nepoznat}</strong> без унетог власника</span><span>најдужи потпун ланац: ${esc(model.meta.longestChain?model.meta.longestChain.path.join(' ← '):'нема')} (${model.meta.longestChain?model.meta.longestChain.depth:0} корака)</span></div><p class="scope-badge">Власништво је одвојено од финансирања, од мониторинга садржаја и од уређивачких улога. Проценат важи за наведену меру и период из извора. Ланац до државе значи уписан удео, не и утврђен утицај на уређивање. Присуство у ланцу не означава кривицу.</p><div class="own-grid">${cards}</div></section>`;
  }
  function mediaPage() {
    const media=window.DOSIJE_MEDIA||{sources:[],observations:[],missing:[]};
    const all=media.observations||[],sources=new Map((media.sources||[]).map(s=>[s.id,s]));
    const outlets=[...new Set(all.map(o=>o.outletName))].sort((a,b)=>a.localeCompare(b,'sr'));
    const selected=state.mediaOutlet||'all',observations=all.filter(o=>selected==='all'||o.outletName===selected);
    const names=['пинк','хепи','информер','ртс','n1','нова','данас','б92','прва','курир','телеком','мондо'];
    const actors=D.entities.filter(e=>e.type!=='person'&&names.some(n=>normalize(e.name).includes(normalize(n))));
    const steps=[['Власник','Регистар, удео и период.'],['Новац','Кредит, оглас, буџет или уговор.'],['Садржај','Ко добија простор и у ком тону.'],['Реакција','Одговор, налаз регулатора или суда.']];
    return pageHeader('МЕДИЈСКИ ОПСЕРВАТОРИЈУМ','Ко говори. Ко плаћа. Ко одлучује.','Власништво, финансирање и тон извештавања читају се за одређени период. Сваки налаз води до методологије и извора.')+`<div class="influence-steps">${steps.map(([title,body],i)=>`<div><span>0${i+1}</span><h2>${title}</h2><p>${body}</p></div>`).join('')}</div>${ownershipSection()}${mediaCaptureSection()}<div class="section-heading"><h2>Отворите медијску мрежу.</h2><a href="#/mreza">Цела мрежа ${icon('arrow',13)}</a></div><div class="media-outlets">${actors.map(e=>`<a href="#/mreza/${e.id}"><img src="${symbol(e)}" alt=""><strong>${esc(e.name)}</strong><span>${relationsFor(e.id).length} унетих односа ${icon('arrow',12)}</span></a>`).join('')}</div><div class="section-heading"><h2>Како су извештавали.</h2><span class="tiny">МЕРЕЊЕ ИЗВОРА, ОДРЕЂЕНИ ПЕРИОД</span></div><div class="graph-context"><label for="media-outlet">Медиј</label><select id="media-outlet"><option value="all">Сви обрађени медији</option>${outlets.map(name=>`<option ${selected===name?'selected':''}>${esc(name)}</option>`).join('')}</select><span class="scope-badge">Позитиван или негативан тон не доказује намеру, власништво или кривично дело.</span></div><div class="media-measurements">${observations.map(o=>`<article class="measurement"><div class="measurement-head"><div class="eyebrow">${esc(o.outletName)}</div><span>${date(o.periodStart)} - ${date(o.periodEnd)}</span></div><h3>${esc(o.targetName||o.metric)}</h3>${Number.isFinite(o.value)?`<div class="measurement-value">${o.value}<small>${esc(o.unit)}</small></div>`:'<div class="measurement-qualitative">Описни налаз</div>'}<p>${esc(o.finding)}</p><details><summary>Шта је мерено и како</summary><p>${esc(o.methodology)}</p><p>Основа поређења: ${esc(o.denominator??'није наведена; не рачунамо сопствени проценат')}.</p><p>${esc(o.limitations)}</p><p>${esc(o.evidenceLocator)}</p></details>${(o.sourceIds||[]).map(sid=>{const s=sources.get(sid);return s?`<a class="timeline-source" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.publisher)} · ${esc(s.title)} ${icon('external',11)}</a>`:'';}).join('')}</article>`).join('')||empty('Мерења се припремају.','Уносимо објављене налазе са тачним периодом, узорком и извором.')}</div><div class="local-note">${icon('info',16)}<span>Ово није аутоматска оцена „криминалности“ медија. Истовремене промене финансирања и тона отварају питање за проверу. Доказ о уредничком налогу, погодовању или злоупотреби бележи се засебно.</span></div>`;
  }
  function comparisonPage() {
    const study=window.DOSIJE_COMPARISON||{comparators:[],sources:[],findings:[],limits:[]},sources=new Map(study.sources.map(s=>[s.id,s]));
    const refs=ids=>(ids||[]).map(id=>{const s=sources.get(id);return s?`<a class="timeline-source" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.publisher)} · ${esc(s.title)} ${icon('external',11)}</a>`:'';}).join('');
    const rows=[{label:'Александар Митровић',sentenceMonths:12,sentenceType:'Извршење код куће, са електронским надзором.',judgmentDate:'2021-07-24',article:'Тежак облик саобраћајног дела. Тачан став није потврђен из доступног резимеа.',limitations:'Упоредивост није потврђена без тачне правне квалификације и образложења.',facts:'Извештај преноси коначну апелациону одлуку.',sourceIds:['rts-mitrovic-final-2021']},...study.comparators],max=Math.max(1,...rows.map(c=>c.sentenceMonths||0));
    const spans=D.cases.map(c=>{const dates=c.events.map(e=>e.date).filter(v=>/^\d{4}-\d{2}-\d{2}$/.test(v)).sort();return {c,first:dates[0],last:dates.at(-1),days:dates.length>1?Math.round((Date.parse(dates.at(-1))-Date.parse(dates[0]))/86400000):null};}).filter(v=>v.days!==null).sort((a,b)=>b.days-a.days).slice(0,20);
    return pageHeader('ПОРЕЂЕЊЕ ОДЛУКА / ИСТРАЖИВАЧКИ СИГНАЛИ','Иста последица. Које разлике?','Казна, правна квалификација, верзија закона и околности читају се заједно. Изабране одлуке служе провери, а не рангирању кривице.')+`<div class="local-note">${icon('info',16)}<span>Узорак је мали и одабран, није статистички репрезентативан. Четири анонимизоване одлуке наводе чл. 297 ст. 4 у вези са чл. 289 ст. 3. Тачан став Митровићеве осуде још није потврђен из доступног резимеа. Ово није контролисано поређење истоветних предмета.</span></div><div class="comparison-grid">${rows.map((c,i)=>`<article class="comparison-card"><div class="eyebrow">${i?'АНОНИМИЗОВАНА СУДСКА ОДЛУКА':'ПОЛАЗНИ ПРЕДМЕТ'}</div><h2>${esc(c.label)}</h2><div class="sentence-bar"><i style="width:${100*(c.sentenceMonths||0)/max}%"></i></div><strong class="sentence-number">${c.sentenceMonths??'Непознато'} <small>месеци изречене казне</small></strong><p>${esc(c.sentenceType)}</p><small>${date(c.judgmentDate)}</small><details><summary>Правни основ, околности и ограничења</summary><p>${esc(c.article)}</p><p>${esc(c.facts)}</p><p>${esc(c.finality||'Извештај о правноснажној одлуци.')}</p><p>${esc(c.limitations)}</p></details>${refs(c.sourceIds)}${!i?'<a class="text-link" href="#/slucaj/mitrovic-fatal-traffic-collision">Хронологија овог предмета →</a>':''}</article>`).join('')}</div><section class="detail-section"><h2>Шта закон и извори дозвољавају да закључимо.</h2>${study.findings.map(f=>`<details class="law-finding"><summary>${esc(f.title)}</summary><p>${esc(f.text)}</p><small>${esc(f.evidenceLocator)}</small>${refs(f.sourceIds)}</details>`).join('')}</section><section class="detail-section"><h2>Временски распони за даљу проверу.</h2><p class="body-copy">Размак између првог и последњег унетог догађаја није измерено трајање суђења нити доказ одуговлачења. Историјски контекст може претходити поступку.</p><div class="span-list">${spans.map(({c,first,last,days})=>`<a href="#/slucaj/${c.id}"><div><strong>${esc(c.title)}</strong><small>${date(first)} - ${date(last)}</small></div><span>${days}<small>дана у евиденцији</small></span>${icon('arrow',14)}</a>`).join('')}</div></section>`;
  }
  function enhanceMedia(){
    const metrics={share_of_non_election_news_featuring_target:'Присуство у неизборним вестима',share_of_news_content_about_target:'Удео садржаја о актеру',share_of_rem_coded_campaign_and_official_content_for_campaign_list:'Удео садржаја листе у кодираним прилозима',share_of_time_among_presidential_candidates:'Удео времена међу председничким кандидатима',share_of_target_coverage_assessed_neutral:'Неутралан тон према актеру',share_of_target_coverage_assessed_positive:'Позитиван тон према актеру'};
    const observations=(window.DOSIJE_MEDIA?.observations||[]).filter(o=>!state.mediaOutlet||state.mediaOutlet==='all'||o.outletName===state.mediaOutlet);
    document.querySelectorAll('.measurement').forEach((card,i)=>{const o=observations[i];card.querySelector('.measurement-value,.measurement-qualitative')?.insertAdjacentHTML('beforebegin',`<div class="measurement-label">${metrics[o.metric]||'Налаз мониторинга'}</div>`);if(o.tone)card.insertAdjacentHTML('beforeend',`<p class="tone-note"><strong>${o.tone.negativePct}% негативног тона</strong><br>${esc(o.tone.scope)}. Ово је засебна мера, не проценат власништва или кривице.</p>`);});
  }
  function pendingGraphPage(){
    return pageHeader('ПРИВРЕМЕНА ИСТРАЖИВАЧКА МРЕЖА','Налаз отвара следећи траг.','Предлози за истраживање, са извором и пасусом. Нису утврђене чињенице у главном графу.')+`<div class="local-note">${icon('info',16)}<span>Све испрекидане везе чекају проверу. Исто име не спаја аутоматски две особе. Присуство у графу не означава кривицу.</span></div><div class="live-explorer">${pendingGraphExplorer(true)}</div>`;
  }
  function evidenceSources(item,extra=[]){
    const pool=new Map([...S,...extra.filter(s=>s&&s.id).map(s=>[s.id,s])]);
    const refs=[...(Array.isArray(item?.sources)?item.sources:[]),item?.source,...(Array.isArray(item?.sourceIds)?item.sourceIds:[]),...(Array.isArray(item?.evidenceRefs)?item.evidenceRefs:[])];
    const found=new Map();
    for(const ref of refs){const source=typeof ref==='string'?pool.get(ref):ref;if(!source||!safeUrl(source.url))continue;const key=safeUrl(source.url)+'|'+(source.supportingLocation||source.location||source.evidenceLocator||'')+'|'+(source.passage||source.supportingPassage||'');if(!found.has(key))found.set(key,source);}
    return [...found.values()];
  }
  function pendingGraphModel(full){
    const graph=(full?window.DOSIJE_RESEARCH:window.DOSIJE_SUMMARY)?.provisionalGraph||{nodes:[],relations:[]};
    const relations=graph.relations||[],nodes=new Map((graph.nodes||[]).map(n=>[n.id,n]));
    for(const relation of relations)for(const id of [relation.from,relation.to])if(!nodes.has(id))nodes.set(id,E.get(id)||{id,name:id,type:'unknown'});
    const degrees=new Map();for(const r of relations)for(const id of [r.from,r.to])degrees.set(id,(degrees.get(id)||0)+1);
    const focus=nodes.get(state.leadFocus)||nodes.get(graph.focusId)||[...(graph.nodes||[])].sort((a,b)=>(degrees.get(b.id)||0)-(degrees.get(a.id)||0))[0]||nodes.values().next().value;
    const neighbors=new Set(relations.filter(r=>r.from===focus?.id||r.to===focus?.id).flatMap(r=>[r.from,r.to]));
    const others=[...nodes.values()].filter(n=>n.id!==focus?.id&&neighbors.has(n.id));
    const pages=Math.max(1,Math.ceil(others.length/11)),page=Math.min(state.leadPage,pages-1),shown=focus?[focus,...others.slice(page*11,page*11+11)]:[],ids=new Set(shown.map(n=>n.id));
    return {graph,nodes,relations,focus,pages,page,shown,visible:relations.filter(r=>ids.has(r.from)&&ids.has(r.to)&&(r.from===focus?.id||r.to===focus?.id)),chosen:relations.find(r=>r.id===state.leadEdge)||focus};
  }
  function pendingGraphExplorer(full){
    const model=pendingGraphModel(full),{nodes,relations,focus,shown,visible,pages,page,chosen}=model;
    const counts=(full?{nodes:model.graph.nodes?.length,edges:relations.length}:window.DOSIJE_SUMMARY?.provisionalCounts)||{};
    const updatedAt=(full?window.DOSIJE_RESEARCH:window.DOSIJE_SUMMARY)?.updatedAt;
    const options=[...nodes.values()].map(n=>`<option value="${esc(n.id)}" ${focus?.id===n.id?'selected':''}>${esc(n.name)}</option>`).join('');
    const nearby=relations.filter(r=>r.from===focus?.id||r.to===focus?.id);
    return `<div class="atlas-map live-map"><div class="atlas-map-header"><span>${full?'Везе изабраног субјекта':'Нове везе за проверу'}</span><span class="live-status">ЗА ПРОВЕРУ</span></div><div class="live-selector"><label for="lead-focus">Изаберите име или организацију</label><select id="lead-focus">${options||'<option>Још нема извезених чворова</option>'}</select></div>${shown.length?pendingGraphSVG(model):empty('Преглед се припрема.','Истраживачки статус је доступан изнад. Отворите све трагове за потпуни извоз.','<a class="text-link" href="#/tragovi">Сви истраживачки трагови →</a>')}<div class="live-pagination"><button data-action="lead-prev" ${page===0?'disabled':''} aria-label="Претходни чворови">${icon('arrow',12)} Претходни</button><span>Страна ${page+1} / ${pages} · ${shown.length} чворова на екрану</span><button data-action="lead-next" ${page===pages-1?'disabled':''}>Следећи ${icon('arrow',12)}</button></div><p class="live-graph-note">${visible.length} веза на екрану. Приказујемо директне везе изабраног субјекта. За друге везе изаберите друго име. ${full?'':'<a href="#/tragovi">Још имена и веза.</a>'}</p><details class="live-snapshot"><summary>О овом приказу</summary><p>${full?'Потпуни извоз':'Сажет избор из извоза'}: ${counts.nodes??'непознато'} привремених чворова и ${counts.edges??'непознато'} предложених веза. Укључени су и постојећи субјекти на крајевима веза.</p><p>Обновљено: ${esc(updatedAt?new Date(updatedAt).toLocaleString('sr-RS'):'датум није доступан')}.</p></details></div><div class="atlas-reader live-reader"><aside class="graph-detail live-evidence" aria-live="polite">${pendingEvidence(chosen,nodes)}</aside><div class="atlas-case-links live-relations"><div class="eyebrow">${nearby.length} ВЕЗА У ОВОМ ИЗБОРУ</div><h3>${esc(focus?.name||'Изаберите чвор')}</h3>${nearby.slice(page*11,page*11+11).map(r=>`<button class="live-relation ${chosen?.id===r.id?'active':''}" data-action="lead-edge" data-id="${esc(r.id)}"><span>${esc(nodes.get(r.from)?.name||r.from)} → ${esc(nodes.get(r.to)?.name||r.to)}</span><strong>${esc(r.label)}</strong><small>${({ownership:'Власништво',office:'Функције',finance:'Новац',case:'Предмети',statement:'Изјаве',approval:'Одлуке',representation:'Заступање'})[relationCategory(r)]||'Однос из извора'} · Отворите извор ${icon('arrow',12)}</small></button>`).join('')||'<p class="scope-badge">За овај чвор нема додатних веза на овој страни избора.</p>'}</div></div>`;
  }
  function pendingGraphSVG({shown,visible,focus,chosen,nodes}){
    const compact=(typeof window.matchMedia==='function'&&window.matchMedia('(max-width:570px)').matches),width=compact?430:880,height=compact?620:570,cx=width/2,cy=compact?285:270;
    const positions=new Map(shown.map((n,i)=>{const angle=(i-1)*Math.PI*2/Math.max(1,shown.length-1)-Math.PI/2;return [n.id,i===0?{x:cx,y:cy}:{x:cx+(compact?150:300)*Math.cos(angle),y:cy+(compact?225:195)*Math.sin(angle)}];}));
    const labelLines=name=>{const lines=[''];for(const word of String(name).split(' ')){const last=lines.length-1;if(lines[last].length+word.length>(compact?18:24)&&lines[last])lines.push(word);else lines[last]+=(lines[last]?' ':'')+word;}return lines.slice(0,3).map((line,i)=>i===2&&lines.length>3?line+'…':line);};
    const edgePaths=visible.map(r=>{
      const a=positions.get(r.from),b=positions.get(r.to),dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
      const parallel=visible.filter(other=>(other.from===r.from&&other.to===r.to)||(other.from===r.to&&other.to===r.from)),bend=(parallel.indexOf(r)-(parallel.length-1)/2)*36*(r.from<r.to?1:-1);
      const path=`M ${a.x} ${a.y} Q ${(a.x+b.x)/2-dy/length*bend} ${(a.y+b.y)/2+dx/length*bend} ${b.x} ${b.y}`;
      return `<g class="live-edge ${chosen?.id===r.id?'selected':''}" data-action="lead-edge" data-id="${esc(r.id)}" role="button" tabindex="0" aria-label="Извор за везу: ${esc(r.label)}"><title>${esc(nodes.get(r.from)?.name)} → ${esc(nodes.get(r.to)?.name)}: ${esc(r.label)}</title><path class="live-edge-hit" d="${path}" fill="none"/><path class="live-edge-line" d="${path}" fill="none"/></g>`;
    }).join('');
    return `<svg class="live-graph-svg" viewBox="0 0 ${width} ${height}" role="group" aria-label="Привремени истраживачки граф. Изаберите чвор или испрекидану везу.">${edgePaths}${shown.map(n=>{const p=positions.get(n.id),center=n.id===focus.id;return `<g class="live-node ${center?'center':''}" transform="translate(${p.x},${p.y})" data-action="lead-focus" data-id="${esc(n.id)}" role="button" tabindex="0" aria-label="Постави у средиште: ${esc(n.name)}"><title>${esc(n.name)}. ${n.status==='PROVISIONAL'?'Привремени траг':'Постојећи субјект'}</title><circle r="${center?(compact?28:34):(compact?22:25)}"/><text class="live-node-symbol" text-anchor="middle" y="5">${esc(initials(n.name))}</text><text class="live-node-label" text-anchor="middle" y="${center?(compact?48:55):(compact?39:44)}">${labelLines(n.name).map((line,i)=>`<tspan x="0" dy="${i?16:0}">${esc(line)}</tspan>`).join('')}</text></g>`;}).join('')}</svg>`;
  }
  function pendingEvidence(item,nodes){
    if(!item)return '<h2>Изаберите чвор или везу.</h2><p>Извор и тачан пасус појавиће се овде.</p>';
    const classes=CLAIM_LABELS;
    const sources=evidenceSources(item),provenances=item.provenances?.length?item.provenances:[item.provenance].filter(Boolean),provisional=item.status==='PROVISIONAL';
    return `<div class="eyebrow">${provisional?'ПРИВРЕМЕНИ ПРЕДЛОГ / ЗА ПРОВЕРУ':'СУБЈЕКТ ИЗ ОБРАЂЕНОГ ГРАФА'}</div><h2>${esc(item.name||item.label)}</h2>${item.role?`<p class="live-role">${esc(item.role)}</p>`:''}${item.from?`<p class="live-endpoints">${esc(nodes.get(item.from)?.name||item.from)} → ${esc(nodes.get(item.to)?.name||item.to)}</p>`:''}<p class="live-claim-class">${classes[item.claimClass]||'Запис из базе'}${item.originalClaimClass?` · ${esc(classes[item.originalClaimClass]||item.originalClaimClass)}`:''}</p><p>${esc(item.supportingPassage||item.bio||'Пасус није наведен. Отворите везу за њен конкретан доказ.')}</p>${sources.map(s=>`<div class="live-source"><a class="timeline-source" href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.publisher||'Извор')} · ${esc(s.title||s.url)} ${icon('external',12)}</a><p><strong>Тачно место:</strong> ${esc(s.supportingLocation||s.location||s.evidenceLocator||item.evidenceLocator||'није наведено')}</p>${s.passage?`<p>${esc(s.passage)}</p>`:''}<small>Објављено: ${date(s.publishedAt)} · Догађај: ${date(s.eventDate)}</small></div>`).join('')||'<p class="scope-badge">Линк извора није доступан у овом избору. То није потврда тврдње.</p>'}${provisional?`<details class="live-provenance"><summary>Порекло и провера</summary>${provenances.map(p=>`<p>Задатак: <code>${esc(p.task||'није наведен')}</code><br>Покушај: ${esc(p.attempt??'није наведен')}</p>${p.resultDigest?`<small>Сажетак резултата: <code>${esc(p.resultDigest)}</code></small>`:''}`).join('')||'<p>Задатак и покушај нису наведени.</p>'}</details>`:''}<p class="scope-badge">Веза и присуство у мрежи сами по себи не утврђују одговорност.</p>`;
  }
  function signalsPage(){
    if(window.DOSIJE_SIGNALS_SCENE)return directoryShell('Истраживачки трагови','Изабери питање, провери доказе и погледај шта још недостаје.','',window.DOSIJE_SIGNALS_SCENE.renderPage({data:window.DOSIJE_SIGNALS||{signals:[]},sources:D.sources,method:state.signalMethod,page:state.signalPage,evidenceFeed:window.DOSIJE_PUBLIC_QUESTION_EVIDENCE,entities:E,cases:C,resolveSources:evidenceSources,entityRoute}));
    const data=window.DOSIJE_SIGNALS||{version:'',signals:[]},labels={claim_conflicts:'Супротстављени наводи','money-claim-boundaries':'Обухват новчаних тврдњи','missing-final-outcome':'Последњи исход','largest-documented-event-gap':'Покривеност кроз време','source-title-publisher-duplicate-hint':'Порекло извора','strict-legal-comparability':'Упоредивост одлука'};
    const counts=new Map();for(const signal of data.signals)counts.set(signal.method,(counts.get(signal.method)||0)+1);
    const methods=[...counts.keys()].sort((a,b)=>Number(b==='claim_conflicts')-Number(a==='claim_conflicts'));
    const filtered=data.signals.filter(s=>state.signalMethod==='all'||s.method===state.signalMethod).sort((a,b)=>Number(b.method==='claim_conflicts')-Number(a.method==='claim_conflicts'));
    const pages=Math.max(1,Math.ceil(filtered.length/32)),page=Math.min(state.signalPage,pages-1),shown=filtered.slice(page*32,page*32+32);
    return pageHeader('МЕТОДЕ / ПРОВЕРЉИВА ПИТАЊА','Где подаци траже проверу.','Правила издвајају празнине и хипотезе. Свака показује шта би је потврдило или оповргло.')+`<p class="scope-badge">Верзија ${esc(data.version)} · ${data.signals.length} сигнала. Супротстављени наводи су питања за проверу, а не аутоматски утврђене противречности. Број сигнала није број кривичних дела.</p><div class="signal-methods">${filterButtons('signalMethod',[['all',`Све методе (${data.signals.length})`],...methods.map(method=>[method,`${labels[method]||'Провера извора'} (${counts.get(method)})`])],state.signalMethod)}</div><p class="results-count">${filtered.length} сигнала у изабраној методи · приказ ${filtered.length?page*32+1:0} - ${Math.min((page+1)*32,filtered.length)}</p><div class="frontier-grid">${shown.map(s=>`<article class="frontier-card"><div class="eyebrow">${labels[s.method]||'Провера изјаве или извора'}</div><h3>${esc(s.label)}</h3><p>${esc(s.why)}</p><div class="frontier-subjects">${(s.subjects||[]).map(id=>E.has(id)?`<a href="${entityRoute(E.get(id))}">${esc(E.get(id).name)}</a>`:`<span>${esc(id)}</span>`).join('')}</div><details><summary>Који доказ недостаје и шта би оповргло сумњу?</summary><p>${(s.requiredEvidence||[]).map(esc).join(' ')}</p><p>${(s.disconfirmers||[]).map(esc).join(' ')}</p>${evidenceSources(s,data.sources||[]).map(source=>`<a class="timeline-source" href="${esc(safeUrl(source.url))}" target="_blank" rel="noopener noreferrer">${esc(source.publisher||source.title||'Извор')} ${icon('external',10)}</a>${source.supportingLocation||source.location||source.evidenceLocator?`<p><strong>Тачно место:</strong> ${esc(source.supportingLocation||source.location||source.evidenceLocator)}</p>`:''}${source.passage?`<p>${esc(source.passage)}</p>`:''}`).join('')}</details><div class="frontier-contribute"><button class="text-link" data-action="contribute" data-kind="pitanje" data-signal="${esc(s.id)}">Имам извор за ово питање ${icon('plus',12)}</button></div></article>`).join('')||empty('Нема сигнала за ову методу.','Изаберите другу методу.')}</div><div class="live-pagination signal-pagination"><button data-action="signal-prev" ${page===0?'disabled':''}>Претходни сигнали</button><span>Страна ${page+1} / ${pages}</span><button data-action="signal-next" ${page===pages-1?'disabled':''}>Следећи сигнали ${icon('arrow',12)}</button></div>`;
  }
  function sourceRecordHref(id) {
    if (typeof id !== 'string' || !id) return '';
    try { return '#/izvori?source=' + encodeURIComponent(id); }
    catch { return ''; }
  }
  function sourceComparisonPage() {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    if (!params.has('compare')) return null;
    const ids = params.getAll('compare');
    const scene = window.DOSIJE_SOURCES_SCENE;
    const back = '<a class="text-link" href="#/izvori">Библиотека извора</a>';
    if ([...params.keys()].some(key=>!['compare','shared','contrast0','contrast1'].includes(key)) || ['shared','contrast0','contrast1'].some(key=>params.has(key)&&(params.getAll(key).length!==1||! /^[1-9][0-9]*$/.test(params.get(key))||!Number.isSafeInteger(Number(params.get(key))))) || !scene?.comparisonHref?.(ids)) return directoryShell('Поређење извора','Потребна су два различита, тачна ID-ја без мешања режима адресе.',back,'<p>Ниједан пар није изабран.</p>');
    const pages={shared:params.get('shared'),contrast0:params.get('contrast0'),contrast1:params.get('contrast1')};
    const records=[...D.entities,...D.cases.map(record=>({...record,type:'case'}))];
    let reviewedComparison = '';
    try { reviewedComparison = (window.DOSIJE_SOURCE_REVIEWS_SCENE?.renderComparison?.({sourceIds:ids,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,resolve:window.DOSIJE_SOURCE_REVIEWS?.selectForSource}) || ''); }
    catch { reviewedComparison = '<p role="status">Прегледани делови извора тренутно нису доступни за поређење. Метаподаци и изричите везе приказани су засебно; ово није доказ да преглед не постоји.</p>'; }
    return directoryShell('Поређење два извора','Метаподаци и засебно означени прегледи два тачно изабрана записа.',back + scene.renderComparisonForm(ids),scene.renderComparison(D.sources,ids) + scene.renderReferenceContrast(D.sources,ids,records,[pages.contrast0,pages.contrast1],pages) + scene.renderSharedRecords(D.sources,ids,records,pages.shared,pages) + (typeof C!=='undefined' ? (scene.renderComparisonEventReferences?.({sourceIds:ids,sources:D.sources,cases:D.cases,caseIndex:C,datasetRevision:D.meta?.revision}) || '') : '') + reviewedComparison);
  }
  function goSourceComparison(form) {
    const fields = ['first','second'].map(name => form.elements.namedItem(name));
    const ids = fields.map(field => field?.value);
    const href = window.DOSIJE_SOURCES_SCENE?.comparisonHref?.(ids);
    const error = document.getElementById('source-compare-error');
    fields.forEach(field => field?.removeAttribute?.('aria-invalid'));
    const fail = (index, message) => {
      if (error) error.textContent = message;
      fields[index]?.setAttribute?.('aria-invalid', 'true');
      fields[index]?.focus?.();
    };
    if (!href) {
      const missing = ids.findIndex(id => { if (typeof id !== 'string' || !id) return true; try { encodeURIComponent(id); return false; } catch { return true; } });
      fail(missing >= 0 ? missing : 1, 'Унесите два различита, тачна ID-ја. Размаци су део ID-ја.');
      return;
    }
    for (let index = 0; index < ids.length; index++) {
      const count = D.sources.filter(source => source && source.id === ids[index]).length;
      if (count !== 1) {
        fail(index, count ? 'Овај ID није једнозначан у учитаној бази. Ниједан пар није изабран.' : 'Овај тачан ID није пронађен у учитаној бази. Проверите ID на картици извора; то не значи да документ не постоји.');
        return;
      }
    }
    if (error) error.textContent = '';
    location.hash = href;
  }
  function sourceTopicContext(id) {
    if (!window.DOSIJE_TOPIC_EVIDENCE || !window.DOSIJE_SOURCE_TIMELINE_RESOLVER || !window.DOSIJE_TOPIC_EVIDENCE_SCENE) return '';
    try {
      const model = window.DOSIJE_SOURCE_TIMELINE_RESOLVER.selectForSource(window.DOSIJE_TOPIC_EVIDENCE,id,D.sources);
      return window.DOSIJE_TOPIC_EVIDENCE_SCENE.render(model);
    } catch {
      return '<p role="status">Прегледани контекст извора није могао бити проверен. Основни запис и веза ка оригиналу остају доступни.</p>';
    }
  }
  function procurementSourceContext(id) {
    if (!window.DOSIJE_PROCUREMENT_CONTEXT || !window.DOSIJE_PROCUREMENT_SCENE) return '';
    try {
      const contexts=[window.DOSIJE_PROCUREMENT_DATA,window.DOSIJE_EC2023_PROCUREMENT_DATA].filter(Boolean);
      return contexts.map(context=>window.DOSIJE_PROCUREMENT_SCENE.render(window.DOSIJE_PROCUREMENT_CONTEXT.selectForSource({sourceId:id,sources:D.sources,context}))).join('');
    } catch {
      return '<p role="status">Институционални показатељи нису могли бити проверени. Запис и оригинални извор остају доступни.</p>';
    }
  }
  function reviewedSourceContext(id) {
    if (!window.DOSIJE_SOURCE_REVIEWS || !window.DOSIJE_SOURCE_REVIEWS_SCENE) return '';
    try {
      const reviewHtml=window.DOSIJE_SOURCE_REVIEW_DATA?window.DOSIJE_SOURCE_REVIEWS_SCENE.render(window.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA})):'';
      let documentLinksHtml='';
      if(window.DOSIJE_DOCUMENT_LINKS&&typeof window.DOSIJE_SOURCE_REVIEWS.selectDocumentLinks==='function'&&typeof window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDocumentLinks==='function'){
        try { documentLinksHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDocumentLinks(window.DOSIJE_SOURCE_REVIEWS.selectDocumentLinks({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,links:window.DOSIJE_DOCUMENT_LINKS})); }
        catch { documentLinksHtml='<p role="status">Везе докумената нису могле бити проверене. Преглед извора остаје доступан.</p>'; }
      }
      if(window.DOSIJE_DOCUMENT_LINKS&&typeof window.DOSIJE_SOURCE_REVIEWS.selectDocumentLinks==='function'&&typeof window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDocumentLinks==='function'){
        try {
          const incoming=window.DOSIJE_SOURCE_REVIEWS.selectDocumentLinks({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,links:window.DOSIJE_DOCUMENT_LINKS,direction:'incoming'});
          if(Array.isArray(incoming?.links)&&incoming.links.some(link=>link?.direction==='incoming'))documentLinksHtml+=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDocumentLinks({...incoming,links:incoming.links.filter(link=>link?.direction==='incoming')});
        } catch { documentLinksHtml+='<p role="status">Долазне референце докумената нису могле бити проверене. Засебни преглед и излазне везе остају доступни.</p>'; }
      }
      let procurementHtml='';
      if(window.DOSIJE_PROCUREMENT_RECORDS_DATA&&typeof window.DOSIJE_SOURCE_REVIEWS.selectProcurementRecords==='function'&&typeof window.DOSIJE_SOURCE_REVIEWS_SCENE.renderProcurementRecords==='function'){
        try { procurementHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderProcurementRecords(window.DOSIJE_SOURCE_REVIEWS.selectProcurementRecords({sourceId:id,sources:D.sources,dataset:window.DOSIJE_PROCUREMENT_RECORDS_DATA})); }
        catch { procurementHtml='<p role="status">Каталошки запис набавке није могао бити проверен. Извор остаје доступан.</p>'; }
      }
      let procedureLinksHtml='';
      if(window.DOSIJE_PROCUREMENT_DOCUMENT_LINKS&&window.DOSIJE_PROCUREMENT_RECORDS_DATA&&window.DOSIJE_SOURCE_REVIEW_DATA&&typeof window.DOSIJE_SOURCE_REVIEWS.selectProcurementDocumentLinks==='function'&&typeof window.DOSIJE_SOURCE_REVIEWS_SCENE.renderProcurementDocumentLinks==='function'){
        try { procedureLinksHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderProcurementDocumentLinks(window.DOSIJE_SOURCE_REVIEWS.selectProcurementDocumentLinks({sourceId:id,sources:D.sources,procurementData:window.DOSIJE_PROCUREMENT_RECORDS_DATA,reviewContext:window.DOSIJE_SOURCE_REVIEW_DATA,links:window.DOSIJE_PROCUREMENT_DOCUMENT_LINKS})); }
        catch { procedureLinksHtml='<p role="status">Подударност поступка и документа није могла бити проверена. Засебни извори остају доступни.</p>'; }
      }
      let supplementHtml='';
      try { supplementHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE?.renderSourceSupplements?.({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,supplements:window.DOSIJE_SOURCE_REVIEW_SUPPLEMENTS})||''; } catch {}
      let amendmentReferenceHtml='';
      try { amendmentReferenceHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE?.renderNSAmendmentReferences?.({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,relations:window.DOSIJE_NS_AMENDMENT_REFERENCES})||''; } catch {}
      let cordisRegisterHtml='';
      try { cordisRegisterHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderCordisRegisterObservations?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let ombudsmanForwardingHtml='';
      try { ombudsmanForwardingHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderOmbudsmanForwardingReport?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let curuvijaKzzHtml='';
      try { curuvijaKzzHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderCuruvijaKzzProcedural?.({sourceId:id,sources:D.sources})||''; } catch {}
      let kopernikusUzpHtml='';
      try { kopernikusUzpHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderKopernikusUzpStanding?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let kopernikusCommissionHtml='';
      if(id==='source-0ffdd7d56109a0bd8475')try { kopernikusCommissionHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderKopernikusCommissionPublication?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let vrsacSaleHtml='';
      try { vrsacSaleHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderVrsacSaleNoticeSequence?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let moravaProposalHtml='';
      try { moravaProposalHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderMoravaCommissionProposal?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let b92ExecutionHtml='';
      try { b92ExecutionHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderB92ExecutionResolution?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      if(id==='s-245f6e3ce')try { b92ExecutionHtml+=window.DOSIJE_B92_EXECUTION_RESOLUTION_SOURCE?.renderIncomingJudgment?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let driAuditSummaryHtml='';
      if(id==='s-95d8107d7')try { driAuditSummaryHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDriAuditSummaryReference?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let driEarlierAuditHtml='';
      if(id==='s-95d8107d7')try { driEarlierAuditHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDriEarlierAuditCitation?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let tirsovaAgreementHtml='';
      if(id==='source-581c506d0c13fc8a75b5')try { tirsovaAgreementHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderTirsovaAgreementReference?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let metroPredecessorsHtml='';
      if(id==='source-1ac5a1a863b5e336528c')try { metroPredecessorsHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderMetroProtocolPredecessors?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let driPostAuditHtml='';
      if(id==='source-b96c8a3c5a33ab7384e0')try { driPostAuditHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDriPostAuditCitation?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      if(id==='source-e4523545da96c579c2b2')try { driPostAuditHtml=window.DOSIJE_DRI_POST_AUDIT_CITATION?.renderIncomingReport?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let driProcurementCitationHtml='';
      if(id==='source-a699a335e2b03dbdfcd8')try { driProcurementCitationHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDriProcurementCitationConflict?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let driProcurementLocatorHtml='';
      if(id==='source-42ab07f4ce5406ed168c')try { driProcurementLocatorHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDriProcurementReadingLocator?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let driPerformanceLocatorHtml='';
      if(id==='source-20e0014f3d9b13fcd8c5')try { driPerformanceLocatorHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderDriPerformanceReadingLocator?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let expoNoticeHtml='';
      if(id==='source-ae9fc36484c4a4aad0ea'||id==='source-28bcf2909f38ce8f5ea3')try { expoNoticeHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderExpoPavilionProcurementReference?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let kzkLocatorHtml='';
      if(id==='source-58bec5c02e3751848326')try { kzkLocatorHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderKzkGeneralstabReadingLocator?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let mfinOpinionLocatorHtml='';
      if(id==='source-b4ab7573d2cc4f1913dc')try { mfinOpinionLocatorHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderMfinAccountingOpinionLocator?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let cinsActCopyHtml='';
      if(id==='s-09ef9a129')try { cinsActCopyHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderCinsNoviPazarActCopy?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let moravaCorridorHtml='';
      if(id==='source-5aa218600e221205f200')try { moravaCorridorHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderMoravaCorridorLegislativeReading?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let aersNoticeDestinationHtml='';
      if(id==='source-bdcf490bfd0ba94922d7')try { aersNoticeDestinationHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderAersNoticeDestination?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let aersOpinionHtml='';
      if(id==='source-e0f36702ef27e0e76fcb')try { aersOpinionHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderAersOpinionReference?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,context:window.DOSIJE_SOURCE_REVIEW_DATA})||''; } catch {}
      if(id==='source-e2e2f47278a0b29f26ba')try { aersOpinionHtml+=window.DOSIJE_AERS_OPINION_REFERENCE?.renderIncomingOpinion?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,context:window.DOSIJE_SOURCE_REVIEW_DATA})||''; } catch {}
      let driPkbPageHtml='';
      if(id==='source-5b43c804b075b22a0568')try { driPkbPageHtml=window.DOSIJE_DRI_PKB_PAGE43?.render?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let crtaPublisherPdfHtml='';
      if(id==='source-c93ad3e86440f11060dc')try { crtaPublisherPdfHtml=window.DOSIJE_CRTA_PUBLISHER_PDF_REFERENCE?.render?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let ecs0923CatalogueHtml='';
      if(id==='source-eca98a33cdbe2b9f4694')try { ecs0923CatalogueHtml=window.DOSIJE_ECS0923_CATALOGUE_REFERENCE?.render?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let ecsRegistryHtml='';
      if(id==='source-03b482bdfea10e256021')try { ecsRegistryHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderEcsRegistryReference?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let pcmEligibilityHtml='';
      if(id==='source-3cf10e02f3681fd3ba5c')try { pcmEligibilityHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderPcmEligibilityReference?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let tirsovaCommitteeHtml='';
      if(id==='source-eaaee6a53c83468134ab')try { tirsovaCommitteeHtml=window.DOSIJE_SOURCE_REVIEWS_SCENE.renderTirsovaCommitteeToAdoptedLaw?.({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let rzsMaterialHtml='';
      if(id==='source-35ef7263acce4435d6d5')try { rzsMaterialHtml=window.DOSIJE_RZS_MATERIAL_EXTRACTION?.render({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let rzsMethodHtml='';
      if(id==='source-35ef7263acce4435d6d5')try { rzsMethodHtml=window.DOSIJE_RZS_METHODOLOGY_REFERENCE?.render({sourceId:id,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      let expoEarlierLawHtml='';
      if(id==='source-03047407ca99b069d208')try { expoEarlierLawHtml=window.DOSIJE_EXPO_EARLIER_LAW_REFERENCE?.render({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA})||''; } catch {}
      if(id==='source-6c409f850c5e5b79cec2')try { expoEarlierLawHtml=window.DOSIJE_EXPO_EARLIER_LAW_REFERENCE?.renderIncoming?.({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA})||''; } catch {}
      let kzkEditorialRegistrationHtml='';
      if(id==='source-b117e39954bc88ea200b')try { kzkEditorialRegistrationHtml=window.DOSIJE_KZK_EDITORIAL_REGISTRATION?.render({sourceId:id,sources:D.sources})||''; } catch {}
      let bulletin02Html='';
      if(id==='source-20ef1df9a5901ba7bc46')try { bulletin02Html=window.DOSIJE_UZZPRO_BULLETIN02?.render({sourceId:id,sources:D.sources})||''; } catch {}
      let ministryEditionDateHtml='';
      if(id==='s-7aa832885')try { ministryEditionDateHtml=window.DOSIJE_UZZPRO_BULLETIN02?.renderMinistryDateNotice?.({sourceId:id,sources:D.sources})||''; } catch {}
      let ministryRelatedNavigationHtml='';
      if(id==='source-25c815fd06db7d2b469b'||id==='source-50835c3988d964697f8d')try { ministryRelatedNavigationHtml=window.DOSIJE_MFIN_RELATED_NAVIGATION?.render({sourceId:id,sources:D.sources})||''; } catch {}
      let phaseIvReadingHtml='';
      if(id==='source-723f482261acf5fdeb8f')try { phaseIvReadingHtml=window.DOSIJE_PIS_PHASEIV_READING?.render({sourceId:id,sources:D.sources})||''; } catch {}
      if(id==='source-6111a81b151fe4a2ec92')try { phaseIvReadingHtml=window.DOSIJE_PIS_PHASEIV_READING?.renderCitedLaw?.({sourceId:id,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA})||''; } catch {}
      if(id==='source-6111a81b151fe4a2ec92')try { phaseIvReadingHtml+=window.DOSIJE_PIS_PHASEIV_READING?.renderPlanRelationship?.({sourceId:id,sources:D.sources})||''; } catch {}
      if(id==='source-6111a81b151fe4a2ec92')try { phaseIvReadingHtml+=window.DOSIJE_PIS_PHASEIV_READING?.renderConsultationContext?.({sourceId:id,sources:D.sources})||''; } catch {}
      if(id==='source-bbfd34e8507b4122b11f')try { phaseIvReadingHtml+=window.DOSIJE_PIS_PHASEIV_READING?.renderPhaseIIIConsultationNotice?.({sourceId:id,sources:D.sources})||''; } catch {}
      return reviewHtml+supplementHtml+cordisRegisterHtml+expoEarlierLawHtml+kzkEditorialRegistrationHtml+bulletin02Html+ministryEditionDateHtml+ministryRelatedNavigationHtml+phaseIvReadingHtml+rzsMaterialHtml+rzsMethodHtml+amendmentReferenceHtml+documentLinksHtml+procurementHtml+procedureLinksHtml+ombudsmanForwardingHtml+curuvijaKzzHtml+kopernikusUzpHtml+kopernikusCommissionHtml+vrsacSaleHtml+moravaProposalHtml+b92ExecutionHtml+driAuditSummaryHtml+driEarlierAuditHtml+tirsovaAgreementHtml+metroPredecessorsHtml+driPostAuditHtml+driProcurementCitationHtml+driProcurementLocatorHtml+driPerformanceLocatorHtml+expoNoticeHtml+kzkLocatorHtml+mfinOpinionLocatorHtml+cinsActCopyHtml+tirsovaCommitteeHtml+moravaCorridorHtml+pcmEligibilityHtml+aersOpinionHtml+aersNoticeDestinationHtml+ecsRegistryHtml+driPkbPageHtml+ecs0923CatalogueHtml+crtaPublisherPdfHtml;
    } catch {
      return '<p role="status">Преглед делова извора није могао бити проверен. Оригинални запис остаје доступан.</p>';
    }
  }
  function historicalProcurementContext(id) {
    if (!window.DOSIJE_PROCUREMENT_HISTORY || !window.DOSIJE_PROCUREMENT_HISTORY_SCENE || !window.DOSIJE_PROCUREMENT_HISTORY_DATA) return '';
    try { return window.DOSIJE_PROCUREMENT_HISTORY_SCENE.render(window.DOSIJE_PROCUREMENT_HISTORY.selectForSource({sourceId:id,sources:D.sources,context:window.DOSIJE_PROCUREMENT_HISTORY_DATA})); }
    catch { return '<p role="status">Историјски показатељи нису могли бити проверени.</p>'; }
  }
  function sourceVerificationContext(id) {
    if (!window.DOSIJE_SOURCE_VERIFICATION || !window.DOSIJE_SOURCE_VERIFICATION_TASKS || !window.DOSIJE_SOURCE_REVIEW_DATA) return '';
    try { return window.DOSIJE_SOURCE_VERIFICATION.render(window.DOSIJE_SOURCE_VERIFICATION.select({sourceId:id,sources:D.sources,reviews:window.DOSIJE_SOURCE_REVIEW_DATA,tasks:window.DOSIJE_SOURCE_VERIFICATION_TASKS})); }
    catch { return '<p role="status">Следеће провере извора нису могле бити потврђене.</p>'; }
  }
  function procurementRemedyContext(id) {
    if (!window.DOSIJE_PROCUREMENT_REMEDY || !window.DOSIJE_PROCUREMENT_REMEDY_SCENE || !window.DOSIJE_PROCUREMENT_REMEDY_DATA) return '';
    try { return window.DOSIJE_PROCUREMENT_REMEDY_SCENE.render(window.DOSIJE_PROCUREMENT_REMEDY.selectForSource({sourceId:id,sources:D.sources,context:window.DOSIJE_PROCUREMENT_REMEDY_DATA})); }
    catch { return '<p role="status">Показатељ заштите права није могао бити проверен.</p>'; }
  }
  function focusSourceReviewSection(target){
    const section=target?.dataset?.section;
    if(!['summary','limits','countercontext','rights','locators'].includes(section))return false;
    const review=target.closest?.('article[data-source-review-navigation]');
    const destination=review?.querySelector?.('[data-review-section="'+section+'"]');
    if(!destination)return false;
    destination.focus();return true;
  }
  function exactSourcePage() {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    if (!params.has('source')) return null;
    const approvedRequest=params.has('approved-questions')?window.DOSIJE_SOURCE_APPROVED_QUESTIONS?.renderRequested?.(params.toString(),{sources:D.sources}):null;
    if ([...params.keys()].some(key=>!['source','references','neighbors','trail-kind','trail-direction','trail-depth','approved-questions'].includes(key)) || (params.has('approved-questions')&&approvedRequest?.sourceId!==params.get('source')) || [['trail-kind',['all','article','baseline','footnote','native-document','common-act']],['trail-direction',['all','outgoing','incoming-navigation']],['trail-depth',['1','2','3']]].some(([key,allowed])=>params.has(key)&&(params.getAll(key).length!==1||!allowed.includes(params.get(key)))) || params.getAll('source').length !== 1 || !params.get('source') || ['references','neighbors'].some(key=>params.has(key)&&(params.getAll(key).length!==1||! /^[1-9][0-9]*$/.test(params.get(key))||!Number.isSafeInteger(Number(params.get(key)))))) return directoryShell(
      'Адреса извора није једнозначна.',
      'У адреси је наведено више параметара извора или су помешани детаљ извора и обухват записа. Ниједан запис није изабран.',
      '<a class="text-link" href="#/izvori">Библиотека извора</a>',
      '<p>Отворите библиотеку и изаберите један запис извора.</p>');
    const id = params.get('source');
    const matches = D.sources.filter(source => source?.id === id);
    const identityAmbiguous = matches.length > 1 || (matches.length === 1 && typeof matches[0].url === 'string' && matches[0].url && D.sources.filter(source=>source?.url===matches[0].url).length > 1);
    const identityNotice = identityAmbiguous ? '<p role="status">ИД или URL изабраног извора није једнозначан у учитаном каталогу. Метаподаци су приказани ради провере; они не потврђују да су записи исти документ. Ниједан запис није аутоматски преименован или спојен.</p>' : '';
    // Volatile navigation context only; no persistent history and no inferred membership.
    const previousSelection=state.sourceSelectionReturnRoute;
    let selectionLink='';
    if(typeof previousSelection==='string'&&previousSelection.startsWith('#/izvori?')){
      const p=new URLSearchParams(previousSelection.slice('#/izvori?'.length));
      const validReturn=p.has('reviewed')?(p.getAll('reviewed').length===1&&p.get('reviewed')==='visual'&&p.getAll('q').length<=1&&p.getAll('usage').length<=1&&(!p.has('usage')||['all','direct','context','supplemental','unlinked','unknown'].includes(p.get('usage')))&&p.getAll('page').length<=1&&(!p.has('page')||(/^[1-9][0-9]*$/.test(p.get('page'))&&Number.isSafeInteger(Number(p.get('page')))))&&[...p.keys()].every(k=>['reviewed','q','usage','page'].includes(k))):window.DOSIJE_SOURCES_SCENE?.sourceScope?.(p.toString())?.valid===true;
      if(validReturn&&p.size)selectionLink='<a class="text-link" href="'+esc(previousSelection)+'">Последњи избор извора</a><small>Последња претрага или филтери отворени у овој картици; не потврђује припадност овог извора том избору. Не чува се после поновног учитавања.</small> ';
    }
    const comparisonForm = window.DOSIJE_SOURCES_SCENE?.renderComparisonForm?.([id, '']) || '';
    const resultOptions = matches.length && window.DOSIJE_SOURCES_SCENE ? {sources:matches,allSources:D.sources,bibliographyVisibleIds:identityAmbiguous?new Set():new Set([id]),compareSelected:sourceCompareSelection,compareNotice:sourceCompareNotice,totalSources:D.sources.length,page:0,referencePage:params.getAll('references').length === 1 ? params.get('references') : null,records:[...D.entities,...D.cases.map(record=>({...record,type:'case'}))]} : null;
    const detailParts = !identityAmbiguous && matches.length===1 ? window.DOSIJE_SOURCES_SCENE?.renderExactSourceParts?.(resultOptions) : null;
    let evidenceReturn='';
    if(!identityAmbiguous&&matches.length===1&&location.hash==='#/izvori?source='+encodeURIComponent(id)){
      const workbench=window.DOSIJE_ROLE_WORKBENCH;
      try{
        evidenceReturn=workbench?.sourceReturn?.({sourceId:id,sources:D.sources,resolve:()=>window.DOSIJE_EVIDENCE_HISTORY_OUTCOME?.selectChains?.({
          requested:true,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,context:window.DOSIJE_SOURCE_REVIEW_DATA
        })})||'';
      }catch{}
    }
    const controls = selectionLink + evidenceReturn + '<a class="text-link" href="#/izvori">Библиотека извора</a>' + (detailParts ? '' : comparisonForm);
    let approvedQuestionPart='';
    if(!identityAmbiguous&&matches.length===1){
      const api=window.DOSIJE_SOURCE_APPROVED_QUESTIONS,opts={sourceId:id,sources:D.sources};
      try{
        if(approvedRequest)approvedQuestionPart=approvedRequest.html||'<p role="status">Одобрене везе за овај извор нису разрешене у учитаном пакету. То није доказ да везе не постоје.</p>';
        else approvedQuestionPart=api?.renderRequest?.(opts)||'';
      }catch{}
    }
    const eventReferences = (!identityAmbiguous && matches.length === 1 && typeof C !== 'undefined' ? (window.DOSIJE_SOURCES_SCENE?.renderSourceEventReferences?.({sourceId:id,sources:D.sources,cases:D.cases,caseIndex:C,datasetRevision:D.meta?.revision}) || '') : '');
    const prioritizeEventReferences = detailParts && params.size===1 && typeof D.meta?.revision==='string' && /^[a-f0-9]{64}$/.test(D.meta.revision);
    const results = matches.length
      ? (window.DOSIJE_SOURCES_SCENE
        ? (detailParts ? detailParts.selectedHtml+(prioritizeEventReferences ? eventReferences : '')+detailParts.bibliographyHtml : window.DOSIJE_SOURCES_SCENE.renderResults(resultOptions))
        : matches.map(sourceCard).join(''))
      : '<p>Запис са овим тачним ID-јем није пронађен. То не значи да извор или документ не постоји.</p>';
    return directoryShell('Запис извора','Приказ по тачном ID-ју у Досијеу. Везе ка записима не потврђују сваку њихову тврдњу.',controls,identityNotice + results + approvedQuestionPart + (!identityAmbiguous && matches.length === 1 ? (window.DOSIJE_SOURCES_SCENE?.renderSourceSavedQuestions?.({sourceId:id,sources:D.sources,cases:D.cases}) || '') : '') + (prioritizeEventReferences ? '' : eventReferences) + (!identityAmbiguous && matches.length === 1 ? (window.DOSIJE_SOURCES_SCENE?.renderSourceNeighbors?.(D.sources,id,[...D.entities,...D.cases.map(record=>({...record,type:'case'}))],params.getAll('neighbors').length === 1 ? params.get('neighbors') : null) || '') : '') + (matches.length === 1 ? sourceTopicContext(id) + procurementSourceContext(id) + reviewedSourceContext(id) + historicalProcurementContext(id) + sourceVerificationContext(id) + procurementRemedyContext(id) + (window.DOSIJE_SIGNALS_SCENE?.renderSourceLinks?.({sourceId:id,sources:D.sources,data:window.DOSIJE_SIGNALS,...(approvedRequest?{includeApprovedContext:false}:{})}) || '') + (window.DOSIJE_FINDINGS_SCENE?.renderSourceCitations?.({sourceId:id,sources:D.sources,records:Array.isArray(D.investigations)?D.investigations:[]}) || '') : '') + (detailParts ? '<section aria-label="Шири истраживачки алати"><h2>Шири истраживачки алати</h2>'+comparisonForm+detailParts.generalWorkspaceHtml+'</section>' : ''));
  }
  function sourcesPage() {
    const reviewParams = new URLSearchParams(location.hash.split('?')[1] || '');
    if (reviewParams.has('document-citations')) {
      const valid=reviewParams.size===1&&reviewParams.get('document-citations')==='verified';
      let content='';
      if(valid)try { content=window.DOSIJE_OPTIN_CITATIONS?.render?.({query:reviewParams.toString(),sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA})||''; } catch {}
      const status=valid?'Избор документарних упутница није доступан.':'Адреса избора документарних упутница није једнозначна. Приказ није проширен на библиотеку или предмет.';
      return directoryShell('Документи који наводе друге документе','Избор постојећих квалификованих упутница, од документа који наводи ка наведеном документу.','<a class="text-link" href="#/izvori">Назад на библиотеку извора</a>',content||'<p role="status">'+status+'</p>');
    }
    if (reviewParams.has('reviewed')) {
      const valid = reviewParams.getAll('reviewed').length === 1 && reviewParams.get('reviewed') === 'visual' && reviewParams.getAll('q').length <= 1 && reviewParams.getAll('usage').length <= 1 && (!reviewParams.has('usage') || ['all','direct','context','supplemental','unlinked','unknown'].includes(reviewParams.get('usage'))) && reviewParams.getAll('page').length <= 1 && (!reviewParams.has('page') || (/^[1-9][0-9]*$/.test(reviewParams.get('page')) && Number.isSafeInteger(Number(reviewParams.get('page'))))) && [...reviewParams.keys()].every(key=>['reviewed','q','usage','page'].includes(key));
      if(valid)state.sourceSelectionReturnRoute=location.hash;
      const content = valid ? (window.DOSIJE_SOURCE_REVIEWS_SCENE?.renderDirectory?.({sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA,resolve:window.DOSIJE_SOURCE_REVIEWS?.selectForSource,query:reviewParams.get('q')||'',usageKind:reviewParams.get('usage')||'all',page:reviewParams.get('page')||1,compareSelected:typeof sourceCompareSelection==='undefined'?[]:sourceCompareSelection,compareNotice:typeof sourceCompareNotice==='undefined'?'':sourceCompareNotice,normalize}) || '<p>Прегледи нису учитани; обухват није познат.</p>') : '<p>Избор прегледа није једнозначан. Отворите један приказ без других филтера.</p>';
      return directoryShell('Прегледани делови извора','Наведена места у изворима, са одвојеним методима прегледа; не претрага целог документа или OCR текста.','<a href="#/izvori">Библиотека извора</a> · <a href="#/izvori?reviewed=visual">Сви прегледи извора</a>',content);
    }
    if (new URLSearchParams(location.hash.split('?')[1] || '').has('compare')) return sourceComparisonPage();
    const exact = exactSourcePage();
    if (exact !== null) return exact;
    if(!window.DOSIJE_SOURCES_SCENE && new URLSearchParams(location.hash.split('?')[1]||'').size) return '<p role="status">Модул за избор извора није учитан. Ограничени приказ није проширен на целу библиотеку. Поново учитајте страницу да покушате поново или <a href="#/izvori">изричито отворите целу библиотеку</a>.</p>';
    const savedSearch=window.DOSIJE_SOURCES_SCENE?.sourceScope(location.hash.split('?')[1]||'');
    if(savedSearch?.valid)state.sourceSelectionReturnRoute=location.hash.includes('?')?location.hash:'';
    state.query=savedSearch?.valid?(savedSearch.q||''):'';state.sourceFilter=savedSearch?.valid?(savedSearch.kind||'all'):'all';
    if(window.DOSIJE_SOURCES_SCENE){const model=sourceDirectoryCorpus();const controls='<a class="text-link" href="#/izvori?reviewed=visual">Прегледани делови докумената и чланака</a>'+(!reviewParams.size&&typeof window.DOSIJE_OPTIN_CITATIONS?.render==='function'?'<a class="text-link" href="#/izvori?document-citations=verified">Прати документарне упутнице</a>':'')+sourceDirectoryScopeNotice(model)+window.DOSIJE_SOURCES_SCENE.renderSourceScope(window.DOSIJE_SOURCES_SCENE.sourceScope(location.hash.split('?')[1] || ''),model.sources)+window.DOSIJE_SOURCES_SCENE.renderPublicationOrder(window.DOSIJE_SOURCES_SCENE.sourceScope(location.hash.split('?')[1] || ''))+window.DOSIJE_SOURCES_SCENE.renderPublicationRange(window.DOSIJE_SOURCES_SCENE.sourceScope(location.hash.split('?')[1] || ''))+filterButtons('sourceFilter',[['all','Сви извори'],['document','Документи'],['reporting','Извештаји и вести'],['platform','Платформе'],['lead','За проверу'],['monitoring','Мониторинг'],['registry-mirror','Огледала регистра']],state.sourceFilter)+(window.DOSIJE_SOURCES_SCENE.renderSourceBibliographyControl?.(location.hash.split('?')[1] || '') || '')+directorySearch('Претражи извор, редакцију, ID или URL','source-search-scope')+'<p id="source-search-scope" class="comparison-source-note">Претрага укључује и одобрене наслове и ознаке ревизорских докумената, као и ауторе у одобреним новинарским библиографским записима. Не претражује цео текст извора нити потпун списак аутора.</p>'+(window.DOSIJE_SOURCES_SCENE.renderComparisonForm?.() || '');return directoryShell('Библиотека извора','Пронађи документ, истраживање или огледало регистра и отвори његов извор.',controls,renderSourceDirectoryResults(model));}
    return pageHeader('РЕФЕРЕНТНА БИБЛИОТЕКА','Свака тврдња има адресу.','Оригинална истраживања, институционални документи, извештаји платформи и одвојени трагови за проверу. Преношење исте вести не рачунамо као ново независно сазнање.')+`<div class="toolbar">${filterButtons('sourceFilter',[['all','Сви извори'],['document','Документи'],['reporting','Истраживања и вести'],['platform','Платформе'],['lead','За проверу']],state.sourceFilter)}${directorySearch('Претражи извор, редакцију, ID или URL')}</div><div id="directory-results">${sourcesResults()}</div>`;
  }
  function goSourcePage(value) {
    if ((location.hash.split('/')[1] || '').split('?')[0] !== 'izvori') return;
    const next = window.DOSIJE_SOURCES_SCENE?.requestedPage(value);
    if (next == null) {
      const input = document.getElementById('source-page-input');
      if (input) input.value = String(directoryPageNumber + 1);
      return;
    }
    directoryPageNumber = next;
    render(false);
    document.getElementById('source-page-input')?.focus();
  }
  function goPublicationRange(form) {
    const fields = ['from','to'].map(name=>form.elements.namedItem(name));
    const href = window.DOSIJE_SOURCES_SCENE.publicationRangeHref(location.hash.split('?')[1] || '',fields[0]?.value || '',fields[1]?.value || '');
    const error = document.getElementById('source-publication-error');
    fields.forEach(field=>field?.removeAttribute?.('aria-invalid'));
    if (!href) {
      if (error) error.textContent = 'Проверите границе периода и тренутни избор издавача/домена. Почетак не може бити после краја.';
      fields.forEach(field=>field?.setAttribute?.('aria-invalid','true'));
      fields[0]?.focus?.();
      return;
    }
    if (error) error.textContent = '';
    location.hash = href;
  }
  function sourceDirectoryCorpus() {
    const query=location.hash.split('?')[1]||'';
    if(window.DOSIJE_SOURCE_RECORD_SCOPE)return window.DOSIJE_SOURCE_RECORD_SCOPE.select({query,sources:D.sources,cases:D.cases,entities:D.entities,caution:(source,scope)=>window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup?.(source,scope)});
    const p=new URLSearchParams(query),active=p.has('case')||p.has('actor');
    return {active,valid:!active,sources:active?[]:D.sources};
  }
  function sourceDirectoryScopeNotice(model=sourceDirectoryCorpus()) {
    return window.DOSIJE_SOURCE_RECORD_SCOPE?.render(model)||(model.active?'<p role="alert">Обухват записа није могао бити учитан; извори нису проширени на целу библиотеку.</p>':'');
  }
  function sourceDirectoryRecordLink(kind,id) {
    if(!['case','actor'].includes(kind)||typeof id!=='string'||!id.trim())return '';
    try{return '<section class="desk-entry" aria-label="Истраживачки сто за овај запис"><style>.desk-entry{margin:24px 0;padding:22px;border:1px solid #8eaaa1;border-left:6px solid #226149;background:#edf6ef;border-radius:12px;color:#143b2d}.desk-entry a{display:inline-block;padding:12px 16px;background:#143b2d;color:white;border-radius:6px;font-weight:700;min-height:44px;box-sizing:border-box}.desk-entry a:focus-visible{outline:3px solid #ad5722;outline-offset:4px}.desk-entry p{max-width:75ch}.desk-entry small{display:block;margin-top:12px}@media(max-width:600px){.desk-entry{padding:16px}.desk-entry a{display:block;text-align:center}}</style><h3>Од '+(kind==='case'?'предмета':'актера')+' до проверљивог извора</h3><p>Отвори изричито наведене изворе, прати њихове квалификоване везе и упореди два документа. Датум, обухват и непознат исход остају видљиви.</p><a href="#/izvori?'+kind+'='+encodeURIComponent(id)+'">Отвори истраживачки сто '+(kind==='case'?'предмета':'профила')+'</a><small>Само извори из овог записа. Нема аутоматског додавања извора повезаних особа или закључка о одговорности.</small></section>';}catch{return '';}
  }
  function saveSourceSearch() {
    if((location.hash.split('?')[0])!=='#/izvori')return;
    const href=window.DOSIJE_SOURCES_SCENE?.sourceSearchHref?.(location.hash.split('?')[1]||'',state.query,state.sourceFilter);
    if(!href)return;
    history.replaceState(null,'',href);
    state.sourceSelectionReturnRoute=href.includes('?')?href:'';
    // Keep route-derived actions live without replacing the focused search field.
    const query=href.split('?')[1]||'',scene=window.DOSIJE_SOURCES_SCENE;
    const scope=scene?.sourceScope?.(query);
    if(!scope?.valid||typeof document==='undefined')return;
    const updates=[
      ['[data-source-bibliography-filter] a',scene.sourceBibliographyHref?.(query,scope.bibliography!=='official-act')],
      ['a[data-source-clear-publication-range]',(scope.from||scope.to)?scene.publicationRangeHref?.(query,'',''):'']
    ];
    for(const [selector,next] of updates)if(next)for(const link of document.querySelectorAll?.(selector)||[])link.setAttribute('href',next);
  }
  function goSourceOrder(order) {
    saveSourceSearch();
    const href=window.DOSIJE_SOURCES_SCENE?.sourceOrderHref?.(location.hash.split('?')[1]||'',order);
    if(!href)return;
    // Changing sort is not leaving this search: preserve the typed query and kind.
    history.replaceState(null,'',href);
    directoryPageNumber=0;
    render(false);
    const controls=Array.from(document.querySelectorAll('[data-action="source-order"]')).filter(button=>button.dataset.order===order);
    if(controls.length===1)controls[0].focus({preventScroll:true});
  }
  let sourceCompareSelection = [];
  let sourceCompareNotice = '';
  function pickComparisonSource(id) {
    const scene=window.DOSIJE_SOURCES_SCENE;
    if(!scene?.comparisonSelection)return;
    sourceCompareSelection=scene.comparisonSelection(sourceCompareSelection,D.sources).map(source=>source.id);
    if(sourceCompareSelection.includes(id)){
      sourceCompareSelection=sourceCompareSelection.filter(value=>value!==id);
      sourceCompareNotice='Извор је уклоњен из избора.';
    }else if(scene.comparisonSelection([id],D.sources).length!==1){
      sourceCompareNotice='Тај ID није једнозначно доступан; избор није проширен.';
    }else if(sourceCompareSelection.length===2){
      sourceCompareNotice='Већ су изабрана два извора. Уклоните један или очистите избор пре додавања трећег.';
    }else{
      sourceCompareSelection.push(id);sourceCompareNotice='Извор је додат у избор.';
    }
    render(false);
    const buttons=Array.from(document.querySelectorAll('[data-action="source-compare-pick"]')).filter(button=>button.dataset.sourceId===id);
    const card=buttons.find(button=>button.hasAttribute('aria-pressed'));
    (card||buttons[0]||document.querySelector('.source-comparison-selection h2'))?.focus?.({preventScroll:true});
  }
  function clearComparisonSelection() {
    sourceCompareSelection=[];sourceCompareNotice='Избор је очишћен.';render(false);
    document.querySelector('.source-comparison-selection h2')?.focus?.({preventScroll:true});
  }
  function sourcesResults() { return renderSourceDirectoryResults(); }
  function renderSourceDirectoryResults(model) {
    if(!window.DOSIJE_SOURCES_SCENE && new URLSearchParams(location.hash.split('?')[1]||'').size) return '<p role="status">Модул за избор извора није учитан. Ограничени приказ није проширен на целу библиотеку. Поново учитајте страницу да покушате поново или <a href="#/izvori">изричито отворите целу библиотеку</a>.</p>';
    const scene=window.DOSIJE_SOURCES_SCENE,scope=scene?.sourceScope(location.hash.split('?')[1] || '');
    const currentCorpus=model??sourceDirectoryCorpus(),sourceRows=currentCorpus.sources;
    const scoped=scene?.filterSources?scene.scopeSources(sourceRows,scope):null;
    const active=scope?.valid&&scope.bibliography==='official-act';
    let facet=null;
    if(active&&scene.filterSources){try{facet=scene.selectOfficialActBibliographyScope?.({sources:scoped,identitySources:D.sources});}catch{}}
    const scopeNotice=active&&(facet?.available!==true||!Array.isArray(facet?.rows))?'<p role="status">Библиографски избор аката није доступан; приказ није проширен.</p>':active&&facet?.partial?'<p role="status">Приказан је само разрешени део библиографског избора аката.</p>':'';
    const list=scene?.filterSources ? scene.filterSources(active?(facet?.available===true&&Array.isArray(facet.rows)?facet.rows:[]):scoped,{kind:state.sourceFilter,query:state.query,normalize,identitySources:D.sources}) : active?[]:sourceRows.filter(s=>(state.sourceFilter==='all'||s.kind===state.sourceFilter)&&normalize(s.title+' '+s.publisher).includes(normalize(state.query)));
    if(window.DOSIJE_SOURCES_SCENE){directoryPageNumber=window.DOSIJE_SOURCES_SCENE.selection({sources:list,page:directoryPageNumber}).current;return scopeNotice+window.DOSIJE_SOURCES_SCENE.renderResults({sources:list,allSources:D.sources,bibliographyVisibleIds:currentCorpus.active?new Set(list.map(source=>source.id)):undefined,recordScopedFacetLinks:currentCorpus.active&&currentCorpus.valid,compareSelected:sourceCompareSelection,compareNotice:sourceCompareNotice,totalSources:D.sources.length,page:directoryPageNumber,records:[...D.entities,...D.cases.map(record=>({...record,type:"case"}))]});}
    return `<div class="results-count">Записа извора: ${list.length} · Различите адресе могу водити до исте објаве или преноса. Број записа није број независних потврда. Врста извора није оцена истинитости сваке његове тврдње.</div><div class="source-grid">${list.length?directorySlice(list).map(sourceCard).join(''):empty('Нема резултата.','Промените филтер или појам.')}</div>${directoryPagination(list.length)}`;
  }
  function chronologyOptions() {
    const scene=window.DOSIJE_TIMELINE_SCENE;
    const split=location.hash.indexOf('?'),route=split===-1?location.hash:location.hash.slice(0,split);
    if(route!=='#/hronologija')return null;
    const q=split===-1?'':location.hash.slice(split+1);
    const scope=scene?.routeScope?.(q,D.cases)||(q?null:{valid:true,year:'all',caseId:'all'});
    if(!scope?.valid)return null;
    state.year=scope.year;state.timelineCase=scope.caseId;
    return {cases:D.cases,sources:D.sources,year:scope.year,caseId:scope.caseId,page:chronologyPageNumber,
      caseIndex:typeof C==='undefined'?null:C,datasetRevision:D.meta?.revision};
  }
  function chronologyScopeUnavailable(){
    return window.DOSIJE_TIMELINE_SCENE?.renderUnavailableScope?.()||
      '<p role="status">Избор хронологије није доступан; приказ није проширен. <a href="#/hronologija">Изричито отвори целу хронологију</a></p>';
  }
  // years-terms:start
  // Office terms for the year page. Pure, so scripts/test_years_terms.cjs can run it on the checked-in graph.
  // A profile timeline mixes offices with other dated facts. A row counts only when its first clause names an
  // office and does not say the office ended, belongs to someone else, is a party or company post, or is merely
  // reported about a suspect. A row without an end date is counted for the year it is dated in and no further,
  // unless the register relation for the same office gives its end: the graph then knows how long the term lasted.
  function personYearsStrip(route,id) {
    // One row per year for this person: sourced public offices (bar) and dated events in cases where they are a participant (dots).
    if(route!=='osoba'||!id)return;const head=document.querySelector('.person-profile .profile-scope')||document.querySelector('.person-profile .profile-hero');if(!head||document.querySelector('.person-years'))return;
    const person=E.get(id);if(!person||person.type!=='person')return;
    const thisYear=new Date().toISOString().slice(0,4),today=new Date().toISOString().slice(0,10);
    const terms=yearOfficeTerms([person],D.relations);
    const ev={};for(const c of D.cases)if((c.participants||[]).some(pt=>pt.id===id))(c.events||[]).forEach(e=>{const y=String(e.date||'').slice(0,4);if(/^\d{4}$/.test(y)&&!e.scheduled&&String(e.date)<=today)(ev[y]=ev[y]||[]).push(c);});
    const ys=[...terms.flatMap(x=>[x.from.slice(0,4),termThroughYear(x)]),...Object.keys(ev)].filter(y=>y>='1990'&&y<=thisYear).sort();
    if(!ys.length)return;
    const from=Math.max(+ys[0],+thisYear-35),years=[];for(let y=from;y<=+thisYear;y++)years.push(String(y));
    const held=y=>terms.filter(x=>termInYear(x,y));
    const cells=years.map(y=>{const h=held(y),cs=ev[y]||[],nc=new Set(cs.map(c=>c.id)).size;
      const tip=[h.length?h.map(x=>termYearLabel(x,y)).join('; '):'',cs.length?`${cs.length} датираних записа у ${nc} ${nc===1?'предмету':'предмета'}`:''].filter(Boolean).join(' · ')||'нема записа';
      return `<a href="#/godine/${y}" title="${esc(y+': '+tip)}" class="${h.length?'held':''}${cs.length?' has-events':''}"><i class="py-bar"></i><b class="py-dots">${cs.length?'•'.repeat(Math.min(cs.length,4)):''}</b><span>${y.slice(2)}</span></a>`;}).join('');
    const officeYears=years.filter(y=>held(y).length).length,eventYears=years.filter(y=>ev[y]).length;
    head.insertAdjacentHTML('afterend',`<section class="person-years" aria-label="Кроз године"><div class="person-years-head"><strong>Кроз године</strong><span>${officeYears?`${officeYears} ${(n=>n%10===1&&n%100!==11?'година':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'године':'година')(officeYears)} са уписаном јавном функцијом`:'без уписане јавне функције'}${eventYears?` · записи у предметима у ${eventYears} ${eventYears===1?'години':'година'}`:''}</span></div><nav class="person-years-row">${cells}</nav><p class="person-years-key"><i class="py-bar"></i> јавна функција према извору уз профил <b class="py-dots">•</b> датиран запис у предмету где је учесник · клик на годину води на „Године моћи“. Функција и запис у истој години нису доказ везе.</p></section>`);
  }

  // #250: keep year evidence separate from the former office’s unknown legal end.
  function termOfficeEvidence(p,t) {
    if(p.id!=='aleksandar-vulin'||t.date!=='2022-12-01'||![null,undefined,'2023-11-03'].includes(t.endDate)
        ||t.text!=="Директор Безбедносно-информативне агенције од 1. децембра 2022, према извештају Владе; неопозиву оставку поднео је 3. новембра 2023, према Танјугу"||!["s-067a2a8eb","s-a07f8f4ea","s-cb3a36dc4"].every(id=>t.sourceIds?.includes(id)))return null;
    return {fromYear:'2022',throughYear:'2023',observedMonth:'2023-12',former:true,legalEndDate:null,
      exactDays:['2022-12-01','2023-07-11'],
      monthSource:'https://www.bia.gov.rs/muzej/rukovodstvo-bia-kroz-istoriju/'};
  }
  function termThroughYear(x){return x.officeEvidence?.throughYear||(x.to||x.from).slice(0,4);}
  function termInYear(x,y){const ev=x.officeEvidence;return ev?ev.fromYear<=y&&y<=ev.throughYear:!!(x.to&&x.from<=y+'-12-31'&&x.to>=y+'-01-01');}
  function termOnDay(x,day,rawDate=day){return x.officeEvidence?rawDate===day&&x.officeEvidence.exactDays.includes(day):!!(x.from<=day&&x.to&&day<=x.to);}
  function termYearLabel(x,y){return x.officeEvidence?.observedMonth?.slice(0,4)===y?x.label+' (потврђено на нивоу месеца; тачан крај није утврђен)':x.label;}
  function termEndHTML(x){const ev=x.officeEvidence;return ev?'функција забележена и у децембру 2023. (<a href="'+esc(ev.monthSource)+'">извор</a>; тачан крај није утврђен)':x.t.endDate?esc(String(x.t.endDate)):'крај није наведен';}
  function yearOfficeTerms(entities,relations) {
    const lo=d=>{const t=String(d||'');return t.length===4?t+'-01-01':t.length===7?t+'-01':t;};
    const hi=d=>{const t=String(d||'');return t.length===4?t+'-12-31':t.length===7?t+'-31':t;};
    const OFFICE=/председни|потпредседни|министар|министарк|посланик|посланич|градоначелни|директор|одборни|секретар|помоћни|члан управног|члан владе|гувернер|амбасадор|саветни|судија|тужилац/i;
    const NOT_HELD=/чланств|навод|подне(?:о|ла)(?: је)? оставку|престао|престала|престанак|више није|окончао|окончала|смењен|разрешен|бивш|тадашњ|осумњичен|осуд|пресуд|оптуж|прешло је на|изабрал[аои] је \p{Lu}|изборн\p{L}* лист|најави|изјав|председни\p{L}*\s+(?:\p{Lu}\p{L}*\s+){0,3}(?:странк|партиј|покрет)|власни|заступни/iu;
    const clause=t=>String(t.text||'').split(/[;(]/)[0].trim();
    // Legacy register rows have no appointment ID. Match only the same source, office,
    // raw organization in the evidence locator, and appointing authority; never join by role alone.
    const REG='функција према регистру: ',loc='Функције / ',appointments=new Map();
    const spelling=text=>latin(String(text)).normalize('NFC').toLowerCase();
    const validDay=value=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;
      const date=new Date(value+'T00:00:00Z');
      return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
    };
    for(const r of relations||[]){
      const m=r.metadata,v=m?.validity,authority=m?.appointingAuthorityName;
      if(m?.relationshipType!=='APPOINTMENT'||r.kind!=='documented'||r.verificationStatus!=='SECONDARY_REGISTER_DISPLAY'
          ||v?.precision!=='DAY'||!validDay(v.from)||!authority||!r.to||!r.sourceIds?.length
          ||!String(r.label||'').startsWith(REG)||!String(r.evidenceLocator||'').startsWith(loc))continue;
      const place=r.evidenceLocator.slice(loc.length),role=r.label.slice(REG.length);
      if(!spelling(place).startsWith(spelling(role)+' / '))continue;
      const key=JSON.stringify([r.from,v.from,spelling(place),spelling(authority)]);
      if(!appointments.has(key))appointments.set(key,[]);
      appointments.get(key).push(r);
    }
    const registerEnd=(p,t)=>{
      const match=/^(.+ \/ .+)\. Именовао: (.+)\.$/.exec(String(t.text||''));
      if(!match||!t.sourceIds?.length)return null;
      const found=(appointments.get(JSON.stringify([p.id,t.date,spelling(match[1]),spelling(match[2])]))||[])
        .filter(r=>r.sourceIds.some(id=>t.sourceIds.includes(id)));
      if(!found.length||new Set(found.map(r=>r.to)).size!==1)return null;
      const ends=new Set(found.map(r=>r.metadata.validity.to||''));
      if(ends.size!==1)return null;
      const to=[...ends][0];return validDay(to)&&to>=String(t.date)?to:null;
    };
    const terms=[];
    for(const p of entities||[]){
      if(p.type!=='person'||String(p.id).startsWith('registry-'))continue;
      for(const t of p.timeline||[]){
        // This dated disposition is evidence of adoption, not a second appointment.
        if(p.id==='aleksandar-vulin'&&t.date==='2023-12-07'&&t.sourceIds?.includes('s-7bc4c4fa5')
            &&t.text==='Влада је усвојила решење о разрешењу директора БИА. Датум ступања на снагу није утврђен.')continue;
        const d=String(t.date||''),c=clause(t);
        if(!/^\d{4}/.test(d)||!OFFICE.test(c)||NOT_HELD.test(c))continue;
        const officeEvidence=termOfficeEvidence(p,t);
        const end=officeEvidence?null:(t.endDate||registerEnd(p,t));
        terms.push({p,t,from:lo(d),to:officeEvidence?null:end?hi(end):d.slice(0,4)+'-12-31',open:officeEvidence?null:!end,label:c.length>110?c.slice(0,107)+'…':c,...(officeEvidence?{officeEvidence}:{})});
      }
    }
    return terms;
  }
  // years-terms:end
  function yearsPage(id) {
    // Year by year: dated case events, and which curated people held a public office on that date
    // according to their own sourced timeline. Holding office says nothing about responsibility.
    const lo=d=>{const t=String(d||'');return t.length===4?t+'-01-01':t.length===7?t+'-01':t;};
    const hi=d=>{const t=String(d||'');return t.length===4?t+'-12-31':t.length===7?t+'-31':t;};
    const terms=yearOfficeTerms(D.entities,D.relations);
    const heldAt=(pid,day,raw)=>terms.filter(x=>x.p.id===pid&&termOnDay(x,day,raw));
    const events=[];for(const c of D.cases)(c.events||[]).forEach((e,i)=>{if(/^\d{4}/.test(String(e.date||'')))events.push({c,e,i,y:String(e.date).slice(0,4)});});
    const counts={};events.forEach(x=>{counts[x.y]=(counts[x.y]||0)+1;});
    const thisYear=new Date().toISOString().slice(0,4);
    const years=Object.keys(counts).filter(y=>y>='2000'&&y<=thisYear).sort();
    const year=id||years[years.length-1];
    const max=Math.max(...years.map(y=>counts[y]));
    const ribbon=`<nav class="years-ribbon" aria-label="Изабери годину">${years.map(y=>`<a href="#/godine/${y}" class="${y===year?'current':''}" ${y===year?'aria-current="page"':''} title="${counts[y]} датираних записа"><i style="height:${Math.max(4,Math.round(56*counts[y]/max))}px"></i><span>${y}</span></a>`).join('')}</nav>`;
    const shell=results=>directoryShell('Године моћи','Изабери годину: шта је забележено у предметима и ко је тада имао јавну функцију, према изворима уз сваки профил. Функција у истом тренутку није доказ одговорности ни везе са догађајем.','',ribbon+results);
    if(!years.includes(year))return shell('<p role="status">За изабрану годину нема датираних записа у овом издању. Изаберите годину са списка.</p>');
    const inYear=terms.filter(x=>termInYear(x,year));
    const rank=l=>/председник(а|ом)? Републике/i.test(l)?0:/председник(а)? Владе|премијер/i.test(l)?1:/председни(к|ца|цу) (Народне )?Скупштине/i.test(l)?2:/потпредседни/i.test(l)?3:/министар|министарка/i.test(l)?4:/градоначелни|директор/i.test(l)?5:6;
    const held=inYear.sort((a,b)=>rank(a.label)-rank(b.label)||a.p.name.localeCompare(b.p.name,'sr')).slice(0,40);
    const officeList=held.map(x=>`<li><a href="#/osoba/${esc(x.p.id)}">${esc(x.p.name)}</a><span>${esc(x.label)}</span><small>${esc(String(x.t.date))} – ${termEndHTML(x)}</small></li>`).join('');
    const yearEvents=events.filter(x=>x.y===year).sort((a,b)=>String(a.e.date).localeCompare(String(b.e.date)));
    const newCases=new Set(D.cases.filter(c=>{const d=(c.events||[]).map(e=>String(e.date||'')).filter(Boolean).sort()[0];return d&&d.slice(0,4)===year;}).map(c=>c.id));
    const eventRows=yearEvents.map(({c,e,i})=>{const day=lo(e.date);
      const office=(c.participants||[]).flatMap(pt=>heldAt(pt.id,day,String(e.date)).map(x=>`<a href="#/osoba/${esc(x.p.id)}">${esc(x.p.name)}</a> (${esc(x.label)}${x.officeEvidence?', извор потврђује функцију тог дана; тачан крај није утврђен':x.open?', крај није наведен':''})`));
      const n=(e.sourceIds||[]).length;
      return `<li class="years-event"><time>${esc(String(e.date))}</time><div><a class="years-case" href="#/slucaj/${esc(c.id)}?dogadjaj=${i}">${esc(c.title)}</a>${newCases.has(c.id)&&i===0?'<b class="years-new">нов предмет</b>':''}${e.scheduled?'<b class="years-new">заказано</b>':''}<p>${esc(e.text||'')}</p><small>${n} ${n===1?'извор':'извора'}${office.length?` · учесници предмета који су тада имали јавну функцију: ${[...new Set(office)].slice(0,4).join(', ')}`:''}</small></div></li>`;}).join('');
    const stats=[[yearEvents.length,'датираних записа'],[new Set(yearEvents.map(x=>x.c.id)).size,'предмета у којима се нешто десило'],[newCases.size,'предмета који почињу те године'],[inYear.length,'забележених функција те године']];
    return shell(`<section class="years-view"><h2 class="years-title">${year}.</h2><div class="years-stats">${stats.map(([n,l])=>`<div><strong>${n}</strong><span>${l}</span></div>`).join('')}</div>${yearsLupaLine(year)}<div class="years-grid"><div><h3>Шта се десило</h3>${eventRows?`<ol class="years-events">${eventRows}</ol>`:'<p>За ову годину нема датираних записа у предметима.</p>'}</div><aside><h3>Ко је тада имао функцију</h3><p class="tiny">Само профили са сопственом, изворно забележеном хронологијом функција. Функција без наведеног краја рачуна се само за годину у којој је забележена; колико је после тога трајала, граф не зна.${inYear.some(x=>x.officeEvidence)?' Када је познат само месец, он не доказује функцију на одређени дан.':''}</p>${officeList?`<ul class="years-offices">${officeList}</ul>`:'<p>Нема забележених функција за ову годину.</p>'}${inYear.length>held.length?`<p class="tiny">Приказано ${held.length} од ${inYear.length}; највише функције прве.</p>`:''}</aside></div></section>`);
  }
  // Године моћи: један ред по години ка Лупи. Лупа не објављује мали индекс трагова по датуму, па ред отвара
  // претрагу прегледа Лупе по броју године, тј. трагове чији текст помиње ту годину. Ред постоји само ако издање
  // има Лупу: lupa-summary/all.json се чита једном и памти; ако фајла нема или није исправан, ред се не приказује.
  let yearsLupaState=null;
  function yearsLupaLineHTML(year){
    const y=String(year??'');if(!/^\d{4}$/.test(y))return '';
    return `<p class="years-lupa"><a href="${esc('lupa.html#alat=pregled&q='+encodeURIComponent(y))}">${esc('Трагови Лупе који помињу '+y+'.')}</a></p>`;
  }
  function yearsLupaLine(year){
    const y=String(year??'');if(!/^\d{4}$/.test(y))return '';
    if(yearsLupaState==='ready')return yearsLupaLineHTML(y);
    if(yearsLupaState==='missing')return '';
    if(!yearsLupaState){
      if(typeof fetch!=='function'){yearsLupaState='missing';return '';}
      yearsLupaState='loading';
      Promise.resolve().then(()=>fetch('lupa-summary/all.json',{credentials:'same-origin'})).then(r=>r&&r.ok?r.json():null)
        .then(summary=>{yearsLupaState=summary&&typeof summary==='object'&&Array.isArray(summary.tools)&&summary.tools.length?'ready':'missing';},()=>{yearsLupaState='missing';})
        .then(refreshYearsLupaLine);
    }
    return `<span data-years-lupa-slot="${esc(y)}" hidden></span>`;
  }
  function refreshYearsLupaLine(){
    if(typeof document==='undefined'||typeof document.querySelectorAll!=='function')return;
    document.querySelectorAll('[data-years-lupa-slot]').forEach(slot=>{const html=yearsLupaState==='ready'?yearsLupaLineHTML(slot.dataset.yearsLupaSlot):'';const host=slot.parentElement;if(html)slot.insertAdjacentHTML('afterend',html);slot.remove();if(html&&host&&typeof localize==='function')localize(host);});
  }
  // veza:start
  let vezaGraphCache=null;
  function vezaGraph() {
    // Sourced connections only: documented or attributed relations that are not awaiting editorial review,
    // register appointments of curated people, and participation in a case. Register-only private people are never nodes.
    const key=(D.meta?.revision||'')+':'+(D.relations||[]).length+':'+D.cases.length;
    if(vezaGraphCache?.key===key)return vezaGraphCache;
    const adj=new Map(),node=id=>{if(C.has(id))return true;const e=E.get(id);return !!e&&!(e.type==='person'&&String(id).startsWith('registry-'));};
    const add=(a,b,edge)=>{if(a===b||!node(a)||!node(b))return;(adj.get(a)||adj.set(a,[]).get(a)).push({to:b,...edge,dir:1});(adj.get(b)||adj.set(b,[]).get(b)).push({to:a,...edge,dir:-1});};
    for(const r of D.relations||[]){
      if(r.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'||!r.sourceIds?.length)continue;
      const register=r.verificationStatus==='SECONDARY_REGISTER_DISPLAY';
      if(register&&!String(r.label||'').startsWith('функција према регистру: '))continue;
      add(r.from,r.to,{label:register?String(r.label||'').replace(/^функција према регистру: /,''):String(r.label||''),kind:register?'register':r.kind==='attributed'?'attributed':'documented',sourceIds:r.sourceIds,period:r.period||r.metadata?.validity?.from||''});
    }
    for(const c of D.cases)for(const pt of c.participants||[])add(pt.id,c.id,{label:pt.role||'учесник у предмету',kind:'case',sourceIds:pt.sourceIds||c.sourceIds||[],period:''});
    vezaGraphCache={key,adj};return vezaGraphCache;
  }
  function vezaPaths(a,b,maxHops=4,limit=3) {
    const {adj}=vezaGraph();if(!adj.has(a)||!adj.has(b))return {dist:null,paths:[]};
    const dist=new Map([[a,0]]),preds=new Map();let frontier=[a];
    for(let d=0;d<maxHops&&frontier.length&&!dist.has(b);d++){
      const next=[];
      for(const u of frontier)for(const e of adj.get(u)||[]){
        if(!dist.has(e.to)){dist.set(e.to,d+1);next.push(e.to);}
        if(dist.get(e.to)===d+1)(preds.get(e.to)||preds.set(e.to,[]).get(e.to)).push({from:u,edge:e});
      }
      frontier=next;
    }
    if(!dist.has(b))return {dist:null,paths:[]};
    const out=[];const walk=(v,acc)=>{if(out.length>=400)return;if(v===a){out.push(acc.slice().reverse());return;}for(const p of preds.get(v)||[]){acc.push({from:p.from,to:v,edge:p.edge});walk(p.from,acc);acc.pop();}};
    walk(b,[]);
    const deg=id=>(adj.get(id)||[]).length,score=path=>path.slice(0,-1).reduce((s,st)=>s+Math.log2(1+deg(st.to)),0)+path.filter(st=>st.edge.kind==='attributed').length*.5;
    const seen=new Set(),picked=[];
    for(const p of out.sort((x,y)=>score(x)-score(y))){const k=p.slice(0,-1).map(st=>st.to).join('>');if(seen.has(k))continue;seen.add(k);picked.push(p);if(picked.length>=limit)break;}
    return {dist:dist.get(b),paths:picked,total:out.length};
  }
  function vezaName(id){return C.get(id)?.title||E.get(id)?.name||id;}
  function vezaHref(id){return C.has(id)?'#/slucaj/'+id:E.has(id)?entityRoute(E.get(id)):'#/';}
  function vezaPage(id) {
    const [a='',b='']=String(id||'').split('~').map(x=>{try{return decodeURIComponent(x);}catch{return x;}});
    const {adj}=vezaGraph();
    const options=[...adj.keys()].filter(k=>!C.has(k)&&!String(k).startsWith('registry-')).map(k=>E.get(k)).filter(Boolean).sort((x,y)=>x.name.localeCompare(y.name,'sr'));
    const labelOf=e=>`${e.name} · ${{person:'особа',party:'странка',institution:'институција',company:'фирма',media:'медиј',platform:'платформа',parliamentary_group:'посланичка група',electoral_list:'изборна листа',organization:'организација'}[e.type]||'субјект'}`;
    const field=(name,val,ph)=>`<label><span>${ph}</span><input name="${name}" list="veza-options" autocomplete="off" value="${esc(E.get(val)?labelOf(E.get(val)):'')}" placeholder="почни да куцаш име"></label>`;
    const picker=`<form class="veza-picker" id="veza-picker">${field('a',a,'Први актер')}${field('b',b,'Други актер')}<button class="button" type="submit">Нађи везу</button><datalist id="veza-options">${options.map(e=>`<option value="${esc(labelOf(e))}" data-id="${esc(e.id)}"></option>`).join('')}</datalist></form>`;
    const note='<p class="veza-note">Путања показује како су два актера повезана кроз записе у бази: везе са извором, функције из регистра и учешће у предметима. Повезаност није доказ сарадње, договора ни кривице. Навод је туђа тврдња коју преносимо са извором.</p>';
    const shell=body=>directoryShell('Како су повезани','Изабери два актера и види најкраће путање између њих, корак по корак, са извором уз сваки корак.',picker,note+body);
    if(!a||!b||!E.has(a)||!E.has(b)){
      const top=D.entities.filter(e=>e.type==='person'&&!e.id.startsWith('registry-')&&adj.has(e.id)).map(e=>[e,D.cases.filter(c=>(c.participants||[]).some(p=>p.id===e.id)).length]).sort((x,y)=>y[1]-x[1]||x[0].name.localeCompare(y[0].name,'sr')).slice(0,12).map(x=>x[0]);
      const pairs=[];for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++){const r=vezaPaths(top[i].id,top[j].id,3,1);if(r.dist>=2)pairs.push([top[i],top[j],r]);}
      const picks=pairs.sort((x,y)=>x[2].dist-y[2].dist||x[0].name.localeCompare(y[0].name,'sr')).slice(0,10);
      const list=picks.map(([x,y,r])=>`<li><a href="#/veza/${esc(x.id)}~${esc(y.id)}"><strong>${esc(x.name)}</strong> и <strong>${esc(y.name)}</strong></a><span>${r.dist} корака преко: ${r.paths[0].slice(0,-1).map(st=>esc(vezaName(st.to))).join(', ')}</span></li>`).join('');
      const missing=a&&b?'<p role="status">Неки од изабраних актера нема записе веза у овом издању. Изаберите са списка.</p>':'';
      return shell(`${missing}<section class="veza-suggest"><h3>Почни од актера који се најчешће јављају у предметима</h3>${list?`<ul>${list}</ul>`:'<p>Нема предлога у овом издању.</p>'}</section>${vezaComentionLeads()}`);
    }
    const r=vezaPaths(a,b,8,3);
    const head=`<h2 class="veza-title"><a href="${esc(vezaHref(a))}">${esc(vezaName(a))}</a> <span>и</span> <a href="${esc(vezaHref(b))}">${esc(vezaName(b))}</a></h2>`;
    if(a===b)return shell(head+'<p role="status">Изабрали сте исти актер два пута.</p>');
    if(!r.paths.length)return shell(head+'<p role="status">У овом издању ова два актера нису повезана ни једним ланцем веза са извором и предмета. То не значи да веза не постоји, већ да није забележена у бази.</p>'+vezaTimeline(a,b)+vezaComention(a,b));
    const badge={documented:['документовано','doc'],attributed:['навод','att'],register:['према регистру','reg'],case:['учесник у предмету','case']};
    const step=st=>{const e=st.edge,[bl,bc]=badge[e.kind]||['веза',''],n=e.sourceIds.length,src=e.sourceIds[0];
      const from=st.from,to=st.to,subj=e.kind==='case'?(C.has(to)?from:to):e.dir===1?from:to,obj=subj===from?to:from;
      return `<li class="veza-step"><div class="veza-node"><a href="${esc(vezaHref(to))}">${esc(vezaName(to))}</a>${C.has(to)?'<small>предмет</small>':''}</div><div class="veza-edge"><b class="veza-badge ${bc}">${bl}</b><span>${esc(vezaName(subj))}: ${esc(e.label)}${e.period?` (${esc(String(e.period))})`:''}${e.kind!=='case'?` → ${esc(vezaName(obj))}`:''}</span><small>${src?`<a href="${esc(sourceRecordHref(src))}">${n} ${n===1?'извор':'извора'}</a>`:'без извора'}</small></div></li>`;};
    const paths=r.paths.map((p,i)=>`<section class="veza-path"><h3>${i?'Друга путања':'Најкраћа путања'} · ${p.length} ${p.length===1?'корак':'корака'}</h3><ol><li class="veza-step veza-start"><div class="veza-node"><a href="${esc(vezaHref(a))}">${esc(vezaName(a))}</a></div></li>${p.map(step).join('')}</ol></section>`).join('');
    const more=r.total>r.paths.length?`<p class="veza-more">Укупно ${r.total>=400?'400 и више путања':r.total+' '+(r.total%10>=2&&r.total%10<=4&&(r.total%100<12||r.total%100>14)?'путање':'путања')} исте дужине; приказане су оне које иду преко најмање повезаних чворова, јер такве више говоре од заједничких великих институција.</p>`:'';
    return shell(head+`<p class="veza-summary">${r.dist===1?'Директна веза у бази.':`Повезани су у ${r.dist} корака.`}</p>`+vezaDiagram(a,r.paths)+paths+more+vezaTimeline(a,b)+vezaComention(a,b));
  }
  function vezaComentionRows(){
    const all=window.DOSIJE_COMENTIONS;if(!all||!all.byEntity)return null;
    const ok=id=>E.has(id)&&!String(id).startsWith('registry-');
    return {all,ok};
  }
  const vezaStrength={jak:'јак сигнал',srednji:'средњи сигнал',slab:'слаб сигнал'};
  function vezaArticles(n){return n%10===1&&n%100!==11?'заједнички чланак':(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?'заједничка чланка':'заједничких чланака';}
  function vezaComention(a,b) {
    // Articles in the private corpus that name both actors: titles, outlets, dates and links only.
    const ctx=vezaComentionRows();if(!ctx||!ctx.ok(a)||!ctx.ok(b))return '';
    const row=(ctx.all.byEntity[a]||[]).find(r=>r[0]===b);
    if(!row)return `<section class="veza-comention"><h3>У истим чланцима</h3><p class="veza-note">Овај пар није међу паровима које корпус издваја као сигнал заједничког помињања. То не значи да се никад не помињу заједно, а корпус није потпун.</p></section>`;
    const [,articles,sentences,,strength,known,examples]=row;
    const ex=(examples||[]).slice(0,8).map(([pub,src,title,url])=>{const u=safeUrl(url);return `<li><time>${esc(String(pub||'').slice(0,10))}</time> <span>${esc(src||'')}</span> ${u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(title||'чланак')}</a>`:esc(title||'')}</li>`;}).join('');
    return `<section class="veza-comention"><h3>У истим чланцима <b class="veza-badge">${esc(vezaStrength[strength]||strength)}</b></h3><p>${articles} ${vezaArticles(articles)}, ${sentences} ${sentences%10===1&&sentences%100!==11?'реченица':(sentences%10>=2&&sentences%10<=4&&(sentences%100<12||sentences%100>14))?'реченице':'реченица'} у којима се помињу оба имена.${known?' Директна веза између њих је већ забележена у бази.':' Директна веза између њих није забележена у бази.'}</p>${ex?`<ul>${ex}</ul>`:''}<p class="veza-note">${esc(ctx.all.note||'')}</p></section>`;
  }
  function vezaComentionLeads() {
    // Pairs that the corpus names together often although no relation is recorded: leads, not findings.
    const ctx=vezaComentionRows();if(!ctx)return '';
    const seen=new Set(),rows=[];
    for(const [a,list] of Object.entries(ctx.all.byEntity))for(const r of list){
      const b=r[0],k=[a,b].sort().join('~');if(seen.has(k))continue;seen.add(k);
      if(!ctx.ok(a)||!ctx.ok(b)||r[5]||r[4]==='slab')continue;
      const ta=E.get(a).type,tb=E.get(b).type;if(!(ta==='person'&&tb==='person')&&!(['person','company'].includes(ta)&&['person','company'].includes(tb)))continue;
      rows.push({a,b,articles:r[1],strength:r[4],lift:r[3]});
    }
    rows.sort((x,y)=>(x.strength==='jak'?0:1)-(y.strength==='jak'?0:1)||y.articles-x.articles);
    if(!rows.length)return '';
    const li=rows.slice(0,12).map(r=>`<li><a href="#/veza/${esc(r.a)}~${esc(r.b)}"><strong>${esc(vezaName(r.a))}</strong> и <strong>${esc(vezaName(r.b))}</strong></a><span>${r.articles} ${vezaArticles(r.articles)} · ${esc(vezaStrength[r.strength]||r.strength)}</span></li>`).join('');
    return `<section class="veza-suggest veza-leads"><h3>Често у истим чланцима, а директна веза није забележена</h3><p class="veza-note">Ови парови се у корпусу помињу заједно чешће него што би се очекивало, а база још нема запис о директној вези са извором. То су трагови за читање, не налази. Исти чланак може да помиње сараднике, супарнике или само исту тему.</p><ul>${li}</ul></section>`;
  }
  function vezaDiagram(a,paths) {
    // The shown paths drawn as one small picture: one column per step, each node once per column.
    if(!paths.length)return '';
    const cols=[[a]];
    for(const p of paths)p.forEach((st,i)=>{(cols[i+1]||(cols[i+1]=[]));if(!cols[i+1].includes(st.to))cols[i+1].push(st.to);});
    const W=176,H=54,pad=14,bw=150,bh=36,rows=Math.max(...cols.map(c=>c.length));
    const width=cols.length*W-(W-bw)+pad*2,height=rows*H-(H-bh)+pad*2;
    const pos=(i,id)=>{const c=cols[i],k=c.indexOf(id);return [pad+i*W,pad+(rows-c.length)*H/2+k*H];};
    const cut=t=>t.length>21?t.slice(0,20)+'…':t;
    const edges=new Set(),lines=[];
    for(const p of paths)p.forEach((st,i)=>{const key=i+'|'+st.from+'|'+st.to;if(edges.has(key))return;edges.add(key);
      const [x1,y1]=pos(i,st.from),[x2,y2]=pos(i+1,st.to),k=st.edge.kind;
      lines.push(`<path class="vd-edge vd-${esc(k)}" d="M${x1+bw} ${y1+bh/2} C${x1+bw+14} ${y1+bh/2},${x2-14} ${y2+bh/2},${x2} ${y2+bh/2}"><title>${esc(vezaName(st.from))} → ${esc(vezaName(st.to))}: ${esc(st.edge.label||'')}</title></path>`);});
    const nodes=cols.flatMap((c,i)=>c.map(id=>{const [x,y]=pos(i,id),n=vezaName(id),end=i===0||i===cols.length-1;
      return `<a href="${esc(vezaHref(id))}"><g class="vd-node${C.has(id)?' vd-case':''}${end?' vd-end':''}"><rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="8"></rect><text x="${x+bw/2}" y="${y+bh/2+4}" text-anchor="middle">${esc(cut(n))}</text><title>${esc(n)}${C.has(id)?' (предмет)':''}</title></g></a>`;}));
    return `<figure class="veza-diagram"><div class="vd-scroll"><svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Цртеж приказаних путања, ${cols.length-1} корака">${lines.join('')}${nodes.join('')}</svg></div><figcaption><span class="vd-key vd-documented">документовано</span><span class="vd-key vd-attributed">навод</span><span class="vd-key vd-register">према регистру</span><span class="vd-key vd-case">учешће у предмету</span><span class="vd-key vd-casenode">предмет</span></figcaption></figure>`;
  }
  function vezaTimeline(a,b) {
    // Both actors year by year: sourced public offices and dated events of cases they share.
    // Holding office at the same time is a fact about two timelines, not a link between them.
    const ents=[E.get(a),E.get(b)].filter(Boolean);
    const terms=yearOfficeTerms(ents.filter(e=>e.type==='person'),D.relations);
    const today=new Date().toISOString().slice(0,10),thisYear=+today.slice(0,4);
    const shared=D.cases.filter(c=>{const ids=new Set((c.participants||[]).map(p=>p.id));return ids.has(a)&&ids.has(b);});
    const evs=shared.flatMap(c=>(c.events||[]).map((e,i)=>({c,e,i}))).filter(x=>/^\d{4}/.test(String(x.e.date||''))&&!x.e.scheduled&&String(x.e.date)<=today).sort((x,y)=>String(x.e.date).localeCompare(String(y.e.date)));
    const ys=[...terms.flatMap(t=>[+t.from.slice(0,4),+termThroughYear(t)]),...evs.map(x=>+String(x.e.date).slice(0,4))].filter(y=>y>=1990&&y<=thisYear);
    if(!ys.length)return '';
    const from=Math.max(Math.min(...ys),thisYear-30),years=[];for(let y=from;y<=thisYear;y++)years.push(String(y));
    const held=(id,y)=>terms.filter(t=>t.p.id===id&&termInYear(t,y));
    const row=(id,name)=>`<div class="vt-row"><span class="vt-name">${esc(name)}</span><div class="vt-cells">${years.map(y=>{const h=held(id,y);return `<a href="#/godine/${y}" class="${h.length?'held':''}" title="${esc(y+': '+(h.map(t=>termYearLabel(t,y)).join('; ')||'нема уписане функције'))}"><i></i></a>`;}).join('')}</div></div>`;
    const evYears={};evs.forEach(x=>{const y=String(x.e.date).slice(0,4);evYears[y]=(evYears[y]||0)+1;});
    const caseRow=shared.length?`<div class="vt-row"><span class="vt-name">Заједнички предмети</span><div class="vt-cells">${years.map(y=>`<a href="#/godine/${y}" class="${evYears[y]?'ev':''}" title="${esc(y+': '+(evYears[y]?evYears[y]+' датираних записа':'нема записа'))}"><b>${evYears[y]?'•':''}</b></a>`).join('')}</div></div>`:'';
    const axis=`<div class="vt-row vt-axis"><span class="vt-name"></span><div class="vt-cells">${years.map(y=>`<span>${((+y%5===0&&+years[years.length-1]-+y>=3)||y===years[0]||y===years[years.length-1])?y.slice(2):''}</span>`).join('')}</div></div>`;
    const both=years.filter(y=>held(a,y).length&&held(b,y).length);
    const monthOverlap=both.some(y=>[...held(a,y),...held(b,y)].some(t=>t.officeEvidence));
    const bothList=both.length?`<p class="vt-both"><strong>${monthOverlap?'Уписане функције у истој години:':'Истовремено на уписаним функцијама:'}</strong> ${both.length} ${both.length%10>=2&&both.length%10<=4&&(both.length%100<12||both.length%100>14)?'године':'година'}${both.length>1?`, између ${esc(both[0])}. и ${esc(both[both.length-1])}`:` (${esc(both[0])})`}.${monthOverlap?' Иста година не доказује да су функције обављане истог дана.':''} То је податак о две хронологије, не доказ везе.</p>`:'';
    const evList=evs.length?`<ol class="vt-events">${evs.slice(-8).reverse().map(({c,e,i})=>`<li><time>${esc(String(e.date))}</time> <a href="#/slucaj/${esc(c.id)}?dogadjaj=${i}">${esc(c.title)}</a><span>${esc(String(e.text||'').slice(0,180))}${String(e.text||'').length>180?'…':''}</span></li>`).join('')}</ol>${evs.length>8?`<p class="veza-more">Приказано је последњих 8 од ${evs.length} датираних записа у заједничким предметима.</p>`:''}`:'';
    return `<section class="veza-timeline"><h3>Кроз године</h3><p class="veza-note">Злато значи јавну функцију уписану уз профил, са извором; тачка значи датиран запис у предмету у коме се јављају оба актера. Клик на годину води на „Године моћи“.</p>${row(a,vezaName(a))}${row(b,vezaName(b))}${caseRow}${axis}${bothList}${evList}</section>`;
  }
  function bindVezaPicker() {
    const form=document.getElementById('veza-picker');if(!form)return;
    const map=new Map([...form.querySelectorAll('#veza-options option')].map(o=>[o.value,o.dataset.id]));
    form.addEventListener('submit',ev=>{ev.preventDefault();const a=map.get(form.elements.a.value.trim()),b=map.get(form.elements.b.value.trim());
      if(!a||!b){form.querySelector('.veza-error')?.remove();form.insertAdjacentHTML('beforeend','<p class="veza-error" role="alert">Изаберите оба актера са понуђеног списка.</p>');return;}
      location.hash='#/veza/'+a+'~'+b;});
  }
  function personVezaLink(route,id) {
    if(route!=='osoba'&&route!=='subjekt')return;if(!id||document.querySelector('.veza-entry'))return;
    const {adj}=vezaGraph();if(!adj.has(id))return;
    const anchor=document.querySelector('.person-years')||document.querySelector('.person-profile .profile-scope')||document.querySelector('.investigation-open');if(!anchor)return;
    // Who appears closest to this actor in the edition: direct sourced relations, shared cases,
    // and shared small organisations. Closeness in the records is not evidence of cooperation.
    const deg=n=>(adj.get(n)||[]).length,score=new Map(),why=new Map();
    const bump=(o,w,k)=>{if(o===id||C.has(o)||!E.has(o))return;score.set(o,(score.get(o)||0)+w);const r=why.get(o)||{rel:0,cases:0,orgs:0};r[k]++;why.set(o,r);};
    const direct=new Map();for(const e of adj.get(id)||[])if(!direct.has(e.to))direct.set(e.to,e);
    for(const [n] of direct){
      const others=new Set((adj.get(n)||[]).map(f=>f.to));
      if(C.has(n)){for(const o of others)bump(o,2,'cases');continue;}
      if(E.get(n)?.type==='person'){bump(n,3,'rel');continue;}
      // A small profile record brings these people with it: its own relations do not reach that far.
      for(const o of D.sharedBodies?D.sharedBodies[n]||[]:others.size<=40?others:[])if(E.get(o)?.type==='person')bump(o,1,'orgs');
    }
    const top=[...score].filter(([,v])=>v>=2).sort((x,y)=>y[1]-x[1]||(E.get(y[0])?.type==='person')-(E.get(x[0])?.type==='person')||vezaName(x[0]).localeCompare(vezaName(y[0]),'sr')).slice(0,8);
    const plural=(n,one,few,many)=>n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
    const items=top.map(([o])=>{const r=why.get(o),bits=[r.rel?`${r.rel} ${plural(r.rel,'веза','везе','веза')} са извором`:'',r.cases?`${r.cases} ${plural(r.cases,'заједнички предмет','заједничка предмета','заједничких предмета')}`:'',r.orgs?`${r.orgs} ${plural(r.orgs,'заједничка организација','заједничке организације','заједничких организација')}`:''].filter(Boolean).join(' · ');
      return `<li><a href="#/veza/${esc(id)}~${esc(o)}"><strong>${esc(vezaName(o))}</strong><span>${bits}</span></a></li>`;}).join('');
    anchor.insertAdjacentHTML('afterend',`<section class="veza-entry" aria-label="Најближи у записима"><div class="veza-entry-head"><strong>Најближи у записима</strong><a href="#/veza/${esc(id)}~">Нађи везу са било ким →</a></div>${items?`<ul>${items}</ul><p>Блискост у записима значи заједничке предмете, везе са извором и мале организације. Није доказ сарадње. Клик отвара путању корак по корак.</p>`:''}</section>`);
  }
  function caseParticipantTies(route,id) {
    // For a case: how its participants are connected outside this case, through sourced relations,
    // register appointments and other cases. A connection is not evidence of a role in this case.
    if(route!=='slucaj'||!C.has(id)||document.querySelector('.case-ties'))return;
    const anchor=document.querySelector('section.scene');if(!anchor)return;
    const {adj}=vezaGraph(),c=C.get(id);
    const ps=[...new Set((c.participants||[]).map(p=>p.id))].filter(pid=>adj.has(pid)&&E.has(pid)&&!C.has(pid));
    if(ps.length<2)return;
    const deg=n=>(adj.get(n)||[]).length;
    const rows=[];
    for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
      const a=ps[i],b=ps[j];
      const direct=(adj.get(a)||[]).filter(e=>e.to===b&&e.kind!=='case');
      const nb=new Map();for(const e of adj.get(a)||[])if(e.to!==id&&e.to!==b)(nb.get(e.to)||nb.set(e.to,[]).get(e.to)).push(e);
      const common=[];const seenTo=new Set();
      for(const e of adj.get(b)||[]){if(e.to===id||!nb.has(e.to)||seenTo.has(e.to))continue;seenTo.add(e.to);common.push({via:e.to,ea:nb.get(e.to)[0],eb:e});}
      common.sort((x,y)=>(C.has(y.via)-C.has(x.via))||deg(x.via)-deg(y.via));
      if(!direct.length&&!common.length)continue;
      rows.push({a,b,direct,common,score:direct.length*10+common.filter(x=>C.has(x.via)).length*3+common.length});
    }
    if(!rows.length)return;
    rows.sort((x,y)=>y.score-x.score||vezaName(x.a).localeCompare(vezaName(y.a),'sr'));
    const kindWord={documented:'документовано',attributed:'навод',register:'према регистру',case:'предмет'};
    const src=e=>e.sourceIds?.[0]?` <a href="${esc(sourceRecordHref(e.sourceIds[0]))}">${e.sourceIds.length} ${e.sourceIds.length===1?'извор':'извора'}</a>`:'';
    const item=r=>{
      const parts=[];
      for(const e of r.direct.slice(0,2))parts.push(`<li><b class="veza-badge ${({documented:'doc',attributed:'att',register:'reg'})[e.kind]||''}">${kindWord[e.kind]||'веза'}</b> ${esc(vezaName(e.dir===1?r.a:r.b))}: ${esc(e.label)}${e.dir===1?` → ${esc(vezaName(r.b))}`:` → ${esc(vezaName(r.a))}`}${src(e)}</li>`);
      for(const x of r.common.slice(0,r.direct.length?1:2))parts.push(`<li>${C.has(x.via)?'заједнички предмет:':'заједничка веза:'} <a href="${esc(vezaHref(x.via))}">${esc(vezaName(x.via))}</a>${src(x.ea)}</li>`);
      const extra=r.common.length-(r.direct.length?1:2);
      return `<article class="case-tie"><h4><a href="${esc(vezaHref(r.a))}">${esc(vezaName(r.a))}</a> и <a href="${esc(vezaHref(r.b))}">${esc(vezaName(r.b))}</a></h4><ul>${parts.join('')}</ul><a class="case-tie-more" href="#/veza/${esc(r.a)}~${esc(r.b)}">${extra>0?'Све заједничке везе и кораци':'Сви кораци'} →</a></article>`;};
    anchor.insertAdjacentHTML('afterend',`<section class="case-ties" aria-labelledby="case-ties-title"><h3 id="case-ties-title">Како су учесници повезани ван овог предмета</h3><p class="veza-note">Везе са извором, функције из регистра и други предмети у којима се исти људи јављају. Веза ван предмета не говори ништа о нечијој улози у овом предмету.</p><div class="case-ties-grid">${rows.slice(0,8).map(item).join('')}</div>${rows.length>8?`<p class="veza-more">Још ${rows.length-8} парова учесника има записане везе; отворите <a href="#/veza">Како су повезани</a> за било који пар.</p>`:''}</section>`);
  }
  // veza:end
  function chronologyPage() {
    const options=chronologyOptions();
    if(!options)return chronologyScopeUnavailable();
    if(window.DOSIJE_TIMELINE_SCENE)return directoryShell('Хронологија','Прати догађаје кроз време, са извором и предметом уз сваки запис.','',window.DOSIJE_TIMELINE_SCENE.renderPage(options));
    const years=[...new Set(D.cases.flatMap(c=>c.events.map(e=>e.date.slice(0,4))))].sort();
    return pageHeader('АРХИВА / КРОЗ ВРЕМЕ','Догађај по догађај.','Разликујемо када се нешто догодило, када је објављено и када смо проверили извор.')+`<div class="toolbar"><div class="timeline-filters"><label for="year-filter">Година</label><select id="year-filter"><option value="all">Све године</option>${years.map(y=>`<option value="${y}" ${state.year===y?'selected':''}>${y}</option>`).join('')}</select><label for="timeline-case-filter">Предмет</label><select id="timeline-case-filter"><option value="all">Сви предмети</option>${D.cases.map(c=>`<option value="${c.id}" ${state.timelineCase===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div></div><div id="chronology-results" class="all-timeline">${chronologyResults()}</div>`;
  }
  function chronologyResults() {
    if(window.DOSIJE_TIMELINE_SCENE){
      const options=chronologyOptions();if(!options)return chronologyScopeUnavailable();
      const scene=window.DOSIJE_TIMELINE_SCENE;
      if(typeof scene.renderResultsWithCurrent==='function'){
        const result=scene.renderResultsWithCurrent(options);
        chronologyPageNumber=result.current;
        return result.html;
      }
      chronologyPageNumber=scene.selection(options).current;
      return scene.renderResults({...options,page:chronologyPageNumber});
    }
    const events=D.cases.flatMap(c=>c.events.map(e=>({...e,caseId:c.id}))).filter(e=>(state.year==='all'||e.date.startsWith(state.year))&&(state.timelineCase==='all'||state.timelineCase===e.caseId)).sort((a,b)=>a.date.localeCompare(b.date));
    // Пагинација по узору на директоријум: 60 догађаја по страни ради читкости.
    const pages=Math.max(1,Math.ceil(events.length/60));chronologyPageNumber=Math.min(chronologyPageNumber,pages-1);
    const shown=events.slice(chronologyPageNumber*60,(chronologyPageNumber+1)*60);
    return `<div class="results-count">${events.length} догађаја у избору · страна ${chronologyPageNumber+1} / ${pages}</div>${shown.length?timelineEvents(shown,true):empty('Нема догађаја у овом избору.','Промените годину или предмет.')}<div class="live-pagination"><button data-action="chronology-prev" ${chronologyPageNumber===0?'disabled':''}>Претходна страна</button><span>Страна ${chronologyPageNumber+1} / ${pages} · ${events.length} догађаја</span><button data-action="chronology-next" ${chronologyPageNumber>=pages-1?'disabled':''}>Следећа страна</button></div>`;
  }
  function changeChronologyScope(control) {
    const scene=window.DOSIJE_TIMELINE_SCENE;
    const key=control.id==='year-filter'?'year':'timelineCase';
    if(scene?.routeHref){
      const current=chronologyOptions();
      if(!current)return;
      const next={year:current.year,caseId:current.caseId};
      next[key==='year'?'year':'caseId']=control.value;
      const href=scene.routeHref(next,D.cases);
      if(!href){control.value=state[key];return;}
      if(location.hash!==href)history.replaceState(null,'',href);
    }else{
      if(location.hash.includes('?'))return;
      state[key]=control.value;
    }
    chronologyPageNumber=0;
    const el=document.getElementById('chronology-results');
    if(el){el.innerHTML=chronologyResults();localize(el);}
  }
  function graphData() {
    const network=typeof activeNetworkRoute==='function'&&activeNetworkRoute();
    const actorCounts=new Map();for(const actor of Array.isArray(D.entities)?D.entities:[]){if(typeof actor?.id==='string'&&actor.id.trim())actorCounts.set(actor.id,(actorCounts.get(actor.id)||0)+1);}
    const validActor=id=>typeof id==='string'&&actorCounts.get(id)===1&&E.get(id)?.id===id&&!C.has(id);
    const relationRows=Array.isArray(D.relations)?D.relations:[],relationCounts=new Map();
    for(const relation of relationRows){if(typeof relation?.id==='string'&&relation.id.trim())relationCounts.set(relation.id,(relationCounts.get(relation.id)||0)+1);}
    const eligibleRelationRows=relationRows.filter(relation=>typeof relation?.id==='string'&&relationCounts.get(relation.id)===1);
    const caseRows=Array.isArray(D.cases)?D.cases:[],caseCounts=new Map();
    for(const item of caseRows){if(typeof item?.id==='string'&&item.id.trim())caseCounts.set(item.id,(caseCounts.get(item.id)||0)+1);}
    const validCase=item=>typeof item?.id==='string'&&caseCounts.get(item.id)===1&&Array.isArray(item.participants)&&item.participants.every(p=>typeof p?.id==='string'&&p.id.trim());
    const eligibleCases=caseRows.filter(validCase),caseById=new Map(eligibleCases.map(item=>[item.id,item]));
    const focusedCaseId=state.graphFocus.startsWith('slucaj-')?state.graphFocus.slice(7):null;
    const caseScopeUnresolved=(state.graphCase!=='all'&&!caseById.has(state.graphCase))||(focusedCaseId!==null&&!caseById.has(focusedCaseId))||(state.graphCase==='all'&&state.graphKind!=='all'&&caseRows.some(item=>item?.status?.kind===state.graphKind&&!validCase(item)));
    let relations;
    if(state.graphFocus){
      const focusCases=eligibleCases.filter(c=>(state.graphCase==='all'||c.id===state.graphCase)&&(state.graphKind==='all'||c.status?.kind===state.graphKind));
      const focusParticipants=new Set(focusCases.flatMap(c=>c.participants.map(p=>p.id)));
      const traversable=eligibleRelationRows.filter(r=>validActor(r.from)&&validActor(r.to)&&(state.graphCase==='all'&&state.graphKind==='all'||focusParticipants.has(r.from)||focusParticipants.has(r.to))&&(state.graphRelation==='all'||relationCategory(r)===state.graphRelation)&&(state.graphCompare?(relationAtYear(r,state.graphBefore,network)||relationAtYear(r,state.graphAfter,network)):relationInPeriod(r,network)));
      const ids=focusedCaseId!==null?new Set((caseById.get(focusedCaseId)?.participants||[]).map(p=>p.id)):new Set([state.graphFocus]);
      for(let step=1;step<(state.graphDepth||1);step++){const next=new Set(ids);traversable.forEach(r=>{if(ids.has(r.from)||ids.has(r.to)){next.add(r.from);next.add(r.to);}});next.forEach(id=>ids.add(id));}
      relations=traversable.filter(r=>ids.has(r.from)||ids.has(r.to));
    }
    else if(state.graphMode==='campaigns')relations=eligibleRelationRows.filter(r=>[r.from,r.to].some(id=>/^(org-|software-|platform-)/.test(id)));
    else if(state.graphMode==='business')relations=eligibleRelationRows.filter(r=>E.get(r.from)?.type==='company'||E.get(r.to)?.type==='company'||(E.get(r.from)?.category==='business'&&E.get(r.to)?.category==='business'));
    else relations=eligibleRelationRows.filter(r=>[r.from,r.to].every(id=>!['company','platform'].includes(E.get(id)?.type)));
    const filteredCases=eligibleCases.filter(c=>(state.graphCase==='all'||c.id===state.graphCase)&&(state.graphKind==='all'||c.status?.kind===state.graphKind));
    const participants=new Set(filteredCases.flatMap(c=>c.participants.map(p=>p.id)));
    if(state.graphCase!=='all'||state.graphKind!=='all')relations=relations.filter(r=>participants.has(r.from)||participants.has(r.to));
    if(state.graphRelation!=='all')relations=relations.filter(r=>relationCategory(r)===state.graphRelation);
    relations=relations.filter(r=>state.graphCompare?(relationAtYear(r,state.graphBefore,network)||relationAtYear(r,state.graphAfter,network)):relationInPeriod(r,network));
    relations=relations.filter(r=>validActor(r.from)&&validActor(r.to));
    const comparisonCounts={before:0,after:0,both:0,unknown:0};if(state.graphCompare)relations.forEach(r=>{const group=relationComparison(r,network);if(group in comparisonCounts)comparisonCounts[group]++;});
    const ids=new Set(relations.flatMap(r=>[r.from,r.to]));
    if(state.graphFocus&&validActor(state.graphFocus))ids.add(state.graphFocus);
    if(focusedCaseId!==null)caseById.get(focusedCaseId)?.participants.forEach(p=>ids.add(p.id));
    const allEntities=[...ids].filter(validActor).map(id=>E.get(id));
    const central=allEntities.find(e=>e.id===state.graphFocus)||allEntities.find(e=>e.id===(state.graphMode==='campaigns'?'srpska-napredna-stranka':state.graphMode==='business'?'slobodan-tesic':'aleksandar-vucic'))||allEntities[0];
    const size=Math.min(state.graphPageSize||8,isMobileViewport()?6:8),others=allEntities.filter(e=>e!==central),pages=Math.max(1,Math.ceil(others.length/size)),page=Math.min(state.graphPage,pages-1);
    const entities=central?[central,...others.slice(page*size,(page+1)*size)]:[];const visible=new Set(entities.map(e=>e.id));
    return {allRelations:relations.filter(r=>validActor(r.from)&&validActor(r.to)),relations:relations.filter(r=>visible.has(r.from)&&visible.has(r.to)),entities,totalEntities:allEntities.length,totalRelations:relations.length,page,pages,allEntities,central,pageSize:size,comparisonCounts,caseScopeUnresolved};
  }
  function graphSVG() {
    const {relations,entities}=graphData();if(!entities.length)return empty('Нема веза у овом избору.','Промените врсту односа или центар мреже.');
    const central=entities.find(e=>e.id===state.graphFocus)||entities[0],others=entities.filter(e=>e.id!==central.id),mobile=isMobileViewport(),width=mobile?430:1100,height=mobile?650:720,cx=width/2,cy=height/2;
    const positions=new Map([[central.id,{x:cx,y:cy}]]);others.forEach((e,i)=>{const a=-Math.PI/2+2*Math.PI*i/others.length;positions.set(e.id,{x:cx+(mobile?145:405)*Math.cos(a),y:cy+(mobile?245:245)*Math.sin(a)});});
    const selected=D.relations.find(r=>r.id===state.graphSelection?.edge),ends=new Set(selected?[selected.from,selected.to]:[]),lines=(name,max)=>{const out=[''];for(const word of tr(name).split(' ')){const i=out.length-1;if(out[i].length+word.length>max&&out[i])out.push(word);else out[i]+=(out[i]?' ':'')+word;}return out.slice(0,3).map((line,i)=>i===2&&out.length>3?line+'…':line);};
    return `<svg class="graph-svg power-graph ${selected?'has-edge-selection':''}" viewBox="${cx-width/(2*state.zoom)} ${cy-height/(2*state.zoom)} ${width/state.zoom} ${height/state.zoom}" role="group" aria-label="Мапа јавних односа. Изаберите име или везу."><defs><marker id="power-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="context-stroke"/></marker>${entities.filter(e=>e.image).map(e=>`<clipPath id="power-photo-${e.id}"><circle cx="0" cy="-14" r="${e===central?25:19}"/></clipPath>`).join('')}</defs><ellipse cx="${cx}" cy="${cy}" rx="${mobile?145:405}" ry="245" class="power-orbit"/>${relations.map(r=>{const a=positions.get(r.from),b=positions.get(r.to);if(!a||!b)return '';const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,pairs=relations.filter(x=>x.from===r.from&&x.to===r.to||x.from===r.to&&x.to===r.from),bend=(pairs.indexOf(r)-(pairs.length-1)/2)*30*(r.from<r.to?1:-1),path=`M ${a.x+dx/len*45} ${a.y+dy/len*45} Q ${(a.x+b.x)/2-dy/len*bend} ${(a.y+b.y)/2+dx/len*bend} ${b.x-dx/len*50} ${b.y-dy/len*50}`;return `<g class="power-edge-group"><path d="${path}" class="graph-edge ${r.kind} ${selected?.id===r.id?'selected':''}" data-category="${relationCategory(r)}" data-comparison="${state.graphCompare?relationComparison(r):''}" marker-end="url(#power-arrow)"/><path d="${path}" class="graph-hit" data-edge="${r.id}" role="button" tabindex="0" aria-label="${esc(E.get(r.from)?.name+' / '+r.label+' / '+E.get(r.to)?.name)}"><title>${esc(r.label)} · ${esc(r.period)}</title></path></g>`;}).join('')}${entities.map(e=>{const p=positions.get(e.id),isCenter=e.id===central.id,w=mobile?(isCenter?132:112):(isCenter?198:166),h=mobile?96:108,asset=e.image||e.logo,related=relations.find(r=>r.from===e.id||r.to===e.id),caption=personOutcomes(e.id).some(({c})=>scopedPersonCases(e.id,true).some(item=>item.id===c.id))?'Правноснажна осуда':e.type==='person'?'Особа':kindName(e.type);return `<g class="graph-node power-node ${isCenter?'center':''} ${state.graphSelection?.node===e.id?'selected':''} ${ends.has(e.id)?'edge-end':''}" transform="translate(${p.x},${p.y})" data-node="${e.id}" role="button" tabindex="0" aria-label="${esc(e.name)}"><title>${esc(e.name)} · ${esc(e.role||'')} ${related?'· '+esc(related.period):''}</title><rect class="power-node-card" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="7"/>${asset?`<image href="${esc(asset)}" x="-25" y="-40" width="50" height="50" preserveAspectRatio="xMidYMid meet"/>`:`<circle cy="-18" r="18" class="power-avatar"/><text y="-13" text-anchor="middle" class="power-initials">${esc(initials(e.name))}</text>`}<text text-anchor="middle" class="power-node-name" y="18">${lines(e.name,mobile?17:24).map((line,i)=>`<tspan x="0" dy="${i?14:0}">${esc(line)}</tspan>`).join('')}</text><text y="${h/2+16}" text-anchor="middle" class="power-node-type">${esc(caption)}${related&&relationPeriodUnknown(related)?' · ?':''}</text></g>`;}).join('')}</svg>`;
  }
  function isRegulatorControlInquiry(r){
    return !r.metadata?.relationshipType&&normalize(r.label)==='zahtev za podatke i ispitivanje kontrole';
  }
  function relationCategory(r){
    if(C.has(r.from)||C.has(r.to))return 'case';
    const partyEnd=[r.from,r.to].some(id=>['party','parliamentary_group','electoral_list'].includes(E.get(id)?.type));
    if(['PARTY_MEMBERSHIP','PARLIAMENTARY_GROUP','PARTY_LEADER'].includes(r.metadata?.relationshipType)||(partyEnd&&r.metadata?.relationshipType==='APPOINTMENT'))return 'affiliation';
    if(!r.metadata?.relationshipType&&partyEnd&&/clan|predsedn|osniv|osnova|lider|pripadnost|poslanick|izborn.*list/.test(normalize(r.label)))return 'affiliation';
    const typed={OWNERSHIP:'ownership',BENEFICIAL_OWNERSHIP:'ownership',DECLARED_SECURITIES:'ownership',DECLARED_INCOME:'finance',EXECUTIVE_ROLE:'office',PUBLIC_OFFICE:'office',APPOINTMENT:'office',PARTY_MEMBERSHIP:'office',PARLIAMENTARY_GROUP:'office',FINANCING:'finance',CONTRACT:'finance',REGULATORY_DECISION:'approval',CASE_ROLE:'case',PUBLIC_SUPPORT:'statement'}[r.metadata?.relationshipType];
    if(typed)return typed;
    // A regulator asking about control does not hold ownership or grant approval.
    if(isRegulatorControlInquiry(r))return 'other';
    const text=normalize(r.label);
    if(/odobren|predlozen/.test(text))return 'approval';
    if(/vlasni|kontrol|udeo|udela|maticno|akcij|jedini clan/.test(text))return 'ownership';
    if(/kredit|finans|novac|ugovor|nabav|kupil|proda|pores|donaci|oglas/.test(text))return 'finance';
    if(/izjav|podrz|saopst|komentar|negira|ospor|optuzuje/.test(text))return 'statement';
    if(/zastup|punomoc/.test(text))return 'representation';
    if(/predsed|direktor|savetnik|ministar|funkcioner|clanstvo|stranack|zaposlen|poslanic|poslanik/.test(text))return 'office';
    return 'other';
  }
  function graphRelationList() {
    const relations=graphData().relations;
    if(!relations.length)return '<p>У овом делу мапе нема приказаних веза. Изаберите другу страницу или особу.</p>';
    return `<h2>Шта повезује ове актере?</h2><p>Изаберите однос за период, врсту тврдње и извор.</p><div class="edge-list">${relations.map(r=>`<button type="button" data-edge="${esc(r.id)}"><strong>${esc(E.get(r.from)?.name||r.from)} → ${esc(E.get(r.to)?.name||r.to)}</strong><small>${esc(r.label)}</small><small>${esc(r.period||'Период није утврђен')}${networkRecordedScope(r)?' · '+esc(networkRecordedScope(r)):''}</small></button>`).join('')}</div>`;
  }
  function graphDetails() {
    const selected=state.graphSelection;
    if(selected?.edge){let r;for(const candidate of (Array.isArray(D.relations)?D.relations:[])){if(candidate?.id!==selected.edge)continue;if(r)return '<p role="status">ID изабране везе није једнозначан. Однос и извори нису приказани.</p>';r=candidate;}if(!r)return '';const endpointRows=Array.isArray(D.entities)?D.entities:[],validEndpoint=id=>typeof id==='string'&&!!id.trim()&&endpointRows.filter(actor=>actor?.id===id).length===1&&E.get(id)?.id===id&&!C.has(id);if(!validEndpoint(r.from)||!validEndpoint(r.to))return '<p role="status">Идентитет крајева везе није једнозначно разрешен. Однос и извори нису приказани.</p>';const from=E.get(r.from),to=E.get(r.to);const classes={FACT:'Чињеница по извору',ALLEGATION:'Приписани навод',INFERENCE:'Закључак за проверу',DISPUTED:'Оспорени навод',HYPOTHESIS:'Хипотеза'};return `<div class="eyebrow">${classes[r.claimClass]||'Врста тврдње није утврђена'}</div><h2>${esc(r.label)}</h2>${(state.graphCompare||state.graphYear&&state.graphYear!=='all')&&networkRecordedScope(r)?`<p class="comparison-source-note">${esc(networkRecordedScope(r))}</p>`:''}<div class="power-edge-actors"><a href="${entityRoute(from)}">${esc(from.name)}</a> → <a href="${entityRoute(to)}">${esc(to.name)}</a></div><p class="power-date">${esc(r.period||'Период није утврђен')}${relationPeriodUnknown(r)?'<small>Распон важења није утврђен. Ово није потврда садашњег односа.</small>':''}</p>${r.description!==r.label?`<p>${esc(r.description)}</p>`:''}${pathSourceLinks(r)}<details class="power-evidence"><summary>Порекло и провера</summary><p>${esc(r.evidenceLocator||'Тачан пасус није унет. Проверите наведени извор.')}</p><p>${r.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'Запис чека додатни уреднички преглед.':'Значење односа чита се уз извор и наведени период.'}</p></details><div class="frontier-contribute"><button class="text-link" data-action="contribute" data-kind="ispravka" data-relation="${esc(r.id)}">Пријави грешку на овој вези ${icon('arrow',12)}</button></div>${convictionCards(r.from,true)}`; }
    const id=selected?.node||state.graphFocus;
    const actorMatches=(Array.isArray(D.entities)?D.entities:[]).filter(actor=>actor?.id===id);
    if(id&&(typeof id!=='string'||!id.trim()||actorMatches.length!==1||E.get(id)?.id!==id||C.has(id)))return '<p role="status">Идентитет изабраног актера није једнозначно разрешен. Детаљи нису приказани; то не значи да актер не постоји.</p>';
    const e=E.get(id);if(!e)return '<h2>Изаберите име или линију.</h2><p>Свака веза отвара однос, период и извор.</p>';
    const basics=investigationOverview(id,true)+personAccountability(id,true);return `<div class="power-person-heading">${e.image||e.logo?`<img src="${esc(e.image||e.logo)}" alt="">`:''}<div><div class="eyebrow">${kindName(e.type)}</div><h2>${esc(e.name)}</h2></div></div><p>${esc(e.role||'Улоге су наведене уз појединачне везе.')}</p><a class="text-link" href="${entityRoute(e)}">Отворите досије ${icon('arrow',13)}</a>${contextualRoles(id)}${basics?`<details><summary>Налази и предмети ове особе</summary>${basics}</details>`:''}`;
  }
  function graphPage(focus='') {
    state.graphPageSize=24;
    state.graphFocus=focus;if(E.has(focus))state.graphSelection={node:focus};const scope=focus.startsWith('slucaj-')?C.get(focus.slice(7))?.title:E.get(focus)?.name;
    if(window.DOSIJE_NETWORK_SCENE && location.hash.startsWith('#/mreza')){
      const current=E.get(focus);
      const controls=`<div class="toolbar">${filterButtons('graphMode',[['politics','Политика и институције'],['business','Пословне везе'],['campaigns','Медији и кампање']],state.graphMode)}${scope?'<a href="'+esc(networkDateHref(networkTimeState(),''))+'">Прикажи целу област</a>':''}</div><div class="graph-context network-filters"><div class="net-field net-wide"><label for="graph-focus-query">Пронађи име или организацију</label><input id="graph-focus-query" type="search" placeholder="Унеси најмање два слова"></div><div class="net-field net-wide"><label for="graph-focus">Изабери актера</label><select id="graph-focus"><option value="">Цела изабрана област</option>${current?`<option value="${esc(current.id)}" selected>${esc(current.name)} · ${esc(kindName(current.type))} · ${esc(current.id)}</option>`:''}</select></div><div class="net-field"><label for="graph-relation">Врста односа</label><select id="graph-relation">${[['all','Све везе'],['ownership','Власништво'],['office','Функције'],['finance','Новац'],['case','Предмети'],['statement','Изјаве']].map(([id,label])=>`<option value="${id}" ${state.graphRelation===id?'selected':''}>${label}</option>`).join('')}</select></div><div class="net-field"><label for="graph-depth">Кораци од центра</label><select id="graph-depth"><option value="1" ${(state.graphDepth||1)===1?'selected':''}>Директне везе</option><option value="2" ${state.graphDepth===2?'selected':''}>Још један корак</option></select></div><div class="net-field"><label for="graph-case">Предмет</label><select id="graph-case"><option value="all">Сви предмети</option>${D.cases.map(c=>`<option value="${esc(c.id)}" ${state.graphCase===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></div><button data-action="path">Пронађи пут између двоје</button>${atlasTimeControls()}</div>`;
      return directoryShell('Мрежа јавних односа','Изабери актера и погледај ко је с ким повезан, када и на основу чега.','',window.DOSIJE_NETWORK_SCENE.renderPage({...networkOptions(),controlsHtml:controls,detailHtml:graphDetails()}));
    }
    return pageHeader('АТЛАС ЈАВНИХ ОДНОСА','Моћ је мрежа.','Документоване функције, пословне везе и односи приписани изворима. Период и природа сваке везе остају видљиви.')+`<div class="toolbar">${filterButtons('graphMode',[['politics','Политика и институције'],['business','Пословне везе'],['campaigns','Медији и кампање']],state.graphMode)}${scope?`<span class="scope-badge">Избор: ${esc(scope)} <a href="#/mreza"><u>Прикажи све</u></a></span>`:''}</div><div class="graph-context"><label for="graph-focus">Фокус на субјект</label><select id="graph-focus"><option value="">Цела изабрана област</option>${E.has(focus)?`<option value="${esc(focus)}" selected>${esc(E.get(focus).name)}</option>`:''}</select><span class="tiny">ТАЧАН ОДНОС · ВРЕМЕНСКИ ПЕРИОД · ИЗВОР</span></div><div class="graph-layout"><div class="graph-canvas"><div class="graph-asof">СВАКА ЛИНИЈА ЈЕ ОТВАРАЊЕ ИЗВОРА</div><div id="graph-render">${graphSVG()}</div><div class="graph-controls"><button data-action="zoom-out" aria-label="Умањи граф">${icon('minus',15)}</button><button data-action="zoom-in" aria-label="Увећај граф">${icon('plus',15)}</button><button data-action="zoom-reset" aria-label="Врати размеру">${icon('reset',13)}</button></div></div><aside class="graph-detail" id="graph-detail" aria-live="polite">${graphDetails()}</aside></div><div class="graph-legend"><span><i class="legend-line"></i> Документована улога</span><span><i class="legend-line dashed"></i> Однос према именованом извору</span><span>${icon('info',12)} Близина на графу је распоред за читање, а не мера одговорности.</span></div>`;
  }
  function networkOptions(){const graph=graphData(),depth=state.graphDepth||1;state.graphPage=window.DOSIJE_NETWORK_SCENE.selection(graph,state.graphPage,state.graphFocus,depth).current;const investigationHtml=graph.central&&window.DOSIJE_INVESTIGATION_DIMENSIONS?.renderPanel({actorId:graph.central.id,signals:window.DOSIJE_SIGNALS,entities:E,cases:C,sources:S,year:state.graphYear});return {graph,entities:E,metrics:actorMetrics()?.forActor(graph.central?.id),dataRevision:D.meta?.revision,corpus:window.DOSIJE_CORPUS_CANDIDATES,investigationHtml,selected:state.graphSelection,page:state.graphPage,focus:state.graphFocus,depth,periodUnknown:relationPeriodUnknown,comparison:networkRecordedScope};}
  function enhanceSymbols(root=app){
    root.querySelectorAll('.entity-card').forEach(card=>{const e=E.get(card.getAttribute('href')?.split('/').pop()),eyebrow=card.querySelector('.eyebrow');if(!e||!eyebrow)return;eyebrow.querySelector('svg')?.remove();if(!card.querySelector('img'))eyebrow.insertAdjacentHTML('afterbegin',`<img class="entity-symbol" src="${symbol(e)}" alt="">`);});
  }
  function enhanceGraphControls(){
    if(routeSlice?.light==='network')app.querySelector('.network-filters')?.insertAdjacentHTML('beforebegin','<p class="network-small-note">Приказане су везе уређених записа. Везе једне особе или установе из регистра отвара избор имена. <button type="button" class="button secondary" data-action="whole-network">Учитај и цео регистар функција (велико преузимање)</button></p>');
    const layout=document.querySelector('.graph-layout');if(!layout)return;
    const focusSelect=document.getElementById('graph-focus'),current=E.get(state.graphFocus);
    if(focusSelect){
      focusSelect.insertAdjacentHTML('beforebegin','<label for="graph-focus-query">Пронађи име или организацију</label><input id="graph-focus-query" type="search" placeholder="Унеси најмање два слова">');
      focusSelect.innerHTML='<option value="">Цела изабрана област</option>'+(current?`<option value="${esc(current.id)}" selected>${esc(current.name)} · ${esc(kindName(current.type))} · ${esc(current.id)}</option>`:'');
    }
    layout.insertAdjacentHTML('afterend',`<section class="graph-readable-relations" id="graph-readable-relations" aria-label="Видљиве везе">${graphRelationList()}</section>`);
    document.querySelector('.graph-context').insertAdjacentHTML('beforeend',`${atlasTimeControls()}<label for="graph-relation">Шта пратимо</label><select id="graph-relation">${[['all','Све везе'],['ownership','Власништво'],['office','Функције'],['finance','Новац'],['case','Предмети'],['statement','Изјаве']].map(([id,label])=>`<option value="${id}" ${state.graphRelation===id?'selected':''}>${label}</option>`).join('')}</select>`);
    layout.insertAdjacentHTML('beforebegin',`<p class="power-period-note">? означава да распон важења односа није утврђен. Година објаве извора се не користи као почетак или крај односа.</p><details class="power-advanced"><summary>Још филтера</summary><div class="graph-context"><label for="graph-depth">Кораци од центра</label><select id="graph-depth"><option value="1" ${(state.graphDepth||1)===1?'selected':''}>Директне везе</option><option value="2" ${state.graphDepth===2?'selected':''}>Још један корак</option></select><label for="graph-case">Предмет</label><select id="graph-case"><option value="all">Сви предмети</option>${D.cases.map(c=>`<option value="${c.id}" ${state.graphCase===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select><button class="button secondary" data-action="path">Пронађи пут између двоје</button></div></details>`);
    layout.insertAdjacentHTML('afterend','<div id="graph-pagination" class="graph-history"></div>');refreshGraphPagination();
  }
  function refreshGraphPagination(){const el=document.getElementById('graph-pagination');if(!el)return;const g=graphData();el.innerHTML=`<span class="scope-badge">${g.entities.length} од ${g.totalEntities} чворова · ${g.relations.length} од ${g.totalRelations} веза у овом приказу</span>${g.pages>1?`<button data-action="graph-prev" ${g.page===0?'disabled':''}>${icon('back',12)} Претходни чворови</button><span class="tiny">${g.page+1} / ${g.pages}</span><button data-action="graph-next" ${g.page>=g.pages-1?'disabled':''}>Следећи чворови ${icon('arrow',12)}</button>`:''}`;localize(el);}
  function selectedCases(){
    const detail=document.getElementById('graph-detail'),id=state.graphSelection?.node;if(!detail||!id||detail.querySelector('.person-accountability'))return;
    const candidates=C.has(id)?[C.get(id)]:caseLinks(id);
    const list=state.graphYear==='all'?candidates:candidates.filter(c=>D.relations.some(r=>relationInPeriod(r)&&((r.from===id&&r.to===c.id)||(r.to===id&&r.from===c.id))));if(!list.length)return;
    detail.insertAdjacentHTML('beforeend',`<section class="saved-section"><div class="sidebar-label">ПРЕДМЕТИ И ТАЧНЕ УЛОГЕ</div>${list.map(c=>{const p=c.participants.find(x=>x.id===id),own=personOutcomes(id).find(x=>x.c.id===c.id);return `<a class="graph-case-card" href="#/slucaj/${c.id}"><strong>${esc(c.title)}</strong><small>${esc(p?.role||'Предмет са изворима и хронологијом')}</small>${own?`<span class="power-outcome">Правноснажна осуда овог лица: ${esc(sentenceLabel(own.p))}</span>`:''}<small>Стање у извору: ${date(c.status.asOf)}</small></a>`;}).join('')}</section>`);
  }
  function refreshGraph(){if(document.querySelector('.home-atlas.power-atlas')){refreshAtlasHome();return;}if(document.querySelector('.network-scene')){const options=networkOptions(),render=document.getElementById('graph-render'),detail=document.getElementById('graph-detail');if(render){const active=document.activeElement,focusKey=active&&render.contains(active)&&active.matches?.('[data-edge],[data-node]')?{connection:active.closest?.('.network-graph-connection')?.querySelector('[data-edge]')?.getAttribute('data-edge')??null,mobile:!!active.closest?.('.network-graph-mobile'),desktop:!!active.closest?.('.network-graph-desktop'),tag:active.tagName,edge:active.getAttribute('data-edge'),node:active.getAttribute('data-node'),openTextList:active.matches?.('button[data-edge]')&&active.closest?.('.network-list-fallback')?.open===true}:null;render.innerHTML=window.DOSIJE_NETWORK_SCENE.renderResults(options);localize(render);if(focusKey){const replacement=Array.from(render.querySelectorAll('[data-edge],[data-node]')).filter(el=>(el.closest?.('.network-graph-connection')?.querySelector('[data-edge]')?.getAttribute('data-edge')??null)===focusKey.connection&&!!el.closest?.('.network-graph-mobile')===focusKey.mobile&&!!el.closest?.('.network-graph-desktop')===focusKey.desktop&&el.tagName===focusKey.tag&&el.getAttribute('data-edge')===focusKey.edge&&el.getAttribute('data-node')===focusKey.node&&(!focusKey.openTextList||el.closest?.('.network-list-fallback')));if(replacement.length===1){if(focusKey.openTextList)replacement[0].closest('.network-list-fallback').open=true;replacement[0].focus?.({preventScroll:true});}}}if(detail){detail.innerHTML=graphDetails();localize(detail);}refreshAtlasTime();return;}const render=document.getElementById('graph-render'),detail=document.getElementById('graph-detail'),relations=document.getElementById('graph-readable-relations');if(render){render.innerHTML=graphSVG();enhanceSymbols(render);localize(render);}if(detail){detail.innerHTML=graphDetails();selectedCases();enhanceSymbols();localize(detail);}if(relations){relations.innerHTML=graphRelationList();localize(relations);}refreshGraphPagination();refreshAtlasTime();}
  function enhanceCaseStatus(c){
    const labels={CONVICTED_FINAL:'Правноснажна осуда према наведеном извору.',ACQUITTED_FINAL:'Правноснажно ослобађање према наведеном извору.',DISMISSED:'Окончан или обустављен поступак према извору; основ је наведен посебно.',OVERTURNED:'Пресуда је укинута. Каснији исход проверите у хронологији.',NOT_APPLICABLE:'Изборна документација. Не представља навод о кривичном делу.',UNKNOWN:'Коначни актуелни исход није потврђен у овој бази.',MIXED:'Различити исходи за поједина лица. Погледајте њихове процесне улоге.'};
    const note=document.querySelector('.status-note span'),text=caseOutcomeText(c);if(note)note.innerHTML=text?`<strong>${esc(text)}</strong>`:`<strong>${labels[c.legalOutcome]||labels.UNKNOWN}</strong><br>Опис се односи на наведену одлуку и датум. Проверени извори не потврђују све касније промене.`;
    if(c.legalOutcome==='NOT_APPLICABLE'&&note&&!text)note.innerHTML='<strong>Овај запис прати однос, посао или некривични налаз.</strong><br>Не представља утврђење кривичне одговорности. Врста поступка и значење извора наведени су посебно.';
    const statusBox=document.querySelector('.status-box');
    if(statusBox&&c.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL')statusBox.insertAdjacentHTML('beforebegin',`<div class="local-note">${icon('file',16)}<span><strong>Навод из именованог извора, за додатну проверу.</strong> Запис је прикупљен уз помоћ AI-ја. Наведени статус и опис приписују се извору; потпун преглед оригиналних докумената и каснијих исхода није завршен.</span></div>`);
    const sentences=c.participants.filter(p=>Number.isFinite(p.sentenceMonths));
    if(statusBox&&sentences.length)statusBox.insertAdjacentHTML('afterend',sentences.map(p=>`<div class="sentence-box"><span class="eyebrow">${p.sentenceType==='suspended'?'УСЛОВНА ОСУДА: УТВРЂЕНА КАЗНА':'КАЗНА ПО КОНКРЕТНОЈ ОДЛУЦИ'}</span><strong>${esc(E.get(p.id).name)}: ${Math.floor(p.sentenceMonths/12)?Math.floor(p.sentenceMonths/12)+' год. ':''}${p.sentenceMonths%12?p.sentenceMonths%12+' мес.':''}${p.sentenceType==='suspended'?' условно':''}</strong><p>${esc(p.role)} · ${esc(p.legalStatus||'Статус правноснажности није наведен')}<br>${p.sentenceType==='suspended'?'Условна осуда не значи да је лице упућено на издржавање наведене казне.':'Стварно издржано време и касније промене нису утврђени овим приказом.'}</p>${(p.judgmentSourceIds||[]).map(id=>`<a class="timeline-source" href="${esc(S.get(id).url)}" target="_blank" rel="noopener noreferrer">${esc(S.get(id).publisher)} ${icon('external',10)}</a>`).join(' ')}</div>`).join(''));
  }
  function localizeSentenceBoxes(c) {
    const labels={CONVICTED_FINAL:'Правноснажна осуда',ACQUITTED_FINAL:'Правноснажно ослобађање',OVERTURNED:'Укинута пресуда',NOT_APPLICABLE:'Није кривични поступак',acquitted_final:'Правноснажно ослобађање',no_merits_acquittal_established:'Ослобађање по суштини није утврђено'};
    const people=c.participants.filter(p=>Number.isFinite(p.sentenceMonths));
    document.querySelectorAll('.sentence-box').forEach((box,i)=>{const p=people[i];if(!p)return;const home=p.sentenceType==='home_confinement';if(home){box.querySelector('.eyebrow').textContent='КУЋНО ИЗВРШЕЊЕ КАЗНЕ ЗАТВОРА';box.querySelector('strong').textContent=E.get(p.id).name+': '+p.sentenceMonths+' месеци кућног затвора';}else if(p.sentenceType==='custodial'){box.querySelector('.eyebrow').textContent='КАЗНА ЗАТВОРА ПО ПРЕСУДИ';box.querySelector('strong').textContent=E.get(p.id).name+': '+sentenceLabel(p);}box.querySelector('p').textContent=p.role+' · '+(labels[p.legalStatus]||p.legalStatus||'Правноснажност није наведена')+'. '+(p.sentenceType==='suspended'?'Условна осуда не значи упућивање на издржавање наведене казне.':home?'Казна затвора се извршава у стану; то није притвор током поступка. Стварно издржано време није утврђено овим приказом.':'Стварно издржано време и касније промене нису утврђени овим приказом.');});
  }
  function analytics() {
    const counts=new Map();D.cases.forEach(c=>counts.set(c.status.kind,(counts.get(c.status.kind)||0)+1));const labels={investigation:'Истраге и суђења',reporting:'Новинарска истраживања',finding:'Институционални налази',sanction:'Санкционе одлуке',judgment:'Пресуде',acquittal:'Ослобађајући исходи',overturned:'Укинуте одлуке',electoral:'Изборна документа'};
    return `<div class="summary-charts"><section><div class="sidebar-label">ВРСТА УКЉУЧЕНОГ САЗНАЊА</div>${[...counts].map(([kind,count])=>`<div class="chart-row"><span>${labels[kind]||kind}</span><div><i style="width:${count/D.cases.length*100}%"></i></div><strong>${count}</strong></div>`).join('')}</section><section><div class="sidebar-label">ПОКРИВЕНОСТ ОВОГ ИЗБОРА</div><p class="body-copy">${D.cases.length} предмета. ${D.entities.filter(e=>e.type==='person').length} особа. ${D.relations.length} веза.</p><p class="scope-badge">Број уноса показује обим базе. Не мери учесталост криминала, кривицу или потпуност обраде Србије.</p></section></div>`;
  }
  function allRecordsPage(){return pageHeader('ЈЕДИНСТВЕНИ РЕГИСТАР','Све на једном месту.','Људи, компаније, институције и предмети у истој претрази. Графикони описују само унети избор.')+analytics()+`<div class="toolbar">${directorySearch('Претражи цео регистар')}</div><div id="directory-results">${unifiedResults()}</div>`;}
  function unifiedResults(){const q=normalizeSearch(state.query);const items=[...D.entities.filter(e=>!q||normalizeSearch(e.name+' '+e.role).includes(q)).map(e=>({title:e.name,description:e.role,type:kindName(e.type),url:entityRoute(e)})),...D.cases.filter(c=>!q||normalizeSearch(c.title+' '+c.subtitle).includes(q)).map(c=>({title:c.title,description:c.subtitle,type:'Предмет / '+c.status.label,url:'#/slucaj/'+c.id}))];const shown=directorySlice(items);return `<div class="results-count">${items.length} записа у избору</div>${shown.map(e=>`<a class="search-result" href="${e.url}"><span class="result-icon">${icon('file',17)}</span><div><small>${esc(e.type)}</small><strong>${esc(e.title)}</strong><small>${esc(e.description)}</small></div></a>`).join('')||empty('Нема резултата.','Покушајте са другим именом или појмом.')}${directoryPagination(items.length)}`;}
  // Ново у издању: кратак преглед нових трагова Лупе по алату. Чита само сажетак lupa-summary/all.json,
  // једном и тек на овој страни; ако сажетка нема (издање без Лупе), одељак се не приказује.
  let editionLupaState=null;
  function editionLupaHTML(summary){
    if(!summary||typeof summary!=='object'||!Array.isArray(summary.tools))return '';
    const amount=value=>Number.isSafeInteger(value)&&value>0?value:0,n=value=>value.toLocaleString('sr-RS'),seen=new Set(),rows=[];
    summary.tools.forEach((tool,index)=>{
      if(!tool||typeof tool!=='object')return;
      const id=tool.id,title=typeof tool.title==='string'?tool.title.trim():'';
      if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]*$/.test(id)||seen.has(id)||!title)return;
      seen.add(id);
      const fresh=Array.isArray(tool.fresh)?new Set(tool.fresh.filter(x=>typeof x==='string'&&x)).size:amount(tool.fresh);
      const counts=tool.counts&&typeof tool.counts==='object'&&!Array.isArray(tool.counts)?tool.counts:{};
      const total=Object.values(counts).reduce((sum,value)=>sum+amount(value),0);
      rows.push({id,title,fresh,total,index});
    });
    const overview='<p><a class="text-link" href="lupa.html">Преглед свих алата Лупе</a></p>';
    const fresh=rows.filter(row=>row.fresh).sort((a,b)=>b.fresh-a.fresh||a.index-b.index);
    const head='<section class="prose edition-lupa" data-edition-lupa aria-labelledby="edition-lupa-title"><h2 id="edition-lupa-title">Нови трагови Лупе</h2>';
    if(!fresh.length)return head+'<p>Лупа нема нових трагова у овом издању.</p>'+overview+'</section>';
    const items=fresh.map(row=>`<li><a href="${esc('lupa.html#alat='+encodeURIComponent(row.id))}">${esc(row.title)}</a>: ${n(row.fresh)} ${plural(row.fresh,['нов траг','нова трага','нових трагова'])}${row.total>=row.fresh?`, од укупно ${n(row.total)}`:''}.</li>`).join('');
    const quiet=rows.length-fresh.length;
    return head+`<ul>${items}</ul>`+(quiet?`<p>Без нових трагова: ${n(quiet)} ${plural(quiet,['алат','алата','алата'])}.</p>`:'')+
      '<p>Траг је питање за проверу, а не доказ.</p>'+overview+'</section>';
  }
  function editionLupaSection(){
    if(editionLupaState&&editionLupaState.status==='ready')return editionLupaHTML(editionLupaState.summary);
    if(editionLupaState)return editionLupaState.status==='loading'?'<span data-edition-lupa-slot hidden></span>':'';
    editionLupaState={status:'loading'};
    fetch('lupa-summary/all.json',{credentials:'same-origin'}).then(r=>r.ok?r.json():null)
      .then(summary=>{editionLupaState=summary&&typeof summary==='object'?{status:'ready',summary}:{status:'missing'};},()=>{editionLupaState={status:'missing'};})
      .then(refreshEditionLupa);
    return '<span data-edition-lupa-slot hidden></span>';
  }
  function refreshEditionLupa(){
    document.querySelectorAll('[data-edition-lupa-slot]').forEach(slot=>{const html=editionLupaState?.status==='ready'?editionLupaHTML(editionLupaState.summary):'';const host=slot.parentElement;if(html)slot.insertAdjacentHTML('afterend',html);slot.remove();if(html&&host)localize(host);});
  }
  const editionCaseArchiveSupported=id=>archiveEnabled()&&
    (document.querySelector('meta[name="dosije-archive-case-ids"]')?.content||'').split(' ').includes(id);
  let editionUpdate={status:'idle'};
  function editionUpdatePage(id){
    const api=window.DOSIJE_EDITION_DELTA;
    if(api&&editionUpdate.status==='idle'){
      editionUpdate={status:'loading'};
      fetch('edition-delta.json').then(response=>{
        if(response.status===404)return null;
        if(!response.ok)throw Error('Edition delta request failed');
        return response.json();
      }).then(value=>{
        editionUpdate=value?{status:'ready',data:api.validate(value)}:{status:'empty'};
      }).catch(()=>{editionUpdate={status:'error'};}).finally(()=>{
        if(/^#\/?novo(?:[?/]|$)/.test(location.hash))render(false);
      });
    }
    const ready=editionUpdate.status==='ready';
    const follow=id==='praceni';
    const params=new URLSearchParams(location.hash.split('?')[1]||'');
    const editionId=params.get('edition')||'';
    const editionQuery=editionId?'?edition='+encodeURIComponent(editionId):'';
    const feed=ready&&editionUpdate.data.editions.length?'<a class="button secondary" href="feed.xml">Атом канал</a>':'';
    const actions='<a class="button secondary" href="#/arhiva">Архива</a> '+feed+
      (follow?' <a class="button secondary" href="#/novo'+editionQuery+'">Редослед издања</a>':' <a class="button secondary" href="#/novo/praceni'+editionQuery+'">Праћено прво</a>');
    const header=pageHeader('ИЗДАЊА / АРХИВА','Ново у издању.','Нови записи и налази од претходног издања; без текста чланака.',actions);
    if(!ready){
      const message=!api||editionUpdate.status==='error'?'Издање није учитано. Освежите страницу.':
        editionUpdate.status==='empty'?'Ово издање још нема доступан преглед промена.':'Учитава се преглед издања…';
      return header+'<p role="status">'+message+'</p>'+(editionId?'':editionLupaSection());
    }
    // Нови трагови Лупе важе само за текуће издање; старије издање из списка их не приказује.
    const latest=typeof api.sortEditions==='function'?api.sortEditions(editionUpdate.data.editions)[0]?.id:'';
    return header+api.render(editionUpdate.data,{
      cases:new Map(D.cases.map(row=>[row.id,row.title])),
      actors:new Map(D.entities.map(row=>[row.id,row.name])),
      followed:follow?workspace.saved:[],editionId,caseFilterSupported:editionCaseArchiveSupported
    })+(!editionId||editionId===latest?editionLupaSection():'');
  }

  function workspacePage() {
    const cases=workspace.saved.filter(id=>C.has(id)).map(id=>C.get(id)),people=workspace.saved.filter(id=>E.get(id)?.type==='person').map(id=>E.get(id)),subjects=workspace.saved.filter(id=>!C.has(id)&&E.has(id)&&E.get(id).type!=='person').map(id=>E.get(id)),inbox=window.DOSIJE_INBOX?.items||[];
    return pageHeader('ЛИЧНА АРХИВА / У ОВОМ ПРЕГЛЕДАЧУ','Мој радни сто.','Сачувајте досијее, додајте документе и бележите питања за следећу проверу.',`<button class="button" data-action="add">${icon('plus',14)} Додај извор</button>`)+`<div class="local-note">${icon('info',17)}<span>${storageAvailable?'Белешке се чувају у овом прегледачу.':'Чување у прегледачу није доступно; извезите податке пре затварања.'} Извезите резервну копију да их пренесете. Унети извор остаје нацрт за проверу.</span></div><div class="section-actions"><button class="button secondary" data-action="export">${icon('download',14)} Извези радни сто</button><label class="button secondary import-label">${icon('file',14)} Увези копију<input type="file" id="import-workspace" accept="application/json,.json"></label><a class="button secondary" href="#/registar">${icon('people',14)} Јединствени регистар</a></div>${followNewsHTML()}${itemFeedHelpHTML()}<section class="saved-section"><div class="section-heading"><h2>Предмети које пратим.</h2><span class="tiny">${cases.length} САЧУВАНИХ</span></div>${cases.length?`<div class="cases-list">${cases.map(caseRow).join('')}</div>`:empty('Који случај желите да испратите?','Отворите досије и изаберите „Прати случај“.',`<a class="button secondary" href="#/slucajevi">Истражи случајеве ${icon('arrow',14)}</a>`)}</section>${people.length?`<section class="saved-section"><h2>Сачуване особе.</h2><div class="people-grid">${people.map(personCard).join('')}</div></section>`:''}${subjects.length?`<section class="saved-section"><h2>Праћене организације и институције.</h2><ul class="follow-subjects">${subjects.map(e=>`<li><a href="${entityRoute(e)}">${esc(e.name)}</a> <span class="tiny">${esc(kindName(e.type))}</span> ${followButton(e.id,true)}</li>`).join('')}</ul></section>`:''}<section class="saved-section"><div class="section-heading"><h2>Моји извори за проверу.</h2><span class="tiny">${workspace.drafts.length} НАЦРТА</span></div>${workspace.drafts.length?workspace.drafts.slice().reverse().map(d=>`<article class="draft-card"><span class="badge draft">За проверу</span><h3><a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener noreferrer">${esc(d.title)} ${icon('external',14)}</a></h3><p>${esc(d.note)}</p><div class="draft-footer"><span>${esc(d.publisher)}</span><span>Објављено: ${date(d.publishedAt)}</span>${d.eventDate?`<span>Догађај: ${date(d.eventDate)}</span>`:''}${d.caseId&&C.has(d.caseId)?`<a href="#/slucaj/${d.caseId}"><u>${esc(C.get(d.caseId).title)}</u></a>`:''}<button class="draft-delete" data-action="delete-draft" data-id="${esc(d.id)}">Уклони белешку</button></div></article>`).join(''):empty('Овде почиње следећи траг.','Додајте линк, датум, аутора и шта треба проверити.')}</section><section class="saved-section"><div class="section-heading"><h2>Пристигло из јавних извора.</h2><span class="tiny">${inbox.length} ЛИНКОВА</span></div><p class="scope-badge">Метаподаци из јавних RSS фидова. Наслови су тврдње редакција и остају за проверу. Прикупљено: ${esc(window.DOSIJE_INBOX?.collectedAt?date(window.DOSIJE_INBOX.collectedAt.slice(0,10)):'није покренуто')}.</p><div class="cases-list">${inbox.slice(0,40).map((item,i)=>`<article class="source-card"><div class="source-icon">${icon('globe',16)}</div><div><h3><a href="${esc(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">${esc(item.title)} ${icon('external',11)}</a></h3><p>${esc(item.publisher)} · ${esc(item.publishedAt||'датум није наведен')} · За проверу</p><button class="text-link" data-action="inbox-draft" data-id="${i}">Додај белешку ${icon('plus',12)}</button></div></article>`).join('')||empty('Нема прикупљених линкова.','Колектор се покреће командом npm run collect.')}</div></section>`;
  }
  let datasetsState={status:'idle'};
  function datasetsPage(){
    // Podaci: the edition's public metadata datasets (podaci/izdanje.json), for download and citation.
    const api=window.DOSIJE_DATASETS_VIEW;
    if(api&&datasetsState.status==='idle'){
      datasetsState={status:'loading'};
      fetch('podaci/izdanje.json').then(r=>{if(r.status===404)return null;if(!r.ok)throw Error('manifest');return r.json();})
        .then(v=>{datasetsState=v?{status:'ready',data:api.validate(v)}:{status:'empty'};})
        .catch(()=>{datasetsState={status:'error'};})
        .finally(()=>{if(/^#\/?podaci(?:[?/]|$)/.test(location.hash))render(false);});
    }
    const header=pageHeader('ПОДАЦИ / ЗА ИСТРАЖИВАЧЕ','Подаци издања.','Предмети, тачке у предметима, учесници, везе са извором, сигнали и извори као фајлови за преузимање, са шемом, хешевима и предлогом цитата.');
    const site=document.querySelector('link[rel="canonical"]')?.href?.replace(/[#?].*$/,'').replace(/[^/]*$/,'')||location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,'');
    const date=document.querySelector('meta[name="dosije-edition-date"]')?.content||'';
    if(datasetsState.status==='ready')return header+api.render(datasetsState.data,site,date);
    if(datasetsState.status==='empty')return header+'<p role="status">Ово издање нема манифест података. Подаци се објављују од следећег издања.</p>';
    if(datasetsState.status==='error')return header+'<p role="status">Манифест података није могао да се учита или није исправан. Покушајте поново касније.</p>';
    return header+'<p role="status">Учитавам манифест података…</p>';
  }
  function methodology() {
    const sections=[
      ['Шта је Досије.','Повезујемо јавне улоге, предмете и изворе без почетне временске границе. Покривеност је делимична и расте провером нових трагова. Присуство особе у бази не значи да је оптужена или осуђена.'],
      ['Тврдња има аутора. Одговор има место.','Уз навод стоје извор, датум и својство особе. Новинарски налаз приписујемо редакцији, процесни навод тужилаштву, а одлуку суду. Укључени одговори и демантији приказују се уз наводе. Преноси истог текста представљају једно изворно сазнање.'],
      ['Налаз, санкција и пресуда имају своје значење.','Налаз ревизора или заштитника грађана описује његово утврђење. Санкција је одлука надлежног органа у одређеном режиму. Истрага, оптужница, првостепена осуда, правноснажна осуда, ослобађање и укидање одлуке чувају засебне статусе. Казна се приказује за одређено лице и конкретну одлуку, уз податак о правноснажности када је потврђен.'],
      ['Различити датуми одговарају на различита питања.','Датум догађаја, датум документа, датум објављивања и датум провере нису заменљиви. Месец на корицама није тачан дан, а датум у списку издавача није аутоматски потврђен датум објаве. Ако се ознаке разликују, разлика остаје видљива. Читање старог документа данас не потврђује данашње стање.'],
      ['Изворе процењујемо по тврдњи.','Бележимо ко објављује, да ли је текст оригиналан и на ком документу почива. Власништво медија је посебан, датиран однос. Ни власништво ни репутација сами не решавају истинитост сваке појединачне тврдње.'],
      ['Шта линија на графу значи.','Свака линија има опис, временски период и извор. Функција, радни однос, власништво, навод истраживања и процесна улога имају различита значења. Заједнички помен у чланку није довољан за везу. Близина на цртежу служи читљивости.'],
      ['Исправке и непознанице.','Када каснији исход није утврђен, приказујемо „није потврђен у овој бази“. Новији доказ може да промени статус, а претходни догађај остаје у хронологији. Исправку можете припремити на уређају и по жељи јавно објавити на GitHub-у. За поверљиве захтеве о подацима користите контакт из правне напомене.'],
      ['Ко се помиње заједно.','Механички прегледамо прикупљене чланке и бројимо колико често се два имена из базе јављају у истом чланку и у истој реченици. Пар приказујемо тек ако се понавља у најмање три чланка и бар три пута чешће него што би се очекивало случајно. Изостављамо имена која деле два записа, опште називе установа и особе по којима се зове нека установа. Јачина сигнала говори о учесталости, не о природи односа: исти чланци могу да помињу сараднике, супарнике или стране у истом поступку. Сигнал није веза на графу и не значи да је веза утврђена.'],
      ['Обрада нових извора.','Колектор преузима јавне наслове, датуме и линкове. Нови материјал остаје у пријемном сандучету за проверу. Колектор не одређује кривицу, не спаја идентитете само по имену и не мења судски статус без прегледа.'],
      ['Подаци релевантни за јавност.','Правила пројекта захтевају документован јавни интерес и искључују приватне контакте, кућне адресе, идентификационе бројеве и податке о деци. Извоз је делимично прегледан, па се не може гарантовати да су сви записи у складу са тим правилима. Пријавите могућу грешку преко контакта у правној напомени.']
    ];
    return pageHeader('О ПРОЈЕКТУ / МЕТОДОЛОГИЈА','Памћење тражи прецизност.','Исти критеријуми за све власти, странке, привреднике и јавне актере.')+`<div class="prose"><p><a href="#/podaci">Подаци издања за преузимање, са шемом и хешевима →</a></p><p><a href="https://github.com/Vuk97/dosije/tree/main/docs/metod" target="_blank" rel="noopener">Како се рачуна свака мера и сигнал: дефиниција, улаз, провера, познате грешке и шта мера не значи →</a></p>${sections.map(([h,p])=>`<h2>${h}</h2><p>${p}</p>`).join('')}<h2>Од предмета до изворног документа.</h2><ol><li>Отворите <a href="#/slucajevi">предмет</a>, па изворе наведене уз њега. Тај избор није списак свих могућих доказа.</li><li>У <a href="#/izvori">библиотеци извора</a> претражите наслов, издавача, ID или URL. Претрага обухвата и одобрене библиографске наслове и ознаке ревизорских докумената, као и ауторе у одобреним новинарским библиографским записима. Не претражује цео текст извора.</li><li>Отворите запис извора. Библиографија идентификује документ. Засебно означени прегледани делови наводе шта је проверено и где. Линк не значи да је документ у целости прегледан.</li><li>Прочитајте улогу сваког датума и ограничења приказа. Неутврђен исход није доказ да поступак траје.</li></ol><a class="text-link" href="#/registar">Отвори јединствени регистар ${icon('arrow',15)}</a></div>`;
  }
  function aboutProject() {
    const sections=[
      ['Мисија.','Досије је истраживачки сајт који прати моћ у Србији кроз године. Откривамо и повезујемо документоване трагове криминала, корупције и злоупотребе власти и показујемо ко с ким ради: људи, фирме, јавна тела, уговори и новац. Догађаје из различитих година везујемо за актере који су у њима учествовали, да се види оно што појединачна вест не показује.'],
      ['Од читања до поступка.','Запис вреди онолико колико неко може да уради с њим. Зато Досије не стаје на страници: на питање постављено обичним речима одговара из записа и показује на чему одговор почива, изабране људе, фирме и предмете спаја у једну хронологију која се дели, штампа и уграђује на друге сајтове, а оно што не знамо претвара у захтев за приступ информацијама који свако може да поднесе органу.'],
      ['Зашто корпус стално расте.','Вест, одлука органа, ревизорски налаз, судски запис и упис у јавни регистар су појединачни трагови. Сами се лако забораве. Сабрани, датирани и повезани постају доказни материјал који свако може да провери. Што је већи корпус јавног извештавања и званичних записа, јасније се виде обрасци: исти људи у различитим пословима, исти механизам у различитим предметима, исти орган који не поступа. Сврха је да се умножи истраживачка снага новинара, истраживача и грађана.'],
      ['Како повезујемо догађаје кроз године.','Када се нешто догоди, питамо ко је тада био на функцији, ко је с ким тада радио, ко је добио посао или новац и шта је претходило. Хронологија актера, везе кроз време и обрасци преко предмета показују догађај у контексту година, а не као усамљену вест. Подударност у времену је питање за истрагу, не закључак.'],
      ['Свака тврдња има јавни извор са датумом.','Уз сваки запис стоје јавни извор са адресом, датум извора и датум догађаја. Без извора нема записа. Из новинских текстова објављујемо само наслов, медиј, датум и линк ка оригиналу.'],
      ['Сваки налаз има ниво поузданости.','Налаз носи једну од четири ознаке: чињеница према извору, навод (тврдња коју неко износи, приписана њему), сигнал (траг који је издвојило правило или машинска обрада и који тек треба проверити) и непознато (нема поузданог податка).'],
      ['Кривица само уз суд или веродостојан извештај.','Да је неко починио кривично дело пишемо само када то каже судски запис или веродостојно објављено новинарско истраживање, и тада увек наводимо коме тврдња припада: „према пресуди…“, „према N1…“. Хапшење, истрага и оптужница нису кривица. Првостепена пресуда није правоснажна.'],
      ['Веза на графу није доказ.','Линија између два актера значи да постоји документован однос или заједнички запис, са описом, периодом и извором. Не значи да је било ко учинио нешто незаконито. Заједнички помен у чланку, близина на цртежу и број веза нису мера кривице ни утицаја. Празнина у бази не значи да се нешто није догодило.'],
      ['Исти критеријуми за све.','Иста правила важе за све власти, странке, привреднике и јавне актере. О приватним лицима бележимо најмање што је нужно. Кућне адресе, приватни контакти, идентификациони бројеви и подаци о деци не улазе у базу.'],
      ['Исправке и право на одговор.','Свако о коме пишемо може да затражи исправку, деманти или допуну исхода. Укључени одговор приказује се уз навод на који се односи. Јавну исправку предложите на GitHub-у, а приватно пишите власнику преко контакта из правне напомене. Пријава се прегледа и не мења запис аутоматски.']
    ];
    const questions=[
      'Која кривична дела, корупција и злоупотребе власти су документовани, и где је поступак стао?',
      'Ко је с ким радио: који људи, фирме и јавна тела, и преко ког уговора, функције или посла?',
      'Ко је био на функцији када се то догодило, и ко га је поставио?',
      'Куда је ишао јавни новац: набавке, уговори, ревизија и имовина функционера?',
      'Шта су институције урадиле, а шта нису: истрага, оптужница, пресуда или ништа?',
      'Шта се понавља у различитим предметима: исти актери, исти механизам, исти орган који не поступа?',
      'Како се догађаји из различитих година повезују са истим актерима?',
      'Шта је ново од прошлог издања, и шта још не знамо?'
    ];
    const tools=[
      ...actionTools.map(tool=>[...tool,true]),
      ['#/pretraga','Претрага','име, фирма, предмет или година у целој бази',true],
      ['#/mreza','Мрежа веза','ко је с ким повезан, којом врстом везе и на основу ког извора',true],
      ['#/veze-kroz-vreme','Везе кроз време','везе једног актера година по година и најкраћи пут између два актера у изабраној години',tiesTimelineEnabled()],
      ['#/uporedi','Упоредни преглед','два профила један поред другог: функције, периоди који се преклапају и заједнички предмети',profileBriefEnabled()],
      ['#/obrasci','Обрасци','исти актери у више предмета, догађаји током функције и исте фирме уз више јавних тела',patternsEnabled()],
      ['#/zakljucci','Закључци из доказа','налази које документована правила изводе из датираних записа предмета',conclusionsEnabled()],
      ['#/praznine','Празнине и противречности','где хронологија ћути, који предмети су застали и који се записи међусобно не слажу',gapsEnabled()],
      ['#/rokovi','Најаве и рокови','шта су функционери и јавна тела најавили и шта су извори касније забележили',promisesEnabled()],
      ['lupa.html','Лупа','питања која би поставио истраживач, са одговором из јавних записа и нивоом поузданости','optional'],
      ['#/arhiva','Архива чланака','наслов, медиј, датум и линк ка оригиналу за јавни избор из корпуса',archiveEnabled()],
      ['#/hronologija','Хронологија','догађаји и њихови извори кроз време',true],
      ['#/novo','Ново у издању','шта се променило од прошлог издања, уз Атом канал за читач вести',true],
      ['#/radni-sto','Праћење и „Шта је ново“','пратите предмет или актера и видите нове записе при следећој посети; поједини записи имају и свој Атом канал',true]
    ].filter(tool=>tool[3]);
    const toolList=tools.map(([href,name,text,on])=>`<li${on==='optional'?` hidden data-optional-page="${esc(href)}"`:''}><a href="${esc(href)}">${name}</a> <span class="tiny">${esc(href)}</span>: ${text}.</li>`).join('');
    const [mission,why,link,...limits]=sections;
    const prose=(list,tag='h2')=>list.map(([h,p])=>`<${tag}>${h}</${tag}><p>${p}</p>`).join('');
    return directoryShell('О пројекту','Истраживачки сајт о моћи у Србији: документовани трагови криминала, корупције и злоупотребе власти, ко с ким ради и како се догађаји кроз године повезују са актерима.','<a href="#/metodologija">Методологија</a> · <a href="#/pravno">Правна напомена</a>',`<div class="prose">${prose([mission,why,link])}<h2>Осам питања на која Досије одговара.</h2><ol>${questions.map(q=>`<li>${q}</li>`).join('')}</ol><h2>Алати за истраживање.</h2><ul>${toolList}</ul><h2>Метод и границе.</h2>${prose(limits,'h3')}<p><a href="https://github.com/Vuk97/dosije/issues/new?template=ispravka.md" target="_blank" rel="noopener noreferrer">Предложи јавну исправку ${icon('external',13)}</a> · <a href="#/pravno">Приватни контакт у правној напомени</a> · <a href="#/metodologija">Цела методологија</a></p></div>`);
  }
  function legalNotice() {
    const sections=[
      ['Сврха и обухват.','Досије повезује расуте изворе и податке о питањима од јавног интереса. Извоз је делимично обрађен и садржи записе који чекају преглед. Јавна доступност податка сама по себи не дозвољава сваки начин обраде или поновне објаве.'],
      ['Наводи и исходи.','Разликујемо податак из извора, приписани навод, закључак, хипотезу, оспорену тврдњу и исход поступка. Оптужба није пресуда. Присуство у графу не доказује кривицу, идентитет, контролу или одговорност. Демант, исправка, ослобађајућа одлука и каснији исход важни су за контекст. Непознат исход не значи да исход не постоји.'],
      ['Приватност.','Правила пројекта искључују приватне адресе, контакте, личне идентификационе бројеве, податке о деци и нерелевантне породичне податке. Приватне особе захтевају документовану релевантност за јавни предмет. Име или фотографија сами не потврђују идентитет. Сврха, тачност, обим и правни основ обраде зависе од конкретног случаја.'],
      ['Обавештење о обради.','Подаци могу обухватити имена, јавне функције, везе и податке из јавних пријава и извора. Користе се за истраживање јавне одговорности, проверу и исправке. Јавна доступност не значи неограничену дозволу за обраду. Правни основ, рокове чувања, примаоце и евентуалне преносе потребно је посебно утврдити и правно прегледати. Име и додатна адреса руковаоца још нису наведени.'],
      ['Права на податке.','Лице може затражити информације, приступ, исправку, допуну, брисање или ограничење обраде, као и поднети приговор у складу са законом. За захтеве користите приватни контакт власника наведен испод. Можете се обратити и Поверенику за информације од јавног значаја и заштиту података о личности.'],
      ['Хостинг и спољне услуге.','Пружалац хостинга и спољне услуге могу обрађивати техничке податке посете, укључујући IP адресу. Детаљи логова, рокови чувања и места обраде нису потврђени. GitHub и X примењују сопствене услове и правила приватности.'],
      ['Алгоритми и истраживање.','Алгоритми, језички модели и сарадници могу да предложе питање или траг. Модел може погрешити или произвести непоткрепљену тврдњу; његова употреба не доказује непристрасност. Резултат није сам по себи доказ или одлука. За озбиљне тврдње потребни су провера извора и идентитета, разматрање супротних доказа и уредничка одлука.'],
      ['Прилози.','Нацрт се припрема на уређају. Сачувана белешка остаје у локалном складишту прегледача. GitHub issue је јаван. Нови образац се отвара празан, а садржај се преноси када га сами налепите и објавите. Не објављујте приватне податке или поверљиве документе.'],
      ['Извори и лиценце.','Линк до извора не преноси ауторска права. Код пројекта је под MIT лиценцом, а сопствени извози под CC BY 4.0, уз наведене изузетке. Права на чланке, фотографије, документе и друге скупове проверавају се засебно. Интерне границе цитата нису законска дозвола.'],
      ['Исправке и права.','Можете предложити исправку, демант или каснији исход. Пријава не мења запис аутоматски. Права која вам припадају по применљивом праву нису ограничена овим упутством. Јавни GitHub issue није погодан за поверљиве податке.'],
      ['Безбедносни пропусти.','Приватна GitHub пријава рањивости намењена је безбедносним проблемима и захтева GitHub налог. Не представља канал за све захтеве о садржају или личним подацима.']
    ];
    return pageHeader('ПРАВНА НАПОМЕНА','Јавно, са извором, проверљиво.','Ова страница није правни савет. Услови употребе и обраде зависе од појединачног случаја.')+`<div class="prose">${sections.map(([h,p])=>`<h2>${h}</h2><p>${p}</p>`).join('')}<p>За приватну поруку власнику користите <a href="https://x.com/v4rvl" target="_blank" rel="noopener noreferrer">X налог @v4rvl</a>. X је услуга треће стране и није гарантовано безбедан канал за осетљиве документе; не шаљите их тим путем. Јавне објаве су видљиве свима.</p><p><a href="https://poverenik.rs/zastita-podataka/kako-da-ostvarite-svoja-prava/" target="_blank" rel="noopener noreferrer">Права и обраћање Поверенику</a></p><a class="text-link" href="https://github.com/Vuk97/dosije/issues/new?template=ispravka.md" target="_blank" rel="noopener noreferrer">Предложи јавну исправку ${icon('external',15)}</a><br><a class="text-link" href="https://github.com/Vuk97/dosije/security/advisories/new" target="_blank" rel="noopener noreferrer">Приватно пријави безбедносни пропуст ${icon('external',15)}</a><br><a class="text-link" href="https://github.com/Vuk97/dosije/blob/main/LEGAL.md" target="_blank" rel="noopener noreferrer">Прочитај правну напомену ${icon('external',15)}</a></div>`;
  }
  function creditsPage(){return pageHeader('ВИЗУЕЛНА АРХИВА','Фотографије и порекло.','Фотографије су у интерфејсу исечене и приказане у сивим тоновима. Оригинали и лиценце су на повезаним страницама.')+`<div class="prose">${D.credits.map(c=>`<article class="source-card"><div class="source-icon">${icon('file',16)}</div><div><h3><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.title)} ${icon('external',11)}</a></h3><p>${esc(c.author)}</p><p><a href="${esc(c.licenseUrl)}" target="_blank" rel="noopener noreferrer"><u>${esc(c.license)}</u></a> · Wikimedia Commons</p></div></article>`).join('')}<h2>Додатне фотографије и знакови.</h2>${(D.assetCredits||[]).map(c=>`<article class="source-card"><img class="entity-symbol" src="${esc(c.file)}" alt="" loading="lazy"><div><h3>${esc(E.get(c.entityId)?.name||c.entityName)}</h3><a href="${esc(safeUrl(c.sourcePageUrl||c.sourceUrl))}" target="_blank" rel="noopener noreferrer">Страница извора</a><p>${esc(c.author||'Аутор није наведен')} · ${esc(c.license==='UNKNOWN'?'Права коришћења нису утврђена':c.license)}${c.licenseUrl?` · <a href="${esc(safeUrl(c.licenseUrl))}" target="_blank" rel="noopener noreferrer">Лиценца</a>`:''}</p></div></article>`).join('')}<h2>Типографија.</h2><p>Source Serif 4 и Manrope, локалне копије преко Google Fonts. SIL Open Font License.</p></div>`;}
  let corpusWorkbenchMount=null;
  function corpusWorkbenchState(){
    const params=new URLSearchParams(location.hash.split('?')[1]||'');
    const allowed=new Set(['view','q','status','links','host','page','documentId','entityId','caseId','questionId','compareLeft','compareRight','workspaceSection','presentation']);
    if([...params.keys()].some(k=>!allowed.has(k)||params.getAll(k).length!==1))return {q:'x'.repeat(513)};
    return Object.fromEntries([...params].filter(([k])=>k!=='view'));
  }
  function mountCorpusWorkbench(){
    corpusWorkbenchMount?.destroy();corpusWorkbenchMount=null;
    const target=document.getElementById('corpus-workbench');if(!target)return;
    try{
      const evidenceAPI=window.DOSIJE_CORPUS_SOURCE_PATHS;
      const reviewIds=new Set((Array.isArray(window.DOSIJE_SOURCE_REVIEW_DATA?.sources)?window.DOSIJE_SOURCE_REVIEW_DATA.sources:[]).map(s=>s.id));
      let evidenceIndex;try{evidenceIndex=typeof evidenceAPI?.buildSourceEvidenceIndex==='function'?evidenceAPI.buildSourceEvidenceIndex({sources:D.sources,signals:window.DOSIJE_SIGNALS?.signals,
        selectReviews:typeof window.DOSIJE_SOURCE_REVIEWS?.selectForSource==='function'&&window.DOSIJE_SOURCE_REVIEW_DATA?.schema==='dosije.public.source-scoped-reviews.v1'&&window.DOSIJE_SOURCE_REVIEW_DATA.automaticGraphFacts===0&&Array.isArray(window.DOSIJE_SOURCE_REVIEW_DATA.sources)&&Array.isArray(window.DOSIJE_SOURCE_REVIEW_DATA.records)?sourceId=>reviewIds.has(sourceId)?window.DOSIJE_SOURCE_REVIEWS.selectForSource({sourceId,sources:D.sources,context:window.DOSIJE_SOURCE_REVIEW_DATA}):{records:[],unresolvedCount:0,automaticGraphFacts:0}:undefined,
        resolveQuestion:typeof window.DOSIJE_CURATED_QUESTION_BINDINGS?.resolve==='function'&&Array.isArray(window.DOSIJE_APPROVED_QUESTION_BINDINGS)&&Array.isArray(window.DOSIJE_SIGNALS?.signals)?questionId=>window.DOSIJE_CURATED_QUESTION_BINDINGS.resolve(window.DOSIJE_SIGNALS?.signals?.find(q=>q.id===questionId),D.sources):undefined}):undefined;}catch{evidenceIndex=undefined;}
      let questionCoverage;try{questionCoverage=window.DOSIJE_QUESTION_COVERAGE?.build({signals:window.DOSIJE_SIGNALS?.signals,sources:D.sources,cases:D.cases,entities:D.entities,documents:window.DOSIJE_CORPUS_DISCOVERY_METADATA?.items,evidenceIndex,caution:window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup});}catch{questionCoverage={available:false};}
      let legacyCandidateIndex;try{legacyCandidateIndex=window.DOSIJE_LEGACY_CANDIDATE_PATHS?.build({discovery:window.DOSIJE_CORPUS_DISCOVERY_METADATA,legacy:window.DOSIJE_CORPUS_CANDIDATES,entities:D.entities,cases:D.cases,sources:D.sources,entityRoute});}catch{legacyCandidateIndex=undefined;}
      const adapter=window.DOSIJE_CORPUS_WORKBENCH_ADAPTER.create({discovery:window.DOSIJE_CORPUS_DISCOVERY_METADATA,legacy:window.DOSIJE_CORPUS_CANDIDATES,entities:D.entities,cases:D.cases,entityRoute,candidatePathsEnabled:false,evidenceAPI,evidenceIndex,questionCoverage,legacyCandidateIndex});
      corpusWorkbenchMount=window.DOSIJE_CORPUS_WORKBENCH.mount(target,{adapter,state:corpusWorkbenchState(),translateEvidenceLabel:tr,onStateChange:s=>{
        const p=new URLSearchParams({view:'korpus'});for(const k of ['q','status','links','host','page','documentId','entityId','caseId','questionId','compareLeft','compareRight','workspaceSection','presentation'])if(s[k]&&s[k]!=='all'&&!(k==='page'&&s[k]===1))p.set(k,s[k]);
        history.replaceState(null,'','#/istrazivanje?'+p.toString());
      }});
    }catch{target.innerHTML='<p role="alert">Индекс корпуса није доступан. Није замењен другим избором.</p>';}
  }
  function researchPage(){
    const atlas=typeof corpusAtlasEntry==='function'?corpusAtlasEntry(location.hash):0;
    if(atlas){
      let content='';try{if(atlas===1&&corpusAtlasState==='ready')content=window.DOSIJE_CORPUS_ATLAS.render(corpusAtlasData,location.hash);}catch{}
      return '<p><a class="text-link" href="#/istrazivanje">Назад на истраживачки сто</a></p><div id="corpus-atlas-view">'+(content||'<section><h1>Мапа јавног корпуса</h1><p role="status">Мапа није доступна за овај избор. Ово не значи да записа нема.</p></section>')+'</div>';
    }
    const at=location.hash.indexOf('?');
    const search=at<0?'':location.hash.slice(at+1);
    const params=new URLSearchParams(search);
    if(params.getAll('view').includes('evidence-outcomes')||new URLSearchParams(search.split('?',1)[0]).getAll('view').includes('evidence-outcomes')){
      const plain=!search.includes('?')&&params.size===1&&params.get('view')==='evidence-outcomes';
      let detail='', valid=plain;
      try{
        const workbench=window.DOSIJE_ROLE_WORKBENCH;
        const selection=!search.includes('?')&&workbench?.parse?.(params);
        valid=!!selection||plain;
        const args={requested:true,sources:D.sources,metadata:window.DOSIJE_BIBLIOGRAPHIC_SOURCE_METADATA,context:window.DOSIJE_SOURCE_REVIEW_DATA};
        const owner=window.DOSIJE_EVIDENCE_HISTORY_OUTCOME;
        if(selection)detail=workbench.render(owner?.selectChains?.(args),selection)||'';
        if(!detail&&plain)detail=owner?.render?.(args)||'';
      }catch{}
      return directoryShell('Шта је документовано, а шта није','Раздвој каснији документ од исхода који тај документ стварно утврђује.','<a class="text-link" href="#/istrazivanje">Назад на истраживачки сто</a>',detail||'<p role="status">'+(valid?'Приказ документарног праћења није доступан.':'Адреса приказа није једнозначна. Није отворен други обухват.')+'</p>');
    }
    if(params.get('view')==='korpus')return '<div id="corpus-workbench"></div>';

    if(window.DOSIJE_RESEARCH_SCENE)return directoryShell('Истраживачки сто','Прати питања, предлоге и стање прегледа из последњег снимка.',(!params.size&&typeof window.DOSIJE_EVIDENCE_HISTORY_OUTCOME?.render==='function'?'<a class="text-link" href="#/istrazivanje?view=evidence-outcomes">Шта је документовано, а шта није</a>'+
      (window.DOSIJE_ROLE_WORKBENCH&&window.DOSIJE_EVIDENCE_QUERY?.select&&window.DOSIJE_EVIDENCE_CHAIN_SCENE?.render?'<p><a class="text-link" href="#/istrazivanje?view=evidence-outcomes&amp;filter=roles" aria-describedby="research-evidence-workbench-scope">Где је следећи доказ?</a></p><p id="research-evidence-workbench-scope">Само изабрани документарни ланци, не преглед целе базе.</p>':''):''),window.DOSIJE_RESEARCH_SCENE.renderPage({data:window.DOSIJE_RESEARCH,view:state.researchView||'queue',page:state.researchPage||0,entities:E,entityRoute}))+(window.DOSIJE_CROSS_LINKS?.renderCorpusOverview?.({data:D})||'');
    const r=window.DOSIJE_RESEARCH||{counts:{},frontier:[],metrics:{}};
    const phase=r.activity?.phase==='CORPUS_REANALYSIS'?'<p class="local-note">Тренутна фаза: поновна анализа сачуваног корпуса. Ново масовно веб истраживање није активно.</p>':'';
    const labels={unknown_case_outcome:'Непотврђен исход',cross_case_actor:'Актер у више предмета',sparse_public_timeline:'Недостаје историја функција',undated_relation:'Недостају датуми односа',rss_entity_leads:'Нови извор за проверу'};
    const questions={unknown_case_outcome:'Који је последњи потврђени исход овог предмета?',cross_case_actor:'Који документи разјашњавају улоге овог актера у различитим предметима?',sparse_public_timeline:'Које јавне функције и датуми недостају у биографији?',undated_relation:'Када је наведени однос постојао и који документ то потврђује?',rss_entity_leads:'Да ли нова вест мења ранији налаз, улогу или статус?'};
    Object.assign(labels,{documentary_control_chain:'Власнички и финансијски ланац',media_influence_review:'Медији и утицај',disputed_relationship_verification:'Оспорена веза',proposal_followup:'Следеће питање из налаза',entity_expansion:'Нови јавни актер',sentencing_comparison:'Поређење судских одлука'});
    Object.assign(labels,{actor_role_company_review:'Јавне улоге и фирме новог актера',company_contract_review:'Уговори нове фирме',contract_participant_review:'Учесници уговора',institution_responsibility_review:'Надлежности институције'});
    Object.assign(labels,{company_ownership_review:'Власништво нове фирме',institutional_action_review:'Поступање институције'});
    Object.assign(questions,{documentary_control_chain:'Који документ потврђује власништво, финансирање и овлашћење у овом ланцу?',media_influence_review:'Ко су власници и финансијери медија, и шта је заиста измерено у његовом извештавању?',disputed_relationship_verification:'Шта извори потврђују, шта оспоравају, а шта још није утврђено о овој вези?',proposal_followup:'Који следећи документ може да разреши питање отворено новим налазом?',entity_expansion:'Које јавне улоге, фирме, уговори и учесници могу да се потврде за овај нови траг?',sentencing_comparison:'Које одлуке имају исту правну квалификацију и стварно упоредиве околности?'});
    Object.assign(questions,{actor_role_company_review:'Које раније јавне функције, овлашћења и фирме могу да се потврде за овог новог актера?',company_contract_review:'Који су власници, заступници, јавни уговори и надлежне институције ове фирме?',contract_participant_review:'Ко је потписао, одобрио и извршио уговор, и ко је добио новац?',institution_responsibility_review:'Која је надлежност институције и који документ показује њено поступање?'});
    Object.assign(questions,{company_ownership_review:'Који регистарски документ потврђује власника, удео и период контроле фирме?',institutional_action_review:'Која је надлежност институције и који документ показује шта је предузела?'});
    return pageHeader('ИСТРАЖИВАЧКИ СТО / СЛЕДЕЋЕ ПИТАЊЕ','Граф поставља питања.','Непознати исходи, празнине у хронологији и нови извори претварају се у засебне задатке. Приоритет означава вредност провере, а не вероватноћу кривице.')+`${phase}<div class="research-stats">${[['QUEUED','На чекању'],['CLAIMED','Истражује се'],['PROPOSED','Предложено за преглед'],['NO_NEW_EVIDENCE','Без новог налаза'],['FAILED','Потребна поправка приступа']].map(([key,label])=>`<div class="stat"><strong>${r.counts[key]||0}</strong><span>${label}</span></div>`).join('')}</div><div class="local-note">${icon('info',16)}<span>Сваки AI предлог остаје за преглед. Тврдње су раздвојене на чињенице, приписане наводе, закључке, хипотезе и оспорене наводе. Нови извор може поново отворити раније завршено питање.</span></div><div class="section-heading"><h2>Где следеће копамо.</h2><span class="tiny">ПРИОРИТЕТ 0-100 · ХЕУРИСТИКА</span></div><div class="frontier-grid">${r.frontier.map((task,taskIndex)=>`<article class="frontier-card"><div class="eyebrow">${labels[task.kind]||'Извор за проверу'}<span class="frontier-score">${task.priority}</span></div><h3>${questions[task.kind]||esc(task.question)}</h3><div class="frontier-subjects">${task.subject_ids.map(id=>{const e=E.get(id);return e?`<a href="${entityRoute(e)}">${esc(e.name)} ${icon('arrow',11)}</a>`:`<span>${esc(id)}</span>`;}).join('')}</div><small>Независна провера · Сачувано питање · Извори пре закључка</small><div class="frontier-contribute">${taskIndex===0?`<a class="button" href="#/doprinesi">Одговори кроз допринос ${icon('arrow',12)}</a>`:''}<button class="text-link" data-action="contribute" data-kind="pitanje" data-task="${taskIndex}">Имам извор за ово питање ${icon('plus',12)}</button></div></article>`).join('')||empty('Ред још није припремљен.','Истраживачка питања настају анализом унетог графа.')}</div><section class="saved-section"><h2>Предлози за уреднички преглед.</h2>${(r.proposals||[]).map(p=>`<article class="draft-card"><span class="badge draft">AI предлог, није интегрисан</span>${p.claims.map(c=>`<h3>${esc(({...CLAIM_LABELS,FACT:'Предложена чињеница'})[c.claimClass])}</h3><p>${esc(c.text)}</p>${c.sources.map(s=>`<div class="source-card"><div><h3><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ${icon('external',11)}</a></h3><p>${esc(s.publisher)} · ${esc(s.supportingLocation)}</p></div></div>`).join('')}`).join('')}<p class="scope-badge">${p.gaps.map(esc).join(' · ')}</p></article>`).join('')||`<div class="local-note">Предлози ће се овде појавити када истраживачки покретач заврши задатке и извезе њихов статус.</div>`}</section><div class="local-note">${icon('clock',16)}<span>Забележени покушаји: ${r.metrics.attempts||0} · Пријављени токени: ${r.metrics.tokens||0} · Трошак: ${r.metrics.actualCost===null||r.metrics.actualCost===undefined?'није пријављен':esc(r.metrics.actualCost)}. Бројеви описују локални покретач; ручне истраживачке сесије нису урачунате.</span></div>`;
  }
  let findSession=null;
  function closeModal({navigation=false}={}){if(typeof cancelPendingSearch==='function')cancelPendingSearch();const find=findSession;findSession=null;document.querySelector('#overlay dialog')?.close();document.getElementById('overlay').innerHTML='';if(wholeRegistryRenderPending){wholeRegistryRenderPending=false;if(!navigation)render(false);}if(find){returnFocus=null;if(!navigation){const opener=find.opener;const replacement=opener?.matches('.world-search')?document.querySelector('.world-search'):opener?.matches('.scene-hud [data-action="search"]')?document.querySelector('.scene-hud [data-action="search"]'):null;const target=opener?.isConnected&&opener!==document.body?opener:replacement||document.querySelector('.global-shell .global-search');target?.focus?.();}return;}returnFocus?.focus?.();}
  function modal(content,className='') {
    findSession=null;returnFocus=document.activeElement;const container=document.getElementById('overlay');container.innerHTML=`<dialog class="modal ${className}" aria-labelledby="modal-title">${content}</dialog>`;localize(container);const dialog=container.querySelector('dialog');dialog.showModal();dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeModal();}});dialog.addEventListener('cancel',event=>{event.preventDefault();closeModal();});dialog.addEventListener('close',()=>{if(findSession?.dialog===dialog)findSession=null;});if(className==='search-dialog')bindSearchEscape(dialog);return dialog;
  }
  function bindSearchEscape(dialog){
    dialog.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||event.isComposing||findSession?.dialog!==dialog||!dialog.open)return;
      event.preventDefault();
      event.stopPropagation();
      const input=findSession.input;
      if(event.target===input&&input?.value){
        input.value='';
        input.dispatchEvent(new Event('input',{bubbles:true}));
        return;
      }
      closeModal();
    });
  }
  function addSource(caseId='',seed=null) {
    modal(`<div class="modal-header"><div><h2 id="modal-title">Следећи траг.</h2><p>Документ, истраживање или новост коју треба проверити.</p></div><button class="modal-close" data-action="close" aria-label="Затвори">${icon('close',20)}</button></div><div class="modal-body"><form id="source-form"><label class="form-field"><span>Наслов извора *</span><input name="title" required maxlength="240" placeholder="Наслов документа или текста" value="${esc(seed?.title||'')}"></label><label class="form-field"><span>Оригинални линк *</span><input name="url" type="url" required maxlength="2048" placeholder="https://" value="${esc(seed?.url||'')}"></label><label class="form-field"><span>Редакција или институција *</span><input name="publisher" required maxlength="200" placeholder="Ко је извор?" value="${esc(seed?.publisher||'')}"></label><div class="form-row"><label class="form-field"><span>Датум објављивања</span><input type="date" name="publishedAt"></label><label class="form-field"><span>Датум догађаја</span><input type="date" name="eventDate"></label></div><label class="form-field"><span>Повезани случај</span><select name="caseId"><option value="">Засебан траг за истраживање</option>${D.cases.map(c=>`<option value="${c.id}" ${caseId===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}</select></label><label class="form-field"><span>Шта извор тврди и шта треба проверити? *</span><textarea name="note" required maxlength="6000" placeholder="Ко износи тврдњу, на шта се позива и шта остаје непознато?"></textarea><small>Белешка остаје нацрт. Чување не потврђује истинитост навода.</small></label><p class="form-error" id="form-error" role="alert"></p><div class="modal-actions"><small>Чува се локално. Резервну копију преузимате са радног стола.</small><button class="button" type="submit">${icon('plus',14)} Сачувај траг</button></div><p class="contribute-bridge">${CONTRIBUTE_BRIDGE}</p></form></div>`);
  }
  // ДОПРИНОС (P2): потпуни ток прилога обичног корисника у статичкој архитектури.
  // Стања су поштена: „сачувано на уређају" и „отворен GitHub образац" нису потврда пријема.
  const CONTRIBUTION_KINDS={izvor:{label:'Пошаљи извор',template:'novi-izvor.md',titlePrefix:'Извор',formTitle:'Следећи извор.',lead:'Чланак, документ, решење или извештај који нешто додаје, мења или оповргава.'},pitanje:{label:'Одговори на питање',template:'odgovor-na-pitanje.md',titlePrefix:'Одговор',formTitle:'Одговор на отворено питање.',lead:'Документ који носи одговор на питање са сајта.'},ispravka:{label:'Пријави грешку',template:'ispravka.md',titlePrefix:'Исправка',formTitle:'Пријава грешке.',lead:'Нетачан податак, погрешна веза, застарели исход или проблем у приказу.'}};
  const ATTACHMENT_TYPES={izvor:'Нови извор',demant:'Демант',protivdokaz:'Противдоказ',kasniji_ishod:'Каснији исход',ispravka_identiteta:'Исправка идентитета'};
  const GITHUB_NEW_ISSUE='https://github.com/Vuk97/dosije/issues/new';
  // GitHub прихвата укупно око 8k знакова упита; ћирилично слово у адреси заузима око 6 знакова,
  // па се body држи испод 1100 знакова, а пун прилог преноси копирањем или .txt датотеком.
  const CONTRIBUTE_URL_LIMIT=7800,CONTRIBUTE_BODY_LIMIT=1100;
  const CONTRIBUTE_BRIDGE='или отвори <a href="#/doprinesi">формулар доприноса</a> са контекстом записа, прегледом прилога и јавним обрасцем.';
  let contributeDraft=null,contributeStatus=null;
  function contributionEntityContext(id){
    const e=E.get(id);
    if(!e)return null;
    const kind=C.has(id)?'Предмет':e.type==='person'?'Особа':kindName(e.type);
    return {label:`${kind}: ${e.name} (${entityRoute(e)})`,url:entityRoute(e),caseId:C.has(id)?id:''};
  }
  function contributionRelationContext(relId){
    const r=D.relations.find(x=>x.id===relId);
    if(!r)return null;
    const from=E.get(r.from),to=E.get(r.to);
    if(!from||!to)return null;
    return {label:`Веза: ${from.name} → ${to.name} (${r.label})`,url:`#/mreza/${r.from}`};
  }
  // Контекст долази из места покретања: дугме носи само врсту и идентификатор записа.
  function contributionSeedFrom(target){
    const ds=target?.dataset||{};
    const seed={kind:CONTRIBUTION_KINDS[ds.kind]?ds.kind:'izvor'};
    if(ds.entity)seed.context=contributionEntityContext(ds.entity);
    else if(ds.caseId)seed.context=contributionEntityContext(ds.caseId);
    else if(ds.relation){seed.kind='ispravka';seed.context=contributionRelationContext(ds.relation);}
    else if(ds.signal){
      const s=(window.DOSIJE_SIGNALS?.signals||[]).find(x=>x.id===ds.signal);
      if(s){
        seed.kind='pitanje';seed.question=String(s.label||'');
        if(Array.isArray(s.requiredEvidence)&&s.requiredEvidence.length)seed.requiredEvidence=s.requiredEvidence.join(' ');
        seed.context={label:`Отворено питање: ${s.label} (#/signali)`,url:'#/signali'};
        const subj=(s.subjects||[]).map(i=>E.get(i)?.name).filter(Boolean).join(', ');
        if(subj)seed.subjects=subj;
        // Сирова поља сигнала прате прилог: чине одговор машински повезивим у issue-у.
        seed.signal={id:String(s.id||''),label:String(s.label||''),why:String(s.why||''),requiredEvidence:Array.isArray(s.requiredEvidence)?s.requiredEvidence.map(String):[],subjects:Array.isArray(s.subjects)?s.subjects.map(String):[],evidenceRefs:Array.isArray(s.evidenceRefs)?s.evidenceRefs.map(String):[]};
      }
    }else if(ds.task!==undefined&&ds.task!==''){
      const t=(window.DOSIJE_RESEARCH?.frontier||[])[Number(ds.task)];
      if(t){
        const publicQuestion=window.DOSIJE_RESEARCH_SCENE?.question(t)||'Који извор може да разреши ово питање?';
        seed.kind='pitanje';seed.question=publicQuestion;
        seed.context={label:`Отворено питање: ${publicQuestion} (#/istrazivanje)`,url:'#/istrazivanje'};
        const subj=(t.subject_ids||[]).map(i=>E.get(i)?.name).filter(Boolean).join(', ');
        if(subj)seed.subjects=subj;
      }
    }else if(ds.openCase){
      const c=C.get(ds.openCase);
      if(c){
        seed.kind='pitanje';seed.question=String(c.unknownNote||'');
        const person=ds.openPerson?E.get(ds.openPerson):null;
        seed.context={label:`Предмет: ${c.title} (#/slucaj/${c.id})${person?` · особа: ${person.name}`:''}`,url:'#/slucaj/'+c.id,caseId:c.id};
      }
    }
    return seed;
  }
  function normalizeContribution(seed={}){
    return {kind:CONTRIBUTION_KINDS[seed.kind]?seed.kind:'izvor',
      attachmentType:ATTACHMENT_TYPES[seed.attachmentType]?seed.attachmentType:'izvor',
      url:typeof seed.url==='string'?seed.url.slice(0,2048):'',
      explanation:typeof seed.explanation==='string'?seed.explanation.slice(0,1200):'',
      locator:typeof seed.locator==='string'?seed.locator.slice(0,600):'',
      publishedAt:'',eventDate:'',
      context:seed.context&&typeof seed.context.label==='string'?seed.context:null,
      question:typeof seed.question==='string'?seed.question.slice(0,600):'',
      requiredEvidence:typeof seed.requiredEvidence==='string'?seed.requiredEvidence.slice(0,900):'',
      subjects:typeof seed.subjects==='string'?seed.subjects.slice(0,300):'',
      signal:seed.signal&&typeof seed.signal==='object'&&seed.signal.id?{id:String(seed.signal.id).slice(0,200),label:String(seed.signal.label||'').slice(0,600),why:String(seed.signal.why||'').slice(0,1200),requiredEvidence:Array.isArray(seed.signal.requiredEvidence)?seed.signal.requiredEvidence.map(String).slice(0,20):[],subjects:Array.isArray(seed.signal.subjects)?seed.signal.subjects.map(String).slice(0,20):[],evidenceRefs:Array.isArray(seed.signal.evidenceRefs)?seed.signal.evidenceRefs.map(String).slice(0,40):[]}:null};
  }
  function contributionFormHTML(){
    const d=contributeDraft,k=CONTRIBUTION_KINDS[d.kind];
    const kindRow=Object.entries(CONTRIBUTION_KINDS).map(([key,value])=>`<button type="button" class="contribute-kind ${d.kind===key?'active':''}" data-action="contribute-kind" data-kind="${key}" aria-pressed="${d.kind===key}">${value.label}</button>`).join('');
    const urlLabel=d.kind==='ispravka'?'URL извора тачности (ако постоји на мрежи)':d.kind==='pitanje'?'URL извора одговора *':'URL извора *';
    const explainLabel=d.kind==='ispravka'?'Шта је погрешно и шта треба исправити? *':d.kind==='pitanje'?'Одговор у једној до три реченице *':'Шта извор доказује, додаје или оповргава? *';
    return `<form id="contribute-form" class="contribute-form"><p class="scope-badge"><strong>Само јавни извори и исправке које се тичу пројекта.</strong> Не уносите приватне или поверљиве документе, личне идентификаторе, адресе, здравствене податке или податке који могу открити узбуњивача. GitHub пријава је јавна. За захтев о личним подацима користите контакт из правне напомене.</p><div class="contribute-kind-row" role="group" aria-label="Врста доприноса">${kindRow}</div><label class="form-field"><span>О чему је прилог (контекст)</span><input name="context" readonly value="${esc(d.context?d.context.label:'Није везано за појединачни запис')}" class="contribute-locked"><small>Контекст долази са странице са које сте отворили форму и остаје закључан.</small></label>${d.question?`<label class="form-field"><span>Питање на које се прилог односи</span><textarea name="question" readonly rows="2" class="contribute-locked">${esc(d.question)}</textarea></label>`:''}${d.requiredEvidence?`<label class="form-field"><span>Доказ који питање тражи</span><textarea name="requiredEvidence" readonly rows="2" class="contribute-locked">${esc(d.requiredEvidence)}</textarea></label>`:''}${d.subjects?`<label class="form-field"><span>Субјекти питања</span><input name="subjects" readonly value="${esc(d.subjects)}" class="contribute-locked"></label>`:''}<label class="form-field"><span>${urlLabel}</span><input name="url" type="url" maxlength="2048" placeholder="https://" value="${esc(d.url)}"></label><label class="form-field"><span>Врста прилога</span><select name="attachmentType">${Object.entries(ATTACHMENT_TYPES).map(([key,label])=>`<option value="${key}" ${d.attachmentType===key?'selected':''}>${label}</option>`).join('')}</select><small>Демант, противдоказ и каснији исход су подједнако вредни као нови податак.</small></label><label class="form-field"><span>${explainLabel}</span><textarea name="explanation" maxlength="1200" required placeholder="Ко износи тврдњу, на шта се позива и шта остаје непознато?">${esc(d.explanation)}</textarea></label><label class="form-field"><span>Одломак или тачно место у извору *</span><textarea name="locator" maxlength="600" required placeholder="Пасус, тачка одлуке, записник или опис места у документу">${esc(d.locator)}</textarea><small>Наведите где у извору то пише; без тога прилог остаје траг за проверу.</small></label><div class="form-row"><label class="form-field"><span>Датум објаве (ако је познат)</span><input type="date" name="publishedAt" value="${esc(d.publishedAt)}"></label><label class="form-field"><span>Датум догађаја (ако је познат)</span><input type="date" name="eventDate" value="${esc(d.eventDate)}"></label></div><p class="scope-badge">Непознат издавач или датум оставите празним; не уносите претпоставке. Не постављајте приватне податке (адресе, телефоне, личне бројеве).</p><p class="form-error" id="contribute-error" role="alert"></p><div class="modal-actions"><small>Ништа се још не предаје: ово је припрема прилога на вашем уређају.</small><button class="button" type="submit">${icon('arrow',14)} Припреми преглед прилога</button></div></form>`;
  }
  function contributionStatusHTML(){
    if(contributeStatus==='saved')return `<div class="contribute-status saved" id="contribute-status" role="status">${icon('check',14)}<div><strong>Сачувано на овом уређају.</strong> Нацрт стоји на вашем радном столу и не напушта овај прегледач. То није пријем прилога.</div></div>`;
    if(contributeStatus==='opened')return `<div class="contribute-status opened" id="contribute-status" role="status">${icon('external',14)}<div><strong>Отворен GitHub образац у новом језичку.</strong> Прилог није потврђен као примљен; статус прати на issue-у.</div></div>`;
    return `<div class="contribute-status" id="contribute-status" role="status">${icon('info',14)}<div>Стање: нацрт постоји само на овој страници. Није сачуван ни предат никоме.</div></div>`;
  }
  function contributionTitle(d){
    const k=CONTRIBUTION_KINDS[d.kind];
    const base=(d.context?d.context.label.replace(/\s*\([^()]*\)\s*$/,''):d.explanation)||'прилог са сајта';
    let title=`${k.titlePrefix}: ${String(base).replace(/\s+/g,' ').trim()}`;
    if(title.length>90)title=title.slice(0,89)+'…';
    return title;
  }
  // Структурни облик питања за машине: један ред JSON-а који одговор повезује са сигналом.
  function contributionSignalJSON(d,indent=null){return d.signal?JSON.stringify({id:d.signal.id,label:d.signal.label,why:d.signal.why,requiredEvidence:d.signal.requiredEvidence,subjects:d.signal.subjects,evidenceRefs:d.signal.evidenceRefs},null,indent):'';}
  function contributionCompactBody(d){
    const lines=[
      d.context?`О чему је прилог: ${d.context.label}`:'',
      d.question?`Питање: ${d.question}`:'',
      d.requiredEvidence?`Тражени доказ: ${d.requiredEvidence}`:'',
      d.subjects?`Субјекти: ${d.subjects}`:'',
      safeUrl(d.url)?`URL: ${safeUrl(d.url)}`:'',
      `Врста прилога: ${ATTACHMENT_TYPES[d.attachmentType]}`,
      `Објашњење: ${d.explanation}`,
      `Одломак или место у извору: ${d.locator}`,
      d.publishedAt?`Датум објаве: ${d.publishedAt}`:'',
      d.eventDate?`Датум догађаја: ${d.eventDate}`:''
    ].filter(Boolean);
    const signalBlock=d.signal?`\n\`\`\`json\n${contributionSignalJSON(d)}\n\`\`\``:'';
    const note=`\n\n(Сажетак припремљен на сајту; пун прилог пренесите копирањем из прегледа.)`;
    let body=`${lines.join('\n')}${signalBlock}${note}`;
    if(body.length<=CONTRIBUTE_BODY_LIMIT)return body;
    // Прозу скраћујемо прву; структурни JSON блока питања остаје цео да одговор остане повезив.
    const keep=lines.filter(l=>l.startsWith('О чему')||l.startsWith('Питање')||l.startsWith('Тражени доказ')||l.startsWith('URL')).join('\n').slice(0,Math.max(120,CONTRIBUTE_BODY_LIMIT-signalBlock.length-note.length-20));
    body=`${keep}${signalBlock}${note}`;
    return body.length<=CONTRIBUTE_URL_LIMIT?body:'';
  }
  function buildGitHubIssueURL(d){
    const k=CONTRIBUTION_KINDS[d.kind],params=new URLSearchParams();
    params.set('template',k.template);
    return `${GITHUB_NEW_ISSUE}?${params.toString()}`;
  }
  function contributionFullText(d){
    const lines=[
      `ДОПРИНОС СА САЈТА ДОСИЈЕ / ${CONTRIBUTION_KINDS[d.kind].label} · ${ATTACHMENT_TYPES[d.attachmentType]}`,
      d.context?`О чему је прилог: ${d.context.label}`:'',
      d.question?`Питање: ${d.question}`:'',
      d.requiredEvidence?`Тражени доказ: ${d.requiredEvidence}`:'',
      d.subjects?`Субјекти: ${d.subjects}`:'',
      d.url?`URL: ${d.url}`:'',
      `Објашњење: ${d.explanation}`,
      `Одломак или место у извору: ${d.locator}`,
      d.publishedAt?`Датум објаве: ${d.publishedAt}`:'Датум објаве: није наведен',
      d.eventDate?`Датум догађаја: ${d.eventDate}`:'Датум догађаја: није наведен'
    ].filter(Boolean);
    const signalBlock=d.signal?`\n\nСтруктурни облик питања за машине:\n\`\`\`json\n${contributionSignalJSON(d,2)}\n\`\`\``:'';
    return `${lines.join('\n')}${signalBlock}\n\nПрилог је припремљен у форми доприноса на ${new URL('./#/doprinesi',location.href).href}. Отварање обрасца не шаље прилог. Јавна објава захтева ваше посебно поступање.`;
  }
  function contributionReviewHTML(){
    const d=contributeDraft,k=CONTRIBUTION_KINDS[d.kind];
    const row=(label,value)=>value?`<div class="contribute-row"><dt>${label}</dt><dd>${esc(value)}</dd></div>`:'';
    return `<div class="contribute-review"><h3>Преглед припремљеног прилога.</h3><dl>${row('Врста доприноса',`${k.label} · ${ATTACHMENT_TYPES[d.attachmentType]}`)}${row('О чему је прилог',d.context?d.context.label:'Није везано за појединачни запис')}${row('Питање',d.question)}${row('Доказ који питање тражи',d.requiredEvidence)}${row('Субјекти',d.subjects)}${row('Сигнал питања',d.signal?d.signal.id:'')}${row('URL',safeUrl(d.url)||(d.url?d.url:'URL није наведен'))}${row('Објашњење',d.explanation)}${row('Одломак или место у извору',d.locator)}${row('Датум објаве',d.publishedAt?date(d.publishedAt):'није наведен')}${row('Датум догађаја',d.eventDate?date(d.eventDate):'није наведен')}</dl>${d.signal?`<details class="contribute-machine"><summary>Структурни облик питања за машине (иде уз прилог)</summary><pre><code>${esc(contributionSignalJSON(d,2))}</code></pre></details>`:''}<div class="local-note contribute-public">${icon('info',16)}<span><strong>GitHub issue је јаван.</strong> Објава се види у јавном спремишту и за њу је потребан налог на GitHubу. Не постављајте приватне податке ни поверљиве документе.</span></div><div class="contribute-actions"><a class="button" href="${esc(buildGitHubIssueURL(d))}" target="_blank" rel="noopener noreferrer" data-action="contribute-open-github">${icon('external',13)} Отвори GitHub образац</a><button type="button" class="button secondary" data-action="contribute-copy">${icon('file',13)} Копирај прилог</button><button type="button" class="button secondary" data-action="contribute-download">${icon('download',13)} Преузми као .txt</button><button type="button" class="button secondary" data-action="contribute-save">${icon('bookmark',13)} Сачувај на овом уређају</button><button type="button" class="button secondary" data-action="contribute-edit">${icon('back',12)} Назад на уређивање</button></div><p class="scope-badge">GitHub образац се отвара празан. Ако желите јавну пријаву, копирајте прилог, прегледајте га и сами га налепите пре објаве.</p><p class="form-error" id="contribute-error" role="alert"></p>${contributionStatusHTML()}</div>`;
  }
  function showContribution(step='form'){
    const content=`<div class="modal-header"><div><h2 id="modal-title">${esc(CONTRIBUTION_KINDS[contributeDraft.kind].formTitle)}</h2><p>${esc(CONTRIBUTION_KINDS[contributeDraft.kind].lead)}</p></div><button class="modal-close" data-action="close" aria-label="Затвори">${icon('close',20)}</button></div><div class="modal-body">${step==='review'?contributionReviewHTML():contributionFormHTML()}</div>`;
    const existing=document.querySelector('#overlay dialog.contribute-dialog');
    if(existing){existing.innerHTML=content;localize(existing);}
    else modal(content,'contribute-dialog');
  }
  function openContribution(seed){
    contributeDraft=normalizeContribution(seed||{});
    contributeStatus=null;
    showContribution('form');
  }
  function refreshContributeStatus(){
    const el=document.getElementById('contribute-status');
    if(el){el.outerHTML=contributionStatusHTML();localize(el.parentElement||el);}
  }
  function readContributeForm(){
    const form=document.getElementById('contribute-form');
    if(!form||!contributeDraft)return;
    const f=new FormData(form);
    contributeDraft.url=String(f.get('url')||'').trim();
    contributeDraft.explanation=String(f.get('explanation')||'').trim();
    contributeDraft.locator=String(f.get('locator')||'').trim();
    contributeDraft.attachmentType=ATTACHMENT_TYPES[f.get('attachmentType')]?f.get('attachmentType'):'izvor';
    contributeDraft.publishedAt=String(f.get('publishedAt')||'');
    contributeDraft.eventDate=String(f.get('eventDate')||'');
  }
  function contributionValidate(){
    const d=contributeDraft;
    if(!d.explanation)return 'Упишите кратко објашњење прилога.';
    if(!d.locator)return 'Наведите одломак или тачно место у извору (пасус, тачка, опис места).';
    if(d.kind!=='ispravka'&&!safeUrl(d.url))return 'Унесите исправан HTTP или HTTPS линк извора.';
    if(d.url&&!safeUrl(d.url))return 'Линк није исправан. Поље оставите празно само уз пријаву грешке без извора на мрежи.';
    for(const key of ['publishedAt','eventDate'])if(d[key]&&!/^\d{4}-\d{2}-\d{2}$/.test(d[key]))return 'Датум мора бити изабран из поља или остављен празан.';
    return '';
  }
  async function copyContributionText(){
    const text=contributionFullText(contributeDraft);
    try{
      if(typeof navigator!=='undefined'&&navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);
      else throw new Error('clipboard недоступан');
    }catch{
      const area=document.createElement('textarea');area.value=text;document.body.append(area);area.select();document.execCommand('copy');area.remove();
    }
    toast('Текст прилога је копиран; налепите га у GitHub образац.');
  }
  function downloadContributionText(){
    const blob=new Blob([contributionFullText(contributeDraft)],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=`dosije-prilog-${new Date().toISOString().slice(0,10)}.txt`;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('Прилог је припремљен за преузимање као .txt датотека.');
  }
  function saveContributionLocally(){
    const d=contributeDraft;
    const fail=message=>{const el=document.getElementById('contribute-error');if(el)el.textContent=tr(message);};
    if(!safeUrl(d.url))return fail('За чување на уређају потребан је исправан URL извора.');
    const note=[d.explanation,d.locator?`Место у извору: ${d.locator}`:'',d.question?`Питање: ${d.question}`:'',d.requiredEvidence?`Тражени доказ: ${d.requiredEvidence}`:''].filter(Boolean).join('\n');
    const draft={id:uid(),title:`${CONTRIBUTION_KINDS[d.kind].label}${d.context?`: ${d.context.label}`:''}`.slice(0,240),url:safeUrl(d.url),publisher:'издавач није наведен у прилогу',note,caseId:d.context?.caseId||'',publishedAt:d.publishedAt,eventDate:d.eventDate,createdAt:new Date().toISOString()};
    if(!validDraft(draft))return fail('Прилог није сачуван: проверите унете податке.');
    workspace.drafts.push(draft);
    const ok=persist();
    contributeStatus='saved';
    showContribution('review');
    if(ok)toast('Сачувано на овом уређају као нацрт на радном столу.');
  }
  function updateGlobalSearchStatus(){
    const status=document.getElementById('global-search-status'),results=document.getElementById('search-results'),input=document.getElementById('global-search');
    if(!status||!results||!input)return;
    const limit=normalizeSearch(input.value||'')?25:7,count=results.querySelectorAll('a.search-result').length;
    const rankedTotal=results.querySelector?.('[data-total]')?.getAttribute('data-total');
    const early=findSession?.input===input?findSession.early:null;
    if(early&&!findSession.exactStatus){
      const ranked=results.querySelector?.('[data-find-ranked]'),rankedCount=ranked?.querySelectorAll?.('a.search-result').length||0;
      const total=ranked?.querySelector?.('[data-total]')?.getAttribute('data-total');
      status.textContent='Брзи навигациони избор: '+(early.previewState==='ready'?(early.previewCount||0)+' резултата у ограниченом обиму.':early.previewState==='error'?'није доступан.':'учитава се.')+
        ' Рангирана претрага: '+(early.rankState==='ready'?'приказано '+rankedCount+(total?' од '+total:'')+' погодака.':early.rankState==='error'?'није доступна.':'следи.');
    }else status.textContent=findSession?.input===input&&findSession.exactStatus||(rankedTotal?'Приказано '+count+' од '+rankedTotal+' погодака, по поклапању имена и обиму записа. Цео рангирани списак је под „Сви резултати“.':'Приказано '+count+' резултата у овом избору. '+(count===limit?'Приказ је ограничен на '+limit+'; ово није укупан број подударања. Сузите упит за прецизнији избор.':'Ово није број доказаних навода.'));
    const reviewedLink=document.getElementById('global-reviewed-search-link');
    if(reviewedLink){let href='#/izvori?reviewed=visual';const query=String(input.value||'').trim();try{if(query)href+='&q='+encodeURIComponent(query);}catch{}reviewedLink.setAttribute('href',href);}
    localize(status);
  }
  let explicitSearchRegistryLoad=null;
  let pendingSliceSearch=false,searchIntentGeneration=0;
  function beginSliceSearch(transfer=null){
    const hash=location.hash,generation=++searchIntentGeneration;
    const carry=transfer?.hash===hash&&typeof transfer.value==='string'?{value:transfer.value,hash,generation}:null;
    return pendingSliceSearch={hash,generation,carry,status:null};
  }
  function currentSliceSearch(intent){return pendingSliceSearch===intent&&intent.hash===location.hash&&intent.generation===searchIntentGeneration;}
  function clearSliceSearch(intent){if(pendingSliceSearch===intent)pendingSliceSearch=false;}
  function removeSliceSearchStatus(intent){
    const status=intent.status;intent.status=null;
    if(status&&(!pendingSliceSearch||pendingSliceSearch===intent||pendingSliceSearch.status!==status))status.remove();
  }
  function cancelPendingSearch(){
    const intent=pendingSliceSearch;pendingSliceSearch=false;searchIntentGeneration++;
    if(intent)removeSliceSearchStatus(intent);
  }
  globalThis.addEventListener?.('hashchange',cancelPendingSearch);
  const earlyNavigationMarker=()=>document.querySelector?.('meta[name="dosije-early-navigation"]')?.content??null;
  const earlyNavigationAvailable=()=>window.DOSIJE_LIGHT?.earlyNavigationAvailable?.()===true;
  let earlyFindFlight=null;
  function validEarlyNavigationReceipt(receipt,scope){
    return !!receipt&&receipt.marker===scope.marker&&receipt.revision===scope.revision&&receipt.index?.revision===scope.revision&&
      typeof receipt.index.search==='function'&&typeof receipt.path==='string'&&/^route-slices\/[a-f0-9]{64}\.json(?:\.gz)?$/.test(receipt.path)&&
      window.DOSIJE_LIGHT?.earlyNavigationVerified?.(receipt)===true;
  }
  function sameEarlyScope(receipt,scope){
    return receipt?.scope?.hash===scope.hash&&receipt.scope.revision===scope.revision&&receipt.scope.marker===scope.marker&&
      receipt.lateRequested===true&&typeof receipt.query==='string';
  }
  function sameEarlyHits(receipt){
    if(!Array.isArray(receipt.orderedHits))return false;
    const actual=receipt.query.trim()?receipt.index.search(receipt.query,20):[];
    return actual.length===receipt.orderedHits.length&&actual.every((row,i)=>['type','id','href','title','typeLabel','why','direct','canonicalHref'].every(k=>row[k]===receipt.orderedHits[i]?.[k]));
  }
  function takeEarlyFind(scope){
    const host=window.DOSIJE_EARLY_FIND;
    try{
      const ready=host?.current?.(scope);
      if(sameEarlyScope(ready,scope)){
        const verified=validEarlyNavigationReceipt(ready,scope)&&sameEarlyHits(ready);
        const taken=host.takeover?.(scope);
        if(!sameEarlyScope(taken,scope)||taken.session!==ready.session||taken.query!==ready.query)return null;
        if(verified&&validEarlyNavigationReceipt(taken,scope)&&taken.index===ready.index&&sameEarlyHits(taken))
          return {query:taken.query,index:taken.index,hits:taken.orderedHits,focus:taken.focus,rankRequested:true};
        // The user typed this query and explicitly requested the full reader;
        // do not carry any unverified result or institution identity.
        return {query:taken.query,rankRequested:true};
      }
      const pending=host?.pending?.(scope);
      if(sameEarlyScope(pending,scope)){
        const taken=host.takeoverPending?.(scope);
        if(sameEarlyScope(taken,scope)&&taken.session===pending.session&&taken.query===pending.query)return {query:taken.query,rankRequested:true};
      }
    }catch{}
    return null;
  }
  function earlyFindCurrent(session){
    const early=session?.early;
    return !!early&&findSession===session&&session.dialog.open&&location.hash===early.hash&&D.meta?.revision===early.revision&&
      earlyNavigationMarker()===early.marker&&searchIntentGeneration===early.generation;
  }
  function earlyNavigationHits(hits){
    return hits.map(r=>'<a class="public-navigation-search-result search-result" data-result-type="'+esc(r.type)+'" data-result-id="'+esc(r.id)+'" href="'+esc(r.href)+'"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.typeLabel)+' · '+esc(r.why)+(r.direct===false?' · Сажетак са извором; пуни приказ није у издању.':'')+'</small></div></a>').join('');
  }
  function earlyFindShell(){
    return '<section data-find-preview aria-label="Брзи навигациони избор"><h3>Брзи навигациони избор</h3><p data-find-preview-status role="status">Учитавање ограниченог навигационог избора…</p><div data-find-preview-results></div></section>'+
      '<section data-find-ranked aria-label="Рангирана претрага"><h3>Рангирана претрага</h3><p role="status">Цео рангирани списак следи после брзог избора.</p></section>';
  }
  function renderEarlyFindCurrent(session){
    const results=document.getElementById('search-results');
    if(earlyFindCurrent(session)&&results)renderEarlyFind(session,results,session.input.value);
  }
  function beginEarlyFind(session){
    if(!earlyFindCurrent(session))return;
    const early=session.early,attempt=++early.previewAttempt;
    early.previewState='pending';early.index=null;early.lastPreviewQuery=null;
    renderEarlyFindCurrent(session);
    Promise.resolve().then(()=>window.DOSIJE_LIGHT.earlyNavigation({hash:early.hash,revision:early.revision,current:()=>earlyFindCurrent(session)&&early.previewAttempt===attempt})).then(receipt=>{
      if(!earlyFindCurrent(session)||early.previewAttempt!==attempt)return;
      if(!validEarlyNavigationReceipt(receipt,early))throw Error('Early search receipt mismatch');
      early.index=receipt.index;early.previewState='ready';renderEarlyFindCurrent(session);
    }).catch(()=>{
      if(!earlyFindCurrent(session)||early.previewAttempt!==attempt)return;
      early.previewState='error';renderEarlyFindCurrent(session);scheduleEarlyFinder(session);
    });
  }
  function scheduleEarlyFinder(session,retry=false){
    if(!earlyFindCurrent(session))return;
    const early=session.early;
    if(early.rankState==='ready'||early.rankState==='loading'||early.rankScheduled||early.rankState==='error'&&!retry)return;
    early.rankScheduled=true;early.rankState='pending';const attempt=++early.rankAttempt;
    const run=()=>{
      if(!earlyFindCurrent(session)||early.rankAttempt!==attempt)return;
      early.rankScheduled=false;early.rankState='loading';renderEarlyFindCurrent(session);
      const key=JSON.stringify([early.revision,early.marker]);
      if(!earlyFindFlight||earlyFindFlight.key!==key){
        const flight={key,promise:Promise.resolve().then(()=>window.DOSIJE_LIGHT.finder())};
        earlyFindFlight=flight;flight.promise.finally(()=>{if(earlyFindFlight===flight)earlyFindFlight=null;}).catch(()=>{});
      }
      earlyFindFlight.promise.then(found=>{
        if(!earlyFindCurrent(session)||early.rankAttempt!==attempt)return;
        if(!found||found.meta?.revision!==early.revision||!['entities','cases','sources','relations'].every(k=>Array.isArray(found[k])))throw Error('Ranked search edition unavailable');
        session.snapshot=findSnapshot(found);session.exact=createFindNumberResolver(found);early.rankState='ready';
        renderEarlyFindCurrent(session);
        // No re-render of the already visible preview list.
      }).catch(()=>{
        if(!earlyFindCurrent(session)||early.rankAttempt!==attempt)return;
        early.rankState='error';renderEarlyFindCurrent(session);
      });
    };
    // Let the independent early selection paint before requesting the packed
    // ranked finder. Closing/navigating in this gap cancels the request.
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(run));
    else if(typeof setTimeout==='function')setTimeout(run,0);
    else Promise.resolve().then(run);
  }
  function renderEarlyFind(session,results,query){
    if(!earlyFindCurrent(session)||session.input.value!==query||document.getElementById('search-results')!==results)return;
    const early=session.early,preview=results.querySelector('[data-find-preview]'),ranked=results.querySelector('[data-find-ranked]');
    if(!preview||!ranked)return;
    const body=preview.querySelector('[data-find-preview-results]'),status=preview.querySelector('[data-find-preview-status]');
    if(!body||!status)return;
    const text=String(query||'').trim(),exact=early.rankState==='ready'?session.exact(query):null;
    if(!earlyFindCurrent(session)||session.input.value!==query)return;
    session.exactStatus=exact?.status||null;
    preview.hidden=!!exact?.status;
    if(exact?.status){early.exactWasVisible=true;if(preview.contains?.(document.activeElement))session.input.focus();ranked.innerHTML=exact.html;localize(ranked);updateGlobalSearchStatus();return;}
    if(early.previewState==='ready'){
      if(early.lastPreviewQuery!==query){
        const hits=early.initialHits&&query===early.initialQuery?early.initialHits:(text?early.index.search(query,20):[]);early.initialHits=null;
        body.innerHTML=earlyNavigationHits(hits);localize(body);early.lastPreviewQuery=query;early.previewCount=hits.length;
        status.textContent=text?(hits.length?'Ограничен навигациони избор ('+hits.length+'); није цео регистар нити рангирани списак.':'У брзом избору нема погодака; ово није цео списак.'):'Упишите појам за брзи навигациони избор.';
        localize(status);
      }
      if(text||early.rankRequested)scheduleEarlyFinder(session);
    }else if(early.previewState==='error'){
      if(early.lastPreviewState!=='error'){
        body.innerHTML='';status.innerHTML='Брзи навигациони избор није доступан. <button type="button" data-find-preview-retry>Покушајте поново</button>';
        localize(status);status.querySelector?.('[data-find-preview-retry]')?.addEventListener('click',event=>{if(earlyFindCurrent(session)){if(event?.currentTarget&&document.activeElement===event.currentTarget)session.input.focus();beginEarlyFind(session);}},{once:true});
      }
    }else if(early.lastPreviewState!=='pending'){status.textContent='Учитавање ограниченог навигационог избора…';localize(status);}
    early.lastPreviewState=early.previewState;
    const rankKey=early.rankState+'\n'+(early.rankState==='ready'?query:'');
    if(early.lastRankKey!==rankKey||early.exactWasVisible){
      if(early.rankState==='ready')ranked.innerHTML='<h3>Рангирана претрага</h3>'+searchResults(query,session.snapshot);
      else if(early.rankState==='error'){
        ranked.innerHTML='<h3>Рангирана претрага</h3><p role="status">Рангирана претрага није доступна; брзи избор остаје ограничен.</p><button type="button" data-find-rank-retry>Покушајте поново</button>';
      }else ranked.innerHTML='<h3>Рангирана претрага</h3><p role="status">'+(early.rankState==='loading'?'Учитавање рангиране претраге…':'Цео рангирани списак следи после брзог избора.')+'</p>';
      localize(ranked);ranked.querySelector?.('[data-find-rank-retry]')?.addEventListener('click',event=>{if(earlyFindCurrent(session)){if(event?.currentTarget&&document.activeElement===event.currentTarget)session.input.focus();scheduleEarlyFinder(session,true);renderEarlyFindCurrent(session);}},{once:true});
      early.lastRankKey=rankKey;early.exactWasVisible=false;
    }
    updateGlobalSearchStatus();
  }
  // On a light page the box opens over the small search rows; everything else, or a reader who asks for more, needs the whole graph.
  function searchSmall(launcher){
    if(!routeSlice?.light||pendingSliceSearch)return false;
    const marker=typeof window.DOSIJE_LIGHT?.earlyNavigation==='function'&&earlyNavigationAvailable()?earlyNavigationMarker():null,revision=D.meta?.revision;
    if(marker&&typeof revision==='string'&&/^[a-f0-9]{64}$/.test(revision)){
      if(findSession?.dialog.open)return true;
      const scope={hash:location.hash,revision,marker},carry=takeEarlyFind(scope),early={...scope,generation:++searchIntentGeneration,previewState:carry?.index?'ready':'pending',rankState:'pending',previewAttempt:0,rankAttempt:0,
        index:carry?.index||null,initialQuery:carry?.query,initialHits:carry?.hits||null,initialFocus:carry?.focus||null,rankRequested:!!carry?.rankRequested};
      openSearch(launcher,null,early);return true;
    }
    const intent=beginSliceSearch();
    intent.status=sliceIntentStatus(launcher||document.activeElement,'Учитавање претраге…');
    window.DOSIJE_LIGHT.finder().catch(()=>null).then(found=>{
      if(!currentSliceSearch(intent)){removeSliceSearchStatus(intent);return;}
      removeSliceSearchStatus(intent);clearSliceSearch(intent);
      if(found)openSearch(launcher,found);else searchModal(launcher);
    });
    return true;
  }
  function searchModal(launcher,transfer=null){
    if(routeSlice){
      if(pendingSliceSearch)return;
      const intent=beginSliceSearch(transfer),anchor=launcher||document.activeElement;
      intent.status=sliceIntentStatus(anchor,'Учитавање претраге…');
      hydrateRouteSlice().then(ok=>{
        if(!currentSliceSearch(intent)){removeSliceSearchStatus(intent);return;}
        if(ok){removeSliceSearchStatus(intent);clearSliceSearch(intent);searchModal(launcher,intent.carry);}
        else if(intent.status)intent.status.textContent='Учитавање претраге није успело. Покушајте поново.';
      }).catch(()=>{if(currentSliceSearch(intent)&&intent.status)intent.status.textContent='Учитавање претраге није успело. Покушајте поново.';}).finally(()=>clearSliceSearch(intent));
      return;
    }
    openSearch(launcher,D,null,transfer);
  }
  // `data` is the loaded graph, or on a light page the small search rows of the same people, organizations, cases and sources.
  function openSearch(launcher,data,early=null,transfer=null){
    const small=data!==D;
    const opener=launcher||document.activeElement;const snapshot=early?()=>[]:findSnapshot(data),exact=early?()=>null:createFindNumberResolver(data);const dialog=modal(`<div class="search-box">${icon('search',22)}<input id="global-search" type="search" aria-describedby="global-search-status" aria-controls="search-results" placeholder="Име, компанија, случај, година..." aria-label="Претрага имена, описа и метаподатака извора" autocomplete="off"><button data-action="close" aria-label="Затвори">${icon('close',18)}</button></div><h2 id="modal-title" class="sr-only">Претрага базе</h2><p id="global-search-status" role="status" aria-live="polite" aria-atomic="true"></p><div class="search-results" id="search-results">${early?earlyFindShell():searchResults('',snapshot)}</div><div class="search-foot">↑ ↓ бира резултат · Enter отвара · Ћирилица и латиница · Имена, описи и метаподаци извора, не пуни текстови или OCR. ${window.DOSIJE_FIND_DOCUMENT_NUMBER?.help||''} ${small?'<button type="button" id="global-search-whole">Тражи и по броју документа (велико преузимање)</button> · ':wholeRegistryPayload?'':'<button type="button" id="global-search-expand">Укључи цео регистар функција (велико преузимање)</button> · '} ${wholeRegistryPayload?'':'<span id="global-search-registry-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></span>'} <a id="global-reviewed-search-link" href="#/izvori?reviewed=visual">Претражи јавне сажетке и ограничења прегледаних извора</a> · Esc за затварање</div>`,'search-dialog');const input=document.getElementById('global-search');findSession={dialog,input,snapshot,opener,exact,exactStatus:null};if(early){findSession.early=early;if(typeof early.initialQuery==='string')input.value=early.initialQuery;}bindSearchKeys(dialog);if(snapshot.prepare&&typeof setTimeout==='function')setTimeout(()=>{if(findSession?.snapshot===snapshot)snapshot.prepare();},60);if(small)dialog.querySelector('#global-search-whole')?.addEventListener('click',()=>{if(findSession?.dialog!==dialog||!dialog.open)return;const carry={value:input.value,hash:location.hash,generation:searchIntentGeneration};dialog.close();searchModal(opener,carry);});if(transfer&&transfer.hash===location.hash&&transfer.generation===searchIntentGeneration&&typeof transfer.value==='string'&&transfer.value){input.value=transfer.value;input.dispatchEvent(new Event('input',{bubbles:true}));}const expand=dialog.querySelector('#global-search-expand');expand?.addEventListener('click',expandGlobalSearch);updateGlobalSearchStatus();input.focus();if(expand&&explicitSearchRegistryLoad)updateGlobalSearchRegistry(findSession,expand,explicitSearchRegistryLoad);if(early){const session=findSession;if(early.index){renderEarlyFindCurrent(session);
      const focus=early.initialFocus,preview=document.getElementById('search-results')?.querySelector?.('[data-find-preview]');
      if(focus&&earlyFindCurrent(session)&&preview){const matches=[...preview.querySelectorAll('a.search-result')].filter(a=>a.dataset?.resultType===focus.type&&a.dataset?.resultId===focus.id&&a.getAttribute('href')===focus.href);if(matches.length===1)matches[0].focus();}
    }else beginEarlyFind(session);}}
  function setGlobalSearchRegistryStatus(session,button,text){
    button.textContent=text;localize(button);
    const status=session.dialog.querySelector('#global-search-registry-status');
    if(status){status.textContent=text;localize(status);}
  }
  function expandGlobalSearch(event){
    const button=event.currentTarget,session=findSession;
    if(!session||button.getAttribute('aria-disabled')==='true')return;
    if(!explicitSearchRegistryLoad)explicitSearchRegistryLoad=refreshWholeRegistry(true).finally(()=>{explicitSearchRegistryLoad=null;});
    return updateGlobalSearchRegistry(session,button,explicitSearchRegistryLoad);
  }
  async function updateGlobalSearchRegistry(session,button,request){
    button.setAttribute('aria-disabled','true');
    setGlobalSearchRegistryStatus(session,button,'Учитава се цео регистар функција…');
    await request;
    if(findSession!==session||!session.dialog.open)return;
    if(!wholeRegistryPayload){
      button.removeAttribute('aria-disabled');
      setGlobalSearchRegistryStatus(session,button,'Регистар није учитан. Покушајте поново.');
      return;
    }
    session.snapshot=findSnapshot(D);session.exact=createFindNumberResolver(D);
    session.input.dispatchEvent(new Event('input',{bubbles:true}));
    setGlobalSearchRegistryStatus(session,button,'Цео регистар функција је укључен');
  }
  function findSnapshot(data){
    if(!window.DOSIJE_SEARCH?.search)return createFindSnapshot(data);
    const legacy=createFindSnapshot(data);let own=null;
    const find=query=>{
      if(!normalizeSearch(query))return legacy(query);
      own??=rankedFindIndex(data);
      return Object.assign(window.DOSIJE_SEARCH.search(own,query),{ranked:true,archive:own.archive});
    };
    find.prepare=()=>{own??=rankedFindIndex(data);};
    return find;
  }
  function bindSearchKeys(dialog){
    if(typeof dialog?.addEventListener!=='function')return;
    dialog.addEventListener('keydown',event=>{
      if(event.isComposing||findSession?.dialog!==dialog||!dialog.open)return;
      const input=findSession.input,results=dialog.querySelector('#search-results'),key=event.key;
      if(!results||!['ArrowDown','ArrowUp','Enter'].includes(key)){
        if(key?.length===1&&(key!==' '||event.target?.tagName!=='BUTTON')&&event.target!==input&&!event.ctrlKey&&!event.metaKey&&!event.altKey)input?.focus?.();
        return;
      }
      const keyRoot=findSession.early&&results.querySelector?.('[data-find-preview]')?.hidden?(results.querySelector('[data-find-ranked]')||results):results;
      const items=[...keyRoot.querySelectorAll('a.search-result,a.search-more,a.search-all')];
      if(!items.length)return;
      if(key==='Enter'){if(event.target===input){
        event.preventDefault();
        const authoritative=findSession.early?.rankState==='ready'?results.querySelector?.('[data-find-ranked]')?.querySelectorAll('a.search-result,a.search-more,a.search-all')[0]:null;
        (authoritative||items[0]).click();
      }return;}
      event.preventDefault();
      const at=items.indexOf(document.activeElement),next=key==='ArrowDown'?Math.min(at+1,items.length-1):at-1;
      if(next<0)input?.focus?.();else items[next].focus();
    });
  }
  function createFindNumberResolver(data){
    const lookup=window.DOSIJE_DOCUMENT_NUMBER_LOOKUP,render=window.DOSIJE_FIND_DOCUMENT_NUMBER?.render;
    if(typeof lookup?.parse!=='function'||typeof lookup?.create!=='function'||typeof render!=='function')return ()=>null;
    return query=>{
      try{
        const parsed=lookup.parse(query);
        if(!parsed)return null;
        if(parsed.state!=='valid')return render({status:'invalid'});
        let sources;
        const result=lookup.create({current:()=>({sources:(sources=data.sources),context:window.DOSIJE_SOURCE_REVIEW_DATA})})?.query(query);
        const number=result?.nativeNumber||parsed.number;
        if(result?.state==='exact'&&result.automaticGraphFacts===0){
          const prefix='#/izvori?source=';
          const id=typeof result.href==='string'&&result.href.startsWith(prefix)?decodeURIComponent(result.href.slice(prefix.length)):'';
          const row=id&&sources?.find(source=>source?.id===id);
          if(row)return render({status:'exact',number,record:{href:result.href,title:row.title,publisher:row.publisher}});
        }
        const status=({'ambiguous-or-held':'ambiguous','no-match-in-reviewed-index':'unmatched'})[result?.state]||'unavailable';
        return render({status,number});
      }catch{return render({status:'unavailable'});}
    };
  }
  function createFindSnapshot(data){
    const sourceIds=new Map(),recordIds=new Map(),needles=[];
    const actors=Array.isArray(data.entities)?data.entities:[],cases=Array.isArray(data.cases)?data.cases:[];
    for(const source of data.sources)if(typeof source?.id==='string'&&source.id)sourceIds.set(source.id,(sourceIds.get(source.id)||0)+1);
    for(const group of [actors,cases])for(const row of group)if(typeof row?.id==='string')recordIds.set(row.id,(recordIds.get(row.id)||0)+1);
    const rows=new Array(6*(sourceIds.size+recordIds.size));let length=0;
    const append=(group,id,title,description,kind,image)=>{rows[length++]=group;rows[length++]=id;rows[length++]=title;rows[length++]=description;rows[length++]=kind;rows[length++]=image;};
    // Fixed-width tuples are private and never mutated; any nonprimitive display value is
    // snapshotted as a string rather than retaining a reference to live data.
    const value=x=>x==null||typeof x==='string'||typeof x==='number'||typeof x==='boolean'?x:String(x);
    for(const e of actors)if(typeof e?.id==='string'&&e.id.trim()&&recordIds.get(e.id)===1){try{append(0,e.id,value(e.name),value(e.role),value(e.type),e.image?String(e.image):'');}catch{}}
    for(const c of cases)if(typeof c?.id==='string'&&c.id.trim()&&recordIds.get(c.id)===1){try{append(1,c.id,value(c.title),value(c.subtitle),null,'');}catch{}}
    for(const source of data.sources)if(typeof source?.id==='string'&&source.id&&sourceIds.get(source.id)===1){try{append(2,source.id,value(source.title),value(source.publisher),null,'');}catch{}}
    let completed=null;
    return query=>{
      const q=normalizeSearch(query),limit=q?25:7,results=[];
      const candidates=q&&completed&&q.startsWith(completed.q)?completed.indices:null;
      const end=candidates?candidates.length:length/6, accepted=[];
      let cursor=0;
      for(;cursor<end&&results.length<limit;cursor++){
        const i=candidates?candidates[cursor]:cursor*6;
        const group=rows[i],id=rows[i+1],title=rows[i+2],description=rows[i+3],kind=rows[i+4],image=rows[i+5];
        if(q&&!(needles[i/6]??=normalizeSearch(title+' '+description+' '+(group===2?id:''))).includes(q))continue;
        let key;try{key=encodeURIComponent(id);}catch{continue;}
        const route=group===1||kind==='case'?'slucaj':kind==='person'?'osoba':'subjekt';
        const url=group===2?'#/izvori?source='+key:'#/'+route+'/'+key+'?source-reference=encoded';
        if(q)accepted.push(i);
        results.push({title,description,image,url,type:group===1?'Случај':group===2?'Извор':kindName(kind)});
      }
      // Only exhaustive scans are safe to reuse. Narrowing cannot add a match.
      if(q&&cursor===end)completed={q,indices:accepted};
      return results;
    };
  }
  function searchResults(query,snapshot){
    const results=snapshot(query);
    if(results&&results.ranked)return rankedSearchHtml(results,false);
    return results.length?results.map(r=>`<a class="search-result" href="${esc(r.url)}" ${r.external?'target="_blank" rel="noopener noreferrer"':''}>${r.image?`<img src="${esc(r.image)}" alt="">`:`<span class="result-icon">${icon('file',17)}</span>`}<div><strong>${esc(r.title)}</strong><small>${esc(r.type)} · ${esc(r.description)}</small></div></a>`).join(''):empty('Ништа под тим именом.','Пробајте део имена или други појам.');
  }
  // Ranked Find (search-rank.js): one index per loaded data set, kept for an open session.
  let rankedFindCache=null;
  function rankedFindIndex(data){
    const api=window.DOSIJE_SEARCH;
    if(!api)return null;
    const archive=typeof window.DOSIJE_ARCHIVE_VIEW?.loaded==='function'?window.DOSIJE_ARCHIVE_VIEW.loaded():null;
    const key=[data.entities,data.cases,data.sources,data.relations,archive?.rows];
    const sizes=key.map(x=>Array.isArray(x)?x.length:-1).join(',');
    if(rankedFindCache&&rankedFindCache.sizes===sizes&&rankedFindCache.key.every((x,i)=>x===key[i]))return rankedFindCache.index;
    const index=api.buildIndex(data,{archive});
    rankedFindCache={key,sizes,index};
    return index;
  }
  const searchHref=(query,kind)=>'#/pretraga?q='+encodeURIComponent(String(query).trim().slice(0,200))+(kind?'&vrsta='+encodeURIComponent(kind):'');
  function rankedSearchItem(hit,namesake){
    const r=hit.row,api=window.DOSIJE_SEARCH;
    const type=r.group==='case'?'Случај'+(r.status?' · '+r.status:''):r.group==='source'?'Извор'+(r.date?' · '+r.date.slice(0,10):''):r.group==='archive'?'Чланак'+(r.date?' · '+r.date.slice(0,10):''):kindName(r.kind);
    const about=namesake?api.distinguish(r):r.description;
    const short=text=>{const value=String(text||'');return value.length>160?value.slice(0,157).trimEnd()+'…':value;};
    const events=(hit.events||[]).slice(0,2).map(e=>`<small class="search-event">${esc(e.date)} · ${esc(short(e.text))}</small>`).join('');
    const external=r.external?' target="_blank" rel="noopener noreferrer"':'';
    return `<a class="search-result" href="${esc(r.url)}"${external}${namesake?' data-namesake-grouped=""':''}>${r.image?`<img src="${esc(r.image)}" alt="" loading="lazy">`:`<span class="result-icon">${icon('file',17)}</span>`}<div><strong>${esc(r.title)}${r.external?' ↗':''}</strong><small>${esc(type)}${about?' · '+esc(short(about)):''}</small>${events}</div></a>`;
  }
  function rankedSearchHtml(result,full,only=''){
    const api=window.DOSIJE_SEARCH,query=result.query.trim();
    let hits=result.hits;
    if(only)hits=hits.filter(hit=>hit.group===only);
    const notice=result.year?`<p class="search-notice">${result.yearMatched?'Година '+esc(result.year)+': приказани су записи са догађајем или објавом у тој години.':'Нема записа са догађајем у '+esc(result.year)+'. години; приказани су сви погоци за остатак упита.'}</p>`:'';
    if(!hits.length)return notice+empty('Ништа под тим именом.','Пробајте део имена, друго писмо или упит без године.');
    const limits=full?{default:200,namesake:Infinity}:{person:6,organization:4,case:4,archive:4,source:4,namesake:4};
    const parts=api.sections({...result,hits},limits).map(section=>{
      const items=section.items.map(item=>item.namesake?`<div class="search-namesakes" data-namesake-group=""><p class="search-namesakes-head"><strong>${esc(item.name)}</strong> · ${item.total} записа са истим именом. Не спајамо их: разликују се по функцији, месту и годинама.</p>${item.hits.map(hit=>rankedSearchItem(hit,true)).join('')}${item.total>item.hits.length?`<a class="search-more" href="${esc(searchHref(item.name,section.key))}">Још ${item.total-item.hits.length} са истим именом</a>`:''}</div>`:rankedSearchItem(item,false)).join('');
      const listed=section.items.reduce((n,item)=>n+(item.namesake?item.total:1),0);
      const more=full?(section.total>listed?`<p class="search-notice">Приказано првих ${listed} од ${section.total} у овом одељку. Сузите упит или додајте годину.</p>`:''):section.total>listed?`<a class="search-more" href="${esc(searchHref(query,section.key))}">Још ${section.total-listed} у одељку ${esc(section.label)}</a>`:'';
      return `<section class="search-section" aria-label="${esc(section.label)}"><h3 class="search-section-title">${esc(section.label)} <span>${section.total}</span></h3>${items}${more}</section>`;
    }).join('');
    const archiveNote=!full&&!result.archive&&archiveEnabled()?`<p class="search-notice">Наслови из архиве чланака улазе у претрагу када се архива учита; укључите их на страници <a href="${esc(searchHref(query))}">свих резултата</a>.</p>`:'';
    const all=full?'':`<a class="search-all" href="${esc(searchHref(query))}">Сви резултати (${hits.length}) →</a>`;
    return `<div class="ranked-search" data-total="${hits.length}">${notice}${parts}${all}${archiveNote}</div>`;
  }
  let publicNavigationFlight=null,publicNavigationRevision=null;
  let publicNavigationMarker=null,publicNavigationFailure=null,publicNavigationEarlyMarker=null,publicNavigationEarlyHost=null,publicNavigationEarlyReceipt=null;
  const publicNavigationTransportMarker=()=>document.querySelector?.('meta[name="dosije-public-navigation-search-gzip"]')?.content??null;
  // Leaving the route is an explicit new navigation opportunity, even for ABA.
  globalThis.addEventListener?.('hashchange',()=>{publicNavigationFailure=null;});
  const publicNavigationEnabled=()=>document.querySelector('meta[name="dosije-public-navigation-search"]')?.content==='1';
  const publicNavigationQueryLimit=200;
  const publicNavigationQueryNotice=()=>'<p role="status">Упит је предугачак. Највише 200 знакова за навигациону претрагу.</p>';
  function publicNavigationSearchSection(query,only,rawQuery=query){
    if(!publicNavigationEnabled()||only)return '';
    if(typeof rawQuery==='string'&&rawQuery.length>publicNavigationQueryLimit)return publicNavigationQueryNotice();
    if(!query)return '';
    return '<section id="public-navigation-search-results" data-query="'+esc(query)+'" aria-live="polite"><h2>Тачни трагови и записи</h2><p role="status">Учитавање навигационе претраге…</p></section>';
  }
  async function mountPublicNavigationSearch(){
    const host=document.getElementById('public-navigation-search-results'),hash=location.hash,revision=D.meta?.revision;
    if(!host||hash.split('?')[0]!=='#/pretraga'||!host.dataset.query||!revision||!publicNavigationEnabled())return;
    const query=host.dataset.query,params=new URLSearchParams(hash.split('?')[1]||''),marker=publicNavigationTransportMarker();
    const earlyMarker=D.signs&&typeof earlyNavigationAvailable==='function'&&earlyNavigationAvailable()?earlyNavigationMarker():null,scope=JSON.stringify([revision,marker,earlyMarker,hash]);
    const current=()=>location.hash===hash&&document.getElementById('public-navigation-search-results')===host&&host.isConnected&&D.meta?.revision===revision&&publicNavigationEnabled()&&publicNavigationTransportMarker()===marker&&(!earlyMarker||earlyNavigationMarker()===earlyMarker);
    const failed=retry=>{
      if(!current())return;
      host.innerHTML='<p role="status">Навигациона претрага није доступна; постојећа претрага остаје испод.</p>'+(retry?'<button type="button" class="button secondary" data-public-navigation-retry>Покушајте поново</button>':'');
      localize(host);
      if(retry)host.querySelector?.('[data-public-navigation-retry]')?.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        if(current()&&publicNavigationFailure===scope){publicNavigationFailure=null;void mountPublicNavigationSearch();}
      },{once:true});
    };
    const rawQuery=params.get('q');
    if(typeof rawQuery!=='string'||rawQuery.length>publicNavigationQueryLimit){
      if(current()){host.innerHTML=publicNavigationQueryNotice();localize(host);}return;
    }
    if(rawQuery.trim()!==query)return;
    if(typeof window.DOSIJE_PUBLIC_NAVIGATION_SEARCH?.load!=='function'){
      const state=typeof viewAssets!=='undefined'?viewAssets.get('public-navigation-search.js'):null;
      if(state==='failed'||state==='ready')failed(false);
      return;
    }
    if(publicNavigationRevision!==revision||publicNavigationMarker!==marker||publicNavigationEarlyMarker!==earlyMarker){publicNavigationRevision=revision;publicNavigationMarker=marker;publicNavigationEarlyMarker=earlyMarker;publicNavigationFlight=null;publicNavigationFailure=null;publicNavigationEarlyHost=null;publicNavigationEarlyReceipt=null;}
    if(earlyMarker&&publicNavigationEarlyHost!==host){
      publicNavigationEarlyHost=host;
      if(publicNavigationEarlyReceipt?.path===D.signs&&validEarlyNavigationReceipt(publicNavigationEarlyReceipt,{revision,marker:earlyMarker}))publicNavigationFlight=Promise.resolve(publicNavigationEarlyReceipt.index);
      else publicNavigationFlight=null;
    }
    if(publicNavigationFailure===scope){failed(true);return;}
    if(publicNavigationFailure!==null)publicNavigationFailure=null;
    if(!publicNavigationFlight){
      // The small search already holds people and organizations: only events, places, years and Lupa signs are missing.
      const view=window.DOSIJE_PUBLIC_NAVIGATION_SEARCH;
      const ordinary=()=>D.signs?window.DOSIJE_LIGHT.signs(D.signs).then(view.create).catch(()=>view.load(fetch,{marker})):view.load(fetch,{marker});
      const flight=(earlyMarker&&typeof window.DOSIJE_LIGHT?.earlyNavigation==='function'?
        window.DOSIJE_LIGHT.earlyNavigation({hash,revision,current}).then(receipt=>{
          if(!current()||receipt?.path!==D.signs||!validEarlyNavigationReceipt(receipt,{revision,marker:earlyMarker}))throw Error('Early navigation does not match the active signs');
          publicNavigationEarlyReceipt=receipt;return receipt.index;
        }).catch(error=>{if(!current())throw error;return ordinary();}):ordinary()).then(index=>{
        if(index.revision!==revision){const error=Error('Search edition mismatch');if(marker!==null)error.code='DOSIJE_NAV_IMMUTABLE';throw error;}return index;
      });
      publicNavigationFlight=flight;
      flight.catch(()=>{if(publicNavigationFlight===flight)publicNavigationFlight=null;});
    }
    try{
      const index=await publicNavigationFlight;if(!current())return;
      const hits=index.search(query,20),selection=params.getAll('pregled');
      let details='';
      if(selection.length){
        let validEncoding=false;
        try{validEncoding=hash.split('?').length===2&&!/[\x00-\x1f\x7f]/.test(decodeURIComponent((hash.split('?')[1]||'').replace(/\+/g,' ')));}catch{}
        const item=selection.length===1?index.detail(selection[0]):null;
        if(validEncoding&&params.getAll('q').length===1&&item&&!item.direct&&hits.some(r=>r.type+':'+r.id===selection[0])){
          details='<article class="public-navigation-search-detail" data-result-id="'+esc(selection[0])+'"><h3>'+esc(item.title)+'</h3><p data-original-source>'+esc(item.description)+'</p><p>Врста записа: '+(item.type==='municipality'?'Општина':'Траг Лупе')+'</p><p role="status">Пуни приказ није укључен у ово издање. Ово је проверен навигациони запис, не доказ кривице.</p><ul>'+item.sources.map(([title,publisher,url])=>'<li><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><span translate="no" data-exact-source-id>'+esc(title)+'</span></a> · <span translate="no" data-exact-source-id>'+esc(publisher)+'</span> · '+(item.captureDate?'Датум архивског снимка: '+esc(item.captureDate):'датум није доступан')+'</li>').join('')+'</ul></article>';
        }else details='<p role="status">Изабрани запис није једнозначно доступан у овом упиту.</p>';
      }
      host.innerHTML='<h2>Тачни трагови и записи</h2>'+details+hits.map(r=>'<a class="public-navigation-search-result search-result" data-result-type="'+esc(r.type)+'" data-result-id="'+esc(r.id)+'" href="'+esc(r.href)+'"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.typeLabel)+' · '+esc(r.why)+(r.direct===false?' · Сажетак са извором; пуни приказ није у издању.':'')+'</small></div></a>').join('')+(!hits.length?'<p role="status">'+(D.signs?'Нема догађаја, општине ни трага Лупе под тим речима. Људи и организације су у списку испод.':'Нема прецизних навигационих погодака.')+'</p>':'');
      localize(host);
    }catch(error){if(current()){
      const immutable=marker!==null&&error?.code==='DOSIJE_NAV_IMMUTABLE';
      if(immutable)publicNavigationFailure=scope;
      failed(immutable);
    }}
  }
  function searchPage(){
    const params=new URLSearchParams(location.hash.split('?')[1]||''),rawQuery=params.get('q'),query=String(rawQuery||'').slice(0,200).trim();
    const valid=(window.DOSIJE_SEARCH?.SECTIONS||[]).map(([key])=>key),only=valid.includes(params.get('vrsta'))?params.get('vrsta'):'';
    const form=`<form class="search-page-form" id="search-page-form" role="search"><label class="field-search">${icon('search',14)}<input id="search-page-input" name="q" type="search"${publicNavigationEnabled()?' maxlength="200"':''} value="${esc(query)}" aria-label="Претрага базе" placeholder="Име, компанија, случај, година..." autocomplete="off"></label><button class="button" type="submit">Претражи</button></form>`;
    const header=pageHeader('ПРЕТРАГА',query?'Резултати за „'+esc(query)+'“':'Претрага базе','Рангирано: прво тачно и почетно поклапање имена, затим уређени записи са случајевима, изворима, везама и скорашњим догађајима пре голих регистарских редова. Ћирилица и латиница, са или без квачица. Додајте годину („Вучић 2019“) да видите догађаје из те године.');
    if(!window.DOSIJE_SEARCH)return header+form+publicNavigationSearchSection(query,only,rawQuery)+'<p role="status">Рангирана претрага није учитана. Освежите страницу.</p>';
    if(!query)return header+form+publicNavigationSearchSection(query,only,rawQuery)+'<p class="search-notice">Упишите име, назив, случај или кључну реч. Адреса ове странице се може поделити.</p>';
    const compact=routeSlice?.compactSearch;
    if(compact&&(!compactSearchResult||compactSearchResult.hash!==location.hash||compactSearchResult.edition!==D.meta?.revision))return header+form+lupaSearchLink(query)+publicNavigationSearchSection(query,only,rawQuery)+'<p role="status" data-compact-rank-pending>Учитавање рангиране претраге…</p>';
    const index=compact?{archive:compactSearchResult.indexArchive}:rankedFindIndex(D),result=compact?{...compactSearchResult.result,ranked:true,archive:index.archive}:{...window.DOSIJE_SEARCH.search(index,query),ranked:true,archive:index.archive};
    const counts=new Map();for(const hit of result.hits)counts.set(hit.group,(counts.get(hit.group)||0)+1);
    const filters=`<nav class="search-filter" aria-label="Врста записа"><a href="${esc(searchHref(query))}"${only?'':' aria-current="page"'}>Све <span>${result.hits.length}</span></a>${window.DOSIJE_SEARCH.SECTIONS.filter(([key])=>counts.get(key)).map(([key,label])=>`<a href="${esc(searchHref(query,key))}"${only===key?' aria-current="page"':''}>${esc(label)} <span>${counts.get(key)}</span></a>`).join('')}</nav>`;
    const archive=archiveEnabled()&&!index.archive?'<p class="search-notice"><button type="button" class="button secondary" data-action="search-load-archive">Укључи наслове из архиве чланака</button> Учитава јавну архиву (наслов, медиј, датум и линк).</p>':'';
    return header+form+lupaSearchLink(query)+publicNavigationSearchSection(query,only,rawQuery)+filters+archive+rankedSearchHtml(result,true,only);
  }
  function pathSourceIndex(){
    const ids=new Map(),urls=new Map();
    for(const row of Array.isArray(D.sources)?D.sources:[]){const id=row?.id,url=row?.url;ids.set(id,ids.has(id)?null:row);urls.set(url,(urls.get(url)||0)+1);}
    return {ids,urls};
  }
  function pathSourceResolution(relation,getIndex=pathSourceIndex){
    const refs=relation?.sourceIds;
    if(!Array.isArray(refs)||!refs.length)return {listed:false,links:[],unresolved:false};
    const seen=new Set(),links=[];let unresolved=false,index;
    for(const id of refs){
      if(typeof id!=='string'||!id){unresolved=true;continue;}
      if(seen.has(id))continue;seen.add(id);
      index??=getIndex();
      const source=index.ids.get(id);
      if(!source||index.urls.get(source.url)!==1){unresolved=true;continue;}
      try{const u=new URL(source.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('unusable source');
        links.push({href:'#/izvori?source='+encodeURIComponent(id),label:source.publisher||source.title||id});
      }catch{unresolved=true;}
    }
    return {listed:true,links,unresolved};
  }
  function pathSourceLinks(relation,resolution=pathSourceResolution(relation)) {
    if(!resolution.listed)return '<p>Извори овог односа нису наведени у употребљивом облику. То не доказује да извори не постоје.</p>';
    return resolution.links.map(link=>'<a class="timeline-source" href="'+esc(link.href)+'">'+esc(link.label)+' · преглед извора</a>').join(' ')+(resolution.unresolved?'<p>Део наведених извора није једнозначно разрешен у учитаној бази или адреса није употребљива; линк није претпостављен.</p>':'');
  }
  function networkHeldPeriod(r){
    const precision=r.metadata?.validity?.precision;
    return precision==='OPEN'||precision==='UNKNOWN'||networkConflictingPeriods(r);
  }
  function networkConflictingPeriods(r){
    const declared=r.metadata?.validity;
    const rawFrom=r.validFrom??declared?.from;
    const rawTo=r.validTo??declared?.to;
    if((declared?.from!=null&&r.validFrom!=null&&declared.from!==r.validFrom)||(declared?.to!=null&&r.validTo!=null&&declared.to!==r.validTo))return true;
    if(rawFrom==null||rawTo==null||typeof r.period!=='string')return false;
    const legacy=relationWindow({period:r.period}),structured=relationWindow({validFrom:rawFrom,validTo:rawTo});
    return Boolean(legacy&&!legacy.uncertain&&structured&&!structured.uncertain&&
      (legacy.from!==structured.from||legacy.to!==structured.to));
  }
  function networkRecordedScope(r){
    if(!state.graphCompare&&(!state.graphYear||state.graphYear==='all'))return '';
    if(networkConflictingPeriods(r))return 'Различити унети периоди: година везе није једнозначна';
    if(relationPeriodUnknown(r,true))return 'Период није утврђен';
    if(state.graphCompare)return ({before:'Само у приказу за '+state.graphBefore,after:'Само у приказу за '+state.graphAfter,both:'У оба годишња приказа'})[relationComparison(r,true)]||'Ван изабраних година';
    return !state.graphYear||state.graphYear==='all'?'':'Унети период обухвата део '+state.graphYear+'. године';
  }
  function annualPathWindow(r,year){
    if(networkHeldPeriod(r))return false;
    const span=relationWindow(r);
    return !!span&&!span.uncertain&&span.from<=Number(year)&&span.to>=Number(year);
  }
  function shortestPath(start,end,includeAlternative=false,year=null){
    if(!Array.isArray(D.entities)||!Array.isArray(D.relations))return null;
    const counts=new Map();for(const e of D.entities){if(e&&typeof e.id==='string'&&e.id.trim())counts.set(e.id,(counts.get(e.id)||0)+1);}
    const valid=id=>typeof id==='string'&&counts.get(id)===1&&E.get(id)?.id===id&&!C.has(id);
    if(!valid(start)||!valid(end)||year!==null&&!validNetworkYear(year))return null;
    if(start===end)return [];
    const relationCounts=new Map();for(const r of D.relations){if(r&&typeof r.id==='string'&&r.id.trim())relationCounts.set(r.id,(relationCounts.get(r.id)||0)+1);}
    const adjacency=new Map();for(const r of D.relations){if(!r||relationCounts.get(r.id)!==1||!valid(r.from)||!valid(r.to))continue;
      if(year!==null&&!annualPathWindow(r,year))continue;
      for(const [a,b] of [[r.from,r.to],[r.to,r.from]]){if(!adjacency.has(a))adjacency.set(a,[]);adjacency.get(a).push({next:b,relation:r});}}
    let sources;const resolutions=new Map(),getIndex=()=>sources??=pathSourceIndex();
    const resolution=r=>{if(!resolutions.has(r.id))resolutions.set(r.id,pathSourceResolution(r,getIndex));return resolutions.get(r.id);};
    const compareCodepoints=(a,b)=>{const x=[...a],y=[...b];for(let i=0;i<Math.min(x.length,y.length);i++){const d=x[i].codePointAt(0)-y[i].codePointAt(0);if(d)return d;}return x.length-y.length;};
    const preferred=(a,b)=>{if(!b)return true;if(a.missing!==b.missing)return a.missing<b.missing;for(let i=0;i<a.path.length;i++){const d=compareCodepoints(a.path[i].id,b.path[i].id);if(d)return d<0;}return false;};
    const limit=includeAlternative?2:1;
    let layer=new Map([[start,[{path:[],missing:0}]]]);const earlier=new Set([start]);
    for(let depth=1;depth<=4&&layer.size;depth++){
      const next=new Map();
      for(const [id,options] of layer)for(const current of options)for(const edge of adjacency.get(id)||[]){
        if(earlier.has(edge.next)||year!==null&&!resolution(edge.relation).links.length)continue;
        const candidate={path:[...current.path,edge.relation],missing:current.missing+(resolution(edge.relation).links.length?0:1)};
        const choices=next.get(edge.next)||[], before=choices.findIndex(known=>preferred(candidate,known));
        if(before<0)choices.push(candidate);else choices.splice(before,0,candidate);
        if(choices.length>limit)choices.pop();
        next.set(edge.next,choices);
      }
      if(next.has(end)){
        const paths=next.get(end).map(candidate=>candidate.path.map(relation=>({relation,sourceResolution:resolution(relation)})));
        return includeAlternative?paths:paths[0];
      }
      for(const id of next.keys())earlier.add(id);
      layer=next;
    }
    return null;
  }
  function networkReadingSequence(path,start,end){
    if(typeof start!=='string'||!start||typeof end!=='string'||!end||!Array.isArray(path)||!path.length||path.length>4||start===end||E.get(start)?.id!==start||E.get(end)?.id!==end)return null;
    const order=[start],seen=new Set(order);
    for(const step of path){
      const r=step?.relation,at=order[order.length-1];
      if(!r||r.from!==at&&r.to!==at)return null;
      const next=r.from===at?r.to:r.from;
      if(typeof next!=='string'||!next||seen.has(next)||E.get(next)?.id!==next)return null;
      seen.add(next);order.push(next);
    }
    return order[order.length-1]===end?order:null;
  }
  function networkPathYears(hash){
    if(!/^#\/mreza(?:[/?]|$)/.test(hash))return [null];
    const scope=networkDateRoute(hash);
    if(!scope)return null;
    return scope.compare?[String(scope.before),String(scope.after)].filter((year,i,all)=>all.indexOf(year)===i):[scope.year==='all'?null:scope.year];
  }
  function pathModal(){
    const entities=Array.isArray(D.entities)?D.entities:[];
    const counts=new Map();for(const entity of entities){if(typeof entity?.id==='string'&&entity.id.trim())counts.set(entity.id,(counts.get(entity.id)||0)+1);}
    const actors=entities.filter(entity=>entity&&counts.get(entity.id)===1&&E.get(entity.id)?.id===entity.id&&!C.has(entity.id));
    const options=actors.map(e=>`<option value="${esc(e.id)}">${esc(e.name||e.id)}</option>`).join('');
    modal(`<div class="modal-header"><div><h2 id="modal-title">Како су повезани?</h2><p>Претрага целог учитаног графа у највише четири корака, независно од странице и других филтера мапе.</p></div><button class="modal-close" data-action="close" aria-label="Затвори">${icon('close',20)}</button></div><div class="modal-body"><form id="path-form"><label class="form-field"><span>Први субјект</span><select name="from">${options}</select></label><label class="form-field"><span>Други субјект</span><select name="to">${options}</select></label><button class="button" type="submit">${icon('network',15)} Пронађи пут</button></form><div id="path-result" class="saved-section" role="region" aria-label="Резултат претраге путање" aria-live="polite" aria-atomic="true"></div><p class="local-note">Пронађена путања је траг за читање извора. Не утврђује заједничку намеру, контролу или кривичну одговорност. Смер и значење сваког односа стоје посебно.</p></div>`);
    document.querySelector('#path-form select[name="from"]').setAttribute('aria-label','Први субјект');
    document.querySelector('#path-form select[name="to"]').setAttribute('aria-label','Други субјект');
    if(actors.some(e=>e.id===state.graphFocus))document.querySelector('#path-form select[name="from"]').value=state.graphFocus;
    const fromSelect=document.querySelector('#path-form select[name="from"]'),toSelect=document.querySelector('#path-form select[name="to"]');
    const preferred=actors.find(e=>e.id==='sinisa-mali'&&e.id!==fromSelect.value)||actors.find(e=>e.id!==fromSelect.value);
    if(preferred)toSelect.value=preferred.id;
  }
  function organizePersonDossier(){
    for(const block of document.querySelectorAll('.person-profile .dossier-grid > .dossier-block')){
      const details=document.createElement('details'),summary=document.createElement('summary');
      details.className='profile-dossier-fold';summary.textContent=block.querySelector('h4')?.textContent||'Записи';
      block.before(details);details.append(summary,block);
    }
  }
  // What a list route can do with its own small data; every other action first loads the whole graph.
  function lightAction(name){
    if(!routeSlice.light)return false;
    if(routeSlice.compactSearch&&name==='search-load-archive')return true;
    if(['close','add','save','export','delete-draft','inbox-draft'].includes(name)||name.startsWith('contribute')&&name!=='contribute-questions-more'||name.startsWith('follow-'))return true;
    if(lightNetwork()&&(name.startsWith('zoom-')||['graph-next','graph-prev','graph-back','graph-all-years'].includes(name)))return true;
    if(routeSlice.light==='network'&&name==='filter')return true;
    if(routeSlice.light==='profile'&&['gcard-edge','load-declaration-items'].includes(name))return true;
    return routeSlice.light==='overview'&&['directory-prev','directory-next','filter'].includes(name);
  }
  const wholeDirectoryFields=new Set(['directory-search','directory-category','directory-party','directory-related-query','directory-related','directory-entity-category','directory-organization-facet']);
  // One step from an actor is in its record; another step or one case needs everyone's ties.
  const wholeNetworkFields=new Set(['graph-depth','graph-case','graph-kind']);
  const wholeDirectoryWaits=new Map();
  function wantWholeDirectory(event){
    const field=event.target,ties=routeSlice?.light==='profile'&&wholeNetworkFields.has(field.id);
    if(!ties&&(routeSlice?.light!=='directory'||!wholeDirectoryFields.has(field.id)))return;
    event.stopImmediatePropagation();
    if(wholeDirectoryWaits.has(field))return;
    const at=location.hash,type=event.type,control=field.closest('.directory-control')||field.parentElement;
    wholeDirectoryWaits.set(field,type);
    // The message stands under the field in use: on a phone the list itself is below the screen.
    let note=control.querySelector('[data-whole-directory]');
    if(!note){note=document.createElement('small');note.dataset.wholeDirectory='';note.setAttribute('role','status');control.append(note);}
    note.textContent=(ties?'Учитава се цела мрежа.':'Учитава се цео списак.')+' На споријој вези то може да потраје…';localize(note);
    hydrateRouteSlice().then(async ok=>{
      wholeDirectoryWaits.delete(field);
      if(at!==location.hash||!field.isConnected)return;
      if(!ok){note.textContent=(ties?'Мрежа':'Списак')+' није '+(ties?'учитана':'учитан')+'. Проверите везу и покушајте поново.';localize(note);return;}
      // The role of an institution is known only after the register of functions is joined.
      if(field.id==='directory-organization-facet'){state.organizationFacet=field.value;await refreshWholeRegistry(true);}
      note.remove();
      if(field.isConnected)field.dispatchEvent(new Event(type,{bubbles:true}));
      maybeRefreshWholeRegistry();
    });
  }
  // The first map on the home page shows names and lines; what a line says and proves comes with the whole graph.
  document.addEventListener('click',event=>{
    const mark=routeSlice?.light==='home'&&event.target.closest('#home-map [data-node], #home-map [data-edge]');
    if(!mark)return;
    event.preventDefault();event.stopImmediatePropagation();
    const at=location.hash,{node,edge}=mark.dataset,status=sliceIntentStatus(document.getElementById('home-map-canvas')||mark,'Учитавање…');
    hydrateRouteSlice().then(ok=>{
      if(at!==location.hash)return;
      if(!ok){status.textContent='Учитавање није успело. Покушајте поново.';return;}
      status.remove();
      [...document.querySelectorAll(edge?'#home-map [data-edge]':'#home-map [data-node]')].find(item=>edge?item.dataset.edge===edge:item.dataset.node===node)?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    });
  },true);
  document.addEventListener('input',wantWholeDirectory,true);
  document.addEventListener('change',wantWholeDirectory,true);
  function mountOfficeExplorer(){
    const host=document.getElementById('office-explorer');if(!host||!window.DOSIJE_OFFICE_SCENE)return;
    if(!routeSlice){window.DOSIJE_OFFICE_SCENE.mount(host,D);return;}
    const details=host.closest('details');
    details?.addEventListener('toggle',()=>{
      if(!details.open||host.childElementCount)return;
      host.innerHTML='<p role="status">Учитавају се записи о функцијама…</p>';localize(host);
      hydrateRouteSlice().then(ok=>{
        if(!host.isConnected)return;
        if(ok){window.DOSIJE_OFFICE_SCENE.mount(host,D);localize(host);}
        else{host.innerHTML='';details.open=false;}
      });
    });
  }
  let municipalitySceneRevision=null,municipalitySceneHost=null,municipalitySceneDispose=null,municipalitySceneGeneration=0;
  function syncMunicipalityScene(route){
    if(route!=='opstine'){
      municipalitySceneGeneration++;municipalitySceneDispose?.();municipalitySceneDispose=null;municipalitySceneRevision=null;municipalitySceneHost=null;return;
    }
    const revision=D.registryGraph?.revision,host=document.getElementById('municipality-explorer');
    if(!revision||!host||!window.DOSIJE_MUNICIPALITY_SCENE||municipalitySceneRevision===revision&&municipalitySceneHost===host)return;
    municipalitySceneGeneration++;const generation=municipalitySceneGeneration;municipalitySceneDispose?.();municipalitySceneDispose=null;municipalitySceneRevision=revision;municipalitySceneHost=host;
    window.DOSIJE_MUNICIPALITY_SCENE.mount(host,D).then(dispose=>{
      if(location.hash.split('/')[1]!=='opstine'||municipalitySceneRevision!==revision||municipalitySceneHost!==host||municipalitySceneGeneration!==generation)dispose();
      else municipalitySceneDispose=dispose;
    }).catch(()=>{
      if(location.hash.split('/')[1]==='opstine'&&municipalitySceneRevision===revision&&municipalitySceneHost===host&&municipalitySceneGeneration===generation){host.innerHTML='<p role="alert">Општински приказ није учитан. Освежи страницу и покушај поново.</p>';}
    });
  }
  function routeRecordId(route, id, encoded = false) {
    const records = route === 'slucaj' ? C : ['osoba', 'subjekt'].includes(route) ? E : null;
    if (!records || (!encoded && records.has(id))) return id;
    try { const decoded = decodeURIComponent(id); return records.has(decoded) ? decoded : encoded ? undefined : id; }
    catch { return encoded ? undefined : id; }
  }
  let pendingReviewedSearchFocus='';
  function focusReviewedSearchResults(){
    if(!pendingReviewedSearchFocus)return;
    if(location.hash!==pendingReviewedSearchFocus){pendingReviewedSearchFocus='';return;}
    const query=document.getElementById('reviewed-source-query');
    const result=query?.getAttribute('aria-invalid')==='true'?query:document.getElementById('reviewed-source-results-count');
    if(!result)return;
    pendingReviewedSearchFocus='';if(result!==query)result.setAttribute('tabindex','-1');result.focus();
  }
  let pendingSourceEventFocus=null;
  function rememberSourceEventFocus(event){
    pendingSourceEventFocus=null;
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const link=event.target?.closest?.('.source-scene-event-references a[href]');
    if(!link||!app.contains(link)||link.hasAttribute('download'))return;
    const target=(link.getAttribute('target')||'').toLowerCase();
    if(target&&target!=='_self')return;
    const from=location.hash,params=new URLSearchParams(from.split('?')[1]||'');
    if(from.split('?')[0]!=='#/izvori'||params.getAll('source').length!==1)return;
    const sourceId=params.get('source'),href=link.getAttribute('href');
    const model=window.DOSIJE_SOURCES_SCENE?.sourceEventReferences?.({sourceId,sources:D.sources,cases:D.cases,caseIndex:C,datasetRevision:D.meta?.revision});
    const rows=model?.available?model.entries.filter(row=>row.href===href):[];
    if(rows.length!==1)return;
    const intent={from,href,sourceId,caseId:rows[0].caseId,eventIndex:rows[0].eventIndex};
    pendingSourceEventFocus=intent;
    queueMicrotask(()=>{if(event.defaultPrevented&&pendingSourceEventFocus===intent)pendingSourceEventFocus=null;});
  }
  function validateSourceEventHashChange(event){
    if(!pendingSourceEventFocus)return;
    try{
      if(new URL(event.oldURL).hash===pendingSourceEventFocus.from&&new URL(event.newURL).hash===pendingSourceEventFocus.href)return;
    }catch{}
    pendingSourceEventFocus=null;
  }
  function focusSourceEventReference(){
    const intent=pendingSourceEventFocus;pendingSourceEventFocus=null;
    if(!intent||location.hash!==intent.href)return;
    const model=window.DOSIJE_SOURCES_SCENE?.sourceEventReferences?.({sourceId:intent.sourceId,sources:D.sources,cases:D.cases,caseIndex:C,datasetRevision:D.meta?.revision});
    if(!model?.available||model.entries.filter(r=>r.href===intent.href&&r.caseId===intent.caseId&&r.eventIndex===intent.eventIndex).length!==1)return;
    const parts=location.hash.split('?')[0].slice(2).split('/');
    if(parts.length!==2||parts[0]!=='slucaj'||routeRecordId('slucaj',parts[1],true)!==intent.caseId)return;
    const buttons=[...app.querySelectorAll('button[data-scene-event][aria-pressed="true"]')].filter(b=>b.dataset.sceneEvent===String(intent.eventIndex));
    if(buttons.length===1)buttons[0].focus();
  }
  let pendingSliceHash=null;
  let pendingSliceEpoch=0,pendingSliceRetry=null;
  let pendingSliceRoute=false;
  function render(scroll=true) {
    if(routeSlice&&!activeSliceRoute()){
      if(routeSlice.compactSearch)retireCompactSearch();
      if(pendingSliceHash!==location.hash||!pendingSliceRoute){
        if(pendingSliceHash!==location.hash)pendingSliceEpoch++;
        pendingSliceHash=location.hash;pendingSliceRetry=null;
        if(!routeSlice.interactivePerson||!app.querySelector('[data-person-route-pending]')){
          const moveFocus=!!(document.activeElement&&app.contains?.(document.activeElement));
          app.innerHTML=shell('<p role="status" tabindex="-1" data-slice-route-pending>Учитавање…</p>',recordRouteSection(location.hash));
          localize(app);
          if(moveFocus)app.querySelector?.('[data-slice-route-pending]')?.focus?.({preventScroll:true});
        }
        document.title=tr('Учитавање…')+' | '+tr('Досије');
      }
      if(!pendingSliceRoute){
        const attemptEpoch=pendingSliceEpoch;
        pendingSliceRoute=true;
        leavingSlice=!!globalThis.DOSIJE_LIGHT&&!(routeSlice.compactSearch&&compactSearchFailed);
        hydrateRouteSlice().then(ok=>{
          pendingSliceRoute=false;
          if(ok||activeSliceRoute()){if(scroll)globalThis.scrollTo?.(0,0);render(scroll);} // the next page may first wait for its own files
          else{
            const direct=defaultRecordRoute(location.hash);
            if(direct&&(attemptEpoch!==pendingSliceEpoch||pendingSliceHash!==location.hash)){render(scroll);return;}
            const moveFocus=!!(document.activeElement&&app.contains?.(document.activeElement));
            app.innerHTML=shell((direct?'<h1>Запис није доступан</h1>':'')+'<p role="status" tabindex="-1" data-slice-route-failure>Учитавање није успело.'+(direct?' Запис није проверен.':'')+'</p><button type="button" data-action="retry-slice-route">Покушајте поново</button>',recordRouteSection(location.hash));
            localize(app);
            document.title=tr('Учитавање није успело.')+' | '+tr('Досије');
            pendingSliceRetry={hash:location.hash,epoch:pendingSliceEpoch,button:app.querySelector?.('[data-action="retry-slice-route"]')};
            if(moveFocus)app.querySelector?.('[data-slice-route-failure]')?.focus?.({preventScroll:true});
          }
        });
      }
      return;
    }
    if(pendingSliceHash!==null)pendingSliceEpoch++;
    pendingSliceHash=null;pendingSliceRetry=null;
    if(routeSlice?.compactSearch)syncCompactSearch();
    const parts=location.hash.replace(/^#\/?/,'').split('?')[0].split('/');const [route,rawId]=parts;const id=routeRecordId(route,rawId,new URLSearchParams(location.hash.split('?')[1]||'').get('source-reference')==='encoded');let content,section=route||'';const networkRouteScope=networkScopeForRender(route,location.hash);
    if(route!=='opstine')syncMunicipalityScene('');
    document.documentElement.classList.toggle('scene-mode',!route||route==='nalazi'||route==='istrazivanje'||route==='izvori'||route==='mreza'||route==='mediji'||(route==='imovina'&&!id)||route==='signali'||route==='hronologija'||route==='novac'||route==='ljudi'||route==='subjekti'||route==='slucajevi'||route==='opstine'||((route==='osoba'||route==='subjekt')&&E.has(id))||(route==='slucaj'&&C.has(id)));
    if(corpusAtlasMount){corpusAtlasMount();corpusAtlasMount=null;}
    if(investigationMount){investigationMount.destroy();investigationMount=null;}
    if(loadViewAssets(route)){app.innerHTML=shell(pageHeader('УЧИТАВАЊЕ','Отварамо истраживачки сто.','Додатни подаци учитавају се тек када отворите овај поглед.'),section);localize(app);return;}
    if(route==='ljudi')content=peoplePage();
    else if(route==='slucajevi')content=casesPage()+(conclusionsEnabled()?'<p class="archive-jump"><a href="#/zakljucci">Закључци из доказа у свим предметима →</a></p>':'')+(gapsEnabled()?'<p class="archive-jump"><a href="#/praznine">Празнине и противречности у хронологијама →</a></p>':'');
    else if(route==='doprinesi')content=doprinesiPage();
    else if(route==='subjekti')content=entityPageList();
    else if((route==='osoba'||route==='subjekt')&&E.has(id)){content=(id.startsWith('registry-')?'':actionLinksHTML('entity',id))+withProfileBrief(profilePage(E.get(id)),id)+(archiveEnabled()?`<p class="archive-jump"><a href="#/arhiva?akter=${encodeURIComponent(id)}">Сви чланци о овом актеру у архиви →</a></p>`:'')+(tiesTimelineEnabled()?`<p class="archive-jump"><a href="#/veze-kroz-vreme/${encodeURIComponent(id)}">Везе кроз време: везе, предмети и наслови по годинама →</a></p>`:'')+(window.DOSIJE_ACTOR_CHRONOLOGY?.render(id)||'')+(affiliationSignalsEnabled()?(window.DOSIJE_AFFILIATION_SIGNALS?.render(id)||''):'')+(route==='subjekt'&&officialRegistersEnabled()?(window.DOSIJE_OFFICIAL_REGISTERS?.render(id)||''):'')+patternSection({akter:id})+gapsSection('entity',id)+(promisesEnabled()?(window.DOSIJE_PROMISES_VIEW?.renderActor(id,promiseContext())||''):'')+(mediaFrequencyEnabled()?(window.DOSIJE_MEDIA_FREQUENCY_VIEW?.renderActor({entityId:id})||''):'')+ugovoriSection(route,id);section=route==='osoba'?'ljudi':'subjekti';}
    else if(route==='slucaj'&&C.has(id)&&(()=>{const entry=caseRouteEntry(location.hash),events=C.get(id).events;return entry&&entry.ordinal!==null&&!entry.sourceReference&&(!Array.isArray(events)||entry.ordinal>=events.length||!events[entry.ordinal]||typeof events[entry.ordinal]!=='object'||Array.isArray(events[entry.ordinal]));})()){content='<p role="status">Овај запис догађаја није доступан у издвојеном предмету.</p><p><a href="#/slucaj/'+esc(encodeURIComponent(id))+'">Отвори предмет</a></p>';}
    else if(route==='slucaj'&&C.has(id)){content=actionLinksHTML('case',id)+casePage(C.get(id))+(conclusionsEnabled()?(window.DOSIJE_CONCLUSIONS_VIEW?.renderCase(id)||''):'')+gapsSection('case',id)+(window.DosijeOfficeAtTime?.render(C.get(id),S)?.outerHTML||'')+patternSection({predmet:id})+(promisesEnabled()?(window.DOSIJE_PROMISES_VIEW?.renderCase(id,promiseContext())||''):'')+(mediaFrequencyEnabled()?(window.DOSIJE_MEDIA_FREQUENCY_VIEW?.renderCaseCoverage?.({caseId:id})||''):'')+ugovoriSection(route,id);section='slucajevi';}
    else if(route==='opstine')content=directoryShell('Општински трагови','Потражи место које се помиње у називу установе и провери функцију, период и извор.', '',`<div id="municipality-explorer" aria-live="polite"><p>${D.registryGraph?.revision?'Учитава се претрага места у регистарским функцијама…':'Чека се проширени регистар функција…'}</p></div>`);
    else if(route==='mreza'){content=(networkRouteScope.invalid?'<p role="status">Временски избор из адресе није препознат. Приказана су сва раздобља; изаберите исправан период за претрагу.</p>':'')+graphPage(networkRouteScope.actor);}
    else if(route==='nalazi')content=findingsPage();
    else if(route==='optuzeni')content=accusedPage();
    else if(route==='izvori')content=sourcesPage();
    else if(route==='hronologija')content=chronologyPage();
    else if(route==='godine')content=yearsPage(parts.slice(2).some(Boolean)?'!':id);
    else if(route==='veza')content=vezaPage(rawId);
    else if(route==='registar')content=allRecordsPage();
    else if(route==='pretraga')content=searchPage();
    else if(route==='novo')content=editionUpdatePage(id);
    else if(route==='podaci')content=datasetsPage();
    else if(route==='brojke')content=brojkeRoute()&&window.DOSIJE_BROJKE?window.DOSIJE_BROJKE.render():'<p role="status">Бројке нису доступне на овој адреси.</p>';
    else if(route==='radni-sto')content=workspacePage()+'<p class="prose"><a class="text-link" href="#/novo/praceni">Ново у издању: праћени актери и предмети прво →</a></p>';
    else if(route==='trag')content='<div id="investigation-workspace-view"><p role="status">Истраживачки сто није учитан. Освежите страницу.</p></div>';
    else if(route==='istrazivanje')content=researchPage();
    else if(route==='registar-imovine'){content=pageHeader('ЦЕЛОКУПАН ИЗВОР / ПРЕТРАГА / УВОЗ','Регистар функционера.','Сви профили из јавних мапа извора, са одвојеним стањем преузимања и обраде.')+assetRegisterPage(id,parts[2]||null,parts[3]==='mreza',parts[3]==='prijava'?parts[4]:null);section='imovina';}
    else if(route==='imovina'&&id==='poredjenje'){content=registryComparisonPage();section='imovina';}
    else if(route==='imovina'){content=window.DOSIJE_ASSET_INDEX?`<section class="scene"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b><span> / ИМОВИНА</span></a><button data-action="search">⌕ Претражи</button></header><div class="scene-stage"><nav class="scene-nav" aria-label="Истражи по теми"><a href="#/">Почетак</a><a href="#/ljudi">Људи</a><a href="#/subjekti">Организације</a><a href="#/slucajevi">Предмети</a><a href="#/novac">Новац</a><a href="#/mreza">Мрежа</a><a href="#/signali">Питања</a></nav>${window.DOSIJE_ASSET_INDEX.render({index:registryAssetIndex(),categories:D.registryGraph?.roleCategories||[],filters:{query:state.registryAssetQuery,year:state.registryYear,organization:state.registryOrganization,category:state.registryCategory,filingType:state.registryFilingType},filingTypeLabel,resultsHtml:registryAssetResults()})}<details><summary>Додатни прегледи и повезани предмети</summary>${registryOverview()}${assetDeclarationSection()}</details></div></section>`:pageHeader('ЈАВНА ФУНКЦИЈА / ПРИЈАВЉЕНА ИМОВИНА','Имовина кроз време.','Сви прочитани профили, функције, организације и историја пријава у једној повезаној бази.',`<a class="button secondary" href="#/imovina/poredjenje">Пореди два профила ${icon('arrow',14)}</a>`)+registryOverview()+registryAssetListSection()+'<h2>Детаљно повезани профили и предмети.</h2>'+assetDeclarationSection();section='imovina';}
    else if(route==='javne-izjave'){content=pageHeader('ЈАВНИ СТАВОВИ / ВРЕМЕ / МЕДИЈИ','Ко говори о коме.','Изјављени ставови и циљеви, интеракције и мерења медијског простора и тона, са изворима и периодима.')+publicActivitySection();section='mediji';}
    else if(route==='arhiva'){content=directoryShell('Архива чланака','Јавни избор чланака из обрађеног корпуса: наслов, медиј, датум и линк ка оригиналу. Архива не обухвата цео обрађени корпус.','',archiveEnabled()&&window.DOSIJE_ARCHIVE_VIEW?window.DOSIJE_ARCHIVE_VIEW.shell():'<p role="status">Архива није део овог издања.</p>');section='arhiva';}
    else if(route==='obrasci'){content=directoryShell('Обрасци у подацима','Шта се у јавним подацима Досијеа понавља или поклапа: исти актери у више предмета, догађаји током функције, промене улога, исте фирме уз више јавних тела и дуге паузе у поступању. Сигнали са доказима, не оптужбе.','',patternsReady()?window.DOSIJE_PATTERNS_VIEW.page(window.DOSIJE_PATTERNS_DATA,window.DOSIJE_PATTERNS_VIEW.params(location.hash),patternContext()):'<p role="status">Обрасци нису део овог издања.</p>');section='obrasci';}
    else if(route==='uporedi'){content=directoryShell('Упоредни преглед','Два профила један поред другог: уписане јавне функције током времена, периоди који се преклапају, заједнички предмети и обрасци, са изворима.','<a href="#/ljudi">← Људи</a>',profileBriefEnabled()&&window.DOSIJE_PROFILE_BRIEF_VIEW?window.DOSIJE_PROFILE_BRIEF_VIEW.renderCompare(location.hash):'<p role="status">Упоредни преглед није део овог издања.</p>');section='ljudi';}
    else if(route==='veze-kroz-vreme'){content=directoryShell('Везе кроз време','Изворно поткрепљене везе једног актера година по година, предмети које те везе додирују и најкраћи пут између два актера у изабраној години.','<a href="#/mreza">← Мрежа веза</a>',tiesTimelineEnabled()&&window.DOSIJE_TIES_TIMELINE_VIEW?window.DOSIJE_TIES_TIMELINE_VIEW.shell():'<p role="status">Везе кроз време нису део овог издања.</p>');section='mreza';}
    else if(route==='zakljucci'){content=directoryShell('Закључци из доказа','Налази које документована правила израчунавају из датираних и изворно поткрепљених записа предмета, са везама ка тачним записима и изворима.','<a href="#/slucajevi">← Предмети</a>',conclusionsEnabled()&&window.DOSIJE_CONCLUSIONS_VIEW?window.DOSIJE_CONCLUSIONS_VIEW.renderIndex(location.hash):'<p role="status">Закључци нису део овог издања.</p>');section='slucajevi';}
    else if(route==='praznine'){content=directoryShell('Празнине и противречности','Месеци у којима корпус прати предмет а хронологија ћути, застали предмети, записи који се међусобно не слажу и најављени рокови без записа о исходу, са изворима и поузданошћу.','<a href="#/slucajevi">← Предмети</a>',gapsEnabled()&&window.DOSIJE_GAPS_VIEW?window.DOSIJE_GAPS_VIEW.renderIndex(location.hash,gapsContext()):'<p role="status">Празнине и противречности нису део овог издања.</p>');section='slucajevi';}
    else if(route==='rokovi'){content=directoryShell('Најаве и рокови','Датиране јавне најаве функционера и јавних тела о проверљивим исходима, са роком и исходом који су јавни извори касније забележили.','<a href="#/slucajevi">← Предмети</a>',promisesEnabled()&&window.DOSIJE_PROMISES_VIEW?window.DOSIJE_PROMISES_VIEW.renderIndex(location.hash,promiseContext()):'<p role="status">Најаве и рокови нису део овог издања.</p>');section='slucajevi';}
    else if(route==='konkursi'){content=directoryShell('Јавни новац за медије','Одлуке о додели средстава за медијске пројекте 2015–2022. Износи су номинални и не потврђују исплату.','<a href="#/mediji">← Медији</a>',officialRegistersEnabled()&&window.DOSIJE_OFFICIAL_REGISTERS?window.DOSIJE_OFFICIAL_REGISTERS.shell('grants'):'<p role="status">Званични регистри нису део овог издања.</p>');section='mediji';}
    else if(route==='opstina'){const oldRegisters=officialRegistersEnabled()&&window.DOSIJE_OFFICIAL_REGISTERS?window.DOSIJE_OFFICIAL_REGISTERS.shell(id?'place':'places',id):'<p role="status">Званични регистри нису део овог издања.</p>';const target=opstinaDossierTarget(location.hash);const dossier=opstinaDossierEnabled()&&target&&(target==='index'?!id:target===id)&&window.DOSIJE_OPSTINA_DOSIJE;content=directoryShell('Општине','Изборни резултат и јавни новац за медије, спојени званичном шифром општине.','<a href="#/opstina">Општине</a> · <a href="#/izbori">Избори</a> · <a href="#/konkursi">Конкурси за медије</a>',dossier?dossier.shell(target)+(officialRegistersEnabled()&&window.DOSIJE_OFFICIAL_REGISTERS?'<details><summary>Званични регистри: детаљи</summary>'+oldRegisters+'</details>':''):oldRegisters);section='subjekti';}
    else if(route==='izbori'){content=directoryShell('Избори','Званични резултати Републичке изборне комисије: по листама, општинама и бирачким местима.','<a href="#/subjekti">← Организације</a>',officialRegistersEnabled()&&window.DOSIJE_OFFICIAL_REGISTERS?window.DOSIJE_OFFICIAL_REGISTERS.shell():'<p role="status">Званични регистри нису део овог издања.</p>');section='subjekti';}
    else if(route==='pokrivenost'){content=directoryShell('Покривеност корпуса','Шта је у корпусу, где недостају записи и шта се променило између издања.','<a href="#/arhiva">← Архива</a>',corpusCoverageEnabled()&&window.DOSIJE_CORPUS_COVERAGE_VIEW?window.DOSIJE_CORPUS_COVERAGE_VIEW.shell():'<p role="status">Покривеност није део овог издања.</p>');section='arhiva';}
    else if(route==='mediji'&&id){
      const publisher=window.DOSIJE_MEDIA_PUBLISHER_VIEW?.render(id,{snapshot:window.DOSIJE_MEDIA_PUBLISHER,
        frequency:window.DOSIJE_MEDIA_FREQUENCY, frequencyView:window.DOSIJE_MEDIA_FREQUENCY_VIEW,
        ownership:ownershipModel().media,cases:C,entities:E,archiveEnabled:publisherInArchive(id)});
      const lens=mediaLensAdmitted(id)?window.DOSIJE_MEDIA_LENS?.render(id,{data:window.DOSIJE_MEDIA_LENS_DATA,cases:C,sources:S,revision:D.meta?.revision}):'';
      content=directoryShell(publisher?.headingHtml||esc(publisher?.heading||'Медијски досије'),'Обрађени узорак, документоване везе и границе покривености.','',(publisher?.html||'<p>Подаци нису учитани.</p>')+(lens||''));
    }
    else if(route==='mediji')content=(window.DOSIJE_MEDIA_SCENE?directoryShell('Медији и извештавање','Истражи шта је мерено, када и у ком медију.', '',(window.DOSIJE_MEDIA_PUBLISHER_VIEW?.roster(window.DOSIJE_MEDIA_PUBLISHER,ownershipModel().media)||'')+window.DOSIJE_MEDIA_SCENE.render(window.DOSIJE_MEDIA,window.DOSIJE_MEDIA_PROPOSALS)):window.DOSIJE_SCENE.renderMedia(window.DOSIJE_MEDIA||{observations:[],sources:[]}))+(mediaFrequencyEnabled()?(window.DOSIJE_MEDIA_FREQUENCY_VIEW?.renderMedia()||''):'')+(mediaFrequencyEnabled()?(window.DOSIJE_MEDIA_FREQUENCY_VIEW?.renderCaseCoverage?.({cases:C})||''):'')+`<details class="scene-archive" data-media-details="true"><summary>Власништво, финансирање и детаљна мерења</summary><div class="scene-archive-content"></div></details>`;
    else if(route==='novac')content=`<section class="scene"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b><span> / НОВАЦ</span></a><button data-action="search">⌕ Претражи</button></header><div class="scene-stage"><nav class="scene-nav" aria-label="Истражи по теми"><a href="#/">Почетак</a><a href="#/ljudi">Људи</a><a href="#/subjekti">Организације</a><a href="#/slucajevi">Предмети</a><a href="#/mediji">Медији</a><a href="#/arhiva">Архива</a><a href="#/signali">Трагови</a><a href="#/doprinesi">Допринеси</a></nav>${window.DOSIJE_FINANCE_SCENE&&window.DOSIJE_FINANCE?window.DOSIJE_FINANCE_SCENE.render(window.DOSIJE_FINANCE.assertions||[],Object.fromEntries(D.entities.map(e=>[e.id,e.name])),Object.fromEntries(D.entities.map(e=>[e.id,entityRoute(e)]))):'<p>Новчани приказ није учитан. Освежи страницу или поново покрени локални сервер.</p>'}</div></section>`;
    else if(route==='poredjenje')content=comparisonPage();
    else if(route==='tragovi')content=pendingGraphPage();
    else if(route==='signali')content=signalsPage()+(affiliationSignalsEnabled()?(window.DOSIJE_AFFILIATION_SIGNALS?.renderBoard()||''):'');
    else if(route==='revizija')content=auditPage();
    else if(route==='metodologija')content=methodology();
    else if(route==='o-projektu')content=aboutProject();
    else if(route==='pravno')content=legalNotice();
    else if(route==='zasluge')content=creditsPage();
    else if(!route)content=window.DOSIJE_HOME_WORLD?`<section class="scene"><header class="scene-hud"><a class="scene-brand" href="#/">досије<b>.</b></a><button data-action="search">⌕ Претражи</button></header><nav class="scene-nav" aria-label="Истражи по теми"><a href="#/ljudi">Људи</a><a href="#/subjekti">Организације</a><a href="#/slucajevi">Предмети</a><a href="#/novac">Новац</a><a href="#/imovina">Имовина</a><a href="#/mediji">Медији</a><a href="#/arhiva">Архива</a><a href="#/mreza">Мрежа</a><a href="#/hronologija">Време</a><a href="#/signali">Питања</a></nav>${window.DOSIJE_HOME_WORLD.render(D,homeSignals()+homeMapSection())}</section>`:window.DOSIJE_SCENE.home(D)+`<details class="scene-archive"><summary>Отвори мапу и архивски преглед</summary>${legacyHome()}</details>`;
    else content=pageHeader('АРХИВА','Запис није пронађен.','Проверите адресу или отворите регистар.')+`<a class="text-link" href="#/registar">Цео регистар ${icon('arrow',15)}</a>`;
    if(route==='osoba'||route==='subjekt')content+=window.DOSIJE_APPOINTMENT_CHAINS?.render(D,id)||'';
    if((route==='slucaj'&&C.has(id))||(route==='osoba'&&E.get(id)?.type==='person')||(route==='subjekt'&&E.has(id))){
      const kind=route==='slucaj'?'case':route==='osoba'?'person':'entity';
      const direct=window.DOSSIER_INVESTIGATION_PAGE?.detailHref(kind,id,D,location.hash)||(/^[a-z0-9][a-z0-9._-]{0,95}$/i.test(id)?'#/trag/v1/'+kind+':'+id:'#/trag');
      content+='<p class="investigation-open"><a class="button secondary" href="'+esc(direct)+'">Истражи овај запис: везе, хронологија и извори</a></p>';
    }
    app.innerHTML=shell(content,section);if(route==='pretraga')mountPublicNavigationSearch();mountCorpusWorkbench();window.DOSIJE_PREVIEW_SHARE?.mount();if(route==='ljudi')mountOfficeExplorer();syncMunicipalityScene(route);enhanceGraphControls();enhanceHome();enhanceAuditSummary();selectedCases();enhanceSymbols();enhanceProfileContext(id);organizePersonDossier();personYearsStrip(route,id);personVezaLink(route,id);caseParticipantTies(route,id);if(route==='slucaj'&&C.has(id)){enhanceCaseStatus(C.get(id));localizeSentenceBoxes(C.get(id));}localize(app);document.documentElement.lang=workspace.script==='lat'?'sr-Latn':'sr-Cyrl';
    followCaseId=route==='slucaj'&&C.has(id)?id:'';if(followCaseId)decorateFollowedCase();loadFollowFeed();
    if(route==='trag'){const host=document.getElementById('investigation-workspace-view');if(host)try{investigationMount=window.DOSSIER_INVESTIGATION_PAGE?.mount(host,D,{localize})||null;}catch{}}
    if(route==='istrazivanje'&&corpusAtlasEntry(location.hash)===1&&corpusAtlasState==='ready'){
      const host=document.getElementById('corpus-atlas-view');
      if(host)try{const mounted=window.DOSIJE_CORPUS_ATLAS.mount(host,{data:corpusAtlasData,readHash:()=>location.hash,navigate:hash=>{if(corpusAtlasEntry(hash)===1)location.hash=hash;}});
        if(typeof mounted==='function')corpusAtlasMount=mounted;else if(typeof mounted?.destroy==='function')corpusAtlasMount=()=>mounted.destroy();localize(host);}catch{}
    }
    if((route==='osoba'||route==='subjekt')&&mediaFrequencyEnabled())window.DOSIJE_MEDIA_FREQUENCY_VIEW?.bindActor(app,{entityId:id,localize});
    if(route==='arhiva')window.DOSIJE_ARCHIVE_VIEW?.bind(app,{entityRoute,entities:E});
    if(route==='veze-kroz-vreme')window.DOSIJE_TIES_TIMELINE_VIEW?.bind(app);
    if(route==='veza')bindVezaPicker();
    if(route==='slucaj'&&id)window.DOSIJE_CASE_TIMELINE_VIEW?.mount(app,{caseId:id,localize,after:doc=>{const G=window.DOSIJE_CASE_GAPS,c=D.cases.find(x=>x.id===id);return G&&c?G.render(G.find(c,doc,{sources:D.sources})):'';}});
    if(route==='registar-imovine'&&id==='nelogicnosti')window.DOSIJE_ASSET_DECLARATIONS_VIEW?.mountList(app,{localize});
    if(route==='pokrivenost'&&corpusCoverageEnabled())window.DOSIJE_CORPUS_COVERAGE_VIEW?.bind(app);
    if(route==='brojke'&&brojkeRoute()){const host=app.querySelector('[data-brojke-root]');const current=()=>brojkeRoute()&&host?.isConnected&&app.querySelector('[data-brojke-root]')===host;if(host&&current())window.DOSIJE_BROJKE?.mount(host,{current}).then(()=>{if(current())localize(host);});}
    if(['subjekt','izbori','konkursi','opstina'].includes(route)&&officialRegistersEnabled())window.DOSIJE_OFFICIAL_REGISTERS?.bind(app);
    if(route==='opstina'&&opstinaDossierEnabled()){const target=opstinaDossierTarget(location.hash);const node=app.querySelector('[data-opstina-dosije]');if(target&&(target==='index'?!id:target===id)&&node)window.DOSIJE_OPSTINA_DOSIJE?.load(node,target,{current:value=>opstinaDossierTarget(location.hash)===value}).then(ok=>{if(ok&&node.isConnected&&opstinaDossierTarget(location.hash)===target)localize(node);});}
    if((route==='mediji'||route==='slucaj')&&mediaFrequencyEnabled())window.DOSIJE_MEDIA_FREQUENCY_VIEW?.bindCaseCoverage?.(app,{caseId:route==='slucaj'?id:'',localize});
    if(route==='mediji'&&id)localize(app);
    if(route==='mediji'&&!id){window.DOSIJE_MEDIA_SCENE?.bind(document.querySelector('.media-lens'));if(mediaFrequencyEnabled())window.DOSIJE_MEDIA_FREQUENCY_VIEW?.bindMedia(app,{entities:E});localize(app);}
    if(route==='istrazivanje'){const localReviewLink=['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname)?'<a class="button secondary" href="/research-review-index">Локални преглед целог реда</a>':'';if(typeof corpusAtlasEntry!=='function'||!corpusAtlasEntry(location.hash))document.getElementById('main').insertAdjacentHTML('afterbegin',`<div class="research-links"><a class="button" href="#/istrazivanje?view=korpus">${esc(tr('Претражи јавне метаподатке корпуса'))}</a><a class="button secondary" href="#/tragovi">Нова мрежа истраживачких трагова</a><a class="button secondary" href="#/signali">Методе, празнине и провере</a>${location.hash==='#/istrazivanje'||location.hash==='#/istrazivanje?view=korpus'?'<a class="button secondary" href="./atlas.html#/istrazivanje?view=korpus-mapa">'+tr('Мапа јавног корпуса')+'</a>':''}${localReviewLink}</div>`);}
    if(route==='o-projektu')app.querySelectorAll('[data-optional-page]').forEach(item=>fetch(item.dataset.optionalPage,{method:'HEAD'}).then(response=>{if(response.ok)item.hidden=false;}).catch(()=>{}));
    if(route==='zasluge')document.querySelector('.prose')?.insertAdjacentHTML('beforeend',`<h2>Знакови институција и компанија.</h2>${(D.logoCredits||[]).map(logo=>`<article class="source-card"><img class="entity-symbol" src="${logo.file}" alt=""><div><h3>${logo.entityIds.filter(id=>E.has(id)).map(id=>esc(E.get(id).name)).join(' / ')}</h3><a class="timeline-source" href="${esc(safeUrl(logo.sourceUrl))}" target="_blank" rel="noopener noreferrer">Званични извор знака ${icon('external',11)}</a></div></article>`).join('')}`);
    const title=C.get(id)?.title||E.get(id)?.name||({'podaci':'Подаци','brojke':'Бројке','ljudi':'Људи','slucajevi':'Случајеви','subjekti':'Фирме и институције','mreza':'Мрежа веза','hronologija':'Хронологија','godine':'Године моћи','veza':'Како су повезани','izvori':'Извори','radni-sto':'Мој радни сто','novo':'Ново у издању','trag':'Истраживачки сто','nalazi':'Сумње и налази','opstine':'Општински трагови','registar':'Јединствени регистар','revizija':'Препоруке ДРИ','o-projektu':'О пројекту','metodologija':'Методологија','pravno':'Правна напомена','doprinesi':'Допринеси','uporedi':'Упоредни преглед'}[route])||'Јавност има право да зна.';
    if(route==='obrasci'){const focus=window.DOSIJE_PATTERNS_VIEW?.params(location.hash).obrazac;if(focus)setTimeout(()=>document.getElementById(focus)?.scrollIntoView?.({block:'start'}),0);}
    document.title=tr(title)+' | '+tr('Досије');if(scroll)window.scrollTo(0,0);focusReviewedSearchResults();focusSourceEventReference();if(route==='mediji'&&id)window.DOSIJE_MEDIA_PUBLISHER_VIEW?.restoreMonthReturn?.(app);window.DOSSIER_INVESTIGATION_PAGE?.decorateDetails(app,D,location.hash);
  }
  document.addEventListener('click',event=>{
    if(!routeSlice)return;
    const action=event.target.closest('[data-action]');
    const summary=event.target.closest('details[data-case-details] > summary, details[data-profile-details] > summary');
    if(action?.dataset.action==='retry-slice-route'){event.preventDefault();event.stopImmediatePropagation();if(pendingSliceRetry?.button===action&&pendingSliceRetry.hash===location.hash&&pendingSliceRetry.epoch===pendingSliceEpoch&&action.isConnected)render();return;}
    if(summary&&!action&&routeSlice.light==='profile')return; // the record holds the whole dossier
    if(action&&!summary&&lightAction(action.dataset.action))return;
    if(!summary&&(!action||['search','script'].includes(action.dataset.action)))return;
    event.preventDefault();event.stopImmediatePropagation();
    const anchor=summary||action, at=location.hash;
    const status=sliceIntentStatus(anchor,'Учитавање…');
    hydrateRouteSlice().then(ok=>{
      if(ok&&at===location.hash&&anchor.isConnected){status.remove();anchor.click();maybeRefreshWholeRegistry();}
      else if(!ok&&at===location.hash)status.textContent='Учитавање није успело. Покушајте поново.';
    });
  },true);
  document.addEventListener('click',rememberSourceEventFocus);
  document.addEventListener('toggle',event=>{
    const details=event.target;if(!details.open||details.dataset.loaded==='true')return;
    const content=details.querySelector('.scene-archive-content');if(!content)return;
    if(details.dataset.profileDetails&&E.has(details.dataset.profileDetails)){
      const id=details.dataset.profileDetails;content.innerHTML=profileDetailsPage(E.get(id));enhanceProfileContext(id);enhanceSymbols(content);
    }else if(details.dataset.caseDetails&&C.has(details.dataset.caseDetails)){
      const item=C.get(details.dataset.caseDetails);content.innerHTML=caseDetailsPage(item);enhanceCaseStatus(item);localizeSentenceBoxes(item);
    }else if(details.dataset.mediaDetails){
      content.innerHTML=mediaPage();enhanceMedia();
    }else return;
    details.dataset.loaded='true';localize(content);window.DOSSIER_INVESTIGATION_PAGE?.decorateDetails(content,D,location.hash);
  },true);
  function selectProfileTab(tab){
    const profile=tab.closest('.person-profile');if(!profile)return;
    for(const button of profile.querySelectorAll('[data-profile-tab]')){const selected=button===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;}
    for(const panel of profile.querySelectorAll('.profile-panel'))panel.hidden=panel.id!==tab.getAttribute('aria-controls');
  }
  document.addEventListener('keydown',event=>{
    const tab=event.target.closest('[data-profile-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const tabs=[...tab.closest('[role="tablist"]').querySelectorAll('[data-profile-tab]')],index=tabs.indexOf(tab);
    const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    event.preventDefault();selectProfileTab(tabs[next]);tabs[next].focus();
  });
  document.addEventListener('click',event=>{
    const profileTab=event.target.closest('[data-profile-tab]');if(profileTab){selectProfileTab(profileTab);return;}
    const anchor=event.target.closest('[data-anchor]');if(anchor){event.preventDefault();const target=document.getElementById(anchor.dataset.anchor);if(target){target.scrollIntoView({behavior:'smooth'});if(!target.hasAttribute('tabindex')&&!target.matches('a[href],button,input,select,textarea,[contenteditable="true"]'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}return;}
    // Насловна мапа: чвор и веза отварају бочни панел без напуштања странице.
    const homeHit=event.target.closest('#home-map [data-node],#home-map [data-edge],[data-action="home-map-more"],[data-action="home-map-close"],[data-action="home-map-center"],[data-action="home-panel-back"],[data-action="home-question-map"]');
    if(homeHit){
      const action=homeHit.dataset.action;
      if(action==='home-map-close'){state.homePanel=null;state.homePanelStack=[];refreshHomeMap();document.getElementById('home-map-canvas')?.focus();return;}
      if(action==='home-panel-back'){state.homePanel=state.homePanelStack.pop()||null;refreshHomeMap(true);return;}
      if(action==='home-map-more'){const restoreFocus=document.activeElement===homeHit;state.homeMapSize=Math.min(HOME_MAP_MAX,(Number(state.homeMapSize)||8)+HOME_MAP_STEP);refreshHomeMap();if(restoreFocus){const more=document.getElementById('home-map-foot')?.querySelector('[data-action="home-map-more"]');(more&&!more.disabled?more:document.getElementById('home-map-canvas'))?.focus({preventScroll:true});}return;}
      if(action==='home-map-center'){const id=homeHit.dataset.id;state.homeSeed=id;state.homeMapSize=8;state.homePanelStack.push(state.homePanel);state.homePanel={node:id};refreshHomeMap(true);return;}
      if(action==='home-question-map'){state.homePanelStack.push(state.homePanel);state.homePanel={node:homeMapSeed()};refreshHomeMap(true);document.getElementById('home-map')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
      if(homeHit.dataset.edge){state.homePanelStack.push(state.homePanel);state.homePanel={edge:homeHit.dataset.edge};refreshHomeMap(true);return;}
      if(homeHit.dataset.node){state.homePanelStack.push(state.homePanel);state.homePanel={node:homeHit.dataset.node};refreshHomeMap(true);return;}
      return;
    }
    const graphTarget=event.target.closest('[data-node],[data-edge],[data-territory]');
    if(graphTarget){
      if(graphTarget.dataset.territory!==undefined){
        const zone=graphTarget.dataset.territory;state.atlasTerritory=state.atlasTerritory===zone?'':zone;state.atlasFocus='';state.graphFocus='';state.graphPage=0;state.graphSelection=null;state.zoom=1;
        if(document.querySelector('.home-atlas.power-atlas'))refreshAtlasHome();else render(false);
      }else if(graphTarget.dataset.node){
        const id=graphTarget.dataset.node;
        if(document.querySelector('.home-atlas.power-atlas')){state.atlasFocus=id;state.graphFocus=id;state.homeFocus=id;state.graphSelection={node:id};state.graphPage=0;refreshAtlasHome();return;}
        state.graphSelection={node:id};state.zoom=1;state.graphPage=0;
        if(document.querySelector('.home-atlas')){state.homeFocus=id;render(false);}
        else if(state.graphFocus!==id){state.graphHistory.push(state.graphFocus);if(activeNetworkRoute())navigateNetworkTime(networkTimeState(),id);else location.hash='#/mreza/'+encodeURIComponent(id)+(state.graphYear!=='all'?'?godina='+encodeURIComponent(state.graphYear):'');}
        else refreshGraph();
      }else{if(document.querySelector('.network-scene')){state.graphSelection={edge:graphTarget.dataset.edge};refreshGraph();return;}const edge=D.relations.find(r=>r.id===graphTarget.dataset.edge),g=document.querySelector('.home-atlas.power-atlas')?atlasData():graphData();if(edge&&g.allEntities&&!g.relations.some(r=>r.id===edge.id)){const other=edge.from===state.graphFocus?edge.to:edge.from,index=g.allEntities.filter(e=>e.id!==g.central?.id).findIndex(e=>e.id===other);if(index>=0)state.graphPage=Math.floor(index/g.pageSize);}state.graphSelection={edge:graphTarget.dataset.edge};refreshGraph();}
      return;
    }
    const target=event.target.closest('[data-action]');if(!target){const link=event.target.closest('#overlay a'),href=link?.getAttribute('href');if(href?.startsWith('#/')){const dest=link.getAttribute('target');if(findSession&&(event.defaultPrevented||(event.button??0)!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||dest&&dest.toLowerCase()!=='_self'||link.getAttribute('download')!==null))return;closeModal({navigation:href!==location.hash});}return;}
    const action=target.dataset.action,id=target.dataset.id;
    if(action==='source-review-section'){event.preventDefault();focusSourceReviewSection(target);return;}
    if(action==='search-load-archive'&&routeSlice?.compactSearch){target.setAttribute('aria-disabled','true');target.textContent=tr('Учитава се архива…');compactSearchController?.requestArchive();return;}
    if(action==='search-load-archive'){const view=window.DOSIJE_ARCHIVE_VIEW;if(!view?.load)return;target.setAttribute('aria-disabled','true');target.textContent=tr('Учитава се архива…');view.load().then(()=>{if(location.hash.startsWith('#/pretraga'))render(false);}).catch(()=>{target.removeAttribute('aria-disabled');target.textContent=tr('Архива није учитана. Покушајте поново.');});return;}
    if(action==='open-role-category'){state.personFilter=target.dataset.value;directoryPageNumber=0;location.hash='#/ljudi';}
    else if(action==='registry-connections-prev'||action==='registry-connections-next'){registryConnectionPages.set(id,Math.max(0,(registryConnectionPages.get(id)||0)+(action==='registry-connections-next'?1:-1)));render(false);}
    else if(action==='asset-register-prev'||action==='asset-register-next'){assetRegisterPageNumber=Math.max(0,assetRegisterPageNumber+(action==='asset-register-next'?1:-1));render(false);}
    else if(action==='chronology-prev'||action==='chronology-next'){chronologyPageNumber=Math.max(0,chronologyPageNumber+(action==='chronology-next'?1:-1));const el=document.getElementById('chronology-results');if(el){el.innerHTML=chronologyResults();localize(el);el.scrollIntoView({behavior:'smooth',block:'start'});}}
    else if(action==='accused-more'){state.accusedShown=Math.max(Number(id)||40,(Number(state.accusedShown)||40)+40);render(false);document.querySelector('.accused-grid')?.scrollIntoView({behavior:'smooth',block:'start'});}
    // Чип везе из карте карактера: детаљи кроз постојећи панел значења везе.
    else if(action==='gcard-edge'){const edge=D.relations.find(x=>x.id===id);if(edge&&edgeMeaning(edge))modal(`<h2 id="modal-title" class="sr-only">Детаљи везе</h2>${homePanelEdgeHTML(id)}<div class="modal-actions"><button class="button secondary" data-action="close">Затвори детаље везе</button></div>`,'edge-dialog');}
    else if(action==='registry-asset-prev'||action==='registry-asset-next'){registryAssetPageNumber=Math.max(0,registryAssetPageNumber+(action==='registry-asset-next'?1:-1));render(false);}
    else if(action==='compare-pick'||action==='compare-clear'){const slot=target.dataset.slot||'A';state['compare'+slot]=action==='compare-pick'?target.dataset.id:'';state['compareQuery'+slot]='';render(false);}
    else if(action==='load-declaration-items'){loadDeclarationItems(target.dataset.id,String(target.dataset.reports||'').split(',').filter(Boolean));}
    else if(action==='graph-all-years'){state.graphPage=0;if(activeNetworkRoute()){navigateNetworkTime({...networkTimeState(),year:'all',compare:false,unknown:false});return;}state.graphYear='all';state.graphCompare=false;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;render(false);}
    else if(action==='atlas-territory'){state.atlasTerritory=id||'';state.atlasFocus='';state.graphFocus='';state.graphPage=0;state.graphSelection=null;if(document.querySelector('.home-atlas.power-atlas'))refreshAtlasHome();else render(false);}
    else if(action==='home-focus'){state.homeFocus=id;state.graphPage=0;state.zoom=1;render(false);}
    else if(action==='audit-open'){state.auditQuery='';state.auditStatus=target.dataset.status||'all';state.auditPage=0;if(location.hash==='#/revizija')render(false);}
    else if(action==='audit-organization'||action==='audit-clear-organization'){state.auditOrganization=action==='audit-clear-organization'?null:target.dataset.organization;state.auditQuery='';state.auditStatus='all';state.auditPage=0;render(false);}
    else if(action==='audit-prev'||action==='audit-next'){state.auditPage=Math.max(0,state.auditPage+(action==='audit-next'?1:-1));refreshAuditResults();document.getElementById('audit-results')?.scrollIntoView({behavior:'smooth',block:'start'});}
    else if(action==='lead-focus'){state.leadFocus=id;state.leadEdge=null;state.leadPage=0;render(false);}
    else if(action==='lead-edge'){state.leadEdge=id;render(false);document.querySelector('.live-evidence')?.scrollIntoView({behavior:'smooth',block:'nearest'});}
    else if(action==='lead-prev'||action==='lead-next'){const model=pendingGraphModel(location.hash.split('/')[1]==='tragovi');state.leadPage=Math.max(0,Math.min(model.pages-1,model.page+(action==='lead-next'?1:-1)));render(false);}
    else if(action==='signal-prev'||action==='signal-next'){state.signalPage=Math.max(0,state.signalPage+(action==='signal-next'?1:-1));render(false);}
    else if(action==='script'){workspace.script=workspace.script==='lat'?'cyr':'lat';persist();render(false);}
    else if(action==='save'){const i=workspace.saved.indexOf(id);if(i===-1){workspace.saved.push(id);if(FOLLOW)workspace.follow[id]=followEntryForNewFollow(id);}else{workspace.saved.splice(i,1);delete workspace.follow?.[id];}const ok=persist();render(false);if(ok)toast(i===-1?'Досије је сачуван на радном столу.':'Праћење је уклоњено.');document.querySelector(`[data-action="save"][data-id="${CSS.escape(id)}"]`)?.focus();}
    else if(action==='follow-seen'||action==='follow-seen-all')markFollowSeen(action==='follow-seen-all'?workspace.saved.slice():[id]);
    else if(action==='search'){if(!searchSmall(target))searchModal(target);}
    else if(action==='whole-maps')render(false);
    else if(action==='whole-network')render(false);
    else if(action==='path')pathModal();
    else if(action==='add')addSource(C.has(id)?id:'');
    else if(action==='contribute')openContribution(contributionSeedFrom(target));
    else if(action==='contribute-kind'){readContributeForm();const next=CONTRIBUTION_KINDS[target.dataset.kind]?target.dataset.kind:null;if(next&&contributeDraft){contributeDraft.kind=next;contributeStatus=null;showContribution('form');}}
    else if(action==='contribute-edit')showContribution('form');
    else if(action==='contribute-open-github'){contributeStatus='opened';refreshContributeStatus();}
    else if(action==='contribute-copy')copyContributionText();
    else if(action==='contribute-download')downloadContributionText();
    else if(action==='contribute-save')saveContributionLocally();
    else if(action==='contribute-questions-more'){state.contributeQuestions=Math.min(24,(Number(state.contributeQuestions)||6)+6);render(false);}
    else if(action==='close')closeModal();
    else if(action==='source-page'){goSourcePage(target.dataset.page);}
    else if(action==='source-compare-pick'){pickComparisonSource(target.dataset.sourceId);}
    else if(action==='source-compare-clear'){clearComparisonSelection();}
    else if(action==='source-order'){goSourceOrder(target.dataset.order);}
    else if(action==='directory-prev'||action==='directory-next'){const restorePageFocus=document.activeElement===target;const sourceRoute=(location.hash.split('/')[1]||'').split('?')[0]==='izvori';directoryPageNumber=Math.max(0,directoryPageNumber+(action==='directory-next'?1:-1));render(false);if(restorePageFocus){const pageInput=sourceRoute?document.getElementById('source-page-input'):null;if(pageInput&&!pageInput.disabled)pageInput.focus({preventScroll:true});else{const focusAction=(value)=>{const buttons=Array.from(document.querySelectorAll('[data-action="'+value+'"]')).filter(button=>!button.disabled);if(buttons.length!==1)return false;buttons[0].focus({preventScroll:true});return true;};if(!focusAction(action))focusAction(action==='directory-next'?'directory-prev':'directory-next');}}}
    else if(action==='filter'){const restoreSourceFilter=document.activeElement===target&&target.dataset.group==='sourceFilter';directoryPageNumber=0;if(target.dataset.group==='registryCategory'||target.dataset.group==='registryFilingType')registryAssetPageNumber=0;state[target.dataset.group]=target.dataset.value;if(target.dataset.group==='sourceFilter')saveSourceSearch();if(target.dataset.group==='signalMethod')state.signalPage=0;if(target.dataset.group==='researchView')state.researchPage=0;if(target.dataset.group==='graphRelation'){state.graphPage=0;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;}if(target.dataset.group==='graphMode'){state.graphFocus='';state.graphSelection=null;state.graphHistory=[];state.zoom=1;if(location.hash!=='#/mreza')location.hash='#/mreza';else render(false);}else render(false);if(restoreSourceFilter){const matches=Array.from(document.querySelectorAll('button[data-action="filter"]')).filter(el=>el.dataset.group==='sourceFilter'&&el.dataset.value===target.dataset.value);if(matches.length===1)matches[0].focus({preventScroll:true});}}
    else if(action==='graph-back'){const previous=state.graphHistory.pop();if(activeNetworkRoute())navigateNetworkTime(networkTimeState(),previous||'');else location.hash='#/mreza'+(previous?'/'+encodeURIComponent(previous):'');}
    else if(action==='graph-next'||action==='graph-prev'){state.graphPage=Math.max(0,state.graphPage+(action==='graph-next'?1:-1));state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;refreshGraph();}
    else if(action.startsWith('zoom-')){state.zoom=action==='zoom-reset'?1:Math.max(.75,Math.min(2,state.zoom+(action==='zoom-in'?.25:-.25)));refreshGraph();}
    else if(action==='delete-draft'){workspace.drafts=workspace.drafts.filter(d=>d.id!==id);persist();render(false);toast('Белешка је уклоњена.');}
    else if(action==='export'){const blob=new Blob([JSON.stringify({...workspace,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`dosije-radni-sto-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Резервна копија је припремљена за преузимање.');}
    else if(action==='inbox-draft'){const item=window.DOSIJE_INBOX?.items[Number(id)];if(item)addSource('',item);}
  });
  document.addEventListener('keydown',event=>{
    if(event.target.id==='source-page-input'&&event.key==='Enter'){event.preventDefault();goSourcePage(event.target.value);return;}
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();if(document.querySelector('dialog[open]'))closeModal();else if(!searchSmall())searchModal();}
    // Пречица „/“ отвара претрагу кад корисник није у пољу за унос.
    if(event.key==='/'&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!document.querySelector('dialog[open]')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName||'')){event.preventDefault();if(!searchSmall())searchModal();}
    // Esc затвара панел насловне мапе кад дијалог није отворен.
    if(event.key==='Escape'&&!document.querySelector('dialog[open]')){
      if(state.homePanel&&document.getElementById('home-map')){state.homePanel=null;state.homePanelStack=[];refreshHomeMap();document.getElementById('home-map-canvas')?.focus();}
    }
    if((event.key==='Enter'||event.key===' ')&&event.target.matches&&event.target.matches('[data-node],[data-edge],[data-territory],g[data-action]')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
  });
  document.addEventListener('input',event=>{
    if(event.target.id==='graph-focus-query'){
      const query=normalize(event.target.value.trim()),select=document.getElementById('graph-focus');
      // A small network knows only the actors on it; names come from the search rows.
      if(lightNetwork()&&!networkNames){if(query.length>=2&&!networkNamesFlight){const field=event.target;networkNamesFlight=window.DOSIJE_LIGHT.finder().then(found=>{networkNames=found?.entities||null;if(networkNames&&field.isConnected)field.dispatchEvent(new Event('input',{bubbles:true}));}).finally(()=>{networkNamesFlight=null;});if(select)select.innerHTML='<option value="">'+tr('Учитавају се имена…')+'</option>';}return;}
      if(select){const small=lightNetwork(),entities=small?networkNames:Array.isArray(D.entities)?D.entities:[],counts=new Map();for(const entity of entities){if(typeof entity?.id==='string'&&entity.id.trim())counts.set(entity.id,(counts.get(entity.id)||0)+1);}const matches=query.length>=2?entities.filter(e=>e&&counts.get(e.id)===1&&(small||E.get(e.id)?.id===e.id)&&!C.has(e.id)&&normalize(e.name||'').includes(query)).slice(0,50):[];select.innerHTML='<option value="">Изабери резултат или целу област</option>'+matches.map(e=>`<option value="${esc(e.id)}">${esc(e.name)} · ${esc(kindName(e.type))} · ${esc(e.id)}</option>`).join('');}
      return;
    }
    if(event.target.id==='directory-related-query'){
      peopleActorQuery=event.target.value;peopleActor='';directoryPageNumber=0;
      const select=document.getElementById('directory-related'),model=peopleIndex();
      if(select)select.innerHTML='<option value="">Сви актери</option>'+(model?.actorOptions(peopleActorQuery,30)||[]).map(a=>`<option value="${esc(a.id)}">${esc(a.name)} · ${esc(kindName(a.type))} · ${esc(a.id)}</option>`).join('');
      const results=document.getElementById('directory-results');if(results){results.innerHTML=peopleResults();localize(results);}return;
    }
    if(event.target.id==='audit-search'){state.auditQuery=event.target.value;state.auditPage=0;refreshAuditResults();}
    if(event.target.id==='registry-asset-search'){state.registryAssetQuery=event.target.value;registryAssetPageNumber=0;refreshRegistryAssetResults();}
    if(event.target.id==='compare-a-search'||event.target.id==='compare-b-search'){const slot=event.target.id==='compare-a-search'?'A':'B';state['compareQuery'+slot]=event.target.value;const el=document.getElementById('compare-candidates-'+slot);if(el){el.innerHTML=compareCandidatesHtml(slot);localize(el);}}
    if(event.target.id==='graph-year'&&event.target.type==='range'){state.graphYear=event.target.value;if(state.graphCompare)state.graphAfter=Number(event.target.value);state.graphPage=0;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;refreshGraph();}
    if(event.target.id==='graph-before'){state.graphBefore=Number(event.target.value);state.graphPage=0;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;refreshGraph();}
    if(event.target.id==='global-search'){const session=findSession,results=document.getElementById('search-results');if(session?.dialog.open&&session.input===event.target&&results){if(session.early){renderEarlyFind(session,results,event.target.value);return;}const query=event.target.value,exact=session.exact(query);if(findSession!==session||!session.dialog.open||session.input.value!==query||document.getElementById('search-results')!==results)return;session.exactStatus=exact?.status||null;results.innerHTML=exact?.status?exact.html:searchResults(query,session.snapshot);localize(results);updateGlobalSearchStatus();}}
    if(event.target.id==='directory-search'){directoryPageNumber=0;state.query=event.target.value;saveSourceSearch();const route=(location.hash.split('/')[1] || '').split('?')[0],result=({'ljudi':peopleResults,'slucajevi':casesResults,'subjekti':entityResults,'izvori':sourcesResults,'registar':unifiedResults}[route]);if(result){const el=document.getElementById('directory-results');el.innerHTML=result();localize(el);}}
  });
  document.addEventListener('change',async event=>{
    if(['directory-category','directory-entity-category','directory-organization-facet','directory-case-category','directory-party','directory-related'].includes(event.target.id)){
      if(event.target.id==='directory-category')state.personFilter=event.target.value;
      if(event.target.id==='directory-entity-category')state.entityFilter=event.target.value;
      if(event.target.id==='directory-organization-facet')state.organizationFacet=event.target.value;
      if(event.target.id==='directory-case-category')state.caseFilter=event.target.value;
      if(event.target.id==='directory-party')peopleParty=event.target.value;
      if(event.target.id==='directory-related')peopleActor=event.target.value;
      directoryPageNumber=0;const results=document.getElementById('directory-results');
      if(results){results.innerHTML=['directory-entity-category','directory-organization-facet'].includes(event.target.id)?entityResults():event.target.id==='directory-case-category'?casesResults():peopleResults();localize(results);}return;
    }
    if(event.target.id==='source-page-input'){goSourcePage(event.target.value);return;}
    if(event.target.id==='public-activity-year'){state.publicActivityYear=event.target.value;render(false);return;}
    if(event.target.id==='audit-status'){state.auditStatus=event.target.value;state.auditPage=0;refreshAuditResults();}
    if(event.target.id==='registry-year'){state.registryYear=event.target.value;registryAssetPageNumber=0;refreshRegistryAssetResults();}
    if(event.target.id==='registry-organization'){state.registryOrganization=event.target.value;registryAssetPageNumber=0;refreshRegistryAssetResults();}
    if(event.target.id==='graph-compare'&&activeNetworkRoute()){const compare=event.target.checked,current=networkTimeState();state.graphPage=0;navigateNetworkTime({...current,compare,unknown:false,...(compare?{year:'2020',before:2005,after:2020}:{})});return;}
    if(event.target.id==='graph-compare'){state.graphCompare=event.target.checked;if(state.graphCompare){state.graphBefore=2005;state.graphAfter=2020;state.graphYear='2020';}state.graphUnknownPeriods=false;state.graphPage=0;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;render(false);}
    if(['finding-actor','finding-case','finding-level'].includes(event.target.id)){state[{'finding-actor':'findingActor','finding-case':'findingCase','finding-level':'findingLevel'}[event.target.id]]=event.target.value;render(false);}
    if(event.target.id==='accused-tier'){state.accusedTier=event.target.value;state.accusedShown=40;render(false);}
    if(event.target.id==='accused-sort'){state.accusedSort=event.target.value;state.accusedShown=40;render(false);}
    if(event.target.id==='power-focus'){state.homeFocus=event.target.value;state.graphSelection={node:event.target.value};state.graphPage=0;render(false);}
    if(event.target.id==='lead-focus'){state.leadFocus=event.target.value;state.leadEdge=null;state.leadPage=0;render(false);}
    if(event.target.id==='graph-depth'){state.graphDepth=Number(event.target.value);state.graphPage=0;refreshGraph();}
    if(event.target.id==='media-outlet'){state.mediaOutlet=event.target.value;render(false);}
    if(event.target.id==='graph-focus'){state.graphHistory.push(state.graphFocus);state.graphSelection=null;state.zoom=1;if(activeNetworkRoute()){navigateNetworkTime(networkTimeState(),event.target.value);return;}location.hash='#/mreza'+(event.target.value?'/'+encodeURIComponent(event.target.value):'')+(state.graphYear!=='all'?'?godina='+encodeURIComponent(state.graphYear):'');}
    if(event.target.id==='graph-before'&&activeNetworkRoute()){const value=event.target.value,current=networkTimeState();if(validNetworkYear(value)&&current.compare&&Number(value)<=current.after){state.graphPage=0;navigateNetworkTime({...current,before:Number(value)});}return;}
    if(event.target.id==='graph-year'&&activeNetworkRoute()){const value=event.target.value,current=networkTimeState();if(validNetworkYear(value)&&(!current.compare||Number(value)>=current.before)){state.graphPage=0;navigateNetworkTime({...current,year:value,...(current.compare?{after:Number(value)}:{})});}return;}
    if(event.target.id==='graph-unknown-periods'&&activeNetworkRoute()){state.graphPage=0;navigateNetworkTime({...networkTimeState(),unknown:event.target.checked});return;}
    if(event.target.id==='graph-unknown-periods'){state.graphUnknownPeriods=event.target.checked;state.graphPage=0;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;refreshGraph();}
    if(event.target.id==='graph-year'){state.graphYear=event.target.value;if(state.graphCompare)state.graphAfter=Number(event.target.value);state.graphPage=0;refreshGraph();}
    if(event.target.id==='graph-case'||event.target.id==='graph-kind'){state[event.target.id==='graph-case'?'graphCase':'graphKind']=event.target.value;state.graphSelection=E.has(state.graphFocus)?{node:state.graphFocus}:null;refreshGraph();}
    if(event.target.id==='graph-relation'){state.graphRelation=event.target.value;state.graphPage=0;refreshGraph();}
    if(event.target.id==='year-filter'||event.target.id==='timeline-case-filter')changeChronologyScope(event.target);
    if(event.target.id==='import-workspace'){const file=event.target.files[0];if(!file)return;try{if(file.size>10_000_000)throw new Error('Копија је већа од 10 MB.');const incoming=parseWorkspace(JSON.parse(await file.text()));workspace.saved=[...new Set([...workspace.saved,...incoming.saved])];workspace.follow={...incoming.follow,...(workspace.follow||{})};ensureFollowEntries();workspace.drafts=[...new Map([...workspace.drafts,...incoming.drafts].map(d=>[d.id,d])).values()];const ok=persist();render(false);if(ok)toast('Копија је спојена са постојећим белешкама.');}catch(error){toast(error.message||'Копија није исправна.');}finally{event.target.value='';}}
  });
  document.addEventListener('submit',event=>{
    if(event.target.id==='search-page-form'){event.preventDefault();const raw=event.target.elements.namedItem('q')?.value||'';if(publicNavigationEnabled()&&(typeof raw!=='string'||raw.length>publicNavigationQueryLimit)){toast('Упит је предугачак. Највише 200 знакова.');return;}location.hash=searchHref(String(raw).trim());return;}
    if(event.target.id==='reviewed-source-search-form'){event.preventDefault();const q=String(event.target.elements.namedItem('query')?.value||'').trim();const usage=String(event.target.elements.namedItem('usage')?.value||'all');const targetHash='#/izvori?reviewed=visual'+(q?'&q='+encodeURIComponent(q):'')+(usage!=='all'?'&usage='+encodeURIComponent(usage):'');pendingReviewedSearchFocus=targetHash;if(location.hash===targetHash)focusReviewedSearchResults();else location.hash=targetHash;return;}
    if(event.target.id==='source-publication-form'){event.preventDefault();goPublicationRange(event.target);return;}
    if(event.target.id==='source-compare-form'){event.preventDefault();goSourceComparison(event.target);return;}
    if(event.target.id==='asset-register-search'){event.preventDefault();assetRegisterQuery=new FormData(event.target).get('query')||'';assetRegisterPageNumber=0;render(false);return;}
    if(event.target.id==='path-form'){event.preventDefault();const f=new FormData(event.target),years=networkPathYears(document.location?.hash||''),el=document.getElementById('path-result');const from=f.get('from'),to=f.get('to');const renderPath=(path,order)=>`<div class="eyebrow">${path.length} ОДНОСА У УЧИТАНОМ ГРАФУ</div><p>Редослед читања путање</p><ol class="network-path-reading-order" aria-label="Редослед читања путање">${order.map(id=>`<li>${esc(E.get(id).name||id)}</li>`).join('')}</ol><p class="scope-badge">${path.filter(step=>step.sourceResolution.links.length).length} од ${path.length} корака има бар један једнозначно разрешен запис извора. То није оцена јачине доказа.</p>${path.map(({relation:r,sourceResolution},i)=>`<article class="source-card"><div class="source-icon">${i+1}</div><div><h3>${esc(E.get(r.from).name)} → ${esc(E.get(r.to).name)}</h3><p>${esc(r.label)} · ${esc(r.period)}</p><p>${esc(({FACT:'Чињеница по извору',ALLEGATION:'Приписани навод',INFERENCE:'Закључак за проверу',DISPUTED:'Оспорени навод',HYPOTHESIS:'Хипотеза'})[r.claimClass]||'Врста тврдње није утврђена')}</p>${r.verificationStatus==='AI_SOURCE_REVIEW_PENDING_EDITORIAL'?'<p class="scope-badge">Запис чека додатни уреднички преглед.</p>':''}${pathSourceLinks(r,sourceResolution)}</div></article>`).join('')}`; const section=year=>{const paths=shortestPath(from,to,true,year),valid=(paths||[]).map(path=>({path,order:networkReadingSequence(path,from,to)})).filter(x=>x.order),primary=valid[0],alternative=valid[1];return paths===null||paths.length&&!primary?empty('Путања није пронађена.','Није пронађена једнозначно разрешена путања у четири корака. То не доказује да повезаност не постоји.'):!primary?'<p>Изабрали сте исти субјект.</p>':renderPath(primary.path,primary.order)+(alternative?'<details class="graph-alternative-route"><summary>Друга путања са истим бројем корака</summary>'+renderPath(alternative.path,alternative.order)+'</details>':'');};el.innerHTML=years===null?'<p>Изаберите исправан временски опсег мреже.</p>':years[0]===null?section(null):'<p>Сваки корак има унет затворен период који обухвата део изабране године. Датуми нису независно проверени. Кораци не морају бити истовремени. Записи без утврђеног периода или једнозначно разрешеног извора, као и записи са различитим унетим годинама, нису обухваћени.</p>'+years.map(year=>'<section aria-label="Записи у години '+year+'"><h3>Записи у години '+year+'</h3>'+section(year)+'</section>').join('');localize(el);return;}
    if(event.target.id==='contribute-form'){event.preventDefault();readContributeForm();const error=contributionValidate();if(error){const el=document.getElementById('contribute-error');if(el)el.textContent=tr(error);return;}contributeStatus=null;showContribution('review');return;}
    if(event.target.id!=='source-form')return;event.preventDefault();const form=new FormData(event.target);
    const draft={id:uid(),title:form.get('title').trim(),url:form.get('url').trim(),publisher:form.get('publisher').trim(),note:form.get('note').trim(),caseId:form.get('caseId'),publishedAt:form.get('publishedAt'),eventDate:form.get('eventDate'),createdAt:new Date().toISOString()};
    if(!validDraft(draft)||!draft.note||!draft.publisher){document.getElementById('form-error').textContent=tr('Унесите наслов, извор, опис и исправан HTTP или HTTPS линк.');return;}
    workspace.drafts.push(draft);const ok=persist();closeModal();if(location.hash==='#/radni-sto')render(false);else location.hash='#/radni-sto';if(ok)toast('Извор је сачуван као траг за проверу.');
  });
  let roleFocusReceipt=null;
  const evidenceFocusRoute=hash=>{
    const prefix='#/istrazivanje?';
    if(typeof hash!=='string'||!hash.startsWith(prefix))return false;
    const query=hash.slice(prefix.length);
    return !query.includes('?')&&window.DOSIJE_ROLE_WORKBENCH?.parse?.(new URLSearchParams(query))||null;
  };
  const roleHash=hash=>evidenceFocusRoute(hash)?.mode==='roles';
  const compareTransition=(action,from,to)=>{
    const a=evidenceFocusRoute(from),b=evidenceFocusRoute(to);
    const regulatory=s=>s?.mode==='roles'&&s.scope==='regulatory'&&!s.chain;
    return action==='entry'&&regulatory(a)&&['all','official_outcome_or_status'].includes(a.role)&&b?.mode==='compare'||
      action==='swap'&&a?.mode==='compare'&&b?.mode==='compare'&&a.left===b.right&&a.right===b.left||
      action==='back'&&a?.mode==='compare'&&regulatory(b)&&b.role==='official_outcome_or_status';
  };
  document.addEventListener('click',event=>{
    roleFocusReceipt=null;
    if(event.defaultPrevented||event.button!==0||event.detail!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const roleAnchor=event.target?.closest?.('nav[data-evidence-role-filter] a[href]');
    const anchor=roleAnchor||event.target?.closest?.('a[data-evidence-compare-action][href]');
    if(!anchor||anchor!==document.activeElement||anchor.hasAttribute('target')||anchor.hasAttribute('download'))return;
    const from=location.hash,to=anchor.getAttribute('href');
    if(!roleAnchor){
      const action=anchor.dataset.evidenceCompareAction;
      if(from!==to&&compareTransition(action,from,to))roleFocusReceipt={from,to,action};
      return;
    }
    const dimension=anchor.closest('nav[data-evidence-role-filter]')?.dataset.evidenceRoleFilter;
    if(!['scope','role'].includes(dimension)||!roleHash(from)||!roleHash(to)||from===to)return;
    roleFocusReceipt={from,to,dimension};
  });
  function takeRoleFocus(event){
    const r=roleFocusReceipt;roleFocusReceipt=null;
    if(!r||location.hash!==r.to||!(r.action?compareTransition(r.action,r.from,r.to):roleHash(r.to)))return null;
    try{return new URL(event.oldURL).hash===r.from&&new URL(event.newURL).hash===r.to?r:null;}catch{return null;}
  }
  function moveRoleFocus(r){
    if(!r||location.hash!==r.to)return;
    if(r.action){
      let targets=[...document.querySelectorAll(r.action==='back'?'a[data-evidence-compare-action="entry"]':'[data-evidence-compare-focus]')];
      if(r.action==='back'&&!targets.length)targets=[...document.querySelectorAll('[data-evidence-compare-return]')];
      if(targets.length===1){
        targets[0].focus({preventScroll:true});targets[0].scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'});
      }
      return;
    }
    const items=[...document.querySelectorAll('nav[data-evidence-role-filter="'+r.dimension+'"] a[aria-current="page"]')].filter(el=>el.getAttribute('href')===r.to);
    if(items.length!==1)return;
    items[0].focus({preventScroll:true});items[0].scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  window.addEventListener('hashchange',event=>{validateSourceEventHashChange(event);const focus=typeof takeRoleFocus==='function'?takeRoleFocus(event):null;const atlasFocus=window.DOSIJE_CORPUS_ATLAS?.takeCoverageFocus?.(event,location.href);directoryPageNumber=0;chronologyPageNumber=0;state.accusedShown=40;state.query='';state.graphSelection=null;closeModal({navigation:true});render(!focus);if(typeof maybeRefreshWholeRegistry==='function')maybeRefreshWholeRegistry();if(focus)moveRoleFocus(focus);if(atlasFocus&&corpusAtlasEntry(location.hash)===1)window.DOSIJE_CORPUS_ATLAS.focusCoverageHeading(document.getElementById('corpus-atlas-view'),atlasFocus);});
  window.DOSIJE_DOSSIER={data:personDossierData,html:personDossierSections,rebuttals:personRebuttalsFor,institutionalEvent,institutionalEventText,nameMentioned:dossierNameMentioned};
  window.DOSIJE_HOME={edgeMeaning,edgeVerb:homeEdgeVerb,claimLabel:homeClaimLabel,mapModel:homeMapModel,mapSeed:homeMapSeed,mapSVG:homeMapSVG,panelNode:homePanelNodeHTML,panelEdge:homePanelEdgeHTML,panel:homePanelHTML,foot:homeMapFootHTML,textEquivalent:homeMapTextHTML,story:storyCardHTML,storySceneActors,refresh:refreshHomeMap,setState:patch=>{Object.assign(state,patch);},snapshot:()=>({seed:state.homeSeed,size:state.homeMapSize,panel:state.homePanel,stack:[...state.homePanelStack]})};
  // Тест интерфејс карте карактера: чисте функције без отварања модала.
  window.DOSIJE_PROFILE={details:profileDetailsPage,enhance:enhanceProfileContext,card:gameCardHTML,hud:ghudHTML,wealth:wealthBarsHTML,typeBar:relationTypeBarHTML,chips:relationChipsSectionHTML,chip:(eid,rid)=>relationChipHTML(E.get(eid),D.relations.find(r=>r.id===rid)),timeline:timelineGameSectionHTML,strip:timelineStripHTML,minimap:profileMiniMapHTML,ownership:orgOwnershipBlockHTML,faction:profileFaction,legalLevel,layerOf:relationLayer,eventLayer:eventLayerOf,history:declarationHistory,edgeDetail:homePanelEdgeHTML};
  // Тест интерфејс тока доприноса: чисте функције без отварања модала.
  window.DOSIJE_CONTRIBUTE={kinds:CONTRIBUTION_KINDS,attachmentTypes:ATTACHMENT_TYPES,urlLimit:CONTRIBUTE_URL_LIMIT,bodyLimit:CONTRIBUTE_BODY_LIMIT,bridge:()=>CONTRIBUTE_BRIDGE,seedFromDataset:dataset=>contributionSeedFrom({dataset}),open:seed=>{contributeDraft=normalizeContribution(seed||{});contributeStatus=null;return contributionFormHTML();},form:()=>contributionFormHTML(),review:()=>contributionReviewHTML(),status:value=>{contributeStatus=value||null;return contributionStatusHTML();},draft:()=>contributeDraft,setDraft:patch=>{if(contributeDraft)Object.assign(contributeDraft,patch);},title:()=>contributionTitle(contributeDraft),compactBody:()=>contributionCompactBody(contributeDraft),issueURL:()=>buildGitHubIssueURL(contributeDraft),fullText:()=>contributionFullText(contributeDraft),signalJSON:()=>contributionSignalJSON(contributeDraft,2),validate:()=>contributionValidate(),questions:()=>contributionQuestionSignals().slice(0,24).map(s=>({id:s.id,label:s.label})),questionsHTML:doprinesiQuestionsHTML};
  window.DOSIJE_ATLAS={model:territoryModel,data:atlasData,svg:atlasSVG,legend:atlasLegendItems,details:atlasDetails,refresh:refreshAtlasHome,setState:patch=>{Object.assign(state,patch);},snapshot:()=>({territory:state.atlasTerritory,year:state.graphYear,compare:state.graphCompare,before:state.graphBefore,after:state.graphAfter,relation:state.graphRelation,page:state.graphPage})};
  // Прелаз преко 850px поново исцртава атлас у одговарајући распон.
  const atlasHasMedia=typeof window.matchMedia==='function';
  let atlasWasMobile=atlasHasMedia&&window.matchMedia('(max-width:850px)').matches;
  if(atlasHasMedia)window.addEventListener('resize',()=>{const mobile=window.matchMedia('(max-width:850px)').matches;if(mobile!==atlasWasMobile){atlasWasMobile=mobile;if(document.querySelector('.home-atlas.power-atlas'))refreshAtlasHome();}});
  setInterval(()=>{const route=location.hash.split('/')[1]||'',files=[];if(['istrazivanje','tragovi'].includes(route))files.push('research-state.js');if(route==='radni-sto')files.push('inbox.js');for(const filename of files){const script=document.createElement('script');script.src=filename;script.onload=()=>{script.remove();if(filename==='research-state.js'&&!document.querySelector('dialog[open]'))render(false);};script.onerror=()=>script.remove();document.head.append(script);}},30000);
  window.DOSIJE_NAMESAKES?.install({revision:()=>D.meta?.revision,localize});
  render();
  maybeRefreshWholeRegistry();
})();




