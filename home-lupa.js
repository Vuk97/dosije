/* Почетна: мали улаз у Лупу. Чита само сажетак lupa-summary/all.json (бројеви по алату), никад трагове.
   Сажетак се учитава тек кад се прикаже почетна; ако га нема, блок се не приказује. */
(() => {
  'use strict';
  const HIGH = 'висока';
  const MAX_TOOLS = 6;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => Number(n).toLocaleString('sr-RS');
  const count = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
  const TOOL_ID = /^[a-z0-9][a-z0-9-]*$/;

  // Чисто: све што блок приказује долази одавде. Редослед: нови трагови, па трагови високе поузданости.
  function model(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.tools)) return null;
    const seen = new Set();
    const rows = [];
    data.tools.forEach((tool, index) => {
      if (!tool || typeof tool !== 'object') return;
      const id = tool.id, title = typeof tool.title === 'string' ? tool.title.trim() : '';
      if (typeof id !== 'string' || !TOOL_ID.test(id) || seen.has(id) || !title) return;
      seen.add(id);
      const high = count(tool.counts && tool.counts[HIGH]);
      const fresh = Array.isArray(tool.fresh) ? new Set(tool.fresh.filter(x => typeof x === 'string' && x)).size : count(tool.fresh);
      if (high || fresh) rows.push({id, title, high, fresh, index});
    });
    if (!rows.length) return null;
    rows.sort((a, b) => b.fresh - a.fresh || b.high - a.high || a.index - b.index);
    return {tools: rows.slice(0, MAX_TOOLS).map(({id, title, high, fresh}) => ({id, title, high, fresh})), more: Math.max(0, rows.length - MAX_TOOLS)};
  }

  function toolLink(tool) {
    const base = `lupa.html#alat=${encodeURIComponent(tool.id)}`;
    return tool.high
      ? `<a href="${esc(`${base}&nivo=${encodeURIComponent(HIGH)}`)}">Трагови високе поузданости ↗</a>`
      : `<a href="${esc(base)}">Отвори алат ↗</a>`;
  }

  function render(data) {
    const m = model(data);
    if (!m) return '';
    const items = m.tools.map(tool => {
      const facts = [`висока поузданост: ${num(tool.high)}`];
      if (tool.fresh) facts.push(`ново у издању: ${num(tool.fresh)}`);
      return `<li><strong>${esc(tool.title)}</strong><span>${esc(facts.join(' · '))}</span>${toolLink(tool)}</li>`;
    }).join('');
    const more = m.more ? ` Још алата: ${num(m.more)}.` : '';
    return `<section class="home-lupa" data-home-lupa aria-labelledby="home-lupa-title">
      <div class="home-lupa-head"><span class="world-kicker">ЛУПА / ИСТРАЖИВАЧКИ АЛАТИ</span>
      <h2 id="home-lupa-title">Питај базу као истраживач</h2>
      <p>Алати Лупе траже обрасце у јавним записима и сваки траг везују за извор и ниво поузданости. Траг је питање за проверу, а не доказ.${more}</p></div>
      <ul class="home-lupa-tools">${items}</ul>
      <a class="home-lupa-all" href="lupa.html">Преглед свих алата Лупе ↗</a></section>`;
  }

  let pending = null;
  function load() {
    if (window.DOSIJE_LUPA_DATA) return Promise.resolve(window.DOSIJE_LUPA_DATA);
    if (!pending) {
      // Ознака се додаје само једном; ако фајла нема (издање без Лупе), блок остаје празан.
      pending = typeof fetch === 'function'
        ? fetch('lupa-summary/all.json', {credentials: 'same-origin'}).then(r => (r.ok ? r.json() : null)).catch(() => null)
        : Promise.resolve(null);
    }
    return pending;
  }

  const isHome = () => !String(location.hash || '').replace(/^#\/?/, '').split(/[/?]/)[0];
  function mount(root) {
    if (!root || typeof document === 'undefined' || !isHome() || root.querySelector('[data-home-lupa]')) return;
    load().then(data => {
      if (!isHome() || root.querySelector('[data-home-lupa]')) return;
      const html = render(data);
      const anchor = root.querySelector('.world-news ~ .world-actions') || root.querySelector('.home-now') || root.querySelector('.home-world > .world-hero') || root.querySelector('.intro');
      if (html && anchor) anchor.insertAdjacentHTML('afterend', html);
    }).catch(() => {});
  }
  window.DOSIJE_HOME_LUPA = {model, render, mount};
})();
