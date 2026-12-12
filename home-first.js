(() => {
  'use strict';
  const scripts = document.getElementById('dosije-app-scripts');
  // The local research edition still uses its original synchronous dependencies.
  if (!scripts) return;

  const container = document.getElementById('app');
  const isHome = () => !location.hash || location.hash === '#' || location.hash === '#/';
  let appPromise;
  let searchRequested = false;

  function loadApp() {
    if (appPromise) return appPromise;
    // Dynamic classic scripts default to async. Setting async=false before insertion
    // preserves dependency order while letting browsers fetch the files in parallel.
    const loads = [...scripts.content.querySelectorAll('script[src]')].map(inert => new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.async = false;
      script.src = inert.getAttribute('src');
      script.onload = resolve;
      script.onerror = () => {
        if (/^(data-core|data-relations|app)\.js$/.test(inert.getAttribute('src'))) reject(new Error(script.src));
        else resolve(); // Keep original behavior for optional views whose assets are absent.
      };
      document.head.appendChild(script);
    }));
    appPromise = Promise.all(loads).then(() => {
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
