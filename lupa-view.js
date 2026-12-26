/* Лупа: приказ истраживачких алата. Не зна ништа о појединачном алату; чита само lupa-data.js. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_LUPA_VIEW = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PAGE = 30;
  const LEVELS = ['висока', 'средња', 'ниска'];
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tragova = (n) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'траг' : (a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? 'трага' : 'трагова'); };
  const safeHref = (value) => (/^https:\/\/[^\s"'<>]+$/.test(String(value || '')) ? String(value) : '');
  const srDate = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? `${Number(m[3])}. ${Number(m[2])}. ${m[1]}.` : '';
  };
  const fold = (text) => String(text || '').toLocaleLowerCase('sr');

  function params(hash) {
    const raw = String(hash || '').replace(/^#\/?(lupa)?\??/, '');
    const out = { alat: '', nivo: '', organ: '', q: '', trag: '', n: PAGE };
    let explicitTool;
    let malformedTool = false;
    for (const part of raw.split('&')) {
      if (!part) continue;
      const at = part.indexOf('=');
      const key = at < 0 ? part : part.slice(0, at);
      let toolKey = key === 'alat';
      try { toolKey = decodeURIComponent(key) === 'alat'; } catch (_) {}
      if (toolKey) {
        try {
          const selected = decodeURIComponent((at < 0 ? '' : part.slice(at + 1)).replace(/\+/g, ' '));
          if (!selected || selected.length > 200 || (explicitTool !== undefined && explicitTool !== selected)) malformedTool = true;
          explicitTool = selected;
          out.alat = selected;
        } catch (_) { malformedTool = true; }
        continue;
      }
      let value = at < 0 ? '' : part.slice(at + 1);
      try { value = decodeURIComponent(value.replace(/\+/g, ' ')); } catch (_) { value = ''; }
      if (key === 'n') out.n = Math.max(PAGE, Math.min(5000, Number.parseInt(value, 10) || PAGE));
      else if (key in out) out[key] = value.slice(0, 200);
    }
    if (out.nivo && !LEVELS.includes(out.nivo)) out.nivo = '';
    out.malformedTool = malformedTool;
    return out;
  }

  function link(base, state, change) {
    const next = Object.assign({}, state, change);
    const parts = [];
    for (const key of ['alat', 'nivo', 'organ', 'q', 'trag']) if (next[key]) parts.push(`${key}=${encodeURIComponent(next[key])}`);
    if (next.n && next.n !== PAGE) parts.push(`n=${next.n}`);
    return `${base}${parts.join('&')}`;
  }

  function select(tool, state) {
    const needle = fold(state.q);
    return tool.findings.filter((f) => (!state.nivo || f.level === state.nivo)
      && (!state.organ || f.group === state.organ)
      && (!needle || fold(`${f.text} ${f.group} ${(f.facts || []).map((x) => x[1]).join(' ')}`).includes(needle)));
  }

  function selection(tool, state = {}) {
    const chosen = state.trag ? tool.findings.filter((f) => f.id === state.trag) : select(tool, state);
    const shown = chosen.slice(0, state.n ?? PAGE);
    return { chosen, shown, hasMore: !state.trag && chosen.length > shown.length };
  }

  // Иста реч из претраге у осталим алатима, да читалац не мора да отвара један по један.
  function elsewhere(data, tool, state, ctx) {
    if (!state.q || state.trag || (ctx.shardStates && data.tools.some(t => ctx.shardStates.get(t.id) === 'loading'))) return '';
    const hits = data.tools.filter((t) => t !== tool && Array.isArray(t.findings))
      .map((t) => [t, select(t, { q: state.q, nivo: '', organ: '' }).length]).filter(([, n]) => n > 0);
    if (!hits.length) return '';
    return `<p class="lupa-elsewhere">Иста реч у другим алатима: ${hits.map(([t, n]) => `<a href="${esc(link(ctx.base, { alat: t.id, q: state.q }, { n: PAGE }))}">${esc(t.title)} (${esc(n)})</a>`).join(', ')}</p>`;
  }

  // Преузимање: исти трагови као на страници, са именима актера и јавним изворима; траг није доказ.
  function publicDatasetHref(value) {
    const raw = typeof value === 'string' && value.length <= 2048 && !/[\\\x00-\x1f\x7f]/.test(value) && safeHref(value);
    if (!raw) return false;
    try {
      const url = new URL(raw), host = url.hostname.toLowerCase().replace(/\.+$/, '');
      const authority = raw.slice(8).split(/[/?#]/,1)[0];
      if (url.protocol !== 'https:' || url.username || url.password || !authority || /[@%]/.test(authority) || !host.includes('.') ||
          /\.(?:local|internal|localhost)$/.test(host)) return false;
      const decoded = raw.replace(/%([0-9a-f]{2})/gi, (_,hex) => String.fromCharCode(parseInt(hex,16)));
      if (/[\x00-\x1f\x7f]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?<!\d)\d{13}(?!\d)|(?:\+381|00381)[\d ()/-]{7,}/i.test(decoded) ||
          [...url.searchParams.keys()].some(key => /token|pass(word|wd)?|auth|secret|credential|signature|session|api[_-]?key|^key$/i.test(key))) return false;
      if (/^\d+(?:\.\d+){3}$/.test(host)) {
        if (authority.split(':',1)[0].replace(/\.+$/, '') !== host) return false;
        const [a,b,c,d] = host.split('.').map(Number);
        if (a===0 || a===10 || a===127 || a>=224 ||
            a===100&&b>=64&&b<=127 || a===169&&b===254 || a===172&&b>=16&&b<=31 ||
            a===192&&(b===168 || b===0&&(c===2 || c===0&&d!==9&&d!==10)) ||
            a===198&&(b===18 || b===19 || b===51&&c===100) || a===203&&b===0&&c===113) return false;
      }
      return true;
    } catch (_) { return false; }
  }

  function exportTool(data, tool, state, allMatching = false) {
    const { chosen, shown, hasMore } = selection(tool, state);
    const exported = allMatching && hasMore ? chosen : shown;
    return {
      alat: tool.id, naziv: tool.title, pitanje: tool.question, stanjeRegistra: data.asOf, upozorenje: data.caution,
      tragovi: exported.map((f) => ({
        id: f.id, nivo: f.level, tekst: f.text, grupa: f.group, rezim: f.regime, obrazlozenje: f.why || [],
        akteri: (f.actors || []).map((i) => data.entities[i]).filter(Boolean).map((e) => ({ id: e[0], ime: e[1], vrsta: e[2] })),
        cinjenice: f.facts || [], zapisi: f.rows || [],
        izvori: (f.sources || []).map((i) => data.sources[i]).filter((x) => x && publicDatasetHref(x[2])).map((x) => ({ naslov: x[0], izdavac: x[1], url: x[2] })),
        link: `lupa.html#alat=${encodeURIComponent(tool.id)}&trag=${encodeURIComponent(f.id)}`,
      })),
    };
  }

  function circleRefs(data, f, row, column) {
    return (f.rowLinks?.[row] || []).filter(([col]) => col === column)
      .map(([, label, i]) => [label, f.sources?.includes(i) && safeHref(data.sources[i]?.[2])])
      .filter(([, href]) => {
        if (!href || href.includes('\\')) return false;
        try { const u = new URL(href); return u.protocol === 'https:' && !u.username && !u.password; }
        catch { return false; }
      });
  }

  function circleDownload(data, tool, f) {
    if (tool.id !== 'krug' || !f.rows?.length) return '';
    const clean = value => {
      const text = Array.from(String(value ?? ''), c =>
        c.length === 1 && /[\ud800-\udfff]/.test(c) ? '\ufffd' : c).join('')
        .replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, ' ').replace(/\p{Cf}/gu, '');
      return /^\s*[=+@-]/.test(text) ? "'"+text : text;
    };
    const head = (tool.rowHeadBy || {})[f.regime] || tool.rowHead || [];
    const rows = f.rows.map((row, index) => {
      const refs = column => circleRefs(data, f, index, column).map(([label, href]) => label+' — '+href).join(' | ');
      return [f.group, row[0], row[1], row[2], row[3], [row[4], refs(4)].filter(Boolean).join(' | '), refs(2)];
    });
    const text = [['Актер круга', ...head.slice(0, 5), 'Извори везе'], ...rows].map(row => row.map(clean).join('\t')).join('\n');
    return `<p><a download="krug-aktera.tsv" href="data:text/tab-separated-values;charset=utf-8,${esc(encodeURIComponent(text).replace(/'/g, '%27'))}">Преузми приказане редове и изворе (TSV)</a></p>`;
  }

  function finding(data, tool, f, ctx, state, open) {
    const actors = (f.actors || []).map((i) => data.entities[i]).filter(Boolean)
      .map((e) => `<a class="lupa-actor" href="${esc(ctx.profile)}${encodeURIComponent(e[0])}">${esc(e[1])}</a>`).join('');
    const sources = (f.sources || []).map((i) => data.sources[i]).filter((s) => s && safeHref(s[2]))
      .map((s) => `<li><a href="${esc(safeHref(s[2]))}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a> <span>${esc(s[1])}</span></li>`).join('');
    const pair = f.bridgeCases;
    const caseLinks = tool.id === 'mostovi' && Array.isArray(pair) && pair.length === 2
      && pair.every((row) => Array.isArray(row) && row.length === 2
        && typeof row[0] === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(row[0])
        && typeof row[1] === 'string' && row[1].trim()) && pair[0][0] !== pair[1][0]
      ? pair.map(([id, title]) => `<a href="index.html#/slucaj/${encodeURIComponent(id)}">${esc(title)}</a>`).join(' · ') : '';
    const facts = (f.facts || []).map((x) => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('');
    const head = ((tool.rowHeadBy || {})[f.regime] || tool.rowHead || []).map((h) => `<th scope="col">${esc(h)}</th>`).join('');
    const rows = (f.rows || []).map((r, ridx) => `<tr>${r.map((cell, cidx) => {
      if (tool.id === 'dogadjaj' && f.regime === 'иста установа' && cidx === 1 && cell === '') return '<td>датум није уписан</td>';
      if (tool.id !== 'krug') return `<td>${esc(srDate(cell) || cell || 'отворено')}</td>`;
      const refs = circleRefs(data, f, ridx, cidx).map(([label, href]) =>
        `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`);
      return `<td>${esc(srDate(cell) || cell || (!refs.length && cidx === 4 ? 'нема приказане референце' : ''))}${cell && refs.length ? '<br>' : ''}${refs.join('<br>')}</td>`;
    }).join('')}</tr>`).join('');
    const hidden = f.rowsHidden ? `<p class="lupa-muted">Још ${esc(f.rowsHidden)} записа је у извору.</p>` : '';
    const why = (f.why || []).map((w) => `<li>${esc(w)}</li>`).join('');
    const next = (tool.next || []).map((w) => `<li>${esc(w)}</li>`).join('');
    return `<article class="lupa-finding lupa-${LEVELS.indexOf(f.level)}" id="${esc(f.id)}"${tool.id === 'dogadjaj' && open ? ' tabindex="-1" data-lupa-event-target' : ''}>
      <header><span class="lupa-level">Поузданост: ${esc(f.level)}</span>${Array.isArray(tool.fresh) && tool.fresh.includes(f.id) ? '<span class="lupa-fresh">ново у издању</span>' : ''}${f.group ? `<a class="lupa-group" href="${esc(link(ctx.base, state, { organ: f.group, trag: '', n: PAGE }))}">${esc(f.group)}</a>` : ''}<a class="lupa-perma" href="${esc(link(ctx.base, { alat: tool.id }, { trag: f.id }))}" title="Стална веза до овог трага">#</a></header>
      <p class="lupa-text">${esc(f.text)}</p>
      ${caseLinks ? `<p class="lupa-case-links">Проверите године у хронологијама случајева: ${caseLinks}</p>` : ''}${facts ? `<dl class="lupa-facts">${facts}</dl>` : ''}
      ${actors ? `<p class="lupa-actors">${actors}</p>` : ''}
      <details${open ? ' open' : ''}><summary>Записи, извор и шта још проверити</summary>
        ${rows ? `<table class="lupa-rows"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>${hidden}` : ''}${open ? circleDownload(data, tool, f) : ''}
        ${why ? `<h4>Зашто овај ниво поузданости</h4><ul>${why}</ul>` : ''}
        ${next ? `<h4>Шта још проверити</h4><ul>${next}</ul>` : ''}
        ${sources ? `<h4>${tool.id === 'mostovi' ? 'Извор везе између учесника' : 'Извор'}</h4><ul class="lupa-sources">${sources}</ul>` : ''}
      </details>
    </article>`;
  }

  function toolPanel(data, tool, state, ctx) {
    const legal = (tool.legal || []).map((l) => {
      const href = safeHref(l[3]);
      return `<li><b>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(l[0])}</a>` : esc(l[0])}</b> (${esc(l[2])}): ${esc(l[1])}</li>`;
    }).join('');
    const limits = (tool.limits || []).map((l) => `<li>${esc(l)}</li>`).join('');
    const levels = LEVELS.map((l) => `<li><b>${esc(l)}</b>: ${esc((tool.levels || {})[l] || '')}</li>`).join('');
    const groupColumn = Number.isInteger(tool.table && tool.table.groupColumn) ? tool.table.groupColumn : 0;
    const table = tool.table && tool.table.rows.length ? `<section class="lupa-table"><h3>${esc(tool.table.title)}</h3><table><thead><tr>${tool.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${tool.table.rows.map((r) => `<tr>${r.map((cell, i) => i === groupColumn
      ? `<th scope="row"><a href="${esc(link(ctx.base, state, { organ: cell, trag: '', n: PAGE }))}">${esc(cell)}</a></th>`
      : `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>` : '';
    const { chosen, shown, hasMore } = selection(tool, state);
    // Confidence chips retain the group and text filters, but clear the selected trace.
    const facetCounts = new Map(LEVELS.map(l => [l, 0]));
    for (const f of select(tool, { ...state, nivo: '' })) facetCounts.set(f.level, (facetCounts.get(f.level) || 0) + 1);
    const chips = [''].concat(LEVELS).map((l) => `<a class="lupa-chip${state.nivo === l ? ' active' : ''}" href="${esc(link(ctx.base, state, { nivo: l, trag: '', n: PAGE }))}">${l ? `${esc(l)} (${esc(facetCounts.get(l))})` : 'сви нивои'}</a>`).join('');
    const active = [state.organ ? `${tool.groupLabel || 'орган'}: ${state.organ}` : '', state.q ? `текст: ${state.q}` : '', state.trag ? 'један траг' : ''].filter(Boolean);
    const more = chosen.length > shown.length ? `<p><a class="lupa-more" href="${esc(link(ctx.base, state, { n: state.n + PAGE * 2 }))}">Прикажи још (${esc(chosen.length - shown.length)})</a></p>` : '';
    return `<section class="lupa-tool">
      <h2>${esc(tool.question)}</h2>
      <p class="lupa-how">${esc(tool.how)}</p>
      <details class="lupa-method"><summary>Правни основ, нивои поузданости и ограничења</summary>
        ${legal ? `<h4>Правни основ</h4><ul>${legal}</ul>` : ''}
        <h4>Нивои поузданости</h4><ul>${levels}</ul>
        ${limits ? `<h4>Шта алат не види</h4><ul>${limits}</ul>` : ''}
      </details>
      ${table}
      <form class="lupa-filter" data-lupa-form><div class="lupa-chips">${chips}</div>
        <label>Тражи у траговима <input type="search" name="q" value="${esc(state.q)}" placeholder="реч из трага"></label><button type="submit">Тражи</button>
        ${active.length ? `<span class="lupa-active">${esc(active.join(' · '))} <a href="${esc(link(ctx.base, { alat: tool.id }, {}))}">поништи</a></span>` : ''}
      </form>
      ${shown.length ? `<p class="lupa-export"><button type="button" data-lupa-export="${esc(tool.id)}">Преузми приказане трагове (JSON)</button>${hasMore ? ` <button type="button" data-lupa-export="${esc(tool.id)}" data-lupa-export-all>Преузми све трагове за овај избор (JSON)</button>` : ''}</p>` : ''}
      <p class="lupa-count" role="status">${esc(chosen.length)} ${tragova(chosen.length)}${tool.omitted ? `. Још ${esc(tool.omitted)} слабијих није у овом издању.` : '.'}</p>
      ${elsewhere(data, tool, state, ctx)}
      <div class="lupa-findings">${shown.map((f) => finding(data, tool, f, ctx, state, Boolean(state.trag))).join('') || '<p class="lupa-muted">Нема трагова за овај избор.</p>'}</div>
      ${more}
    </section>`;
  }

  // Преглед: сви алати одједном, са питањем и бројем трагова по нивоу, пре избора једног алата.
  const OVERVIEW = 'pregled';
  // Иста реч у свим алатима: број трагова по алату и веза која задржава претрагу; алати без погодака у једном реду.
  function overviewHits(data, state, ctx) {
    const statuses = ctx.shardStates;
    if (statuses && data.tools.some(t => statuses.get(t.id) === 'loading')) return shardNotice(true);
    const ready = statuses ? data.tools.filter(t => statuses.get(t.id) === 'ready') : data.tools;
    const incomplete = ready.length !== data.tools.length;
    if (incomplete && !ready.length) return shardNotice(false);
    const hits = ready.map((t) => [t, Array.isArray(t.findings) ? select(t, { q: state.q, nivo: '', organ: '' }).length : 0]);
    const found = hits.filter(([, n]) => n > 0), none = hits.filter(([, n]) => n === 0);
    const total = found.reduce((sum, [, n]) => sum + n, 0);
    const list = found.map(([t, n]) => `<li><a href="${esc(link(ctx.base, { alat: t.id, q: state.q }, { n: PAGE }))}">${esc(t.title)}</a> <span>${esc(n)} ${tragova(n)}</span></li>`).join('');
    return `<p class="lupa-count" role="status">${esc(total)} ${tragova(total)} са речју „${esc(state.q)}“ у ${esc(found.length)} од ${esc(hits.length)} ${incomplete ? 'доступних алата' : 'алата'}.</p>
      ${incomplete ? shardNotice(false) : ''}
      ${list ? `<ul class="lupa-overview-hits">${list}</ul>` : ''}
      ${none.length ? `<p class="lupa-muted lupa-overview-none">Без трагова: ${none.map(([t]) => esc(t.title)).join(', ')}.</p>` : ''}`;
  }

  function overviewPanel(data, state, ctx) {
    const form = `<form class="lupa-filter" data-lupa-form="${OVERVIEW}" role="search">
        <label>Тражи у траговима свих алата <input type="search" name="q" value="${esc(state.q)}" placeholder="реч из трага"></label><button type="submit">Тражи</button>
        ${state.q ? `<span class="lupa-active">${esc(`текст: ${state.q}`)} <a href="${esc(link(ctx.base, { alat: OVERVIEW }, {}))}">поништи</a></span>` : ''}
      </form>`;
    if (state.q) return `<section class="lupa-overview" aria-labelledby="lupa-overview-title">
      <h2 id="lupa-overview-title">Сви алати</h2>
      ${form}
      ${overviewHits(data, state, ctx)}
    </section>`;
    const cards = data.tools.map((t) => {
      const counts = t.counts || {};
      const total = LEVELS.reduce((sum, l) => sum + (Number(counts[l]) || 0), 0);
      const levels = LEVELS.map((l, i) => `<div class="lupa-${i}"><dt>${esc(l)}</dt><dd>${esc(Number(counts[l]) || 0)}</dd></div>`).join('');
      const fresh = Array.isArray(t.fresh) ? ` · ново у издању: ${esc(t.fresh.length)}` : '';
      return `<li class="lupa-card"><h3><a href="${esc(link(ctx.base, { alat: t.id }, {}))}">${esc(t.title)}</a></h3>
        <p>${esc(t.question)}</p>
        <dl class="lupa-card-levels" aria-label="Трагови по нивоу поузданости">${levels}</dl>
        <p class="lupa-muted">${esc(total)} ${tragova(total)}${fresh}</p></li>`;
    }).join('');
    return `<section class="lupa-overview" aria-labelledby="lupa-overview-title">
      <h2 id="lupa-overview-title">Сви алати</h2>
      <p class="lupa-how">Сваки алат поставља једно питање јавним записима. Бројеви кажу колико трагова алат има на сваком нивоу поузданости; траг је сигнал за проверу.</p>
      ${form}
      <ul class="lupa-cards">${cards}</ul>
    </section>`;
  }

  const eventContextRoute = (state) => state.alat === 'dogadjaj' ||
    (!state.alat && /^dogadjaj-[a-f0-9]{10}$/.test(state.trag));
  const eventContextNotice = (finding) => `<section class="lupa-tool" aria-labelledby="lupa-event-context-unavailable"><h2 id="lupa-event-context-unavailable" aria-describedby="lupa-event-context-unavailable-message" tabindex="-1" data-lupa-event-target>Контекст догађаја</h2><p id="lupa-event-context-unavailable-message">${finding ? 'Овај траг није доступан у овом издању.' : 'Овај алат није доступан у овом издању.'}</p></section>`;

  function tabFindings(tool, split) {
    if (!split) return tool.findings.length;
    const counts = LEVELS.map(level => tool.counts?.[level]);
    const omitted = tool.omitted;
    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0) ||
        !Number.isSafeInteger(omitted) || omitted < 0) return null;
    const total = counts.reduce((a,b) => a+b,0) - omitted;
    return Number.isSafeInteger(total) && total >= 0 ? total : null;
  }

  const shardNotice = (loading) => '<p role="status">' +
    (loading ? 'Трагови се учитавају…' : 'Трагови нису доступни у овом приказу.') + '</p>';

  const invalidTool = (data, state) => state.malformedTool ||
    Boolean(state.alat && state.alat !== OVERVIEW && state.alat !== 'dogadjaj' &&
      !(data && Array.isArray(data.tools) && data.tools.some((tool) => tool.id === state.alat)));

  function page(data, state, ctx) {
    ctx = Object.assign({ base: '#', profile: 'index.html#/mreza/' }, ctx || {});
    state = Object.assign(params(''), state || {});
    if (invalidTool(data, state)) return '<section class="lupa" data-lupa-invalid-tool><p>Овај алат није доступан у овом издању.</p></section>';
    const event = eventContextRoute(state);
    if (!data || !Array.isArray(data.tools) || !data.tools.length) return event
      ? `<section class="lupa">${eventContextNotice(false)}</section>`
      : '<section class="lupa"><p>Лупа није део овог издања.</p></section>';
    // Празан хеш или alat=pregled води на преглед; прави алат и стална веза трага раде као и пре.
    const filtered = Boolean(state.trag || state.q || state.nivo || state.organ);
    let tool = state.alat === OVERVIEW && !event ? null : data.tools.find((t) => t.id === (event ? 'dogadjaj' : state.alat));
    const legacySearch = !event && !tool && state.alat !== OVERVIEW && Boolean(state.trag);
    const statuses = ctx.shardStates;
    if (!event && !tool && state.alat !== OVERVIEW && state.trag) tool = data.tools.find((t) => (t.findings || []).some((f) => f.id === state.trag));
    if (!event && !tool && !state.alat && filtered) tool = data.tools[0];
    const overview = !event && !tool;
    if (tool) state.alat = tool.id;
    const missingEvent = event && (!tool || (state.trag && !tool.findings.some((f) => f.id === state.trag)));
    const first = `<a class="lupa-tab${overview ? ' active' : ''}" href="${esc(link(ctx.base, { alat: OVERVIEW }, {}))}"${overview ? ' aria-current="page"' : ''}><b>Преглед</b><span>сви алати</span></a>`;
    const tabs = first + data.tools.map((t) => {
      const count = tabFindings(t, Boolean(statuses));
      return `<a class="lupa-tab${t === tool ? ' active' : ''}" href="${esc(link(ctx.base, { alat: t.id }, {}))}"${t === tool ? ' aria-current="page"' : ''}><b>${esc(t.title)}</b><span>${count === null ? '—' : `${esc(count)} ${tragova(count)}`}${Array.isArray(t.fresh) && t.fresh.length ? ` · ${esc(t.fresh.length)} ново` : ''}</span></a>`;
    }).join('');
    const legacyPending = legacySearch && statuses && data.tools.some(t => statuses.get(t.id) === 'loading');
    const legacyIncomplete = legacySearch && statuses && !data.tools.some(t => t.findings.some(f => f.id === state.trag))
      && data.tools.some(t => statuses.get(t.id) === 'error');
    const unavailable = tool && statuses && statuses.get(tool.id) !== 'ready';
    const searchPending = state.q && !state.trag && statuses && data.tools.some(t => statuses.get(t.id) === 'loading');
    const incompleteSearch = state.q && !state.trag && statuses && data.tools.some(t => statuses.get(t.id) === 'error');
    const panel = overview ? overviewPanel(data, state, ctx) : legacyPending || legacyIncomplete || unavailable
      ? shardNotice(legacyPending || (!legacyIncomplete && statuses.get(tool.id) === 'loading'))
      : missingEvent ? eventContextNotice(Boolean(tool))
        : toolPanel(data, tool, state, ctx) + (searchPending ? shardNotice(true) : incompleteSearch ? shardNotice(false) : '');
    return `<section class="lupa">
      <header class="lupa-head"><p class="lupa-kicker">Истраживачки алати</p><h1>Лупа</h1><p>${esc(data.note)}</p>
      <p class="lupa-caution" role="note">${esc(data.caution)}</p><p class="lupa-muted">Стање регистра функција: ${esc(srDate(data.asOf))}</p></header>
      <nav class="lupa-tabs" aria-label="Алати">${tabs}</nav>
      ${panel}
    </section>`;
  }

  function mount(node, data, win, loadPart = null) {
    const statuses = loadPart ? new Map() : null;
    const flights = new Map();
    let generation = 0, shownHash;
    function ensure(tool) {
      if (flights.has(tool.id)) return flights.get(tool.id);
      statuses.set(tool.id, 'loading');
      const flight = Promise.resolve().then(() => loadPart(tool.id)).then(rows => {
        if (!Array.isArray(rows)) throw new Error('Unavailable shard');
        tool.findings = rows;
        statuses.set(tool.id, 'ready');
      }).catch(() => { statuses.set(tool.id, 'error'); });
      flights.set(tool.id, flight);
      return flight;
    }
    const show = (state, focus) => {
      shownHash = win.location.hash;
      node.innerHTML = page(data, state, { base: '#', profile: 'index.html#/mreza/', shardStates: statuses });
      if (!focus) return;
      if (eventContextRoute(state)) {
        const target = node.querySelector('[data-lupa-event-target]');
        if (target) {
          target.focus({ preventScroll: true });
          target.scrollIntoView();
        }
      } else if (state.trag) { const hit = win.document.getElementById(state.trag); if (hit) hit.scrollIntoView(); }
    };
    const render = () => {
      const hash = win.location.hash;
      const state = params(hash);
      const at = ++generation;
      if (invalidTool(data, state)) return show(state, false);
      if (!statuses || !Array.isArray(data?.tools) || !data.tools.length) return show(state, true);
      const event = eventContextRoute(state);
      const chosen = data.tools.find(t => t.id === (event ? 'dogadjaj' : state.alat));
      const filtered = Boolean(state.trag || state.q || state.nivo || state.organ);
      const overview = !event && (state.alat === OVERVIEW || (!chosen && !filtered));
      const all = (state.q && !state.trag) || (!overview && !event && !chosen && state.trag);
      const needed = all ? data.tools : overview ? [] : chosen ? [chosen] : event || state.alat ? [] : data.tools.slice(0,1);
      const jobs = needed.map(ensure);
      if (!needed.some(t => statuses.get(t.id) === 'loading')) return show(state, true);
      show(state, false);
      Promise.all(jobs).then(() => {
        if (at !== generation || hash !== win.location.hash) return;
        const selector = '[data-lupa-form] input[name="q"]';
        const input = node.querySelector(selector);
        const draft = input && {value:input.value, focused:win.document.activeElement===input,
          start:input.selectionStart, end:input.selectionEnd, direction:input.selectionDirection};
        show(state, true);
        const next = draft && node.querySelector(selector);
        if (next) {
          next.value = draft.value;
          if (draft.focused) next.focus({preventScroll:true});
          if (Number.isInteger(draft.start) && Number.isInteger(draft.end))
            next.setSelectionRange(draft.start, draft.end, draft.direction || 'none');
        }
      });
    };
    node.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-lupa-form]');
      if (!form) return;
      event.preventDefault();
      if (invalidTool(data, params(win.location.hash))) return;
      const q = form.elements.q.value.trim();
      // Претрага са прегледа остаје на прегледу, ма шта да је било у адреси.
      win.location.hash = form.dataset.lupaForm === OVERVIEW
        ? link('', { alat: OVERVIEW, q }, {})
        : link('', params(win.location.hash), { q, trag: '', n: PAGE });
    });
    node.addEventListener('click', (event) => {
      const button = event.target.closest && event.target.closest('[data-lupa-export]');
      if (!button || win.location.hash !== shownHash || (node.contains && !node.contains(button))) return;
      const state = params(win.location.hash);
      if (invalidTool(data, state)) return;
      const tool = data.tools.find((t) => t.id === button.dataset.lupaExport);
      if (!tool || (statuses && (statuses.get(tool.id) !== 'ready' || win.location.hash !== shownHash))) return;
      const { shown, hasMore } = selection(tool, state);
      const allMatching = button.hasAttribute?.('data-lupa-export-all') === true;
      if (!shown.length || (allMatching && !hasMore)) return;
      const blob = new win.Blob([JSON.stringify(exportTool(data, tool, state, allMatching), null, 1) + '\n'], { type: 'application/json' });
      const url = win.URL.createObjectURL(blob);
      const a = win.document.createElement('a');
      a.href = url; a.download = `lupa-${tool.id}${allMatching ? "-svi" : ""}.json`;
      win.document.body.appendChild(a); a.click(); a.remove();
      win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
    });
    win.addEventListener('hashchange', render);
    render();
  }

  return { PAGE, LEVELS, esc, safeHref, srDate, params, link, select, exportTool, page, mount };
});
