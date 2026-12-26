/* Corpus archive: every public article record in one place, metadata only.
   Data: archive/index.json and archive/<year>.json from scripts/build_archive.py.
   Exact case links are optional in archive/case-urls.json.
   A row is [date, sourceIndex, title, url, actorIndexes, kinds]. */
(function () {
  'use strict';
  const PAGE = 60;
  const KIND_LABELS = {
    arrest: 'хапшење', detention: 'притвор', investigation: 'истрага', indictment: 'оптужница',
    verdict: 'пресуда', resignation: 'оставка', appointment: 'именовање', dismissal: 'разрешење',
    election: 'избори', procurement: 'набавка', contract: 'уговор', corruption: 'корупција',
    property: 'имовина', protest: 'протест', 'media-pressure': 'притисак на медије',
    money: 'новац', pardon: 'помиловање', flight: 'бекство',
  };
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const LAT = ['a','b','v','g','d','dj','e','z','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','c','u','f','h','c','c','dz','s'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  // One folding for titles and queries: Cyrillic to Latin, no diacritics, lower case.
  function fold(text) {
    let out = '';
    for (const ch of String(text || '').toLowerCase()) {
      const at = CYR.indexOf(ch);
      out += at >= 0 ? LAT[at] : ch;
    }
    return out.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  const state = { index: null, rows: null, loading: null, failed: false };

  // A reprinted agency story is one source: same folded title (labels like FOTO or VIDEO dropped,
  // numbers kept) within one calendar day of the first record. Short generic titles never group.
  const LABELS = new Set(['foto', 'video', 'audio', 'uzivo', 'intervju', 'galerija', 'dokument', 'mapa', 'anketa', 'blog', 'tv']);
  function titleKey(title) {
    const words = fold(title).split(' ').filter(w => w && !LABELS.has(w));
    const key = words.join(' ');
    return words.length >= 4 && key.length >= 20 ? key : '';
  }
  const dayOf = date => Math.floor(Date.parse(String(date).slice(0, 10) + 'T00:00:00Z') / 864e5);
  function groupReprints(entries, rowOf = entry => entry) {
    const order = entries.map((_, i) => i).sort((a, b) => {
      const left = rowOf(entries[a]), right = rowOf(entries[b]);
      return String(left[0]).localeCompare(String(right[0])) ||
        (left[3] < right[3] ? -1 : left[3] > right[3] ? 1 : 0) || a - b;
    });
    const open = new Map(), groups = [];
    for (const i of order) {
      const row = rowOf(entries[i]), key = titleKey(row[2]), day = dayOf(row[0]);
      const current = key ? open.get(key) : null;
      if (current && Number.isFinite(day) && day - current.day <= 1) { current.items.push(i); continue; }
      const group = { day, items: [i] };
      if (key) open.set(key, group);
      groups.push(group);
    }
    for (const g of groups) g.at = Math.min(...g.items);
    groups.sort((a, b) => a.at - b.at);
    return groups.map(g => ({ lead: entries[g.items[0]], reprints: g.items.slice(1).map(i => entries[i]) }));
  }

  function load() {
    if (state.loading) return state.loading;
    state.loading = fetch('archive/index.json', { cache: 'no-cache' }).then(r => {
      if (!r.ok) throw new Error('index ' + r.status);
      return r.json();
    }).then(index => {
      state.index = index;
      return Promise.all(index.years.map(entry => fetch(`archive/${entry.year}.json`, { cache: 'no-cache' }).then(r => {
        if (!r.ok) throw new Error(entry.year + ' ' + r.status);
        return r.json();
      })));
    }).then(years => {
      const index = state.index, rows = [];
      if (index?.version !== 1 || !Number.isSafeInteger(index.total) || index.total < 0
          || !Array.isArray(index.sources) || !Array.isArray(index.actors) || !Array.isArray(index.kinds)
          || new Set(index.years.map(entry => entry.year)).size !== years.length) throw new Error('invalid archive index');
      years.forEach((year, at) => {
        const entry = index.years[at];
        if (year?.year !== entry.year || !Array.isArray(year.rows) || year.rows.length !== entry.count)
          throw new Error('invalid archive year');
        year.rows.forEach(row => {
          if (!Array.isArray(row) || row.length !== 6 || typeof row[0] !== 'string'
              || !row[0].startsWith(entry.year + '-') || !Number.isSafeInteger(row[1]) || !index.sources[row[1]]
              || typeof row[2] !== 'string' || typeof row[3] !== 'string'
              || !Array.isArray(row[4]) || !row[4].every(i => Number.isSafeInteger(i) && index.actors[i])
              || !Array.isArray(row[5])) throw new Error('invalid archive row');
          rows.push({ row, key: fold(row[2]) });
        });
      });
      if (rows.length !== index.total) throw new Error('invalid archive total');
      rows.sort((a, b) => (a.row[0] < b.row[0] ? 1 : a.row[0] > b.row[0] ? -1 : 0));
      state.rows = rows;
      return state;
    }).catch(error => { state.failed = true; throw error; });
    return state.loading;
  }

  function params() {
    const at = location.hash.indexOf('?');
    const query = at < 0 ? '' : location.hash.slice(at + 1);
    const p = new URLSearchParams(query);
    const keys = ['q', 'akter', 'medij', 'godina', 'vrsta'];
    let heldQuery = keys.some(key => new Set(p.getAll(key)).size > 1);
    try { decodeURIComponent(query); } catch (_) { heldQuery = true; }
    return { ...Object.fromEntries(keys.map(key => [key, p.get(key) || ''])), heldQuery,
      scope: {predmet:p.getAll('predmet'), mesec:p.getAll('mesec')} };
  }
  const caseIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const monthPattern = /^(?!0000)[0-9]{4}-(?:0[1-9]|1[0-2])$/;

  function loadCaseUrls(values) {
    if (values.length !== 1 || !caseIdPattern.test(values[0])) return Promise.resolve(null);
    return fetch('archive/case-urls.json', { cache: 'no-cache' }).then(response => {
      if (!response.ok) return null;
      return response.json();
    }).then(data => {
      const cases = data?.caseUrls;
      if (data?.version !== 1 || !cases || typeof cases !== 'object' || Array.isArray(cases)
          || !Object.hasOwn(cases, values[0])) return null;
      const urls = cases[values[0]];
      return Array.isArray(urls) && urls.every(url => typeof url === 'string' && /^https?:\/\//i.test(url))
        ? new Set(urls) : null;
    }).catch(() => null);
  }

  function setParams(next, scope) {
    const p = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => { if (v) p.set(k, v); });
    for (const [key, values] of Object.entries(scope)) for (const value of values) p.append(key, value);
    const hash = '#/arhiva' + (p.toString() ? '?' + p.toString() : '');
    history.replaceState(null, '', hash);
  }

  function shell() {
    if (!document.querySelector('link[data-archive-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = 'archive-view.css'; link.dataset.archiveCss = '1';
      document.head.appendChild(link);
    }
    return `<section class="archive-view" data-archive-view>
      <p class="archive-note">Чланци у којима је машина препознала јавног актера. Приказујемо само датум, медиј, наслов и линк ка оригиналу. Помен имена није доказ идентитета, радње или кривице, а покривеност медија је делимична.</p>
      <form class="archive-controls" data-archive-form role="search">
        <label>Наслов <input type="search" name="q" autocomplete="off" placeholder="нпр. Јовањица или jovanjica"></label>
        <label>Актер <input name="akter-name" list="archive-actors" autocomplete="off" placeholder="име актера"></label>
        <datalist id="archive-actors"></datalist>
        <label>Медиј <select name="medij"><option value="">сви</option></select></label>
        <label>Година <select name="godina"><option value="">све</option></select></label>
        <label>Ознака <select name="vrsta"><option value="">све</option></select></label>
        <button type="reset">Очисти</button>
      </form>
      <p data-archive-scope hidden></p>
      <p class="archive-count" role="status" aria-live="polite">Учитава се архива…</p>
      <ol class="archive-list" data-archive-list></ol>
      <button type="button" class="archive-more" data-archive-more hidden>Још чланака</button>
    </section>`;
  }

  // Prefer the exact stable source ID; still read prior positional links.
  function sourceSelection(value, sources) {
    if (!value) return -1;
    const exact=sources.findIndex(([id])=>id===value);
    if (exact>=0) return exact;
    if (/^(0|[1-9][0-9]*)$/.test(value)) {
      const previous=Number(value);
      if(Number.isSafeInteger(previous)&&previous<sources.length)return previous;
    }
    return null;
  }

  function bind(root, { entityRoute, entities } = {}) {
    const view = root.querySelector('[data-archive-view]');
    if (!view) return;
    delete view.dataset.archiveReady;
    const form = view.querySelector('[data-archive-form]');
    const list = view.querySelector('[data-archive-list]');
    const count = view.querySelector('.archive-count');
    const more = view.querySelector('[data-archive-more]');
    let shown = PAGE, matches = [];
    const scopeNote = view.querySelector('[data-archive-scope]');
    const p = params();
    let {scope, heldQuery} = p;
    Promise.all([load(), heldQuery ? Promise.resolve(null) : loadCaseUrls(scope.predmet)]).then(([{ index, rows }, caseUrls]) => {
      if (caseUrls?.size) {
        const archiveUrls = new Set(rows.map(({row}) => row[3]));
        if ([...caseUrls].some(url => !archiveUrls.has(url))) caseUrls = null;
      }
      if (!document.body.contains(view)) return;
      const actorByName = new Map();
      view.querySelector('#archive-actors').innerHTML = index.actors.map(([id, name]) => {
        actorByName.set(fold(name), id);
        return `<option value="${esc(name)}">`;
      }).join('');
      form.medij.insertAdjacentHTML('beforeend', index.sources.map(([name, n]) => `<option value="${esc(name)}">${esc(name)} (${n})</option>`).join(''));
      form.godina.insertAdjacentHTML('beforeend', index.years.map(y => `<option value="${esc(y.year)}">${esc(y.year)} (${y.count})</option>`).join(''));
      form.vrsta.insertAdjacentHTML('beforeend', index.kinds.map(k => `<option value="${esc(k)}">${esc(KIND_LABELS[k] || k)}</option>`).join(''));
      const actorAt = new Map(index.actors.map(([id], i) => [id, i]));
      const kindAvailable = value => !value || index.kinds.includes(value);
      if (!kindAvailable(p.vrsta)) form.vrsta.insertAdjacentHTML('beforeend',
        `<option value="${esc(p.vrsta)}">Врста није у овом издању</option>`);
      const yearAvailable = value => !value || index.years.some(entry => entry.year === value);
      // A native select clears an unlisted deep link to its empty/all option.
      // Keep that selection visible instead of silently broadening the result.
      if (!yearAvailable(p.godina)) form.godina.insertAdjacentHTML('beforeend',
        `<option value="${esc(p.godina)}">Година није у овом издању</option>`);
      const selectedSource=sourceSelection(p.medij,index.sources);
      if(selectedSource===null)form.medij.insertAdjacentHTML('beforeend',`<option value="${esc(p.medij)}">Медиј није у овом издању</option>`);
      form.q.value = p.q; form.medij.value = selectedSource>=0&&selectedSource!==null?index.sources[selectedSource][0]:p.medij; form.godina.value = p.godina; form.vrsta.value = p.vrsta;
      // A saved canonical actor filter survives even if this edition no longer knows it.
      const actorField = form['akter-name'];
      let routeActor = p.akter;
      if (actorAt.has(routeActor)) actorField.value = index.actors[actorAt.get(routeActor)][1];

      const route = id => {
        const entity = entities?.get?.(id);
        return entity && entityRoute ? entityRoute(entity) : null;
      };
      function actorFilter() {
        if (routeActor) return actorAt.has(routeActor) ? routeActor : null;
        const name = actorField.value.trim();
        if (!name) return '';
        const id = actorByName.get(fold(name));
        return id || null;
      }
      function apply(write = true) {
        // A queued input or reset from a previous view may outlive its route.
        if (!document.body.contains(view) || !/^#\/?arhiva(?:\?|$)/.test(location.hash)) return;
        const actorId = actorFilter();
        const q = fold(form.q.value);
        const words = q ? q.split(' ') : [];
        const actorIndex = actorId ? actorAt.get(actorId) : -1;
        const source = sourceSelection(form.medij.value,index.sources);
        const year = form.godina.value, kind = form.vrsta.value;
        matches = heldQuery || actorId === null || source === null || !yearAvailable(year) || !kindAvailable(kind) ? [] : state.rows.filter(({ row, key }) =>
          (actorIndex < 0 || row[4].includes(actorIndex)) && (source < 0 || row[1] === source)
          && (!year || row[0].startsWith(year)) && (!kind || row[5].includes(kind))
          && matchesScope(row) && words.every(word => key.includes(word)));
        shown = PAGE;
        if (write && !heldQuery) setParams({ q: form.q.value.trim(), akter: actorId ?? routeActor, medij: form.medij.value, godina: year, vrsta: kind }, scope);
        draw();
        return true;
      }
      function matchesScope(row) {
        const {predmet, mesec} = scope;
        return (!predmet.length || (caseUrls !== null && caseUrls.has(row[3])))
          && (!mesec.length || (mesec.length === 1 && monthPattern.test(mesec[0]) && row[0].startsWith(mesec[0] + '-')));
      }
      function explainScope() {
        const caseScope = !!scope.predmet.length, monthScope = !!scope.mesec.length;
        const invalidMonth = monthScope && (scope.mesec.length !== 1 || !monthPattern.test(scope.mesec[0]));
        const scopeError = (caseScope && caseUrls === null)
          ? 'Проверене везе за тај предмет нису доступне у овој архиви.'
          : invalidMonth ? 'Месец није исправан. Очекујемо формат YYYY-MM.' : '';
        scopeNote.hidden = !caseScope && !monthScope;
        scopeNote.textContent = [
          caseScope ? 'Само проверене везе са предметом; остали чланци могу недостајати.' : '',
          monthScope && !invalidMonth ? 'Месец: ' + scope.mesec[0] + '.' : ''
        ].filter(Boolean).join(' ');
        if (scopeError) count.textContent = scopeError;
      }
      // Similar-title disclosure is not an identity join. Render only the
      // actor indexes and kinds recorded for this exact article row.
      function rowTags(row) {
        const actorIdx = row[4], kinds = row[5];
        const actors = actorIdx.slice(0, 6).map(i => {
          const [id, name] = index.actors[i];
          const href = route(id);
          return href ? `<a class="archive-actor" href="${esc(href)}">${esc(name)}</a>` : `<span class="archive-actor">${esc(name)}</span>`;
        }).join('');
        const labels = kinds.map(k => `<span class="archive-kind">${esc(KIND_LABELS[k] || k)}</span>`).join('');
        return `<div class="archive-tags">${actors}${actorIdx.length > 6 ? `<span class="archive-actor">+${actorIdx.length - 6}</span>` : ''}${labels}</div>`;
      }
      function draw(appendFrom = null) {
        const total = state.index.total;
        const census = state.index.corpusArticles;
        const censusAvailable = Number.isSafeInteger(census) && state.index.corpusCensusAvailable !== false &&
          (census > 0 || (census === 0 && state.index.corpusCensusAvailable === true));
        const censusLabel = censusAvailable ? `${census.toLocaleString('sr-RS')} чланака.` : 'није доступан.';
        count.textContent = matches.length === total
          ? `${total.toLocaleString('sr-RS')} чланака у јавној архиви. Засебан попис сачуваног корпуса: ${censusLabel}`
          : `${matches.length.toLocaleString('sr-RS')} од ${total.toLocaleString('sr-RS')} чланака.`;
        if (!yearAvailable(form.godina.value)) count.textContent = 'Подаци јавне архиве за ту годину нису доступни у овом издању.';
        if (actorFilter() === null) count.textContent = 'Тај актер није у архиви. Изаберите име са списка.';
        if (sourceSelection(form.medij.value,index.sources)===null) count.textContent = 'Тај медиј није у овом издању архиве.';
        const groups = groupReprints(matches, entry => entry.row);
        if (groups.length < matches.length && /чланака/.test(count.textContent)) count.textContent += ` Група наслова: ${groups.length.toLocaleString('sr-RS')}.`;
        const html = groups.slice(appendFrom ?? 0, shown).map(({ lead, reprints }) => {
          const [date, sourceAt, title, url] = lead.row;
          return `<li class="archive-row"><div class="archive-meta"><time datetime="${esc(date)}">${esc(date)}</time> · ${esc(index.sources[sourceAt][0])}</div>
            <a class="archive-title" href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(title)}</a>
            ${rowTags(lead.row)}${reprints.length ? `<details class="archive-reprints"><summary>Слични наслови у архиви: још ${reprints.length.toLocaleString('sr-RS')}</summary><ul>${reprints.map(({ row: r }) => `<li><time datetime="${esc(r[0])}">${esc(r[0])}</time> · ${esc(index.sources[r[1]][0])} · <a href="${esc(r[3])}" target="_blank" rel="noopener noreferrer nofollow">${esc(r[2])}</a>${r[4].length || r[5].length ? rowTags(r) : ''}</li>`).join('')}</ul></details>` : ''}</li>`;
        }).join('');
        // Retain already disclosed reprints when showing the next lead groups.
        if (appendFrom !== null) list.insertAdjacentHTML('beforeend', html);
        else list.innerHTML = html || '<li class="archive-empty">Нема чланака за овај избор. То не значи да о томе ништа није објављено.</li>';
        more.hidden = groups.length <= shown;
        explainScope();
        if (heldQuery) count.textContent = 'Неисправни филтери у вези; обришите избор да наставите.';
      }
      let timer;
      function acceptActorEdit(event) {
        if (event?.target === actorField) routeActor = '';
      }
      form.addEventListener('input', event => { acceptActorEdit(event); clearTimeout(timer); timer = setTimeout(apply, 180); });
      form.addEventListener('change', event => { acceptActorEdit(event); apply(); });
      form.addEventListener('submit', event => { event.preventDefault(); apply(); });
      form.addEventListener('reset', () => {
        clearTimeout(timer);
        routeActor = '';
        heldQuery = false;
        scope = {predmet:[], mesec:[]};
        setTimeout(apply, 0);
      });
      more.addEventListener('click', () => {
        const first = shown; shown += PAGE; draw(first);
        list.querySelectorAll('.archive-title')[first]?.focus();
      });
      if (apply(false) === true) view.dataset.archiveReady = '1';
    }).catch(() => {
      count.textContent = 'Архива није део овог издања или није могла да се учита.';
    });
  }

  // Rows already in memory, for the global search; never starts a download.
  function loaded() { return state.rows && state.index ? { rows: state.rows, sources: state.index.sources } : null; }
  window.DOSIJE_ARCHIVE_VIEW = { shell, bind, fold, load, loaded, sourceSelection, groupReprints, titleKey };
})();
