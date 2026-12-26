/* Live case timeline: one time axis for "what happened and where did it stop" (Dosije 4, task 6).
   Data: slucaj-hronologija/<caseId>.json from scripts/build_case_timeline.py. A media signal is
   shown as a signal from the media, never as an event or a fact. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_CASE_TIMELINE_VIEW = api;
})(globalThis, () => {
  'use strict';
  const KIND = {
    documented: ['Догађај по извору', 'Догађај који бележи наведени извор.'],
    institutional: ['Корак органа', 'Прегледан корак суда, тужилаштва или другог органа.'],
    'media-signal': ['Сигнал из медија', 'Чланак који предмет наводи. Није догађај ни утврђена чињеница.'],
  };
  const KINDS = Object.keys(KIND);
  const RECENT = 10;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const safeUrl = value => {
    try { const url = new URL(String(value)); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  const date = (value, precision = 'day') => {
    const text = String(value || '');
    if (!text) return 'датум није наведен';
    return precision === 'year' ? text.slice(0, 4) : precision === 'month' ? text.slice(0, 7) : text.slice(0, 10);
  };
  const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many; };

  function valid(doc) {
    return !!doc && typeof doc === 'object' && doc.version === 1 && typeof doc.case === 'string' && Array.isArray(doc.points)
      && doc.points.every(p => p && KINDS.includes(p.kind) && typeof p.date === 'string' && typeof p.label === 'string'
        && (p.kind === 'media-signal') === (p.level === 'SIGNAL'))
      && (doc.lastStep === null || (doc.lastStep && doc.lastStep.level !== 'SIGNAL' && typeof doc.lastStep.date === 'string'));
  }

  function point(p) {
    const url = safeUrl(p.sourceUrl);
    const source = url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(p.sourceName || 'Извор')} ↗</a>` : esc(p.sourceName || '');
    const scheduled = (p.eventKinds || []).includes('scheduled') ? ' · <em>најава</em>' : '';
    return `<li class="clt-point clt-${esc(p.kind)}" data-kind="${esc(p.kind)}"><span class="clt-dot" aria-hidden="true"></span>` +
      `<div><small><time datetime="${esc(p.date)}">${esc(date(p.date, p.datePrecision))}</time> · <b>${esc(KIND[p.kind][0])}</b>${scheduled}</small>` +
      `<p>${esc(p.label)}</p><small class="clt-source">${source}</small></div></li>`;
  }

  function render(doc) {
    if (!valid(doc)) return error();
    const counts = Object.fromEntries(KINDS.map(k => [k, doc.points.filter(p => p.kind === k).length]));
    const step = doc.lastStep;
    const stepUrl = step && safeUrl(step.sourceUrl);
    // The summary deliberately has no separate publisher field. Resolve it
    // only from the unique existing point with the exact complete step tuple.
    const stepMatches = stepUrl && step.level === 'FACT'
      ? doc.points.filter(p => ['date', 'label', 'level', 'sourceUrl'].every(k => p[k] === step[k])) : [];
    const stepPoint = stepMatches.length === 1 ? stepMatches[0] : null;
    const stepName = stepPoint && stepPoint.datePrecision === 'day' && Array.isArray(stepPoint.eventKinds)
      && !stepPoint.eventKinds.includes('scheduled')
      && (stepPoint.kind === 'institutional' || (stepPoint.kind === 'documented' && stepPoint.eventKinds.includes('institution')))
      && typeof stepPoint.sourceName === 'string' && stepPoint.sourceName.trim() && stepPoint.sourceName !== 'Извор'
      ? stepPoint.sourceName : '';
    const stepSource = stepName ? `извор: <span translate="no" data-exact-source-id>${esc(stepName)}</span> ↗` : 'извор ↗';
    const head = step
      ? `<p class="clt-last"><b>Последњи познати корак органа:</b> ${esc(date(step.date))}, ${esc(step.label)}${stepUrl ? `, <a href="${esc(stepUrl)}" target="_blank" rel="noopener noreferrer">${stepSource}</a>` : ''}.</p>` +
        (Number.isInteger(doc.daysSinceLastStep) ? `<p class="clt-days"><strong>${esc(doc.daysSinceLastStep)}</strong> ${plural(doc.daysSinceLastStep, 'дан', 'дана', 'дана')} без помака у записима, до ${esc(date(doc.asOf))}</p>` : '')
      : '<p class="clt-last">Нема забележеног корака органа.</p>';
    const filters = KINDS.filter(k => counts[k]).map(k =>
      `<label><input type="checkbox" data-clt-kind="${esc(k)}" checked> ${esc(KIND[k][0])} (${counts[k]})</label>`).join('');
    const legend = KINDS.filter(k => counts[k]).map(k => `<li class="clt-${esc(k)}"><span class="clt-dot" aria-hidden="true"></span><b>${esc(KIND[k][0])}:</b> ${esc(KIND[k][1])}</li>`).join('');
    const points = doc.points.map(point);
    const older = points.length > RECENT ? points.slice(0, points.length - RECENT) : [];
    const recent = points.slice(older.length);
    const axis = doc.points.length
      ? (older.length ? `<details class="clt-older"><summary>Старије тачке (${older.length})</summary><ol class="clt-axis">${older.join('')}</ol></details>` : '') +
        `<ol class="clt-axis">${recent.join('')}</ol>`
      : '<p>Предмет још нема датираних тачака.</p>';
    const undated = doc.undatedCount ? `<p class="clt-note">${esc(doc.undatedCount)} ${plural(doc.undatedCount, 'запис нема', 'записа немају', 'записа немају')} поуздан датум, па ${doc.undatedCount === 1 ? 'није' : 'нису'} на оси.</p>` : '';
    return `<section class="case-live-timeline" aria-labelledby="clt-title"><h2 id="clt-title">Шта се десило и где је стало</h2>${head}` +
      '<p class="clt-note">Дани без помака рачунају се од последњег корака који извори у Досијеу бележе. То није доказ да органи нису поступали.</p>' +
      `<ul class="clt-legend">${legend}</ul>` +
      (filters ? `<fieldset class="clt-filter"><legend>Прикажи на оси</legend>${filters}</fieldset>` : '') +
      `<div class="clt-body">${axis}</div>${doc.points.length ? '<p class="clt-note clt-filter-empty" role="status" hidden>Нема датираних тачака за изабране врсте.</p>' : ''}${undated}</section>`;
  }

  function error() {
    return '<section class="case-live-timeline" aria-labelledby="clt-title"><h2 id="clt-title">Шта се десило и где је стало</h2>' +
      '<p class="clt-error" role="status">Хронологију овог предмета није било могуће учитати. Остали делови предмета су доступни.</p></section>';
  }

  function bindFilter(section) {
    const boxes = [...section.querySelectorAll('[data-clt-kind]')];
    const update = () => {
      const kinds = new Set(boxes.filter(box => box.checked).map(box => box.dataset.cltKind));
      let visible = 0;
      section.querySelectorAll('.clt-point').forEach(li => {
        li.hidden = !kinds.has(li.dataset.kind);
        if (!li.hidden) visible++;
      });
      const older = section.querySelector('.clt-older');
      if (older) {
        const count = [...older.querySelectorAll('.clt-point')].filter(li => !li.hidden).length;
        older.hidden = count === 0;
        const summary = older.querySelector('summary');
        // Keep the current script/localized label; only the displayed count changes.
        summary.textContent = summary.textContent.replace(/\(\d+\)$/u, `(${count})`);
      }
      section.querySelectorAll('.clt-axis').forEach(axis => {
        axis.hidden = ![...axis.querySelectorAll('.clt-point')].some(li => !li.hidden);
      });
      const empty = section.querySelector('.clt-filter-empty');
      if (empty) empty.hidden = visible !== 0;
    };
    boxes.forEach(box => box.addEventListener('change', update));
  }

  /* optional html after the timeline (e.g. case gaps); a failing hook never hides the timeline */
  function extra(after, doc) { try { return typeof after === 'function' ? String(after(doc) || '') : ''; } catch (e) { return ''; } }

  function mount(app, {caseId, fetchImpl = globalThis.fetch, localize = () => {}, after = null} = {}) {
    if (!app || !caseId || !/^[a-z0-9][a-z0-9-]{0,120}$/.test(caseId)) return null;
    const anchor = app.querySelector('.scene-case-status');
    if (!anchor || app.querySelector('.case-live-timeline')) return null;
    const holder = document.createElement('div');
    holder.className = 'case-live-timeline-holder';
    holder.innerHTML = '<section class="case-live-timeline"><p class="clt-note" role="status">Учитавамо хронологију предмета…</p></section>';
    anchor.after(holder);
    const done = html => {
      if (!holder.isConnected) return;
      holder.innerHTML = html;
      const section = holder.querySelector('.case-live-timeline');
      if (section) bindFilter(section);
      localize(holder);
    };
    return Promise.resolve()
      .then(() => fetchImpl(`slucaj-hronologija/${encodeURIComponent(caseId)}.json`))
      .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.json(); })
      .then(doc => done(doc && doc.case === caseId ? render(doc) + extra(after, doc) : error() + extra(after, null)), () => done(error() + extra(after, null)));
  }

  return {render, error, mount, valid, date};
});
