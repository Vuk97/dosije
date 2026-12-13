/* Празнине и противречности: coverage gaps, stale timelines, contradictions
   inside the public data and announced deadlines without a recorded outcome.
   Data: gaps-data.js (window.DOSIJE_GAPS) from scripts/build_gaps.py, computed at
   build time from the staged public graph and the public metadata archive.
   Rules, thresholds and confidence levels: docs/praznine.md. An item is a signal
   for editorial checking: it never states guilt, and a missing record in the base
   is not a missing fact in reality. */
(function (global) {
  'use strict';
  const LEVELS = ['visoka', 'srednja', 'niska'];
  const idPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
  const data = () => {
    const payload = global.DOSIJE_GAPS;
    return payload && payload.version === 1 && Array.isArray(payload.items) && payload.cases && payload.entities ? payload : null;
  };
  function ensureStyle() {
    const doc = global.document;
    if (!doc?.head || doc.querySelector?.('link[data-gaps-style]')) return;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'gaps.css';
    link.setAttribute('data-gaps-style', '1');
    doc.head.append(link);
  }
  function safeUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch {
      return null;
    }
  }
  function serbianDate(value) {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(value || ''));
    if (!m) return esc(value || 'датум није наведен');
    if (m[3]) return `${Number(m[3])}. ${Number(m[2])}. ${m[1]}.`;
    if (m[2]) return `${Number(m[2])}. ${m[1]}.`;
    return `${m[1]}.`;
  }
  const entityHref = (id, type) => idPattern.test(String(id || '')) ? `#/${type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(id)}` : '';
  const caseHref = id => idPattern.test(String(id || '')) ? `#/slucaj/${encodeURIComponent(id)}` : '';
  function sourceLink(id, payload) {
    const source = Object.hasOwn(payload.sources || {}, id) ? payload.sources[id] : null;
    const href = safeUrl(source?.url);
    if (!href) return '';
    const label = [source.publisher, source.title].filter(Boolean).join(': ') || new URL(href).hostname;
    return `<a class="gap-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  }
  function excerpt(text) {
    const value = String(text || '').trim();
    return value ? `<q>${esc(value.length > 220 ? value.slice(0, 217) + '…' : value)}</q>` : '';
  }
  function record(row, payload, ctx) {
    if (!row || typeof row !== 'object') return '';
    const sources = (row.src || []).map(id => sourceLink(id, payload)).filter(Boolean).join('');
    let head = '';
    let body = '';
    if (row.t === 'e' && Number.isSafeInteger(row.i) && row.i >= 0 && caseHref(row.case)) {
      const title = payload.cases?.[row.case]?.title || ctx?.caseTitle?.(row.case) || row.case;
      head = `<a class="gap-record-link" href="${caseHref(row.case)}?dogadjaj=${row.i}">${esc(title)} · запис ${row.i + 1} · ${serbianDate(row.date)}</a>`;
      body = excerpt(ctx?.eventText?.(row.case, row.i));
    } else if (row.t === 's' && caseHref(row.case)) {
      const title = payload.cases?.[row.case]?.title || row.case;
      head = `<a class="gap-record-link" href="${caseHref(row.case)}">${esc(title)} · ${row.field === 'summary' ? 'сажетак предмета' : 'ознака стања и исход'}</a>`;
    } else if ((row.t === 'n' || row.t === 'r') && entityHref(row.entity, row.type)) {
      const name = payload.entities?.[row.entity]?.name || ctx?.entityName?.(row.entity) || row.entity;
      const span = row.end ? `${serbianDate(row.date)}–${serbianDate(row.end)}` : serbianDate(row.date);
      const what = row.t === 'r' ? `функција: ${esc(row.label)}${row.bodyName ? ', ' + esc(row.bodyName) : ''}` : 'хронологија профила';
      head = `<a class="gap-record-link" href="${entityHref(row.entity, row.type)}">${esc(name)} · ${what} · ${span}</a>`;
      body = row.t === 'n' ? excerpt(row.label || ctx?.entityText?.(row.entity, row.i)) : '';
    } else return '';
    return `<li class="gap-record">${head}${body}${sources ? `<span class="gap-sources">${sources}</span>` : ''}</li>`;
  }
  function articles(rows, payload) {
    const list = (rows || []).filter(row => Array.isArray(row) && safeUrl(row[3]));
    if (!list.length) return '';
    return `<details class="gap-articles"${list.length <= 4 ? ' open' : ''}><summary>Чланци у јавној архиви (${list.length})</summary><ul>`
      + list.map(([date, outlet, title, url, reason]) => `<li><time datetime="${esc(date)}">${serbianDate(date)}</time> · ${esc(outlet)} · `
        + `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`
        + `<span class="gap-reason" title="Зашто је чланак повезан са предметом">${esc(payload.reasons?.[reason] || reason)}</span></li>`).join('')
      + '</ul></details>';
  }
  function item(row, payload, ctx) {
    const kind = payload.kinds?.[row.kind] || row.kind;
    const sub = row.sub ? payload.subkinds?.[row.sub] || row.sub : '';
    const level = LEVELS.includes(row.confidence) ? row.confidence : 'niska';
    const records = (row.records || []).map(r => record(r, payload, ctx)).filter(Boolean);
    return `<li class="gap-item" data-gap-kind="${esc(row.kind)}" data-gap-confidence="${esc(level)}">`
      + `<div class="gap-meta"><span class="gap-kind">${esc(kind)}</span>${sub ? `<span class="gap-sub">${esc(sub)}</span>` : ''}`
      + `<span class="gap-confidence" data-level="${esc(level)}">Поузданост: ${esc(payload.confidence?.[level] || level)}</span></div>`
      + `<p>${esc(row.text)}</p>`
      + (records.length ? `<ul class="gap-records">${records.join('')}</ul>` : '')
      + articles(row.articles, payload) + '</li>';
  }
  function byIds(ids, payload) {
    const map = new Map(payload.items.map(row => [row.id, row]));
    return (ids || []).map(id => map.get(id)).filter(Boolean);
  }
  const CAUTION = 'Ставке израчунава правило из јавних записа базе и из јавне архиве наслова. Свака ставка је упозорење за уредничку проверу: не утврђује кривицу ни одговорност, а одсуство записа у бази не значи да се нешто није догодило.';
  function block(rows, payload, ctx, label, attrs) {
    if (!rows.length) return '';
    ensureStyle();
    return `<section class="case-gaps" aria-label="${esc(label)}" ${attrs}>`
      + `<header><div class="gap-eyebrow">ПРАЗНИНЕ И ПРОТИВРЕЧНОСТИ</div><h2>${esc(label)}</h2>`
      + `<p>${CAUTION} Пресек корпуса: ${serbianDate(payload.asOf)}</p></header>`
      + `<ol class="gap-list">${rows.map(row => item(row, payload, ctx)).join('')}</ol>`
      + `<p class="gap-foot"><a href="#/praznine">Све празнине и противречности →</a></p></section>`;
  }
  function renderCase(caseId, ctx) {
    const payload = data();
    if (!payload || !idPattern.test(String(caseId || '')) || !Object.hasOwn(payload.cases, caseId)) return '';
    return block(byIds(payload.cases[caseId].items, payload), payload, ctx, 'Шта у хронологији недостаје или се не слаже', `data-gaps-case="${esc(caseId)}"`);
  }
  function renderEntity(entityId, ctx) {
    const payload = data();
    if (!payload || !idPattern.test(String(entityId || '')) || !Object.hasOwn(payload.entities, entityId)) return '';
    return block(byIds(payload.entities[entityId].items, payload), payload, ctx, 'Записи профила који се не слажу', `data-gaps-entity="${esc(entityId)}"`);
  }
  function params(hash) {
    const query = String(hash || '').split('?')[1] || '';
    const p = new URLSearchParams(query);
    const payload = data();
    const kind = p.get('vrsta') || '';
    const level = p.get('pouzdanost') || '';
    return {
      kind: payload && Object.hasOwn(payload.kinds || {}, kind) ? kind : '',
      level: LEVELS.includes(level) ? level : '',
    };
  }
  function href(next) {
    const p = new URLSearchParams();
    if (next.kind) p.set('vrsta', next.kind);
    if (next.level) p.set('pouzdanost', next.level);
    const query = p.toString();
    return '#/praznine' + (query ? '?' + query : '');
  }
  function chip(label, count, target, active) {
    return `<a class="gap-chip${active ? ' active' : ''}" href="${esc(href(target))}"${active ? ' aria-current="true"' : ''}>${esc(label)} <b>${count}</b></a>`;
  }
  function rules(payload) {
    const t = payload.thresholds || {};
    return [
      ['Празнина у хронологији', `Месец у коме јавна архива има бар ${t.gapArticles} чланка из бар ${t.gapOutlets} различита извора повезана са предметом, а хронологија предмета нема догађај у том месецу. Списак чланака је уредничка листа за проверу.`],
      ['Застој хронологије', `Последњи датирани догађај предмета старији је од ${t.staleMonths} месеци пре пресека корпуса, а после њега архива има бар ${t.staleArticles} повезана чланка из бар ${t.staleOutlets} извора.`],
      ['Противречност у подацима', 'Два јавна записа која не могу оба бити тачна како су уписана: исти догађај са другим датумом или износом, врста стања или поље исхода наспрам датираног записа, датум из сажетка без записа у хронологији, мандат који се завршава пре почетка или функција коју две особе обављају истовремено.'],
      ['Најављен рок и исход', 'Запис који бележи најављени рок који је прошао пре пресека, и да ли у бази постоји каснији запис о завршетку или испуњењу.'],
      ['Како је чланак повезан са предметом', 'Чланак је извор предмета; или помиње два учесника предмета заједно (комбинацију коју дели највише два предмета); или наслов садржи израз јединствен за наслов предмета; или (најслабија веза) помиње особу или компанију која је учесник само тог предмета и ретко се помиње у архиви. Користе се само наслов, датум, извор, линк и машински препознати јавни актери.'],
    ];
  }
  function renderIndex(hash, ctx) {
    const payload = data();
    if (!payload) return '<p role="status">Празнине и противречности нису део овог издања.</p>';
    ensureStyle();
    const scope = params(hash);
    const all = payload.items.filter(row => row && typeof row === 'object');
    const byKind = {}, byLevel = {};
    for (const row of all) {
      if (!scope.level || row.confidence === scope.level) byKind[row.kind] = (byKind[row.kind] || 0) + 1;
      if (!scope.kind || row.kind === scope.kind) byLevel[row.confidence] = (byLevel[row.confidence] || 0) + 1;
    }
    const shown = all.filter(row => (!scope.kind || row.kind === scope.kind) && (!scope.level || row.confidence === scope.level));
    const groups = new Map();
    for (const row of shown) {
      const key = row.case ? 'c:' + row.case : 'e:' + row.entity;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const kindTotal = Object.values(byKind).reduce((a, b) => a + b, 0);
    const levelTotal = Object.values(byLevel).reduce((a, b) => a + b, 0);
    const kindChips = [chip('Све врсте', kindTotal, {...scope, kind: ''}, !scope.kind)]
      .concat(Object.entries(payload.kinds || {}).map(([key, label]) => chip(label, byKind[key] || 0, {...scope, kind: key}, scope.kind === key)));
    const levelChips = [chip('Свака поузданост', levelTotal, {...scope, level: ''}, !scope.level)]
      .concat(LEVELS.map(level => chip(payload.confidence?.[level] || level, byLevel[level] || 0, {...scope, level}, scope.level === level)));
    const sections = [...groups.entries()].map(([key, rows]) => {
      const id = key.slice(2);
      let title = '';
      if (key.startsWith('c:') && Object.hasOwn(payload.cases, id) && caseHref(id)) title = `<a href="${caseHref(id)}">${esc(payload.cases[id].title)}</a>`;
      else if (key.startsWith('e:') && Object.hasOwn(payload.entities, id) && entityHref(id, payload.entities[id].type)) title = `<a href="${entityHref(id, payload.entities[id].type)}">${esc(payload.entities[id].name)}</a>`;
      if (!title) return '';
      return `<article class="gap-group" data-gaps-${key.startsWith('c:') ? 'case' : 'entity'}="${esc(id)}"><h3>${title}</h3><ol class="gap-list">${rows.map(row => item(row, payload, ctx)).join('')}</ol></article>`;
    }).join('');
    return `<section class="gaps-index" aria-label="Празнине и противречности у бази">`
      + `<p class="gap-caution">${CAUTION} Пресек корпуса: ${serbianDate(payload.asOf)}</p>`
      + `<nav class="gap-filters" aria-label="Филтер по врсти"><span class="gap-label">Врста</span>${kindChips.join('')}</nav>`
      + `<nav class="gap-filters" aria-label="Филтер по поузданости"><span class="gap-label">Поузданост</span>${levelChips.join('')}</nav>`
      + `<p class="gap-count" role="status">Приказано ${shown.length} ставки у ${groups.size} предмета и профила.</p>`
      + (sections || '<p class="gap-empty">Нема ставки за овај избор.</p>')
      + `<details class="gap-rules"><summary>Како настају ставке и поузданост</summary><dl>${rules(payload).map(([term, text]) => `<dt>${esc(term)}</dt><dd>${esc(text)}</dd>`).join('')}</dl>`
      + '<p>Поузданост: висока када ставка почива на пребројаним записима или на два јавна записа који се искључују, а чланци су за предмет везани чврсто (извор предмета или два учесника); средња када је бар део веза чврст или је корак препознат из текста записа; ниска када почива само на слабим везама, на непотпуном датуму или на изразу из сажетка.</p></details>'
      + '</section>';
  }
  function counts() {
    const payload = data();
    if (!payload) return null;
    const byKind = {};
    for (const row of payload.items) byKind[row.kind] = (byKind[row.kind] || 0) + 1;
    return {items: payload.items.length, byKind};
  }
  global.DOSIJE_GAPS_VIEW = {renderCase, renderEntity, renderIndex, params, counts};
})(typeof window === 'undefined' ? globalThis : window);
