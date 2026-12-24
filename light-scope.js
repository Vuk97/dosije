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
      if (!globalThis.crypto?.subtle || typeof DecompressionStream !== 'function') return null;
      const [version, index] = await Promise.all([json('data-version.json'), json(INDEX)]);
      const route = routeOf(hash), profile = profileOf(hash);
      if (profile && index.profiles && same(version, index)) return await profileSnapshot(profile, version, index);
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
  window.DOSIJE_LIGHT = {
    snapshot, unpack, unpackFind, finder, signs, profileOf, record: null,
    covers: (stamp, hash) => !!stamp?.light && (stamp.profile?profileOf(hash)===stamp.profile:stamp.compactSearch?compactSearchRoute(hash):stamp.routes.includes(routeOf(hash))),
    // The scripts of the first page can travel while the small data does.
    warm(scripts) {
      const profile = Boolean(profileOf(location.hash)) || routeOf(location.hash) === 'mreza';
      for (const src of scripts.map(item => item.getAttribute('src'))) {
        if (/^data-(?:core|relations)\.js$/.test(src) || LATER.test(src) && !(profile && PROFILE.test(src))) continue;
        const link = document.createElement('link');
        link.rel = 'preload'; link.as = 'script'; link.href = src;
        document.head.appendChild(link);
      }
    },
    // Before a profile opens from a list: the few tools that the list left out.
    need(hash) {
      if (!profileOf(hash) && routeOf(hash) !== 'mreza') return null;
      const now = waiting.filter(x => PROFILE.test(x.src));
      waiting = waiting.filter(x => !PROFILE.test(x.src));
      return Promise.all(now.map(x => add(x.src)));
    },
    // Called once, when the reader starts on a light route.
    postpone(scripts) {
      const profile = Boolean(profileOf(globalThis.location?.hash)) || routeOf(globalThis.location?.hash) === 'mreza';
      const late = item => LATER.test(item.getAttribute('src')) && !(profile && PROFILE.test(item.getAttribute('src')));
      const pinned=Boolean(document.querySelector?.('meta[name="dosije-compact-search-experiment"]')?.content);
      waiting = scripts.filter(late).map(item => ({src:item.getAttribute('src'),integrity:pinned?item.getAttribute('integrity'):null}));
      scripts.splice(0, scripts.length, ...scripts.filter(item => !late(item)));
    },
    rest: () => later ||= (waiting.some(x=>x.integrity)?(async()=>{
      while(waiting.length){const next=waiting[0];await add(next.src,next.integrity);waiting.shift();}
    })().catch(error=>{later=null;throw error;}):Promise.all(waiting.splice(0).map(x=>add(x.src))))
  };
})();
