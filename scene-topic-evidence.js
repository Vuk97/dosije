(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const statuses = {POSTUPAK:'Процесни корак',ODGOVOR:'Одговор или став',NAVOD:'Приписани навод',ISHOD_PROVERE:'Исход провере у наведеном поступку',PRACENJE:'Праћење мера',STAV_FINANSIJERA:'Став финансијера'};
  const dateKinds = {registration:'Датум регистрације',response:'Датум одговора',publication:'Датум објаве',approval:'Датум одобрења','action-plan-acceptance':'Прихватање плана мера','report-month':'Месец извештаја','document-update':'Ажурирање документа'};
  function render(model) {
    if (!model || !Array.isArray(model.entries) || !model.entries.length) return '';
    const entries = model.entries;
    return '<section class="source-scene-references" aria-label="Прегледани контекст овог извора"><h2>Навод, одговор и исход: шта овај извор покрива</h2><p>Ово су кратки прегледани записи везани за тачну адресу изабраног извора, не нове везе између актера или аутоматски налази у графу. Банкарска провера, кривични поступак и праћење мера имају различит обухват.</p><ol>' + entries.map(entry=>'<li><h3>' + escape(entry.title || 'Запис извора') + '</h3><p><strong>' + escape(statuses[entry.status] || 'Врста записа није утврђена') + '</strong> · ' + escape(dateKinds[entry.dateKind] || 'Датум неутврђене врсте') + ': ' + escape(entry.date || 'Није наведен') + '</p><p>' + escape(entry.summary || 'Сажетак није наведен') + '</p><p><strong>Тачно место:</strong> ' + escape(entry.locator || 'Није наведено; проверите оригинал') + '</p></li>').join('') + '</ol>' + (Number.isSafeInteger(model.unresolvedCount) && model.unresolvedCount > 0 ? '<p>' + model.unresolvedCount + ' додатних тачака теме нема повезан запис извора у учитаној бази и нису приказане.</p>' : '') + '<p>Датуми се не претварају у данашњи статус. Исход једног поступка није исход другог, а одговор институције није независна потврда њених навода.</p></section>';
  }
  window.DOSIJE_TOPIC_EVIDENCE_SCENE = Object.freeze({render});
})();
