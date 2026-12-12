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

  function actorTable(rows) {
    if (!rows.length) return '<p>Нема података за овај избор.</p>';
    return `<table><thead><tr><th scope="col">Месец</th><th scope="col">Медиј</th><th scope="col">Помињу / сви</th><th scope="col">Удео</th></tr></thead>
      <tbody>${rows.map(row => `<tr><td>${esc(row.month)}</td><td>${esc(row.source)}</td><td>${row.mentions} / ${row.total}</td><td>${share(row.mentions, row.total)}</td></tr>`).join('')}</tbody></table>`;
  }

  function renderActor({entityId, data = window.DOSIJE_MEDIA_FREQUENCY}) {
    if (!usable(data)) return '';
    const rows = actorRows(entityId, data, {includeZero: false});
    if (!rows.length) return '';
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
      result.innerHTML = actorTable(rows);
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

  window.DOSIJE_MEDIA_FREQUENCY_VIEW = {actorRows, publisherRows, renderActor, renderMedia, bindActor, bindMedia};
})();
