(() => {
  'use strict';
  const scripts = document.getElementById('dosije-app-scripts');
  // The local research edition still uses its original synchronous dependencies.
  if (!scripts) return;

  const container = document.getElementById('app');
  const isHome = () => !location.hash || location.hash === '#' || location.hash === '#/';
  let appPromise;
  let lightAssets = [];
  let searchRequested = false;
  let earlySearchIntent = null, earlyRouteEpoch = 0;
  const earlyCurrent = () => { try { return !earlySearchIntent || earlySearchIntent.current() === true; } catch { return false; } };
  const earlyScopedFailure = () => Object.assign(Error('Early search scoped hydration unavailable'), {earlyScoped:true});

  const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const entryRoute = () => location.hash.match(/^#\/((?:slucaj|subjekt|osoba)\/[a-zA-Z0-9][a-zA-Z0-9._~-]*)$/)?.[1];
  // Exact emitted case and event addresses; no generic query normalization.
  function caseEntry(hash) {
    if (typeof window.DOSIJE_LIGHT?.caseOf === 'function') return window.DOSIJE_LIGHT.caseOf(hash);
    const match = /^#\/(slucaj\/([a-zA-Z0-9][a-zA-Z0-9._~-]*))(?:\?(.*))?$/.exec(hash);
    if (!match) return null;
    const query = match[3];
    if (query === undefined) return {route:match[1],id:match[2],ordinal:null,hash};
    const ordinalQuery = /^dogadjaj=(0|[1-9][0-9]*)$/.exec(query);
    const sourceQuery = /^source-reference=encoded(?:&dogadjaj=(0|[1-9][0-9]*)(?:&event-revision=([a-f0-9]{64}))?)?$/.exec(query);
    if (!ordinalQuery && !sourceQuery) return null;
    const value = ordinalQuery?.[1] ?? sourceQuery?.[1];
    const ordinal = value === undefined ? null : Number(value);
    if (ordinal !== null && !Number.isSafeInteger(ordinal)) return null;
    return {route:match[1],id:match[2],ordinal,hash,...(sourceQuery?{sourceReference:true}:{}),
      ...(sourceQuery?.[2]?{revision:sourceQuery[2]}:{})};
  }
  const currentEntry = (route, hash) => hash === location.hash &&
    (route === entryRoute() || caseEntry(hash)?.route === route);
  // A stored choice of script alone is not a workbench: nothing saved can be missing from a slice.
  const hasWorkbench = () => {
    const raw = localStorage.getItem('dosije.workspace.v1');
    try { const value = JSON.parse(raw); return !!raw && !(value.version === 1 && value.saved.length === 0 && value.drafts.length === 0); }
    catch { return !!raw; }
  };
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const immutable = path => typeof path === 'string' && /^route-slices\/([a-f0-9]{64})\.json(?:\.gz)?$/.exec(path);
  async function json(url) {
    const response = await fetch(url,{cache:'no-store',mode:'same-origin',redirect:'error'});
    if (!response.ok) throw new Error(url + ' unavailable');
    return response.json();
  }
  const routeByteCap = 25000000;
  async function readCapped(stream, cap=routeByteCap) {
    if (!stream?.getReader) throw new Error('route body not readable');
    const reader = stream.getReader();
    const chunks = [];
    let size = 0;
    try {
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        if (!(value instanceof Uint8Array) || size + value.byteLength > cap) {
          reader.cancel().catch(()=>{});
          throw new Error('route body too large');
        }
        size += value.byteLength;
        chunks.push(value);
      }
    } finally {reader.releaseLock();}
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
    return bytes;
  }
  async function immutableJSON(path,digest) {
    const response = await fetch(path,{mode:'same-origin',redirect:'error'});
    if (!response.ok) throw new Error(path + ' unavailable');
    const raw = await readCapped(response.body);
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)), b=>b.toString(16).padStart(2,'0')).join('');
    if (actual !== digest) throw new Error(path + ' digest mismatch');
    const decoded=path.endsWith('.gz') ? await readCapped(
      new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))) : raw;
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded));
  }
  function validRouteTarget(data, route) {
    const [family,id] = route.split('/');
    const rows = family === 'slucaj' ? data.cases : data.entities;
    const matches = rows.filter(row=>row?.id === id);
    return matches.length === 1 && (family !== 'osoba' ||
      (matches[0].type === 'person' && !data.cases.some(row=>row?.id === id)));
  }

  async function initialRouteSnapshot(route, expectedHash=location.hash) {
    if (!currentEntry(route, expectedHash)) return null;
    const intent = caseEntry(expectedHash);
    if (window.DOSIJE_LIGHT?.profileOf?.('#/' + route)) { // a person or an organisation has a small record of its own
      const record = await window.DOSIJE_LIGHT.snapshot('#/' + route);
      if (!currentEntry(route, expectedHash)) return null;
      if (record) window.DOSIJE_LIGHT.postpone(lightAssets);
      return record;
    }
    try {
      if (blockingWorkbench(expectedHash) || !globalThis.crypto?.subtle) return null;
      const [version,index] = await Promise.all([json('data-version.json'),json('route-slices/index.json')]);
      const path = object(index?.entries) && Object.hasOwn(index.entries,route) ? index.entries[route] : null;
      const routeMatch = immutable(path), sharedMatch = immutable(index?.shared);
      if (!routeMatch || !sharedMatch || !currentEntry(route, expectedHash) || index.revision !== version.revision ||
          ![version.revision,version.coreSha256,version.relationsSha256].every(hex)) return null;
      const [slice,shared] = await Promise.all([immutableJSON(path,routeMatch[1]),immutableJSON(index.shared,sharedMatch[1])]);
      if (!currentEntry(route, expectedHash)) return null;
      const latest = await json('data-version.json');
      if (!currentEntry(route, expectedHash) || blockingWorkbench(expectedHash) || slice?.route !== route ||
          ['revision','coreSha256','relationsSha256'].some(k=>latest[k] !== version[k]) ||
          slice.revision !== latest.revision || shared?.revision !== latest.revision ||
          ![shared.caseCount,shared.people].every(count) ||
          (Object.hasOwn(slice,'people') && !count(slice.people)) ||
          !object(slice.core) || !object(shared.core) ||
          !['cases','entities','sources'].every(k=>Array.isArray(slice.core[k])) ||
          ['cases','entities','sources','relations'].some(k=>Object.hasOwn(shared.core,k)) ||
          Object.keys(slice.core).some(k=>Object.hasOwn(shared.core,k)) ||
          !Array.isArray(slice.relations)) return null;
      const data = {...shared.core,...slice.core,relations:slice.relations};
      if (data.meta?.revision !== latest.revision) return null;
      const [family,id] = route.split('/');
      const rows = family === 'slucaj' ? data.cases : data.entities;
      if (rows.filter(row=>row?.id === id).length !== 1) return null;
      if (family === 'osoba' && !validRouteTarget(data, route)) return null;
      // Preserve the bounded case even when the requested ordinal is absent;
      // the route renderer can show the explicit absence without a full graph.
      if (family === 'slucaj' && intent?.ordinal != null) {
        const events = rows.find(row=>row.id===id).events;
        if (!Array.isArray(events)) return null;
      }
      return {data,stamp:Object.freeze({route,revision:latest.revision,coreSha256:latest.coreSha256,
        relationsSha256:latest.relationsSha256, people:slice.people??shared.people, caseCount:shared.caseCount,
        registryFooter:slice.registryFooter??shared.registryFooter})};
    } catch { return null; }
  }

  function defaultRecordFamily(hash) {
    if(!window.DOSIJE_LIGHT || !/^#\/(?:slucaj|osoba|subjekt)(?:[/?]|$)/.test(hash))return false;
    return !(/^#\/osoba(?:[/?]|$)/.test(hash) && hex(document.querySelector?.('meta[name="dosije-interactive-person-index-sha256"]')?.content));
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
  function blockingWorkbench(hash) {
    if(!defaultRecordFamily(hash))return hasWorkbench();
    try{return storedWorkspaceHasGraphIntent(localStorage.getItem('dosije.workspace.v1'));}catch{return false;}
  }
  function defaultRecordRoute(hash) {
    return defaultRecordFamily(hash)&&!blockingWorkbench(hash);
  }
  function holdDefaultRecord(hash) {
    if(hash!==location.hash)return false;
    const moveFocus=!!(document.activeElement&&container.contains?.(document.activeElement));
    container.innerHTML='<main id="main" class="wrap" tabindex="-1"><h1>Запис није доступан</h1><p role="status" tabindex="-1" data-first-route-status>Учитавање није успело. Запис није проверен.</p><button type="button" data-first-route-retry>Покушајте поново</button></main>';
    document.title='Учитавање није успело. | Досије';
    if(moveFocus)container.querySelector('[data-first-route-status]')?.focus?.({preventScroll:true});
    const retry=container.querySelector('[data-first-route-retry]');
    retry?.addEventListener('click',()=>{
      if(location.hash===hash&&container.querySelector('[data-first-route-retry]')===retry&&retry.isConnected!==false)loadApp();
    });
    // No app or graph script has been inserted. The exact current route may retry.
    appPromise=null;
    return false;
  }

  async function loadScopedOrFull(load) {
    if (!earlyCurrent()) throw earlyScopedFailure();
    const route = entryRoute();
    const at = location.hash, event = !route && caseEntry(at);
    if (event) {
      const eventSnapshot = await initialRouteSnapshot(event.route, at);
      if (at !== location.hash) return loadScopedOrFull(load);
      if (eventSnapshot) {
        window.DOSIJE_DATA = eventSnapshot.data;
        window.DOSIJE_ROUTE_SLICE = eventSnapshot.stamp;
        if (window.DOSIJE_LIGHT?.caseOf?.(at)?.route===event.route) window.DOSIJE_LIGHT.postpone(lightAssets);
        return load(true);
      }
    }
    if (route) {
      const snapshot = await initialRouteSnapshot(route);
      if (at !== location.hash) return loadScopedOrFull(load);
      if (snapshot && route === entryRoute()) {
        if (!earlyCurrent()) throw earlyScopedFailure();
        window.DOSIJE_DATA = snapshot.data;
        window.DOSIJE_ROUTE_SLICE = snapshot.stamp;
        if (window.DOSIJE_LIGHT?.caseOf?.(at)?.route===route) window.DOSIJE_LIGHT.postpone(lightAssets);
        return load(true);
      }
    }
    const light = !route && !event && window.DOSIJE_LIGHT, snapshot = light && await light.snapshot(location.hash);
    if (at !== location.hash) return loadScopedOrFull(load);
    if (snapshot) {
      if (!earlyCurrent()) throw earlyScopedFailure();
      window.DOSIJE_DATA = snapshot.data;
      window.DOSIJE_ROUTE_SLICE = snapshot.stamp;
      if(snapshot.stamp.compactSearch)window.DOSIJE_COMPACT_SEARCH_SESSION=snapshot.session;
      light.postpone(lightAssets);
      return load(true);
    }
    if (defaultRecordRoute(at)) return holdDefaultRecord(at);
    if (earlySearchIntent) throw earlyScopedFailure();
    return load(false);
  }

  if (window.DOSIJE_LIGHT) window.DOSIJE_LIGHT.record = initialRouteSnapshot;

  function restoreHomePreviewStyles() {
    const placeholders = [...document.head.querySelectorAll('template[data-home-preview-style]')];
    return Promise.all(placeholders.map(placeholder=>new Promise(resolve=>{
      const link = placeholder.content.firstElementChild.cloneNode(true);
      link.addEventListener('load',resolve,{once:true});
      // A failed optional stylesheet has the same result as an eager link error:
      // leave the original URL in its cascade slot and continue into the app.
      link.addEventListener('error',resolve,{once:true});
      placeholder.replaceWith(link);
    })));
  }

  function loadApp() {
    if (appPromise) return appPromise;
    // Dynamic classic scripts default to async. Setting async=false before insertion
    // preserves dependency order while letting browsers fetch the files in parallel.
    const assets = [...scripts.content.querySelectorAll('script[src]')];
    lightAssets = assets;
    const compactIntegrity=Boolean(document.querySelector?.('meta[name="dosije-compact-search-experiment"]')?.content);
    if (!compactIntegrity) window.DOSIJE_LIGHT?.warm?.(assets);
    const load = scoped => Promise.all(assets.filter(inert=>!scoped || !/^(data-core|data-relations)\.js$/.test(inert.getAttribute('src'))).map(inert => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.async = false;
      script.src = inert.getAttribute('src');
      const expected=compactIntegrity?inert.getAttribute('integrity'):null;
      if(compactIntegrity&&/^(data-core|data-relations|search-rank|app)\.js$/.test(inert.getAttribute('src'))&&!/^sha256-[A-Za-z0-9+/]{43}=$/.test(expected||'')){reject(Error('Missing required script integrity'));return;}
      if(expected){script.integrity=expected;script.crossOrigin='anonymous';}
      script.onload = resolve;
      script.onerror = () => {
        if (expected||/^(data-core|data-relations|app)\.js$/.test(inert.getAttribute('src'))) reject(new Error(script.src));
        else resolve(); // Keep original behavior for optional views whose assets are absent.
      };
      document.head.appendChild(script);
    })));
    appPromise = Promise.resolve().then(restoreHomePreviewStyles).then(()=>loadScopedOrFull(load)).then(() => {
      document.documentElement.classList.remove('home-preview-font');
      if (searchRequested && isHome() && earlyCurrent()) {
        const opener = container.querySelector('.world-search[data-action="search"]')
          || container.querySelector('button[data-action="search"]');
        opener?.click();
      }
    }).catch(error => {
      if (earlySearchIntent) {
        earlySearchIntent = null; searchRequested = false;
        if (error?.earlyScoped) appPromise = null;
        return false;
      }
      const status = container.querySelector('[data-first-status]');
      if (status) status.textContent = 'Учитавање није успело. Освежите страницу и покушајте поново.';
      else container.textContent = 'Учитавање није успело. Освежите страницу и покушајте поново.';
    });
    return appPromise;
  }

  addEventListener('hashchange', () => {
    const epoch=++earlyRouteEpoch,hash=location.hash;
    if (isHome()) return;
    const pending=appPromise;
    const resume=()=>{
      if(location.hash!==hash || earlyRouteEpoch!==epoch || appPromise)return;
      if(hash.split('?')[0]==='#/pretraga')earlySearchIntent={current:()=>location.hash===hash && earlyRouteEpoch===epoch};
      return loadApp();
    };
    if(earlySearchIntent && !earlyCurrent() && pending)pending.then(ok=>{if(ok===false)resume();});
    else if(!pending)resume();
  });
  const view = window.DOSIJE_FIRST_VIEW;
  const preview = isHome() && view && window.DOSIJE_HOME_WORLD?.renderFirst
    ? window.DOSIJE_HOME_WORLD.renderFirst(view) : '';
  if (!preview) {
    document.documentElement.classList.remove('home-preview-font');
    loadApp();
    return;
  }
  document.documentElement.classList.add('scene-mode');
  container.innerHTML = preview;
  const earlyHomeIntent = () => { const hash=location.hash,epoch=earlyRouteEpoch; return {current:()=>isHome() && location.hash===hash && earlyRouteEpoch===epoch}; };
  const earlyLegacySearch = intent => {
    const supplied=!!intent; intent=intent||earlyHomeIntent();
    if (typeof intent.current !== 'function' || !intent.current()) return Promise.resolve(false);
    earlySearchIntent = intent;
    searchRequested = true;
    const status = container.querySelector('[data-first-status]');
    if (status) status.textContent = 'Отварамо претрагу…';
    const pending=loadApp();
    if (!supplied) pending.then(ok=>{ if(ok===false && intent.current()) { const target=container.querySelector('[data-first-status]'); if(target)target.textContent='Претрага није доступна. Покушајте поново.'; } });
    return pending;
  };
  container.querySelector('[data-first-search]').addEventListener('click', event => {
    try {
      if (window.DOSIJE_EARLY_NAV_HOST?.open?.({opener:event.currentTarget,loadLegacy:earlyLegacySearch})) return;
    } catch {}
    earlyLegacySearch();
  });
  // While the reader uses the box (kutija.js) the rest of the page waits, so typing stays quick on a slow phone.
  const whenFree = start => { if (window.DOSIJE_KUTIJA) window.DOSIJE_KUTIJA.hold(start); else start(); };
  whenFree(() => requestAnimationFrame(() => requestAnimationFrame(() => {
    const earlyIdleLoad = () => {
      if(!isHome())return loadApp();
      const intent=earlyHomeIntent(),pending=appPromise;
      if(earlySearchIntent && !earlyCurrent() && pending)return pending.then(ok=>{
        if(ok===false && !appPromise && intent.current()){earlySearchIntent=intent;return loadApp();}
        return ok;
      });
      if(!earlySearchIntent || !earlyCurrent())earlySearchIntent=intent;
      return loadApp();
    };
    const earlyIdle = () => {
      try { if (window.DOSIJE_EARLY_NAV_HOST?.deferIdle?.(earlyIdleLoad)) return; } catch {}
      return earlyIdleLoad();
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(earlyIdle, {timeout: 1200});
    else setTimeout(earlyIdle, 0);
  })));
})();
