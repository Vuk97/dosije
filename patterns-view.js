/* Обрасци: repeated or coinciding facts across the public graph, computed at build time.
   Data: patterns-data.js from scripts/build_patterns.py (window.DOSIJE_PATTERNS_DATA).
   A pattern is a signal with evidence and a confidence level, never an accusation.
   Every value from the data file is escaped before it reaches the page. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_PATTERNS_VIEW = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const LEVEL_ORDER = ['high', 'medium', 'low'];
  const PARAMS = ['vrsta', 'nivo', 'akter', 'predmet', 'obrazac'];
  const ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,179}$/;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const safeHref = url => (/^https:\/\/[^\s"'<>\\]+$/i.test(String(url || '')) ? String(url) : '');

  function params(hash) {
    const query = String(hash || '').split('?')[1] || '';
    const p = new URLSearchParams(query);
    const out = {};
    for (const key of PARAMS) {
      const value = p.get(key) || '';
      out[key] = ID.test(value) ? value : '';
    }
    return out;
  }

  function query(next) {
    const p = new URLSearchParams();
    for (const key of PARAMS) if (next[key]) p.set(key, next[key]);
    const text = p.toString();
    return '#/obrasci' + (text ? '?' + text : '');
  }

  function valid(data) {
    return !!data && data.version === 1 && Array.isArray(data.patterns) && Array.isArray(data.entities)
      && Array.isArray(data.cases) && Array.isArray(data.sources);
  }

  function indexes(data) {
    const entityAt = new Map(data.entities.map(([id], i) => [id, i]));
    const caseAt = new Map(data.cases.map(([id], i) => [id, i]));
    return { entityAt, caseAt };
  }

  function rank(a, b) {
    return LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)
      || b.evidence.length - a.evidence.length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  }

  // Patterns for a filter; an unknown actor or case gives an empty list, never everything.
  function filter(data, p = {}) {
    if (!valid(data)) return [];
    const { entityAt, caseAt } = indexes(data);
    const actor = p.akter ? entityAt.get(p.akter) : -1;
    const kase = p.predmet ? caseAt.get(p.predmet) : -1;
    if (actor === undefined || kase === undefined) return [];
    return data.patterns.filter(item =>
      (!p.vrsta || item.kind === p.vrsta) && (!p.nivo || item.level === p.nivo)
      && (actor < 0 || item.entities.includes(actor))
      && (kase < 0 || item.cases.includes(kase) || item.evidence.some(row => row[1] === kase))
    ).sort(rank);
  }

  function counts(data, list) {
    const out = {};
    for (const [kind] of data.kinds || []) out[kind] = { high: 0, medium: 0, low: 0, total: 0 };
    for (const item of list) {
      const row = out[item.kind];
      if (!row) continue;
      row[item.level] += 1;
      row.total += 1;
    }
    return out;
  }

  const plural = n => (n % 10 === 1 && n % 100 !== 11 ? 'образац' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'обрасца' : 'образаца');
  const label = (pairs, key) => (pairs || []).find(([k]) => k === key)?.[1] || key;

  function entityLink(data, i, ctx) {
    const [id, name, type] = data.entities[i] || [];
    if (!id) return '';
    const href = ctx?.entityHref?.(id, type);
    return href ? `<a href="${esc(href)}">${esc(name)}</a>` : esc(name);
  }

  function caseLink(data, i, ctx) {
    const [id, title] = data.cases[i] || [];
    if (!id) return '';
    const href = ctx?.caseHref?.(id) || '#/slucaj/' + encodeURIComponent(id);
    return `<a href="${esc(href)}">${esc(title)}</a>`;
  }

  function sourceLinks(data, refs) {
    return refs.map(i => {
      const [title, publisher, url] = data.sources[i] || [];
      const href = safeHref(url);
      if (!href) return '';
      return `<a class="pattern-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer nofollow">${esc(publisher || 'извор')}: ${esc(title)}</a>`;
    }).filter(Boolean).join('');
  }

  function evidenceRow(data, row, ctx) {
    const [day, caseIndex, eventIndex, text, refs] = row;
    const kase = caseIndex >= 0 ? caseLink(data, caseIndex, ctx) : '';
    const eventText = caseIndex >= 0 && eventIndex >= 0 ? ctx?.eventText?.(data.cases[caseIndex][0], eventIndex) : '';
    return `<li class="pattern-evidence-row"><div class="pattern-evidence-meta">${day ? `<time datetime="${esc(day)}">${esc(day)}</time>` : '<span>без датума</span>'}${kase ? ' · ' + kase : ''}</div>
      <p class="pattern-evidence-text">${esc(text)}${eventText ? `: <q>${esc(String(eventText).slice(0, 260))}${String(eventText).length > 260 ? '…' : ''}</q>` : ''}</p>
      <div class="pattern-sources">${sourceLinks(data, refs) || '<span class="pattern-missing">Јавни линк за овај ред није доступан.</span>'}</div></li>`;
  }

  function card(data, item, ctx, open = false) {
    const kind = label(data.kinds, item.kind), level = label(data.levels, item.level);
    const actors = item.entities.map(i => entityLink(data, i, ctx)).filter(Boolean).join(', ');
    const cases = item.cases.slice(0, 6).map(i => caseLink(data, i, ctx)).filter(Boolean).join(', ');
    return `<article class="pattern-card pattern-${esc(item.level)}" id="${esc(item.id)}" data-pattern-kind="${esc(item.kind)}">
      <header class="pattern-head"><span class="pattern-kind">${esc(kind)}</span><span class="pattern-level" title="Ниво поузданости обрасца">поузданост: ${esc(level)}</span></header>
      <p class="pattern-text">${esc(item.text)}</p>
      ${actors ? `<p class="pattern-meta">Актери: ${actors}</p>` : ''}${cases ? `<p class="pattern-meta">Предмети: ${cases}${item.cases.length > 6 ? ` и још ${item.cases.length - 6}` : ''}</p>` : ''}
      <details class="pattern-details"${open ? ' open' : ''}><summary>Докази (${item.evidence.length}) и зашто ова поузданост</summary>
        <ul class="pattern-why">${item.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
        <ol class="pattern-evidence">${item.evidence.map(row => evidenceRow(data, row, ctx)).join('')}</ol>
      </details>
      <p class="pattern-caution">${esc(data.caution)}</p>
    </article>`;
  }

  function ensureCss() {
    if (typeof document === 'undefined' || document.querySelector('link[data-patterns-css]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = 'patterns-view.css'; link.dataset.patternsCss = '1';
    document.head.appendChild(link);
  }

  function chip(text, href, active) {
    return `<a class="pattern-chip${active ? ' is-active' : ''}" href="${esc(href)}"${active ? ' aria-current="true"' : ''}>${esc(text)}</a>`;
  }

  function page(data, p = {}, ctx = {}) {
    ensureCss();
    if (!valid(data)) return '<p role="status">Обрасци нису део овог издања.</p>';
    const list = filter(data, p);
    const focus = list.findIndex(item => item.id === p.obrazac);
    if (focus > 0) list.unshift(...list.splice(focus, 1));
    const all = counts(data, data.patterns);
    const { entityAt, caseAt } = indexes(data);
    const scope = [];
    if (p.akter) scope.push(entityAt.has(p.akter) ? 'актер: ' + data.entities[entityAt.get(p.akter)][1] : 'тражени актер нема образац у овом издању');
    if (p.predmet) scope.push(caseAt.has(p.predmet) ? 'предмет: ' + data.cases[caseAt.get(p.predmet)][1] : 'тражени предмет нема образац у овом издању');
    const base = { ...p, obrazac: '' };
    const kinds = [chip('Све врсте', query({ ...base, vrsta: '' }), !p.vrsta),
      ...data.kinds.map(([k, name]) => chip(`${name} (${all[k]?.total || 0})`, query({ ...base, vrsta: k }), p.vrsta === k))].join('');
    const levels = [chip('Сви нивои', query({ ...base, nivo: '' }), !p.nivo),
      ...data.levels.map(([l, name]) => chip(name, query({ ...base, nivo: l }), p.nivo === l))].join('');
    const table = `<table class="pattern-counts"><caption>Обрасци по врсти и поузданости, цело издање</caption><thead><tr><th scope="col">Врста</th>${data.levels.map(([, name]) => `<th scope="col">${esc(name)}</th>`).join('')}<th scope="col">укупно</th></tr></thead><tbody>${data.kinds.map(([k, name]) => `<tr><th scope="row"><a href="${esc(query({ vrsta: k }))}">${esc(name)}</a></th>${LEVEL_ORDER.map(l => `<td>${all[k]?.[l] || 0}</td>`).join('')}<td>${all[k]?.total || 0}</td></tr>`).join('')}</tbody></table>`;
    const rules = data.kinds.map(([k, name]) => {
      const r = data.rules?.[k];
      return r ? `<li><strong>${esc(name)}.</strong> ${LEVEL_ORDER.map(l => `${esc(label(data.levels, l))}: ${esc(r[l])}`).join('; ')}.</li>` : '';
    }).join('');
    return `<section class="patterns-view" data-patterns-view>
      <p class="pattern-intro">${esc(data.note)} Сваки образац има реченицу о томе шта подаци показују, доказе са линковима ка јавним изворима и ниво поузданости по правилима испод.</p>
      <p class="pattern-caution pattern-caution-lead">${esc(data.caution)}</p>
      ${table}
      <nav class="pattern-filters" aria-label="Филтер образаца"><div>${kinds}</div><div>${levels}</div></nav>
      ${scope.length ? `<p class="pattern-scope" role="status">Приказ ограничен на ${esc(scope.join(', '))}. <a href="${esc(query({ vrsta: p.vrsta, nivo: p.nivo }))}">Прикажи све обрасце</a></p>` : ''}
      <p class="pattern-count" role="status" aria-live="polite">${list.length} ${plural(list.length)}${data.asOf ? ` · стање података ${esc(data.asOf)}` : ''}</p>
      <div class="pattern-list">${list.map(item => card(data, item, ctx, item.id === p.obrazac)).join('') || '<p class="pattern-empty">Нема образаца за овај избор. То не значи да у стварности нема ничег вредног провере.</p>'}</div>
      <details class="pattern-rules"><summary>Како се рачуна поузданост</summary><ul>${rules}</ul><p>${esc(data.rules?.namesakes || '')}</p></details>
    </section>`;
  }

  // A small block for a profile or a case page: the strongest few, with a link to the full list.
  function section(data, { akter = '', predmet = '' } = {}, ctx = {}, limit = 3) {
    if (!valid(data) || (!akter && !predmet) || (akter && !ID.test(akter)) || (predmet && !ID.test(predmet))) return '';
    const list = filter(data, { akter, predmet });
    if (!list.length) return '';
    // On a case page, patterns about this case alone come before patterns that span many cases.
    if (predmet) list.sort((a, b) => (a.cases.length > 1) - (b.cases.length > 1) || rank(a, b));
    ensureCss();
    const more = query(akter ? { akter } : { predmet });
    return `<section class="patterns-panel" aria-label="Обрасци у подацима" data-patterns-panel>
      <h2>Обрасци у подацима</h2>
      <p class="pattern-intro">Аутоматски израчунати сигнали из јавног графа. Сваки има доказе и ниво поузданости.</p>
      ${list.slice(0, limit).map(item => `<div class="pattern-mini pattern-${esc(item.level)}"><span class="pattern-kind">${esc(label(data.kinds, item.kind))} · поузданост: ${esc(label(data.levels, item.level))}</span><p>${esc(item.text)}</p><a href="${esc(query({ ...(akter ? { akter } : { predmet }), obrazac: item.id }))}" data-pattern-link="${esc(item.id)}">Докази</a></div>`).join('')}
      <p class="pattern-caution">${esc(data.caution)}</p>
      <a class="pattern-all" href="${esc(more)}">${list.length > limit ? `Сви обрасци (${list.length})` : 'Отвори у прегледу образаца'} →</a>
    </section>`;
  }

  return { params, query, filter, counts, page, section, card, esc };
});
