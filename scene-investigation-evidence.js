(() => {
  'use strict';

  const labels = Object.freeze({
    evidence: 'Изворни запис',
    reference: 'Упућивање на извор',
    source_fact: 'Чињеница наведена у извору',
    attributed_claim: 'Приписани навод',
    disputed_claim: 'Оспорени навод',
    inference: 'Тумачење',
    hypothesis: 'Хипотеза',
    unspecified: 'Потврда није унета',
    document: 'Изворни запис',
    'source-reference': 'Изворни запис',
    'documented-event': 'Запис о догађају',
    claim: 'Приписани навод',
    reported: 'Приписани навод',
    'attributed-claim': 'Приписани навод',
    context: 'Контекст',
    'shared-source': 'Заједнички извор · није потврда',
    'shared-source-navigation': 'Заједнички извор · није потврда',
    unknown: 'Потврда није унета',
  });
  const publicationKinds = new Set(['publication', 'published', 'publication-date']);
  const documentKinds = new Set(['report-month', 'document-update', 'updated', 'capture', 'retrieval']);
  const eventKinds = new Set(['event', 'event-date', 'registration', 'response', 'action-plan-acceptance']);
  const sourceDateLabels = Object.freeze({
    'report-month': 'Месец извештаја', 'document-update': 'Датум ажурирања документа',
    updated: 'Датум ажурирања', capture: 'Датум снимања', retrieval: 'Датум преузимања',
  });

  const arr = value => Array.isArray(value) ? value : [];
  const str = value => typeof value === 'string' ? value.trim() : '';
  const date = value => {
    const text = str(value);
    const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(text);
    if (!match || Number(match[1]) < 1 || (match[2] && !/^(0[1-9]|1[0-2])$/.test(match[2]))) return null;
    if (!match[2]) return {text: match[1] + '.', full: false};
    if (!match[3]) return {text: `${Number(match[2])}.${match[1]}.`, full: false};
    const parsed = new Date(text + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) return null;
    return {text: `${Number(match[3])}.${Number(match[2])}.${match[1]}.`, full: true, iso: text};
  };
  const roleLabel = role => Object.hasOwn(labels, role) ? labels[role] : labels.unknown;

  function href(value) {
    if (typeof value !== 'string') return null;
    if (/^#\/(?:izvor|osoba|slucaj|aktor|subjekt)\/[A-Za-z0-9_%.-]+$/.test(value)) return {href: value, external: false};
    try {
      const u = new URL(value);
      if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null;
      return {href: u.href, external: true};
    } catch { return null; }
  }

  function modelRows(detail, edge) {
    const sources = arr(detail?.evidence).filter(s => s && typeof s === 'object');
    const sourceIds = new Set(arr(edge?.sourceIds).filter(v => typeof v === 'string' && v));
    const visibleSources = sources.filter(s => !edge || sourceIds.has(s.id));
    const groups = {events: [], scheduled: [], publications: [], document: [], uncertain: []};
    for (const row of arr(detail?.timeline)) {
      if (!row || typeof row !== 'object') continue;
      const kind = str(row.dateKind).toLowerCase();
      const parsed = date(row.date);
      const name = publicationKinds.has(kind) ? 'publications'
        : documentKinds.has(kind) ? 'document'
        : row.scheduled === true ? 'scheduled'
        : eventKinds.has(kind) && parsed?.full ? 'events' : 'uncertain';
      groups[name].push({row, parsed, kind});
    }
    groups.events.sort((a, b) => b.parsed.iso.localeCompare(a.parsed.iso));
    return {sources: visibleSources, groups};
  }

  let tabGroup = 0;

  function attachTabs(panel, sources, timeline, el) {
    const base = 'investigation-evidence-view-' + ++tabGroup;
    const strip = el('div', null, 'investigation-evidence__tabs');
    strip.setAttribute('role', 'tablist');
    strip.setAttribute('aria-label', 'Приказ извора или хронологије');
    const views = [
      { node: sources, id: 'sources', label: 'Извори' },
      { node: timeline, id: 'timeline', label: 'Хронологија' }
    ];
    const choose = (index, focus = false) => {
      views.forEach((view, i) => {
        const active = i === index;
        view.tab.setAttribute('aria-selected', String(active));
        view.tab.tabIndex = active ? 0 : -1;
        view.node.hidden = !active;
      });
      if (focus) views[index].tab.focus();
    };
    views.forEach((view, i) => {
      const tab = el('button', view.label);
      tab.type = 'button';
      tab.id = base + '-' + view.id + '-tab';
      view.node.id = base + '-' + view.id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', view.node.id);
      view.node.setAttribute('role', 'tabpanel');
      view.node.setAttribute('aria-labelledby', tab.id);
      view.node.tabIndex = 0;
      tab.addEventListener('click', () => choose(i, true));
      tab.addEventListener('keydown', event => {
        const next = event.key === 'ArrowLeft' || event.key === 'ArrowRight' ? 1 - i
          : event.key === 'Home' ? 0 : event.key === 'End' ? 1 : null;
        if (next === null) return;
        event.preventDefault();
        choose(next, true);
      });
      view.tab = tab;
      strip.append(tab);
    });
    panel.append(strip, sources, timeline);
    choose(0);
  }

  function render(container, detail, {edge} = {}) {
    if (!container?.ownerDocument || typeof container.replaceChildren !== 'function') return;
    const doc = container.ownerDocument;
    const el = (name, text, css) => {
      const node = doc.createElement(name);
      if (text) node.textContent = text;
      if (css) node.className = css;
      return node;
    };
    const panel = el('section', null, 'investigation-evidence');
    panel.setAttribute('aria-label', 'Хронологија и извори');
    panel.append(el('h3', 'Хронологија и извори'));
    if (!detail?.node) {
      panel.append(el('p', 'Изаберите актера или предмет за приказ.', 'investigation-evidence__muted'));
      container.replaceChildren(panel);
      return;
    }
    const {sources, groups} = modelRows(detail, edge);
    const byId = new Map(), ambiguousIds = new Set();
    for (const source of arr(detail.evidence)) {
      if (!source || typeof source.id !== 'string') continue;
      if (byId.has(source.id)) ambiguousIds.add(source.id);
      byId.set(source.id, source);
    }
    const title = str(detail.node.title);
    if (title) panel.append(el('p', title, 'investigation-evidence__subject'));
    panel.append(el('p', 'Извор показује на чему се запис заснива. Навод није независна потврда ни исход.', 'investigation-evidence__muted'));

    if (!edge && detail.node.kind === 'case' && detail.coverage) {
      const {caseReferences, events} = detail.coverage;
      const disclosure = el('details', null, 'investigation-evidence__coverage');
      disclosure.append(el('summary', 'Покривеност изворима и датумима'),
        el('p', 'Бројеви важе само за доступне јавне записе. Не показују потпуност стварног поступка нити потврђују наводе.'));
      function metrics(title, fields) {
        disclosure.append(el('h4', title));
        if (!fields) {
          disclosure.append(el('p', 'Број је непознат: подаци за овај преглед нису доступни.'));
          return;
        }
        const list = el('dl');
        for (const [label, count] of fields) {
          if (!Number.isSafeInteger(count) || count < 0) continue;
          list.append(el('dt', label), el('dd', String(count)));
        }
        disclosure.append(list);
      }
      metrics('Референце наведене уз предмет у целини', caseReferences && [
        ['Наведене референце', caseReferences.declared],
        ['Референце са доступним јавним извором', caseReferences.admitted],
        ['Референце за које извор није приказан', caseReferences.unavailable]
      ]);
      metrics('Извори наведени уз појединачне записе хронологије', events && [
        ['Јавни записи у овом прегледу', events.eligible],
        ['Сви наведени извори доступни', events.fullyCited],
        ['Само део наведених извора доступан', events.partiallyCited],
        ['Без доступног извора наведеног уз запис', events.withoutAdmittedCitation]
      ]);
      metrics('Прецизност датума у истим записима', events && [
        ['Тачан дан наведен', events.dateExact],
        ['Наведен само месец или година', events.datePartial],
        ['Датум није наведен или није исправан', events.dateUnavailable]
      ]);
      disclosure.append(el('p', 'Прецизност датума не показује да ли је то датум догађаја, објаве или документа.'));
      panel.append(disclosure);
    }
    const sourceSection = el('section');
    const caseContext = edge?.sourceScope === 'case';
    const direct = edge?.sourceScope === 'relation' || edge?.sourceScope === 'participant';
    const sourceHeading = !edge ? 'Извори изабраног записа'
      : caseContext ? 'Извори предмета, не доказ везе'
      : direct ? 'Извори наведени уз изабрану везу'
      : 'Извори уз приказ · основ није наведен';
    sourceSection.append(el('h4', sourceHeading));
    if (edge) {
      sourceSection.append(el('p', caseContext
        ? 'Исти извори се односе на предмет у целини. Нису наведени посебни извори за ову везу.'
        : 'Заједничко цитирање није независна потврда.'));
      const peer = arr(detail.connections).find(item => item?.edge?.id === edge.id)?.node;
      const labelsById = new Map([[detail.node.id, title], [peer?.id, str(peer?.title)]]);
      const from = labelsById.get(edge.from), to = labelsById.get(edge.to);
      if (from && to && edge.from !== edge.to) {
        sourceSection.append(el('p', `Редослед у запису: ${from} → ${to}`));
      }
    }
    if (direct && str(edge?.evidenceLocator)) sourceSection.append(el('p', 'Место у извору: '+str(edge.evidenceLocator)));
    if (!sources.length) sourceSection.append(el('p', 'Нема унетог извора за овај избор.'));
    const switchableSourceLinks = [];
    const addTitle = (owner, row, sourceRecord = false) => {
      const title = str(row.title) || 'Наслов није наведен';
      const note = () => {
        if (row.titleKind === 'editorial_topic') owner.append(el('p', 'Уредничка тематска ознака, није изворни наслов.', 'investigation-evidence__muted'));
      };
      const link = href(row.href);
      if (!link) { owner.append(el('strong', title)); note(); return; }
      const anchor = el('a', title);
      anchor.setAttribute('href', link.href);
      if (link.external) {
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
      }
      owner.append(anchor);
      note();
      // The outgoing original and Dosije's public catalogue entry have distinct roles.
      // A timeline event's own title is not a source; only its individually cited rows qualify.
      if (sourceRecord && row.catalogLinkEligible === true && link.external && typeof row.id === 'string' && byId.get(row.id) === row &&
          !ambiguousIds.has(row.id) && /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}(?![\s\S])/u.test(row.id) &&
          ![row.private,row.isPrivate,row.hidden,row.withheld,row.suppressed,row.draft].includes(true) &&
          ![row.public,row.isPublic,row.published,row.publicAllowed,row.publicationApproved,row.eligibleForPublication].includes(false) &&
          ![row.visibility,row.reviewState,row.reviewStatus,row.publicationStatus,row.verificationStatus,row.status].some(value=>
            typeof value==='string' && /(?:^|_)(?:private|not_public|internal|draft|hidden|unpublished|unreviewed|pending|withheld|blocked|suppressed|failed|rejected|hold|lead)(?:_|$)/u.test(value.trim().toLowerCase().replace(/[ -]+/g,'_')))) {
        switchableSourceLinks.push({anchor,title,original:link.href,record:'#/izvori?source=' + encodeURIComponent(row.id)});
      }
    };
    const addDate = (owner, label, value) => {
      const field = el('p', label + ': ', 'investigation-evidence__date');
      if (value?.full) {
        const time = el('time', value.text);
        time.setAttribute('datetime', value.iso);
        field.append(time);
      } else field.append(el('span', value?.text ?? 'није наведен'));
      owner.append(field);
    };
    if (sources.length) {
      const items = el('ul');
      for (const source of sources) {
        const item = el('li');
        addTitle(item, source, true);
        item.append(el('p', [roleLabel(source.role), str(source.publisher)].filter(Boolean).join(' · ')));
        const kind = str(source.dateKind).toLowerCase();
        const publishedAt = date(source.publishedAt ?? source.publicationDate);
        // A generic source date is not an event date, nor automatically a publication date.
        const sourceAt = date(source.date);
        if (publishedAt || publicationKinds.has(kind)) addDate(item, 'Датум објаве', publishedAt || sourceAt);
        else if (sourceAt || documentKinds.has(kind)) addDate(item, sourceDateLabels[kind] || 'Датум извора (врста није наведена)', sourceAt);
        items.append(item);
      }
      sourceSection.append(items);
    }
    const timeline = el('section');
    timeline.append(el('h4', edge ? 'Хронологија целог записа (не само ове везе)' : 'Хронологија изабраног записа'));
    const sets = [
      ['events', 'Догађаји са унетим пуним датумом', () => 'Датум догађаја'],
      ['scheduled', 'Најаве без потврде исхода', () => 'Најављено за'],
      ['publications', 'Објаве извора, не догађаји', () => 'Датум објаве'],
      ['document', 'Остали датуми докумената, не догађаји', kind => sourceDateLabels[kind]],
      ['uncertain', 'Записи без поузданог датума догађаја', () => 'Датум записа (није потврђен као датум догађаја)'],
    ];
    let entries = 0;
    for (const [key, title, dateLabel] of sets) {
      if (!groups[key].length) continue;
      entries += groups[key].length;
      timeline.append(el('h5', title));
      const list = el(key === 'events' ? 'ol' : 'ul');
      for (const {row, parsed, kind} of groups[key]) {
        const item = el('li');
        addTitle(item, row);
        item.append(el('p', roleLabel(row.role)));
        addDate(item, dateLabel(kind), parsed);
        const linked = [...new Set(arr(row.sourceIds))].map(id => byId.get(id)).filter(Boolean);
        if (linked.length) {
          const refs = el('ul');
          refs.setAttribute('aria-label', 'Извори овог записа');
          for (const source of linked) {
            const ref = el('li');
            addTitle(ref, source, true);
            refs.append(ref);
          }
          item.append(refs);
        }
        list.append(item);
      }
      timeline.append(list);
    }
    if (!entries) timeline.append(el('p', 'Нема унетих хронолошких записа.'));
    if (switchableSourceLinks.length) {
      // A single panel control switches destinations without adding citation tab stops.
      const switcher = el('button', 'Отварај записе извора у Досијеу', 'investigation-evidence__source-mode');
      switcher.type = 'button';
      switcher.setAttribute('aria-pressed', 'false');
      let useRecords = false;
      const explanation = el('p', 'Подразумевано се отвара оригинал. Ово дугме мења одредиште само линкова са једнозначним записом у Досијеу.', 'investigation-evidence__muted');
      switcher.addEventListener('click', () => {
        useRecords = !useRecords;
        for (const {anchor,title,original,record} of switchableSourceLinks) {
          anchor.setAttribute('href', useRecords ? record : original);
          if (useRecords) {
            anchor.removeAttribute('target');
            anchor.removeAttribute('rel');
            anchor.setAttribute('aria-label', title + ' · Запис извора у Досијеу');
          } else {
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener noreferrer');
            anchor.removeAttribute('aria-label');
          }
        }
        switcher.setAttribute('aria-pressed', String(useRecords));
      });
      panel.append(switcher, explanation);
    }
    attachTabs(panel, sourceSection, timeline, el);
    container.replaceChildren(panel);
  }

  window.DOSSIER_INVESTIGATION_EVIDENCE = Object.freeze({render, modelRows});
})();
