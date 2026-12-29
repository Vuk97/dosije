/* Small data for the list routes. The whole graph loads only when a reader asks for something that needs it. */
(() => {
  'use strict';
  if (!document.getElementById('dosije-app-scripts')) return;
  const INDEX = 'route-slices/light.json', LIMIT = 25000000;
  // Tools for reading one source, one act or one tender. No list route uses them; they load before any other route opens.
  const LATER = new RegExp('^(?:' + ['data-source-additions', 'curated-question-bindings', 'public-question-evidence', 'question-coverage',
    'legacy-candidate-paths', 'topic-evidence', 'rzs-data', 'investigation-dimensions', 'source-[a-z0-9-]+', 'tamnava-[a-z-]+',
    'procurement-[a-z-]+', 'ec2023-[a-z-]+', 'editorial-review-[a-z-]+', 'corpus-(?!atlas-loader)[a-z-]+',
    'scene-(?:sources|network|research|cross-links|topic-evidence|asset-index|question-coverage|case-research|actor-research|appointment-chains|find-document-number|uzzpro-bulletin02|dri-pkb-page43)',
    'scene-(?:sepa|rzs|source|corpus|procurement|evidence|expo|kzk)-[a-z-]+',
    'scene-[a-z0-9-]+-(?:reference|references|source|notice|reading|developments?|report|citations?|locator|copy|proposal-source|predecessors|navigation|conflict|lookup)'
  ].join('|') + ')\\.js$');
  // The few of them that a profile and the network print with.
  const PROFILE = /^(?:scene-(?:cross-links|topic-evidence|appointment-chains|actor-research|network)|investigation-dimensions|topic-evidence|source-timeline-resolver|source-scope-caution)\.js$/;
  // The case renderer eagerly shows its checklist, case research, reviewed
  // source context and exact source notices. Keep their original dependencies
  // (including every ordered data part); only unrelated LATER tools may wait.
  const CASE = new RegExp('^(?:' + [
    'data-source-additions', 'scene-sources', 'source-scope-caution', 'curated-question-bindings',
    'source-review-data-part-[0-9]+', 'source-reviews', 'source-model-constants-part-[0-9]+',
    'source-reviews-model', 'editorial-review-history(?:-data)?', 'scene-source-reviews', 'scene-case-research',
    'scene-ns-kzz-development', 'scene-ns-admin-developments', 'scene-azotara-appeal-notice', 'scene-jovanovic-editorial-reading',
    'scene-(?:ombudsman-forwarding-report|curuvija-kzz-source|kopernikus-uzp-source|vrsac-sale-notice|morava-commission-proposal-source|b92-execution-resolution-source|dri-audit-summary-source|dri-earlier-audit-citation|tirsova-agreement-reference|pcm-eligibility-reference|aers-opinion-reference|morava-corridor-legislative-reading|metro-protocol-predecessors|dri-post-audit-citation|dri-procurement-post-audit-conflict|expo-pavilion-procurement-reference|kzk-generalstab-reading-locator|mfin-accounting-opinion-locator|cins-novi-pazar-act-copy|ecs-registry-reference)'
  ].join('|') + ')\\.js$');
  const texts = new Map();
  let later = null, waiting = [];
  // A shared address of the big map on the home page and the ties of a whole case need every record.
  const routeOf = hash => /^#\/?(?:\?mapa=|mreza\/)/.test(hash) ? '?' : String(hash || '').replace(/^#\/?/, '').split(/[/?]/)[0];
  const same = (a, b) => ['revision', 'coreSha256', 'relationsSha256'].every(k => /^[a-f0-9]{64}$/.test(a?.[k]) && a[k] === b?.[k]);

  async function json(path) {
    const response = await fetch(path, {cache: 'no-store', mode: 'same-origin', redirect: 'error'});
    if (!response.ok) throw new Error(path + ' unavailable');
    return response.json();
  }
  async function sealed(path) {
    const digest = /^route-slices\/([a-f0-9]{64})\.json(\.gz)?$/.exec(path);
    if (!digest) throw new Error('light path');
    if (!texts.has(path)) {
      const response = await fetch(path, {mode: 'same-origin', redirect: 'error'});
      if (!response.ok) throw new Error(path + ' unavailable');
      const raw = await response.arrayBuffer();
      const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), b => b.toString(16).padStart(2, '0')).join('');
      if (actual !== digest[1]) throw new Error(path + ' digest mismatch');
      const body = digest[2] ? new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')) : new Blob([raw]).stream();
      const text = await new Response(body).text();
      if (text.length > LIMIT) throw new Error(path + ' too large');
      texts.set(path, text);
      if (texts.size > 24) texts.delete(texts.keys().next().value);
    }
    // Parsed again on every entry: the reader's code adds rows to the data it receives.
    return JSON.parse(texts.get(path));
  }
  // Register names repeat in both scripts and in every source address, so the slice keeps the Latin name once.
  const LATIN = Object.fromEntries([...'abvgdđežzijklmnoprstćufhcčš'].map((c, i) => [c, [...'абвгдђежзијклмнопрстћуфхцчш'][i]]));
  const ROMAN = {'љ': 'lj', 'Љ': 'Lj', 'њ': 'nj', 'Њ': 'Nj', 'џ': 'dž', 'Џ': 'Dž'};
  for (const [l, c] of Object.entries(LATIN)) { ROMAN[c] = l; ROMAN[c.toUpperCase()] = l.toUpperCase(); }
  const PAIRS = {'dž': 'џ', lj: 'љ', nj: 'њ'};
  const cyrillic = text => text.replace(/dž|lj|nj/gi, m => { const c = PAIRS[m.toLowerCase()]; return m[0] === m[0].toLowerCase() ? c : c.toUpperCase(); })
    .replace(/[a-zčćšžđ]/gi, c => LATIN[c] || LATIN[c.toLowerCase()]?.toUpperCase() || c);
  const slug = text => text.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  function unpack({people, bodies, roles, periods, days, rows}) {
    const entities = [], sources = [], relations = [];
    const persons = people.map(([record, latin, id, name, address, plain, sourceId]) => {
      const person = {id: id || 'registry-person-' + record, name: name || cyrillic(latin), type: 'person'};
      const source = {id: sourceId || 'registry-source-person-' + record, title: (plain ? '' : 'Имовина и функције: ') + latin, publisher: 'Imovina funkcionera',
        url: 'https://imovina-funkcionera.online/funkcioner/' + record + '-' + (address || slug(latin))};
      entities.push(person); sources.push(source);
      return [person, [source.id]];
    });
    const metadata = {relationshipType: 'APPOINTMENT'};
    for (let i = 0; i < rows.length; i += 5) {
      const [person, sourceIds] = persons[rows[i]], [to, toName, body] = bodies[rows[i + 1]], [label, role] = roles[rows[i + 2]];
      relations.push({id: 'registry-role-' + i / 5, from: person.id, fromName: person.name, to, toName, label, period: periods[rows[i + 3]],
        asOf: days[rows[i + 4]], evidenceLocator: 'Функције / ' + role + ' / ' + body, sourceIds, metadata});
    }
    return {entities, sources, relations};
  }
  // The rows that the ranked search reads, put together from texts that the register repeats (scripts/build_find_pack.py).
  function unpackFind({terms, bodies, by, days, people, kinds, organisations, whole, titles}) {
    const entities = [], sources = [], links = new Map(), names = people.names.split('\n');
    const roman = text => { let out = ''; for (const c of text) out += ROMAN[c] ?? c; return out; };
    for (let i = 0, at = 0; i < people.ids.length; i++) {
      const number = String(people.ids[i]), name = names[i], timeline = [];
      const findParts = [];
      let role = '', find = '';
      for (let n = 0; n < people.sizes[i]; n++, at += 4) {
        const term = terms[people.rows[at]], body = bodies[people.rows[at + 1]], authority = by[people.rows[at + 2]], date = days[people.rows[at + 3]];
        const line = term + ' / ' + body;
        if (n < 2) role += (n ? ' · ' : '') + line;
        find += (n ? ' ' : '') + term + ' ' + body;
        findParts.push(term, body);
        if (date) timeline.push({date, text: line + '.' + (authority ? ' Именовао: ' + authority + '.' : '')});
      }
      const id = 'registry-person-' + number, filedAt = days[people.filed[i]];
      entities.push({id, name, type: 'person', role: role || 'Профил у јавном регистру; функција није издвојена.', registrySearchText: find, findParts,
        registryRecord: {kind: 'person', id: number}, timeline, sourceIds: [], ...(filedAt && {registrySummary: {latestReport: {filedAt}}})});
      links.set(id, people.links[i]);
      if (titles[number] !== 0) sources.push({id: 'registry-source-person-' + number, title: 'Имовина и функције: ' + (titles[number] || roman(name)),
        publisher: 'Imovina funkcionera', kind: 'registry-mirror', ...(!titles[number] && {findName: name})});
    }
    for (const [suffix, body, kind, count] of organisations) {
      const id = 'registry-' + suffix;
      entities.push({id, name: bodies[body], type: kinds[kind][0], role: kinds[kind][1], classificationBasis: '', timeline: [], sourceIds: []});
      links.set(id, count);
    }
    for (const [row, count] of whole) { entities.push(row); links.set(row.id, count); }
    return {entities, sources, links};
  }
  // Separate compact search admission; malformed and unsupported queries retain
  // stock full ranking, never the partial list/overview slice.
  function compactSearchRoute(hash){
    const [route,raw,...extra]=String(hash).split('?');
    if(route!=='#/pretraga'||extra.length)return false;
    let p;try{if(/[\x00-\x1f\x7f]/.test(decodeURIComponent((raw||'').replace(/\+/g,' '))))return false;p=new URLSearchParams(raw||'');}catch{return false;}
    const q=p.get('q')||'',kind=p.get('vrsta')||'';
    return ![...p.keys()].some(k=>!['q','vrsta','pregled'].includes(k))&&!['q','vrsta','pregled'].some(k=>p.getAll(k).length>1)&&q.length<=200&&(!kind||['person','organization','case','archive','source'].includes(kind));
  }
  let searchEpoch=0;
  addEventListener('hashchange',()=>{searchEpoch++;});
  async function compactSearchSnapshot(hash){
    const hasWorkbench=()=>{try{const raw=localStorage.getItem('dosije.workspace.v1'),value=JSON.parse(raw);return !!raw&&!(value.version===1&&value.saved.length===0&&value.drafts.length===0);}catch{return true;}};
    const epoch=searchEpoch,current=()=>location.hash===hash&&searchEpoch===epoch&&!hasWorkbench();
    const marker=document.querySelector?.('meta[name="dosije-compact-search-experiment"]')?.content;
    const factory=window.DOSIJE_COMPACT_SEARCH_FACTORY;
    if(!compactSearchRoute(hash)||!current()||!/^[a-f0-9]{64}$/.test(marker||'')||typeof factory?.prepare!=='function')return null;
    try{
      const version=await json('data-version.json');
      if(!current()||!same(version,version))return null;
      const session=await factory.prepare({hash,marker,version,current});
      const latest=await json('data-version.json');
      if(!current()||!same(version,latest)||!same(version,session?.stamp)||session?.manifestSha256!==marker||typeof session.bind!=='function'||
         session?.data?.meta?.revision!==version.revision||!['entities','cases','sources','relations'].every(k=>Array.isArray(session.data[k])&&!session.data[k].length))return null;
      return {data:session.data,stamp:Object.freeze({...session.stamp,route:'pretraga',routes:['pretraga'],light:'search',compactSearch:true}),session};
    }catch{return null;}
  }
  function found(slice) {
    if (!slice.find) return {};
    const {entities, sources, links} = unpackFind(slice.find);
    return {entities, sources: [...slice.core.sources, ...sources], linkTotals: links};
  }
  // '#/osoba/ID' or '#/subjekt/ID', also as a search result writes it or with a filter of its ties, and the ties of the same actor, '#/mreza/ID', in any year.
  const profileOf = hash => /^#\/(?:(?:osoba|subjekt)\/([A-Za-z0-9][A-Za-z0-9._~-]*)(?:\?(?:source-reference=encoded|(?:&?(?:veza|vrsta|godina|nepoznato|broj)=[^&#]*)+))?|mreza\/(?!slucaj-)([A-Za-z0-9][A-Za-z0-9._~-]*)(?:\?[^#]*)?)$/
    .exec(String(hash || ''))?.slice(1).find(Boolean) || null;
  // A case has its own sealed record. Recognize only literal entry links the
  // reader emits, leaving unrelated queries to their existing full-route owner.
  function caseOf(hash) {
    if (typeof hash !== 'string') return null;
    const base = /^#\/(slucaj\/([A-Za-z0-9][A-Za-z0-9._~-]*))(\?[^#]*)?$/.exec(hash);
    if (!base) return null;
    const [, route, id, query] = base;
    let ordinal = null, revision, sourceReference;
    if (query) {
      const direct = /^\?dogadjaj=(0|[1-9][0-9]*)$/.exec(query);
      const encoded = /^\?source-reference=encoded(?:&dogadjaj=(0|[1-9][0-9]*)(?:&event-revision=([a-f0-9]{64}))?)?$/.exec(query);
      if (!direct && !encoded) return null;
      if (encoded) {
        sourceReference = true;
        revision = encoded[2];
      }
      const literal = direct ? direct[1] : encoded[1];
      if (literal !== undefined) {
        ordinal = Number(literal);
        if (!Number.isSafeInteger(ordinal)) return null;
      }
    }
    return Object.freeze({route, id, ordinal, hash, ...(sourceReference ? {sourceReference} : {}), ...(revision ? {revision} : {})});
  }
  const lateFor = (src, hash) => LATER.test(src) && !(caseOf(hash) ? CASE.test(src) :
    (Boolean(profileOf(hash)) || routeOf(hash) === 'mreza') && PROFILE.test(src));
  const total = value => ['entities', 'relations', 'cases', 'sources', 'people', 'organizations'].every(k => Number.isSafeInteger(value?.[k]));
  async function profileSnapshot(id, version, index) {
    const list = await sealed(index.profiles.list);
    if (list.revision !== version.revision || !total(index.profiles.totals)) return null;
    const hash = new DataView(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))).getUint32(0);
    const name = list.packs[hash % list.packs.length], pack = name && await sealed('route-slices/' + name);
    if (!pack || pack.revision !== version.revision || !Object.hasOwn(pack.rows, id)) return null;
    let row = pack.rows[id];
    if (typeof row === 'string') {
      const own = await sealed(row);
      if (own.revision !== version.revision) return null;
      row = own.rows[id];
    }
    if (row.core.entities.filter(e => e.id === id).length !== 1 || !Array.isArray(row.relations)) return null;
    const totals = index.profiles.totals, core = {...list.shared, ...list.empty, ...row.core};
    const held = new Set(core.entities.map(x => x.id));
    core.entities.push(...list.names.entities.filter(e => !held.has(e[0])).map(([id, name, type]) => ({id, name, type, sourceIds: [], timeline: []})));
    const own = new Map(core.cases.map(c => [c.id, c]));
    core.cases = list.names.cases.map(c => own.get(c.id) || c);
    if (list.brief) {
      const {actor, ...own} = row.brief || {};
      core.brief = {...list.brief, ...own};
      if (actor) core.brief.actors[id] = actor;
    }
    return {data: {...core, relations: row.relations},
      stamp: Object.freeze({light: 'profile', route: 'profile', routes: [], profile: id, revision: version.revision, people: totals.people, caseCount: totals.cases, totals})};
  }
  // Independent, opt-in early signs transport. The marker pins the exact
  // existing signs member, not a second projection or a replacement ranking.
  const earlyMarkerNode=()=>document.querySelector?.('meta[name="dosije-early-navigation"]')??null;
  const earlyMarker=()=>earlyMarkerNode()?.content??null;
  const earlySplitNode=()=>document.querySelector?.('meta[name="dosije-early-navigation-split"]')??null;
  const earlyLimit=400000;
  const earlyHex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const earlySize=(v,max)=>Number.isSafeInteger(v)&&v>0&&v<=max;
  const earlyHash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('');
  const earlySRI=hex=>'sha256-'+btoa(String.fromCharCode(...hex.match(/../g).map(x=>parseInt(x,16))));
  function earlyPin(marker){
    if(typeof marker!=='string'||marker.length>2048)return null;
    try{
      const p=JSON.parse(marker),keys=['version','revision','coreSha256','relationsSha256','versionSha256','versionBytes','path','gzipSha256','gzipBytes','rawSha256','rawBytes','navSha256','navBytes'];
      const splitKeys=['splitSha256','splitManifestBytes','splitGzipBytes','splitRawBytes','splitSourceSha256','splitSourceBytes'];
      if(p&&Object.hasOwn(p,'splitSha256'))keys.push(...splitKeys);
      if(!p||Object.keys(p).length!==keys.length||keys.some(k=>!Object.hasOwn(p,k))||p.version!==1||
        !['revision','coreSha256','relationsSha256','versionSha256','gzipSha256','rawSha256','navSha256'].every(k=>earlyHex(p[k]))||
        !earlySize(p.versionBytes,4096)||!earlySize(p.gzipBytes,earlyLimit)||!earlySize(p.rawBytes,LIMIT)||!earlySize(p.navBytes,100000)||
        p.versionBytes+p.gzipBytes+p.navBytes>earlyLimit||p.path!=='route-slices/'+p.gzipSha256+'.json.gz')return null;
      if(Object.hasOwn(p,'splitSha256')){
        if(typeof earlyModule?.splitPin!=='function')return null;
        earlyModule.splitPin(p);
      }
      return p;
    }catch{return null;}
  }
  const earlyModule=window.DOSIJE_PUBLIC_NAVIGATION_SEARCH;
  const earlyReceipts=new WeakMap();
  function earlyNavigationAvailable(){
    const p=earlyPin(earlyMarker()),tag=document.getElementById('dosije-early-navigation-module'),split=earlySplitNode();
    const extended=!!p&&Object.hasOwn(p,'splitSha256');
    return !!(p&&typeof earlyModule?.create==='function'&&tag?.getAttribute('src')==='public-navigation-search.js'&&
      tag.getAttribute('integrity')===earlySRI(p.navSha256)&&tag.getAttribute('crossorigin')==='anonymous'&&
      (extended?split&&earlyHex(p.splitSha256)&&split.content===p.splitSha256&&typeof earlyModule?.loadSplit==='function'&&typeof earlyModule?.queryKind==='function':!split));
  }
  function earlyNavigationVerified(receipt){
    const own=receipt?.index&&earlyReceipts.get(receipt.index);
    return !!(own&&earlyNavigationAvailable()&&own.node===earlyMarkerNode()&&own.marker===earlyMarker()&&own.marker===receipt.marker&&own.path===receipt.path&&own.revision===receipt.revision&&
      own.splitNode===earlySplitNode()&&(!own.splitNode||own.splitNode.content===own.splitMarker));
  }
  let earlyFlight=null;
  const earlyCheck=flight=>{
    if(!flight.scopes.some(live=>live()))flight.controller.abort();
    if(flight.controller.signal.aborted)throw Error('Early search superseded');
  };
  addEventListener('hashchange',()=>{if(earlyFlight&&!earlyFlight.scopes.some(live=>live()))earlyFlight.controller.abort();});
  async function earlyStream(body,cap,flight){
    if(!body?.getReader)throw Error('Early search stream unavailable');
    const reader=body.getReader(),chunks=[];let size=0,done=false;
    const cancel=()=>{void reader.cancel().catch(()=>{});};flight.controller.signal.addEventListener('abort',cancel,{once:true});
    try{
      earlyCheck(flight);
      for(;;){const part=await reader.read();earlyCheck(flight);if(part.done){done=true;break;}
        if(!(part.value instanceof Uint8Array)||!part.value.byteLength||size+part.value.byteLength>cap)throw Error('Early search stream exceeds exact bound');
        size+=part.value.byteLength;chunks.push(part.value);
      }
      const raw=new Uint8Array(size);let offset=0;for(const chunk of chunks){raw.set(chunk,offset);offset+=chunk.byteLength;}return raw;
    }finally{flight.controller.signal.removeEventListener('abort',cancel);if(!done)cancel();reader.releaseLock();}
  }
  async function earlyVerified(raw,size,digest,flight){
    earlyCheck(flight);if(raw.byteLength!==size||await earlyHash(raw)!==digest)throw Error('Early search exact pin differs');earlyCheck(flight);return raw;
  }
  async function earlyFetch(path,flight){
    earlyCheck(flight);const response=await fetch(path,{cache:'no-store',mode:'same-origin',redirect:'error',signal:flight.controller.signal});
    earlyCheck(flight);if(!response.ok)throw Error('Early search resource unavailable');return response;
  }
  async function earlyLoad(flight,p,marker){
    const versionResponse=await earlyFetch('data-version.json',flight);
    const versionRaw=await earlyVerified(await earlyStream(versionResponse.body,p.versionBytes,flight),p.versionBytes,p.versionSha256,flight);
    const version=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(versionRaw));
    if(!same(version,p))throw Error('Early search edition differs');
    if(flight.splitNode){
      const split=await earlyModule.loadSplit(async(path,opts)=>{earlyCheck(flight);const response=await fetch(path,opts);earlyCheck(flight);return response;},
        {pin:p,kind:flight.kind,signal:flight.controller.signal});
      earlyCheck(flight);
      if(!earlyNavigationAvailable()||split.index.revision!==p.revision||split.kind!==flight.kind||
         split.complete!==(flight.kind===null)||earlyMarkerNode()!==flight.node||earlyMarker()!==marker||
         earlySplitNode()!==flight.splitNode||flight.splitNode.content!==flight.splitMarker)throw Error('Early split receipt differs');
      const receipt=Object.freeze({index:split.index,revision:p.revision,path:p.path,marker,kind:split.kind,complete:split.complete});
      earlyReceipts.set(split.index,{...receipt,node:flight.node,splitNode:flight.splitNode,splitMarker:flight.splitMarker});return receipt;
    }
    let rawText=texts.get(p.path);
    if(rawText!==undefined){
      // A previous stock sealed load is accepted only after the independent
      // exact raw receipt (including size) also matches this marker.
      await earlyVerified(new TextEncoder().encode(rawText),p.rawBytes,p.rawSha256,flight);
    }else{
      const response=await earlyFetch(p.path,flight),encoding=(response.headers?.get?.('content-encoding')||'').trim().toLowerCase();
      const codings=encoding?encoding.split(',').map(v=>v.trim()):[];
      if(codings.some(v=>!['gzip','x-gzip','br','deflate','zstd','identity'].includes(v)))throw Error('Early search encoding unsupported');
      const decodedHTTP=codings.some(v=>v!=='identity');
      const packed=await earlyStream(response.body,decodedHTTP?Math.max(p.rawBytes,p.gzipBytes):p.gzipBytes,flight);
      let raw;
      if(decodedHTTP&&!(packed[0]===31&&packed[1]===139))raw=await earlyVerified(packed,p.rawBytes,p.rawSha256,flight);
      else{
        await earlyVerified(packed,p.gzipBytes,p.gzipSha256,flight);
        raw=await earlyVerified(await earlyStream(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')),p.rawBytes,flight),p.rawBytes,p.rawSha256,flight);
      }
      rawText=new TextDecoder('utf-8',{fatal:true}).decode(raw);
    }
    earlyCheck(flight);
    if(!earlyNavigationAvailable())throw Error('Early search module unavailable');
    const index=earlyModule.create(JSON.parse(rawText));
    if(index.revision!==p.revision)throw Error('Early search index edition differs');
    earlyCheck(flight);if(earlyMarkerNode()!==flight.node||earlyMarker()!==marker)throw Error('Early search marker changed');
    texts.set(p.path,rawText);if(texts.size>24)texts.delete(texts.keys().next().value);
    const receipt=Object.freeze({index,revision:p.revision,path:p.path,marker});earlyReceipts.set(index,{...receipt,node:flight.node,splitNode:null});return receipt;
  }
  async function earlyNavigation(scope){
    const node=earlyMarkerNode(),marker=node?.content??null,p=earlyPin(marker),epoch=searchEpoch,splitNode=earlySplitNode(),splitMarker=splitNode?.content??null;
    if(!p||!earlyNavigationAvailable()||!scope||typeof scope.hash!=='string'||typeof scope.current!=='function'||scope.revision!==p.revision||!globalThis.crypto?.subtle||typeof DecompressionStream!=='function'||typeof AbortController!=='function')return null;
    // A caller without a query (the ordinary app/typed-search mount) always
    // receives the complete index. Only the standalone early preview can ask
    // for a provably explicit kind.
    const kind=splitNode&&typeof scope.query==='string'?earlyModule.queryKind(scope.query):null;
    const live=()=>{try{return scope.hash===location.hash&&epoch===searchEpoch&&earlyMarkerNode()===node&&earlyMarker()===marker&&
      earlySplitNode()===splitNode&&(!splitNode||splitNode.content===splitMarker)&&scope.current()===true;}catch{return false;}};
    if(!live())return null;
    let flight=earlyFlight;
    if(!flight||flight.marker!==marker||flight.node!==node||flight.splitNode!==splitNode||flight.splitMarker!==splitMarker||flight.kind!==kind||flight.controller.signal.aborted){
      if(flight)flight.controller.abort();
      flight={marker,node,splitNode,splitMarker,kind,controller:new AbortController(),scopes:[live]};earlyFlight=flight;
      flight.promise=earlyLoad(flight,p,marker).finally(()=>{if(earlyFlight===flight)earlyFlight=null;});
    }else flight.scopes.push(live);
    try{const receipt=await flight.promise;return live()?receipt:null;}catch{return null;}
    finally{flight.scopes=flight.scopes.filter(x=>x!==live);}
  }

  const signs = async path => { const data = await sealed(path); if (!Array.isArray(data.rows)) throw new Error('signs'); return data; };
  // The search box of any page reads the same rows as '#/pretraga', without changing the page under it.
  async function finder() {
    try {
      const found = await snapshot('#/pretraga');
      return found?.data.linkTotals ? found.data : null;
    } catch { return null; }
  }
  async function snapshot(hash) {
    if(routeOf(hash)==='pretraga'&&document.querySelector?.('meta[name="dosije-compact-search-experiment"]'))return compactSearchSnapshot(hash);

    try {
      const entry = caseOf(hash);
      if (entry) {
        // The cold-shell record owner validates the sealed case, actual event
        // ordinal and captured hash. Never fetch a second case projection here.
        const record = window.DOSIJE_LIGHT?.record;
        return typeof record === 'function' ? await record(entry.route, entry.hash) : null;
      }
      if (!globalThis.crypto?.subtle || typeof DecompressionStream !== 'function') return null;
      const [version, index] = await Promise.all([json('data-version.json'), json(INDEX)]);
      const route = routeOf(hash), profile = profileOf(hash);
      if (profile && index.profiles && same(version, index)) {
        const result=await profileSnapshot(profile,version,index);
        if(result&&recordFirstIntent(hash)&&location.hash===hash) recordFirstProfile={hash,result};
        return result;
      }
      if (!same(version, index) || !index.routes || !Object.hasOwn(index.routes, route)) return null;
      const slice = await sealed(index.routes[route]);
      if (slice.revision !== version.revision || !slice.routes?.includes(route) || slice.core?.meta?.revision !== version.revision ||
          !['cases', 'entities', 'sources'].every(k => Array.isArray(slice.core[k])) || !Array.isArray(slice.relations) ||
          !['entities', 'relations', 'cases', 'sources', 'people', 'organizations'].every(k => Number.isSafeInteger(slice.totals?.[k]))) return null;
      return {data: {...slice.core, relations: slice.relations, ...(slice.offices && unpack(slice.offices)), ...found(slice)}, stamp: Object.freeze({light: slice.name, route, routes: slice.routes,
        revision: version.revision, people: slice.totals.people, caseCount: slice.totals.cases, totals: slice.totals})};
    } catch { return null; }
  }
  function add(src,integrity=null) {
    return new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.async = false; script.src = src;
      if(integrity){script.integrity=integrity;script.crossOrigin='anonymous';}
      script.onload=resolve;script.onerror=()=>{if(integrity){script.remove();reject(Error('Deferred required script unavailable'));}else resolve();};
      document.head.appendChild(script);
    });
  }
  // A required pinned deferred asset remains waiting until its verified
  // insertion succeeds. Concurrent route/tool requests share that insertion.
  const deferredFlights = new WeakMap();
  function restoreDeferred(item) {
    if (!waiting.includes(item)) return Promise.resolve();
    if (deferredFlights.has(item)) return deferredFlights.get(item);
    const flight = add(item.src, item.integrity).then(() => {
      waiting = waiting.filter(row => row !== item);
    }).finally(() => deferredFlights.delete(item));
    deferredFlights.set(item, flight);
    return flight;
  }
  // First content is an additive, staged reader. The existing Home bootstrap
  // retains all scope authority and the normal app is restored in original order.
  let recordFirstProfile=null, recordFirstStarted=false;
  const recordFirstModule=()=>window.DOSIJE_RECORD_FIRST;
  function recordFirstIntent(hash){
    // The normal app owns a saved script preference/workbench and all
    // non-admitted addresses. Never substitute the default-script preview.
    try{const saved=JSON.parse(localStorage.getItem('dosije.workspace.v1')||'null');if(saved?.script==='lat'||saved?.saved?.length||saved?.drafts?.length)return false;}catch{return false;}
    const marker=document.querySelector?.('meta[name="dosije-record-first"]')?.content;
    const tag=document.getElementById('dosije-record-first-module');
    return marker&&/^sha256-[A-Za-z0-9+/]{43}=$/.test(marker)&&tag?.getAttribute?.('src')==='record-first-preview.js'&&
      tag.getAttribute('integrity')===marker&&tag.getAttribute('crossorigin')==='anonymous'&&
      typeof recordFirstModule()?.intent==='function'&&typeof recordFirstModule()?.render==='function'&&recordFirstModule().intent(hash);
  }
  function beginRecordFirst(scripts,hash,pinned){
    const intent=recordFirstIntent(hash);
    if(!intent||pinned||recordFirstStarted)return false;
    const candidate=intent.family==='osoba'&&recordFirstProfile?.hash===hash?recordFirstProfile.result:
      {data:window.DOSIJE_DATA,stamp:window.DOSIJE_ROUTE_SLICE};
    recordFirstProfile=null;
    const container=document.getElementById('app');
    let preview;
    try{preview=recordFirstModule().render(hash,candidate.data,candidate.stamp);}catch{return false;}
    if(!container||!preview||location.hash!==hash)return false;
    const roster=scripts.filter(item=>!/^data-(?:core|relations)\.js$/.test(item.getAttribute('src')));
    const required=roster.filter(item=>item.getAttribute('src')==='app.js');
    if(required.length!==1)return false;
    document.documentElement?.classList?.add('record-first-font');
    container.innerHTML=preview.html;
    const open=container.querySelector('[data-record-first-open]'),status=container.querySelector('[data-record-first-status]');
    if(!open||!status)return false;
    document.title=preview.title+' | Досије';
    recordFirstStarted=true;
    scripts.splice(0,scripts.length);
    let promotion=null, focusedRecord=null, routeMoved=false;
    const inside=node=>!!(node&&container.contains?.(node));
    const previewRoot=container.querySelector('[data-record-first]');
    const insidePreview=node=>inside(previewRoot)&&!!(node&&(node===previewRoot||previewRoot?.contains?.(node)));
    const captureFocus=event=>{focusedRecord=insidePreview(event.target)?event.target:null;};
    const relinquishRoute=()=>{routeMoved=true;focusedRecord=null;};
    // A pointer outside the preview or focus leaving a still-mounted node
    // relinquishes custody. A removed focused node may instead be the stock
    // renderer's synchronous replacement, so do not treat it as user intent.
    const relinquishPointer=event=>{if(!insidePreview(event.target))focusedRecord=null;};
    const relinquishFocus=event=>{
      const target=event.target;
      queueMicrotask(()=>{if(focusedRecord===target&&insidePreview(target)&&!insidePreview(document.activeElement))focusedRecord=null;});
    };
    const releaseFocus=()=>{
      document.removeEventListener?.('focusin',captureFocus,true);
      document.removeEventListener?.('focusout',relinquishFocus,true);
      document.removeEventListener?.('pointerdown',relinquishPointer,true);
      removeEventListener('hashchange',relinquishRoute);
    };
    const promote=()=>{
      if(promotion)return promotion;
      focusedRecord=insidePreview(document.activeElement)?document.activeElement:null;
      routeMoved=location.hash!==hash;
      document.addEventListener?.('focusin',captureFocus,true);
      document.addEventListener?.('focusout',relinquishFocus,true);
      document.addEventListener?.('pointerdown',relinquishPointer,true);
      // Keep the activating button focusable until the interactive renderer
      // replaces it. The promotion promise is the duplicate-activation guard.
      open.setAttribute?.('aria-disabled','true');status.textContent='Пун приказ се учитава…';
      removeEventListener('hashchange',promote);
      addEventListener('hashchange',relinquishRoute);
      promotion=Promise.all(roster.map(item=>new Promise((resolve,reject)=>{
        const script=document.createElement('script'),name=item.getAttribute('src');
        script.async=false;script.src=name;
        script.onload=resolve;script.onerror=()=>name==='app.js'?reject(Error(name)):resolve();
        document.head.appendChild(script);
      }))).then(()=>{
        document.documentElement?.classList?.remove('record-first-font');
        const active=document.activeElement,main=document.getElementById('main');
        if(focusedRecord&&!routeMoved&&!inside(focusedRecord)&&location.hash===hash&&
           (!active||active===document.body)&&document.hasFocus?.()!==false&&inside(main)){
          main.focus?.({preventScroll:true});
        }
      }).catch(()=>{
        if(container.contains?.(status))status.textContent='Пун приказ није учитан. Освежите страницу и покушајте поново.';
        if(container.contains?.(open)){open.removeAttribute?.('aria-disabled');open.textContent='Покушајте поново';open.onclick=()=>location.reload();}
      }).finally(releaseFocus);
      return promotion;
    };
    open.addEventListener('click',promote,{once:true});
    addEventListener('hashchange',promote,{once:true});
    if(preview.selected)container.querySelector('#record-first-selected-event')?.scrollIntoView?.({block:'nearest'});
    // Two frame turns give the initial substantive content a paint opportunity;
    // no browser timing or visual result is inferred from the native controls.
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(promote));
    else setTimeout(promote,0);
    return true;
  }
  window.DOSIJE_LIGHT = {
    snapshot, unpack, unpackFind, finder, signs, earlyNavigation, earlyNavigationAvailable, earlyNavigationVerified, profileOf, caseOf, record: null,
    covers: (stamp, hash) => !!stamp?.light && (stamp.profile?profileOf(hash)===stamp.profile:stamp.compactSearch?compactSearchRoute(hash):stamp.routes.includes(routeOf(hash))),
    // The scripts of the first page can travel while the small data does.
    warm(scripts) {
      const hash = globalThis.location?.hash;
      if(recordFirstIntent(hash)&&!document.querySelector?.('meta[name="dosije-compact-search-experiment"]'))return;
      for (const src of scripts.map(item => item.getAttribute('src'))) {
        if (/^data-(?:core|relations)\.js$/.test(src) || lateFor(src, hash)) continue;
        const link = document.createElement('link');
        link.rel = 'preload'; link.as = 'script'; link.href = src;
        document.head.appendChild(link);
      }
    },
    // Before a case or profile opens from another light route, restore the
    // tools its own complete first display requires, in their original order.
    need(hash) {
      if (!caseOf(hash) && !profileOf(hash) && routeOf(hash) !== 'mreza') return null;
      const now = waiting.filter(x => !lateFor(x.src, hash));
      if (now.some(x => x.integrity || deferredFlights.has(x))) return (async() => {
        for (const next of now) await restoreDeferred(next);
      })();
      waiting = waiting.filter(x => lateFor(x.src, hash));
      return Promise.all(now.map(x => add(x.src, x.integrity)));
    },
    // Called once, when the reader starts on a qualified light route.
    postpone(scripts) {
      const hash = globalThis.location?.hash;
      const late = item => lateFor(item.getAttribute('src'), hash);
      const pinned=Boolean(document.querySelector?.('meta[name="dosije-compact-search-experiment"]')?.content);
      waiting = scripts.filter(late).map(item => ({src:item.getAttribute('src'),integrity:pinned?item.getAttribute('integrity'):null}));
      scripts.splice(0, scripts.length, ...scripts.filter(item => !late(item)));
      beginRecordFirst(scripts,hash,pinned);
    },
    rest: () => later ||= (waiting.some(x=>x.integrity || deferredFlights.has(x))?(async()=>{
      while(waiting.length)await restoreDeferred(waiting[0]);
    })().catch(error=>{later=null;throw error;}):Promise.all(waiting.splice(0).map(x=>add(x.src))))
  };
})();
