(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_CASE_RIVER = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const ID = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,149}$/u;
  const MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = value => typeof value === 'string' && ID.test(value);
  const publisherKey = value => typeof value === 'string' && value.trim() !== '' &&
    [...value].length <= 160 && !/\p{Cc}/u.test(value);
  const cellKey = (publisher, period) => JSON.stringify([publisher, period]);
  const month = value => typeof value === 'string' && MONTH.test(value);
  function publicURL(value) {
    if (typeof value !== 'string') return '';
    try {
      const u = new URL(value);
      return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : '';
    } catch (_) { return ''; }
  }
  function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
  }
  function build(input, caseID, events = []) {
    if (!id(caseID) || !input || input.schema !== 'dosije.case-river.v1' || input.caseId !== caseID) return null;
    if (!Array.isArray(input.publishers) || !Array.isArray(input.cells)) return null;
    const publishers = new Map();
    for (const p of input.publishers) {
      if (!p || !publisherKey(p.id) || typeof p.name !== 'string' || !p.name.trim() || publishers.has(p.id)) return null;
      publishers.set(p.id, p.name);
    }
    const cells = new Map(), months = new Set(), last = new Map(), verifiedEvents = [];
    for (const c of input.cells) {
      if (!c || !publishers.has(c.publisher) || !month(c.month) ||
          !Number.isSafeInteger(c.count) || c.count < 0 || typeof c.complete !== 'boolean' ||
          (c.count === 0 && !c.complete)) return null;
      const k = cellKey(c.publisher,c.month);
      if (cells.has(k)) return null;
      cells.set(k, c);
      months.add(c.month);
      if (c.count > 0 && (!last.has(c.publisher) || c.month > last.get(c.publisher))) last.set(c.publisher, c.month);
    }
    const eventKeys = new Set();
    for (const e of events) {
      const sourceURL = publicURL(e?.sourceURL);
      if (!sourceURL || !date(e?.date) || typeof e.label !== 'string' || !e.label.trim()) continue;
      const key = JSON.stringify([e.date,e.label,sourceURL]);
      if (eventKeys.has(key)) continue;
      eventKeys.add(key);
      verifiedEvents.push({date:e.date,label:e.label,sourceURL});
      months.add(e.date.slice(0, 7));
    }
    return {caseID,publishers,cells,last,months:[...months].sort(),events:verifiedEvents.sort((a,b)=>a.date.localeCompare(b.date))};
  }
  function archiveURL(caseID, publisher, period) {
    return '#/arhiva?' + new URLSearchParams({predmet:caseID,medij:publisher,mesec:period});
  }
  function publisherArchiveURL(caseID, publisher) {
    // The existing archive route scopes by exact case URL membership and
    // opaque publisher key. Omitting the month keeps all those verified links.
    return '#/arhiva?' + new URLSearchParams({predmet:caseID,medij:publisher});
  }
  function render(input, caseID, events) {
    const data = build(input, caseID, events);
    if (!data || !data.cells.size) return '';
    const header = data.months.map(m => '<th scope="col">'+esc(m)+'</th>').join('');
    const rows = [...data.publishers].map(([publisher,name]) => {
      const end = data.last.get(publisher);
      return '<tr><th scope="row">'+esc(name)+(end ? '<br><small>Последњи уочен: '+esc(end)+'</small><br><a class="case-river-publisher-archive" href="'+esc(publisherArchiveURL(caseID,publisher))+'" aria-label="Проверено повезани чланци овог медија у архиви: '+esc(name)+'">Све везе у архиви</a>' : '')+'</th>'+
        data.months.map(m => {
          const c = data.cells.get(cellKey(publisher,m));
          if (!c) return '<td><span aria-label="Непознато">?</span></td>';
          const label = String(c.count) + (c.complete ? '' : '+');
          if (!c.count) return '<td><a aria-label="Нема препознатог помена у обрађеном узорку" href="'+esc(archiveURL(caseID,publisher,m))+'">0</a></td>';
          return '<td><a href="'+esc(archiveURL(caseID,publisher,m))+'">'+label+'</a></td>';
        }).join('')+'</tr>';
    }).join('');
    const timeline = new Map();
    for (const item of data.events) {
      const key = item.date.slice(0, 7);
      timeline.set(key, (timeline.get(key) || 0) + 1);
    }
    const overlay = timeline.size ? '<tr class="scene-case-river-events"><th scope="row">Документовани догађаји</th>'+
      data.months.map(m => timeline.has(m) ? '<td><span aria-label="Документовани догађаји: '+timeline.get(m)+'">'+timeline.get(m)+'</span></td>' : '<td>—</td>').join('')+'</tr>' : '';
    const markers = data.events.map(e => '<li><time datetime="'+esc(e.date)+'">'+esc(e.date)+'</time> <a href="'+esc(e.sourceURL)+'">'+esc(e.label)+'</a></li>').join('');
    return '<section class="scene-case-river"><h2>Ток предмета у медијима</h2>'+
      (markers ? '<h3>Документовани догађаји</h3><ol>'+markers+'</ol>' : '')+
      '<div class="scene-case-river-table" tabindex="0" role="region" aria-label="Покривеност по медију и месецу"><table><thead><tr><th scope="col">Медиј</th>'+header+
      '</tr></thead><tbody>'+overlay+rows+'</tbody></table></div><p>Број је сигнал из обрађеног узорка. „?” значи непознато, „+” доња граница из чланака са провереном везом са предметом, а нула није доказ прећуткивања или одсуства објава.</p></section>';
  }
  return {archiveURL,build,render};
});
