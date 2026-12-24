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

  const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const entryRoute = () => location.hash.match(/^#\/((?:slucaj|subjekt|osoba)\/[a-zA-Z0-9][a-zA-Z0-9._~-]*)$/)?.[1];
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

  async function initialRouteSnapshot(route) {
    if (window.DOSIJE_LIGHT?.profileOf?.('#/' + route)) { // a person or an organisation has a small record of its own
      const record = await window.DOSIJE_LIGHT.snapshot('#/' + route);
      if (record) window.DOSIJE_LIGHT.postpone(lightAssets);
      return record;
    }
    try {
      if (hasWorkbench() || !globalThis.crypto?.subtle) return null;
      const [version,index] = await Promise.all([json('data-version.json'),json('route-slices/index.json')]);
      const path = object(index?.entries) && Object.hasOwn(index.entries,route) ? index.entries[route] : null;
      const routeMatch = immutable(path), sharedMatch = immutable(index?.shared);
      if (!routeMatch || !sharedMatch || route !== entryRoute() || index.revision !== version.revision ||
          ![version.revision,version.coreSha256,version.relationsSha256].every(hex)) return null;
      const [slice,shared] = await Promise.all([immutableJSON(path,routeMatch[1]),immutableJSON(index.shared,sharedMatch[1])]);
      const latest = await json('data-version.json');
      if (route !== entryRoute() || hasWorkbench() || slice?.route !== route ||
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
      return {data,stamp:Object.freeze({route,revision:latest.revision,coreSha256:latest.coreSha256,
        relationsSha256:latest.relationsSha256, people:slice.people??shared.people, caseCount:shared.caseCount,
        registryFooter:slice.registryFooter??shared.registryFooter})};
    } catch { return null; }
  }

  async function loadScopedOrFull(load) {
    const route = entryRoute();
    if (route) {
      const snapshot = await initialRouteSnapshot(route);
      if (snapshot && route === entryRoute()) {
        window.DOSIJE_DATA = snapshot.data;
        window.DOSIJE_ROUTE_SLICE = snapshot.stamp;
        return load(true);
      }
    }
    const light = !route && window.DOSIJE_LIGHT, snapshot = light && await light.snapshot(location.hash);
    if (snapshot) {
      window.DOSIJE_DATA = snapshot.data;
      window.DOSIJE_ROUTE_SLICE = snapshot.stamp;
      if(snapshot.stamp.compactSearch)window.DOSIJE_COMPACT_SEARCH_SESSION=snapshot.session;
      light.postpone(lightAssets);
      return load(true);
    }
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
      if (searchRequested && isHome()) {
        const opener = container.querySelector('.world-search[data-action="search"]')
          || container.querySelector('button[data-action="search"]');
        opener?.click();
      }
    }).catch(() => {
      const status = container.querySelector('[data-first-status]');
      if (status) status.textContent = 'Учитавање није успело. Освежите страницу и покушајте поново.';
      else container.textContent = 'Учитавање није успело. Освежите страницу и покушајте поново.';
    });
    return appPromise;
  }

  addEventListener('hashchange', () => { if (!isHome()) loadApp(); });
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
  container.querySelector('[data-first-search]').addEventListener('click', () => {
    searchRequested = true;
    container.querySelector('[data-first-status]').textContent = 'Отварамо претрагу…';
    loadApp();
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(loadApp, {timeout: 1200});
    else setTimeout(loadApp, 0);
  }));
})();
