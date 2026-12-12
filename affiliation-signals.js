/* Panel „Могуће везе (сигнали)”: reads affiliation-signals.json, a build output of
   scripts/build_affiliation_signals.py. Everything is written with textContent; the file holds
   article metadata (date, outlet, title, link) and relation IDs only. */
(() => {
  'use strict';
  const identity = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const levels = Object.freeze({HIGH: 'висока поузданост сигнала', MEDIUM: 'средња поузданост сигнала', LOW: 'ниска поузданост сигнала'});
  const levelClass = Object.freeze({HIGH: 'comention-jak', MEDIUM: 'comention-srednji', LOW: 'comention-slab'});
  const levelOrder = Object.freeze({HIGH: 0, MEDIUM: 1, LOW: 2});
  const types = Object.freeze({
    comention: 'заједно у чланцима',
    structure: 'заједнички запис у бази',
    'case-window': 'заједно око догађаја предмета',
  });
  const BOARD = '*';
  const state = new WeakMap();
  let cached = null;

  function load() {
    cached ||= fetch('affiliation-signals.json', {credentials: 'same-origin'}).then(response => {
      if (!response.ok) throw new Error('Affiliation signals request failed');
      return response.json();
    }).then(data => {
      if (!data || data.version !== 1 || !Array.isArray(data.signals) || !Array.isArray(data.actors)) throw new Error('Invalid affiliation signals');
      return data;
    }).catch(error => { cached = null; throw error; });
    return cached;
  }

  function shell(id, title, lead) {
    return `<section class="corpus-mentions comentions affiliation-signals" aria-label="${title}">
      <details data-affiliation-signals="${id}" style="overflow-wrap:anywhere;min-width:0">
        <summary>${title}</summary>
        <p>${lead} <strong>Сигнал, не доказ; не означава кривицу.</strong></p>
        <div class="affiliation-signals-content" aria-live="polite"></div>
      </details>
    </section>`;
  }

  function render(id) {
    if (typeof id !== 'string' || !identity.test(id)) return '';
    return shell(id, 'Могуће везе (сигнали)',
      'Алгоритам тражи актере који се са овим актером јављају заједно чешће него случајно или деле документовани запис у бази.');
  }

  function renderBoard() {
    return shell(BOARD, 'Могуће везе међу актерима (сигнали)',
      'Парови које је алгоритам издвојио из архиве чланака и из документованих веза у бази.');
  }

  function append(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function safeLink(value) {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  const shortDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? `${Number(value.slice(8))}.${Number(value.slice(5, 7))}.${value.slice(0, 4)}.` : (value || '');

  let entityNames = null;
  let relationIndex = null;
  function graph() {
    const data = window.DOSIJE_DATA;
    if (!entityNames && Array.isArray(data?.entities)) entityNames = new Map(data.entities.map(row => [row.id, row.name]));
    if (!relationIndex && Array.isArray(data?.relations)) relationIndex = new Map(data.relations.map(row => [row.id, row]));
    return {names: entityNames || new Map(), relations: relationIndex || new Map()};
  }

  function actorLink(parent, actor) {
    const [id, name, type] = actor;
    const link = append(parent, 'a', name);
    link.href = `#/${type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(id)}`;
    return link;
  }

  function articleRows(parent, data, rows) {
    const list = append(parent, 'ul');
    const {names} = graph();
    for (const [published, outletAt, title, url] of rows) {
      const item = append(list, 'li', `${shortDate(published)} · ${names.get(data.sources[outletAt]) || data.sources[outletAt] || ''} · `);
      const href = safeLink(url);
      if (href) {
        const link = append(item, 'a', title);
        link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      } else append(item, 'span', title);
    }
  }

  function relationLine(parent, actor, relationId) {
    const relation = graph().relations.get(relationId);
    const item = append(parent, 'li', `${actor[1]}: `);
    append(item, 'span', relation ? [relation.label, relation.period].filter(Boolean).join(' · ') : 'запис везе');
    append(item, 'small', ` (${relationId})`);
  }

  function bridgeRows(parent, data, signal) {
    for (const [hubAt, relationA, relationB, overlap, from, to] of signal.evidence) {
      const block = append(parent, 'div');
      const head = append(block, 'p', 'Заједнички запис: ');
      actorLink(head, data.actors[hubAt]);
      head.append(overlap === 'certain'
        ? ` · периоди се поклапају${from ? ` од ${shortDate(from)}` : ''}${to ? ` до ${shortDate(to)}` : ''}`
        : ' · крај једног периода није наведен, поклапање се не може утврдити');
      const list = append(block, 'ul');
      relationLine(list, data.actors[signal.a], relationA);
      relationLine(list, data.actors[signal.b], relationB);
    }
  }

  function signalBlock(parent, data, signal) {
    const block = append(parent, 'div', undefined, 'affiliation-signal');
    const head = append(block, 'div');
    append(head, 'span', types[signal.type] || signal.type, 'comention-badge');
    append(head, 'span', levels[signal.confidence] || signal.confidence, 'comention-badge');
    if (signal.known) append(head, 'span', 'веза већ забележена у бази', 'comention-known');
    append(block, 'small', signal.why);
    const details = append(block, 'details');
    append(details, 'summary', signal.type === 'structure' ? 'Записи на којима се сигнал заснива' : 'Чланци на којима се сигнал заснива');
    if (signal.type === 'structure') bridgeRows(details, data, signal);
    else {
      if (signal.type === 'case-window' && data.cases[signal.case]) {
        const line = append(details, 'p', 'Предмет: ');
        const link = append(line, 'a', data.cases[signal.case][1]);
        link.href = `#/slucaj/${encodeURIComponent(data.cases[signal.case][0])}`;
        line.append(` · датуми догађаја: ${signal.metrics.eventDates.map(shortDate).join(', ')}`);
      }
      articleRows(details, data, signal.evidence);
    }
  }

  function method(parent, data) {
    const t = data.thresholds;
    const details = append(parent, 'details', undefined, 'affiliation-method');
    append(details, 'summary', 'Како се рачуна и шта сигнал не каже');
    append(details, 'p', data.note);
    const list = append(details, 'ul');
    append(list, 'li', `Заједно у чланцима: најмање ${t.comention.minStories} различите приче у архиви које именују оба актера и најмање ${t.comention.minLift} пута више него што би се очекивало из њихове одвојене учесталости у истим месецима. Исти наслов у више медија броји се као једна прича. Приче са више од ${t.maxStoryActors} препознатих актера се не рачунају. Средња поузданост: ${t.comention.medium.stories}+ прича, ${t.comention.medium.outlets}+ медија, ${t.comention.medium.months}+ месеца. Висока: ${t.comention.high.stories}+ прича, ${t.comention.high.outlets}+ медија, ${t.comention.high.months}+ месеца и најмање ${t.comention.high.lift} пута изнад очекиваног.`);
    append(list, 'li', `Заједнички запис у бази: оба актера имају документовану функцију или чланство у истом телу, установи или фирми са највише ${t.structure.hubMax} повезаних актера. Висока поузданост: периоди се по датумима поклапају у исти одбор са највише ${t.structure.hubBoard} чланова или у два различита записа. Средња: поклапање у запису са највише ${t.structure.hubSmall} актера. Ниска: крај периода није наведен. Пријављени приходи и акције се не користе.`);
    append(list, 'li', `Заједно око догађаја предмета: најмање ${t.caseWindow.minStories} приче са оба актера објављене највише ${t.caseWindow.days} дана пре или после најмање ${t.caseWindow.minEvents} датирана догађаја предмета у коме је бар један од њих наведен као учесник. Овај сигнал никада није висок.`);
    append(list, 'li', 'Судови, тужилаштва и полиција се не упарују са актерима на основу чланака, јер се по природи посла појављују уз особе о којима одлучују.');
    append(details, 'p', data.limits);
  }

  function pairs(data, actorAt) {
    const groups = new Map();
    for (const signal of data.signals) {
      if (actorAt !== null && signal.a !== actorAt && signal.b !== actorAt) continue;
      const key = actorAt === null ? `${signal.a}:${signal.b}` : String(signal.a === actorAt ? signal.b : signal.a);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(signal);
    }
    const best = rows => Math.min(...rows.map(signal => levelOrder[signal.confidence] ?? 3));
    return [...groups.values()].sort((x, y) => best(x) - best(y) || y.length - x.length
      || data.actors[x[0].a][1].localeCompare(data.actors[y[0].a][1], 'sr'));
  }

  function fill(area, data, actorId) {
    area.replaceChildren();
    const board = actorId === BOARD;
    const actorAt = board ? null : data.actors.findIndex(row => row[0] === actorId);
    if (actorAt === -1) {
      append(area, 'p', 'За овог актера алгоритам није издвојио ниједан сигнал. То не значи да везе нема: корпус не покрива све медије ни све године.');
      method(area, data);
      return;
    }
    let groups = pairs(data, actorAt);
    if (board) groups = groups.filter(rows => rows.some(signal => signal.type !== 'structure' || signal.confidence === 'HIGH'));
    append(area, 'p', board ? `Парова: ${groups.length}. Парови засновани само на заједничком запису приказани су овде када је поузданост висока; остали су на профилима актера.` : `Актера са бар једним сигналом: ${groups.length}.`);
    const list = append(area, 'ol', undefined, 'comention-list');
    for (const rows of groups) {
      const top = rows.reduce((a, b) => (levelOrder[a.confidence] <= levelOrder[b.confidence] ? a : b));
      const item = append(list, 'li', undefined, `comention ${levelClass[top.confidence] || ''}`);
      const head = append(item, 'div');
      if (board) { actorLink(head, data.actors[top.a]); head.append(' и '); actorLink(head, data.actors[top.b]); }
      else actorLink(head, data.actors[top.a === actorAt ? top.b : top.a]);
      for (const signal of rows) signalBlock(item, data, signal);
    }
    method(area, data);
  }

  async function open(panel) {
    const actorId = panel.dataset.affiliationSignals;
    if (!(actorId === BOARD || identity.test(actorId)) || state.has(panel)) return;
    state.set(panel, true);
    const area = panel.querySelector('.affiliation-signals-content');
    area.textContent = 'Учитавање сигнала…';
    try {
      const data = await load();
      if (panel.isConnected) fill(area, data, actorId);
    } catch {
      state.delete(panel);
      if (panel.isConnected) area.textContent = 'Сигнали нису учитани. Затворите и поново отворите панел.';
    }
  }

  if (typeof document !== 'undefined') document.addEventListener('toggle', ({target}) => {
    if (target.open && target.matches?.('details[data-affiliation-signals]')) open(target);
  }, true);
  window.DOSIJE_AFFILIATION_SIGNALS = Object.freeze({render, renderBoard, pairs});
})();
