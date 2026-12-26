/** Dosije v1 reader: verify an edition's bytes and expand its local source refs.
 * No external dependencies; only openURL() performs requests, restricted to v1.
 * Consistency with an index is not proof of authenticity, truth or guilt.
 */
const KINDS = Object.freeze(['osoba', 'predmet', 'subjekt', 'opstina']);
const ID = /^[A-Za-z0-9][A-Za-z0-9._~-]*$/;
const SHA = /^[0-9a-f]{64}$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = (value, key) => Object.hasOwn(value, key);
const keysMatch = (value, keys) => object(value) && Object.keys(value).length === keys.length && keys.every(k => own(value, k));
const integer = value => Number.isSafeInteger(value) && value >= 0;
const fail = message => { throw new Error(`Dosije v1: ${message}`); };
const safeId = value => typeof value === 'string' && value.match(ID)?.[0] === value && value !== '.' && value !== '..';

function httpURL(value) {
  if (typeof value !== 'string' || !value || /[\\\s\u0000-\u001f]/u.test(value)) return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}
function decode(bytes) {
  if (!(bytes instanceof Uint8Array)) fail('reader must supply exact Uint8Array bytes');
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
  catch { fail('invalid UTF-8 JSON'); }
}
async function checksum(bytes) {
  if (!(bytes instanceof Uint8Array)) fail('reader must supply exact Uint8Array bytes');
  if (!globalThis.crypto?.subtle) fail('Web Crypto SHA-256 is unavailable');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}
function indexEntries(index) {
  if (!object(index) || index.schemaVersion !== 1 || typeof index.edition !== 'string' || !index.edition.trim() ||
      !(index.editionDate === null || typeof index.editionDate === 'string') ||
      !keysMatch(index.counts, KINDS) || !keysMatch(index.records, KINDS) || !object(index.exclusions) ||
      !integer(index.exclusions.electionContentHeld) || typeof index.exclusions.electionCaseExcluded !== 'boolean') fail('invalid edition index');
  const entries = new Map();
  for (const kind of KINDS) {
    if (!integer(index.counts[kind]) || !Array.isArray(index.records[kind]) || index.records[kind].length !== index.counts[kind]) fail('index count mismatch');
    const group = new Map();
    for (const entry of index.records[kind]) {
      if (!object(entry) || !safeId(entry.id) || typeof entry.title !== 'string' || !entry.title.trim() ||
          !httpURL(entry.page) || entry.path !== `${kind}/${entry.id}.json` || typeof entry.sha256 !== 'string' || (entry.sha256.length !== 64 || !SHA.test(entry.sha256))) fail('invalid indexed record');
      if (group.has(entry.id)) fail('duplicate indexed identity');
      group.set(entry.id, Object.freeze({ id: entry.id, title: entry.title, page: entry.page, path: entry.path, sha256: entry.sha256 }));
    }
    entries.set(kind, group);
  }
  return entries;
}
function expand(record) {
  if (!Array.isArray(record.sources) || !Array.isArray(record.claims)) fail('invalid record source table or claims');
  for (const source of record.sources) {
    if (!object(source) || typeof source.id !== 'string' || typeof source.title !== 'string' ||
        !(source.url === undefined || source.url === null || httpURL(source.url))) fail('invalid source citation');
  }
  const resolve = refs => {
    if (!Array.isArray(refs) || !refs.every(i => integer(i) && i < record.sources.length)) fail('invalid record-local source reference');
    return refs.map(i => structuredClone(record.sources[i]));
  };
  const { sources: _table, claims, profileSourceRefs, ...rest } = record;
  // A profile source list is separate from evidence attached to particular claims.
  if (own(record, 'profileSourceRefs')) rest.sources = resolve(profileSourceRefs);
  rest.claims = claims.map(claim => {
    if (!object(claim) || typeof claim.level !== 'string' || typeof claim.text !== 'string' || own(claim, 'sources')) fail('invalid source-attributed claim');
    const { sourceRefs, ...fields } = claim;
    return { ...structuredClone(fields), sources: resolve(sourceRefs) };
  });
  return structuredClone(rest);
}

/** Offline or custom transport. readBytes(name) receives only canonical relative
 * v1 filenames, beginning with indeks.json. It must return exact Uint8Array.
 * list(kind) returns a frozen-index snapshot; get(kind,id) returns independent
 * packed and expanded records, with exact citation order and duplicates.
 */
export async function openEdition(readBytes) {
  if (typeof readBytes !== 'function') fail('readBytes must be a function');
  const index = decode(await readBytes('indeks.json'));
  const entries = indexEntries(index);
  const metadata = Object.freeze({ edition: index.edition, editionDate: index.editionDate, schemaVersion: 1,
    counts: Object.freeze({ ...index.counts }), exclusions: Object.freeze({ ...index.exclusions }) });
  const selectKind = kind => { if (!entries.has(kind)) fail('unknown record kind'); return entries.get(kind); };
  async function verified(kind, id) {
      const entry = selectKind(kind).get(id);
      if (!entry) fail('record not listed in this edition');
      const provided = await readBytes(entry.path);
      if (!(provided instanceof Uint8Array)) fail('reader must supply exact Uint8Array bytes');
      // Isolate the checked bytes from caller mutation across the async digest.
      const bytes = Uint8Array.from(provided);
      if (await checksum(bytes) !== entry.sha256) fail('record SHA-256 mismatch');
      const record = decode(bytes);
      if (!object(record) || record.schemaVersion !== 1 || record.edition !== index.edition || record.editionDate !== index.editionDate ||
          record.kind !== kind || record.id !== id || record.title !== entry.title || record.page !== entry.page || !own(record, 'status')) fail('record identity or edition mismatch');
      return { bytes, packed: record, expanded: expand(record) };
  }
  return Object.freeze({
    metadata,
    list(kind) { return Array.from(selectKind(kind).values(), item => ({ ...item })); },
    async get(kind, id) {
      const { packed, expanded } = await verified(kind, id);
      return { packed, expanded };
    },
    // The same digest, identity, edition and citation checks precede raw export.
    async getBytes(kind, id) { return (await verified(kind, id)).bytes; },
  });
}

/** Online transport (browser/modern Node). It never follows redirects, sends
 * credentials or requests source/page URLs. Only the selected v1 directory.
 */
export function openURL(indexUrl) {
  if (!httpURL(indexUrl)) fail('invalid HTTP(S) index URL');
  const url = new URL(indexUrl);
  if (!url.pathname.endsWith('/indeks.json') || url.search || url.hash) fail('index URL must end in /indeks.json');
  return openEdition(async name => {
    const target = new URL(name, url);
    const response = await fetch(target, { redirect: 'error', credentials: 'omit', cache: 'no-cache', referrerPolicy: 'no-referrer' });
    if (!response.ok || response.redirected) fail(`request failed (${response.status})`);
    return new Uint8Array(await response.arrayBuffer());
  });
}
