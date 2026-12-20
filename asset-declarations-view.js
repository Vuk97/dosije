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
  const DAY = 86400000, LOW_INCOME = 1500000;
  const fmt = n => Number(n).toLocaleString('sr-RS');
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
  const addDays = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

  /* "1.230 m²" -> 1230, "99,9 m²" -> 99.9, "3,14 ha" -> 31400, "-" -> null. The register shows larger land in hectares. */
  const WHOLE = '[0-9]+|[0-9]{1,3}(?:\\.[0-9]{3})+';
  const DECIMAL = '(?:' + WHOLE + ')(?:,[0-9]+)?';
  const AREA = new RegExp('^\\s*(' + DECIMAL + ')\\s*(m²|ha)\\s*$');
  const MILLIONS = new RegExp('^(' + DECIMAL + ')\\s*mil\\.\\s*RSD$');
  const DINARS = new RegExp('^(' + WHOLE + ')\\s*RSD$');
  const numberFromDisplay = s => Number(s.replace(/\./g, '').replace(',', '.'));
  const finite = value => Number.isFinite(value) ? value : null;
  function parseArea(text) {
    const m = String(text ?? '').match(AREA);
    return m ? finite(Math.round(numberFromDisplay(m[1]) * (m[2] === 'ha' ? 10000 : 1) * 100) / 100) : null;
  }
  const blankArea = value => value == null || (typeof value === 'string' && ['', '-'].includes(value.trim()));
  const knownZeroArea = (value, properties) => blankArea(value)
    && (properties === 0 || (typeof properties === 'string' && properties.trim() === '0'));
  /* What the declaration itself says about items it lists for the first time after `since`: 'none' when every item was already
     listed, 'declared' when each new item is stated as inheritance, gift or restitution, 'other' otherwise. null when the record's
     item list is not the list of that report or an item has no first-listed date. */
  const listedOn = text => {
    const m = String(text ?? '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})\.?$/);
    const iso = m ? [m[3], m[2], m[1]].join('-') : '';
    return m && m[3] !== '0000' && Number.isFinite(Date.parse(iso))
      && new Date(iso).toISOString().slice(0, 10) === iso ? iso : null;
  };
  function newItemsBasis(record, report, since) {
    const items = Array.isArray(record?.propertyItems) ? record.propertyItems : [];
    if (!report || !items.length || record.reportStatus !== 'PARSED' || !/^[0-9a-f]{64}$/.test(record.sourceSha256 || '')
      || String(record.selectedReportId ?? '') !== String(report.id) || report.propertyCount !== items.length
      || record.reports.filter(r => String(r?.id) === String(report.id)).length !== 1) return null;
    const dated = items.map(p => listedOn(p?.firstReportedDisplay));
    if (dated.some(d => !d || d > report.filedAt)) return null;
    const fresh = items.filter((_, i) => dated[i] > since);
    return !fresh.length ? 'none' : fresh.every(p => DECLARED_BASIS.test(String(p.acquisitionDisplay ?? '').trim())) ? 'declared' : 'other';
  }
  const LAND_TYPE = /^(Njiva(?: \/ oranica Njiva)?|Građevinsko zemljište|Ostalo zemljište|Šuma|Voćnjak|Livada|Pašnjak|Vinograd)$/u;
  const BUILDING_TYPE = /^(Stan(?: dvosoban| garsonjera)?|Kuća(?: porodična)?|Garaža|Poslovni prostor|Vikendica|Pomoćni objekat|Stambeni objekat|Drugi objekat)$/u;
  const DECLARED_BASIS = /^(nasledstvo|poklon|restitucija)(?:\s*·\s*([0-9]{4}))?$/iu;
  const isLongAreaGrowth = (before, after) => after !== null && after - before >= 200 && after >= 2 * Math.max(before, 1);
  const validIso = iso => typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso)
    && iso.slice(0, 4) !== '0000' && Number.isFinite(Date.parse(iso))
    && new Date(iso).toISOString().slice(0, 10) === iso;
  const basisText = s => s.toLowerCase().trim().split(/\s+/u).join(' ');
  const exactArea = text => {
    const m = String(text ?? '').match(AREA);
    return m ? finite(numberFromDisplay(m[1]) * (m[2] === 'ha' ? 10000 : 1)) : null;
  };

  // Legacy custody and filing digests need not pin the same bytes. When a
  // filing-level attestation is supplied, require it to corroborate this report.
  function filingProofConsistent(record, report) {
    if (!Object.hasOwn(record, 'selectedReportParse') && !Object.hasOwn(report, 'filingSha256')) return true;
    const parsed = record.selectedReportParse;
    const digest = report.filingSha256;
    return typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)
      && parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      && Object.keys(parsed).length === 3 && ['reportId', 'filingSha256', 'status'].every(k => Object.hasOwn(parsed, k))
      && parsed.status === 'PARSED' && parsed.filingSha256 === digest
      && String(parsed.reportId ?? '') === String(report.id ?? '');
  }

  function explainedLongArea(record, report, since, key, before) {
    if (!validIso(since) || !validIso(report.filedAt) || since >= report.filedAt
      || newItemsBasis(record, report, since) === null || !filingProofConsistent(record, report)) return false;
    let total = 0, excluded = 0;
    for (const item of record.propertyItems) {
      const type = String(item.typeDisplay ?? '').trim();
      const split = type.indexOf(' udeo ');
      const label = split < 0 ? type : type.slice(0, split);
      const detail = split < 0 ? null : type.slice(split + ' udeo '.length);
      if (detail !== null && !/^[1-9]\d*\/[1-9]\d* · [^·\r\n]+(?:·\s*[0-9]{4})?$/u.test(detail)) return false;
      const kind = LAND_TYPE.test(label) ? 'landDisplay' : BUILDING_TYPE.test(label) ? 'buildingsDisplay' : null;
      if (kind === null) return false;
      if (kind !== key) continue;
      const basis = String(item.acquisitionDisplay ?? '').trim();
      if (detail !== null && basisText(detail.slice(detail.indexOf(' · ') + 3)) !== basisText(basis)) return false;
      const area = exactArea(item.areaDisplay);
      if (area === null || area <= 0) return false;
      total += area;
      const listed = listedOn(item.firstReportedDisplay);
      const declared = DECLARED_BASIS.exec(basis);
      if (listed > since && declared && (!declared[2] || (declared[2] >= since.slice(0, 4) && declared[2] <= listed.slice(0, 4)))) excluded += area;
    }
    const reported = exactArea(report[key]);
    return excluded > 0 && reported !== null && Math.abs(total - reported) <= 1e-6
      && !isLongAreaGrowth(before, reported - excluded);
  }

  /* "3,13 mil. RSD" -> 3130000, "117.631 RSD" -> 117631, "-" -> null */
  function parseIncome(text) {
    const s = String(text ?? '').trim();
    const million = s.match(MILLIONS);
    if (million) return finite(Math.round(numberFromDisplay(million[1]) * 1e6));
    const dinars = s.match(DINARS);
    return dinars ? finite(numberFromDisplay(dinars[1])) : null;
  }
  const count = value => {
    if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value.trim()))) return null;
    const n = Number(value);
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  };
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
      const pa = count(a.propertyCount), pb = count(b.propertyCount);
      for (const [key, label] of [['buildingsDisplay', 'објекти'], ['landDisplay', 'земљиште']]) {
        const x = parseArea(a[key]), y = parseArea(b[key]);
        if (x !== null && y === null && pb > 0) { missing.push(`${label} ${a[key]} → без површине`); continue; }
        const xs = x ?? 0, ys = y ?? 0;
        if ((x !== null || knownZeroArea(a[key], a.propertyCount)) && y !== null && ys - xs >= 100 && ys >= 1.5 * xs) parts.push(`${label} ${a[key] || '-'} → ${b[key] || '-'}`);
        if (y !== null && xs - ys >= 100 && ys <= 0.5 * xs) drops.push(`${label} ${a[key] || '-'} → ${b[key] || '-'}`);
      }
      if (pa !== null && pb !== null && pb - pa >= 2) parts.push(`непокретности ${pa} → ${pb}`);
      if (pa !== null && pb !== null && pa - pb >= 2) drops.push(`непокретности ${pa} → ${pb}`);
      const span = `${day(a.filedAt)} → ${day(b.filedAt)}`;
      const income = `Годишњи приход по пријавама: ${incomeText(a.annualIncomeDisplay)} → ${incomeText(b.annualIncomeDisplay)}.`;
      const basis = parts.length && filingProofConsistent(record, b) ? newItemsBasis(record, b, a.filedAt) : null;
      if (parts.length && basis !== 'none') out.push({kind: 'growth', date: b.filedAt, reports: [a.id, b.id], title: 'Скок имовине између две узастопне пријаве', ...(basis === 'declared' ? {basis} : {}),
        detail: `${span}: ${parts.join(', ')}. ${income} ` + (basis === 'declared' ? 'Пријава за све ставке наведене први пут после претходне пријаве као основ наводи наслеђе, поклон или реституцију.'
          : 'Проверити основ стицања (куповина, наслеђе, поклон, изградња) у пријави.')});
      if (missing.length) out.push({kind: 'no-area', date: b.filedAt, reports: [a.id, b.id], title: 'Површина нестала из приказа',
        detail: `${span}: ${missing.join(', ')}, а пријава и даље наводи ${b.propertyCount} непокретности. Проверити оригинал пријаве код Агенције.`});
      if (drops.length) out.push({kind: 'drop', date: b.filedAt, reports: [a.id, b.id], title: 'Ставке нестале између две узастопне пријаве',
        detail: `${span}: ${drops.join(', ')}. Проверити да ли је отуђење наведено и коме је имовина прешла.`});
    }
    if (reports.length >= 3) {
      const a = reports[0], b = reports[reports.length - 1], years = days(a.filedAt, b.filedAt) / 365.25;
      const incomes = reports.map(r => parseIncome(r.annualIncomeDisplay)).filter(n => n !== null && n > 0);
      const avg = incomes.length >= 2 ? incomes.reduce((x, y) => x + y, 0) / incomes.length : null;
      const grew = [['buildingsDisplay', 'објекти'], ['landDisplay', 'земљиште']].filter(([key]) => {
        // Long growth uses the same unrounded area as Lupa and the filing proof.
        const first = exactArea(a[key]), x = first ?? 0, y = exactArea(b[key]);
        /* a first filing that lists real estate without an area is not a zero to grow from */
        if (first === null && !knownZeroArea(a[key], a.propertyCount)) return false;
        return isLongAreaGrowth(x, y) && !explainedLongArea(record, b, a.filedAt, key, x);
      });
      /* The declaration answers the question only for the growing property kind it explains. */
      if (years >= 3 && avg !== null && avg < LOW_INCOME && grew.length)
        out.push({kind: 'long-growth', date: b.filedAt, reports: [a.id, b.id], title: 'Раст имовине уз низак пријављени приход',
          detail: `${day(a.filedAt)} → ${day(b.filedAt)} (${Math.round(years)} год.): ${grew.map(([key, label]) => `${label} ${a[key] || '-'} → ${b[key]}`).join(', ')}. ` +
            `Просечан пријављени годишњи приход у ${incomes.length} ${plural(incomes.length, 'пријави', 'пријаве', 'пријава')}: ${fmt(Math.round(avg / 1000) * 1000)} RSD (од ${fmt(Math.min(...incomes))} до ${fmt(Math.max(...incomes))}). ` +
            'Проверити основ стицања и да ли постоје приходи који се не пријављују у овом делу пријаве (наслеђе, поклон, приходи супружника).'});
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

  const REVIEW = {checked: 'Проверено', explained: 'Објашњено', dismissed: 'Одбачено'};
  const reviewKey = (profileId, c) => JSON.stringify([String(profileId), c.kind, c.date, c.reports.map(String), c.title, c.detail]);
  /* an editor's review of one question: {profileId, kind, date, reports, title, detail, status, reviewedAt} */
  function reviewFor(reviews, profileId, c, findings) {
    const map = reviews && typeof reviews === 'object' ? (reviews.byKey || reviews) : null;
    const key = reviewKey(profileId, c);
    const r = map && map[key];
    if (r && findings.filter(f => reviewKey(profileId, f) === key).length !== 1) return null;
    return r && REVIEW[r.status] ? r : null;
  }
  function reviewBadge(r) {
    if (!r) return '<small>· чека уредничку проверу</small>';
    return `<small class="adv-reviewed">· ${esc(REVIEW[r.status])} ${esc(day(r.reviewedAt))}</small>`;
  }
  function checksSection(record, opts) {
    const list = checks(record, opts);
    const intro = '<p class="adv-note">Свака ставка је питање за проверу које рачунар издваја из бројева у пријавама. Није доказ незаконитог стицања, пропуста ни кривице. Док уредник не провери, ставка чека уредничку проверу.</p>';
    if (!list.length) return `<section class="adv-checks"><h3>Нелогичности за проверу</h3>${intro}<p>Правила нису издвојила ниједно питање за овај профил.</p></section>`;
    const items = list.map(c => `<li class="adv-check adv-${esc(c.kind)}"><strong>${esc(c.title)}</strong> ${reviewBadge(reviewFor(opts.reviews, String(record?.id || ''), c, list))}<p>${esc(c.detail)}</p>` +
      (c.reports.length ? `<small>Пријаве: ${c.reports.map(id => `<a href="${esc(opts.base)}/prijava/${esc(id)}">${esc(id)}</a>`).join(' · ')}</small>` : '') + '</li>').join('');
    return `<section class="adv-checks"><h3>Нелогичности за проверу (${list.length})</h3>${intro}<ol>${items}</ol><p><a href="#/registar-imovine/nelogicnosti">Сва питања за проверу у регистру →</a></p>` +
      '<details><summary>Како се рачуна</summary><ul><li>Скок: између две узастопне пријаве површина објеката или земљишта порасте бар 100 m² и бар 50%, или број непокретности порасте бар за два. Површина је збир целих парцела и објеката, без обзира на удео. Када последња пријава за све нове ставке наводи наслеђе, поклон или реституцију, питање то каже и носи најмању тежину; када нема ниједне нове ставке, питања нема.</li>' +
      '<li>Нестале ставке: исти праг у паду.</li><li>Пријава после ступања или престанка: функционер улази у јавну функцију или из ње излази (нема друге активне функције у регистру), а нема пријаве од 30 дана пре до 90 дана после тог датума. Само функције од 2010.</li>' +
      '<li>Раст уз низак приход: од прве до последње пријаве (бар три пријаве, бар три године) површина објеката или земљишта се бар удвостручи и порасте бар 200 m², а просечан пријављени годишњи приход је испод 1,5 мил. RSD. Не рачуна се од прве пријаве која наводи непокретности без површине, ни када последња пријава за све ставке наведене после прве као основ наводи наслеђе, поклон или реституцију.</li><li>Непокретности без површине: последња пријава наводи непокретности без површине.</li><li>Упоређују се само бројеви како их приказ регистра даје. Вредност имовине се не процењује.</li></ul></details></section>';
  }

  function render(record, {base = '#/registar-imovine/person/' + (record?.id || ''), asOf, links = null, reviews = null} = {}) {
    const reports = ordered(record), latest = reports[reports.length - 1];
    if (!latest) return '<section class="asset-full"><p>Регистар не приказује ниједну пријаву за овај профил.</p></section>';
    const first = reports[0];
    const growth = [['propertyCount', 'Непокретности', v => count(v)], ['buildingsDisplay', 'Објекти', parseArea], ['landDisplay', 'Земљиште', parseArea], ['annualIncomeDisplay', 'Годишњи приход', parseIncome]]
      .map(([key, label, parse]) => `<div><span>${esc(label)}</span><strong>${esc(key === 'annualIncomeDisplay' ? incomeText(latest[key]) : latest[key] ?? '-')}</strong>` +
        `<small>${reports.length > 1 ? `${esc(first.filedAt.slice(0, 4))}: ${esc(key === 'annualIncomeDisplay' ? incomeText(first[key]) : first[key] ?? '-')}` : ''}</small></div>`).join('');
    const selected = record.selectedReportId && record.selectedReportId !== latest.id ? reports.find(r => r.id === record.selectedReportId) : latest;
    return `<section class="asset-full"><h3>Имовинске пријаве</h3><p class="adv-meta">${reports.length} ${plural(reports.length, 'пријава', 'пријаве', 'пријава')}, од ${esc(day(first.filedAt))} до ${esc(day(latest.filedAt))} ` +
      `Подаци су приказ јавног регистра Агенције за спречавање корупције преко огледала регистра; оригинал Агенције није независно проверен. ${link(latest.originalUrl, 'Последња пријава код Агенције')}</p>` +
      `<div class="adv-stats">${growth}</div>${checksSection(record, {base, asOf, reviews})}${relatedSection(links)}` +
      `<h3>Пријава ${esc(day(selected?.filedAt))}${selected ? ` · ${esc(filing(selected.filingType))}` : ''}</h3>${declaration(record)}` +
      `<h3>Све пријаве кроз године</h3>${historyTable(record, base)}</section>`;
  }

  /* Bodies that investigate or judge are case participants by office; holding a post there is not a link to the case. */
  const OVERSIGHT = /тужилаштв|tužilaštv|суд\b|суд у|sud\b|savet tužilaštva|савет тужилаштва|регулаторно тело|regulatorno telo|агенциј[аеу] за спречавање корупције/i;
  /* Documented Dosije cases that involve the official (by register id or a reviewed identity link) or an organization where the
     official held a function. Identity comes from register ids only, never from a name. */
  const exactDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  const overlapLabel = r => r.overlap === 'day' ? 'Датум догађаја је у периоду функције'
    : r.overlap === 'year' ? 'Исти орган, само контекст по годинама'
    : 'Исти орган, временско преклапање није проверено';
  /* Links through an organization alone (the official is not named in the case) stay off the public site until an editor
     reviews them; only `organizationLinks: true` computes them. */
  function related(record, {cases = [], name = () => '', entityId = null, organizationLinks = false} = {}) {
    const id = String(record?.id || ''), out = [], seen = new Set();
    const mine = new Set([`registry-person-${id}`, entityId].filter(Boolean));
    const fns = (Array.isArray(record?.functions) ? record.functions : []).filter(f => f && f.organizationId);
    for (const c of Array.isArray(cases) ? cases : []) {
      const parts = Array.isArray(c.participants) ? c.participants : [];
      const title = String(c.title || ''), status = String(c.status?.label || '');
      const self = parts.find(p => mine.has(p.id));
      if (self && !seen.has(c.id)) { seen.add(c.id); out.push({via: 'person', caseId: c.id, caseTitle: title, status, detail: String(self.role || '').slice(0, 200)}); continue; }
      if (!organizationLinks) continue;
      const dates = (Array.isArray(c.events) ? c.events : []).filter(e => e && !e.scheduled).map(e => String(e.date || '')).filter(d => /^\d{4}/.test(d)).sort();
      const start = dates[0] ? dates[0].slice(0, 4) + '-01-01' : null, end = dates.length ? dates[dates.length - 1].slice(0, 4) + '-12-31' : null;
      let context;
      for (const f of fns) {
        const org = `registry-organization-${f.organizationId}`, orgName = name(org) || f.organizationName || '';
        if (!parts.some(p => p.id === org) || OVERSIGHT.test(orgName) || seen.has(c.id)) continue;
        /* the function has to overlap the years the case record covers */
        if (!start || !f.from || f.from > end || (f.to && f.to < start)) continue;
        const overlap = exactDay(f.from) && exactDay(f.to)
          && dates.some(d => exactDay(d) && f.from <= d && d <= f.to) ? 'day' : 'year';
        const candidate = {via: 'organization', overlap, caseId: c.id, caseTitle: title, status,
          detail: `${f.displayRole || f.role || 'функција'}, ${orgName}, ${f.from ? day(f.from) : '?'} – ${f.to ? day(f.to) : 'и даље'}`.slice(0, 240)};
        if (!context || overlap === 'day') context = candidate;
        if (overlap === 'day') break;
      }
      if (context) { seen.add(c.id); out.push(context); }
    }
    return out.sort((a, b) => (a.via === 'person' ? 0 : 1) - (b.via === 'person' ? 0 : 1) || a.caseTitle.localeCompare(b.caseTitle)).slice(0, 8);
  }
  function relatedSection(list) {
    if (!list || !list.length) return '';
    const items = list.map(r => `<li><a href="#/slucaj/${esc(r.caseId)}">${esc(r.caseTitle)}</a>${r.status ? ` <small>· ${esc(r.status)}</small>` : ''}<p>${r.via === 'person' ? 'Функционер је учесник у запису предмета' : overlapLabel(r)}: ${esc(r.detail)}</p></li>`).join('');
    return `<section class="adv-related"><h3>Предмети у Досијеу повезани са овим функционером</h3><p class="adv-note">Сигнал за уредника: запис предмета наводи функционера или орган у ком је имао функцију. Контекст по годинама не потврђује преклапање датума. Веза је по броју у регистру, не по имену. Не значи да је функционер учествовао у спорном поступању, нити да је имовина повезана са предметом.</p><ul>${items}</ul></section>`;
  }

  const KIND = {growth: 'Скок између пријава', 'long-growth': 'Раст уз низак приход', drop: 'Нестале ставке', 'no-area': 'Површина нестала', 'no-entry': 'Нема пријаве при ступању', 'no-exit': 'Нема пријаве при престанку'};
  const WEIGHT = {'long-growth': 4, growth: 3, drop: 2, 'no-area': 1, 'no-entry': 1, 'no-exit': 1};
  /* a jump the declaration itself explains as inheritance, gift or restitution ranks with the lightest questions */
  const weight = c => c.basis === 'declared' ? 1 : WEIGHT[c.kind];
  /* one summary row per profile for the site-wide list */
  function summarize(record, opts = {}) {
    const list = checks(record, opts);
    if (!list.length) return null;
    const links = opts.context ? related(record, opts.context) : [];
    const reviewed = list.filter(c => reviewFor(opts.reviews, String(record.id), c, list)).length;
    const top = list.slice().sort((x, y) => weight(y) - weight(x) || y.date.localeCompare(x.date))[0];
    const fn = (record.functions || []).filter(f => !f.to).map(f => [f.displayRole || f.role, f.organizationName].filter(Boolean).join(', '))[0] || '';
    return {id: String(record.id), name: String(record.name || ''), role: fn.slice(0, 160), score: list.reduce((n, c) => n + weight(c), 0), count: list.length,
      kinds: [...new Set(list.map(c => c.kind))], date: list[0].date, top: {kind: top.kind, title: top.title, detail: top.detail.slice(0, 400)},
      reviewed,
      links: links.slice(0, 3).map(r => ({via: r.via, ...(r.overlap ? {overlap: r.overlap} : {}), caseId: String(r.caseId), caseTitle: r.caseTitle.slice(0, 160)}))};
  }
  function listPage(index, {kind = 'all', query = '', limit = 100} = {}) {
    const intro = '<p class="adv-note">Ово је листа питања за проверу, не листа сумњивих. Рачунар издваја бројеве из имовинских пријава који заслужују поглед уредника; није доказ незаконитог стицања, пропуста ни кривице. Све ставке чекају уредничку проверу.</p>';
    if (!index || !Array.isArray(index.items)) return '<p>Листу није било могуће учитати.</p>';
    const q = String(query || '').toLowerCase();
    const match = i => kind === 'all' || (kind === 'linked' ? (i.links || []).length > 0 : kind === 'open' ? (i.reviewed || 0) < i.count : kind === 'reviewed' ? (i.reviewed || 0) > 0 : i.kinds.includes(kind));
    const items = index.items.filter(i => match(i) && (!q || (i.name + ' ' + i.role).toLowerCase().includes(q)));
    const linkedCount = index.items.filter(i => (i.links || []).length).length, reviewedCount = index.items.filter(i => i.reviewed).length;
    const tab = (k, label, n) => `<button type="button" class="adv-kind${kind === k ? ' is-active' : ''}" data-kind="${k}">${esc(label)} (${esc(fmt(n))})</button>`;
    const counts = tab('open', 'Непроверено', index.items.filter(i => (i.reviewed || 0) < i.count).length) + tab('reviewed', 'Уредник прегледао', reviewedCount) + (linkedCount ? `<button type="button" class="adv-kind${kind === 'linked' ? ' is-active' : ''}" data-kind="linked">Повезано са предметом (${esc(fmt(linkedCount))})</button>` : '') + Object.entries(index.kinds || {}).map(([k, n]) => `<button type="button" class="adv-kind${k === kind ? ' is-active' : ''}" data-kind="${esc(k)}">${esc(KIND[k] || k)} (${esc(fmt(n))})</button>`).join('');
    const rows = items.slice(0, limit).map((i, n) => `<li class="adv-check"><strong><a href="#/registar-imovine/person/${esc(i.id)}">${esc(i.name)}</a></strong>${i.role ? ` <small>· ${esc(i.role)}</small>` : ''}` +
      `<p><span class="adv-pill">${esc(KIND[i.top.kind] || i.top.kind)}</span> ${esc(i.top.detail)}</p>${(i.links || []).length ? `<p class="adv-linked">Повезано у Досијеу: ${i.links.map(l => `<a href="#/slucaj/${esc(l.caseId)}">${esc(l.caseTitle)}</a> <small>(${l.via === 'person' ? 'учесник у запису' : overlapLabel(l)})</small>`).join(' · ')}</p>` : ''}<small>${esc(i.count)} ${plural(i.count, 'питање', 'питања', 'питања')} за проверу · ${esc(i.kinds.map(k => KIND[k] || k).join(', '))} · ${i.reviewed ? `уредник прегледао ${esc(i.reviewed)} од ${esc(i.count)}` : 'чека уредничку проверу'}</small></li>`).join('');
    return `<section class="asset-full asset-checks-list"><h2>Нелогичности у имовинским пријавама</h2>${intro}` +
      `<p class="adv-meta">${esc(fmt(index.profiles))} профила прегледано, ${esc(fmt(index.withChecks))} има бар једно питање. Стање ${esc(day(index.asOf))} Листа чува до 3.000 профила са највише питања. Подаци: приказ јавног регистра Агенције за спречавање корупције преко огледала регистра.</p>` +
      `<div class="adv-kinds"><button type="button" class="adv-kind${kind === 'all' ? ' is-active' : ''}" data-kind="all">Све</button>${counts}</div>` +
      `<label class="adv-search">Тражи по имену или функцији <input type="search" value="${esc(query)}" data-adv-query></label>` +
      `<p class="adv-meta">Приказано ${esc(fmt(Math.min(limit, items.length)))} од ${esc(fmt(items.length))}, по тежини питања па по датуму.</p><ol>${rows}</ol>` +
      (items.length > limit ? '<button type="button" class="adv-more" data-adv-more>Прикажи још</button>' : '') + '</section>';
  }
  function mountList(app, {fetchImpl = (typeof fetch === 'function' ? fetch : null), localize} = {}) {
    const box = app && app.querySelector('#asset-checks-mount');
    if (!box || !fetchImpl) return;
    const state = {kind: 'all', query: '', limit: 100};
    const paint = index => { box.innerHTML = listPage(index, state); if (localize) localize(box);
      box.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { state.kind = b.dataset.kind; state.limit = 100; paint(index); }));
      const input = box.querySelector('[data-adv-query]'); if (input) input.addEventListener('change', () => { state.query = input.value; state.limit = 100; paint(index); });
      const more = box.querySelector('[data-adv-more]'); if (more) more.addEventListener('click', () => { state.limit += 200; paint(index); }); };
    fetchImpl('asset-checks-index.json').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(paint)
      .catch(() => { box.innerHTML = '<p>Листу није било могуће учитати. Профили у регистру су и даље доступни.</p>'; });
  }

  return {render, checks, declaration, parseArea, parseIncome, summarize, listPage, mountList, related, reviewKey, WEIGHT};
});
