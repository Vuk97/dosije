/* Ranked global search over the loaded public graph.
   Pure functions: no fetch, no DOM. The index is derived in the browser from the
   records already loaded (entities, cases, sources, relations and, when the reader has
   opened the archive, archive titles), so it adds no download.
   Ranking: how well the name matches decides first; within the same match quality a
   curated record with cases, sources, relations and recent events comes before a bare
   registry row. Same-name records are never merged: they are shown together with the
   role, place and years that tell them apart. */
(function (root) {
  'use strict';
  const CYR = 'абвгдђежзијклљмнњопрстћуфхцчџшѓќѕјєії';
  const LAT = ['a','b','v','g','d','dj','e','z','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','c','u','f','h','c','c','dz','s','g','k','dz','j','e','i','i'];
  const LIGATURES = {'ǆ':'dz','ǅ':'dz','Ǆ':'dz','ǈ':'lj','ǉ':'lj','Ǉ':'lj','ǋ':'nj','ǌ':'nj','Ǌ':'nj','đ':'dj','Đ':'dj','ð':'dj','ł':'l','Ł':'l','ß':'ss','æ':'ae','ø':'o','œ':'oe'};
  // One folding for records and queries: Latin and Cyrillic, with or without diacritics,
  // land on the same ASCII key (Vučić = Vucic = Вучић, Đorđe = Djordje = Ђорђе).
  // A per-code-unit table keeps this fast enough to fold the whole graph on open.
  const TABLE = new Array(0x10000).fill(null);
  for (let c = 0; c < 128; c++) { const ch = String.fromCharCode(c).toLowerCase(); TABLE[c] = /[a-z0-9]/.test(ch) ? ch : ' '; }
  [...CYR].forEach((ch, i) => { TABLE[ch.charCodeAt(0)] = LAT[i]; TABLE[ch.toUpperCase().charCodeAt(0)] = LAT[i]; });
  for (const [ch, value] of Object.entries(LIGATURES)) TABLE[ch.charCodeAt(0)] = value;
  function learn(ch) {
    // Any other letter: drop its accents, then fold what is left; marks vanish, the rest is a separator.
    let value = '';
    for (const part of ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()) {
      const known = TABLE[part.charCodeAt(0)];
      value += known === null || known === ' ' ? '' : known;
    }
    return value || (/[\u0300-\u036f]/.test(ch) ? '' : ' ');
  }
  const parts = [];
  function fold(text) {
    const s = String(text ?? '');
    let gap = true;
    parts.length = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      let value = TABLE[c];
      if (value === null) value = TABLE[c] = learn(s[i]);
      if (value === ' ') { if (!gap) { parts.push(' '); gap = true; } }
      else if (value) { parts.push(value); gap = false; }
    }
    if (gap && parts.length) parts.pop();
    // One flat string: a concatenation rope per record would cost several times the text.
    return parts.join('');
  }
  // Spelling as typed, for a tie-break only: when the query keeps diacritics or uses
  // Cyrillic, Вучић (č) comes before Вућић (ć) although both fold to vucic.
  const PRECISE = {'ђ':'đ','ж':'ž','ћ':'ć','ч':'č','џ':'dž','ш':'š','љ':'lj','њ':'nj','ǆ':'dž','ǉ':'lj','ǌ':'nj'};
  [...CYR].forEach((ch, i) => { if (!(ch in PRECISE)) PRECISE[ch] = LAT[i]; });
  function precise(text) {
    return String(text ?? '').toLowerCase().normalize('NFC').replace(/[\u0400-\u04ffǆǉǌ]/g, ch => PRECISE[ch] ?? ch).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  const YEAR = /^(?:19[4-9][0-9]|20[0-9][0-9])$/;
  function parseQuery(text) {
    const words = fold(text).split(' ').filter(Boolean);
    let year = null;
    const rest = [];
    for (const word of words) {
      if (year === null && YEAR.test(word) && words.length > 1) year = word;
      else rest.push(word);
    }
    return {words: rest, phrase: rest.join(' '), year};
  }
  const has = (spaced, word) => spaced.includes(' ' + word + ' ');
  const starts = (spaced, word) => spaced.includes(' ' + word);
  // Match quality, highest first. 0 means no match.
  const TIER = {exact: 6, words: 5, prefix: 4, inside: 3, about: 2, mention: 1};
  function matchTier(row, words, phrase) {
    if (!words.length) return 0;
    const name = row.name, spacedName = ' ' + name + ' ';
    if (name === phrase) return TIER.exact;
    if (words.every(word => has(spacedName, word))) return TIER.words;
    if (name.startsWith(phrase) || words.every(word => starts(spacedName, word))) return TIER.prefix;
    if (name.includes(phrase)) return TIER.inside;
    const spacedHay = ' ' + row.hay + ' ';
    if (words.every(word => starts(spacedHay, word) || starts(spacedName, word))) return TIER.about;
    if (row.hay.includes(phrase)) return TIER.mention;
    return 0;
  }
  const yearOf = value => {
    const match = /^([0-9]{4})/.exec(typeof value === 'string' ? value : '');
    return match ? Number(match[1]) : null;
  };
  function yearSpan(dates) {
    const years = dates.map(yearOf).filter(Boolean).sort((a, b) => a - b);
    if (!years.length) return '';
    return years[0] === years[years.length - 1] ? String(years[0]) : years[0] + '–' + years[years.length - 1];
  }
  const PLACEHOLDER_ROLE = /функција није издвојена|^јавни субјект у извору\.?$/i;
  const SECTIONS = [
    ['person', 'Особе'], ['organization', 'Организације'], ['case', 'Случајеви'],
    ['archive', 'Чланци из архиве'], ['source', 'Извори'],
  ];
  const RECORD_TYPE = {person:'Особа',company:'Компанија',institution:'Институција',organization:'Организација',media:'Медиј',party:'Странка',parliamentary_group:'Посланичка група',platform:'Платформа',electoral_list:'Изборна листа'};
  function recency(year) { return year >= 2025 ? 40 : year >= 2022 ? 25 : year >= 2018 ? 10 : 0; }
  function countSources(ids) {
    let n = 0;
    if (Array.isArray(ids)) for (const id of ids) if (typeof id === 'string' && !id.startsWith('registry-source-')) n++;
    return n;
  }
  const text = value => value == null ? '' : typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
  // Build once per loaded data set. Strings are copied into the index; the timeline and
  // event arrays are referenced and read only when a year is asked for.
  function buildIndex(data, options = {}) {
    const entities = Array.isArray(data?.entities) ? data.entities : [];
    const cases = Array.isArray(data?.cases) ? data.cases : [];
    const sources = Array.isArray(data?.sources) ? data.sources : [];
    const relations = Array.isArray(data?.relations) ? data.relations : [];
    const count = new Map();
    for (const group of [entities, cases]) for (const row of group) if (typeof row?.id === 'string' && row.id) count.set(row.id, (count.get(row.id) || 0) + 1);
    const sourceCount = new Map();
    for (const row of sources) if (typeof row?.id === 'string' && row.id) sourceCount.set(row.id, (sourceCount.get(row.id) || 0) + 1);
    const inCases = new Map(), linked = new Map();
    for (const c of cases) if (Array.isArray(c?.participants)) {
      for (const id of new Set(c.participants.map(p => p?.id).filter(x => typeof x === 'string'))) inCases.set(id, (inCases.get(id) || 0) + 1);
    }
    for (const r of relations) for (const id of [r?.from, r?.to]) if (typeof id === 'string') linked.set(id, (linked.get(id) || 0) + 1);
    // The small search data (light-scope.js) carries the counts instead of the relations.
    if (!relations.length && data?.linkTotals instanceof Map) for (const [id, n] of data.linkTotals) linked.set(id, n);
    const rows = [], known = new Map();
    // The register repeats the same functions and bodies thousands of times: each is folded once.
    const once = value => { let key = known.get(value); if (key === undefined) known.set(value, key = fold(value)); return key; };
    for (const e of entities) {
      if (typeof e?.id !== 'string' || !e.id.trim() || count.get(e.id) !== 1) continue;
      const title = text(e.name);
      if (!title.trim()) continue;
      const person = e.type === 'person';
      // Only what matching needs is computed here; weights and labels wait for a hit.
      rows.push({
        group: person ? 'person' : 'organization', id: e.id, title, name: e.findParts ? once(title) : fold(title), image: e.image ? String(e.image) : '',
        hay: e.findParts?.length ? [...e.findParts.slice(0, 4), ...e.findParts].map(once).join(' ') : fold(text(e.role) + ' ' + (typeof e.registrySearchText === 'string' ? e.registrySearchText : '') + ' ' + (Array.isArray(e.aliases) ? e.aliases.join(' ') : '')),
        description: text(e.role), kind: text(e.type), record: e, ready: false,
      });
    }
    for (const c of cases) {
      if (typeof c?.id !== 'string' || !c.id.trim() || count.get(c.id) !== 1) continue;
      const title = text(c.title);
      rows.push({
        group: 'case', id: c.id, title, name: fold(title), image: '',
        hay: fold(text(c.subtitle) + ' ' + text(c.category) + ' ' + c.id.replace(/[-_]+/g, ' ')),
        description: text(c.subtitle), kind: 'case', record: c, ready: false,
      });
    }
    for (const s of sources) {
      if (typeof s?.id !== 'string' || !s.id || sourceCount.get(s.id) !== 1) continue;
      const title = text(s.title), publisher = text(s.publisher);
      const published = yearOf(s.publishedAt);
      rows.push({
        group: 'source', id: s.id, title, name: s.findName ? 'imovina i funkcije ' + once(s.findName) : fold(title), image: '',
        hay: s.findName ? 'imovina funkcionera ' + s.id.replace(/-/g, ' ') : fold(publisher + ' ' + s.id), description: publisher, kind: text(s.kind),
        weight: (s.kind === 'document' ? 30 : 0) + (s.kind === 'lead' ? -50 : 0) + recency(published || 0) / 2,
        published, date: text(s.publishedAt),
      });
    }
    const archive = options.archive;
    if (archive && Array.isArray(archive.rows)) {
      const outlets = Array.isArray(archive.sources) ? archive.sources : [];
      for (const item of archive.rows) {
        const row = item?.row;
        if (!Array.isArray(row) || typeof row[2] !== 'string' || typeof row[3] !== 'string' || !/^https?:\/\//.test(row[3])) continue;
        rows.push({
          group: 'archive', id: row[3], title: row[2], name: typeof item.key === 'string' ? item.key : fold(row[2]), image: '', hay: '',
          description: text(outlets[row[1]]?.[0]), kind: 'archive', weight: recency(yearOf(row[0]) || 0) / 2,
          published: yearOf(row[0]), date: text(row[0]), url: row[3], external: true,
        });
      }
    }
    return {rows, inCases, linked, archive: Boolean(archive && Array.isArray(archive.rows))};
  }
  // Weight and the labels that tell records apart, computed once per row on its first hit.
  function href(row) {
    if (row.group === 'source') return '#/izvori?source=' + encodeURIComponent(row.id);
    if (row.group === 'case') return '#/slucaj/' + encodeURIComponent(row.id) + '?source-reference=encoded';
    return '#/' + (row.group === 'person' ? 'osoba' : 'subjekt') + '/' + encodeURIComponent(row.id) + '?source-reference=encoded';
  }
  function enrich(index, row) {
    if (row.url === undefined) row.url = href(row);
    if (row.ready !== false) return row;
    row.ready = true;
    const record = row.record;
    if (row.group === 'case') {
      const events = Array.isArray(record.events) ? record.events : [];
      const latest = Math.max(0, yearOf(record.status?.asOf) || 0, ...events.map(x => yearOf(x?.date)).filter(Boolean));
      row.curated = true; row.events = events; row.status = text(record.status?.label);
      row.years = yearSpan(events.map(x => x?.date));
      row.weight = 300 + Math.min(events.length, 20) * 10 + Math.min(countSources(record.sourceIds), 20) * 5 + recency(latest) +
        (Array.isArray(record.participants) ? Math.min(record.participants.length, 10) * 5 : 0);
      return row;
    }
    const timeline = Array.isArray(record.timeline) ? record.timeline : [];
    const filed = record.registrySummary?.latestReport?.filedAt;
    const dates = timeline.map(t => t?.date).concat(filed ? [filed] : []);
    let latest = 0;
    for (const value of dates) latest = Math.max(latest, yearOf(value) || 0);
    const role = row.description;
    row.curated = !('registrySearchText' in record) && !('classificationBasis' in record);
    row.caseCount = index.inCases.get(row.id) || 0;
    row.relationCount = index.linked.get(row.id) || 0;
    row.sourceTotal = countSources(record.sourceIds);
    row.weight = (row.curated ? 200 : 0) + Math.min(row.caseCount, 6) * 40 + Math.min(Math.log2(1 + row.relationCount) * 25, 150) +
      Math.min(Math.log2(1 + row.sourceTotal) * 20, 120) + (row.image ? 40 : 0) + Math.min(timeline.length, 10) * 3 + recency(latest);
    row.events = timeline;
    row.years = yearSpan(dates);
    row.role = role && !PLACEHOLDER_ROLE.test(role) ? role : '';
    row.registryId = record.registryRecord?.kind === 'person' && /^[0-9]+$/.test(String(record.registryRecord.id || '')) ? String(record.registryRecord.id) : '';
    return row;
  }
  function eventsInYear(row, year) {
    const want = Number(year), hits = [];
    for (const event of row.events || []) {
      const from = yearOf(event?.date);
      if (!from) continue;
      const to = yearOf(event?.endDate) || from;
      if (from <= want && want <= to) hits.push({date: text(event.date), text: text(event.text)});
    }
    // Events dated in the asked year first, then longer terms that span it.
    const inYear = hit => yearOf(hit.date) === want ? 0 : 1;
    return hits.sort((a, b) => inYear(a) - inYear(b) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  const ORDER = Object.fromEntries(SECTIONS.map(([key], i) => [key, i]));
  function compare(a, b) {
    return b.tier - a.tier || (b.precise || 0) - (a.precise || 0) || b.weight - a.weight || ORDER[a.group] - ORDER[b.group] ||
      a.title.length - b.title.length || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  }
  // Full ranked answer. Every section keeps its own total; callers decide how many to show.
  function search(index, queryText) {
    const query = parseQuery(queryText);
    const out = {query: String(queryText ?? ''), words: query.words, year: query.year, yearMatched: false, hits: []};
    if (!index || !query.words.length) return out;
    const {words, phrase} = query;
    const probe = words.reduce((a, b) => b.length > a.length ? b : a, '');
    let hits = [];
    const minimum = phrase.length < 3 ? TIER.prefix : 1;
    for (const row of index.rows) {
      if (!row.name.includes(probe) && !row.hay.includes(probe)) continue;
      const tier = matchTier(row, words, phrase);
      // One or two letters only find names that start a word with them.
      if (tier >= minimum) { enrich(index, row); hits.push({row, tier, weight: row.weight, group: row.group, title: row.title, id: row.id}); }
    }
    if (query.year) {
      const year = Number(query.year);
      const dated = [];
      for (const hit of hits) {
        if (hit.group === 'person' || hit.group === 'organization' || hit.group === 'case') {
          const events = eventsInYear(hit.row, year);
          if (events.length) { hit.events = events; dated.push(hit); }
        } else if (hit.row.published === year) dated.push(hit);
      }
      if (dated.length) { hits = dated; out.yearMatched = true; }
    }
    const typed = precise(String(queryText ?? '').replace(/\b(?:19[4-9][0-9]|20[0-9][0-9])\b/g, ' ')).split(' ').filter(Boolean);
    if (/[^\x00-\x7f]/.test(typed.join('')) && typed.length) {
      for (const hit of hits) {
        const name = ' ' + precise(hit.row.title) + ' ';
        hit.precise = typed.every(word => name.includes(' ' + word)) ? 1 : 0;
      }
    }
    hits.sort(compare);
    out.hits = hits;
    return out;
  }
  // Same-name records stay separate; this only says how they differ.
  function distinguish(row) {
    const parts = [];
    if (row.role) parts.push(row.role);
    else if (row.group === 'person' && row.registryId) parts.push('Регистарски профил ' + row.registryId + ', функција није издвојена');
    else if (row.description) parts.push(row.description);
    if (row.years) parts.push(row.years.includes('–') ? 'записи ' + row.years : 'запис ' + row.years);
    if (row.caseCount) parts.push(row.caseCount === 1 ? 'у 1 случају' : 'у ' + row.caseCount + ' случаја');
    return parts.join(' · ');
  }
  // Sections in the order of their best hit; inside a section same-name hits are kept
  // together under their best-ranked member.
  function sections(result, limits = {}) {
    const bySection = new Map(SECTIONS.map(([key, label]) => [key, {key, label, total: 0, hits: []}]));
    for (const hit of result.hits) { const section = bySection.get(hit.group); section.total++; section.hits.push(hit); }
    const list = [];
    for (const section of bySection.values()) {
      if (!section.total) continue;
      const names = new Map();
      for (const hit of section.hits) if (hit.group === 'person' || hit.group === 'organization') names.set(hit.row.name, (names.get(hit.row.name) || 0) + 1);
      const limit = limits[section.key] ?? limits.default ?? Infinity;
      const seen = new Set(), items = [];
      for (const hit of section.hits) {
        if (items.length >= limit) break;
        const key = hit.row.name;
        if ((names.get(key) || 0) > 1 && (hit.group === 'person' || hit.group === 'organization')) {
          if (seen.has(key)) continue;
          seen.add(key);
          const members = section.hits.filter(other => other.row.name === key);
          items.push({namesake: true, name: hit.row.title, total: members.length, hits: members.slice(0, Math.max(2, Math.min(limits.namesake ?? Infinity, members.length)))});
        } else items.push(hit);
      }
      list.push({key: section.key, label: section.label, total: section.total, items, best: section.hits[0]});
    }
    list.sort((a, b) => compare(a.best, b.best));
    return list;
  }
  const api = {fold, precise, parseQuery, matchTier, buildIndex, enrich, search, sections, distinguish, eventsInYear, SECTIONS, TIER, RECORD_TYPE};
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DOSIJE_SEARCH = api;
})(typeof window !== 'undefined' ? window : null);
