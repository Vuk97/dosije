(() => {
  'use strict';

  const kinds = { person: 'Особа', case: 'Предмет', organization: 'Организација', entity: 'Актер' };
  const kindLabel = kind => kinds[kind] || ({ institution: 'Институција', company: 'Предузеће', media: 'Медиј', party: 'Странка' })[kind] || 'Актер';
  const edgeRoles = { source_fact: 'Чињеница по извору', attributed_claim: 'Приписани навод', disputed_claim: 'Оспорени навод',
    inference: 'Закључак за проверу', hypothesis: 'Хипотеза', context: 'Контекст предмета' };
  const controls = [['', 'Сви'], ['person', 'Људи'], ['case', 'Предмети']];
  let instance = 0;

  function safeRoute(value) {
    if (typeof value !== 'string') return null;
    if (/^#\/[\w%/-]+(?:\?trag=[\w%.-]+)?$/u.test(value) && !value.includes('%0')) return value;
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
    } catch {}
    return null;
  }

  function mount(root, model, options = {}) {
    if (!root?.ownerDocument || typeof model?.search !== 'function' || typeof model?.get !== 'function') {
      throw new TypeError('Missing investigation workspace container or model');
    }
    const doc = root.ownerDocument;
    const id = 'investigation-workspace-' + ++instance;
    let selected = null, edge = null, kind = '', detail = null;
    let searchButtons = [], searchLimit = 12, connectionLimit = 10, destroyed = false;
    let target = null;
    const make = (tag, className, text) => {
      const n = doc.createElement(tag);
      if (className) n.className = className;
      if (text != null) n.textContent = String(text);
      return n;
    };
    const btn = (label, className, task) => {
      const button = make('button', className, label);
      button.type = 'button';
      button.addEventListener('click', task);
      return button;
    };
    const link = (label, href, className) => {
      const safe = safeRoute(href);
      if (!safe) return null;
      const a = make('a', className, label);
      a.href = safe;
      return a;
    };
    const heading = (tag, text, key) => {
      const h = make(tag, '', text);
      if (key) h.id = id + '-' + key;
      return h;
    };
    const panel = (tag, className, label) => {
      const part = make(tag, className);
      part.setAttribute('aria-labelledby', id + '-' + label);
      return part;
    };

    const shell = panel('section', 'iw', 'title');
    const header = make('header', 'iw__header');
    const intro = make('div', 'iw__intro');
    intro.append(make('p', 'iw__eyebrow', 'ДОСИЈЕ / ИСТРАЖИВАЊЕ'), heading('h1', 'Истраживачки сто', 'title'),
      make('p', 'iw__dek', 'Пратите везу од актера до извора. Разликујте шта извор потврђује од онога што још треба проверити.'));
    const key = make('p', 'iw__header-key', 'ЈАВНИ ЗАПИСИ · ВЕЗЕ · ИЗВОРИ');
    header.append(intro, key);

    const wall = make('div', 'iw__wall');
    const picker = panel('section', 'iw__panel iw__picker', 'pick');
    picker.append(make('span', 'iw__step', '01 / ИЗБОР'), heading('h2', 'Пронађите досије', 'pick'));
    const label = make('label', 'iw__search-label', 'Име, организација или предмет');
    label.htmlFor = id + '-search';
    const input = make('input', 'iw__search');
    input.type = 'search';
    input.id = label.htmlFor;
    input.placeholder = 'Претражите по називу';
    input.autocomplete = 'off';
    const filters = make('div', 'iw__filters');
    filters.setAttribute('aria-label', 'Врста резултата');
    const filterButtons = controls.map(([value, name]) => {
      const b = btn(name, 'iw__filter', () => {
        kind = value; searchLimit = 12;
        renderSearch();
      });
      filters.append(b);
      return [value, b];
    });
    const searchStatus = make('p', 'iw__search-status');
    searchStatus.setAttribute('aria-live', 'polite');
    const results = make('ul', 'iw__results');
    const moreSearch = make('div', 'iw__more');
    picker.append(label, input, filters, searchStatus, results, moreSearch);

    const graph = panel('section', 'iw__panel iw__graph', 'graph');
    graph.append(make('span', 'iw__step', '02 / ВЕЗЕ'), heading('h2', 'Мрежа досијеа', 'graph'));
    const graphContent = make('div', 'iw__graph-content');
    const pathTools = make('details', 'iw__path');
    const pathSummary = make('summary', '', 'Пронађите пут до другог досијеа');
    const pathLabel = make('label', '', 'Други актер или предмет');
    pathLabel.htmlFor = id + '-path-search';
    const targetInput = make('input', 'iw__search');
    targetInput.type = 'search';
    targetInput.id = pathLabel.htmlFor;
    targetInput.placeholder = 'Почните да куцате назив';
    targetInput.autocomplete = 'off';
    const targetChoices = make('ul', 'iw__targets');
    const targetOutcome = make('div', 'iw__path-outcome');
    const targetStatus = make('p', 'iw__context');
    targetStatus.setAttribute('aria-live', 'polite');
    pathTools.append(pathSummary,
      make('p', 'iw__context', 'Претрага пролази кроз највише три забележене везе означене као чињенице по извору. Наводи и везе засноване само на контексту предмета не улазе у овај пут.'),
      pathLabel, targetInput, targetStatus, targetChoices, targetOutcome);
    pathTools.hidden = true;
    graph.append(pathTools, graphContent);
    const evidence = panel('section', 'iw__panel iw__evidence', 'evidence');
    const evidenceHeading = heading('h2', 'Извори и контекст', 'evidence');
    evidenceHeading.tabIndex = -1;
    const evidenceContent = make('div', 'iw__evidence-content');
    evidence.append(make('span', 'iw__step', '03 / ПРОВЕРА'), evidenceHeading, evidenceContent);
    wall.append(picker, graph, evidence);

    const comparePane = make('section', 'iw__panel iw__compare');
    comparePane.hidden = true;
    function clearComparison() {
      comparePane.hidden = true;
      comparePane.replaceChildren();
    }
    const announce = make('p', 'iw__sr');
    announce.setAttribute('role', 'status');
    shell.append(header, wall, comparePane, announce);
    root.replaceChildren(shell);

    function renderSearch() {
      const query = input.value.trim();
      for (const [value, button] of filterButtons) button.setAttribute('aria-pressed', String(kind === value));
      const items = model.search(query, { ...(kind ? { kind } : {}), limit: searchLimit + 1 }) || [];
      const shown = items.slice(0, searchLimit);
      const repeated = new Set(shown.filter(node => typeof model.displayCollisionCount === 'function' &&
        model.displayCollisionCount(node.id) > 1).map(node => node.id));
      searchStatus.textContent = items.length ? (query ? 'Резултати претраге' : 'Доступни досијеи') : 'Нема резултата за овај избор.';
      if (repeated.size) searchStatus.textContent += '. Исти назив не потврђује исти идентитет. Записи су одвојени.';
      results.replaceChildren();
      moreSearch.replaceChildren();
      searchButtons = shown.map(node => {
        const li = make('li');
        const b = btn(null, 'iw__result', () => select(node.id, { focus: true }));
        if (node.id === selected) b.setAttribute('aria-current', 'true');
        b.append(make('span', 'iw__pill', kindLabel(node.kind)), make('strong', '', node.title));
        if (repeated.has(node.id)) {
          if (typeof node.description === 'string' && node.description.trim()) {
            b.append(make('span', 'iw__result-context', node.description));
          }
          b.append(make('code', 'iw__result-record-id', 'ID записа: ' + node.id));
        }
        li.append(b);
        results.append(li);
        return b;
      });
      if (items.length > searchLimit) {
        moreSearch.append(btn('Још досијеа', 'iw__action', () => {
          const firstNew = searchLimit;
          searchLimit += 12;
          renderSearch();
          searchButtons[firstNew]?.focus();
        }));
      }
    }

    function renderGraph(focus) {
      graphContent.replaceChildren();
      if (!detail?.node) {
        graphContent.append(make('p', 'iw__empty', 'Изаберите особу или предмет да бисте отворили њихове забележене везе.'));
        return;
      }
      const { node, connections = [] } = detail;
      const center = make('div', 'iw__center');
      center.append(make('span', 'iw__step', kindLabel(node.kind)));
      const selectedHeading = heading('h3', node.title);
      selectedHeading.tabIndex = -1;
      center.append(selectedHeading);
      if (node.description) center.append(make('p', '', node.description));
      const dossier = link('Отворите цео досије ↗', options.recordHref?.(node.href) || node.href, 'iw__dossier');
      if (dossier) center.append(dossier);
      if (typeof options.onCopy === 'function') center.append(btn('Копирај линк', 'iw__action iw__copy', async () => {
        try {
          const result = await options.onCopy(node.id, node.kind, detail);
          if (result === true) announce.textContent = 'Линк је копиран.';
        } catch { announce.textContent = 'Линк није копиран.'; }
      }));
      if (typeof options.onOpenBrief === 'function') center.append(btn('Белешка са изворима', 'iw__action iw__brief', options.onOpenBrief));
      graphContent.append(center, make('p', 'iw__context', 'Близина у мрежи не доказује одговорност. Отворите извор уз сваку везу.'));
      if (!connections.length) {
        graphContent.append(make('p', 'iw__empty', 'У овом приказу нема забележених веза за изабрани досије.'));
      } else {
        const list = make('ul', 'iw__connections');
        const visibleConnections = connections.slice(0, connectionLimit).filter(item => item.node?.id && item.edge?.id);
        const edgeLabel = item => 'Провери везу: ' + [
          item.node.title,
          item.edge.label || 'Забележена веза',
          edgeRoles[item.edge.role] || 'Статус везе није означен',
          item.edge.period
        ].filter(Boolean).join(' · ');
        const labelCounts = new Map();
        for (const item of visibleConnections) {
          const label = edgeLabel(item);
          labelCounts.set(label, (labelCounts.get(label) || 0) + 1);
        }
        for (const [index, item] of visibleConnections.entries()) {
          const row = make('li', 'iw__connection');
          const tag = make('span', 'iw__pill', kindLabel(item.node.kind));
          const title = btn(item.node.title, 'iw__branch', () => select(item.node.id, { focus: true }));
          const txt = make('div', 'iw__connection-text');
          txt.append(tag, title, make('p', '', item.edge.label || 'Забележена веза'));
          txt.append(make('span', 'iw__direction', edgeRoles[item.edge.role] || 'Статус везе није означен'));
          if (item.edge.sourceScope === 'case') txt.append(make('span', 'iw__direction', 'Извори предмета, не посебан доказ везе'));
          if (item.edge.period) txt.append(make('span', 'iw__direction', item.edge.period));
          const open = btn('Провери везу', 'iw__action iw__edge', () => {
            edge = item.edge;
            list.querySelectorAll('.iw__edge').forEach(button => button.setAttribute('aria-pressed', String(button === open)));
            renderEvidence(true);
          });
          open.setAttribute('aria-pressed', String(edge?.id === item.edge.id));
          const label = edgeLabel(item);
          open.setAttribute('aria-label', label + (labelCounts.get(label) > 1 ? ' · Запис ' + (index + 1) : ''));
          row.append(txt, open);
          list.append(row);
        }
        graphContent.append(list);
        if (connections.length > connectionLimit) graphContent.append(btn('Прикажи још веза', 'iw__action', () => {
          const firstNew = connectionLimit;
          connectionLimit += 10;
          renderGraph(false);
          graphContent.querySelectorAll('.iw__branch')[firstNew]?.focus();
        }));
      }
      if (focus) selectedHeading.focus();
    }

    function renderTargets() {
      const query = targetInput.value.trim();
      const choices = query ? (model.search(query, { limit: 9 }) || []).filter(n => n.id !== selected && n.id !== target).slice(0, 8) : [];
      targetChoices.replaceChildren();
      targetStatus.textContent = query && !choices.length
        ? 'Нема другог досијеа за овај упит.' : '';
      for (const node of choices) {
        const row = make('li');
        const choose = btn(node.title, 'iw__result', () => {
          clearComparison();
          target = node.id;
          targetInput.value = '';
          renderTargets();
          renderPath(true);
        });
        choose.append(make('span', 'iw__pill', kindLabel(node.kind)));
        if (typeof model.displayCollisionCount === 'function' && model.displayCollisionCount(node.id) > 1) {
          if (typeof node.description === 'string' && node.description.trim()) {
            choose.append(make('span', 'iw__result-context', node.description));
          }
          choose.append(make('code', 'iw__result-record-id', 'ID записа: ' + node.id));
        }
        row.append(choose);
        targetChoices.append(row);
      }
    }

    function renderPath(focus) {
      pathTools.hidden = !selected || typeof model.path !== 'function';
      if (pathTools.hidden) return;
      targetOutcome.replaceChildren();
      if (!target) return;
      const destination = model.get(target)?.node;
      const resultHeading = heading('h3', destination ? 'Пут до: ' + destination.title : 'Други досије није доступан');
      resultHeading.tabIndex = -1;
      targetOutcome.append(resultHeading, btn('Уклони други досије', 'iw__action', () => {
        clearComparison();
        target = null;
        renderTargets();
        renderPath(false);
        targetInput.focus();
      }));
      const compare = doc.defaultView?.DOSSIER_INVESTIGATION_COMPARE?.compare;
      const comparePanel = doc.defaultView?.DOSSIER_INVESTIGATION_COMPARE_PANEL?.render;
      if (destination && selected !== target && typeof compare === 'function' && typeof comparePanel === 'function') {
        targetOutcome.append(btn('Упореди досијее', 'iw__action iw__compare-open', () => {
          const pair = compare(model, selected, target);
          if (!pair) { clearComparison(); return; }
          comparePane.hidden = false;
          if (!comparePanel(comparePane, pair, {id:id + '-comparison',recordHref:options.recordHref})) clearComparison();
        }));
      }
      const message = text => targetOutcome.append(make('p', 'iw__empty', text));
      if (!destination) {
        message('Овај избор није у тренутном регистру.');
      } else if (selected === target) {
        message('Изаберите два различита досијеа да бисте проверили пут.');
      } else {
        const found = model.path(selected, target, { maxDepth: 3, includeContext: false });
        if (!found) {
          message('Нема пута од највише три везе у доступним записима. То не доказује да веза не постоји.');
        } else {
          const nodes = found.nodes, edges = found.edges;
          const shape = found.role === 'navigation_only' && Array.isArray(nodes) && Array.isArray(edges)
            && nodes.length === edges.length + 1 && edges.length >= 1 && edges.length <= 3
            && new Set(nodes.map(node => node?.id)).size === nodes.length
            && nodes[0]?.id === selected && nodes.at(-1)?.id === target;
          const steps = shape ? Array.from(edges, (edge, i) => {
            const left = nodes[i]?.id, right = nodes[i + 1]?.id;
            if (!edge || edge.role !== 'source_fact' || edge.sourceScope !== 'relation' ||
                !((left === edge.from && right === edge.to) || (right === edge.from && left === edge.to)) ||
                !Array.isArray(edge.sourceIds) || !edge.sourceIds.length) return null;
            const start = model.get(edge.from), end = model.get(edge.to);
            const recorded = start?.connections?.find(item => item.node.id === edge.to && item.edge.id === edge.id)?.edge;
            if (!start?.node || !end?.node || !recorded || recorded.role !== 'source_fact' ||
                recorded.sourceScope !== 'relation' || recorded.from !== edge.from || recorded.to !== edge.to ||
                !Array.isArray(recorded.sourceIds) || recorded.sourceIds.length !== edge.sourceIds.length ||
                edge.sourceIds.some(sourceId => !recorded.sourceIds.includes(sourceId))) return null;
            const byId = new Map((start.evidence || []).map(source => [source.id, source]));
            const sources = recorded.sourceIds.map(sourceId => byId.get(sourceId));
            if (sources.some(source => !source || !safeRoute(source.href))) return null;
            return { start: start.node, end: end.node, edge: recorded, sources };
          }) : [];
          if (!steps.length || steps.some(step => !step)) {
            message('Пут није приказан: није могуће проверити све записе и изворе.');
          } else {
            targetOutcome.append(make('p', 'iw__context', 'Ово је пут за читање извора, не доказ узрочности, контроле или одговорности. Стрелице показују смер у запису.'));
            const list = make('ol', 'iw__path-steps');
            for (const { start, end, edge, sources } of steps) {
              const row = make('li');
              row.append(make('strong', '', start.title + ' → ' + end.title),
                make('p', '', edge.label || 'Забележена веза'));
              if (edge.period) row.append(make('p', 'iw__direction', edge.period));
              if (edge.evidenceLocator) row.append(make('p', 'iw__direction', 'Место у извору: '+edge.evidenceLocator));
              const citations = make('ul', 'iw__sources');
              for (const source of sources) {
                const citation = make('li');
                citation.append(link(source.title, source.href));
                if (source.publisher || source.date) citation.append(make('p', '', [source.publisher, source.date].filter(Boolean).join(' · ')));
                citations.append(citation);
              }
              row.append(citations);
              list.append(row);
            }
            targetOutcome.append(list);
          }
        }
      }
      if (focus) resultHeading.focus();
    }

    targetInput.addEventListener('input', renderTargets);
    targetInput.addEventListener('keydown', event => {
      const buttons = targetChoices.querySelectorAll('button');
      const first = buttons[0];
      if (!first || event.isComposing) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        if (buttons.length === 1) first.click();
        else {
          targetStatus.textContent = 'Изаберите један од резултата.';
          first.focus();
        }
      }
      if (event.key === 'ArrowDown') { event.preventDefault(); first.focus(); }
    });
    targetChoices.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); targetInput.focus(); }
    });

    function fallbackEvidence() {
      const sources = Array.isArray(detail.evidence) ? detail.evidence : [];
      const displayed = edge ? sources.filter(source => edge.sourceIds?.includes(source.id)) : sources;
      if (!displayed.length) {
        evidenceContent.append(make('p', 'iw__empty', 'Извор није наведен у овом приказу.'));
        return;
      }
      const entries = make('ul', 'iw__sources');
      for (const item of displayed) {
        const row = make('li');
        const name = link(item.title, item.href);
        row.append(name || make('strong', '', item.title));
        const meta = [item.publisher, item.date, item.role].filter(Boolean).join(' · ');
        if (meta) row.append(make('p', '', meta));
        entries.append(row);
      }
      evidenceContent.append(entries);
    }

    function renderEvidence(focus) {
      evidenceContent.replaceChildren();
      if (!detail) {
        evidenceContent.append(make('p', 'iw__empty', 'Изаберите досије, па проверите изворе који су уз њега наведени.'));
      } else {
        if (edge) {
          const scopeLabel = edge.sourceScope === 'case' ? 'Контекст предмета, не доказ везе'
            : ['relation', 'participant'].includes(edge.sourceScope) ? 'Извори наведени уз везу'
            : 'Основ извора није наведен';
          evidenceContent.append(make('p', 'iw__context', scopeLabel));
          evidenceContent.append(btn('Сви извори досијеа', 'iw__action', () => {
            edge = null;
            renderGraph(false);
            renderEvidence(true);
          }));
        }
        const renderer = options.renderEvidence || doc.defaultView?.DOSSIER_INVESTIGATION_EVIDENCE?.render;
        if (typeof renderer === 'function') {
          const content = make('div', 'iw__evidence-detail');
          evidenceContent.append(content);
          renderer(content, detail, { edge });
        } else fallbackEvidence();
      }
      if (focus) evidenceHeading.focus();
    }

    function select(nodeId, action = {}) {
      if (destroyed) return false;
      const next = model.get(nodeId);
      if (!next?.node) return false;
      if (selected !== next.node.id) clearComparison();
      selected = next.node.id;
      detail = next;
      edge = null;
      connectionLimit = 10;
      renderSearch();
      renderGraph(action.focus === true);
      renderTargets();
      renderPath(false);
      renderEvidence(false);
      announce.textContent = 'Изабран досије: ' + detail.node.title;
      if (!action.silent) options.onSelect?.(selected, detail.node.kind, detail);
      return true;
    }

    input.addEventListener('input', () => { searchLimit = 12; renderSearch(); });
    input.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' && searchButtons.length) { event.preventDefault(); searchButtons[0].focus(); }
      if (event.key === 'Enter' && searchButtons.length && !event.isComposing) {
        event.preventDefault();
        if(searchButtons.length === 1) searchButtons[0].click();
        else { announce.textContent = 'Изаберите један од резултата.'; searchButtons[0].focus(); }
      }
    });
    results.addEventListener('keydown', event => {
      const i = searchButtons.indexOf(doc.activeElement);
      if (event.key === 'Escape') { event.preventDefault(); input.focus(); }
      if (i >= 0 && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        const next = i + (event.key === 'ArrowDown' ? 1 : -1);
        (searchButtons[next] || (next < 0 ? input : searchButtons[i])).focus();
      }
    });
    renderSearch();
    renderGraph(false);
    renderEvidence(false);
    if (options.initialId) select(options.initialId, { silent: true });
    return Object.freeze({
      select, getSelected: () => selected,
      destroy() { destroyed = true; if (shell.parentNode === root) root.replaceChildren(); }
    });
  }

  const api = Object.freeze({ mount });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (typeof window !== 'undefined') window.DOSSIER_INVESTIGATION_WORKSPACE = api;
})();
