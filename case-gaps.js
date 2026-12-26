/* "Шта не знамо" on a case page (Misija 4 · 10): gaps derived from the case record and its
   live timeline (slucaj-hronologija/<id>.json). Only what the data shows is missing; a missing
   record is never evidence that something did not happen. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DOSIJE_CASE_GAPS = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
  const day = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : String(iso || ''); };
  const plural = (n, one, few, many) => { const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? one : t >= 2 && t <= 4 && (h < 12 || h > 14) ? few : many; };
  const STALE_DAYS = 365;
  const OUTCOME_FREE = new Set(['NOT_APPLICABLE']);

  function sourceMap(sources) {
    if (sources instanceof Map) return sources;
    return new Map((Array.isArray(sources) ? sources : []).map(s => [s.id, s]));
  }

  /* Returns [{kind, title, detail, examples?}] in a fixed order; empty when nothing is missing. */
  function find(caseRecord, doc, {sources = []} = {}) {
    const out = [];
    if (!caseRecord || typeof caseRecord !== 'object') return out;
    if (doc && typeof doc === 'object') {
      if (doc.lastStep == null) out.push({kind: 'no-step', title: 'Нема забележеног корака органа',
        detail: 'Хронологија предмета нема ниједну радњу тужилаштва, суда или другог органа са датумом.'});
      else if (Number.isFinite(doc.daysSinceLastStep) && doc.daysSinceLastStep > STALE_DAYS) out.push({kind: 'stale-step', title: `Последњи корак органа пре ${doc.daysSinceLastStep} ${plural(doc.daysSinceLastStep, 'дан', 'дана', 'дана')}`,
        detail: `Последња забележена радња органа је од ${day(doc.lastStep.date)}. Новији корак можда постоји, али није у запису.`});
    }
    const map = sourceMap(sources);
    const unresolved = [];
    const secondary = (Array.isArray(caseRecord.events) ? caseRecord.events : []).filter(e => {
      const refs = Array.isArray(e.sourceIds) ? e.sourceIds : [];
      const known = refs.map(id => map.get(id)).filter(Boolean);
      if (!known.length || known.some(s => s.kind === 'document')) return false;
      // Missing cited IDs do not establish the kind of the missing source.
      if (known.length !== refs.length || known.some(s => typeof s.kind !== 'string' || !s.kind.trim())) {
        unresolved.push(e); return false;
      }
      return true;
    });
    const examples = rows => rows.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 3).map(e => ({date: e.date, text: String(e.text || '').slice(0, 160)}));
    if (secondary.length) out.push({kind: 'secondary-only', title: `${secondary.length} ${plural(secondary.length, 'догађај', 'догађаја', 'догађаја')} без извора означеног као документ`,
      detail: 'Међу разрешеним наведеним изворима нема извора означеног као документ. Наведени извори нису независна потврда догађаја; то не значи да изворни акт не постоји.',
      examples: examples(secondary)});
    if (unresolved.length) out.push({kind: 'source-unresolved', title: `${unresolved.length} ${plural(unresolved.length, 'догађај', 'догађаја', 'догађаја')} са неразрешеним изворним референцама`,
      detail: 'Нису разрешени сви наведени извори или њихове врсте; није утврђено да ли међу њима има изворног акта.',
      examples: examples(unresolved)});
    const outcome = caseRecord.legalOutcome, status = caseRecord.status || {};
    if (status.kind === 'judgment' && !/_FINAL$/.test(String(outcome || ''))) out.push({kind: 'not-final', title: 'Пресуда без податка о правноснажности',
      detail: 'Запис има судску одлуку, али не и потврду да је постала правноснажна.'});
    else if (outcome === 'UNKNOWN' && !OUTCOME_FREE.has(outcome)) out.push({kind: 'outcome-unknown', title: 'Исход није познат',
      detail: status.label ? `Последње познато стање: ${status.label}${status.asOf ? ` (${day(status.asOf)})` : ''}.` : 'Запис не наводи исход поступка.'});
    if (doc && Number.isSafeInteger(doc.undatedCount) && doc.undatedCount > 0) out.push({kind: 'undated', title: `${doc.undatedCount} ${plural(doc.undatedCount, 'запис', 'записа', 'записа')} без поузданог датума`,
      detail: 'Без поузданог датума ови записи не могу да уђу у хронологију ни у поређење са радњама органа.'});
    if (typeof caseRecord.unknownNote === 'string' && caseRecord.unknownNote.trim()) out.push({kind: 'stated', title: 'Шта запис наводи као непознато', detail: caseRecord.unknownNote.trim()});
    return out;
  }

  function render(list) {
    if (!Array.isArray(list) || !list.length) return '';
    const items = list.map(g => `<li class="cg-item cg-${esc(g.kind)}"><strong>${esc(g.title)}</strong><p>${esc(g.detail)}</p>${(g.examples || []).length ? `<ul class="cg-examples">${g.examples.map(x => `<li><time datetime="${esc(x.date)}">${esc(day(x.date))}</time> ${esc(x.text)}</li>`).join('')}</ul>` : ''}</li>`).join('');
    return `<section class="case-gaps" aria-labelledby="case-gaps-title"><h2 id="case-gaps-title">Шта не знамо</h2><p class="cg-note">Недостајући податак није доказ да се нешто није десило. Ако имате документ који попуњава неку од ових рупа, <a href="#/doprinesi">предложите извор</a>.</p><ul class="cg-list">${items}</ul></section>`;
  }

  return {find, render};
});
