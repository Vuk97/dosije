(() => {
  'use strict';
  let pending, generation = 0, previewEpoch = 0;
  const full = new URL('index.html', location.href);
  const start = new URL(location.href);
  // Inspect decoded keys, but keep the original encoding of unrelated pairs.
  const preview = [];
  const retained = start.search.slice(1).split('&').filter((pair) => {
    const params = new URLSearchParams('?' + pair);
    if (!params.has('case-preview')) return true;
    preview.push(params.get('case-preview'));
    return false;
  });
  if (preview.length) start.search = retained.length ? '?' + retained.join('&') : '';
  const previewId = preview.length === 1 ? preview[0] : null;
  full.search = start.search;
  const forward = () => {
    if (!location.hash || location.hash === '#/') return false;
    generation++;
    previewEpoch++;
    full.hash = location.hash;
    location.replace(full.href);
    return true;
  };
  if (forward()) return;
  addEventListener('hashchange', forward);
  // Retain old query parameters (metadata or share links) on explicit entry too.
  for (const link of document.querySelectorAll('a[href^="index.html"]')) {
    const url = new URL(link.href);
    url.search = start.search;
    link.href = url.href;
  }
  const form = document.querySelector('#catalog-search');
  const input = document.querySelector('#catalog-query');
  const status = document.querySelector('#catalog-status');
  const list = document.querySelector('#catalog-results');
  const labels = {case:'Предмет',person:'Особа',subject:'Организација'};
  const latin = [...'абвгдежзијклмнопрстуфхцчшћђљњџ'].reduce((out, letter, i) => {
    out[letter] = ['a','b','v','g','d','e','z','z','i','j','k','l','m','n','o','p','r','s','t','u','f','h','c','c','s','c','dj','lj','nj','dz'][i];
    return out;
  }, {});
  const normalize = (value) => value.toLowerCase().replace(/đ/g, 'dj').normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/[\u0400-\u04ff]/g, (char) => latin[char] || char)
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const validId = (id) => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/.test(id);
  const kinds = ['case', 'person', 'subject'];
  const prefixes = ['slucaj', 'osoba', 'subjekt'];
  const sizeCap = 650000;
  const decodedCap = 4000000;
  const countCap = 50000;
  function limitedTo(limit) {
    let total = 0;
    return new TransformStream({
      transform(chunk, controller) {
        total += chunk.byteLength;
        if (total > limit) throw new Error('Catalog exceeds size limit');
        controller.enqueue(chunk);
      }
    });
  }
  async function decodeCatalog(body) {
    const readable = body.pipeThrough(limitedTo(sizeCap))
      .pipeThrough(new DecompressionStream('gzip')).pipeThrough(limitedTo(decodedCap));
    const reader = readable.getReader();
    const decoder = new TextDecoder('utf-8', {fatal: true});
    const chunks = [];
    try {
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        chunks.push(decoder.decode(value, {stream: true}));
      }
      chunks.push(decoder.decode());
    } catch (error) {
      await reader.cancel(error).catch(() => {});
      throw error;
    } finally {
      reader.releaseLock();
    }
    const payload = JSON.parse(chunks.join(''));
    if (!payload || payload.v !== 1 || payload.scope !== 'PUBLIC_CATALOG_IDENTITIES_ONLY' ||
        Object.keys(payload).sort().join(',') !== 'buckets,order,scope,v' ||
        !Array.isArray(payload.buckets) || payload.buckets.length !== kinds.length ||
        !payload.buckets.every(Array.isArray) ||
        payload.buckets.reduce((sum, bucket) => sum + bucket.length, 0) > countCap) {
      throw new Error('Invalid catalog');
    }
    const seen = new Set();
    const [cases, people, subjects] = payload.buckets.map((bucket, i) => bucket.map((pair) => {
      if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Invalid catalog record');
      const [id, title] = pair;
      if (!validId(id) || seen.has(id) || typeof title !== 'string' ||
          !title.trim() || title.length > 512 || /[\x00-\x1f\x7f]/.test(title)) {
        throw new Error('Invalid or ambiguous catalog record');
      }
      seen.add(id);
      return {id, title, kind: kinds[i], route: '#/' + prefixes[i] + '/' + id, key: normalize(title)};
    }));
    if (typeof payload.order !== 'string' || !/^[ps]*$/.test(payload.order) ||
        payload.order.length !== people.length + subjects.length) throw new Error('Invalid catalog ordering');
    let p = 0, s = 0;
    const rows = cases.concat(Array.from(payload.order, (token) => token === 'p' ? people[p++] : subjects[s++]));
    if (p !== people.length || s !== subjects.length) throw new Error('Ambiguous catalog ordering');
    return rows;
  }
  function catalog() {
    if (typeof DecompressionStream !== 'function' || typeof TransformStream !== 'function' ||
        typeof TextDecoder !== 'function') return Promise.reject(new Error('Compressed catalog unsupported'));
    pending ??= fetch('dosije-cold-catalog.bin', { signal: AbortSignal.timeout(12000) }).then((res) => {
      if (!res.ok || !res.body) throw new Error('Catalog unavailable');
      return decodeCatalog(res.body);
    }).catch((error) => { pending = undefined; throw error; });
    return pending;
  }
  function fullRoute(hash) {
    const url = new URL(full.href);
    url.hash = hash;
    return url.href;
  }
  const home = document.querySelector('#cold-home');
  const panel = document.querySelector('#cold-case');
  const message = document.querySelector('#cold-case-status');
  const previewTitle = document.querySelector('#cold-case-title');
  const previewNote = document.querySelector('#cold-case-note');
  const previewActions = document.querySelector('#cold-case-actions');
  const returnLink = document.querySelector('#cold-back');
  returnLink.href = start.href;
  let lastPreview = null, previewing = false, returning = false;
  function focus(element) { element?.focus?.(); }
  async function renderPreview(id, row, moveFocus = false) {
    ++generation;
    const epoch = ++previewEpoch;
    previewing = true;
    returning = false;
    home.hidden = true;
    home.removeAttribute('data-cold-home-ready');
    panel.hidden = false;
    panel.removeAttribute('data-cold-case-ready');
    previewNote.hidden = true;
    previewActions.hidden = true;
    previewTitle.textContent = 'Преглед предмета';
    message.textContent = 'Учитавање каталога…';
    try {
      // A result opened in this document is already an exact catalogue row.
      // Only a direct visit needs to resolve its preview ID from the catalogue.
      const selected = row || (validId(id) && (await catalog()).find(item => item.kind === 'case' && item.id === id));
      if (epoch !== previewEpoch) return;
      if (!selected) { message.textContent = 'Предмет није пронађен у јавном каталогу.'; return; }
      previewTitle.textContent = selected.title;
      previewNote.hidden = false;
      previewActions.hidden = false;
      document.querySelector('#cold-open-case').href = fullRoute(selected.route);
      document.querySelector('#cold-open-network').href = fullRoute('#/mreza');
      message.textContent = moveFocus ? '' : 'Учитавање прегледа је завршено.';
      panel.setAttribute('data-cold-case-ready', '');
      if (moveFocus) {
        previewTitle.setAttribute('tabindex', '-1');
        focus(previewTitle);
      }
    } catch {
      if (epoch === previewEpoch) message.textContent = 'Каталог тренутно није доступан. Отворите пуну базу или покушајте поново.';
    }
  }
  if (preview.length) { renderPreview(previewId); return; }

  function previewHref(id) {
    const url = new URL(start.href);
    url.search = (url.search ? url.search + '&' : '?') + 'case-preview=' + encodeURIComponent(id);
    return url.href;
  }
  function plainClick(event, link) {
    const target = link.getAttribute?.('target') ?? link.target;
    const download = link.hasAttribute?.('download') ?? (link.getAttribute?.('download') != null);
    return !event.defaultPrevented && (event.button === undefined || event.button === 0) &&
      !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
      (!target || String(target).toLowerCase() === '_self') && !download;
  }
  function showSearch() {
    ++previewEpoch;
    previewing = false;
    returning = false;
    panel.hidden = true;
    panel.removeAttribute('data-cold-case-ready');
    home.hidden = false;
    home.setAttribute('data-cold-home-ready', '');
    const opener = lastPreview?.opener;
    focus(opener && opener.isConnected !== false ? opener : input);
  }
  function openInDocument(event, link, row) {
    if (!plainClick(event, link) || previewing || location.href !== start.href || link.href !== previewHref(row.id) ||
        typeof history === 'undefined' || typeof history.pushState !== 'function') return;
    try { history.pushState(null, '', link.href); }
    catch { return; } // The native preview URL remains available.
    event.preventDefault();
    lastPreview = {href: link.href, opener: link, row};
    renderPreview(row.id, row, true);
  }
  addEventListener('popstate', () => {
    if (forward()) return;
    if (location.href === start.href && previewing) showSearch();
    else if (lastPreview && location.href === lastPreview.href && !previewing)
      renderPreview(lastPreview.row.id, lastPreview.row, true);
  });
  returnLink.addEventListener('click', (event) => {
    if (!plainClick(event, returnLink) || !previewing || !lastPreview || location.href !== lastPreview.href || returnLink.href !== start.href ||
        typeof history === 'undefined' || typeof history.back !== 'function') return;
    if (returning) { event.preventDefault(); return; }
    returning = true;
    try { history.back(); }
    catch { returning = false; return; }
    event.preventDefault();
  });
  input.addEventListener('input', () => { generation++; list.hidden = true; list.replaceChildren(); status.textContent = ''; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (previewing) return;
    const current = ++generation;
    const query = normalize(input.value);
    list.hidden = true;
    list.replaceChildren();
    if (query.length < 2) { status.textContent = 'Унесите бар два знака.'; return; }
    status.textContent = 'Учитавање каталога…';
    try {
      const rows = await catalog();
      if (current !== generation) return;
      const tokens = query.split(' ');
      const scores = [];
      for (const row of rows) {
        if (tokens.every((token) => row.key.includes(token))) scores.push([row.key === query ? 0 : row.key.startsWith(query) ? 1 : 2, row]);
      }
      scores.sort((a,b) => a[0] - b[0]);
      const shown = scores.slice(0, 20);
      status.textContent = shown.length ? ('Приказано ' + shown.length + ' од ' + scores.length + '.') : 'Нема резултата у јавном каталогу.';
      for (const [,row] of shown) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        if (row.kind === 'case') {
          link.href = previewHref(row.id);
          link.addEventListener('click', (event) => openInDocument(event, link, row));
        } else link.href = fullRoute(row.route);
        link.setAttribute('data-cold-result', '');
        link.textContent = row.title;
        const label = document.createElement('span');
        label.textContent = labels[row.kind];
        item.append(link, label);
        list.append(item);
      }
      list.hidden = !shown.length;
    } catch {
      if (current === generation) status.textContent = 'Каталог тренутно није доступан. Отворите пуну базу или покушајте поново.';
    }
  });
  form.hidden = false;
  document.querySelector('#cold-home').setAttribute('data-cold-home-ready', '');
})();
