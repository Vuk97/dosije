/** Reader view of one explicitly opened, verified Dosije v1 record.
 * Only the caller's verified edition.get() is invoked. Source addresses are
 * plain links the reader may click; nothing is loaded from them. Codes, ids and
 * hashes stay in the JSON file, which is linked; here is what a person reads.
 */
export const KIND = Object.freeze({ osoba: 'Особа', predmet: 'Предмет', subjekt: 'Установа или фирма', opstina: 'Општина или град' });
const LEVEL = Object.freeze({
  FACT: 'чињеница по извору', ALLEGATION: 'приписани навод', DISPUTED: 'спорно', INFERENCE: 'закључак за проверу', HYPOTHESIS: 'сумња, није потврђено',
  UNKNOWN: 'ниво навода није утврђен',
  SOURCE_RECORD: 'податак из регистра или документа', MENTION_ONLY: 'само помињање', CASE_LINK: 'веза са предметом', PROFILE_CONTEXT: 'извори важе за цео профил',
  visoka: 'поузданост: висока', srednja: 'поузданост: средња', niska: 'поузданост: ниска',
});
const PART = Object.freeze({ role: 'Улога', bio: 'Опис', relation: 'Веза', timeline: 'Догађај', reviewFact: 'Из прегледаног извора',
  subtitle: 'Укратко', summary: 'Сажетак', status: 'Стање', caveat: 'Напомена', rebuttal: 'Одговор', event: 'Догађај' });
const SECTION = Object.freeze({ election: 'Избори', offices: 'Функције', grants: 'Новац за медије на конкурсима', procurement: 'Јавне набавке', cases: 'Предмети', articles: 'Помињања у чланцима' });
const MANY = 12;

/** 2026-10-26 becomes 26. 10. 2026. */
export const plainDates = text => String(text).replace(/\b(\d{4})-(\d{2})-(\d{2})\b\.?/g, (_, y, m, d) => `${+d}. ${+m}. ${y}.`);

const MONTH = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
const day = value => { const m = /^(\d{4})-(\d{2})$/.exec(value); return m && MONTH[m[2] - 1] ? `${MONTH[m[2] - 1]} ${m[1]}.` : plainDates(value); };

const literalText = value => typeof value === 'string' && value.trim() ? value : '';
const MUNICIPAL_ROW_DATE_ROLE = Object.freeze({
  'case status date': 'Стање на дан',
  'reviewed source event date': 'Датум/период из записа',
  'registry last modification': 'Последња измена у регистру',
  'article date in geo index': 'Датум чланка у географском индексу',
  'article date in retained exact URL and publisher metadata': 'Датум чланка у задржаним метаподацима URL-а и издавача',
});
const INTERVAL_PRECISION = Object.freeze({ DAY: 'дан', MONTH: 'месец', YEAR: 'година', UNKNOWN: 'није утврђена' });
const SUBJECT_SCOPE = 'Извори профила нису засебна потврда сваког навода у опису профила.';

function roleDetails(claim) {
  const details = [];
  if (claim.field === 'relation' && literalText(claim.period))
    details.push('Период/временска напомена: ' + claim.period);
  if (claim.field === 'reviewFact') {
    const dates = Array.isArray(claim.eventDates) ? claim.eventDates.filter(literalText) : [];
    if (dates.length) details.push('Догађај или стање: ' + dates.join('; '));
    if (Array.isArray(claim.reviewNotices)) details.push(...claim.reviewNotices.filter(literalText));
    if (literalText(claim.caveat)) details.push(claim.caveat);
  }
  if (['role','bio','timeline','relation'].includes(claim.field)) {
    if (claim.sourceScope === SUBJECT_SCOPE) details.push(claim.sourceScope);
    if (literalText(claim.attributionCaveat)) details.push(claim.attributionCaveat);
  }
  const data = claim.data;
  if (data && typeof data === 'object' && !Array.isArray(data) &&
      ['offices','cases','procurement','articles'].includes(claim.role) && claim.section === claim.role) {
    if (claim.role === 'offices') {
      // Distinguish absent and explicit null; never interpret 0, false or
      // malformed values as dates or infer a current mandate from openness.
      const bound = (key, label) => !Object.hasOwn(data,key) ? label + ' није наведен'
        : data[key] === null ? label + ' није уписан'
        : literalText(data[key]) ? day(data[key]) : null;
      const from = bound('from','почетак'), to = bound('to','крај');
      if (from && to && (Object.hasOwn(data,'from') || Object.hasOwn(data,'to'))) {
        details.push('Уписани период: ' + from + ' – ' + to + '.');
        if (data.to === null || !Object.hasOwn(data,'to')) details.push('Отворен крај не потврђује да функција још траје.');
      }
      if (typeof data.precision === 'string' && Object.hasOwn(INTERVAL_PRECISION,data.precision))
        details.push('Прецизност уписа: ' + INTERVAL_PRECISION[data.precision] + '.');
    } else if (literalText(data.date) && typeof data.dateKind === 'string' && Object.hasOwn(MUNICIPAL_ROW_DATE_ROLE,data.dateKind)) {
      details.push(MUNICIPAL_ROW_DATE_ROLE[data.dateKind] + ': ' + day(data.date));
    }
    if (literalText(data.qualification)) details.push(data.qualification);
  }
  return details;
}

/** During the election silence a claim that names a candidate beside the vote is not shown or exported.
 * The rule itself is izborna-tisina.js; results and lists with a candidate's name are held here as well. */
// The shared script is loaded before the catalogue module. Its CASE is the
// permanent machine-record authority even when the temporary quiet window ends.
let admittedMachineCase;
export function machinePolicy() {
  const rule = globalThis.DOSIJE_TISINA;
  if (!rule || typeof rule !== 'object' || Array.isArray(rule) ||
      !Object.hasOwn(rule, 'CASE') || typeof rule.CASE !== 'string' ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)+$/u.test(rule.CASE) ||
      !['quiet','ready','hits','named','about'].every(k => typeof rule[k] === 'function') ||
      rule.hits(rule.CASE) !== true || (admittedMachineCase !== undefined && admittedMachineCase !== rule.CASE))
    throw new TypeError('Unavailable machine-record policy');
  admittedMachineCase = rule.CASE;
  return rule;
}
export const silence = () => {
  const rule = machinePolicy(), quiet = rule.quiet();
  if (typeof quiet !== 'boolean') throw new TypeError('Unavailable machine-record policy clock');
  return quiet ? rule : null;
};
export function held(rule, claim) {
  if (!rule) return false;
  const text = [claim.text, claim.relatedSubjectTitle, claim.data?.label, typeof claim.dateNote === 'string' && claim.dateNote, typeof claim.publishedAt === 'string' && claim.publishedAt, ...roleDetails(claim)].filter(Boolean).join(' ');
  return rule.hits(text) || (rule.named(text) && (claim.section === 'election' || /глас|избор|листа|кандид/iu.test(text)));
}

/** A case participant row is an existing released role, not a new claim or
 * participant-specific citation. No ID, inferred identity, or additional IO. */
// Permanent machine-record guard uses the exact shared CASE, not an independent identity.
const permanentSpecial = (value, policy) => typeof value === 'string' && (/(^|[\/#])izbori-27(?:\.html|[\/#?]|$)/i.test(value) || value.includes(policy.CASE));
export const machineRecordHeld = (record, policy = machinePolicy()) => record.id === policy.CASE || permanentSpecial(record.page, policy);
const MACHINE_HELD_MESSAGE = 'Овај запис није доступан у машинском издању.';
export function participantDisclosure(record, rule = null) {
  const hasParticipants = Object.prototype.hasOwnProperty.call(record, 'participants');
  const present = record.kind === 'predmet' && hasParticipants;
  const result = { present, rows: [], held: 0, malformed: 0, recordHeld: false };
  let policy;
  try { policy = machinePolicy(); } catch {
    result.recordHeld = true; result.policyUnavailable = true;
    result.held = Array.isArray(record.participants) ? record.participants.length : 0; return result;
  }
  const special = value => permanentSpecial(value, policy);
  if (machineRecordHeld(record, policy)) {
    result.recordHeld = true; result.held = Array.isArray(record.participants) ? record.participants.length : 0; return result;
  }
  if (!present) { if (hasParticipants) result.malformed++; return result; }
  if (!Array.isArray(record.participants)) { result.malformed++; return result; }
  const fields = ['id','name','role','status','type'], identities = new Map();
  for (const row of record.participants) if (row && typeof row.id === 'string')
    identities.set(row.id, (identities.get(row.id) ?? 0) + 1);
  for (const row of record.participants) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).length !== fields.length ||
        !fields.every(k => Object.prototype.hasOwnProperty.call(row,k)) ||
        typeof row.id !== 'string' || row.id.startsWith('registry-') || !/^[A-Za-z0-9][A-Za-z0-9._~-]*$/u.test(row.id) || identities.get(row.id) !== 1 || !literalText(row.role) ||
        !((row.status === 'RELEASED' && literalText(row.name) && literalText(row.type)) ||
          (row.status === 'UNAVAILABLE' && row.name === null && row.type === null))) { result.malformed++; continue; }
    const values = fields.map(k => row[k]).filter(v => typeof v === 'string');
    const text = values.join(' ');
    if (values.some(special)) { result.held++; continue; }
    if (rule) {
      const about = rule.about(record.page);
      const blocked = value => special(value) || rule.hits(value, about) || rule.hits(record.title + ' ' + value, about);
      if (values.some(blocked) || blocked(text) || (rule.named(text) && /глас|избор|листа|кандид/iu.test(text))) { result.held++; continue; }
    }
    result.rows.push({ name: row.name, role: row.role });
  }
  return result;
}

function participantSection(doc, disclosure) {
  if (!disclosure.present) return null;
  const section = element(doc, 'section');
  section.append(element(doc,'h3','Забележени учесници у предмету'),
    element(doc,'p','Ово су улоге забележене у овом предмету; нису доказ кривице или правног исхода појединца, нити засебна потврда из извора за сваког учесника.','sc-muted'));
  if (disclosure.rows.length) {
    const list = element(doc,'ul',undefined,'op-list');
    for (const row of disclosure.rows) {
      const item = element(doc,'li');
      item.append(element(doc,'p',row.name ?? 'Име није доступно.'),element(doc,'p',row.role));
      list.append(item);
    }
    section.append(list);
  } else if (!disclosure.held && !disclosure.malformed) {
    section.append(element(doc,'p','У овом издању нема доступних квалификованих записа о учесницима. То не значи да учесника није било.','sc-muted'));
  }
  if (disclosure.malformed) section.append(element(doc,'p','Неки записи о учесницима нису могли бити безбедно приказани.','sc-muted'));
  return section;
}

function element(doc, tag, text, className) {
  const node = doc.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// A case citation can be recorded but unavailable in the released source table.
function incompleteCitation(claim, sources) {
  const status = claim.citationStatus;
  if (status !== 'PARTIAL' && status !== 'UNAVAILABLE') return null;
  const ids = claim.sourceIds, missing = claim.unavailableSourceIds;
  const validIds = values => Array.isArray(values) && values.every(id => typeof id === 'string' && id.length) && new Set(values).size === values.length;
  if (!validIds(ids) || !validIds(missing) || !missing.length ||
      (status === 'PARTIAL') !== Boolean(sources.length) ||
      !sources.every(source => source && typeof source.id === 'string') ||
      ids.filter(id => !missing.includes(id)).some((id, i) => id !== sources[i]?.id) ||
      missing.some(id => !ids.includes(id)) || ids.length !== sources.length + missing.length) return null;
  return 'Број наведених, али недоступних извора у овом издању: ' + missing.length + '.';
}

/** What is drawn: every claim in the record's order, each with its own sources once, in the order they are cited. */
export function previewData(record, { titles = new Map(), rule = null } = {}) {
  const { sources, claims, profileSourceRefs } = record;
  const cited = refs => Array.from(new Set(refs)).map(i => sources[i]);
  const shown = claims.filter(claim => !held(rule, claim)).map(claim => {
    let text = claim.text;
    const id = claim.data?.caseId;
    if (id && titles.has(id)) text = text.replace(id, `„${titles.get(id)}“`);
    // A few relation notes were kept in English: the other side of the relation is said instead.
    if (claim.field === 'relation' && !/[\u0400-\u04ff]/.test(text)) text = 'Забележена веза; опис је у оригиналном запису.';
    const other = claim.relatedSubjectTitle ? ` (${claim.relatedSubjectTitle})` : '';
    const level = claim.level === 'SOURCE_REVIEW_PENDING' ? [LEVEL[claim.displayedLevel], 'уреднички преглед није завршен'].filter(Boolean).join(', ') : LEVEL[claim.level];
    const dateNote = typeof claim.dateNote === 'string' && claim.dateNote.trim() ? claim.dateNote : '';
    const publishedAt = typeof claim.publishedAt === 'string' && claim.publishedAt.trim() ? claim.publishedAt : '';
    const recordedDate = claim.date && ((dateNote || publishedAt) ? 'датум у запису: ' + day(claim.date) : day(claim.date));
    const notes = [PART[claim.field ?? claim.kind], recordedDate, dateNote && 'напомена о датуму: ' + dateNote, publishedAt && 'објављено: ' + day(publishedAt), claim.scheduled === true && 'заказано', level].filter(Boolean);
    const sources = cited(claim.sourceRefs);
    const citationNote = incompleteCitation(claim, sources);
    const details = roleDetails(claim);
    return { text: plainDates(text) + other, note: notes.join(' · '), section: claim.section ?? null, sources,
      ...(details.length ? { roleDetails: details } : {}),
      ...(citationNote ? { citationNote } : ['PARTIAL', 'UNAVAILABLE'].includes(claim.citationStatus) && !sources.length
        ? { citationNote: 'Доступност наведених извора није утврђена.' } : {}) };
  });
  return { shown, hidden: claims.length - shown.length, profile: profileSourceRefs ? cited(profileSourceRefs) : [] };
}

// These date roles are existing literal values in the public source table.
// An absent or unrecognized role is never treated as a publication date.
const SOURCE_DATE_KIND = Object.freeze({
  'archive capture': 'снимљено у архиви',
  'archive capture of list names': 'снимак назива листа',
  'checked': 'проверено',
  'article date in geo index': 'датум чланка у географском индексу',
  'article date in retained exact URL and publisher metadata': 'датум чланка у задржаним метаподацима URL-а и издавача',
  'publication': 'датум објаве',
});
function sourceDate(source) {
  if (typeof source.date !== 'string' || !source.date) return '';
  const role = typeof source.dateKind === 'string' && Object.hasOwn(SOURCE_DATE_KIND, source.dateKind) ? SOURCE_DATE_KIND[source.dateKind] : '';
  return (role ? role + ': ' : '') + day(source.date);
}

function sourceList(doc, label, sources) {
  const box = element(doc, 'details');
  box.append(element(doc, 'summary', `${label} (${sources.length})`));
  const list = element(doc, 'ul', undefined, 'op-src');
  for (const source of sources) {
    const row = element(doc, 'li');
    if (source.url) {
      // Setting href requests nothing. Only the reader's click opens the source.
      const link = element(doc, 'a', source.title);
      link.href = source.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.referrerPolicy = 'no-referrer';
      row.append(link);
    } else row.append(element(doc, 'span', `${source.title} (адреса није наведена)`));
    const more = [source.publisher !== source.title && source.publisher, sourceDate(source)].filter(Boolean).join(', ');
    if (more) row.append(element(doc, 'span', ` ${more}`, 'sc-muted'));
    list.append(row);
  }
  box.append(list);
  return box;
}
function claimList(doc, claims) {
  const list = element(doc, 'ul', undefined, 'op-list');
  for (const claim of claims) {
    const row = element(doc, 'li');
    if (claim.note) row.append(element(doc, 'p', claim.note, 'sc-muted'));
    row.append(element(doc, 'p', claim.text));
    for (const detail of claim.roleDetails ?? []) row.append(element(doc, 'p', detail, 'sc-muted'));
    if (claim.sources.length) row.append(sourceList(doc, 'Извори', claim.sources));
    if (claim.citationNote) row.append(element(doc, 'p', claim.citationNote, 'sc-muted'));
    else if (!claim.sources.length) row.append(element(doc, 'p', 'Извор уз овај навод није забележен.', 'sc-muted'));
    list.append(row);
  }
  return list;
}

// Municipal UNKNOWN is a scoped absence of qualified records, never a zero.
const COVERAGE_REASONS = Object.freeze({
  TYPED_REGISTER_ROWS: Object.freeze({
    NO_TYPED_ROW: 'У прегледаном обиму задржаног регистра нема уписа са овом званичном шифром.',
    TYPED_ROW_NO_QUALIFIED_ROWS: 'Задржани регистар садржи упис за ову шифру, али ниједан ред није квалификован за приказ уз извор и датум.',
  }),
  REVIEWED_PLACE_GRAPH: Object.freeze({
    NO_REVIEWED_PLACE_LINK: 'У прегледаним записима графа нема потврђене везе са овом званичном шифром.',
    NO_QUALIFIED_ROWS: 'У прегледаним записима графа ниједан повезани запис за ову шифру није квалификован за приказ уз извор и датум.',
  }),
});
// This nested coverage metadata is not a claim-local source table. Bind its
// new click targets to the exact retained public register roles already used
// by the municipal producer; never turn arbitrary nested strings into links.
const COVERAGE_REGISTERS = Object.freeze({
  election: [
    ['https://www.rik.parlament.gov.rs/export-results/680072/2', 'Републичка изборна комисија', 'archive capture', 'Архивирани извоз резултата'],
    ['https://www.rik.parlament.gov.rs/vest/818648/73-sednica-republicke-izborne-komisije.php', 'Републичка изборна комисија', 'archive capture of list names', 'Архивирани запис назива листа'],
  ],
  grants: [
    ['https://data.gov.rs/s/resources/rezultati-konkursa-za-projektno-sufinansiranja-medijskikh-sadrzhaja/20230113-095727/projektno-sufinansiranje.csv', 'Портал отворених података (data.gov.rs)', 'archive capture', 'Архивирана датотека о конкурсима за медије'],
  ],
});
function coverageWitness(section, value) {
  const expected = COVERAGE_REGISTERS[section] ? 'TYPED_REGISTER_ROWS' : ['offices','cases'].includes(section) ? 'REVIEWED_PLACE_GRAPH' : null;
  if (!expected || !value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 4 ||
      value.basis !== expected || value.scope !== 'STAGED_REVIEWED_PROJECTION_ONLY' ||
      !Object.hasOwn(COVERAGE_REASONS[expected], value.result) || !Array.isArray(value.sources)) return null;
  const refs = COVERAGE_REGISTERS[section] ?? [];
  if (value.sources.length !== refs.length) return null;
  for (const [i, ref] of value.sources.entries()) {
    const [url,publisher,kind] = refs[i];
    if (!ref || typeof ref !== 'object' || Array.isArray(ref) || Object.keys(ref).length !== 4 ||
        ref.url !== url || ref.publisher !== publisher || ref.dateKind !== kind || typeof ref.date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(ref.date) || ref.date.startsWith('0000')) return null;
    const d = new Date(ref.date + 'T00:00:00Z');
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== ref.date) return null;
  }
  const reason = section === 'election' && value.result === 'NO_TYPED_ROW'
    ? 'У задржаном изводу РИК-а нема реда за ову званичну шифру. То није податак о нула бирача или гласова.'
    : section === 'election' && value.result === 'TYPED_ROW_NO_QUALIFIED_ROWS'
      ? 'У овом приказу нема квалификованих изборних редова са извором и датумом. Резултат није утврђен.'
      : COVERAGE_REASONS[expected][value.result];
  return { reason, refs: value.sources.map((ref,i) => ({ ...ref, role:refs[i][3] })) };
}
function municipalUnknownSections(doc, record, rule) {
  if (record.kind !== 'opstina' || !record.sections) return null;
  const missing = [];
  for (const key of ['election','grants','offices','cases','procurement','articles']) {
    const section = record.sections[key];
    // Do not misclassify a section with an election-held or other claim as absent.
    if (section?.status !== 'UNKNOWN' || record.claims.some(c => c.section === key)) continue;
    const row = element(doc, 'li');
    row.append(element(doc,'h4',key === 'election' ? 'Избори за народне посланике 2026.' : SECTION[key]));
    const witness = coverageWitness(key,section.coverage);
    row.append(element(doc,'p',witness?.reason ?? 'У овом издању нема доступних изворних записа за овај одељак.'));
    if (typeof section.note === 'string' && !(rule && (rule.hits(section.note) || key === 'election' && rule.named(section.note))))
      row.append(element(doc,'p',plainDates(section.note),'sc-muted'));
    if (witness?.refs.length) {
      const links = element(doc,'ul',undefined,'op-src');
      for (const ref of witness.refs) {
        const item = element(doc,'li',ref.role + ': ');
        const link = element(doc,'a',ref.publisher);
        link.href=ref.url; link.target='_blank'; link.rel='noopener noreferrer'; link.referrerPolicy='no-referrer';
        item.append(link,element(doc,'span',' (снимљено ' + day(ref.date) + ')','sc-muted'));
        links.append(item);
      }
      row.append(links);
    }
    missing.push(row);
  }
  if (!missing.length) return null;
  const box = element(doc,'section'); box.setAttribute('aria-label','Одељци без доступних изворних записа');
  box.append(element(doc,'h3','Одељци без доступних изворних записа'),
    element(doc,'p','Ово се односи само на задржани преглед у овом издању. Не значи да је вредност нула или да извори и подаци не постоје.','sc-muted'));
  const list = element(doc,'ul',undefined,'op-list'); list.append(...missing); box.append(list); return box;
}

/** Text nodes and links only, never HTML. */
export function renderRecordPreview(doc, record, options = {}) {
  const disclosure = participantDisclosure(record, options.rule), root = element(doc, 'article');
  if (disclosure.recordHeld) { root.append(element(doc,'p',disclosure.policyUnavailable ? MACHINE_HELD_MESSAGE : options.rule?.LINE ?? MACHINE_HELD_MESSAGE)); return root; }
  const view = previewData(record, options);
  root.append(element(doc, 'h2', record.title), element(doc, 'p', KIND[record.kind], 'sc-muted'));
  const status = record.status;
  if (status && typeof status === 'object') {
    for (const line of [status.legalOutcomeLabel && `Правни исход: ${status.legalOutcomeLabel}`, status.reviewNote]) if (typeof line === 'string') root.append(element(doc, 'p', plainDates(line)));
  }
  const links = element(doc, 'p', undefined, 'op-links');
  const page = element(doc, 'a', 'Отвори страну у Досијеу'); page.href = record.page; links.append(page);
  if (options.path && !view.hidden && !disclosure.held && !disclosure.malformed) { const file = element(doc, 'a', 'Оригинални запис (JSON)'); file.href = options.path; links.append(file); }
  root.append(links);
  if (view.hidden || disclosure.held) root.append(element(doc, 'p', options.rule?.LINE ?? 'Део записа није доступан у машинском издању.'));
  const participants = participantSection(doc, disclosure);
  if (participants) root.append(participants);
  else if (disclosure.malformed) root.append(element(doc,'p','Неки записи о учесницима нису могли бити безбедно приказани.','sc-muted'));
  if (!view.shown.length && !view.hidden) root.append(element(doc, 'p', 'У овом запису нема објављених навода.'));
  const sections = new Map();
  for (const claim of view.shown) sections.set(claim.section, [...(sections.get(claim.section) ?? []), claim]);
  for (const [section, claims] of sections) {
    const note = record.sections?.[section]?.note;
    let place = root;
    if (section && claims.length > MANY) {
      place = element(doc, 'details');
      place.append(element(doc, 'summary', `${SECTION[section] ?? 'Остало'} (${claims.length})`));
      root.append(place);
    } else root.append(element(doc, 'h3', section ? SECTION[section] ?? 'Остало' : 'Шта пише у запису'));
    if (typeof note === 'string') place.append(element(doc, 'p', plainDates(note), 'sc-muted'));
    const recipientNote = record.sections?.grants?.recipientNote;
    if (section === 'grants' && typeof recipientNote === 'string' && recipientNote.trim() &&
        record.claims.some(c => c.section === 'grants' && c.role === 'recipients' && !held(options.rule,c)) &&
        !(options.rule && options.rule.hits(recipientNote)))
      place.append(element(doc, 'p', recipientNote, 'sc-muted'));
    place.append(claimList(doc, claims));
  }
  const missing = municipalUnknownSections(doc, record, options.rule);
  if (missing) root.append(missing);
  if (view.profile.length) root.append(sourceList(doc, 'Извори целог профила', view.profile));
  const caveat = record.caveat ?? record.scopeCaveat;
  root.append(element(doc, 'p', typeof caveat === 'string' ? caveat : 'Наводи и везе нису доказ кривице.', 'sc-muted'));
  return root;
}

/** Only explicit show(kind,id) calls read a record. A late answer never replaces a newer one. */
export function mountRecordPreview(doc, edition) {
  const panel = doc.getElementById('record-preview'), status = doc.getElementById('preview-status'), content = doc.getElementById('preview-content'), closeButton = doc.getElementById('close-preview');
  let generation = 0, origin = null, titles = null;
  const close = () => { generation++; panel.hidden = true; status.textContent = ''; content.replaceChildren(); if (origin?.isConnected) origin.focus(); origin = null; };
  closeButton.addEventListener('click', close);
  return Object.freeze({ close, async show(row, button = null) {
    const token = ++generation; origin = button; panel.hidden = false; content.replaceChildren(); panel.focus();
    panel.scrollIntoView?.({ block: 'start' });
    status.textContent = 'Отварање записа…';
    try {
      const { packed } = await edition.get(row.kind, row.id);
      await globalThis.DOSIJE_TISINA?.ready();
      if (token !== generation) return;
      titles ??= new Map(edition.list('predmet').map(entry => [entry.id, entry.title]));
      content.replaceChildren(renderRecordPreview(doc, packed, { titles, rule: silence(), path: row.path }));
      status.textContent = 'Запис је исти као у објављеном списку.';
    } catch {
      if (token === generation) { content.replaceChildren(); status.textContent = 'Запис није могао да се отвори и провери. Освежи страну и покушај поново.'; }
    }
  } });
}
