(() => {
  'use strict';

  const dimensions = [
    {method:'mechanism-beneficiary', id:'benefit', label:'Ко је добио корист?', boundary:'Корист и поступање у туђем интересу нису утврђени самим учешћем у предмету.'},
    {method:'mechanism-institutional-conduct', id:'conduct', label:'Шта су органи предузели?', boundary:'Заштита није утврђена. Недоступна одлука не доказује непоступање органа.'},
    {method:'mechanism-legal-elements', id:'rules', label:'Које правило треба проверити?', boundary:'Повреда правила захтева применљиву норму, њену тадашњу верзију и доказ за сваки елемент.'},
    {method:'mechanism-cross-case', id:'comparison', label:'Шта се понавља у предметима?', boundary:'Заједнички актер и временска близина не доказују исти механизам, намеру или одговорност.'}
  ];
  const array = value => Array.isArray(value) ? value : [];
  const map = value => value && typeof value.get === 'function' ? value : new Map(array(value).map(item => [item.id, item]));
  const escape = value => String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const unique = values => [...new Set(values)];
  const knownDate = value => {
    if (typeof value !== 'string' || !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    if (month !== undefined && (month < 1 || month > 12)) return false;
    return day === undefined || (day >= 1 && day <= new Date(Date.UTC(year,month,0)).getUTCDate());
  };
  const date = value => knownDate(value) ? value : 'није наведен';
  const route = entity => `#/${entity.type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(entity.id)}`;
  const safeUrl = value => {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  const outcomeLabels = {UNKNOWN:'Исход није утврђен', CONVICTED_FINAL:'Правноснажна осуда у предмету', ACQUITTED_FINAL:'Правноснажан ослобађајући исход у предмету', ACQUITTED:'Ослобађајући исход у предмету', DISMISSED:'Одбачен или обустављен поступак у предмету', ONGOING:'Поступак у току', NOT_APPLICABLE:'Судски исход није примењив на овај предмет'};

  function build({actorId, signals, cases, entities, sources, year = 'all'} = {}) {
    const caseMap = map(cases), entityMap = map(entities), sourceMap = map(sources);
    const actor = entityMap.get(actorId);
    const groups = dimensions.map(dimension => ({...dimension, records:[]}));
    if (!actor) return {actor:null, groups, count:0, available:Array.isArray(signals) || Array.isArray(signals?.signals)};
    const records = Array.isArray(signals) ? signals : array(signals?.signals);
    const selectedYear = /^\d{4}$/.test(String(year)) ? String(year) : null;
    const seen = new Set();
    for (const signal of records) {
      const group = groups.find(item => item.method === signal?.method);
      const plan = signal?.investigationPlan;
      if (!group || !plan || seen.has(signal.id) || !array(plan.entityIds).includes(actorId)) continue;
      const plannedCaseIds = unique(array(plan.caseIds));
      const currentCases = plannedCaseIds.map(id => caseMap.get(id)).filter(Boolean);
      if (!currentCases.some(item => array(item.participants).some(participant => participant.id === actorId))) continue;
      seen.add(signal.id);
      const currentCaseMap = new Map(currentCases.map(item => [item.id, item]));
      const chronology = [];
      let unresolvedReferences = 0;
      const accepted = new Set();
      for (const reference of array(plan.chronology)) {
        const item = currentCaseMap.get(reference.caseId);
        const event = Number.isInteger(reference.eventIndex) ? array(item?.events)[reference.eventIndex] : null;
        const eventSources = unique(array(event?.sourceIds));
        const referencedSources = unique(array(reference.sourceIds));
        const sameSources = eventSources.length === referencedSources.length && eventSources.every(id => referencedSources.includes(id));
        if (!event || event.date !== reference.eventDate || !sameSources || !eventSources.length || eventSources.some(id => !sourceMap.has(id))) {
          unresolvedReferences++;
          continue;
        }
        const key = `${item.id}:${reference.eventIndex}`;
        if (accepted.has(key)) continue;
        accepted.add(key);
        chronology.push({caseId:item.id, eventIndex:reference.eventIndex, text:event.text || '', eventDate:knownDate(event.date) ? event.date : null,
          locator:event.evidenceLocator || event.supportingLocation || null,
          sources:eventSources.map(id => sourceMap.get(id))});
      }
      const scoped = chronology.filter(event => !selectedYear || !event.eventDate || event.eventDate.slice(0,4) === selectedYear);
      if (selectedYear && !scoped.length && !unresolvedReferences) continue;
      const dated = scoped.map(event => event.eventDate).filter(Boolean).sort();
      const roles = currentCases.flatMap(item => array(item.participants).filter(participant => participant.id === actorId).map(participant => ({caseId:item.id, text:participant.role || 'Улога није наведена'})));
      const responses = currentCases.map(item => item.rebuttal ? {caseId:item.id, ...item.rebuttal, sources:array(item.rebuttal.sourceIds).map(id => sourceMap.get(id)).filter(Boolean)} : null).filter(Boolean);
      group.records.push({id:signal.id, title:signal.label || group.label, caseIds:currentCases.map(item => item.id),
        cases:currentCases.map(item => ({id:item.id, title:item.title, outcome:item.legalOutcome || 'UNKNOWN', status:item.status})),
        roles, chronology:scoped, period:dated.length ? {from:dated[0], to:dated[dated.length-1]} : null,
        unknownDates:scoped.filter(event => !event.eventDate).length, unresolvedReferences, unavailableCases:plannedCaseIds.length-currentCases.length,
        unrepresentedEvents:Math.max(0, currentCases.reduce((sum,item) => sum + array(item.events).length,0) - accepted.size),
        questions:array(signal.requiredEvidence).filter(value => typeof value === 'string'),
        disconfirmers:array(signal.disconfirmers).filter(value => typeof value === 'string'),
        alternativeTest:plan.alternativeTest || null, responses,
        independence:plan.sourceIndependence === 'NOT_ASSESSED' ? 'NOT_ASSESSED' : 'UNKNOWN'});
    }
    return {actor, groups, count:groups.reduce((sum,group) => sum + group.records.length,0), available:Array.isArray(signals) || Array.isArray(signals?.signals), year:selectedYear};
  }

  function renderPanel(input = {}) {
    const model = build(input);
    if (!model.actor) return '';
    const source = item => {
      const url = safeUrl(item.url);
      const title = escape(item.title || item.publisher || 'Извор');
      return `<li>${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>` : title}<small>Објављено: ${escape(date(item.publishedAt))}</small></li>`;
    };
    const list = (items, fallback) => items.length ? `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : `<p>${fallback}</p>`;
    const event = item => `<li><time>${escape(date(item.eventDate))}</time><p>${escape(item.text)}</p><small>Место у извору: ${escape(item.locator || 'није наведено; проверити изворни пасус')}</small><ul class="investigation-dimension-sources">${item.sources.map(source).join('')}</ul><a href="#/slucaj/${encodeURIComponent(item.caseId)}">Пуна хронологија предмета →</a></li>`;
    const record = item => `<details class="investigation-dimension-record"><summary><span>ПИТАЊЕ ЗА ПРОВЕРУ</span><strong>${escape(item.title)}</strong><small>${item.period ? `Датирани догађаји у избору: ${escape(item.period.from)} / ${escape(item.period.to)}` : 'Период није утврђен'}${item.unknownDates ? ` · ${item.unknownDates} догађаја без датума` : ''}</small></summary><div class="investigation-dimension-body">
      <h5>Улога у предмету</h5>${item.roles.map(role => `<p>${escape(role.text)} <a href="#/slucaj/${encodeURIComponent(role.caseId)}">Предмет →</a></p>`).join('')}
      <h5>Документи и догађаји за проверу</h5>${item.chronology.length ? `<ol class="investigation-dimension-events">${item.chronology.map(event).join('')}</ol>` : '<p>У овом избору нема поново повезаних догађаја са доступним извором.</p>'}
      ${item.unresolvedReferences ? `<p class="investigation-dimension-unknown">${item.unresolvedReferences} веза до догађаја не одговара садашњем извозу или нема доступан запис извора. Стари садржај није пренет.</p>` : ''}
      ${item.unavailableCases ? `<p class="investigation-dimension-unknown">${item.unavailableCases} повезаних предмета није доступно у садашњем извозу. Њихови исходи и одговори су непознати.</p>` : ''}
      ${item.unrepresentedEvents ? `<p class="investigation-dimension-unknown">${item.unrepresentedEvents} догађаја из повезаних предмета није обухваћено поново повезаним доказним тачкама. Пуна хронологија је у предмету.</p>` : ''}
      <h5>Шта недостаје за закључак</h5>${list(item.questions,'Питања нису наведена.')}<h5>Шта би оспорило претпоставку</h5>${list(item.disconfirmers,'Противпровера није наведена.')}${item.alternativeTest ? `<p>${escape(item.alternativeTest)}</p>` : ''}
      <h5>Одговори и деманти у повезаним предметима</h5>${item.responses.length ? item.responses.map(response => `<blockquote><p>${escape(response.text || 'Текст одговора није наведен.')}</p><footer>${escape(response.by || 'Аутор није наведен')} · Датум: ${escape(date(response.date))}</footer><ul class="investigation-dimension-sources">${response.sources.map(source).join('') || '<li>Извор одговора није доступан у овом извозу.</li>'}</ul></blockquote>`).join('') : '<p>Одговор није унет у повезане предмете. То не значи да одговор не постоји.</p>'}
      <h5>Последње унето стање предмета</h5>${item.cases.map(caseItem => `<p><a href="#/slucaj/${encodeURIComponent(caseItem.id)}">${escape(caseItem.title)}</a>: ${escape(outcomeLabels[caseItem.outcome] || 'Статус исхода захтева проверу')}. ${escape(caseItem.status?.label || 'Стање није наведено.')} <small>Стање на: ${escape(date(caseItem.status?.asOf))}</small></p>`).join('')}
      <p class="investigation-dimension-unknown">Исход је везан за предмет. Не утврђује личну одговорност сваког учесника. Независност извора ${item.independence === 'NOT_ASSESSED' ? 'није оцењена' : 'није позната'}.</p>
      <a class="investigation-dimension-question" href="#/signali?pitanje=${encodeURIComponent(item.id)}">Отвори изворно питање и приложи доказ →</a>
    </div></details>`;
    return `<section class="investigation-dimensions" aria-label="Истраживачка питања за актера"><header><span class="investigation-dimensions-kicker">ОД ВЕЗЕ ДО ПРОВЕРЉИВОГ ПИТАЊА</span><h3>Корист, поступање и одговорност</h3><p><a href="${route(model.actor)}">${escape(model.actor.name)}</a> · ${model.count} питања у садашњем избору${model.year ? ` · година ${escape(model.year)}` : ''}</p></header><p class="investigation-dimensions-notice">Питања су из постојећег истраживачког извоза. Улога, корист, намера, заштита и повреда правила проверавају се одвојено. Ово нису нови утврђени налази.${model.year ? ' Догађаји без датума остају видљиви као непознати. Одговори и исходи су приказани и када су изван изабране године.' : ''}</p>${!model.available ? '<p role="status">Истраживачки извоз није учитан. Обухват питања је непознат.</p>' : model.count ? model.groups.filter(group => group.records.length).map(group => `<section class="investigation-dimension-group" data-investigation-dimension="${group.id}"><h4>${escape(group.label)} <span>${group.records.length}</span></h4><p>${escape(group.boundary)}</p>${group.records.map(record).join('')}</section>`).join('') : '<p>Нема поново повезаних питања у овом избору. То не доказује одсуство користи, заштите или неправилности.</p>'}</section>`;
  }
  window.DOSIJE_INVESTIGATION_DIMENSIONS = Object.freeze({build, renderPanel});
})();
