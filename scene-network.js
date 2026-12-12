(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  const claimLabels = {
    FACT:'Чињеница по извору', ALLEGATION:'Приписани навод',
    INFERENCE:'Закључак за проверу', DISPUTED:'Оспорени навод', HYPOTHESIS:'Хипотеза'
  };

  const safeSource = value => {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url : null;
    } catch { return null; }
  };

  function renderDocuments({graph, dataRevision, corpus}) {
    const actor = graph.central;
    if (!actor || actor.type === 'case') return '';
    const profile = `#/${actor.type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(actor.id)}`;
    const navigation = `<nav class="network-document-navigation" aria-label="Настави истраживање актера"><a href="${profile}">Досије актера и сви документи →</a><a href="#/istrazivanje">Истраживачки сто →</a></nav>`;
    const heading = '<span class="network-documents-label">ОДВОЈЕНО ОД ОДНОСА У ГРАФУ</span><h3>Документи за проверу имена</h3>';
    const shell = content => `<section class="network-documents" aria-label="Документи кандидати за централног актера">${heading}${content}${navigation}</section>`;
    if (!corpus) return shell('<p role="status">Локални индекс докумената није учитан. Документе можете потражити у досијеу или на истраживачком столу.</p>');
    if (corpus.schemaVersion !== 1 || !['SOURCE_PARAGRAPH_RECHECK', 'SOURCE_CONTENT_RECHECK'].includes(corpus.method) || !dataRevision || corpus.dataRevision !== dataRevision) {
      return shell('<p role="status">Индекс докумената припада другом извозу података или његова верзија није подржана. Кандидати нису приказани.</p>');
    }
    const actorIndex = corpus.byActor?.[actor.id];
    if (actorIndex !== undefined && !Array.isArray(actorIndex)) return shell('<p role="status">Формат упутница индекса није исправан. Кандидати нису приказани.</p>');
    const indexed = [...new Set(actorIndex || [])];
    const sourceRefs = item => Array.isArray(item?.sources) ? item.sources.filter(ref=>ref && typeof ref==='object' && !Array.isArray(ref)) : [];
    const ids = indexed.filter(id => corpus.documents?.[id]?.bodyHash === id && Array.isArray(corpus.documents[id].actorCandidateIds) && corpus.documents[id].actorCandidateIds.includes(actor.id));
    const sourceRecords = ids.reduce((total, id) => total + sourceRefs(corpus.documents[id]).length, 0);
    const cards = ids.slice(0, 3).map(id => {
      const item = corpus.documents[id];
      const sources = sourceRefs(item).map(ref => {
        const url = safeSource(ref.url);
        return `<li>${url ? `<a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer"><strong>${escape(url.hostname)}</strong><span>${escape(url.pathname + url.search)} ↗</span></a>` : '<span>Веза до извора није доступна.</span>'}<small>Сачувано: ${escape(ref.fetchedAt || 'није наведено')}</small></li>`;
      }).join('');
      const match = item.textCheck === 'ARTICLE_PARAGRAPH_MATCH'
        ? 'Механичко поклапање имена у издвојеном пасусу чланка.'
        : item.textCheck === 'PDF_TEXT_NAME_MATCH' ? 'Механичко поклапање пуног имена у извученом PDF тексту.' : 'Поклапање у подржаном тексту није потврђено.';
      return `<article class="network-document"><span class="network-document-status">${item.reviewStatus === 'UNREVIEWED' ? 'НИЈЕ ПРЕГЛЕДАНО' : 'СТАТУС ПРЕГЛЕДА НИЈЕ УТВРЂЕН'}</span><h4>${escape(item.title || 'Сачуван документ без издвојеног наслова')}</h4><p>Објављено: ${escape(item.publishedAt || 'није наведено')}<br>Догађај: ${escape(item.eventDate || 'није утврђен')}</p><ul class="network-document-sources">${sources || '<li>Изворни URL није наведен.</li>'}</ul><details><summary>Порекло и ограничења</summary><p>${match} Тачан пасус или PDF страницу и идентитет треба проверити у оригиналу. Статус идентитета: ${escape(item.identityStatus || 'UNKNOWN')}. Статус прегледа: ${escape(item.reviewStatus || 'UNKNOWN')}.</p><p>Једно сачувано тело: <code>${escape(item.bodyHash)}</code>. Број изворних URL записа за ово тело: ${sourceRefs(item).length}. Више URL записа не значи више независних извора.</p></details></article>`;
    }).join('');
    return shell(`<p class="network-document-actor">Централни актер: <a href="${profile}">${escape(actor.name)}</a></p><p class="network-document-count" role="status"><strong>${ids.length} докумената кандидата</strong> · ${sourceRecords} изворних URL записа · приказано ${Math.min(3, ids.length)}.</p><p class="network-document-notice">Поклапање имена није потврда идентитета, учешћа у предмету, односа са другим актерима или одговорности. Документи су засебан слој и не мењају број веза у графу. Филтери односа и година не филтрирају овај списак.</p>${indexed.length > ids.length ? '<p>Део упутница индекса није усклађен са документима и није приказан. Потпуност списка није утврђена.</p>' : ''}${cards ? `<div class="network-document-grid">${cards}</div>` : '<p>Нема кандидата за ово име у учитаном индексу. То не доказује одсуство помињања у изворима.</p>'}${ids.length > 3 ? `<p>Преосталих ${ids.length - 3} кандидата можете прегледати у досијеу актера.</p>` : ''}`);
  }

  function selection(graph, page = 0, focus = '', depth = 1) {
    const all = graph.allRelations || [];
    const center = graph.central?.id;
    const relations = center && (!focus || (focus === center && depth === 1))
      ? all.filter(relation => relation.from === center || relation.to === center)
      : all;
    const size = 6, pages = Math.max(1, Math.ceil(relations.length / size));
    const numericPage = Number(page);
    const current = Math.min(Math.max(0, Number.isFinite(numericPage) ? Math.floor(numericPage) : 0), pages - 1);
    return {relations, pages, current, shown:relations.slice(current * size, (current + 1) * size)};
  }

  function wrap(value, width) {
    const lines = [''];
    for (const word of String(value || '').split(/\s+/)) {
      if (word.length > width) {
        if (lines[lines.length - 1]) lines.push('');
        for (let offset = 0; offset < word.length; offset += width) {
          if (lines[lines.length - 1]) lines.push('');
          lines[lines.length - 1] = word.slice(offset, offset + width);
        }
        continue;
      }
      const last = lines.length - 1;
      if (lines[last] && `${lines[last]} ${word}`.length > width) lines.push(word);
      else lines[last] += (lines[last] ? ' ' : '') + word;
    }
    return lines;
  }

  function graphSVG(shown, graph, entities, selected, comparison = () => '') {
    const center = graph.central;
    const star = center && shown.every(relation => relation.from === center.id || relation.to === center.id);
    let bottom = 20;
    const rows = shown.map(relation => {
      const label = wrap((relation.label || 'Однос није описан')+(comparison(relation)?' · '+comparison(relation):''), 38);
      const nameHeight = Math.max(...[relation.from, relation.to].map(id => wrap(entities.get(id)?.name || id, 24).length * 18 + 32));
      const height = Math.max(120, label.length * 17 + 36, nameHeight + 20);
      const y = bottom + height / 2;
      bottom += height;
      return {relation, y, label};
    });
    const height = Math.max(190, bottom + 20), middle = height / 2;
    const node = (entity, id, x, y, central = false) => {
      const name = entity?.name || id;
      const lines = wrap(name, 24);
      const textY = -((lines.length - 1) * 9);
      const boxHeight = Math.max(88, lines.length * 18 + 24);
      return `<g class="network-graph-node ${central ? 'network-graph-node-center' : ''}" transform="translate(${x} ${y})" ${entity ? `data-node="${escape(id)}" role="button" tabindex="0" aria-label="${escape(name)}: истражи везе"` : ''}><title>${escape(name)}</title><rect class="network-graph-node-box" x="-125" y="${-boxHeight / 2}" width="250" height="${boxHeight}" rx="8"/><text class="network-graph-node-name" text-anchor="middle" y="${textY}">${lines.map((line, index) => `<tspan x="0" dy="${index ? 18 : 0}">${escape(line)}</tspan>`).join('')}</text></g>`;
    };
    const edges = rows.map(({relation, y, label}) => {
      const reverse = star && relation.to === center.id;
      const leftId = star ? center.id : relation.from;
      const rightId = star ? (reverse ? relation.from : relation.to) : relation.to;
      const startY = star ? middle : y;
      const path = `M 275 ${startY} L 315 ${y} L 745 ${y}`;
      const labelHeight = Math.max(42, label.length * 17 + 16);
      const chosen = selected?.edge === relation.id;
      const aria = `${entities.get(relation.from)?.name || relation.from}: ${relation.label || 'Однос није описан'}: ${entities.get(relation.to)?.name || relation.to}. ${relation.period || 'Период није утврђен'}. ${claimLabels[relation.claimClass] || 'Врста тврдње није утврђена'}.${comparison(relation)?' '+comparison(relation)+'.':''} Отвори однос и извор.`;
      return `<g class="network-graph-connection ${chosen ? 'is-selected' : ''}"><path class="network-graph-edge" d="${path}" ${reverse ? 'marker-start' : 'marker-end'}="url(#network-arrow)"/><path class="network-graph-edge-hit" d="${path}" data-edge="${escape(relation.id)}" role="button" tabindex="0" aria-label="${escape(aria)}" aria-pressed="${chosen}" aria-controls="graph-detail"/><g class="network-graph-edge-label" data-edge="${escape(relation.id)}" role="button" tabindex="0" aria-label="${escape(aria)}" aria-pressed="${chosen}" aria-controls="graph-detail"><rect class="network-graph-edge-label-bg" x="330" y="${y - labelHeight / 2}" width="400" height="${labelHeight}" rx="6"/><text text-anchor="middle" x="530" y="${y - (label.length - 1) * 8 + 5}">${label.map((line, i) => `<tspan x="530" dy="${i ? 17 : 0}">${escape(line)}</tspan>`).join('')}</text></g>${star ? '' : node(entities.get(leftId), leftId, 150, y)}${node(entities.get(rightId), rightId, 870, y)}</g>`;
    }).join('');
    let mobileBottom = 20;
    const mobileEdges = shown.map(relation => {
      const from = entities.get(relation.from), to = entities.get(relation.to);
      const fromHeight = Math.max(88, wrap(from?.name || relation.from, 24).length * 18 + 24);
      const toHeight = Math.max(88, wrap(to?.name || relation.to, 24).length * 18 + 24);
      const label = wrap((relation.label || 'Однос није описан')+(comparison(relation)?' · '+comparison(relation):''), 26);
      const labelHeight = Math.max(42, label.length * 17 + 16);
      const fromY = mobileBottom + fromHeight / 2;
      const labelY = fromY + fromHeight / 2 + 32 + labelHeight / 2;
      const toY = labelY + labelHeight / 2 + 32 + toHeight / 2;
      mobileBottom = toY + toHeight / 2 + 36;
      const path = `M 150 ${fromY + fromHeight / 2} L 150 ${toY - toHeight / 2}`;
      const aria = `${from?.name || relation.from}: ${relation.label || 'Однос није описан'}: ${to?.name || relation.to}. ${relation.period || 'Период није утврђен'}. ${claimLabels[relation.claimClass] || 'Врста тврдње није утврђена'}.${comparison(relation)?' '+comparison(relation)+'.':''} Отвори однос и извор.`;
      const chosen = selected?.edge === relation.id;
      return `<g class="network-graph-connection ${chosen ? 'is-selected' : ''}"><path class="network-graph-edge" d="${path}" marker-end="url(#network-arrow-mobile)"/><path class="network-graph-edge-hit" d="${path}" data-edge="${escape(relation.id)}" role="button" tabindex="0" aria-label="${escape(aria)}" aria-pressed="${chosen}" aria-controls="graph-detail"/><g class="network-graph-edge-label" data-edge="${escape(relation.id)}" role="button" tabindex="0" aria-label="${escape(aria)}" aria-pressed="${chosen}" aria-controls="graph-detail"><rect class="network-graph-edge-label-bg" x="10" y="${labelY - labelHeight / 2}" width="280" height="${labelHeight}" rx="6"/><text text-anchor="middle" x="150" y="${labelY - (label.length - 1) * 8 + 5}">${label.map((line, i) => `<tspan x="150" dy="${i ? 17 : 0}">${escape(line)}</tspan>`).join('')}</text></g>${node(from, relation.from, 150, fromY, relation.from === center?.id)}${node(to, relation.to, 150, toY, relation.to === center?.id)}</g>`;
    }).join('');
    const description = 'Граф односа. Изаберите линију или њену ознаку за извор, а име за његове везе.';
    return `<svg class="network-graph network-graph-desktop" viewBox="0 0 1020 ${height}" role="group" aria-label="${description}"><defs><marker id="network-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>${edges}${star ? node(center, center.id, 150, middle, true) : ''}</svg><svg class="network-graph network-graph-mobile" viewBox="0 0 300 ${mobileBottom}" role="group" aria-label="${description}"><defs><marker id="network-arrow-mobile" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>${mobileEdges}</svg>`;
  }

  function renderResults({graph, entities, metrics, selected, page, focus = '', depth = 1, periodUnknown = () => false, comparison = () => '', dataRevision, corpus, investigationHtml = ''}) {
    const {relations, shown, pages, current} = selection(graph, page, focus, depth);
    const rows = shown.map(relation => {
      const from = entities.get(relation.from), to = entities.get(relation.to);
      const chosen = selected?.edge === relation.id;
      const actor = (entity, id) => entity
        ? `<button type="button" class="network-actor" data-node="${escape(id)}"><span>${escape(entity.name)}</span><small>Истражи везе овог актера ↗</small></button>`
        : `<span class="network-actor network-actor-missing">${escape(id)}<small>Подаци о актеру нису доступни</small></span>`;
      const compare = comparison(relation);
      return `<article class="network-row ${chosen ? 'is-selected' : ''}">
        ${actor(from, relation.from)}
        <button type="button" class="network-relation" data-edge="${escape(relation.id)}" aria-pressed="${chosen}" aria-controls="graph-detail"><span class="network-arrow" aria-hidden="true">→</span><strong>${escape(relation.label || 'Однос није описан')}</strong><small>${escape(relation.period || 'Период није утврђен')}${relation.period && periodUnknown(relation) ? ' · распон важења није утврђен' : ''}</small><span class="network-claim">${escape(claimLabels[relation.claimClass] || 'Врста тврдње није утврђена')}${compare ? ` · ${escape(compare)}` : ''}</span><span class="network-open">${chosen ? 'Изабрано' : 'Изабери однос и извор'}</span></button>
        ${actor(to, relation.to)}
      </article>`;
    }).join('');
    const defaultFocus = !focus && graph.central ? `<p class="network-graph-caption">Почетни приказ: непосредне везе актера <strong>${escape(graph.central.name)}</strong>. Изаберите име на графу или претражите другог актера.</p>` : '';
    const totals = metrics ? `<p class="network-graph-caption">Сви учитани подаци: односи ${metrics.relations.length} · различити субјекти ${metrics.linkedEntityIds.size} · предмети ${metrics.cases.length} · пријављени приходи и хартије ${metrics.declarationRelations.length}. Граф испод прати изабране филтере.</p>` : '';
    const caseScopeNotice = graph.caseScopeUnresolved === true ? '<p class="network-graph-caption" role="status">Део избора по предмету није приказан јер идентитет предмета или списак учесника није једнозначно разрешен. То није доказ да везе не постоје.</p>' : '';
    const signals = graph.central?.id && window.DOSIJE_CROSS_LINKS?.renderComentions ? window.DOSIJE_CROSS_LINKS.renderComentions(graph.central.id) : '';
    return `${caseScopeNotice}${defaultFocus}${totals}<div class="network-result-count" aria-live="polite">${relations.length} веза у избору · страна ${current + 1} / ${pages}</div>${rows ? `<div class="network-graph-scroll">${graphSVG(shown, graph, entities, selected, comparison)}</div><details class="network-list-fallback"><summary>Текстуални списак приказаних веза</summary><div class="network-rows">${rows}</div></details>` : (graph.caseScopeUnresolved === true ? '<div class="network-empty"><strong>Избор по предмету није једнозначно разрешен.</strong><p>Промените избор предмета или проверите његове упутнице и учеснике.</p></div>' : '<div class="network-empty"><strong>Нема веза у овом избору.</strong><p>Промените годину, врсту односа или изабраног актера.</p></div>')}<nav class="network-pagination" aria-label="Странице веза"><button data-action="graph-prev" ${current === 0 ? 'disabled' : ''}>Претходне везе</button><span>Страна ${current + 1} / ${pages}</span><button data-action="graph-next" ${current >= pages - 1 ? 'disabled' : ''}>Следеће везе</button></nav>${investigationHtml || ''}${signals ? `<div class="network-signals">${signals}</div>` : ''}${renderDocuments({graph, dataRevision, corpus})}`;
  }

  function renderPage(options) {
    const {controlsHtml = '', detailHtml = ''} = options;
    return `<section class="network-scene" aria-label="Мрежа јавних односа">
      <header class="network-heading"><div><span>АКТЕРИ / ОДНОСИ / ИЗВОРИ</span><h1>Мрежа јавних односа.</h1><p>Пратите ко је са ким повезан, по ком основу и у ком периоду. Изаберите однос за извор и детаље.</p></div><div class="network-mark" aria-hidden="true">ОДНОС<br>→ ИЗВОР</div></header>
      <div class="network-controls">${controlsHtml}</div>
      <p class="network-note">Смер стрелице прати запис. Присуство у мрежи не означава одговорност. Непознат период није потврда да однос важи данас. Овде су односи између субјеката; улоге у предметима приказују се у досијеима предмета.</p>
      <div class="network-workspace"><section class="network-list" aria-label="Односи у избору"><div class="network-list-heading"><div><span>ИЗАБРАНЕ ВЕЗЕ</span><h2>Ко је повезан и како?</h2></div><p>Изаберите име за даље истраживање или однос за доказ.</p></div><div id="graph-render">${renderResults(options)}</div></section><aside class="network-detail graph-detail" id="graph-detail" aria-live="polite">${detailHtml || '<h2>Изаберите однос.</h2><p>Овде се приказују период, врста тврдње и извор.</p>'}</aside></div>
      <p class="network-footnote">Подаци су делимични и поједини записи чекају додатни уреднички преглед. Читајте сваки однос уз наведени извор.</p>
    </section>`;
  }

  window.DOSIJE_NETWORK_SCENE = Object.freeze({renderPage, renderResults, selection});
})();

