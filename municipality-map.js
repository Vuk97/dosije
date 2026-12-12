(() => {
  'use strict';

  const CYRILLIC = {
    а:'a', б:'b', в:'v', г:'g', д:'d', ђ:'dj', е:'e', ж:'z', з:'z', и:'i',
    ј:'j', к:'k', л:'l', љ:'lj', м:'m', н:'n', њ:'nj', о:'o', п:'p', р:'r',
    с:'s', т:'t', ћ:'c', у:'u', ф:'f', х:'h', ц:'c', ч:'c', џ:'dz', ш:'s'
  };
  const LATIN_DIACRITICS = { č:'c', ć:'c', š:'s', ž:'z', đ:'dj' };

  function normalize(value) {
    return String(value ?? '').toLocaleLowerCase('sr-RS')
      .replace(/[а-яђјљњћџчшж]/g, char => CYRILLIC[char] || char)
      .replace(/[čćšžđ]/g, char => LATIN_DIACRITICS[char] || char)
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  function parseCodebook(csv) {
    const rows = String(csv ?? '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).slice(1);
    const byName = new Map();
    for (const row of rows) {
      const comma = row.indexOf(',');
      if (comma < 1) continue;
      const id = row.slice(0, comma).trim();
      const name = row.slice(comma + 1).trim();
      if (!/^\d{5}$/.test(id) || !name) continue;
      const key = normalize(name);
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push({ id, name });
    }
    const places = [];
    for (const records of byName.values()) {
      if (records.length !== 1) {
        places.push({ key: normalize(records[0].name), name: records[0].name, records, ambiguousCodebookName: true });
        continue;
      }
      const record = records[0];
      const place = { key: normalize(record.name), name: record.name, id: record.id, aliases: [normalize(record.name)] };
      const city = place.key.replace(/\s+grad$/, '');
      if (city !== place.key && city) place.aliases.push(city);
      places.push(place);
    }
    return places;
  }

  const matcherCache = new WeakMap();
  function placeMatcher(places) {
    if (matcherCache.has(places)) return matcherCache.get(places);
    const root = { next: new Map(), places: [] };
    for (const place of places) for (const alias of place.aliases || [place.key]) {
      const words = alias.split(' ').filter(Boolean);
      if (!words.length) continue;
      let node = root;
      for (const word of words) {
        if (!node.next.has(word)) node.next.set(word, { next: new Map(), places: [] });
        node = node.next.get(word);
      }
      node.places.push(place);
    }
    matcherCache.set(places, root);
    return root;
  }

  function locateInstitution(name, places) {
    const raw = String(name ?? ''), rawTokens = [...raw.matchAll(/[\p{L}\p{N}]+/gu)];
    const words = rawTokens.map(match => normalize(match[0])).filter(Boolean);
    if (!words.length) return { status: 'UNKNOWN', places: [] };
    const trie = placeMatcher(places), hits = [];
    for (let start = 0; start < words.length; start++) {
      let node = trie;
      for (let end = start; end < words.length; end++) {
        node = node.next.get(words[end]);
        if (!node) break;
        for (const place of node.places) hits.push({ place, start, end: end + 1, aliasLength: end - start + 1 });
      }
    }
    const surviving = hits.filter(hit => !hits.some(other => other !== hit && other.start <= hit.start && other.end >= hit.end && (other.end - other.start) > (hit.end - hit.start)));
    const distinct = new Map(surviving.map(hit => [hit.place.key, hit.place]));
    if (!distinct.size) return { status: 'UNKNOWN', places: [] };
    const result = [...distinct.values()];
    if (result.length !== 1 || result[0].ambiguousCodebookName) return { status: 'AMBIGUOUS', places: result.map(place => place.name) };
    const matchingHits = surviving.filter(hit => hit.place.key === result[0].key);
    const weakMarker = matchingHits.find(hit => hit.aliasLength === 1);
    if (weakMarker) {
      const start = rawTokens[weakMarker.start]?.index ?? 0;
      const endToken = rawTokens[weakMarker.end - 1];
      const end = endToken ? endToken.index + endToken[0].length : raw.length;
      const before = raw.slice(0, start), after = raw.slice(end);
      if (/[„“”"']\s*$/.test(before) && /^\s*[„“”"']/.test(after)) return { status: 'UNKNOWN', places: [] };
      const prefix = normalize(before), suffix = normalize(after);
      const namedJurisdiction = /(?:^| )(?:opstina|opstine|opstini|opstinom|grad|grada|gradu)$/.test(prefix) && !suffix;
      const namedInstitution = /(?:^| )(?:dom zdravlja|zdravstveni centar|opstinska uprava|osnovni sud|visi sud|osnovno javno tuzilastvo|centar za socijalni rad|osnovna skola|srednja skola)$/.test(prefix) && !suffix;
      const localityAfterPunctuation = /[,;:]\s*$/.test(before) && !suffix;
      if (!namedJurisdiction && !namedInstitution && !localityAfterPunctuation) return { status: 'UNKNOWN', places: [] };
    }
    return { status: 'NAME_MARKER_CANDIDATE', places: [{ id: result[0].id, name: result[0].name }] };
  }

  function build(relations, places) {
    const candidates = [], ambiguous = [], unmatched = [], byInstitutionName = new Map();
    for (const relation of relations || []) {
      if (!relation?.id?.startsWith('registry-role-') || relation.metadata?.relationshipType !== 'APPOINTMENT') continue;
      const institutionName = relation.toName || '';
      if (!byInstitutionName.has(institutionName)) byInstitutionName.set(institutionName, locateInstitution(institutionName, places));
      const match = byInstitutionName.get(institutionName);
      if (match.status === 'NAME_MARKER_CANDIDATE') candidates.push({ relation, municipality: match.places[0] });
      else if (match.status === 'AMBIGUOUS') ambiguous.push({ relation, municipalities: match.places });
      else unmatched.push({ relation });
    }
    candidates.sort((a, b) => String(a.municipality.name).localeCompare(String(b.municipality.name), 'sr') || String(a.relation.fromName).localeCompare(String(b.relation.fromName), 'sr'));
    return { candidates, ambiguous, unmatched, codebookCount: places.filter(place => !place.ambiguousCodebookName).length };
  }

  const api = Object.freeze({ normalize, parseCodebook, locateInstitution, build });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.DOSIJE_MUNICIPALITY_MAP = api;
})();
