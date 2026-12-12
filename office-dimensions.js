(function (global) {
  'use strict';

  function dateBounds(value) {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const month = match[2] ? Number(match[2]) : null;
    const day = match[3] ? Number(match[3]) : null;
    if (year < 1 || (month !== null && (month < 1 || month > 12))) return null;
    const lastDay = m => new Date(Date.UTC(year < 100 ? year + 400 : year, m, 0)).getUTCDate();
    if (day !== null && (day < 1 || day > lastDay(month))) return null;
    const pad = n => String(n).padStart(2, '0');
    return {
      earliest: `${match[1]}-${pad(month || 1)}-${pad(day || 1)}`,
      latest: `${match[1]}-${pad(month || 12)}-${pad(day || lastDay(month || 12))}`
    };
  }

  function select(relations, day, authorityName) {
    const target = dateBounds(day);
    if (!target || target.earliest !== target.latest || day.length !== 10) {
      throw new RangeError('Потребан је исправан датум у облику ГГГГ-ММ-ДД.');
    }
    const withinRecordedBounds = [];
    const uncertain = [];
    for (const relation of relations) {
      if (!relation.id?.startsWith('registry-role-') || relation.metadata?.relationshipType !== 'APPOINTMENT') continue;
      if (authorityName != null && relation.metadata.appointingAuthorityName !== authorityName) continue;
      const validity = relation.metadata.validity || {};
      const start = dateBounds(validity.from);
      const end = dateBounds(validity.to);
      if (start && end && start.earliest > end.latest) {
        uncertain.push(relation);
        continue;
      }
      if ((start && day < start.earliest) || (end && day > end.latest)) continue;
      if (start && end && start.latest <= end.earliest && start.latest <= day && day <= end.earliest) {
        withinRecordedBounds.push(relation);
      } else {
        uncertain.push(relation);
      }
    }
    return {withinRecordedBounds, uncertain};
  }

  const api = {select};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.DosijeOfficeDimensions = api;
})(typeof window !== 'undefined' ? window : globalThis);
