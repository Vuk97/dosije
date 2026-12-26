/** Explicit published-record export from a validated Dosije v1 edition.
 * Preserves exact original byte ranges; never requests sources or private data.
 */
const KINDS = Object.freeze(['osoba', 'predmet', 'subjekt', 'opstina']);
const fail = message => { throw new Error(`Dosije izbor: ${message}`); };
const utf8 = value => new TextEncoder().encode(value);
const LF = 10;
const SEP = new Uint8Array([LF]);
const key = (kind, id) => `${kind}/${id}`;
function combine(parts, total) {
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.byteLength; }
  return output;
}
async function sha256(bytes) {
  if (!globalThis.crypto?.subtle) fail('Web Crypto SHA-256 is unavailable');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

/** selections is an array of explicit {kind,id} pairs, in desired order.
 * A single record is returned as exact JSON, several as NDJSON lines. The
 * accompanying receipt includes original byte ranges and hashes, not inferred
 * identities. No output is returned if any selected record fails validation.
 */
export async function exportSelection(edition, selections) {
  if (!edition || typeof edition.getBytes !== 'function' || typeof edition.list !== 'function' ||
      !Array.isArray(selections) || !selections.length) fail('select at least one indexed record');
  const index = new Map(KINDS.flatMap(kind => edition.list(kind).map(entry => [key(kind, entry.id), { kind, ...entry }])));
  const seen = new Set();
  // Finish identity selection validation before any record is read.
  const entries = selections.map(selection => {
    if (!selection || !KINDS.includes(selection.kind) || typeof selection.id !== 'string') fail('invalid typed selection');
    const identity = key(selection.kind, selection.id);
    if (!index.has(identity) || seen.has(identity)) fail('record is absent or selected more than once');
    seen.add(identity);
    return index.get(identity);
  });
  const format = entries.length === 1 ? 'JSON' : 'NDJSON';
  const parts = [], records = [];
  let offset = 0;
  for (const entry of entries) {
    const supplied = await edition.getBytes(entry.kind, entry.id);
    if (!(supplied instanceof Uint8Array) || !supplied.byteLength) fail('verified record bytes changed');
    const bytes = Uint8Array.from(supplied);
    // The reader checked the same manifest hash and all citation references.
    // Verify the isolated exported byte range again, before constructing its receipt.
    if (await sha256(bytes) !== entry.sha256) fail('verified record bytes changed');
    const endsLF = bytes[bytes.byteLength - 1] === LF;
    if (format === 'NDJSON') {
      // v1 publishes compact, one-line JSON. Never rewrite pretty JSON to make
      // it fit NDJSON; a selected record remains separately downloadable as JSON.
      const line = bytes.subarray(0, bytes.byteLength - Number(endsLF));
      const endsCR = line[line.length - 1] === 13;
      const bom = line[0] === 239 && line[1] === 187 && line[2] === 191;
      if (bom || line.includes(LF) || line.subarray(0, line.length - Number(endsCR)).includes(13)) fail('record is not a single JSON line; download it individually');
    }
    records.push({ kind: entry.kind, id: entry.id, path: entry.path, page: entry.page, sha256: entry.sha256,
      byteOffset: offset, byteLength: bytes.byteLength });
    parts.push(bytes); offset += bytes.byteLength;
    if (format === 'NDJSON' && !endsLF) { parts.push(SEP); offset++; }
  }
  const data = combine(parts, offset);
  const filename = format === 'JSON' ? 'dosije-record.json' : 'dosije-selection.ndjson';
  const receipt = { schemaVersion: 1, recordSchemaVersion: 1, edition: edition.metadata.edition,
    editionDate: edition.metadata.editionDate, format, filename, recordCount: records.length,
    byteLength: data.byteLength, sha256: await sha256(data), records };
  return { data, filename, mediaType: format === 'JSON' ? 'application/json' : 'application/x-ndjson',
    receipt: utf8(JSON.stringify(receipt, null, 2) + '\n'), receiptFilename: 'dosije-selection-receipt.json' };
}

/** Check two local, exact downloaded byte arrays against each other.
 * Success is consistency with the supplied receipt, not authentication of
 * that receipt, confirmation of a claim, or authorization to publish it.
 */
export async function verifySelection(data, receiptBytes) {
  if (!(data instanceof Uint8Array) || !(receiptBytes instanceof Uint8Array)) fail('supply data and receipt as Uint8Array');
  const bytes = Uint8Array.from(data), receiptCopy = Uint8Array.from(receiptBytes);
  const decode = value => {
    try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(value)); }
    catch { fail('invalid JSON bytes'); }
  };
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const sha = v => typeof v === 'string' && v.length === 64 && /^[0-9a-f]{64}$/.test(v);
  const safeId = v => typeof v === 'string' && v.match(/^[A-Za-z0-9][A-Za-z0-9._~-]*$/)?.[0] === v;
  const proof = decode(receiptCopy);
  if (!object(proof) || proof.schemaVersion !== 1 || proof.recordSchemaVersion !== 1 ||
      typeof proof.edition !== 'string' || !proof.edition.trim() ||
      !(proof.editionDate === null || typeof proof.editionDate === 'string') ||
      !Array.isArray(proof.records) || !proof.records.length || proof.recordCount !== proof.records.length ||
      proof.byteLength !== bytes.byteLength || !sha(proof.sha256)) fail('invalid receipt');
  const single = proof.records.length === 1;
  if (proof.format !== (single ? 'JSON' : 'NDJSON') ||
      proof.filename !== (single ? 'dosije-record.json' : 'dosije-selection.ndjson')) fail('receipt format mismatch');
  if (await sha256(bytes) !== proof.sha256) fail('data SHA-256 mismatch');
  let offset = 0;
  const seen = new Set();
  for (const r of proof.records) {
    if (!object(r) || !KINDS.includes(r.kind) || !safeId(r.id) || r.path !== r.kind + '/' + r.id + '.json' ||
        typeof r.page !== 'string' || !r.page || !sha(r.sha256) ||
        r.byteOffset !== offset || !Number.isSafeInteger(r.byteLength) || r.byteLength <= 0 ||
        r.byteLength > bytes.byteLength - offset) fail('invalid record range or identity');
    const identity = key(r.kind, r.id);
    if (seen.has(identity)) fail('duplicate typed identity');
    seen.add(identity);
    const body = bytes.subarray(offset, offset + r.byteLength);
    if (await sha256(body) !== r.sha256) fail('record SHA-256 mismatch');
    const record = decode(body);
    if (!object(record) || record.schemaVersion !== proof.recordSchemaVersion || record.edition !== proof.edition ||
        record.editionDate !== proof.editionDate || record.kind !== r.kind || record.id !== r.id ||
        record.page !== r.page) fail('record identity or edition mismatch');
    offset += r.byteLength;
    if (!single) {
      const endsLF = body[body.length - 1] === LF;
      const line = body.subarray(0, body.length - Number(endsLF));
      const endsCR = line[line.length - 1] === 13;
      const bom = line[0] === 239 && line[1] === 187 && line[2] === 191;
      if (bom || line.includes(LF) || line.subarray(0, line.length - Number(endsCR)).includes(13)) fail('record is not a single JSON line');
      if (!endsLF) {
        if (bytes[offset] !== LF) fail('missing NDJSON separator');
        offset++;
      }
    }
  }
  if (offset !== bytes.byteLength) fail('unaccounted data bytes');
  return true;
}
