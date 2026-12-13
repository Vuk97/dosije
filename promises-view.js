/* Најаве и рокови: dated public announcements by public officials and bodies,
   their deadlines and the outcome known so far.
   Data: promises-data.js (window.DOSIJE_PROMISES) from scripts/build_promises.py,
   which validates research/promises.json. Rules and statuses: docs/rokovi.md.
   Texts are paraphrases with attribution; every entry links to its public sources.
   A status describes an announcement and its deadline, never a person's guilt. */
(function (global) {
  'use strict';
  const ORDER = ['nije-ispunjeno', 'delimicno', 'ispunjeno', 'u-roku', 'nepoznato'];
  const STATUS_TEXT = {
    'ispunjeno': 'Датирани извор показује да је најављено урађено.',
    'delimicno': 'Урађен је део најављеног или је урађено касније или у мањем обиму.',
    'nije-ispunjeno': 'Рок је прошао, а датирани извор показује да најављено тада није било урађено.',
    'u-roku': 'Рок још није истекао.',
    'nepoznato': 'Рок је прошао, а у прегледаним изворима нема датираног податка о исходу.',
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
  const idPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const data = () => {
    const payload = global.DOSIJE_PROMISES;
    return payload && payload.version === 1 && Array.isArray(payload.entries) && payload.statuses ? payload : null;
  };
  function ensureStyle() {
    const doc = global.document;
    if (!doc?.head || doc.querySelector?.('link[data-promises-style]')) return;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'promises.css';
    link.setAttribute('data-promises-style', '1');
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
  const MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  function serbianDate(value) {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(value || ''));
    if (!m) return esc(value || 'датум није наведен');
    if (m[3]) return `${Number(m[3])}. ${Number(m[2])}. ${m[1]}.`;
    if (m[2]) return `${MONTHS[Number(m[2]) - 1] || m[2]} ${m[1]}.`;
    return `${m[1]}.`;
  }
  const slug = (payload, label) => payload.statuses?.[label] || 'nepoznato';
  const labelOf = (payload, code) => Object.keys(payload.statuses || {}).find(label => payload.statuses[label] === code) || code;
  function actorName(payload, id) {
    return payload.actors?.[id]?.name || id;
  }
  function actorLink(payload, id, context) {
    const href = context?.entityHref?.(id);
    const name = esc(actorName(payload, id));
    return href ? `<a href="${esc(href)}">${name}</a>` : name;
  }
  function link(ref, extra = '') {
    const href = safeUrl(ref?.url);
    if (!href) return '';
    const label = [ref.outlet, ref.title].filter(Boolean).join(': ') || new URL(href).hostname;
    const date = ref.publishedAt || ref.date;
    return `<a class="promise-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}${date ? ` · ${serbianDate(date)}` : ''}${extra} ↗</a>`;
  }
  function card(entry, payload, context, focus) {
    const code = slug(payload, entry.status);
    const actors = [entry.actor, ...(Array.isArray(entry.coActors) ? entry.coActors : [])];
    const caseHref = entry.relatedCase && idPattern.test(entry.relatedCase) ? context?.caseHref?.(entry.relatedCase) : '';
    const evidence = (Array.isArray(entry.outcomeEvidence) ? entry.outcomeEvidence : [])
      .map(row => `<li><span class="promise-evidence-kind">${esc(row.kind)}</span>${link(row)}${row.note ? `<span class="promise-evidence-note">${esc(row.note)}</span>` : ''}</li>`).join('');
    const sources = (Array.isArray(entry.sources) ? entry.sources : []).map(row => `<li>${link(row)}</li>`).join('');
    return `<article class="promise${focus === entry.id ? ' focused' : ''}" id="najava-${esc(entry.id)}"${focus === entry.id ? ' tabindex="-1" aria-current="true"' : ''} data-promise-id="${esc(entry.id)}" data-promise-status="${esc(code)}">`
      + `<header class="promise-head"><span class="promise-status" data-status="${esc(code)}">${esc(entry.status)}</span>`
      + `<span class="promise-project">${esc(entry.project)}</span>`
      + `<span class="promise-actor">${actors.map(id => actorLink(payload, id, context)).join(', ')}</span></header>`
      + `<h3 class="promise-outcome-promised">${esc(entry.promisedOutcome)}</h3>`
      + `<dl class="promise-facts"><dt>Најава</dt><dd>${serbianDate(entry.announcedOn)}${entry.announcedOnNote ? ` <small>(${esc(entry.announcedOnNote)})</small>` : ''}</dd>`
      + `<dt>Рок</dt><dd>${esc(entry.deadlineLabel)}</dd>`
      + (caseHref ? `<dt>Предмет</dt><dd><a href="${esc(caseHref)}">${esc(context?.caseTitle?.(entry.relatedCase) || entry.relatedCase)}</a></dd>` : '')
      + `</dl>`
      + `<p class="promise-announcement"><span class="promise-label">Шта је најављено</span>${esc(entry.announcement)}</p>`
      + `<p class="promise-result"><span class="promise-label">Исход до ${serbianDate(entry.asOf)}</span>${esc(entry.outcome)}</p>`
      + (evidence ? `<div class="promise-refs"><span class="promise-label">Извори за исход</span><ul>${evidence}</ul></div>` : '')
      + `<div class="promise-refs"><span class="promise-label">Извори за најаву</span><ul>${sources}</ul></div>`
      + `</article>`;
  }
  function params(hash) {
    const p = new URLSearchParams(String(hash || '').split('?')[1] || '');
    const payload = data();
    const status = p.get('status') || '';
    const actor = p.get('akter') || '';
    const project = p.get('projekat') || '';
    const focus = p.get('najava') || '';
    return {
      focus: payload && payload.entries.some(e => e.id === focus) ? focus : '',
      status: ORDER.includes(status) ? status : '',
      actor: payload && Object.hasOwn(payload.actors || {}, actor) ? actor : '',
      project: payload && payload.entries.some(e => e.project === project) ? project : '',
    };
  }
  function href(next) {
    const p = new URLSearchParams();
    if (next.status) p.set('status', next.status);
    if (next.actor) p.set('akter', next.actor);
    if (next.project) p.set('projekat', next.project);
    if (next.focus) p.set('najava', next.focus);
    const query = p.toString();
    return '#/rokovi' + (query ? '?' + query : '');
  }
  function chip(label, count, target, active) {
    return `<a class="promise-chip${active ? ' active' : ''}" href="${esc(href({...target, focus: ''}))}"${active ? ' aria-current="true"' : ''}>${esc(label)} <b>${count}</b></a>`;
  }
  const matches = (entry, scope, skip) => (skip === 'status' || !scope.status || entry.__code === scope.status)
    && (skip === 'actor' || !scope.actor || entry.actor === scope.actor || (entry.coActors || []).includes(scope.actor))
    && (skip === 'project' || !scope.project || entry.project === scope.project);
  function tally(rows, key) {
    const out = new Map();
    for (const row of rows) for (const value of [].concat(key(row))) out.set(value, (out.get(value) || 0) + 1);
    return out;
  }
  function renderIndex(hash, context) {
    const payload = data();
    if (!payload) return '<p role="status">Најаве и рокови нису део овог издања.</p>';
    ensureStyle();
    const scope = params(hash);
    const all = payload.entries.map(e => Object.assign(Object.create(null), e, {__code: slug(payload, e.status)}));
    const shown = all.filter(e => matches(e, scope));
    const byStatus = tally(all.filter(e => matches(e, scope, 'status')), e => e.__code);
    const byActor = tally(all.filter(e => matches(e, scope, 'actor')), e => [e.actor, ...(e.coActors || [])]);
    const byProject = tally(all.filter(e => matches(e, scope, 'project')), e => e.project);
    const statusChips = [chip('Сви статуси', all.filter(e => matches(e, scope, 'status')).length, {...scope, status: ''}, !scope.status)]
      .concat(ORDER.map(code => chip(labelOf(payload, code), byStatus.get(code) || 0, {...scope, status: code}, scope.status === code)));
    const actorOptions = [...byActor.entries()].sort((a, b) => b[1] - a[1] || actorName(payload, a[0]).localeCompare(actorName(payload, b[0]), 'sr'));
    const actorChips = [chip('Сви актери', all.filter(e => matches(e, scope, 'actor')).length, {...scope, actor: ''}, !scope.actor)]
      .concat(actorOptions.map(([id, n]) => chip(actorName(payload, id), n, {...scope, actor: id}, scope.actor === id)));
    const projectChips = [chip('Сви пројекти', all.filter(e => matches(e, scope, 'project')).length, {...scope, project: ''}, !scope.project)]
      .concat([...byProject.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'sr')).map(([name, n]) => chip(name, n, {...scope, project: name}, scope.project === name)));
    const legend = ORDER.map(code => `<dt><span class="promise-status" data-status="${code}">${esc(labelOf(payload, code))}</span></dt><dd>${esc(STATUS_TEXT[code])}</dd>`).join('');
    return `<section class="promises-index" aria-label="Најаве и рокови">`
      + `<p class="promise-caution">Овде су датиране јавне најаве функционера и јавних тела о проверљивим исходима (завршетак пројекта до рока, усвајање закона, исплата, резултат истраге), упоређене са оним што су јавни извори касније забележили. Текстови су препричани и приписани извору; статус описује најаву и рок, не утврђује ничију кривицу ни намеру. ${esc(payload.corpusNote || '')} Стање: ${serbianDate(payload.asOf)}</p>`
      + `<nav class="promise-filters" aria-label="Филтер по статусу"><span class="promise-label">Статус</span>${statusChips.join('')}</nav>`
      + `<nav class="promise-filters" aria-label="Филтер по пројекту"><span class="promise-label">Пројекат</span>${projectChips.join('')}</nav>`
      + `<details class="promise-filters-more"${scope.actor ? ' open' : ''}><summary>Актер${scope.actor ? `: ${esc(actorName(payload, scope.actor))}` : ''}</summary><nav class="promise-filters" aria-label="Филтер по актеру">${actorChips.join('')}</nav></details>`
      + `<p class="promise-count" role="status">Приказано ${shown.length} од ${all.length} најава.</p>`
      + (shown.length ? `<div class="promise-list">${shown.map(e => card(e, payload, context, scope.focus)).join('')}</div>` : '<p class="promise-empty">Нема најава за овај избор.</p>')
      + `<details class="promise-rules"><summary>Шта значе статуси</summary><dl>${legend}</dl><p>Правила уноса и провере: docs/rokovi.md у репозиторијуму пројекта.</p></details>`
      + `</section>`;
  }
  function block(rows, payload, context, title, more) {
    if (!rows.length) return '';
    ensureStyle();
    const counts = tally(rows, e => slug(payload, e.status));
    const summary = ORDER.filter(code => counts.get(code)).map(code => `<span class="promise-status" data-status="${code}">${esc(labelOf(payload, code))} · ${counts.get(code)}</span>`).join('');
    const items = rows.map(e => `<li data-promise-status="${esc(slug(payload, e.status))}"><span class="promise-status" data-status="${esc(slug(payload, e.status))}">${esc(e.status)}</span> `
      + `<a href="${esc(href({project: e.project, focus: e.id}))}">${esc(e.promisedOutcome)}</a>`
      + ` <small>рок: ${esc(e.deadlineLabel)}</small></li>`).join('');
    return `<section class="promises-block" aria-label="${esc(title)}"><header><div class="promise-label">НАЈАВЕ И РОКОВИ</div><h2>${esc(title)}</h2><div class="promise-summary">${summary}</div></header>`
      + `<ul class="promise-mini">${items}</ul><p class="promise-foot"><a href="${esc(more)}">Све најаве →</a></p></section>`;
  }
  function renderActor(id, context) {
    const payload = data();
    if (!payload || !idPattern.test(String(id || ''))) return '';
    const rows = payload.entries.filter(e => e.actor === id || (e.coActors || []).includes(id));
    return block(rows, payload, context, 'Јавне најаве са роком и њихов исход', href({actor: id}));
  }
  function renderCase(caseId, context) {
    const payload = data();
    if (!payload || !idPattern.test(String(caseId || ''))) return '';
    const rows = payload.entries.filter(e => e.relatedCase === caseId);
    return block(rows, payload, context, 'Најаве у вези са овим предметом', '#/rokovi');
  }
  function counts() {
    const payload = data();
    if (!payload) return null;
    return {entries: payload.entries.length, byStatus: Object.fromEntries(ORDER.map(code => [code, payload.entries.filter(e => slug(payload, e.status) === code).length]))};
  }
  global.DOSIJE_PROMISES_VIEW = {renderIndex, renderActor, renderCase, params, counts};
})(typeof window === 'undefined' ? globalThis : window);
