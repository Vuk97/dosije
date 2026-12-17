/* Full asset-declaration view and "inconsistencies to check" for one official's register profile.
   Input: the register profile record (registry-profiles/person-<id>.json.gz), optionally detail
   records of other declarations. Figures are shown as the register display gives them; checks
   compare those figures only. A check is a question for editors, never a finding of wrongdoing. */
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_ASSET_DECLARATIONS_VIEW = api;
})(globalThis, () => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const safeUrl = value => {
    try { const url = new URL(String(value)); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  const link = (url, text) => { const href = safeUrl(url); return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>` : ''; };
  const FILING = {
    'Stupanje na javnu funkciju': 'Ступање на функцију', 'Promene u toku vršenja funkcije': 'Промене током функције',
    'Prestanak javne funkcije': 'Престанак функције', 'Promene posle prestanka funkcije': 'Промене после престанка', Nepoznat: 'Врста није наведена',
  };
  const filing = value => FILING[value] || value || 'Врста није наведена';
  const DAY = 86400000;
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
  const addDays = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

  /* "1.230 m²" -> 1230, "99,9 m²" -> 99.9, "-" -> null */
  function parseArea(text) {
    const m = String(text ?? '').match(/^\s*([\d.]+(?:,\d+)?)\s*m²\s*$/);
    return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null;
  }
  /* "3,13 mil. RSD" -> 3130000, "117.631 RSD" -> 117631, "-" -> null */
  function parseIncome(text) {
    const s = String(text ?? '').trim();
    let m = s.match(/^([\d.]+(?:,\d+)?)\s*mil\.\s*RSD$/);
    if (m) return Math.round(Number(m[1].replace(/\./g, '').replace(',', '.')) * 1e6);
    m = s.match(/^([\d.]+)\s*RSD$/);
    return m ? Number(m[1].replace(/\./g, '')) : null;
  }
  const count = value => { const n = Number(value); return Number.isFinite(n) ? n : null; };
  const incomeText = text => (!text || text === '-') ? 'приход није наведен' : String(text).replace('mil.', 'мил.');
  const plural = (n, one, few, many) => { const t = n % 100, u = n % 10; return u === 1 && t !== 11 ? one : u >= 2 && u <= 4 && (t < 12 || t > 14) ? few : many; };
  const day = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${Number(m[3])}. ${Number(m[2])}. ${m[1]}.` : String(iso || ''); };

  function ordered(record) {
    return (Array.isArray(record?.reports) ? record.reports : []).filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(r.filedAt || ''))
      .slice().sort((a, b) => a.filedAt.localeCompare(b.filedAt) || String(a.id).localeCompare(String(b.id)));
  }

  /* Computed checks. Each: {kind, title, detail, reports:[ids], date}. */
  function checks(record, {asOf = new Date().toISOString().slice(0, 10)} = {}) {
    const reports = ordered(record), out = [];
    for (let i = 1; i < reports.length; i++) {
      const a = reports[i - 1], b = reports[i];
      const parts = [], drops = [], missing = [];
      for (const [key, label] of [['buildingsDisplay', 'објекти'], ['landDisplay', 'земљиште']]) {
        const x = parseArea(a[key]), y = parseArea(b[key]);
        if (x !== null && y === null && (count(b.propertyCount) || 0) > 0) { missing.push(`${label} ${a[key]} → без површине`); continue; }
        const xs = x ?? 0, ys = y ?? 0;
        if (!(x === null && (count(a.propertyCount) || 0) > 0) && ys - xs >= 100 && ys >= 1.5 * xs) parts.push(`${label} ${a[key] || '-'} → ${b[key] || '-'}`);
        if (y !== null && xs - ys >= 100 && ys <= 0.5 * xs) drops.push(`${label} ${a[key] || '-'} → ${b[key] || '-'}`);
      }
      const pa = count(a.propertyCount), pb = count(b.propertyCount);
      if (pa !== null && pb !== null && pb - pa >= 2) parts.push(`непокретности ${pa} → ${pb}`);
      if (pa !== null && pb !== null && pa - pb >= 2) drops.push(`непокретности ${pa} → ${pb}`);
      const span = `${day(a.filedAt)} → ${day(b.filedAt)}`;
      const income = `Годишњи приход по пријавама: ${incomeText(a.annualIncomeDisplay)} → ${incomeText(b.annualIncomeDisplay)}.`;
      if (parts.length) out.push({kind: 'growth', date: b.filedAt, reports: [a.id, b.id], title: 'Скок имовине између две узастопне пријаве',
        detail: `${span}: ${parts.join(', ')}. ${income} Проверити основ стицања (куповина, наслеђе, поклон, изградња) у пријави.`});
      if (missing.length) out.push({kind: 'no-area', date: b.filedAt, reports: [a.id, b.id], title: 'Површина нестала из приказа',
        detail: `${span}: ${missing.join(', ')}, а пријава и даље наводи ${b.propertyCount} непокретности. Проверити оригинал пријаве код Агенције.`});
      if (drops.length) out.push({kind: 'drop', date: b.filedAt, reports: [a.id, b.id], title: 'Ставке нестале између две узастопне пријаве',
        detail: `${span}: ${drops.join(', ')}. Проверити да ли је отуђење наведено и коме је имовина прешла.`});
    }
    const filed = reports.map(r => r.filedAt);
    const near = (iso, before, after) => filed.some(d => d >= addDays(iso, -before) && d <= addDays(iso, after));
    const seen = new Set(), fns = (Array.isArray(record?.functions) ? record.functions : []).filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f?.from || ''));
    const otherActive = (f, iso) => fns.some(g => g !== f && g.from <= iso && (!g.to || g.to >= addDays(iso, -31)));
    const continues = (f, iso) => fns.some(g => g !== f && g.from <= addDays(iso, 31) && (!g.to || g.to > iso));
    /* already a declarant: an earlier filing and no exit filing since */
    const declarant = iso => { const prior = reports.filter(r => r.filedAt < addDays(iso, -30)); return prior.length > 0 && prior[prior.length - 1].filingType !== 'Prestanak javne funkcije'; };
    for (const f of fns) {
      const role = f.displayRole || f.role || 'функција', org = f.organizationName || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(f.from || '') && f.from >= '2010-01-01' && days(f.from, asOf) > 120 && !otherActive(f, f.from) && !declarant(f.from) && !near(f.from, 30, 90)) {
        const key = 'in' + f.from;
        if (!seen.has(key)) { seen.add(key); out.push({kind: 'no-entry', date: f.from, reports: [], title: 'Нема пријаве после ступања на функцију',
          detail: `${role}${org ? ', ' + org : ''}, од ${day(f.from)}: функционер тада није имао другу функцију у регистру, а у приказу нема пријаве од 30 дана пре до 90 дана после тог датума.`}); }
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(f.to || '') && f.to >= '2010-01-01' && f.to <= asOf && days(f.to, asOf) > 120 && !continues(f, f.to) && !near(f.to, 30, 90)) {
        const key = 'out' + f.to;
        if (!seen.has(key)) { seen.add(key); out.push({kind: 'no-exit', date: f.to, reports: [], title: 'Нема пријаве после престанка функције',
          detail: `${role}${org ? ', ' + org : ''}, до ${day(f.to)}: после тога у регистру нема друге функције, а у приказу нема пријаве од 30 дана пре до 90 дана после тог датума.`}); }
      }
    }
    const latest = reports[reports.length - 1];
    if (latest && !out.some(c => c.kind === 'no-area' && c.reports.includes(latest.id)) && (count(latest.propertyCount) || 0) > 0 && !parseArea(latest.buildingsDisplay) && !parseArea(latest.landDisplay))
      out.push({kind: 'no-area', date: latest.filedAt, reports: [latest.id], title: 'Непокретности без површине',
        detail: `Пријава од ${day(latest.filedAt)} наводи ${latest.propertyCount} непокретности, а приказ не даје површину објеката ни земљишта.`});
    return out.sort((x, y) => y.date.localeCompare(x.date));
  }

  function historyTable(record, base) {
    const rows = ordered(record).reverse().map(r => `<tr><th scope="row"><a href="${esc(base)}/prijava/${esc(r.id)}">${esc(day(r.filedAt))}</a></th>` +
      `<td>${esc(filing(r.filingType))}</td><td>${esc(r.propertyCount ?? '-')}</td><td>${esc(r.buildingsDisplay || '-')}</td><td>${esc(r.landDisplay || '-')}</td>` +
      `<td>${esc(r.vehiclesDisplay || '-')}</td><td>${esc(incomeText(r.annualIncomeDisplay))}</td><td>${link(r.originalUrl, 'Агенција')} ${link(r.sourceUrl, 'приказ')}</td></tr>`).join('');
    return rows ? `<div class="adv-table" tabindex="0" role="region" aria-label="Све пријаве кроз године"><table><thead><tr><th scope="col">Пријава</th><th scope="col">Врста</th><th scope="col">Непокретности</th>` +
      `<th scope="col">Објекти</th><th scope="col">Земљиште</th><th scope="col">Возила</th><th scope="col">Годишњи приход</th><th scope="col">Извор</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p>Регистар не приказује ниједну пријаву за овај профил.</p>';
  }

  function table(title, headers, rows, empty) {
    if (!rows.length) return `<section class="adv-cat"><h4>${esc(title)}</h4><p class="adv-empty">${esc(empty)}</p></section>`;
    return `<section class="adv-cat"><h4>${esc(title)} (${rows.length})</h4><div class="adv-table" tabindex="0" role="region" aria-label="${esc(title)}"><table><thead><tr>${headers.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>` +
      `<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  }

  function declaration(detail) {
    const tables = detail?.publicDetailTables || {};
    const status = key => tables[key]?.status;
    const rowsOf = key => (Array.isArray(tables[key]?.rows) ? tables[key].rows : []);
    const props = (Array.isArray(detail?.propertyItems) ? detail.propertyItems : []).map(p => [p.typeDisplay, p.areaDisplay, p.shareDisplay, p.acquisitionDisplay, p.firstReportedDisplay]);
    const income = (Array.isArray(tables.income?.entries) && tables.income.entries.length ? tables.income.entries.map(e => [
      [e.roleDisplay, e.payerDisplay].filter(x => x && x !== '-').join(', '), e.periodDisplay, e.budgetSourceDisplay, e.amountDisplay, e.annualDisplay]) : rowsOf('income').map(r => [r[0], '', r[1], r[2], r[3]]));
    const notReported = key => status(key) === 'EMPTY_REPORTED' ? 'Пријава наводи да нема ставки у овој категорији.' : 'Приказ извора нема ову табелу за ову пријаву.';
    return table('Непокретности', ['Врста и опис', 'Површина', 'Удео', 'Основ стицања', 'У пријавама од'], props, 'Приказ извора нема ставке непокретности за ову пријаву.') +
      table('Приходи по извору', ['Функција и исплатилац', 'Период', 'Извор', 'Износ', 'Годишње'], income, notReported('income')) +
      table('Возила', ['Марка и модел', 'Врста', 'Годиште', 'Основ стицања', 'У пријавама од'], rowsOf('vehicles'), notReported('vehicles')) +
      table('Акције и удели', ['Правно лице', 'Врста', 'Број / удео', 'Номинална вредност'], rowsOf('securities'), notReported('securities')) +
      '<p class="adv-note">Штедња и депозити, кредити, поклони и имовина супружника и деце нису у прегледаном приказу извора. Тамо где их Агенција објављује, види се у оригиналној пријави.</p>';
  }

  function checksSection(record, opts) {
    const list = checks(record, opts);
    const intro = '<p class="adv-note">Свака ставка је питање за проверу које рачунар издваја из бројева у пријавама. Није доказ незаконитог стицања, пропуста ни кривице. Чека уредничку проверу.</p>';
    if (!list.length) return `<section class="adv-checks"><h3>Нелогичности за проверу</h3>${intro}<p>Правила нису издвојила ниједно питање за овај профил.</p></section>`;
    const items = list.map(c => `<li class="adv-check adv-${esc(c.kind)}"><strong>${esc(c.title)}</strong> <small>· чека уредничку проверу</small><p>${esc(c.detail)}</p>` +
      (c.reports.length ? `<small>Пријаве: ${c.reports.map(id => `<a href="${esc(opts.base)}/prijava/${esc(id)}">${esc(id)}</a>`).join(' · ')}</small>` : '') + '</li>').join('');
    return `<section class="adv-checks"><h3>Нелогичности за проверу (${list.length})</h3>${intro}<ol>${items}</ol>` +
      '<details><summary>Како се рачуна</summary><ul><li>Скок: између две узастопне пријаве површина објеката или земљишта порасте бар 100 m² и бар 50%, или број непокретности порасте бар за два.</li>' +
      '<li>Нестале ставке: исти праг у паду.</li><li>Пријава после ступања или престанка: функционер улази у јавну функцију или из ње излази (нема друге активне функције у регистру), а нема пријаве од 30 дана пре до 90 дана после тог датума. Само функције од 2010.</li>' +
      '<li>Непокретности без површине: последња пријава наводи непокретности без површине.</li><li>Упоређују се само бројеви како их приказ регистра даје. Вредност имовине се не процењује.</li></ul></details></section>';
  }

  function render(record, {base = '#/registar-imovine/person/' + (record?.id || ''), asOf} = {}) {
    const reports = ordered(record), latest = reports[reports.length - 1];
    if (!latest) return '<section class="asset-full"><p>Регистар не приказује ниједну пријаву за овај профил.</p></section>';
    const first = reports[0];
    const growth = [['propertyCount', 'Непокретности', v => count(v)], ['buildingsDisplay', 'Објекти', parseArea], ['landDisplay', 'Земљиште', parseArea], ['annualIncomeDisplay', 'Годишњи приход', parseIncome]]
      .map(([key, label, parse]) => `<div><span>${esc(label)}</span><strong>${esc(key === 'annualIncomeDisplay' ? incomeText(latest[key]) : latest[key] ?? '-')}</strong>` +
        `<small>${reports.length > 1 ? `${esc(first.filedAt.slice(0, 4))}: ${esc(key === 'annualIncomeDisplay' ? incomeText(first[key]) : first[key] ?? '-')}` : ''}</small></div>`).join('');
    const selected = record.selectedReportId && record.selectedReportId !== latest.id ? reports.find(r => r.id === record.selectedReportId) : latest;
    return `<section class="asset-full"><h3>Имовинске пријаве</h3><p class="adv-meta">${reports.length} ${plural(reports.length, 'пријава', 'пријаве', 'пријава')}, од ${esc(day(first.filedAt))} до ${esc(day(latest.filedAt))} ` +
      `Подаци су приказ јавног регистра Агенције за спречавање корупције преко огледала регистра; оригинал Агенције није независно проверен. ${link(latest.originalUrl, 'Последња пријава код Агенције')}</p>` +
      `<div class="adv-stats">${growth}</div>${checksSection(record, {base, asOf})}` +
      `<h3>Пријава ${esc(day(selected?.filedAt))}${selected ? ` · ${esc(filing(selected.filingType))}` : ''}</h3>${declaration(record)}` +
      `<h3>Све пријаве кроз године</h3>${historyTable(record, base)}</section>`;
  }

  return {render, checks, declaration, parseArea, parseIncome};
});
