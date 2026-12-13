/* Закључци из доказа: rule-derived findings per case, computed at build time.
   Data: conclusions-data.js (window.DOSIJE_CONCLUSIONS) from scripts/build_conclusions.py.
   Rules and confidence levels: docs/zakljucci.md. A finding counts and dates the
   records in the base; it never states guilt, and absence of a record is not
   inactivity. Every finding links to the exact case events and sources. */
(function (global) {
  'use strict';
  const LEVELS = ['visoka', 'srednja', 'niska'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
  const caseIdPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const data = () => {
    const payload = global.DOSIJE_CONCLUSIONS;
    return payload && payload.version === 1 && payload.cases && typeof payload.cases === 'object' ? payload : null;
  };
  function ensureStyle() {
    const doc = global.document;
    if (!doc?.head || doc.querySelector?.('link[data-conclusions-style]')) return;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'conclusions.css';
    link.setAttribute('data-conclusions-style', '1');
    doc.head.append(link);
  }
  function safeUrl(value) {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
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
  function sourceLink(id, payload) {
    const source = payload.sources?.[id];
    const href = safeUrl(source?.url);
    if (!href) return '';
    const label = [source.publisher, source.title].filter(Boolean).join(': ') || new URL(href).hostname;
    return `<a class="conclusion-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  }
  function evidenceLinks(caseId, finding, payload) {
    const events = (finding.evidence || []).filter(row => Number.isSafeInteger(row?.event) && row.event >= 0);
    const eventLinks = events.map(row => `<a class="conclusion-event" href="#/slucaj/${encodeURIComponent(caseId)}?dogadjaj=${row.event}">Запис ${row.event + 1} · ${serbianDate(row.date)}</a>`);
    const sources = (finding.sourceIds || []).map(id => sourceLink(id, payload)).filter(Boolean);
    const shown = sources.slice(0, 4);
    const more = sources.length > shown.length ? `<details><summary>Још извора (${sources.length - shown.length})</summary>${sources.slice(4).join('')}</details>` : '';
    return `<div class="conclusion-evidence">${eventLinks.length ? `<span class="conclusion-label">Записи:</span>${eventLinks.join('')}` : ''}`
      + `${shown.length ? `<span class="conclusion-label">Извори:</span>${shown.join('')}${more}` : ''}</div>`;
  }
  function item(caseId, finding, payload) {
    const kind = payload.kinds?.[finding.kind] || finding.kind;
    const level = LEVELS.includes(finding.confidence) ? finding.confidence : 'niska';
    return `<li class="conclusion" data-conclusion-kind="${esc(finding.kind)}" data-conclusion-confidence="${esc(level)}">`
      + `<div class="conclusion-meta"><span class="conclusion-kind">${esc(kind)}</span>`
      + `<span class="conclusion-confidence" data-level="${esc(level)}">Поузданост: ${esc(payload.confidence?.[level] || level)}</span></div>`
      + `<p>${esc(finding.text)}</p>${evidenceLinks(caseId, finding, payload)}</li>`;
  }
  function renderCase(caseId) {
    const payload = data();
    if (!payload || !caseIdPattern.test(String(caseId || '')) || !Object.hasOwn(payload.cases, caseId)) return '';
    const findings = payload.cases[caseId]?.findings;
    if (!Array.isArray(findings) || !findings.length) return '';
    ensureStyle();
    return `<section class="case-conclusions" aria-label="Закључци из доказа" data-conclusions-case="${esc(caseId)}">`
      + `<header><div class="conclusion-eyebrow">ЗАКЉУЧЦИ ИЗ ДОКАЗА</div><h2>Шта следи из датираних записа и извора</h2>`
      + `<p>Сваки закључак израчунава правило из записа овог предмета у бази и води до тачних записа и извора. Закључак не утврђује кривицу ни одговорност. Одсуство записа значи само да запис није унет у базу и не говори о раду институција. Пресек базе: ${serbianDate(payload.asOf)}</p></header>`
      + `<ol class="conclusion-list">${findings.map(f => item(caseId, f, payload)).join('')}</ol>`
      + `<p class="conclusion-foot"><a href="#/zakljucci">Сви закључци у бази →</a></p></section>`;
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
    return '#/zakljucci' + (query ? '?' + query : '');
  }
  function chip(label, count, target, active) {
    return `<a class="conclusion-chip${active ? ' active' : ''}" href="${esc(href(target))}"${active ? ' aria-current="true"' : ''}>${esc(label)} <b>${count}</b></a>`;
  }
  const RULES = [
    ['Процесно стање', 'Последњи институционални корак: прегледани корак из уредничке провере (висока), иначе последњи запис означен као поступање институције са пуним датумом (средња), или са непотпуним датумом без рачунања дана (ниска). Исход из поља исхода предмета.'],
    ['Трајање између корака', 'Размак у данима између првих записа пријаве, хапшења, истраге, оптужнице и судске одлуке. Рачуна се само између пуних датума, само у процесном редоследу и само кад ниједан ранији запис исте врсте нема непотпун датум.'],
    ['Отворено питање', 'Белешка о непознатом из предмета и да ли у бази постоји запис датиран после датума стања предмета.'],
    ['Функција у време догађаја', 'Проверене везе јавних функција чији уписани период обухвата датум догађаја, само за уређене особе које су учесници или су на функцији у институцији учесници.'],
    ['Ослонац на изворе', 'Број различитих издавача и извора иза хронологије; предмет са једним издавачем означава се као ослоњен на један извор.'],
    ['Оспоравање у предмету', 'Одговор или демант уписан у предмет и записи означени као навод.'],
    ['Поређење са сличним предметима', 'Међу предметима са документованом истрагом или хапшењем: колико има документован даљи корак и правоснажан исход.'],
  ];
  function renderIndex(hash) {
    const payload = data();
    if (!payload) return '<p role="status">Закључци нису део овог издања.</p>';
    ensureStyle();
    const scope = params(hash);
    const all = Object.entries(payload.cases).filter(([id]) => caseIdPattern.test(id))
      .flatMap(([id, record]) => (record.findings || []).map(f => ({id, title: record.title, f})));
    const byKind = {}, byLevel = {};
    for (const row of all) {
      if (!scope.level || row.f.confidence === scope.level) byKind[row.f.kind] = (byKind[row.f.kind] || 0) + 1;
      if (!scope.kind || row.f.kind === scope.kind) byLevel[row.f.confidence] = (byLevel[row.f.confidence] || 0) + 1;
    }
    const shown = all.filter(row => (!scope.kind || row.f.kind === scope.kind) && (!scope.level || row.f.confidence === scope.level));
    const groups = new Map();
    for (const row of shown) {
      if (!groups.has(row.id)) groups.set(row.id, {title: row.title, findings: []});
      groups.get(row.id).findings.push(row.f);
    }
    const kindTotal = Object.values(byKind).reduce((a, b) => a + b, 0);
    const levelTotal = Object.values(byLevel).reduce((a, b) => a + b, 0);
    const kindChips = [chip('Све врсте', kindTotal, {...scope, kind: ''}, !scope.kind)]
      .concat(Object.entries(payload.kinds || {}).map(([key, label]) => chip(label, byKind[key] || 0, {...scope, kind: key}, scope.kind === key)));
    const levelChips = [chip('Свака поузданост', levelTotal, {...scope, level: ''}, !scope.level)]
      .concat(LEVELS.map(level => chip(payload.confidence?.[level] || level, byLevel[level] || 0, {...scope, level}, scope.level === level)));
    const cases = [...groups.entries()].map(([id, group]) => `<article class="conclusion-case" data-conclusions-case="${esc(id)}"><h3><a href="#/slucaj/${encodeURIComponent(id)}">${esc(group.title)}</a></h3><ol class="conclusion-list">${group.findings.map(f => item(id, f, payload)).join('')}</ol></article>`).join('');
    return `<section class="conclusions-index" aria-label="Закључци из доказа у свим предметима">`
      + `<p class="conclusion-caution">Закључке рачунају документована правила из датираних и изворно поткрепљених записа у бази. Закључак није утврђење кривице ни одговорности. Одсуство записа значи само да запис није унет у базу и не говори о раду институција. Пресек базе: ${serbianDate(payload.asOf)}</p>`
      + `<nav class="conclusion-filters" aria-label="Филтер по врсти"><span class="conclusion-label">Врста</span>${kindChips.join('')}</nav>`
      + `<nav class="conclusion-filters" aria-label="Филтер по поузданости"><span class="conclusion-label">Поузданост</span>${levelChips.join('')}</nav>`
      + `<p class="conclusion-count" role="status">Приказано ${shown.length} закључака у ${groups.size} предмета.</p>`
      + (cases || '<p class="conclusion-empty">Нема закључака за овај избор.</p>')
      + `<details class="conclusion-rules"><summary>Како настају закључци и поузданост</summary><dl>${RULES.map(([term, text]) => `<dt>${esc(term)}</dt><dd>${esc(text)}</dd>`).join('')}</dl>`
      + `<p>Поузданост: висока када закључак почива на уредничкој провери или на пребројавању записа у бази; средња када је корак препознат из текста записа са пуним датумом; ниска када датум није потпун, када је потребна уредничка провера или када се пореде различити предмети.</p></details>`
      + `</section>`;
  }
  function counts() {
    const payload = data();
    if (!payload) return null;
    const rows = Object.values(payload.cases).flatMap(record => record.findings || []);
    return {cases: Object.keys(payload.cases).length, findings: rows.length};
  }
  global.DOSIJE_CONCLUSIONS_VIEW = {renderCase, renderIndex, params, counts};
})(typeof window === 'undefined' ? globalThis : window);
