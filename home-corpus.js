/* Home corpus counters: counts of stored metadata records, never article text.
   Reads only the public build outputs corpus-coverage.json and archive/index.json. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => Number(n).toLocaleString('sr-RS');
  const YEAR = /^(19|20)\d\d$/;
  const MONTHS = ['јануара','фебруара','марта','априла','маја','јуна','јула','августа','септембра','октобра','новембра','децембра'];

  function sumChannel(channel) {
    const years = new Map();
    let total = 0;
    const outlets = new Set();
    for (const [outlet, byYear] of Object.entries(channel || {})) {
      if (!byYear || typeof byYear !== 'object') continue;
      for (const [year, count] of Object.entries(byYear)) {
        const n = Number(count);
        if (!Number.isInteger(n) || n < 0) continue;
        total += n;
        if (n > 0) outlets.add(outlet);
        if (YEAR.test(year)) years.set(year, (years.get(year) || 0) + n);
      }
    }
    return {total, outlets, years};
  }

  function editionLabel(stamp) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T/.exec(String(stamp || ''));
    if (!m) return '';
    const month = MONTHS[Number(m[2]) - 1];
    return month ? `${Number(m[3])}. ${month} ${m[1]}.` : '';
  }

  function comparableDelta(current, delta) {
    let sum = 0, cells = 0;
    for (const [source, byYear] of Object.entries(delta || {})) {
      if (!byYear || !current[source] || !Object.hasOwn(current,source)) continue;
      for (const [year, move] of Object.entries(byYear)) {
        if (!/^[12]\d{3}$/.test(year) || !Object.hasOwn(current[source],year)) continue;
        const count=current[source][year];
        if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(move)
            || !Number.isSafeInteger(count - move) || count - move < 0) continue;
        sum += move;
        cells++;
      }
    }
    return cells && Number.isSafeInteger(sum) ? sum : null;
  }

  function releaseTime(value) {
    if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return NaN;
    const time=Date.parse(value);
    if (!Number.isFinite(time)) return NaN;
    // JS Date.parse silently rolls some impossible months/days into the next
    // month; require the same exact UTC-second timestamp as the producer.
    return new Date(time).toISOString()===value.replace(/Z$/,'.000Z') ? time : NaN;
  }

  // Pure: everything the section shows comes from this result.
  function model(coverage, archive) {
    if (!coverage || coverage.version !== 1 || !coverage.counts?.live || !coverage.counts?.stored) return null;
    const live = sumChannel(coverage.counts.live), stored = sumChannel(coverage.counts.stored);
    const outlets = new Set([...live.outlets, ...stored.outlets]);
    const sortedYears = [...new Set([...live.years.keys(), ...stored.years.keys()])].sort();
    const recent = sortedYears.slice(-12).map(year => ({
      year, live: live.years.get(year) ?? null, stored: stored.years.get(year) ?? null
    }));
    let growth = null;
    const delta=coverage.previous?.delta;
    const previousTime=releaseTime(coverage.previous?.edition), currentTime=releaseTime(coverage.edition);
    if (delta && previousTime < currentTime) {
      growth = {
        live: comparableDelta(coverage.counts.live,delta.live),
        stored: comparableDelta(coverage.counts.stored,delta.stored)
      };
    }
    const archiveTotal = archive && archive.version === 1 && Number.isInteger(archive.total) ? archive.total : null;
    const archiveActors = archive && Array.isArray(archive.actors) ? archive.actors.length : null;
    return {
      stored: stored.total, live: live.total, outlets: outlets.size,
      firstYear: sortedYears[0] || null, recent, growth,
      archiveTotal, archiveActors, edition: editionLabel(coverage.edition)
    };
  }

  function render(m) {
    if (!m) return '';
    const channels = [['live', 'База прикупљања'], ['stored', 'Сачувани анализирани скуп']];
    const max = Math.max(1, ...m.recent.flatMap(x => [x.live ?? 0, x.stored ?? 0]));
    const figures = channels.map(([key, label]) => {
      const bars = m.recent.map(x => {
        const n = x[key];
        const tip = `${esc(x.year)}: ${n === null ? 'нема податка' : num(n)}`;
        const bar = n > 0 ? `<span class="home-corpus-bar" style="--h:${Math.max(4, Math.round(n / max * 100))}%"></span>` : '';
        return `<li title="${tip}" aria-label="${tip}">${bar}<small>${esc(x.year.slice(2))}</small></li>`;
      }).join('');
      return `<figure class="world-corpus-years"><figcaption>${label}: записи по години, последњих ${m.recent.length}</figcaption><ol>${bars}</ol></figure>`;
    }).join('');
    const stat = (value, label) => value === null || value === undefined ? '' : `<span><strong>${num(value)}</strong>${esc(label)}</span>`;
    const growth = m.growth === null ? '' : channels.map(([key, label]) => {
      const n = m.growth[key];
      if (n === null) return '';
      return `<p class="home-corpus-growth">${label}: ${n >= 0 ? '+' : ''}${num(n)} записа у упоредивим комбинацијама извор–година у односу на претходно издање.</p>`;
    }).join('');
    return `<section class="world-corpus" data-home-corpus aria-labelledby="home-corpus-title">
      <div class="world-corpus-copy"><span class="world-kicker">КОРПУС${m.edition ? ` / ИЗДАЊЕ ${esc(m.edition)}` : ''}</span>
      <h2 id="home-corpus-title">Шта је објављено и где су рупе?</h2>
      <p>Досије чува метаподатке чланака: датум, медиј, наслов и линк. Повезивање са актерима је машински сигнал, не доказ.</p>
      <div class="world-corpus-stats">${stat(m.archiveTotal, 'чланака у претраживој архиви')}${stat(m.stored, 'сачуваних чланака у анализираном скупу')}${stat(m.live, 'записа у бази прикупљања')}${stat(m.outlets, 'медија')}${stat(m.archiveActors, 'актера са чланцима у архиви')}</div>
      ${growth}
      <div class="world-corpus-links"><a href="#/arhiva">Отвори архиву ↗</a><a href="#/pokrivenost">Покривеност по медијима и годинама ↗</a></div></div>
      <div>${figures}${m.firstYear ? `<p class="world-corpus-note">Најстарији запис у ова два скупа: ${esc(m.firstYear)}.</p>` : ''}</div>
      <p class="world-corpus-note">Бројеви су сачувани записи, а не процена укупног извештавања. Исти чланак може бити у оба скупа; бројеви се не сабирају. Нула није доказ прећуткивања.</p></section>`;
  }

  let cached = null;
  function enabled() {
    return typeof document !== 'undefined' && document.querySelector('meta[name="dosije-corpus-coverage"]')?.content === '1';
  }
  function load() {
    if (!cached) {
      const json = url => fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.json(); });
      const archiveOn = document.querySelector('meta[name="dosije-archive"]')?.content === '1';
      cached = Promise.all([json('corpus-coverage.json'), archiveOn ? json('archive/index.json').catch(() => null) : null])
        .then(([coverage, archive]) => model(coverage, archive)).catch(() => { cached = null; return null; });
    }
    return cached;
  }
  function mount(root) {
    if (!enabled() || !root) return;
    const hero = root.querySelector('.home-world > .world-hero');
    if (!hero || root.querySelector('[data-home-corpus]')) return;
    load().then(m => {
      const html = render(m);
      const current = root.querySelector('.home-world > .world-hero');
      if (!html || !current || root.querySelector('[data-home-corpus]')) return;
      (root.querySelector('.home-world > .world-actions') || current).insertAdjacentHTML('afterend', html);
    });
  }
  window.DOSIJE_HOME_CORPUS = {model, render, mount};
})();
