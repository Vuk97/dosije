(() => {
  'use strict';
  const correction = {"schema": "dosije.public.source-scope-correction.v1", "sourceId": "s-98b29b032", "sourceUrl": "https://www.vrh.sud.rs/sr-lat/node/58997", "questionIds": ["largest-documented-event-gap:agrobanka-credit-proceedings", "missing-final-outcome:agrobanka-credit-proceedings"], "caseId": "agrobanka-credit-proceedings", "classification": "WRONG_PROCEEDING_SCOPE", "title": "Ispravka dokazne veze: radni spor nije kreditni krivični predmet", "summary": "Ovaj izvor je odluka Rev2 2829/2020 od 9. decembra 2021. u radnom sporu o otkazu i vraćanju na rad. Nije odluka o krivičnoj odgovornosti za kredite Agrobanke.", "effect": "Izvor se čuva radi transparentnosti, ali se ne koristi kao potvrda ishoda kreditnog krivičnog predmeta.", "locator": "Zaglavlje Rev2 2829/2020, datum09.12.2021 i uvodni pasus koji predmet određuje kao poništaj otkaza i vraćanje na rad; izreka o odbijanju revizije.", "excludeFrom": ["criminalOutcomeSupport", "criminalCaseTimelineEvent"], "preserveSourceRecord": true, "reviewedAt": "2026-11-11", "sourceType": "labor-judgment", "privateDetailsOmitted": true};
  const escape = v=>String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function lookup(source, scopeId = null) {
    if (!source || source.id !== correction.sourceId || source.url !== correction.sourceUrl) return null;
    if (scopeId !== null && scopeId !== correction.caseId && !correction.questionIds.includes(scopeId)) return null;
    return correction;
  }
  function render(source, scopeId = null) {
    const c = lookup(source,scopeId);
    return c ? '<aside class="source-scope-correction" role="note"><h3>' + escape(c.title) + '</h3><p>' + escape(c.summary) + '</p><p><strong>' + escape(c.effect) + '</strong></p><p>Место провере: ' + escape(c.locator) + '</p><a href="' + escape(c.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Оригинал погрешно повезаног извора ↗</a></aside>' : '';
  }
  window.DOSIJE_SOURCE_SCOPE_CAUTION = Object.freeze({lookup,render});
})();
