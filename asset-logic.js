/* Чиста логика за имовинске пријаве регистра: разлике између узастопних пријава,
   филтри учитаног узорка и поређење два профила. Без података и без приказа:
   app.js је користи преко window.DOSIJE_ASSET_LOGIC, а Node тестови директно. */
(function (global) {
  'use strict';
  const clean = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  const same = (a, b) => clean(a) === clean(b);
  const countValue = value => Number.isSafeInteger(value) && value >= 0 ? value : null;

  // Кључ ставке непокретности: врста + површина + удео из приказа извора.
  function propertyKey(item) { return clean(item && item.typeDisplay) + ' | ' + clean(item && item.areaDisplay) + ' | ' + clean(item && item.shareDisplay); }
  function propertyType(item) { return clean(item && item.typeDisplay); }
  // Возило: марка и модел, врста, годиште. Основ стицања и "у пријавама од" нису идентитет.
  function vehicleKey(row) { return clean(row && row[0]) + ' | ' + clean(row && row[1]) + ' | ' + clean(row && row[2]); }
  // Хартије: правно лице + врста; број/удео је количина која се може променити.
  function securityKey(row) { return clean(row && row[0]) + ' | ' + clean(row && row[1]); }

  function tableRows(table) {
    if (!table || table.status !== 'PARSED' || !Array.isArray(table.rows) || !table.rows.length) return null;
    const rows = table.rows.filter(r => Array.isArray(r) && r.every(c => typeof c === 'string'));
    return rows.length ? rows : null;
  }
  // Спискови ставки једног записа пријаве; null када запис нема издвојене листе.
  function itemLists(record) {
    if (!record || record.pending || record.parseStatus === 'FAILED') return null;
    const tables = record.publicDetailTables || {};
    return {
      properties: Array.isArray(record.propertyItems) && record.propertyItems.length ? record.propertyItems : null,
      vehicles: tableRows(tables.vehicles),
      securities: tableRows(tables.securities)
    };
  }
  // Узастопни парови пријава, поредани по датуму подношења па по броју.
  function reportPairs(reports) {
    const ordered = [...(reports || [])].sort((a, b) => String(a.filedAt).localeCompare(String(b.filedAt)) || String(a.id).localeCompare(String(b.id)));
    return ordered.slice(1).map((later, i) => [ordered[i], later]);
  }
  function diffList(before, after, keyOf) {
    const bucket = items => {
      const groups = new Map();
      for (const item of items || []) {
        const key = keyOf(item);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
      }
      return groups;
    };
    const a = bucket(before), b = bucket(after);
    const added = [], removed = [];
    for (const key of new Set([...a.keys(), ...b.keys()])) {
      const left = a.get(key) || [], right = b.get(key) || [];
      const common = Math.min(left.length, right.length);
      removed.push(...left.slice(common));
      added.push(...right.slice(common));
    }
    return {
      added, removed
    };
  }
  /* Разлика две пријаве. Улаз: {report, items} где items долази из itemLists или је null.
     Излаз описује разлику приказа; није доказ стицања ни отуђења. */
  function declarationDiff(a, b) {
    const count = r => r && Number.isFinite(r.propertyCount) ? r.propertyCount : null;
    const summary = [
      { label: 'propertyCount', from: count(a.report), to: count(b.report) },
      { label: 'buildings', from: clean(a.report && a.report.buildingsDisplay), to: clean(b.report && b.report.buildingsDisplay) },
      { label: 'land', from: clean(a.report && a.report.landDisplay), to: clean(b.report && b.report.landDisplay) },
      { label: 'vehicles', from: clean(a.report && a.report.vehiclesDisplay), to: clean(b.report && b.report.vehiclesDisplay) },
      { label: 'income', from: clean(a.report && a.report.annualIncomeDisplay), to: clean(b.report && b.report.annualIncomeDisplay) }
    ].map(row => ({ ...row, changed: clean(row.from) !== clean(row.to) }));
    const pair = (listA, listB, keyOf, extra) => {
      const x = Array.isArray(listA) ? listA : null, y = Array.isArray(listB) ? listB : null;
      if (!x && !y) return { state: 'none' };
      if (!x || !y) return { state: 'partial', fromCount: x ? x.length : null, toCount: y ? y.length : null };
      const base = { state: 'both', ...diffList(x, y, keyOf) };
      return extra ? extra(base, x, y) : base;
    };
    const properties = pair(a.items && a.items.properties, b.items && b.items.properties, propertyKey, (base, x, y) => {
      const typeCount = (items, type) => items.filter(i => propertyType(i) === type).length;
      base.changed = base.added.flatMap(item => {
        const type = propertyType(item);
        if (!type || typeCount(x, type) !== 1 || typeCount(y, type) !== 1) return [];
        const prior = base.removed.find(i => propertyType(i) === type);
        return prior ? [[prior, item]] : [];
      });
      base.added = base.added.filter(item => !base.changed.some(pair => pair[1] === item));
      base.removed = base.removed.filter(item => !base.changed.some(pair => pair[0] === item));
      return base;
    });
    const vehicles = pair(a.items && a.items.vehicles, b.items && b.items.vehicles, vehicleKey);
    const securities = pair(a.items && a.items.securities, b.items && b.items.securities, securityKey, (base, x, y) => {
      base.changed = y.flatMap(row => {
        const key = securityKey(row), prior = x.filter(item => securityKey(item) === key);
        return prior.length === 1 && y.filter(item => securityKey(item) === key).length === 1 && !same(prior[0][2], row[2])
          ? [[prior[0], row]] : [];
      });
      return base;
    });
    return { from: a.report, to: b.report, summary, properties, vehicles, securities };
  }
  /* Индекс учитаног узорка: профили са registrySummary + организације из функција. */
  function buildRegistryIndex(entities, relations, normalize) {
    const norm = typeof normalize === 'function' ? normalize : clean;
    const byId = new Map((entities || []).map(e => [e.id, e]));
    const offices = new Map();
    for (const r of (relations || [])) {
      const type = r && r.metadata && r.metadata.relationshipType;
      if (type !== 'APPOINTMENT' || !byId.has(r.from)) continue;
      if (!offices.has(r.from)) offices.set(r.from, new Set());
      offices.get(r.from).add(r.to);
    }
    const orgs = new Map();
    for (const set of offices.values()) for (const oid of set) { const e = byId.get(oid); if (e) orgs.set(oid, e.name); }
    const profiles = [], years = new Set(), filingTypes = new Set();
    for (const e of (entities || [])) {
      if (!e || e.type !== 'person' || !e.registrySummary) continue;
      const latest = e.registrySummary.latestReport || null;
      const year = latest && latest.filedAt ? String(latest.filedAt).slice(0, 4) : null;
      if (year) years.add(year);
      const types = Array.isArray(e.registrySummary.filingTypes)
        ? e.registrySummary.filingTypes.filter(t => typeof t === 'string' && t) : [];
      for (const t of types) filingTypes.add(t);
      profiles.push({
        entityId: e.id,
        officialId: e.registryRecord && e.registryRecord.id != null ? String(e.registryRecord.id) : null,
        name: e.name,
        roleCategories: Array.isArray(e.roleCategories) ? e.roleCategories : [],
        latestFiledAt: latest ? latest.filedAt : null,
        latestYear: year,
        reportCount: countValue(e.registrySummary.reportCount),
        orgIds: [...(offices.get(e.id) || [])],
        filingTypes: types,
        search: norm([e.name, e.registrySearchText || '', e.registryRecord ? e.registryRecord.id : ''].join(' '))
      });
    }
    profiles.sort((a, b) => a.name.localeCompare(b.name, 'sr'));
    const organizationList = [...orgs.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'sr'));
    return { profiles, organizations: organizationList, years: [...years].sort().reverse(), filingTypes: [...filingTypes].sort() };
  }
  /* Филтри учитаног узорка. Категорија подноси облик "role:<id>", "unknown" или "all";
     врста пријаве је изворни приказ поља (нпр. "Stupanje na javnu funkciju") или "unknown". */
  function filterRegistryProfiles(index, filters) {
    const f = filters || {};
    const category = f.category === 'all' || !f.category ? 'all' : String(f.category).replace(/^role:/, '');
    const year = f.year || 'all';
    const organization = f.organization || 'all';
    const filingType = f.filingType || 'all';
    const query = clean(f.query).toLowerCase();
    return (index && index.profiles || []).filter(p =>
      (category === 'all' || (category === 'unknown' ? !p.roleCategories.length : p.roleCategories.includes(category))) &&
      (year === 'all' || (year === 'unknown' ? !p.latestYear : p.latestYear === year)) &&
      (organization === 'all' || p.orgIds.includes(organization)) &&
      (filingType === 'all' || (filingType === 'unknown' ? !p.filingTypes.length : p.filingTypes.includes(filingType))) &&
      (!query || p.search.toLowerCase().includes(query)));
  }
  /* Једна мера по профилу: број непокретности из последње доступне пријаве.
     Улаз су сви профили активног филтера, пре пагинације. Не сабирају се године,
     површине ни удели. Непознат број не постаје нула и не добија ранг. */
  function registryPropertyRanking(profiles, entities, { limit = 10 } = {}) {
    const byId = new Map((entities || []).map(entity => [entity.id, entity]));
    const selected = profiles || [];
    const known = [];
    for (const profile of selected) {
      const summary = byId.get(profile.entityId)?.registrySummary;
      const report = summary?.latestReport;
      const count = summary?.reportStatus && summary.reportStatus !== 'PARSED'
        ? null : countValue(report?.propertyCount);
      if (count != null) known.push({ profile, report, count });
    }
    known.sort((a, b) => b.count - a.count
      || String(a.profile.name).localeCompare(String(b.profile.name), 'sr')
      || String(a.profile.entityId).localeCompare(String(b.profile.entityId)));
    let previous = null, rank = 0;
    const rows = known.map((row, index) => {
      if (row.count !== previous) rank = index + 1;
      previous = row.count;
      return { ...row, rank };
    });
    const shownLimit = Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, 50) : 10;
    return {
      metric: 'LATEST_DECLARATION_PROPERTY_COUNT',
      populationCount: selected.length,
      knownCount: known.length,
      unknownCount: selected.length - known.length,
      limit: shownLimit,
      rows: rows.slice(0, shownLimit)
    };
  }
  // Година прве пријаве из записа профила; null када нема читљивих пријава.
  function firstReportYear(record) {
    const reports = record && Array.isArray(record.reports) ? record.reports : [];
    if (!reports.length) return null;
    const ordered = [...reports].sort((a, b) => String(a.filedAt).localeCompare(String(b.filedAt)) || String(a.id).localeCompare(String(b.id)));
    return ordered[0].filedAt ? String(ordered[0].filedAt).slice(0, 4) : null;
  }
  /* Скаларно поређење два профила по резимима. Вредности остају сирове;
     formatирање и извори су одговорност приказа. */
  function compareSummaries(a, b) {
    const pick = (s, key) => s && s[key] != null ? s[key] : null;
    const row = label => ({ label, a: pick(a, label), b: pick(b, label) });
    return ['propertyCount', 'buildingsDisplay', 'landDisplay', 'vehiclesDisplay', 'annualIncomeDisplay',
      'reportCount', 'filedAt', 'firstReportYear', 'functionCount'].map(row);
  }
  const api = { propertyKey, vehicleKey, securityKey, itemLists, reportPairs, declarationDiff, buildRegistryIndex, filterRegistryProfiles, registryPropertyRanking, firstReportYear, compareSummaries };
  global.DOSIJE_ASSET_LOGIC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
