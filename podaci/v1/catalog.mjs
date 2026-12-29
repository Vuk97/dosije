/** Public index search only. No record bodies or source URLs are requested. */
import { openURL } from './reader.mjs';
import { exportSelection } from './selection.mjs';
import { KIND as LABEL, held, mountRecordPreview, participantDisclosure, silence, machinePolicy, machineRecordHeld } from './preview.mjs';

const KINDS = Object.freeze(['osoba', 'predmet', 'subjekt', 'opstina']);
const CYR = Object.freeze(Object.fromEntries(Array.from('абвгдђежзијклљмнњопрстћуфхцчџш').map((letter, i) => [letter,
  ['a','b','v','g','d','đ','e','ž','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','ć','u','f','h','c','č','dž','š'][i]])));
export const PAGE_SIZE = 50;
// Both scripts, with or without the Latin accents: Ђоковић, Đoković, Djokovic and Dokovic are one spelling here.
const folded = value => Array.from(value.normalize('NFC').toLocaleLowerCase('sr'), c => CYR[c] ?? c).join('')
  .replace(/đ|dj/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Literal textual search, with case and Serbian script variants folded only
 * for retrieval. No identity joins or deduplication. Source ordering retained.
 */
export function createCatalog(edition, policy = null) {
  // Offline callers already own the verified index; this is a pure query helper.
  // Browser disclosure explicitly supplies the existing shared policy.
  if (policy !== null && (typeof policy.CASE !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)+$/u.test(policy.CASE) || typeof policy.hits !== 'function' || policy.hits(policy.CASE) !== true)) throw new TypeError('Invalid catalogue policy');
  const records = Object.freeze(KINDS.flatMap(kind => edition.list(kind).filter(entry => policy === null || !machineRecordHeld(entry, policy)).map(entry => Object.freeze({
    ...entry, kind, titleSearch: folded(entry.title), idSearch: folded(entry.id),
  }))));
  return Object.freeze({
    size: records.length,
    page(query = '', kind = 'all', number = 1) {
      if (typeof query !== 'string' || (kind !== 'all' && !KINDS.includes(kind)) || !Number.isSafeInteger(number)) throw new TypeError('Invalid catalog query');
      const terms = folded(query).trim().split(/\s+/u).filter(Boolean);
      const hits = records.filter(row => (kind === 'all' || row.kind === kind) &&
          terms.every(term => row.titleSearch.includes(term) || row.idSearch.includes(term)));
      const pages = Math.max(1, Math.ceil(hits.length / PAGE_SIZE));
      const page = Math.max(1, Math.min(number, pages));
      const start = (page - 1) * PAGE_SIZE;
      const results = hits.slice(start, start + PAGE_SIZE).map(({ titleSearch, idSearch, ...entry }) => entry);
      return { total: hits.length, page, pages, start: results.length ? start + 1 : 0, end: start + results.length, results };
    },
  });
}
function element(doc, tag, text, className) {
  const node = doc.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function resultRow(doc, row, checked, onChoose, onPreview) {
  const item = element(doc, 'li');
  const title = element(doc, 'p', row.title, 'op-title');
  const links = element(doc, 'div', undefined, 'op-links');
  const preview = element(doc, 'button', 'Прочитај запис');
  preview.type = 'button'; preview.setAttribute('aria-label', `Прочитај запис: ${row.title}`);
  preview.setAttribute('aria-controls', 'record-preview');
  preview.addEventListener('click', () => onPreview(preview));
  const page = element(doc, 'a', 'Страна у Досијеу');
  page.href = row.page; page.setAttribute('aria-label', `Страна у Досијеу: ${row.title}`);
  const choose = element(doc, 'label');
  const checkbox = element(doc, 'input');
  checkbox.type = 'checkbox'; checkbox.checked = checked;
  checkbox.setAttribute('aria-label', `Изабери: ${row.title}`);
  checkbox.addEventListener('change', () => onChoose(checkbox.checked));
  choose.append(checkbox, element(doc, 'span', 'Изабери'));
  links.append(preview, page, choose);
  item.append(title, element(doc, 'p', LABEL[row.kind], 'sc-muted'), links);
  return item;
}

/** Names of the records in an exported file that hold what the election silence covers. The file is exact
 * published bytes, so a record is either whole in it or not there. */
function withheld(rule, bytes) {
  const text = new TextDecoder().decode(bytes);
  // Exact single-record JSON may be formatted. Multiple records are NDJSON.
  let records;
  try { records = [JSON.parse(text)]; } catch { records = text.split('\n').filter(Boolean).map(line => JSON.parse(line)); }
  return records.filter(record => {
      const participants = participantDisclosure(record, rule);
      if (participants.malformed || participants.recordHeld || (!rule && participants.held)) throw new TypeError('Invalid or unavailable released participant record');
      return rule && (participants.held || record.claims.some(claim => held(rule, claim)) || record.sources.some(source => rule.hits(source.title)));
    })
    .map(record => record.title);
}

/** Bind accessible native HTML controls to a validated index; search reads no
 * record-body data. Text is always assigned via textContent, never HTML.
 */
export function mountCatalog(doc, edition) {
  const catalog = createCatalog(edition, machinePolicy());
  const detail = mountRecordPreview(doc, edition);
  const byId = id => doc.getElementById(id);
  const query = byId('query'), kind = byId('kind'), list = byId('results');
  const prev = byId('previous'), next = byId('next'), pageNumber = byId('page-number');
  const status = byId('results-status'), editionStatus = byId('edition');
  const { edition: editionId, editionDate } = edition.metadata;
  const assemblyDate = typeof editionDate === 'string' && editionDate.trim() ? editionDate : 'није наведен';
  editionStatus.textContent = `Укупно записа: ${catalog.size.toLocaleString('sr-RS')}. ` +
    `Ознака издања: ${editionId}. Датум склапања графа: ${assemblyDate}. ` +
    'То није датум појединачног извора или догађаја, нити период покривености записа.';
  query.disabled = false; kind.disabled = false;
  const selectPage = byId('select-page'), clear = byId('clear-selection'), prepare = byId('prepare-export');
  const selectionCount = byId('selection-count'), exportStatus = byId('export-status');
  const selectionReview = byId('selection-review'), selectionList = byId('selection-list');
  const dataLink = byId('download-data'), receiptLink = byId('download-receipt');
  const selected = new Map();
  const identity = row => `${row.kind}/${row.id}`;
  let active = 1, current = [], generation = 0, preparing = false, dataURL = null, receiptURL = null, preparedData = null;
  const clearPrepared = () => {
    if (dataURL) URL.revokeObjectURL(dataURL);
    if (receiptURL) URL.revokeObjectURL(receiptURL);
    dataURL = receiptURL = preparedData = null;
    dataLink.hidden = receiptLink.hidden = true;
    dataLink.removeAttribute('href'); receiptLink.removeAttribute('href');
  };
  const reportBlocked = blocked => {
    exportStatus.textContent = `Током изборне тишине, до 27. децембра у 20.00, не могу да се сачувају: ${blocked.slice(0, 5).join(', ')}${blocked.length > 5 ? ` и још ${blocked.length - 5}` : ''}. Искључи их из избора и покушај поново.`;
  };
  // The existing policy can change after preparation. Recheck the same exact
  // bytes synchronously before either download can be activated, without IO.
  const clearUnavailable = () => {
    generation++; clearPrepared(); selected.clear(); current = [];
    detail.close(); list.replaceChildren(); selectionList.replaceChildren();
    selectionReview.hidden = true; query.disabled = kind.disabled = prev.disabled = next.disabled = true;
    status.textContent = 'Записи нису могли да се провере.';
    pageNumber.textContent = ''; refreshSelection();
  };
  const revalidatePrepared = event => {
    try { machinePolicy(); } catch {
      event?.preventDefault(); clearUnavailable();
      exportStatus.textContent = 'Записи нису могли да се провере. Освежи страну и покушај поново.'; return;
    }
    if (!preparedData) return;
    try {
      const rule = silence(), blocked = withheld(rule, preparedData);
      if (!blocked.length) return;
      event?.preventDefault();
      clearPrepared(); reportBlocked(blocked);
    } catch {
      event?.preventDefault();
      clearPrepared(); exportStatus.textContent = 'Записи нису могли да се провере. Освежи страну и покушај поново.';
    }
  };
  for (const link of [dataLink, receiptLink]) {
    for (const type of ['focus', 'click', 'auxclick', 'contextmenu', 'dragstart']) link.addEventListener(type, revalidatePrepared);
  }
  doc.addEventListener('visibilitychange', revalidatePrepared);
  const refreshSelection = () => {
    selectionCount.textContent = selected.size ? `Изабрано записа: ${selected.size}.` : 'Ниједан запис није изабран.';
    clear.disabled = selected.size === 0;
    prepare.disabled = selected.size === 0 || preparing;
    selectPage.disabled = current.length === 0 || current.every(row => selected.has(identity(row)));
  };
  const reviewSelection = () => {
    selectionReview.hidden = selected.size === 0;
    selectionList.replaceChildren(...Array.from(selected.values(), (row, index) => {
      const item = element(doc, 'li'), label = row.title + ' (' + LABEL[row.kind] + ')';
      const remove = element(doc, 'button', 'Уклони');
      remove.type = 'button'; remove.setAttribute('aria-label', 'Уклони из избора: ' + label);
      remove.addEventListener('click', () => {
        choose(row, false); render();
        // The removed control is gone. Keep keyboard focus within the selection.
        const next = selectionList.children[Math.min(index, selectionList.children.length - 1)];
        if (next) next.children[1].focus(); else selectionCount.focus();
      });
      item.append(element(doc, 'span', label), remove);
      return item;
    }));
  };
  const invalidate = () => { generation++; clearPrepared(); exportStatus.textContent = ''; refreshSelection(); reviewSelection(); };
  const choose = (row, checked) => {
    try { machinePolicy(); } catch { clearUnavailable(); return; }
    if (checked) selected.set(identity(row), { kind: row.kind, id: row.id, title: row.title });
    else selected.delete(identity(row));
    invalidate();
  };
  const render = () => {
    let page;
    try { machinePolicy(); page = catalog.page(query.value, kind.value, active); } catch { clearUnavailable(); return; }
    active = page.page; current = page.results;
    list.replaceChildren(...current.map(row => resultRow(doc, row, selected.has(identity(row)), checked => choose(row, checked), button => detail.show(row, button))));
    refreshSelection();
    status.textContent = page.total ? `Приказано ${page.start} до ${page.end}, укупно ${page.total.toLocaleString('sr-RS')}.` : 'Нема записа са тим именом. То значи само да није забележено овде. Провери да ли је име добро написано или избриши део.';
    pageNumber.textContent = `Страна ${page.page} од ${page.pages}`;
    prev.disabled = page.page <= 1; next.disabled = page.page >= page.pages;
  };
  query.addEventListener('input', () => { active = 1; render(); });
  kind.addEventListener('change', () => { active = 1; render(); });
  prev.addEventListener('click', () => { active -= 1; render(); });
  next.addEventListener('click', () => { active += 1; render(); });
  selectPage.addEventListener('click', () => {
    try { machinePolicy(); } catch { clearUnavailable(); return; }
    for (const row of current) selected.set(identity(row), { kind: row.kind, id: row.id, title: row.title });
    invalidate(); render();
  });
  clear.addEventListener('click', () => { selected.clear(); invalidate(); render(); });
  prepare.addEventListener('click', async () => {
    if (preparing || !selected.size) return;
    const token = generation;
    clearPrepared(); preparing = true; refreshSelection();
    exportStatus.textContent = 'Записи се преузимају и проверавају…';
    try {
      machinePolicy();
      const picks = Array.from(selected.values(), ({ kind, id }) => ({ kind, id }));
      const result = await exportSelection(edition, picks);
      await globalThis.DOSIJE_TISINA?.ready();
      if (token !== generation) return;
      const rule = silence(), blocked = withheld(rule, result.data);
      if (blocked.length) {
        reportBlocked(blocked);
        return;
      }
      dataURL = URL.createObjectURL(new Blob([result.data], { type: result.mediaType }));
      receiptURL = URL.createObjectURL(new Blob([result.receipt], { type: 'application/json' }));
      dataLink.href = dataURL; dataLink.download = result.filename;
      receiptLink.href = receiptURL; receiptLink.download = result.receiptFilename;
      preparedData = result.data;
      dataLink.hidden = receiptLink.hidden = false;
      exportStatus.textContent = 'Фајл је спреман.';
    } catch {
      if (token === generation) { clearPrepared(); exportStatus.textContent = 'Записи нису могли да се преузму и провере, па фајл није направљен. Освежи страну и покушај поново.'; }
    } finally { preparing = false; refreshSelection(); }
  });
  reviewSelection(); render();
  return catalog;
}

if (typeof document !== 'undefined') {
  openURL(new URL('indeks.json', document.baseURI).href).then(edition => mountCatalog(document, edition)).catch(() => {
    document.getElementById('edition').textContent = 'Списак записа није могао да се учита. Провери везу са интернетом и освежи страну.';
  });
}
