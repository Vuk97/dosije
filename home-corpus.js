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

  // Pure: everything the section shows comes from this result.
  function model(coverage, archive) {
    if (!coverage || coverage.version !== 1 || !coverage.counts?.live || !coverage.counts?.stored) return null;
    const live = sumChannel(coverage.counts.live), stored = sumChannel(coverage.counts.stored);
    const outlets = new Set([...live.outlets, ...stored.outlets]);
    const years = new Map();
    for (const part of [live.years, stored.years]) for (const [y, n] of part) years.set(y, (years.get(y) || 0) + n);
    const sortedYears = [...years.keys()].sort();
    const recent = sortedYears.slice(-12).map(year => ({year, count: years.get(year)}));
    let growth = null;
    if (coverage.previous && coverage.previous.counts?.live && coverage.previous.counts?.stored) {
      const before = sumChannel(coverage.previous.counts.live).total + sumChannel(coverage.previous.counts.stored).total;
      growth = live.total + stored.total - before;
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
    const max = Math.max(1, ...m.recent.map(x => x.count));
    const bars = m.recent.map(x => `<li><span class="home-corpus-bar" style="--h:${Math.max(4, Math.round(x.count / max * 100))}%" title="${esc(x.year)}: ${num(x.count)}"></span><small>${esc(x.year.slice(2))}</small></li>`).join('');
    const stat = (value, label) => value === null || value === undefined ? '' : `<span><strong>${num(value)}</strong>${esc(label)}</span>`;
    const growth = m.growth === null ? '' : `<p class="home-corpus-growth">${m.growth >= 0 ? '+' : ''}${num(m.growth)} записа у односу на претходно издање.</p>`;
    return `<section class="world-corpus" data-home-corpus aria-labelledby="home-corpus-title">
      <div class="world-corpus-copy"><span class="world-kicker">КОРПУС${m.edition ? ` / ИЗДАЊЕ ${esc(m.edition)}` : ''}</span>
      <h2 id="home-corpus-title">Шта је објављено и где су рупе?</h2>
      <p>Досије чува метаподатке чланака: датум, медиј, наслов и линк. Повезивање са актерима је машински сигнал, не доказ.</p>
      <div class="world-corpus-stats">${stat(m.archiveTotal, 'чланака у претраживој архиви')}${stat(m.stored, 'сачуваних чланака у анализираном скупу')}${stat(m.live, 'записа у бази прикупљања')}${stat(m.outlets, 'медија')}${stat(m.archiveActors, 'актера са чланцима у архиви')}</div>
      ${growth}
      <div class="world-corpus-links"><a href="#/arhiva">Отвори архиву ↗</a><a href="#/pokrivenost">Покривеност по медијима и годинама ↗</a></div></div>
      <figure class="world-corpus-years"><figcaption>Записи по години, последњих ${m.recent.length}${m.firstYear ? ` (најстарији из ${esc(m.firstYear)}.)` : ''}</figcaption><ol>${bars}</ol></figure>
      <p class="world-corpus-note">Бројеви су сачувани записи, а не процена укупног извештавања. Нула није доказ прећуткивања.</p></section>`;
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
      current.insertAdjacentHTML('afterend', html);
    });
  }
  window.DOSIJE_HOME_CORPUS = {model, render, mount};
})();
