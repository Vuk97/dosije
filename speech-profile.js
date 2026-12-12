(() => {
  'use strict';

  const notice = 'Механички издвојени трагови, нису прегледани. Приписивање говорника може бити погрешно; помен у истој реченици не значи нужно да се изјава односи на ту особу. Изјава није доказ да се оно што је речено заиста догодило.';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const link = raw => {
    if (typeof raw !== 'string') return '';
    try {
      const url = new URL(raw);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
      url.hash = '';
      return url.href;
    } catch { return ''; }
  };
  const cache = new WeakMap();

  function index(speech) {
    const byId = new Map();
    if (!speech || !Array.isArray(speech.pairs)) return byId;
    if (cache.has(speech)) return cache.get(speech);
    const bucket = id => {
      if (!byId.has(id)) byId.set(id, {incoming: [], outgoing: []});
      return byId.get(id);
    };
    for (const pair of speech.pairs) {
      if (!pair || typeof pair.speaker !== 'string' || typeof pair.mentioned !== 'string'
          || pair.speaker === pair.mentioned || !Array.isArray(pair.articles)) continue;
      const unique = new Map();
      for (const article of pair.articles) {
        const url = link(article?.url);
        if (url && !unique.has(url)) unique.set(url, {url, date: article.date, title: article.title, source: article.source});
      }
      if (unique.size < 2) continue;
      const articles = Array.from(unique.values());
      bucket(pair.speaker).outgoing.push({other: pair.mentioned, articles});
      bucket(pair.mentioned).incoming.push({other: pair.speaker, articles});
    }
    cache.set(speech, byId);
    return byId;
  }

  function render({entityId, entities, speech = window.DOSIJE_SPEECH}) {
    const selected = index(speech).get(entityId);
    if (!selected) return '';
    const group = (label, collection) => {
      const rows = collection.filter(row => entities?.get(row.other)?.name)
        .sort((a, b) => b.articles.length - a.articles.length || a.other.localeCompare(b.other));
      if (!rows.length) return '';
      return `<h4>${esc(label)}</h4>${rows.map(row =>
        `<details><summary>${esc(entities.get(row.other).name)} · број чланака: ${row.articles.length}</summary><ul>${row.articles.map(article =>
          `<li>Наслов извора: <a href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">${esc(article.title || 'Отвори чланак')}</a> · ${esc(article.source || 'Извор није наведен')} · ${esc(article.date || 'Датум објаве није наведен')}</li>`
        ).join('')}</ul></details>`
      ).join('')}`;
    };
    const incoming = group('Могући говорници уз помен овог актера', selected.incoming);
    const outgoing = group('Помени уз могуће изјаве овог актера', selected.outgoing);
    if (!incoming && !outgoing) return '';
    return `<section class="cross-links-section speech-counterparties"><h3>Сигнали о говорнику и помену</h3><p><strong>Ниска поузданост приписивања.</strong> ${notice}</p>${incoming}${outgoing}</section>`;
  }

  window.DOSIJE_SPEECH_PROFILE = {render};
})();
