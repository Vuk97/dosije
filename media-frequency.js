(() => {
  'use strict';
  const notice = 'Удео је број чланака са механички препознатим поменом подељен бројем свих датираних чланака тог медија у обрађеном корпусу тог месеца. Учесталост није оцена тона, става или намере. Нула не доказује да је тема прећутана, а недостајући период није нула.';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const fmt = new Intl.NumberFormat('sr-RS', {maximumFractionDigits: 2});
  const excludedNotice = ({excludedUndatedOrUnassigned: count}) =>
    Number.isSafeInteger(count) && count >= 0
      ? `<p data-frequency-excluded>У целом обрађеном скупу, пре избора медија и месеца, у месечне имениоце није укључено ${count} чланака без употребљивог датума или познатог медија.</p>` : '';
  const share = (mentions, total) => `${fmt.format(100 * mentions / total)}%`;
  const usable = data => data?.version === 1 && Array.isArray(data.sources)
    && Array.isArray(data.buckets) && data.series && typeof data.series === 'object';
  const forActor = (actorId, data) => Object.hasOwn(data.series, actorId) && Array.isArray(data.series[actorId])
    ? new Map(data.series[actorId]) : new Map();

  function actorRows(actorId, data, {source = '', year = '', includeZero = true} = {}) {
    if (!usable(data)) return [];
    const cells = forActor(actorId, data);
    return data.buckets.flatMap(([sourceId, month, total], index) => {
      const publisher = data.sources[sourceId];
      const mentions = cells.get(index) || 0;
      if (!publisher || !total || (source && publisher !== source)
          || (year && !month.startsWith(year + '-')) || (!includeZero && !mentions)) return [];
      return [{source: publisher, month, total, mentions}];
    }).sort((a, b) => b.month.localeCompare(a.month) || a.source.localeCompare(b.source));
  }

  function publisherRows(source, month, data) {
    if (!usable(data)) return null;
    const index = data.buckets.findIndex(([sourceId, key]) => data.sources[sourceId] === source && key === month);
    if (index < 0) return null;
    const total = data.buckets[index][2];
    const rows = Object.entries(data.series).flatMap(([actorId, series]) => {
      const match = series.find(([bucket]) => bucket === index);
      return match ? [{actorId, mentions: match[1], total}] : [];
    }).sort((a, b) => b.mentions - a.mentions || a.actorId.localeCompare(b.actorId));
    return {total, rows};
  }

  function actorTable(rows, source = '') {
    if (!rows.length && !source) return '<p>У обрађеном узорку нема препознатих помена. Изаберите медиј за преглед измерених месеци.</p>';
    if (!rows.length) return '<p>Нема података за овај избор.</p>';
    return `<table><thead><tr><th scope="col">Месец</th><th scope="col">Медиј</th><th scope="col">Помињу / сви</th><th scope="col">Удео</th></tr></thead>
      <tbody>${rows.map(row => `<tr><td>${esc(row.month)}</td><td>${esc(row.source)}</td><td>${row.mentions} / ${row.total}</td><td>${share(row.mentions, row.total)}</td></tr>`).join('')}</tbody></table>`;
  }

  function renderActor({entityId, data = window.DOSIJE_MEDIA_FREQUENCY}) {
    if (!usable(data) || !data.buckets.length) return '';
    const rows = actorRows(entityId, data, {includeZero: false});
    return `<details class="cross-links-section" data-frequency-actor><summary>Помињања по медијима и месецима</summary><p>${notice}</p>${excludedNotice(data)}
      <label>Медиј <select data-frequency-actor-source><option value="">Сви медији (само препознати помени)</option>${data.sources.map(source => `<option value="${esc(source)}">${esc(source)}</option>`).join('')}</select></label>
      <p data-frequency-actor-status role="status"></p><div data-frequency-actor-rows>${actorTable(rows)}</div></details>`;
  }

  function bindActor(root, {entityId, data = window.DOSIJE_MEDIA_FREQUENCY, localize} = {}) {
    const panel = root.querySelector('[data-frequency-actor]');
    if (!panel || !usable(data)) return;
    const source = panel.querySelector('[data-frequency-actor-source]');
    const status = panel.querySelector('[data-frequency-actor-status]');
    const result = panel.querySelector('[data-frequency-actor-rows]');
    source.addEventListener('change', () => {
      const rows = actorRows(entityId, data, {source: source.value, includeZero: !!source.value});
      result.innerHTML = actorTable(rows, source.value);
      status.textContent = 'Приказано месеци по медију: ' + rows.length + '.';
      if (typeof localize === 'function') localize(panel);
    });
  }

  function renderMedia({data = window.DOSIJE_MEDIA_FREQUENCY} = {}) {
    if (!usable(data) || !data.buckets.length) return '';
    return `<details class="media-coverage" data-media-frequency><summary>Помињања по медијима и месецима</summary><div class="media-coverage-body">
      <p>${notice}</p>${excludedNotice(data)}<label>Медиј <select data-frequency-source>${data.sources.map(source => `<option value="${esc(source)}">${esc(source)}</option>`).join('')}</select></label>
      <label>Месец <select data-frequency-month></select></label><div data-frequency-rows aria-live="polite"></div></div></details>`;
  }

  function bindMedia(root, {data = window.DOSIJE_MEDIA_FREQUENCY, entities} = {}) {
    const panel = root.querySelector('[data-media-frequency]');
    if (!panel || !usable(data)) return;
    const source = panel.querySelector('[data-frequency-source]');
    const month = panel.querySelector('[data-frequency-month]');
    const result = panel.querySelector('[data-frequency-rows]');
    const update = () => {
      const selected = publisherRows(source.value, month.value, data);
      if (!selected) { result.textContent = 'За овај месец нема података.'; return; }
      const rows = selected.rows.filter(row => entities?.get(row.actorId)?.name);
      result.innerHTML = `<p>Укупно обрађених чланака за медиј и месец: ${selected.total}.</p>` +
        (rows.length ? `<table><thead><tr><th scope="col">Актер</th><th scope="col">Помињу / сви</th><th scope="col">Удео</th></tr></thead><tbody>${rows.map(row =>
          `<tr><td>${esc(entities.get(row.actorId).name)}</td><td>${row.mentions} / ${row.total}</td><td>${share(row.mentions, row.total)}</td></tr>`
        ).join('')}</tbody></table>` : '<p>Нема препознатих помена у овом узорку.</p>');
    };
    const updateMonths = () => {
      const months = data.buckets.filter(([id]) => data.sources[id] === source.value)
        .map(([, key]) => key).sort().reverse();
      month.innerHTML = months.map(key => `<option value="${esc(key)}">${esc(key)}</option>`).join('');
      update();
    };
    source.addEventListener('change', updateMonths);
    month.addEventListener('change', update);
    updateMonths();
  }

  const caseScope = 'Ниска поузданост · Ово је сигнал у обрађеном узорку, не доказ намерног прећуткивања. Тражимо пун наслов предмета у насловима чланака или препознате помене актера предмета. Помен актера не мора да се односи на предмет; други називи и непрепознати помени могу изостати.';

  function caseCoverageRows(caseId, month, data) {
    const coverage = data?.caseCoverage;
    if (!usable(data) || !coverage?.matches || !Object.hasOwn(coverage.matches, caseId)
        || !Array.isArray(coverage.matches[caseId]) || !Array.isArray(coverage.missingHeadlineBuckets)) return null;
    const matching = new Set(coverage.matches[caseId]), incomplete = new Set(coverage.missingHeadlineBuckets);
    const byOutlet = new Map(data.buckets.flatMap(([outlet, period, total], index) =>
      period === month && Number.isSafeInteger(total) && total > 0 ? [[outlet, {total,index}]] : []));
    return data.sources.map((source, outlet) => {
      const entry = byOutlet.get(outlet);
      if (!entry) return {source, total:null, state:'unknown'};
      const state = matching.has(entry.index) ? 'signal' : incomplete.has(entry.index) ? 'unknown' : 'no-match';
      return {source, total:entry.total, state};
    });
  }

  function renderCaseCoverage({caseId = '', cases, data = window.DOSIJE_MEDIA_FREQUENCY} = {}) {
    if (!usable(data) || !data.caseCoverage?.matches || !data.buckets.length) return '';
    const options = caseId ? [] : Array.from(cases?.values() || []).filter(c =>
      c.title && Object.hasOwn(data.caseCoverage.matches,c.id)).sort((a,b) => a.title.localeCompare(b.title,'sr'));
    if (!caseId && !options.length) return '';
    const months = [...new Set(data.buckets.map(([,month]) => month))].sort().reverse();
    return `<details class="media-coverage" data-case-media-coverage><summary>Покривеност предмета у медијима</summary><div class="media-coverage-body">
      <p>${caseScope}</p><p><a href="#/istrazivanje?view=korpus">Извор: метаподаци обрађеног корпуса</a>. Без измереног узорка или са непотпуним насловима, одсуство помена није утврђено.</p>
      ${caseId ? '' : `<label>Предмет <select data-case-media-case>${options.map(c => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('')}</select></label>`}
      <label>Месец <select data-case-media-month>${months.map(month => `<option value="${esc(month)}">${esc(month)}</option>`).join('')}</select></label>
      <div data-case-media-rows aria-live="polite"></div></div></details>`;
  }

  function bindCaseCoverage(root, {caseId = '', data = window.DOSIJE_MEDIA_FREQUENCY, localize} = {}) {
    const panel = root.querySelector('[data-case-media-coverage]');
    if (!panel) return;
    const subject = panel.querySelector('[data-case-media-case]');
    const month = panel.querySelector('[data-case-media-month]');
    const result = panel.querySelector('[data-case-media-rows]');
    const update = () => {
      const selected = subject?.value || caseId;
      const rows = caseCoverageRows(selected, month.value, data);
      if (!rows) result.textContent = 'Нема проверљивог узорка за овај предмет.';
      else {
        const labels = {'no-match':'Није препознат помен по наведеном поступку',signal:'Препознат сигнал',unknown:'Непознато'};
        result.innerHTML = (subject ? `<p><a href="#/slucaj/${encodeURIComponent(selected)}">Отвори предмет</a></p>` : '') +
          `<table><thead><tr><th scope="col">Медиј</th><th scope="col">Обрађени чланци</th><th scope="col">Сигнал</th></tr></thead><tbody>${rows.map(row =>
            `<tr><th scope="row">${esc(row.source)}</th><td>${row.total ?? '—'}</td><td>${labels[row.state]}</td></tr>`).join('')}</tbody></table>`;
      }
      if (typeof localize === 'function') localize(result);
    };
    subject?.addEventListener('change', update);
    month.addEventListener('change', update);
    update();
  }

  window.DOSIJE_MEDIA_FREQUENCY_VIEW = {actorRows, publisherRows, renderActor, renderMedia, bindActor, bindMedia, caseCoverageRows, renderCaseCoverage, bindCaseCoverage};
})();
