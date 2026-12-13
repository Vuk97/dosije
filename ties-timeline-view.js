/* Везе кроз време (#/veze-kroz-vreme): one actor's sourced ties year by year, and the
   shortest sourced path between two actors as of a chosen year.
   Data: ties-timeline/index.json, graph.json and NN.json shards from
   scripts/build_ties_timeline.py; docs/veze-kroz-vreme.md explains every rule.
   A shard row is [node, kind, from, to, mode, observed, label, sources, cases, flags, direction];
   a graph edge is [a, b, fromYear, toYear, mode, observedYear, kind, owner, row, flags]. */
(function () {
  'use strict';
  const DIR = 'ties-timeline/';
  const ROUTE = '#/veze-kroz-vreme';
  const MAX_HOPS = 4;
  const N_SHARD = 1, N_HUB = 2, N_NAMESAKE = 4, N_CASE = 8;
  const F_CLAIM = 1, F_REGISTRY = 2, F_PENDING = 4, F_CONFLICT = 8;
  const MODE_TEXT = {
    c: 'почетак и крај наведени', o: 'почетак наведен, крај није наведен', e: 'крај наведен, почетак није',
    p: 'веза забележена на тај датум', u: 'период није утврђен',
  };
  const CASE_REASON = ['веза је директно са предметом', 'обе стране су учесници предмета', 'извор везе наведен је у предмету'];
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const LAT = ['a', 'b', 'v', 'g', 'd', 'dj', 'e', 'z', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's', 't', 'c', 'u', 'f', 'h', 'c', 'c', 'dz', 's'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
  const safeHref = url => /^https:\/\/[^\s"'<>\\]+$/.test(String(url || '')) ? url : '';
  const ID = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/;

  function fold(text) {
    let out = '';
    for (const ch of String(text || '').toLowerCase()) {
      const at = CYR.indexOf(ch);
      out += at >= 0 ? LAT[at] : ch;
    }
    return out.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function fnv(text) {
    let value = 0x811c9dc5;
    for (const byte of new TextEncoder().encode(text)) {
      value ^= byte;
      value = Math.imul(value, 0x01000193) >>> 0;
    }
    return value;
  }
  const shardName = (id, shards) => DIR + String(fnv(id) % shards).padStart(2, '0') + '.json';

  // --- dates ---------------------------------------------------------------------------------
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11) ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
  const year = value => value ? Number(String(value).slice(0, 4)) : 0;
  /* Does a period cover a year? Closed and recorded-on-date ties by their dates. Open ties
     (start known, end not stated) and ties with only an end count only when openTerms is
     set: open ones up to the year the register was read, end-only ones in their end year. */
  function covers(mode, fromYear, toYear, observedYear, y, openTerms) {
    if (mode === 'c' || mode === 'p') return fromYear <= y && y <= toYear;
    if (!openTerms) return false;
    if (mode === 'o') return fromYear <= y && y <= Math.max(observedYear || fromYear, fromYear);
    if (mode === 'e') return toYear === y;
    return false;
  }
  function periodText(row, observed) {
    const [, , from, to, mode] = row;
    if (mode === 'c') return from === to ? from : from + ' – ' + to;
    if (mode === 'p') return 'забележено ' + from;
    if (mode === 'o') return 'од ' + from + ', крај није наведен' + (observed ? ' (запис прочитан ' + observed + ')' : '');
    if (mode === 'e') return 'до ' + to + ', почетак није наведен';
    return 'период није утврђен';
  }

  // --- path search (pure; tested in scripts/test_ties_timeline_render.cjs) --------------------
  /* Shortest sourced path between two nodes as of one year, at most MAX_HOPS hops. Only edges
     whose dates cover the year are used; claims (allegations) only when allowClaims is set.
     Hubs may start or end a path but are passed through only when listed in allowHubs.
     Ties are broken by the IDs along the path, so the answer never depends on file order. */
  function findPath(index, graph, fromId, toId, y, options = {}) {
    const nodes = index.nodes;
    const at = new Map(nodes.map((node, n) => [node[0], n]));
    const start = at.get(fromId), end = at.get(toId);
    if (start === undefined || end === undefined || start === end || !Number.isInteger(y)) return null;
    if ((nodes[start][3] & N_CASE) || (nodes[end][3] & N_CASE)) return null;
    const allowHubs = new Set(options.allowHubs || []);
    const passable = n => !(nodes[n][3] & N_HUB) || allowHubs.has(nodes[n][0]);
    const adjacency = new Map();
    graph.edges.forEach((edge, e) => {
      const [a, b, fy, ty, mode, oy, , , , flags] = edge;
      if (flags & F_CONFLICT) return;
      if ((flags & F_CLAIM) && !options.allowClaims) return;
      if (!covers(mode, fy, ty, oy, y, !!options.openTerms)) return;
      for (const [x, z] of [[a, b], [b, a]]) {
        if (!adjacency.has(x)) adjacency.set(x, []);
        adjacency.get(x).push({next: z, edge: e});
      }
    });
    const rank = mode => ({c: 0, p: 1, o: 2, e: 3})[mode] ?? 4;
    for (const list of adjacency.values()) {
      list.sort((p, q) => (nodes[p.next][0] < nodes[q.next][0] ? -1 : nodes[p.next][0] > nodes[q.next][0] ? 1 : 0)
        || rank(graph.edges[p.edge][4]) - rank(graph.edges[q.edge][4]) || p.edge - q.edge);
    }
    const key = path => path.map(n => nodes[n][0]).join('\u0001');
    let layer = [[start]];
    const reached = new Set([start]);
    const via = new Map();
    for (let depth = 1; depth <= MAX_HOPS && layer.length; depth++) {
      layer.sort((p, q) => (key(p) < key(q) ? -1 : key(p) > key(q) ? 1 : 0));
      const next = [];
      for (const path of layer) {
        const tail = path[path.length - 1];
        if (path.length > 1 && !passable(tail)) continue;
        for (const {next: n, edge} of adjacency.get(tail) || []) {
          if (reached.has(n)) continue;
          reached.add(n);
          via.set(n, {from: tail, edge});
          if (n === end) {
            const hops = [];
            let cursor = end;
            while (cursor !== start) {
              const step = via.get(cursor);
              hops.unshift({from: step.from, to: cursor, edge: step.edge});
              cursor = step.from;
            }
            return hops;
          }
          next.push([...path, n]);
        }
      }
      layer = next;
    }
    return null;
  }

  // --- loading -------------------------------------------------------------------------------
  const state = {index: null, graph: null, shards: new Map(), loading: null, graphLoading: null};
  function getJSON(name) {
    return fetch(name, {cache: 'no-cache'}).then(response => {
      if (!response.ok) throw new Error(name + ' ' + response.status);
      return response.json();
    });
  }
  function loadIndex() {
    if (!state.loading) {
      state.loading = getJSON(DIR + 'index.json').then(index => {
        if (!index || index.version !== 1 || !Array.isArray(index.nodes)) throw new Error('invalid ties index');
        state.index = index;
        state.at = new Map(index.nodes.map((node, n) => [node[0], n]));
        return index;
      }).catch(error => { state.loading = null; throw error; });
    }
    return state.loading;
  }
  function loadGraph() {
    if (!state.graphLoading) {
      state.graphLoading = loadIndex().then(index => getJSON(DIR + 'graph.json').then(graph => {
        if (!graph || graph.version !== 1 || graph.revision !== index.revision) throw new Error('invalid ties graph');
        state.graph = graph;
        return graph;
      })).catch(error => { state.graphLoading = null; throw error; });
    }
    return state.graphLoading;
  }
  function loadActor(id) {
    return loadIndex().then(index => {
      const name = shardName(id, index.shards);
      if (!state.shards.has(name)) {
        state.shards.set(name, getJSON(name).then(shard => {
          if (!shard || shard.version !== 1 || shard.revision !== index.revision) throw new Error('invalid ties shard');
          return shard;
        }).catch(error => { state.shards.delete(name); throw error; }));
      }
      return state.shards.get(name).then(shard => Object.prototype.hasOwnProperty.call(shard.actors, id) ? shard.actors[id] : null);
    });
  }

  // --- route ---------------------------------------------------------------------------------
  function parse(hash) {
    const match = /^#\/veze-kroz-vreme(?:\/([^?#]*))?(?:\?([^#]*))?$/.exec(hash || '');
    if (!match) return null;
    let actor = '';
    try { actor = decodeURIComponent(match[1] || ''); } catch { actor = ''; }
    const p = new URLSearchParams(match[2] || '');
    const y = p.get('godina') || '';
    return {
      actor: ID.test(actor) ? actor : '',
      from: ID.test(p.get('od') || '') ? p.get('od') : '',
      to: ID.test(p.get('do') || '') ? p.get('do') : '',
      year: /^(19|20)\d{2}$/.test(y) ? Number(y) : 0,
      hubs: p.getAll('cvor').filter(id => ID.test(id)).sort(),
      openTerms: p.get('otvoreni') === '1',
      claims: p.get('navodi') === '1',
      mode: p.get('rezim') === 'put' || p.get('od') || p.get('do') ? 'path' : 'actor',
    };
  }
  function href(route) {
    const p = new URLSearchParams();
    if (route.mode === 'path') {
      p.set('rezim', 'put');
      if (route.from) p.set('od', route.from);
      if (route.to) p.set('do', route.to);
      if (route.year) p.set('godina', String(route.year));
      for (const hub of route.hubs || []) p.append('cvor', hub);
      if (route.openTerms) p.set('otvoreni', '1');
      if (route.claims) p.set('navodi', '1');
      return ROUTE + '?' + p.toString();
    }
    if (route.year) p.set('godina', String(route.year));
    return ROUTE + (route.actor ? '/' + encodeURIComponent(route.actor) : '') + (p.toString() ? '?' + p.toString() : '');
  }
  const profileHref = node => node[3] & N_CASE ? '#/slucaj/' + encodeURIComponent(node[0]) : (node[2] === 'person' ? '#/osoba/' : '#/subjekt/') + encodeURIComponent(node[0]);
  const tiesHref = id => ROUTE + '/' + encodeURIComponent(id);

  // --- rendering helpers -----------------------------------------------------------------------
  function nodeLink(index, n, {ties = true} = {}) {
    const node = index.nodes[n];
    if (!node) return '';
    const target = ties && (node[3] & N_SHARD) && !(node[3] & N_CASE) ? tiesHref(node[0]) : profileHref(node);
    return `<a href="${esc(target)}">${esc(node[1])}</a>` + (node[3] & N_NAMESAKE ? ' <span class="ties-badge" title="У бази постоји још један запис са истим именом">исто име, други запис постоји</span>' : '');
  }
  function sourceLinks(index, record, refs) {
    return (refs || []).map(i => {
      const s = record.s[i];
      if (!s) return '';
      if (s.length === 2) {
        const prefix = index.mirrors?.[s[0]];
        const url = prefix ? safeHref(prefix[1] + s[1]) : '';
        return url ? `<a class="ties-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(prefix[0])} (регистар)</a>` : '';
      }
      const url = safeHref(s[2]);
      return url ? `<a class="ties-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s[0] || s[1])}${s[1] && s[0] ? ' · ' + esc(s[1]) : ''}${s[3] ? ' · ' + esc(s[3]) : ''}</a>` : '';
    }).filter(Boolean).join(' ') || '<span class="ties-muted">извор није употребљив</span>';
  }
  const labelOf = (index, row) => typeof row[6] === 'number' ? (index.labels?.[row[6]] ?? '') : row[6];
  const observedOf = (index, row) => row[5] >= 0 ? (index.observed?.[row[5]] || '') : '';
  const kindOf = (index, row) => index.kinds?.[index.kindOrder?.[row[1]]] || 'веза';
  function flagBadges(flags, mode) {
    const out = [];
    if (flags & F_CLAIM) out.push('<span class="ties-badge warn">навод или оспорено</span>');
    if (flags & F_REGISTRY) out.push('<span class="ties-badge">регистар</span>');
    if (flags & F_PENDING) out.push('<span class="ties-badge">чека уредничку проверу</span>');
    if (flags & F_CONFLICT) out.push('<span class="ties-badge warn">периоди се не слажу</span>');
    if (mode === 'o') out.push('<span class="ties-badge">крај није наведен</span>');
    return out.join(' ');
  }
  function rowYears(index, row) {
    const [, , from, to, mode] = row;
    const observed = observedOf(index, row);
    if (mode === 'c' || mode === 'p') return [year(from), year(to)];
    if (mode === 'o') return [year(from), Math.max(year(observed) || year(from), year(from))];
    if (mode === 'e') return [year(to), year(to)];
    return null;
  }

  function shell() {
    if (typeof document !== 'undefined' && document.head && !document.querySelector('link[data-ties-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet'; link.href = 'ties-timeline.css'; link.dataset.tiesCss = '1';
      document.head.appendChild(link);
    }
    return `<section class="ties-view" data-ties-view>
      <p class="ties-caution">Везе овде су јавно изворно поткрепљени односи (власништво, управљање, функција, уговор, чланство) са датумима из извора. Веза не значи заједничку намеру, контролу ни кривицу. Заједничко појављивање у насловима архиве је слаб сигнал, а не веза.</p>
      <nav class="ties-modes" aria-label="Начин прегледа"><a data-ties-mode="actor" href="${ROUTE}">Један актер кроз године</a><a data-ties-mode="path" href="${ROUTE}?rezim=put">Пут између два актера</a></nav>
      <div data-ties-body><p role="status">Учитавају се везе…</p></div>
    </section>`;
  }

  function picker(index, name, value, label) {
    const node = value && state.at?.has(value) ? index.nodes[state.at.get(value)] : null;
    return `<label class="ties-picker"><span>${esc(label)}</span><input name="${esc(name)}" data-ties-picker="${esc(name)}" autocomplete="off" value="${esc(node ? node[1] : '')}" data-id="${esc(node ? node[0] : '')}" placeholder="име особе или организације"><span class="ties-suggest" data-ties-suggest="${esc(name)}" role="listbox"></span></label>`;
  }
  function suggestions(index, query) {
    const q = fold(query);
    if (q.length < 2) return [];
    const words = q.split(' ');
    const out = [];
    for (const node of index.nodes) {
      if (!(node[3] & N_SHARD)) continue;
      const key = fold(node[1]);
      if (words.every(w => key.includes(w))) out.push(node);
    }
    // Curated records before register records; shorter names first; then ID.
    out.sort((a, b) => (a[0].startsWith('registry-') - b[0].startsWith('registry-')) || a[1].length - b[1].length || (a[0] < b[0] ? -1 : 1));
    return out.slice(0, 12);
  }

  // --- actor view ------------------------------------------------------------------------------
  function activityYears(index, record) {
    const years = new Set();
    for (const row of record.r) {
      const span = rowYears(index, row);
      if (span) for (let y = span[0]; y <= span[1] && y - span[0] < 80; y++) years.add(y);
    }
    Object.keys(record.a || {}).forEach(y => years.add(Number(y)));
    return [...years].filter(y => y >= 1900 && y <= 2100).sort((a, b) => a - b);
  }

  function bars(index, record, selected) {
    const dated = record.r.map((row, i) => ({row, i, span: rowYears(index, row)})).filter(x => x.span && !(index.nodes[x.row[0]]?.[3] & N_CASE));
    if (!dated.length) return '<p class="ties-muted">Нема датираних веза са другим актерима.</p>';
    let min = Math.min(...dated.map(x => x.span[0])), max = Math.max(...dated.map(x => x.span[1]));
    min = Math.max(min, max - 40);
    const width = Math.max(1, max - min + 1);
    dated.sort((p, q) => p.span[0] - q.span[0] || p.span[1] - q.span[1] || p.i - q.i);
    const shown = dated.slice(0, 80);
    const ticks = [];
    for (let y = min; y <= max; y++) ticks.push(`<a class="ties-tick${y === selected ? ' active' : ''}" style="left:${((y - min) / width * 100).toFixed(3)}%;width:${(100 / width).toFixed(3)}%" href="${esc(href({mode: 'actor', actor: record.id, year: y}))}" data-ties-year="${y}" title="${y}">${(width <= 20 || y % 5 === 0 || y === selected) ? y : ''}</a>`);
    const lines = shown.map(({row, span}) => {
      const left = (Math.max(span[0], min) - min) / width * 100;
      const right = (span[1] - min + 1) / width * 100;
      const mode = row[4];
      const node = index.nodes[row[0]];
      return `<li class="ties-bar-row"><span class="ties-bar-label">${esc(node ? node[1] : '')} <small>${esc(kindOf(index, row))}</small></span><span class="ties-bar-track"><span class="ties-bar mode-${esc(mode)} kind-${esc(index.kindOrder?.[row[1]] || '')}" style="${mode === 'p' ? `left:calc(${((left + right) / 2).toFixed(3)}% - .28rem)` : `left:${left.toFixed(3)}%;width:${Math.max(right - left, 0.8).toFixed(3)}%`}" title="${esc(periodText(row, observedOf(index, row)) + ' · ' + labelOf(index, row))}"></span></span></li>`;
    }).join('');
    return `<div class="ties-bars" role="img" aria-label="Трајање веза по годинама, од ${min} до ${max}"><div class="ties-axis">${ticks.join('')}</div><ol class="ties-bar-list">${lines}</ol></div>`
      + (dated.length > shown.length ? `<p class="ties-muted">Приказане су прве ${shown.length} од ${dated.length} датираних веза; све су у списковима по годинама испод.</p>` : '')
      + '<p class="ties-legend"><span class="ties-bar mode-c"></span> почетак и крај наведени <span class="ties-bar mode-o"></span> крај није наведен (до године читања регистра) <span class="ties-bar mode-p"></span> забележено на датум <span class="ties-bar mode-e"></span> наведен само крај</p>';
  }

  function tieItem(index, record, row) {
    const node = index.nodes[row[0]];
    const cases = (row[8] || []).map(([c, how]) => `<a href="${esc(profileHref(index.nodes[c]))}" title="${esc(CASE_REASON[how] || '')}">${esc(index.nodes[c]?.[1] || '')}</a>`).join(', ');
    return `<li class="ties-item"><div><strong>${node ? nodeLink(index, row[0]) : ''}</strong> <span class="ties-kind">${esc(kindOf(index, row))}</span> ${flagBadges(row[9], row[4])}</div>
      <div class="ties-label">${esc(labelOf(index, row))}</div>
      <div class="ties-meta">${esc(periodText(row, observedOf(index, row)))} · ${sourceLinks(index, record, row[7])}</div>
      ${cases ? `<div class="ties-meta">Предмети: ${cases}</div>` : ''}</li>`;
  }

  function yearPanel(index, record, y) {
    const active = record.r.filter(row => {
      const node = index.nodes[row[0]];
      if (!node || (node[3] & N_CASE)) return false;
      return covers(row[4], year(row[2]), year(row[3]), year(observedOf(index, row)), y, true);
    });
    const strict = active.filter(row => covers(row[4], year(row[2]), year(row[3]), 0, y, false));
    const open = active.filter(row => !strict.includes(row));
    const caseRows = new Map();
    for (const row of record.r) {
      if (!covers(row[4], year(row[2]), year(row[3]), year(observedOf(index, row)), y, true)) continue;
      for (const [c, how] of row[8] || []) {
        if (!caseRows.has(c)) caseRows.set(c, new Set());
        caseRows.get(c).add(how);
      }
      if (index.nodes[row[0]]?.[3] & N_CASE) {
        if (!caseRows.has(row[0])) caseRows.set(row[0], new Set());
        caseRows.get(row[0]).add(0);
      }
    }
    const co = (record.a || {})[String(y)] || [];
    const coHtml = co.length ? `<ol class="ties-co">${co.map(([n, count, refs]) => `<li>${nodeLink(index, n)} · <strong>${count}</strong> ${count === 1 ? 'заједнички наслов' : 'заједничких наслова'}${refs.length ? '<ul>' + refs.map(r => {
      const a = record.A[r];
      const url = a ? safeHref(a[3]) : '';
      return url ? `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(a[2])}</a> <span class="ties-muted">${esc(a[1])} · ${esc(a[0])}</span></li>` : '';
    }).join('') + '</ul>' : ''}</li>`).join('')}</ol><p class="ties-muted"><a href="#/arhiva?akter=${encodeURIComponent(record.id)}&amp;godina=${y}">Сви наслови овог актера у архиви за ${y}. →</a></p>`
      : '<p class="ties-muted">Нема заједничких наслова у јавној архиви за ову годину (архива је делимична).</p>';
    return `<section class="ties-year" aria-labelledby="ties-year-${y}"><h3 id="ties-year-${y}">${y}.</h3>
      <h4>Везе у ${y}. години <small>(${strict.length}${open.length ? ' + ' + open.length + ' без наведеног краја' : ''})</small></h4>
      ${strict.length ? `<ul class="ties-list">${strict.map(row => tieItem(index, record, row)).join('')}</ul>` : '<p class="ties-muted">Нема везе чији датуми из извора обухватају ову годину.</p>'}
      ${open.length ? `<details class="ties-open"><summary>Везе чији почетак је пре или у ${y}. а крај није наведен (${open.length})</summary><p class="ties-muted">Извор не наводи крај. То није потврда да је веза трајала у ${y}.</p><ul class="ties-list">${open.map(row => tieItem(index, record, row)).join('')}</ul></details>` : ''}
      <h4>Предмети које ове везе додирују</h4>
      ${caseRows.size ? `<ul class="ties-cases">${[...caseRows].map(([c, how]) => `<li><a href="${esc(profileHref(index.nodes[c]))}">${esc(index.nodes[c]?.[1] || '')}</a> <span class="ties-muted">${[...how].sort().map(h => esc(CASE_REASON[h])).join('; ')}</span></li>`).join('')}</ul>` : '<p class="ties-muted">Ниједна веза из ове године није повезана са предметом у бази.</p>'}
      <h4>Заједничко појављивање у насловима архиве <span class="ties-badge warn">слаб сигнал, није веза</span></h4>
      <p class="ties-muted">Број јавних наслова у архиви у којима је машина препознала оба актера. Помен у истом наслову не доказује однос, идентитет ни радњу.</p>
      ${coHtml}</section>`;
  }

  function changes(index, record) {
    const byYear = new Map();
    const add = (y, kind, row) => { if (!y) return; if (!byYear.has(y)) byYear.set(y, []); byYear.get(y).push([kind, row]); };
    for (const row of record.r) {
      if (index.nodes[row[0]]?.[3] & N_CASE) continue;
      const [, , from, to, mode] = row;
      if (mode === 'c') { add(year(from), 'start', row); if (year(to) !== year(from) || from !== to) add(year(to), 'end', row); }
      else if (mode === 'o') add(year(from), 'start', row);
      else if (mode === 'e') add(year(to), 'end', row);
      else if (mode === 'p') add(year(from), 'seen', row);
    }
    if (!byYear.size) return '<p class="ties-muted">Нема датираних промена.</p>';
    const label = {start: 'почела', end: 'завршена', seen: 'забележена'};
    return `<ol class="ties-changes">${[...byYear].sort((a, b) => b[0] - a[0]).map(([y, items]) => `<li><a href="${esc(href({mode: 'actor', actor: record.id, year: y}))}" data-ties-year="${y}"><strong>${y}.</strong></a><ul>${items.map(([kind, row]) =>
      `<li><span class="ties-change ${kind}">${label[kind]}</span> ${nodeLink(index, row[0])} — ${esc(kindOf(index, row))}: ${esc(labelOf(index, row))} <span class="ties-muted">(${esc(kind === 'end' ? row[3] : row[2])})</span></li>`).join('')}</ul></li>`).join('')}</ol>`;
  }

  function actorView(index, record, route) {
    const at = state.at.get(record.id);
    const node = index.nodes[at];
    const years = activityYears(index, record);
    const selected = years.includes(route.year) ? route.year : (years.length ? years[years.length - 1] : 0);
    const undated = record.r.filter(row => row[4] === 'u' && !(index.nodes[row[0]]?.[3] & N_CASE));
    const capped = record.R && record.R > record.r.length;
    const tieCount = record.r.filter(row => !(index.nodes[row[0]]?.[3] & N_CASE)).length;
    return `<header class="ties-actor"><h2>${esc(node[1])}</h2>
        <p><a href="${esc(profileHref(node))}">Профил актера →</a> · <a href="${esc(href({mode: 'path', from: node[0], year: selected}))}">Пут до другог актера →</a></p>
        ${node[3] & N_NAMESAKE ? '<p class="ties-caution">У бази постоји још један запис особе са истим именом. Овде су само подаци овог записа; записи се никад не спајају по имену.</p>' : ''}
        ${node[3] & N_HUB ? '<p class="ties-muted">Овај запис има много датираних веза (чвориште). У претрази пута служи као међукорак само кад га изаберете.</p>' : ''}
        <p class="ties-stats">${tieCount} ${plural(tieCount, 'веза', 'везе', 'веза')} са изворима${capped ? `; приказано ${record.r.length} од ${record.R} (ограничење по актеру, прво уређене везе, затим најновије)` : ''}${record.U ? `; ${record.U} пријављених прихода или удела из регистра нема период и није приказано` : ''}.</p></header>
      <h3>Трајање веза</h3>${bars(index, record, selected)}
      ${years.length ? `<nav class="ties-years" aria-label="Изабери годину">${years.map(y => `<a class="${y === selected ? 'active' : ''}" ${y === selected ? 'aria-current="true"' : ''} href="${esc(href({mode: 'actor', actor: record.id, year: y}))}" data-ties-year="${y}">${y}</a>`).join('')}</nav>` : ''}
      ${selected ? yearPanel(index, record, selected) : ''}
      <h3>Шта се променило</h3><p class="ties-muted">Везе које су по изворима почеле или се завршиле, или су забележене, у свакој години.</p>${changes(index, record)}
      ${undated.length ? `<details class="ties-undated"><summary>Везе без утврђеног периода (${undated.length})</summary><ul class="ties-list">${undated.map(row => tieItem(index, record, row)).join('')}</ul></details>` : ''}
      ${record.p?.length ? `<h3>Предмети у којима учествује</h3><ul class="ties-cases">${record.p.map(c => `<li><a href="${esc(profileHref(index.nodes[c]))}">${esc(index.nodes[c]?.[1] || '')}</a></li>`).join('')}</ul>` : ''}`;
  }

  // --- path view -------------------------------------------------------------------------------
  function hubList(index, route) {
    const hubs = index.nodes.filter(node => (node[3] & N_HUB) && !(node[3] & N_CASE)).sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[0] < b[0] ? -1 : 1));
    return `<details class="ties-hubs"${route.hubs.length ? ' open' : ''}><summary>Чворишта као међукорак (${route.hubs.length} изабрано од ${hubs.length})</summary>
      <p class="ties-muted">Чворишта су Република Србија, Влада, Скупштина и записи са ${esc(index.caps?.hubDegree || 60)} или више датираних веза. Без избора пут не пролази кроз њих, јер би повезали скоро свакога.</p>
      ${hubs.map(node => `<label><input type="checkbox" name="cvor" value="${esc(node[0])}"${route.hubs.includes(node[0]) ? ' checked' : ''}> ${esc(node[1])} <small class="ties-muted">${esc(node[0])}</small></label>`).join('')}</details>`;
  }
  function pathForm(index, route) {
    const [first, last] = index.years?.length ? index.years : [1990, 2026];
    const years = [];
    for (let y = Math.min(last, 2100); y >= Math.max(first, 1990); y--) years.push(y);
    const chosen = route.year || last;
    return `<form class="ties-path-form" data-ties-path-form>
      ${picker(index, 'od', route.from, 'Први актер')}${picker(index, 'do', route.to, 'Други актер')}
      <label class="ties-picker"><span>Година</span><select name="godina">${years.map(y => `<option value="${y}"${y === chosen ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
      <label class="ties-check"><input type="checkbox" name="otvoreni" value="1"${route.openTerms ? ' checked' : ''}> укључи везе без наведеног краја (до године читања регистра)</label>
      <label class="ties-check"><input type="checkbox" name="navodi" value="1"${route.claims ? ' checked' : ''}> укључи наводе и оспорене тврдње</label>
      ${hubList(index, route)}
      <button type="submit">Пронађи пут</button></form>`;
  }
  async function pathResult(index, route) {
    if (!route.from || !route.to) return '<p class="ties-muted">Изаберите два актера и годину. Пут иде само кроз изворно поткрепљене везе чији датуми обухватају ту годину, у највише четири корака.</p>';
    if (!state.at.has(route.from) || !state.at.has(route.to)) return '<p role="status">Један од актера није у овом издању података о везама.</p>';
    if (route.from === route.to) return '<p role="status">Изаберите два различита актера.</p>';
    const graph = await loadGraph();
    const y = route.year || index.years?.[1] || 2026;
    const options = {allowHubs: route.hubs, openTerms: route.openTerms, allowClaims: route.claims};
    const hops = findPath(index, graph, route.from, route.to, y, options);
    if (!hops) {
      const hints = [];
      const hubs = index.nodes.filter(node => node[3] & N_HUB).map(node => node[0]);
      const viaHub = findPath(index, graph, route.from, route.to, y, {...options, allowHubs: hubs});
      if (viaHub) {
        const used = viaHub.slice(0, -1).map(h => index.nodes[h.to]).filter(node => node[3] & N_HUB && !route.hubs.includes(node[0]));
        hints.push('Пут постоји ако дозволите чвориште: ' + used.map(node => `<a href="${esc(href({...route, hubs: [...route.hubs, node[0]].sort()}))}">${esc(node[1])}</a>`).join(', ') + '.');
      }
      if (!route.openTerms && findPath(index, graph, route.from, route.to, y, {...options, openTerms: true})) hints.push(`Пут постоји ако <a href="${esc(href({...route, openTerms: true}))}">укључите везе без наведеног краја</a>.`);
      if (!route.claims && findPath(index, graph, route.from, route.to, y, {...options, allowClaims: true})) hints.push(`Пут постоји ако <a href="${esc(href({...route, claims: true}))}">укључите наводе</a>.`);
      return `<p class="ties-none" role="status"><strong>Нема пута у подацима</strong> за ${y}. годину у највише ${MAX_HOPS} корака. То не значи да веза не постоји, само да је нема међу датираним изворно поткрепљеним односима у бази.</p>${hints.map(h => `<p class="ties-muted">${h}</p>`).join('')}`;
    }
    const steps = await Promise.all(hops.map(async hop => {
      const edge = graph.edges[hop.edge];
      const holder = index.nodes[edge[7] === 0 ? edge[0] : edge[1]][0];
      const record = await loadActor(holder);
      return {hop, edge, record: record ? {...record, id: holder} : null, row: record?.r?.[edge[8]]};
    }));
    const order = [hops[0].from, ...hops.map(h => h.to)];
    return `<p class="ties-path-summary" role="status">Пут у ${hops.length} ${plural(hops.length, 'корак', 'корака', 'корака')} за ${y}. годину: ${order.map(n => nodeLink(index, n)).join(' → ')}</p>
      <ol class="ties-path">${steps.map(({hop, edge, record, row}) => `<li><div><strong>${nodeLink(index, hop.from)}</strong> — <strong>${nodeLink(index, hop.to)}</strong> <span class="ties-kind">${esc(index.kinds?.[index.kindOrder?.[edge[6]]] || '')}</span> ${flagBadges(edge[9], edge[4])}</div>
        ${row ? `<div class="ties-label">${esc(labelOf(index, row))}</div><div class="ties-meta">${esc(periodText(row, observedOf(index, row)))} · ${sourceLinks(index, record, row[7])}</div>` : '<div class="ties-muted">Детаљи корака нису учитани.</div>'}</li>`).join('')}</ol>
      <p class="ties-muted">Пут је траг за читање извора: сваки корак је засебан однос из свог извора. Не утврђује заједничку намеру, контролу или кривицу. Чворишта која нисте изабрали нису коришћена као међукорак.</p>`;
  }

  // --- binding ---------------------------------------------------------------------------------
  function bindPickers(root, index, onPick) {
    root.querySelectorAll('[data-ties-picker]').forEach(input => {
      const name = input.dataset.tiesPicker;
      const box = root.querySelector(`[data-ties-suggest="${name}"]`);
      const draw = () => {
        const list = suggestions(index, input.value);
        box.innerHTML = list.map(node => `<button type="button" role="option" data-pick="${esc(node[0])}">${esc(node[1])} <small>${esc(node[0].startsWith('registry-') ? 'регистар' : node[2])}${node[3] & N_NAMESAKE ? ' · ' + esc(node[0]) : ''}</small></button>`).join('');
      };
      input.addEventListener('input', () => { input.dataset.id = ''; draw(); });
      box.addEventListener('click', event => {
        const button = event.target.closest('[data-pick]');
        if (!button) return;
        const id = button.dataset.pick;
        input.value = index.nodes[state.at.get(id)][1];
        input.dataset.id = id;
        box.innerHTML = '';
        onPick(name, id);
      });
    });
  }

  function bind(root) {
    const view = root.querySelector('[data-ties-view]');
    if (!view) return;
    const body = view.querySelector('[data-ties-body]');
    const route = parse(location.hash) || parse(ROUTE);
    view.querySelectorAll('[data-ties-mode]').forEach(a => a.classList.toggle('active', a.dataset.tiesMode === route.mode));
    const alive = () => document.body.contains(view) && location.hash.startsWith(ROUTE);
    loadIndex().then(async index => {
      if (!alive()) return;
      if (route.mode === 'path') {
        body.innerHTML = pathForm(index, route) + '<div class="ties-path-result" data-ties-path-result aria-live="polite"><p class="ties-muted">Тражи се пут…</p></div>';
        const form = body.querySelector('[data-ties-path-form]');
        const submit = () => {
          const next = {mode: 'path', from: form.od.dataset.id || '', to: form.do.dataset.id || '', year: Number(form.godina.value) || 0,
            hubs: [...form.querySelectorAll('input[name="cvor"]:checked')].map(x => x.value).sort(),
            openTerms: form.otvoreni.checked, claims: form.navodi.checked};
          location.hash = href(next);
        };
        bindPickers(body, index, () => {});
        form.addEventListener('submit', event => { event.preventDefault(); submit(); });
        const result = body.querySelector('[data-ties-path-result]');
        try { result.innerHTML = await pathResult(index, route); }
        catch { result.innerHTML = '<p role="status">Подаци о путевима нису учитани. Освежите страницу.</p>'; }
        return;
      }
      if (!route.actor) {
        body.innerHTML = `<div class="ties-start">${picker(index, 'akter', '', 'Изаберите актера')}
          <p class="ties-muted">${index.counts?.actors || 0} актера: ${index.counts?.curated || 0} уређених профила и ${index.counts?.registry || 0} записа из регистра функција са бар једном датираном везом.</p></div>`;
        bindPickers(body, index, (name, id) => { location.hash = tiesHref(id); });
        return;
      }
      const at = state.at.get(route.actor);
      if (at === undefined || !(index.nodes[at][3] & N_SHARD)) {
        body.innerHTML = '<p role="status">Овај актер нема датиране изворно поткрепљене везе у овом издању.</p>' + picker(index, 'akter', '', 'Изаберите другог актера');
        bindPickers(body, index, (name, id) => { location.hash = tiesHref(id); });
        return;
      }
      const record = await loadActor(route.actor);
      if (!alive()) return;
      if (!record) { body.innerHTML = '<p role="status">Подаци за овог актера нису пронађени.</p>'; return; }
      const draw = y => {
        body.innerHTML = actorView(index, {...record, id: route.actor}, {...route, year: y});
      };
      draw(route.year);
      body.addEventListener('click', event => {
        const link = event.target.closest('[data-ties-year]');
        if (!link || !body.contains(link)) return;
        event.preventDefault();
        const y = Number(link.dataset.tiesYear);
        history.replaceState(null, '', href({mode: 'actor', actor: route.actor, year: y}));
        draw(y);
        body.querySelector('.ties-year')?.scrollIntoView?.({block: 'nearest'});
      });
    }).catch(() => {
      if (alive()) body.innerHTML = '<p role="status">Везе кроз време нису део овог издања или нису учитане.</p>';
    });
  }

  window.DOSIJE_TIES_TIMELINE_VIEW = {shell, bind, parse, href, findPath, covers, actorView, yearPanel, changes, fold, fnv, shardName,
    _state: state};
})();
