/* Counts of stored records, not an estimate of publisher output. */
(function (root) {
  'use strict';
  const channels = [['live', 'База прикупљања'], ['stored', 'Сачувани анализирани скуп']];
  const fmt = new Intl.NumberFormat('sr-RS');
  const own = (o, key) => Object.prototype.hasOwnProperty.call(o || {}, key);
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const value = (map, source, year) => own(map?.[source], year) ? map[source][year] : null;
  const signed = (n) => (n > 0 ? '+' : '') + fmt.format(n);

  function years(data) {
    const known = Object.values(data.counts).flatMap(map => Object.values(map).flatMap(Object.keys))
      .filter(y => /^[12][0-9]{3}$/.test(y)).map(Number);
    if (!known.length) return ['unknown'];
    const end = Math.max(...known), start = Math.min(...known);
    return [...Array.from({length:end-start+1}, (_, i) => String(end-i)), 'unknown'];
  }

  function render(data, year, archiveSources = []) {
    const sources = [...new Set(channels.flatMap(([key]) => Object.keys(data.counts[key])))].sort();
    const choice = years(data);
    year = choice.includes(year) ? year : choice[0];
    const prev = data.previous;
    const numbers = (n, delta) => (n === null ? '—' : fmt.format(n)) +
      (prev && year !== 'unknown' ? ' <small>(' + (delta === null ? '—' : signed(delta)) + ')</small>' : '');
    const rows = sources.map(source => {
      const at = archiveSources.findIndex(row => Array.isArray(row) && row[0] === source
        && Number.isSafeInteger(row[1]) && row[1] >= 0);
      const label = at >= 0
        ? '<a href="#/arhiva?medij=' + at + '">' + esc(source) + '</a>'
        : esc(source);
      return '<tr><th scope="row">' + label + '</th>' + channels.map(([key]) =>
        '<td>' + numbers(value(data.counts[key], source, year), value(prev?.delta[key], source, year)) + '</td>').join('') + '</tr>';
    }).join('');
    const sealedRelease = /^[a-f0-9]{40}([a-f0-9]{24})?$/.test(prev?.publicSeal || '')
      ? ' (улазни бројеви везани за <a href="https://github.com/Vuk97/dosije/commit/' +
        prev.publicSeal + '">јавно издање</a>, не претходно објављена табела)'
      : '';
    const summary = prev
      ? '<p>Промена у односу на <time>' + esc(prev.edition) +
        '</time>' + sealedRelease + ' (промена у загради), само за упоредиве изворе и године у истој колони. То је нето промена броја записа, не број објављених чланака.</p>'
      : '<p>Претходни упоредиви снимак није приложен; промена није измерена.</p>';
    return '<p>Покривеност је делимична. Бројеви су записи у корпусу, не укупан број објављених чланака. ' +
      'Прва колона броји целу базу прикупљања, не само последњу допуну. Друга броји сачуване анализиране чланке, и када нема препознатих помена. ' +
      'То нису бројеви наслова у јавној архиви. ' +
      'Колоне могу да садрже исте чланке и не сабирају се. 0 означава забележену нулу, а — недостајући податак. ' +
      'Ниједно није доказ да је медиј нешто прећутао.</p>' +
      (data.edition ? '<p>Издање: <time>' + esc(data.edition) + '</time>.</p>' : '') + summary +
      '<label>Година <select name="coverage-year">' + choice.map(y => '<option value="' + y + '"' +
        (y === year ? ' selected' : '') + '>' + (y === 'unknown' ? 'Без познате године' : y) + '</option>').join('') +
      '</select></label><table><caption>Записи по извору и изабраној години</caption><thead><tr><th scope="col">Извор</th>' +
      channels.map(([, label]) => '<th scope="col">' + label + '</th>').join('') +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  const shell = () => {
    if (!document.querySelector('link[data-corpus-coverage-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'corpus-coverage-view.css';
      link.dataset.corpusCoverageCss = '1';
      document.head.appendChild(link);
    }
    return '<section data-corpus-coverage aria-live="polite"><p>Покривеност се учитава…</p></section>';
  };

  function optionalArchiveSources(index) {
    if (index?.version !== 1 || !Number.isSafeInteger(index.total) || index.total < 0
        || !Array.isArray(index.years) || !Array.isArray(index.actors)
        || !Array.isArray(index.kinds) || !Array.isArray(index.sources)) return [];
    const seen = new Set();
    let total = 0;
    for (const entry of index.years) {
      if (typeof entry?.year !== 'string' || !/^[0-9]{4}$/.test(entry.year)
          || !Number.isSafeInteger(entry.count) || entry.count < 0 || seen.has(entry.year)) return [];
      seen.add(entry.year);
      total += entry.count;
      if (!Number.isSafeInteger(total) || total > index.total) return [];
    }
    return total === index.total ? index.sources : [];
  }

  async function bind(app) {
    const target = app.querySelector('[data-corpus-coverage]');
    if (!target) return;
    const load = async (path) => {
      const response = await fetch(path, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Missing coverage data');
      return response.json();
    };
    try {
      const [data, archive] = await Promise.all([
        load('corpus-coverage.json'), load('archive/index.json').catch(() => null)
      ]);
      if (!target.isConnected) return;
      if (data.version !== 1 || !data.counts?.live || !data.counts?.stored) throw new Error('Invalid coverage data');
      const show = (year, refocus) => {
        target.innerHTML = render(data, year, optionalArchiveSources(archive));
        if (refocus) target.querySelector('select').focus();
      };
      target.addEventListener('change', event => {
        if (event.target.name === 'coverage-year') show(event.target.value, true);
      });
      show();
    } catch (_) {
      if (target.isConnected) target.innerHTML = '<p>Покривеност тренутно није доступна.</p>';
    }
  }

  const api = {shell, bind, render, years};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_CORPUS_COVERAGE_VIEW = api;
})(typeof window === 'object' ? window : globalThis);
