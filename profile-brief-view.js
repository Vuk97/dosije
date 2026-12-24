/* Укратко из доказа: a short rule-derived brief at the top of every curated person and
   organisation profile, and the side-by-side comparison of two actors (#/uporedi?a=&b=).
   Data: profile-brief-data.js (window.DOSIJE_PROFILE_BRIEF) from scripts/build_profile_brief.py.
   Rules and confidence levels: docs/ukratko.md. Every sentence was computed at build time
   from public records and links to the exact case records and sources; none states guilt. */
(function (global) {
  'use strict';
  const LEVELS = ['visoka', 'srednja', 'niska'];
  const ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,179}$/;
  const INTERNAL = /^#\/(?:osoba|subjekt|slucaj|obrasci)(?:\/[A-Za-z0-9_.-]+)?(?:\?[a-z]+=[A-Za-z0-9_.-]+)?$/;
  // Lines shown before "Још у кратком прегледу": the rest stays one click away.
  const SHOWN = {funkcije: 3, predmeti: 4};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
  // A small profile record (light-scope.js) carries the brief of its own actor; the comparison reads the whole file.
  const data = own => {
    const payload = own || global.DOSIJE_PROFILE_BRIEF;
    return payload && payload.version === 1 && payload.actors && typeof payload.actors === 'object' ? payload : null;
  };
  const actorOf = (payload, id) => (ID.test(String(id || '')) && Object.hasOwn(payload.actors, id) ? payload.actors[id] : null);
  function ensureStyle() {
    const doc = global.document;
    if (!doc?.head || doc.querySelector?.('link[data-profile-brief-style]')) return;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'profile-brief.css';
    link.setAttribute('data-profile-brief-style', '1');
    doc.head.append(link);
  }
  function safeUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch {
      return null;
    }
  }
  function sdate(value) {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(value || ''));
    if (!m) return 'датум није наведен';
    if (m[3]) return `${Number(m[3])}. ${Number(m[2])}. ${m[1]}`;
    if (m[2]) return `${Number(m[2])}. ${m[1]}`;
    return m[1];
  }
  function bounds(value, end) {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(value || ''));
    if (!m) return null;
    const y = Number(m[1]);
    if (m[3]) return Date.UTC(y, Number(m[2]) - 1, Number(m[3]));
    if (m[2]) return end ? Date.UTC(y, Number(m[2]), 0) : Date.UTC(y, Number(m[2]) - 1, 1);
    return end ? Date.UTC(y, 11, 31) : Date.UTC(y, 0, 1);
  }
  const plural = (n, one, few, many) => {
    const t = n % 100, u = n % 10;
    return `${n} ${u === 1 && t !== 11 ? one : u >= 2 && u <= 4 && (t < 12 || t > 14) ? few : many}`;
  };
  const entityHref = actor => `#/${actor.r === 'osoba' ? 'osoba' : 'subjekt'}/`;
  function actorLink(payload, id) {
    const actor = actorOf(payload, id);
    return actor ? `<a href="${esc(entityHref(actor) + encodeURIComponent(id))}">${esc(actor.n)}</a>` : '';
  }
  function sourceLink(id, payload) {
    const source = payload.sources?.[id];
    const href = safeUrl(source?.url);
    if (!href) return '';
    const label = [source.publisher, source.title].filter(Boolean).join(': ') || new URL(href).hostname;
    return `<a class="brief-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  }
  function internalLink([href, label], payload) {
    if (typeof href !== 'string' || !INTERNAL.test(href)) return '';
    let text = label;
    const caseId = /^#\/slucaj\/([A-Za-z0-9_.-]+)/.exec(href)?.[1];
    if (!text && caseId) text = (payload.cases?.[caseId] || caseId) + (href.includes('?dogadjaj=') ? ' · запис' : '');
    return text ? `<a class="brief-link" href="${esc(href)}">${esc(text)}</a>` : '';
  }
  function evidence(line, payload) {
    const events = (line.e || []).filter(row => Array.isArray(row) && ID.test(String(row[0])) && Number.isSafeInteger(row[1]) && row[1] >= 0)
      .map(([caseId, index, day]) => `<a class="brief-event" href="#/slucaj/${encodeURIComponent(caseId)}?dogadjaj=${index}">Запис ${index + 1} · ${esc(sdate(day))}</a>`);
    const links = (line.l || []).map(row => internalLink(row, payload)).filter(Boolean);
    const sources = (line.s || []).map(id => sourceLink(id, payload)).filter(Boolean);
    const shown = sources.slice(0, 3);
    const more = sources.length > shown.length ? `<details><summary>Још извора (${sources.length - shown.length})</summary>${sources.slice(3).join('')}</details>` : '';
    return `<div class="brief-evidence">${links.length ? `<span class="brief-label">Види:</span>${links.join('')}` : ''}`
      + `${events.length ? `<span class="brief-label">Записи:</span>${events.join('')}` : ''}`
      + `${shown.length ? `<span class="brief-label">Извори:</span>${shown.join('')}${more}` : ''}</div>`;
  }
  function item(line, payload) {
    const kind = payload.kinds?.[line.k] || line.k;
    const level = LEVELS.includes(line.c) ? line.c : 'niska';
    return `<li class="brief-line" data-brief-kind="${esc(line.k)}" data-brief-confidence="${esc(level)}">`
      + `<div class="brief-meta"><span class="brief-kind">${esc(kind)}</span>`
      + `<span class="brief-confidence" data-level="${esc(level)}">Поузданост: ${esc(payload.confidence?.[level] || level)}</span></div>`
      + `<p>${esc(line.t)}</p>${evidence(line, payload)}</li>`;
  }
  function picker(payload, own, name, selected) {
    const groups = {person: [], other: []};
    for (const [id, actor] of Object.entries(payload.actors)) {
      if (id === own || !ID.test(id)) continue;
      (actor.t === 'person' ? groups.person : groups.other).push([id, actor.n]);
    }
    const options = list => list.sort((a, b) => a[1].localeCompare(b[1], 'sr')).map(([id, label]) => `<option value="${esc(id)}"${id === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');
    return `<select name="${esc(name)}" required><option value="">Изаберите профил…</option><optgroup label="Особе">${options(groups.person)}</optgroup><optgroup label="Организације">${options(groups.other)}</optgroup></select>`;
  }
  function compareControl(payload, id) {
    return `<form class="brief-compare" data-profile-compare="${esc(id)}" action="#/uporedi">`
      + `<label><span>Упореди са</span>${picker(payload, id, 'b', '')}</label><button type="submit">Упореди</button></form>`;
  }
  function renderProfile(id) {
    const payload = data(global.DOSIJE_DATA?.brief);
    const actor = payload && actorOf(payload, id);
    if (!actor || !Array.isArray(actor.lines) || !actor.lines.length) return '';
    ensureStyle();
    const lines = actor.lines.filter(line => line && typeof line.t === 'string');
    const seen = {};
    const visible = [], extra = [];
    for (const line of lines) {
      seen[line.k] = (seen[line.k] || 0) + 1;
      (seen[line.k] > (SHOWN[line.k] || Infinity) ? extra : visible).push(line);
    }
    const flags = [];
    if (actor.flags?.singleSource) flags.push('<span class="brief-flag" data-flag="single-source">Профил се ослања на један извор</span>');
    if (actor.flags?.namesakes) flags.push(`<span class="brief-flag" data-flag="namesake">Исто име: још ${Number(actor.flags.namesakes) || 0} ${Number(actor.flags.namesakes) === 1 ? 'запис' : 'записа'} у бази</span>`);
    return `<section class="profile-brief" aria-label="Укратко из доказа" data-profile-brief="${esc(id)}">`
      + `<header><div class="brief-eyebrow">УКРАТКО ИЗ ДОКАЗА</div><h2>Шта о овом профилу бележе јавни записи у бази</h2>`
      + `<p>${esc(payload.caution || '')} Пресек базе: ${esc(sdate(payload.asOf))}.</p>${flags.length ? `<div class="brief-flags">${flags.join('')}</div>` : ''}</header>`
      + `<ol class="brief-list">${visible.map(line => item(line, payload)).join('')}</ol>`
      + (extra.length ? `<details class="brief-more"><summary>Још у кратком прегледу: ${extra.length} ${extra.length === 1 ? 'реченица' : extra.length < 5 ? 'реченице' : 'реченица'} (функције и предмети)</summary><ol class="brief-list">${extra.map(line => item(line, payload)).join('')}</ol></details>` : '')
      + compareControl(payload, id)
      + `<p class="brief-foot"><a href="#/uporedi?a=${encodeURIComponent(id)}">Упоредни преглед два профила →</a></p></section>`;
  }
  function params(hash) {
    const query = String(hash || '').split('?').slice(1).join('?');
    const p = new URLSearchParams(query);
    const payload = data();
    const pick = key => {
      const value = p.get(key) || '';
      return payload && actorOf(payload, value) ? value : '';
    };
    return {a: pick('a'), b: pick('b')};
  }
  function span(office, asOf) {
    const start = bounds(office[2], false);
    const end = office[3] ? bounds(office[3], true) : bounds(asOf, true);
    return start === null || end === null || end < start ? null : [start, end];
  }
  function timeline(payload, ids) {
    const rows = ids.map(id => ({id, actor: payload.actors[id], offices: (payload.actors[id].offices || []).filter(o => Array.isArray(o) && span(o, payload.asOf))}));
    const spans = rows.flatMap(row => row.offices.map(o => span(o, payload.asOf)));
    if (!spans.length) return '<p class="brief-empty">Ни за један од два профила у бази нема уписаних јавних функција са датумом.</p>';
    const end = bounds(payload.asOf, true);
    const first = new Date(Math.min(...spans.map(s => s[0]))).getUTCFullYear();
    const last = new Date(end).getUTCFullYear();
    const lo = Date.UTC(first, 0, 1), hi = Date.UTC(last, 11, 31);
    const pct = t => Math.max(0, Math.min(100, ((t - lo) / (hi - lo)) * 100));
    const step = Math.max(1, Math.ceil((last - first + 1) / 8));
    const ticks = [];
    for (let y = first; y <= last; y += step) ticks.push(`<span class="brief-tick" style="left:${pct(Date.UTC(y, 0, 1)).toFixed(2)}%">${y}</span>`);
    const lanes = rows.map((row, n) => {
      const ends = [];  // concurrent offices go to separate tracks of the lane
      const bars = row.offices.slice().sort((x, y) => span(x, payload.asOf)[0] - span(y, payload.asOf)[0]).map(o => {
        const [s, e] = span(o, payload.asOf);
        let track = ends.findIndex(end => end < s);
        if (track < 0) track = ends.length;
        ends[track] = e;
        const label = `${o[0]}${o[1] ? ' (' + o[1] + ')' : ''}: ${sdate(o[2])} – ${o[3] ? sdate(o[3]) : 'без уписаног краја'}`;
        return `<span class="brief-bar${o[3] ? '' : ' open'}" data-side="${n ? 'b' : 'a'}" style="left:${pct(s).toFixed(2)}%;width:${Math.max(0.6, pct(e) - pct(s)).toFixed(2)}%;top:${(0.25 + track * 1.75).toFixed(2)}rem" title="${esc(label)}"><span>${esc(o[0])}</span></span>`;
      }).join('');
      return `<div class="brief-lane"><div class="brief-lane-name">${esc(row.actor.n)}</div><div class="brief-lane-track" style="height:${(0.5 + Math.max(1, ends.length) * 1.75).toFixed(2)}rem">${bars || '<span class="brief-lane-empty">нема уписаних функција</span>'}</div></div>`;
    }).join('');
    const lists = rows.map(row => `<div><h4>${esc(row.actor.n)}</h4>${row.offices.length ? `<ul>${row.offices.map(o => `<li>„${esc(o[0])}”${o[1] ? ' (' + esc(o[1]) + ')' : ''}: ${esc(sdate(o[2]))} – ${o[3] ? esc(sdate(o[3])) : 'без уписаног краја'} · поузданост: ${esc(payload.confidence?.[o[4]] || o[4])} ${(o[5] || []).map(id => sourceLink(id, payload)).join(' ')}</li>`).join('')}</ul>` : '<p>Нема уписаних јавних функција са датумом.</p>'}</div>`).join('');
    return `<figure class="brief-timeline" aria-label="Јавне функције током времена"><div class="brief-axis">${ticks.join('')}</div>${lanes}`
      + `<figcaption>Траке приказују уписане периоде јавних функција; отворена трака нема уписан крај и води се до пресека базе (${esc(sdate(payload.asOf))}).</figcaption></figure>`
      + `<details class="brief-office-list"><summary>Функције као списак, са изворима</summary><div class="brief-columns">${lists}</div></details>`;
  }
  function overlaps(payload, a, b) {
    const rows = [];
    for (const oa of payload.actors[a].offices || []) {
      for (const ob of payload.actors[b].offices || []) {
        const sa = span(oa, payload.asOf), sb = span(ob, payload.asOf);
        if (!sa || !sb || sa[0] > sb[1] || sb[0] > sa[1]) continue;
        const from = sa[0] >= sb[0] ? oa[2] : ob[2];
        const open = !oa[3] && !ob[3];
        const to = open ? null : (!oa[3] ? ob[3] : !ob[3] ? oa[3] : (sa[1] <= sb[1] ? oa[3] : ob[3]));
        rows.push(`<li>„${esc(oa[0])}”${oa[1] ? ' (' + esc(oa[1]) + ')' : ''} — ${esc(payload.actors[a].n)}; „${esc(ob[0])}”${ob[1] ? ' (' + esc(ob[1]) + ')' : ''} — ${esc(payload.actors[b].n)}: `
          + `периоди се преклапају ${open ? 'од ' + esc(sdate(from)) + ', без уписаног краја' : 'од ' + esc(sdate(from)) + ' до ' + esc(sdate(to))}.</li>`);
      }
    }
    return rows;
  }
  function renderCompare(hash) {
    const payload = data();
    if (!payload) return '<p role="status">Упоредни преглед није део овог издања.</p>';
    ensureStyle();
    const {a, b} = params(hash);
    const form = `<form class="brief-compare brief-compare-both" data-profile-compare="" action="#/uporedi">`
      + `<label><span>Први профил</span>${picker(payload, '', 'a', a)}</label><label><span>Други профил</span>${picker(payload, '', 'b', b)}</label><button type="submit">Упореди</button></form>`;
    const caution = `<p class="brief-caution">${esc(payload.compareCaution || '')}</p>`;
    if (!a || !b || a === b) return `<section class="brief-compare-page">${caution}${form}<p class="brief-empty">Изаберите два различита профила.</p></section>`;
    const A = payload.actors[a], B = payload.actors[b];
    const head = [a, b].map(id => {
      const actor = payload.actors[id];
      const notes = [];
      if (actor.flags?.singleSource) notes.push('профил се ослања на један извор');
      if (actor.flags?.namesakes) notes.push('у бази постоји запис са истим именом');
      return `<div class="brief-card"><h3>${actorLink(payload, id)}</h3><p>${plural((actor.offices || []).length, 'уписан период', 'уписана периода', 'уписаних периода')} функција · ${plural((actor.cases || []).length, 'предмет', 'предмета', 'предмета')} · ${plural((actor.patterns || []).length, 'образац', 'обрасца', 'образаца')}</p>${notes.length ? `<p class="brief-note">Пажња: ${esc(notes.join('; '))}.</p>` : ''}</div>`;
    }).join('');
    const bCases = new Map((B.cases || []).map(row => [row[0], row[1]]));
    const shared = (A.cases || []).filter(row => bCases.has(row[0])).map(([caseId, roleA]) => {
      const roleB = bCases.get(caseId);
      return `<li><a href="#/slucaj/${encodeURIComponent(caseId)}">${esc(payload.cases?.[caseId] || caseId)}</a><br><small>${esc(A.n)}: ${roleA ? '„' + esc(roleA) + '”' : 'улога на страници предмета'} · ${esc(B.n)}: ${roleB ? '„' + esc(roleB) + '”' : 'улога на страници предмета'}</small></li>`;
    });
    const bPatterns = new Set(B.patterns || []);
    const patterns = (A.patterns || []).filter(id => bPatterns.has(id) && ID.test(id)).map(id => {
      const [kind, level] = payload.patterns?.[id] || [];
      return `<li><a href="#/obrasci?obrazac=${encodeURIComponent(id)}">${esc(payload.patternKinds?.[kind] || kind || 'Образац')}</a> · поузданост: ${esc({high: 'висока', medium: 'средња', low: 'ниска'}[level] || level || '')}</li>`;
    });
    const common = overlaps(payload, a, b);
    const block = (title, rows, empty) => `<section class="brief-compare-block"><h3>${title} <b>${rows.length}</b></h3>${rows.length ? `<ul>${rows.join('')}</ul>` : `<p class="brief-empty">${empty}</p>`}</section>`;
    return `<section class="brief-compare-page" data-compare="${esc(a)}|${esc(b)}">${caution}${form}<div class="brief-cards">${head}</div>`
      + `<section class="brief-compare-block"><h3>Јавне функције током времена</h3>${timeline(payload, [a, b])}</section>`
      + block('Периоди функција који се преклапају', common, 'Уписани периоди функција ова два профила се не преклапају.')
      + block('Заједнички предмети', shared, 'У бази нема предмета у коме се оба профила воде као учесници.')
      + block('Заједнички обрасци', patterns, 'У подацима овог издања нема обрасца који обухвата оба профила.')
      + `<p class="brief-foot"><a href="#/uporedi?a=${encodeURIComponent(b)}&amp;b=${encodeURIComponent(a)}">Замени редослед</a></p></section>`;
  }
  function counts() {
    const payload = data();
    if (!payload) return null;
    const actors = Object.values(payload.actors);
    return {actors: actors.length, lines: actors.reduce((n, a) => n + (a.lines || []).length, 0)};
  }
  function onSubmit(event) {
    const form = event.target;
    if (!form?.matches?.('form[data-profile-compare]')) return;
    event.preventDefault();
    const own = form.getAttribute('data-profile-compare') || '';
    const a = own || form.elements?.a?.value || '';
    const b = form.elements?.b?.value || '';
    if (!ID.test(a) || !ID.test(b) || a === b) return;
    global.location.hash = `#/uporedi?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`;
  }
  if (global.document?.addEventListener && !global.DOSIJE_PROFILE_BRIEF_VIEW) global.document.addEventListener('submit', onSubmit);
  global.DOSIJE_PROFILE_BRIEF_VIEW = {renderProfile, renderCompare, params, counts, onSubmit};
})(typeof window === 'undefined' ? globalThis : window);
