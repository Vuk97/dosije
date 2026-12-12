(() => {
  'use strict';
  const scripts = document.getElementById('dosije-app-scripts');
  // The local research edition still uses its original synchronous dependencies.
  if (!scripts) return;

  const container = document.getElementById('app');
  const isHome = () => !location.hash || location.hash === '#' || location.hash === '#/';
  let appPromise;
  let searchRequested = false;

  const profileDescriptors = [
    {id:'goran-vesic', option:'profile-relations', marker:'dosije-profile-relations-sha256', asset:'goran-vesic-relations.json'},
    {id:'milos-vucevic', option:'profile-relations-vucevic', marker:'dosije-profile-relations-vucevic-sha256', asset:'milos-vucevic-relations.json'},
  ];
  const isProfile = id => location.hash.split('?')[0] === '#/osoba/' + id;
  const profileOptIn = () => globalThis.crypto?.subtle && profileDescriptors.find(({id,option}) =>
    isProfile(id) && new URLSearchParams(location.search).get(option) === '1');
  async function routeSlice(profile, pin) {
    try {
      const response = await fetch(profile.asset, {mode:'same-origin', redirect:'error'});
      if (!response.ok) return null;
      const bytes = await response.arrayBuffer();
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      if (hash !== pin) return null;
      const part = JSON.parse(new TextDecoder().decode(bytes));
      if (part.schema!==1 || part.profile!==profile.id || !/^[a-f0-9]{64}$/.test(part.revision) || !/^[a-f0-9]{64}$/.test(part.fullSha256) ||
          !Array.isArray(part.relations) || !part.relations.every(r=>r && (r.from===part.profile || r.to===part.profile))) return null;
      return part;
    } catch { return null; }
  }
  const caseDescriptor = new Map([
    ['jovanjica', {key:'caseBootstrap', marker:'dosije-case-bootstrap'}],
    ['expo-procurement-disclosure', {key:'caseBootstrapExpo', marker:'dosije-case-bootstrap-expo'}],
    ['krusik', {key:'caseBootstrapKrusik', marker:'dosije-case-bootstrap-krusik'}],
  ]);
  const caseHash = id => '#/slucaj/' + id;
  const caseEnabled = id => document.querySelector('meta[name="'+caseDescriptor.get(id).marker+'"][content="1"]');
  const caseEntry = () => [...caseDescriptor.keys()].find(id => location.hash === caseHash(id));
  const bootSchema = 'dosije.case-bootstrap.v1';
  const hex = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  async function initialCaseSnapshot(caseId) {
    if (location.hash !== caseHash(caseId) || !caseEnabled(caseId)) return null;
    try {
      if (localStorage.getItem('dosije.workspace.v1') || !globalThis.crypto?.subtle) return null;
      const getVersion = async () => {
        const response = await fetch('data-version.json', {cache:'no-store'});
        if (!response.ok) throw new Error('case bootstrap version unavailable');
        return response.json();
      };
      const key = caseDescriptor.get(caseId).key;
      const v = await getVersion(), seal = v[key];
      if (seal?.schema !== bootSchema || seal.caseId !== caseId ||
          ![seal.sha256,v.revision,v.coreSha256,v.relationsSha256].every(hex)) return null;
      const response = await fetch('case-bootstrap/' + seal.sha256 + '.json');
      if (!response.ok) return null;
      const raw = await response.arrayBuffer();
      if (raw.byteLength > 25000000) return null;
      const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)), b => b.toString(16).padStart(2,'0')).join('');
      if (actual !== seal.sha256) return null;
      const slice = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
      const latest = await getVersion();
      if (location.hash !== caseHash(caseId) || localStorage.getItem('dosije.workspace.v1') ||
          ['revision','coreSha256','relationsSha256'].some(k => latest[k] !== v[k] || slice[k] !== v[k]) ||
          latest[key]?.schema !== bootSchema || latest[key]?.caseId !== seal.caseId ||
          latest[key]?.sha256 !== seal.sha256 || slice.schema !== bootSchema || slice.caseId !== seal.caseId ||
          slice.data?.meta?.revision !== v.revision || !Number.isSafeInteger(slice.people) || slice.people < 0 ||
          !['cases','entities','sources','relations'].every(k => Array.isArray(slice.data[k])) || slice.data.relations.length ||
          slice.data.cases.filter(c => c?.id === slice.caseId).length !== 1) return null;
      return slice;
    } catch { return null; }
  }
  function loadScript(inert, expectedSha) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.async = false;
      if(expectedSha)script.integrity='sha256-'+btoa(expectedSha.match(/../g).map(h=>String.fromCharCode(parseInt(h,16))).join(''));
      script.src = inert.getAttribute('src');
      script.onload = resolve;
      script.onerror = () => {
        if (/^(data-core|data-relations|app)\.js$/.test(inert.getAttribute('src'))) reject(new Error(script.src));
        else resolve();
      };
      document.head.appendChild(script);
    });
  }
  async function loadScopedOrFull() {
    const assets = [...scripts.content.querySelectorAll('script[src]')];
    const entry = caseEntry();
    const caseEligible = entry && caseEnabled(entry);
    if (caseEligible) {
      const snapshot = await initialCaseSnapshot(entry);
      if (snapshot) {
        window.DOSIJE_DATA = snapshot.data;
        window.DOSIJE_EXACT_CASE = {caseId:snapshot.caseId, people:snapshot.people, registryFooter:snapshot.registryFooter};
        return Promise.all(assets.filter(el => !/^(data-core|data-relations)\.js$/.test(el.getAttribute('src'))).map(asset=>loadScript(asset)));
      }
      return Promise.all(assets.map(asset=>loadScript(asset)));
    }
    const profile=profileOptIn();
    const pin=profile && document.querySelector('meta[name="'+profile.marker+'"]')?.content;
    if (!hex(pin)) return Promise.all(assets.map(asset=>loadScript(asset)));
    const core = assets.find(el=>el.getAttribute('src')==='data-core.js');
    const relations = assets.find(el=>el.getAttribute('src')==='data-relations.js');
    if (!core || !relations) return Promise.all(assets.map(asset=>loadScript(asset)));
    const part = await routeSlice(profile,pin);
    const isSlicedPerson = () => isProfile(profile.id);
    const registryFooter=hex(part?.registryFooter?.coreSha256)?part.registryFooter:null;
    try{await loadScript(core,registryFooter?.coreSha256);}
    catch{
      if(!registryFooter)throw new Error('core unavailable');
      return Promise.all(assets.map(asset=>loadScript(asset)));
    }
    const D=window.DOSIJE_DATA;
    if (part && isSlicedPerson() && D?.meta?.revision===part.revision) {
      D.relations=part.relations;
      window.DOSIJE_RELATION_SLICE=Object.freeze({profile:profile.id,isSlicedPerson,fullSha256:part.fullSha256,revision:part.revision,registryFooter});
      return Promise.all(assets.filter(el=>el!==core&&el!==relations).map(asset=>loadScript(asset)));
    }
    return Promise.all(assets.filter(el=>el!==core).map(asset=>loadScript(asset)));
  }
  function loadApp() {
    if (appPromise) return appPromise;
    appPromise = loadScopedOrFull().then(() => {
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
