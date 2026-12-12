/* Имовина кроз године: визуелни преглед пријава по профилу особе.
   Сопствени модул (образац home-graph.js): чита DOSIJE_DATA и DOSIJE_ASSET_LOGIC,
   не мења податке ни приказ главне апликације. Без библиотека, чист SVG.
   Изворне бројке остају из пријава; ово није процена вредности. */
(function (global) {
  'use strict';
  const SECTION_ID = 'asset-timeline-section';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* Приказ прихода из пријаве ("1,31 mil. RSD", "711.051 RSD", "0 RSD", "-") у број.
     Српски облик: тачка раздваја хиљаде, зарез децимале. Непознато је null, не нула. */
  function parseIncome(display) {
    const raw = String(display == null ? '' : display).trim();
    if (!raw || raw === '-') return null;
    const m = raw.match(/^([\d.,]+)\s*(mil\.?)?\s*RSD$/i);
    if (!m) return null;
    let num = m[1];
    if (num.includes(',') && num.includes('.')) num = num.replace(/\./g, '').replace(',', '.');
    else if (num.includes(',')) num = num.replace(/\./g, '').replace(',', '.');
    else if ((num.match(/\./g) || []).length && /\.\d{3}(\.|$)/.test(num)) num = num.replace(/\./g, '');
    const value = Number(num);
    if (!Number.isFinite(value)) return null;
    return m[2] ? value * 1e6 : value;
  }

  /* Приказ броја (возила) из пријаве; "-" и празно остају null (није нула). */
  function parseCount(display) {
    if (Number.isFinite(display)) return Number(display);
    const raw = String(display == null ? '' : display).trim();
    if (!raw || raw === '-') return null;
    const m = raw.match(/^\d+$/);
    return m ? Number(raw) : null;
  }

  /* Пријаве једне особе: пун хронолошки низ из assetDeclarations, или само
     последња пријава из registrySummary када пун запис није у извозу.
     Излаз null када особа нема ниједну пријаву у учитаним подацима. */
  function collectReports(D, entityId) {
    if (!D || !entityId) return null;
    const entity = (D.entities || []).find(e => e && e.id === entityId && e.type === 'person');
    if (!entity) return null;
    const profiles = D.assetDeclarations && Array.isArray(D.assetDeclarations.profiles) ? D.assetDeclarations.profiles : [];
    const profile = profiles.find(p => p && p.entityId === entityId);
    if (profile && Array.isArray(profile.reports) && profile.reports.length) {
      const seen = new Set(), reports = [];
      for (const r of profile.reports) {
        if (!r || !r.filedAt || seen.has(r.id)) continue;
        seen.add(r.id); reports.push(r);
      }
      if (reports.length) return { scope: 'full', reports, officialId: profile.officialId != null ? String(profile.officialId) : (entity.registryRecord ? String(entity.registryRecord.id) : null), reportCount: reports.length, methodologyUrl: D.assetDeclarations.methodologyUrl || null };
    }
    const summary = entity.registrySummary, latest = summary && summary.latestReport;
    if (latest && latest.filedAt) {
      return { scope: 'latest', reports: [latest], officialId: entity.registryRecord ? String(entity.registryRecord.id) : null, reportCount: summary.reportCount || 1, methodologyUrl: (D.assetDeclarations && D.assetDeclarations.methodologyUrl) || null };
    }
    return null;
  }

  /* Модел колона: једна колона по пријави, поређано по датуму подношења па по броју.
     Вредности остају сирове за приказ; бројеви служе само за висину траке. */
  function timelineModel(collected) {
    const reports = [...(collected && collected.reports || [])]
      .sort((a, b) => String(a.filedAt).localeCompare(String(b.filedAt)) || String(a.id).localeCompare(String(b.id)));
    const yearSeen = new Set();
    const columns = reports.map(r => {
      const year = String(r.filedAt).slice(0, 4);
      const repeat = yearSeen.has(year); yearSeen.add(year);
      return {
        id: r.id,
        filedAt: r.filedAt,
        year,
        label: repeat ? String(r.filedAt).slice(5, 7).replace(/^0/, '') + '.' + year.slice(2) : year,
        propertyCount: Number.isFinite(r.propertyCount) ? Number(r.propertyCount) : null,
        vehicles: parseCount(r.vehiclesDisplay),
        income: parseIncome(r.annualIncomeDisplay),
        incomeDisplay: String(r.annualIncomeDisplay == null ? '-' : r.annualIncomeDisplay).replace('mil.', 'милиона'),
        vehiclesDisplay: r.vehiclesDisplay == null ? '-' : String(r.vehiclesDisplay),
        sourceUrl: r.sourceUrl || r.originalUrl || null,
        originalUrl: r.originalUrl || null
      };
    });
    return { scope: collected.scope, reportCount: collected.reportCount, officialId: collected.officialId, methodologyUrl: collected.methodologyUrl, columns };
  }

  const ROWS = [
    { key: 'propertyCount', label: 'Непокретности', hint: 'број из пријаве', cls: 'at-bar-prop' },
    { key: 'vehicles', label: 'Возила', hint: 'број из пријаве', cls: 'at-bar-veh' },
    { key: 'income', label: 'Годишњи приход', hint: 'приказ пријаве', cls: 'at-bar-inc' }
  ];

  /* Чист SVG: три врсте трака поређане по годинама пријава, без библиотека.
     Свака колона је веза ка приказу те пријаве у огледалу извора. */
  function buildSvg(model) {
    const cols = model.columns;
    if (!cols.length) return '';
    const LABEL_W = 148, COL_W = 24, BAR_W = 14, ROW_H = 44, ROW_TOP = 6, AXIS_H = 24;
    const W = LABEL_W + cols.length * COL_W + 10;
    const H = ROW_TOP + ROWS.length * ROW_H + AXIS_H;
    const maxOf = key => Math.max(1, ...cols.map(c => (c[key] == null ? 0 : c[key])));
    const maxes = {}; for (const r of ROWS) maxes[r.key] = maxOf(r.key);
    const rowBase = i => ROW_TOP + i * ROW_H + ROW_H - 12;
    let out = `<svg class="at-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Траке по пријавама: број непокретности, број возила и годишњи приход по приказу, од ${esc(cols[0].year)}. до ${esc(cols[cols.length - 1].year)}. Свака колона води на извор пријаве.">`;
    out += `<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"></rect>`;
    for (let i = 0; i < ROWS.length; i++) {
      const r = ROWS[i], base = rowBase(i);
      out += `<text class="at-row-label" x="${LABEL_W - 10}" y="${base - 4}" text-anchor="end">${esc(r.label)} <tspan class="at-row-hint">${esc(r.hint)}</tspan></text>`;
      out += `<line class="at-baseline" x1="${LABEL_W}" y1="${base}" x2="${W - 8}" y2="${base}"></line>`;
    }
    const fmtDate = s => { const p = String(s).split('-'); return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}.` : String(s); };
    cols.forEach((c, i) => {
      const x0 = LABEL_W + i * COL_W + (COL_W - BAR_W) / 2;
      const title = `Пријава поднета ${esc(fmtDate(c.filedAt))}.\nНепокретности (по пријави): ${c.propertyCount == null ? 'није наведено' : c.propertyCount}\nВозила (по пријави): ${c.vehicles == null ? 'није наведено' : c.vehicles}\nГодишњи приход по приказу: ${esc(c.incomeDisplay)}\nКлик води на приказ пријаве у огледалу извора.`;
      let bars = `<g><title>${title}</title>`;
      ROWS.forEach((r, ri) => {
        const base = rowBase(ri), v = c[r.key], max = maxes[r.key];
        if (v == null) bars += `<rect class="at-bar at-bar-unknown ${r.cls}" x="${x0.toFixed(1)}" y="${base - 5}" width="${BAR_W}" height="5" rx="1"></rect>`;
        else if (v === 0) bars += `<line class="at-zero" x1="${x0.toFixed(1)}" y1="${base - 3}" x2="${(x0 + BAR_W).toFixed(1)}" y2="${base - 3}"></line>`;
        else {
          const h = Math.max(3, Math.round(v / max * (ROW_H - 18)));
          bars += `<rect class="at-bar ${r.cls}" x="${x0.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${BAR_W}" height="${h}" rx="2"></rect>`;
        }
      });
      bars += `<rect class="at-hit" x="${(LABEL_W + i * COL_W).toFixed(1)}" y="0" width="${COL_W}" height="${H - AXIS_H + 2}"></rect></g>`;
      const href = c.sourceUrl ? `<a class="at-col" href="${esc(c.sourceUrl)}" target="_blank" rel="noopener noreferrer">${bars}</a>` : `<g class="at-col">${bars}</g>`;
      out += href;
      out += `<text class="at-year" x="${(LABEL_W + i * COL_W + COL_W / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(c.label)}</text>`;
    });
    out += '</svg>';
    return out;
  }

  /* Цео блок за профил; празан низ када нема пријава (не исцртава се). */
  function buildSection(D, entityId) {
    const collected = collectReports(D, entityId);
    if (!collected) return '';
    const model = timelineModel(collected);
    if (!model.columns.length) return '';
    const svg = buildSvg(model);
    const legend = ROWS.map(r => `<li><i class="at-swatch ${r.cls}" aria-hidden="true"></i><span>${esc(r.label)} <small>${esc(r.hint)}</small></span></li>`).join('');
    const years = model.columns.map(c => `<li><span class="at-year-cell">${esc(c.label)}</span><span>${c.propertyCount == null ? '?' : c.propertyCount} непокретности · ${esc(c.vehiclesDisplay)} возила · приход по приказу ${esc(c.incomeDisplay)}</span><span>${c.sourceUrl ? `<a href="${esc(c.sourceUrl)}" target="_blank" rel="noopener noreferrer">пријава у огледалу</a>` : ''}${c.originalUrl ? ` · <a href="${esc(c.originalUrl)}" target="_blank" rel="noopener noreferrer">оригинал Агенције</a>` : ''}</span></li>`).join('');
    const first = model.columns[0], last = model.columns[model.columns.length - 1];
    const scopeNote = model.scope === 'latest'
      ? `У учитаном извозу постоји само последња пријава за ову особу, па је приказана једна година. Извор наводи укупно ${model.reportCount} пријава у профилу.` +
        (model.officialId ? ` Цео запис регистра: <a href="#/registar-imovine/person/${esc(model.officialId)}">имовина, приходи и историја пријава</a>.` : '')
      : `Приказано ${model.columns.length} пријава поднетих од ${esc(first.year)}. до ${esc(last.year)}.`;
    const methodology = model.methodologyUrl ? ` · <a href="${esc(model.methodologyUrl)}" target="_blank" rel="noopener noreferrer">Методологија извора</a>` : '';
    return `<section id="${SECTION_ID}" class="at-root" aria-label="Имовина кроз године: преглед пријава по години">
      <div class="at-head">
        <div class="at-eyebrow">ПРИЈАВЉЕНА ИМОВИНА · ХРОНОЛОГИЈА ПРИЈАВА</div>
        <h3>Имовина кроз године</h3>
        <p class="at-lead">${scopeNote} Свака колона је засебна пријава; клик на годину води на извор пријаве.${methodology}</p>
      </div>
      <div class="at-chart"><p class="at-chart-hint">На телефону повуците график лево или десно да видите све године.</p>${svg}<ul class="at-legend">${legend}</ul></div>
      <details class="at-years"><summary>Пријаве годину по годину, са изворима</summary><ol>${years}</ol></details>
      <ul class="at-notes">
        <li>Пријаве су поднете на различите датуме; ово није једновремено стање имовине.</li>
        <li>Бројке су из пријава (број непокретности, број возила, годишњи приход по приказу извора) и нису процене вредности.</li>
        <li>Пријављена имовина није доказ кривице; присуство у регистру не означава кривицу ни одговорност.</li>
      </ul>
    </section>`;
  }

  const api = { SECTION_ID, parseIncome, parseCount, collectReports, timelineModel, buildSvg, buildSection };
  global.DOSIJE_ASSET_TIMELINE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* Приказ у прегледачу: чека податке и профилну руту, не баца грешке без пријава. */
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const PROFILE_HASH = /^#\/osoba\/([^/?&]+)/;
  let waiting = false;
  const ready = () => !!(window.DOSIJE_DATA && Array.isArray(window.DOSIJE_DATA.entities));
  const remove = () => { const old = document.getElementById(SECTION_ID); if (old) old.remove(); };
  function mount() {
    remove();
    const m = location.hash.match(PROFILE_HASH);
    if (!m) return;
    if (!ready()) {
      if (!waiting) { waiting = true; window.addEventListener('load', mount); setTimeout(mount, 500); setTimeout(mount, 1500); }
      return;
    }
    try {
      const html = buildSection(window.DOSIJE_DATA, decodeURIComponent(m[1]));
      if (!html) return;
      const profileHost = document.querySelector('[data-profile-asset-timeline]');
      if (profileHost) {
        profileHost.innerHTML = html;
        profileHost.parentElement.hidden = false;
        return;
      }
      const host = document.querySelector('.profile-header') || document.querySelector('main#main');
      if (!host) return;
      host.insertAdjacentHTML(host.classList && host.classList.contains('profile-header') ? 'afterend' : 'beforeend', html);
    } catch (e) { /* подаци или DOM нису спремни; не прекидамо остатак странице */ }
  }
  window.addEventListener('hashchange', mount);
  if (typeof MutationObserver === 'function') {
    const app = document.getElementById('app');
    if (app) new MutationObserver(() => {
      const m = location.hash.match(PROFILE_HASH);
      if (m && ready() && !document.getElementById(SECTION_ID) && (document.querySelector('.profile-header') || document.querySelector('[data-profile-asset-timeline]'))) mount();
    }).observe(app, { childList: true, subtree: true });
  }
  mount();
})(typeof window !== 'undefined' ? window : globalThis);
