(() => {
  'use strict';
  const plural = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const labels = {
    'asset-declaration-change':'Промене пријављене имовине',
    'largest-documented-event-gap':'Покривеност кроз време',
    'mechanism-beneficiary':'Могући корисник',
    'mechanism-cross-case':'Веза између предмета',
    'mechanism-institutional-conduct':'Поступање институција',
    'mechanism-legal-elements':'Правни елементи',
    'missing-final-outcome':'Последњи исход',
    'money-claim-boundaries':'Обухват новчаних тврдњи',
    'claim_conflicts':'Супротстављени наводи',
    'source-title-publisher-duplicate-hint':'Порекло извора',
    'strict-legal-comparability':'Упоредивост одлука',
    'corpus-pattern-detector':'Обрасци у изворима'
  };
  const methodLabel = method => labels[method] || 'Провера извора';
  const safeUrl = value => {
    try { const url = new URL(String(value)); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  const date = value => {
    if (!value) return 'није наведен';
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? `${Number(match[3])}.${Number(match[2])}.${match[1]}.` : String(value);
  };
  const list = (items, fallback) => Array.isArray(items) && items.length
    ? `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`
    : `<p>${fallback}</p>`;

  const caseIds = signal => [...new Set([...(Array.isArray(signal.caseIds) ? signal.caseIds : []), ...(Array.isArray(signal.investigationPlan?.caseIds) ? signal.investigationPlan.caseIds : []), signal.caseId].filter(id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._~-]*$/.test(id)))];
  function renderCaseLink(id, data) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._~-]*$/.test(id)) return '';
    if (!Array.isArray(data?.signals)) return '<p>Истраживачка питања нису учитана; њихов обухват за овај предмет није познат.</p>';
    const count = data.signals.filter(signal=>caseIds(signal).includes(id)).length;
    return '<section class="signals-case-entry" aria-label="Питања за овај предмет"><h2>Шта још треба проверити?</h2><p>' + count + ' питања из тренутног истраживачког снимка изричито наводе овај предмет. То нису нови налази нити број неправилности.</p>' + (count ? '<a href="#/signali?predmet=' + encodeURIComponent(id) + '">Отвори питања, потребне доказе и противпроверу</a>' : '<p>Нула питања у снимку не доказује одсуство нерешених питања или неправилности.</p>') + '</section>';
  }
  // Navigation over declared references only, never an inferred factual graph.
  function buildQuestionNetwork({signals = [], sources} = {}) {
    const catalogAvailable = Array.isArray(sources);
    const validId = id => { if (typeof id !== 'string' || !id.trim()) return false; try { encodeURIComponent(id); return true; } catch { return false; } };
    const unique = rows => {
      const counts = new Map();
      for (const row of rows) if (validId(row?.id)) counts.set(row.id, (counts.get(row.id) || 0) + 1);
      return new Map(rows.filter(row => validId(row?.id) && counts.get(row.id) === 1).map(row => [row.id, row]));
    };
    const questions = unique(Array.isArray(signals) ? signals : []);
    const registry = unique(Array.isArray(sources) ? sources : []);
    const refs = new Map(), postings = new Map(), held = new Map();
    for (const [id, question] of questions) {
      const urls = new Map(); let unresolved = 0;
      for (const ref of new Set(Array.isArray(question.evidenceRefs) ? question.evidenceRefs : [])) {
        const source = registry.get(ref);
        if (!source || typeof source.url !== 'string' || !safeUrl(source.url) || window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(source, id)) { unresolved++; continue; }
        // Keep exact declared URL: no AMP, redirects, query stripping, or name-based joins.
        if (!urls.has(source.url)) urls.set(source.url, []);
        urls.get(source.url).push(ref);
      }
      for (const [url, ids] of urls) {
        ids.sort();
        if (!postings.has(url)) postings.set(url, new Set());
        postings.get(url).add(id);
      }
      refs.set(id, urls); held.set(id, unresolved);
    }
    const lexical = (a,b) => a < b ? -1 : a > b ? 1 : 0;
    return Object.freeze({
      related(id, {limit = 5} = {}) {
        const own = refs.get(id);
        if (!own || !catalogAvailable) return {available:false, coverage:'UNKNOWN', rows:[], total:0, unresolvedRefs:null};
        const candidates = new Map();
        for (const [url, ownIds] of own) {
          const users = postings.get(url);
          for (const otherId of users) {
            if (otherId === id) continue;
            if (!candidates.has(otherId)) candidates.set(otherId, []);
            candidates.get(otherId).push({url, sourceIds:[...ownIds], otherSourceIds:[...refs.get(otherId).get(url)], questionCount:users.size});
          }
        }
        const ranked = [...candidates].map(([questionId,shared]) => {
          shared.sort((a,b)=>a.questionCount-b.questionCount || lexical(a.url,b.url));
          return {questionId, label:questions.get(questionId).label || questionId, shared,
            sharedUrlCount:shared.length, sourceUrlCount:refs.get(questionId).size,
            overlapRatio:shared.length/(own.size+refs.get(questionId).size-shared.length),
            rarityScore:shared.reduce((sum,item)=>sum+1/item.questionCount,0),
            unresolvedRefs:held.get(questionId)};
        }).sort((a,b)=>b.sharedUrlCount-a.sharedUrlCount || b.rarityScore-a.rarityScore || b.overlapRatio-a.overlapRatio || lexical(a.questionId,b.questionId));
        const cap = Number.isInteger(limit) ? Math.max(0, Math.min(50,limit)) : 5;
        return {available:true, coverage:held.get(id) ? 'PARTIAL_UNKNOWN' : 'RESOLVED_DECLARED_REFS', rows:ranked.slice(0,cap), total:ranked.length, sourceUrlCount:own.size, unresolvedRefs:held.get(id)};
      },
      questionCount: questions.size,
      sourceUrlCount: postings.size
    });
  }
  function renderQuestionNeighbors(network, signal) {
    const result = network.related(signal.id);
    if (!result.available) return '<section class="signals-source-neighbors"><h3>Навигација кроз исте изворе</h3><p>Каталог извора или идентитет питања није доступан. Обухват заједничких референци је непознат, а не нула.</p></section>';
    if (!result.total && !result.unresolvedRefs) return '';
    return '<section class="signals-source-neighbors" style="overflow-wrap:anywhere"><h3>Настави истраживање кроз исте изворе</h3><p>Навигација кроз изричите референце свих учитаних питања, ван тренутног филтера. Иста тачна URL адреса броји се једном, чак и када има више ID записа. Заједнички извор није независна потврда, веза актера или доказ одговорности.</p><p>Приказано '+result.rows.length+' од '+result.total+' питања са заједничким извором. Редослед: број заједничких адреса, затим ређе коришћене адресе и удео преклапања. То није оцена истинитости.</p><ul>'+result.rows.map(row=>'<li><a href="#/signali?pitanje='+escape(encodeURIComponent(row.questionId))+'">'+escape(row.label)+'</a><p>'+row.sharedUrlCount+' заједничких адреса / '+row.sourceUrlCount+' разрешених адреса другог питања.</p><details><summary>Зашто је ово питање предложено?</summary><ul>'+row.shared.map(ref=>'<li><a href="'+escape(safeUrl(ref.url))+'" target="_blank" rel="noopener noreferrer" aria-label="Отвори заједнички извор у новом језичку">'+escape(ref.url)+'</a><p>Наведено у '+ref.questionCount+' питања. ID у овом питању: '+escape(ref.sourceIds.join(', '))+'. ID у другом: '+escape(ref.otherSourceIds.join(', '))+'.</p></li>').join('')+'</ul>'+(row.unresolvedRefs?'<p>'+row.unresolvedRefs+' референци другог питања није разрешено и није коришћено за рангирање.</p>':'')+'</details></li>').join('')+'</ul>'+(result.unresolvedRefs?'<p>'+result.unresolvedRefs+' референци овог питања није разрешено или захтева додатни контекст. Одсуство предлога не доказује одсуство везе.</p>':'')+'</section>';
  }

  function renderPage({data, sources, method = 'all', page = 0, entities = new Map(), cases = new Map(), evidenceFeed = null, resolveSources = () => [], entityRoute = () => ''}) {
    const signalRows = Array.isArray(data?.signals) ? data.signals : [];
    const signals = signalRows.filter(signal=>{if(!signal||typeof signal!=='object'||Array.isArray(signal)||typeof signal.id!=='string'||!signal.id.trim())return false;try{encodeURIComponent(signal.id);return true;}catch{return false;}});
    const heldSignalRows = signalRows.length-signals.length;
    const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.hash.split('?')[1] || '');
    const invalidScope = ['pitanje','predmet'].some(key=>params.has(key) && (params.getAll(key).length !== 1 || !params.get(key)));
    const selected = params.get('pitanje'), selectedCase = params.get('predmet');
    const scoped = invalidScope ? [] : signals.filter(signal=>!selectedCase || caseIds(signal).includes(selectedCase));
    const counts = new Map();
    scoped.forEach(signal => counts.set(signal.method, (counts.get(signal.method) || 0) + 1));
    const methods = [...counts.keys()].sort((a, b) => Number(b === 'claim_conflicts') - Number(a === 'claim_conflicts'));
    const filtered = scoped.filter(signal => selected ? signal.id === selected : method === 'all' || signal.method === method)
      .sort((a, b) => Number(b.method === 'claim_conflicts') - Number(a.method === 'claim_conflicts'));
    const pages = Math.max(1, Math.ceil(filtered.length / 32));
    const current = Math.max(0, Math.min(Number.isFinite(Number(page)) ? Math.floor(Number(page)) : 0, pages - 1));
    const shown = filtered.slice(current * 32, current * 32 + 32);

    const subjects = signal => (Array.isArray(signal.subjects) ? signal.subjects : []).filter(id => !caseIds(signal).includes(id)).map(id => {
      const entity = entities.get(id);
      if (!entity) return `<span>${escape(id)}</span>`;
      const href = entityRoute(entity);
      return href ? `<a href="${escape(href)}">${escape(entity.name)}</a>` : `<span>${escape(entity.name)}</span>`;
    }).join('');
    const sourceHTML = (signal, extra = data?.sources || [], scopeId = signal?.id) => {
      const sources = resolveSources(signal, extra);
      const rendered = (Array.isArray(sources) ? sources : []).map(source => {
        const url = safeUrl(source.url);
        if (!url) return '';
        if (window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(source,scopeId)) return '<li>' + window.DOSIJE_SOURCE_SCOPE_CAUTION.render(source,scopeId) + '</li>';
        const location = source.supportingLocation || source.location || source.evidenceLocator;
        const passage = source.passage || source.supportingPassage;
        const review = ({AI_SOURCE_REVIEW_PENDING_EDITORIAL:'чека уредничку проверу',SOURCE_PASSAGE_REVIEWED:'пасус означен као прегледан у извозу',CURRENT_ARTICLE_NOT_RETRIEVED:'текст није преузет',UNKNOWN:'није познат'})[source.reviewStatus] || 'није наведен';
        return `<li><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(source.publisher || source.title || 'Извор')}${source.publisher && source.title ? ` · ${escape(source.title)}` : ''} ↗</a>${location ? `<p><strong>Тачно место:</strong> ${escape(location)}</p>` : ''}${passage ? `<p>${escape(passage)}</p>` : ''}<small>Објављено: ${escape(date(source.publishedAt))} · Догађај: ${escape(date(source.eventDate))} · Статус извора: ${escape(review)}</small></li>`;
      }).filter(Boolean).join('');
      return rendered ? `<ul class="signals-sources">${rendered}</ul>` : '<p>Извор са доступном везом није наведен у овом избору.</p>';
    };
    const primaryEvidence = signal => {
      if (evidenceFeed?.schema !== 'dosije.public.question-evidence.v1' || evidenceFeed.automaticGraphFacts !== 0 || !Array.isArray(evidenceFeed.records)) return '';
      const sourceTypes = {'court-judgment-review':'Судска пресуда: тачно наведени делови, не затварање целог предмета','procurement-award-decision':'Одлука о додели јавне набавке (не потписан уговор, исплата или извршење)','adopted-law':'Изворни усвојени закон (нормативни контекст, не оцена поступања)','adopted-law-amendment':'Усвојене измене закона (нормативни контекст, не оцена поступања)','adopted-financing-law':'Закон о потврђивању финансирања (не исплата)','official-correspondence-review':'Службени допис (контекст, не исход поступка)','institutional-policy-report':'Институционални извештај (контекст, не разрешење питања)','contextual-financing-protocol':'Протокол о финансирању (контекст, не потврда извршења)','environmental-scoping-decision':'Решење о обиму и садржају студије','investigative-case-summary':'Истраживачки преглед поступка','court-decision':'Судска одлука','regulation-catalog':'Каталошки запис прописа','official-project-description':'Пројектни опис органа','registered-contract-filing':'Пријава у регистру са уговорним прилогом','parliamentary-document':'Парламентарни документ','official-response':'Одговор институције','court-summary':'Судски преглед одлуке','official-statement':'Саопштење органа','regulatory-decision':'Регулаторна одлука','official-press-report':'Извештај на порталу органа','government-republished-report':'Пренети медијски извештај на порталу органа'};
      const supplemental = window.DOSIJE_CURATED_QUESTION_BINDINGS?.resolve(signal, window.DOSIJE_DATA?.sources) || {records:[],sourceIds:[],unresolvedCount:0,automaticGraphFacts:0};
      const supplementalValid = supplemental.automaticGraphFacts === 0 && Array.isArray(supplemental.records) && Array.isArray(supplemental.sourceIds);
      const candidates = [...evidenceFeed.records, ...(supplementalValid ? supplemental.records : [])].filter(record=>record && Array.isArray(record.questionIds) && record.questionIds.includes(signal.id));
      if (!candidates.length && !(supplementalValid && supplemental.unresolvedCount)) return '';
      const declared = new Set([...(Array.isArray(signal.sourceIds) ? signal.sourceIds : []),...(Array.isArray(signal.sources) ? signal.sources : []),signal.source,...(Array.isArray(signal.evidenceRefs) ? signal.evidenceRefs : [])].map(ref=>typeof ref === 'string' ? ref : ref?.id).filter(id=>typeof id === 'string'));
      if (supplementalValid) supplemental.sourceIds.forEach(id=>declared.add(id));
      const supplementalKeys = new Set((supplementalValid ? supplemental.records : []).map(record=>record.sourceId + '\n' + record.sourceUrl));
      const recordNavigation = record => {
        try { return '<a href="#/izvori?source=' + escape(encodeURIComponent(record.sourceId)) + '">Запис извора и остале везе у Досијеу</a>'; } catch { return ''; }
      };
      const accepted = [], seen = new Set();
      let unresolved = supplementalValid && Number.isInteger(supplemental.unresolvedCount) && supplemental.unresolvedCount > 0 ? supplemental.unresolvedCount : 0;
      for (const record of candidates) {
        const url = safeUrl(record.sourceUrl);
        const current = typeof record.sourceId === 'string' ? resolveSources({sourceIds:[record.sourceId]},[]) : [];
        const scopedExpoAward=record.sourceType!=='procurement-award-decision'||(
          signal.id==='largest-documented-event-gap:expo-procurement-disclosure'&&
          record.sourceId==='source-98e68e724c0e27ab3b64'&&
          record.sourceUrl==='https://www.mfin.gov.rs//upload/media/SWwYNd_6981be4b8971d.pdf'&&
          supplementalKeys.has(record.sourceId+'\n'+record.sourceUrl)&&
          supplemental.records.includes(record)&&record.contextRole==='institutional-context-not-resolution'&&
          record.sourceDate==='2026-01-27'&&record.dateKind==='decision'&&record.publishedAt===undefined&&
          record.criminalOutcomeEstablished===false);
        const scopedNoviSadEc=record.sourceId!=='source-dc834135777e9da4936a'||(
          signal.id==='missing-final-outcome:novi-sad-station-canopy-collapse'&&
          record.sourceUrl==='https://enlargement.ec.europa.eu/document/download/6e68ce26-b95b-48e1-921a-c60c12da8f00_en?filename=serbia-report-2025.pdf'&&
          supplementalValid&&supplemental.records.includes(record)&&record.sourceType==='institutional-policy-report'&&
          record.contextRole==='institutional-context-not-resolution'&&record.dateKind==='report-document-date'&&
          record.sourceDate==='2025-11-04'&&record.publishedAt===undefined&&record.criminalOutcomeEstablished===false);
        if (!scopedExpoAward || !scopedNoviSadEc || !validJudicialRecord(record) || !validNormativeRecord(record) || !validDocxContext(record) || !validSegmentContext(record) || !validCorrespondenceContext(record) || !validBrContext(record) || (Array.isArray(record.locators) && record.locators.some(locator=>locator && Object.hasOwn(locator,'paragraph')) && !['qualified-html-paragraphs','qualified-html-context-paragraphs','qualified-html-judicial-context'].includes(record.reviewBindingKind)) || (['qualified-html-paragraphs','qualified-html-context-paragraphs','qualified-html-judicial-context'].includes(record.reviewBindingKind) && (typeof record.rights !== 'string' || !record.rights.trim())) || (record.contextRole!=='judicial-record-not-case-closure'&&(record.reviewBindingKind === 'qualified-html-context-paragraphs' || (Array.isArray(record.locators) && record.locators.some(locator=>locator && Object.hasOwn(locator,'paragraph')) && record.contextRole !== undefined)) && (record.reviewBindingKind !== 'qualified-html-context-paragraphs' || record.sourceType !== 'official-statement' || record.contextRole !== 'institutional-context-not-resolution' || typeof record.contextLabel !== 'string' || !record.contextLabel.trim())) || (record.sourceType === 'institutional-policy-report' && (record.contextRole !== 'institutional-context-not-resolution' || typeof record.contextLabel !== 'string' || !record.contextLabel.trim() || typeof record.rights !== 'string' || !record.rights.trim())) || !url || !declared.has(record.sourceId) || (!Object.hasOwn(sourceTypes,record.sourceType) || (record.criminalOutcomeEstablished !== false && record.criminalOutcomeEstablished !== undefined)) || !Array.isArray(current) || current.length !== 1 || current[0]?.id !== record.sourceId || current[0]?.url !== record.sourceUrl || !safeUrl(current[0]?.url) || Boolean(window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(current[0],signal.id)) || ['title','summary','qualification','countercontext'].some(key=>typeof record[key] !== 'string' || !record[key].trim())) {
          unresolved++;
          continue;
        }
        const key = record.sourceId + '\n' + url;
        if (seen.has(key)) continue;
        seen.add(key);
        accepted.push(record);
      }

      let approvedAwardCaseNavigation='';
      if(accepted.some(record=>record.sourceType==='procurement-award-decision')){
        try{
          const scope=window.DOSIJE_CURATED_QUESTION_BINDINGS?.resolveQuestionScope?.(signal,window.DOSIJE_DATA?.sources);
          if(scope?.available===true&&scope.automaticGraphFacts===0&&scope.actualEvidenceStatus==='UNKNOWN'&&
             scope.provenance==='EXACT_APPROVED_CURRENT_QUESTION_AND_CANONICAL_NAMESPACES'&&
             Array.isArray(scope.caseIds)&&scope.caseIds.length===1&&scope.caseIds[0]==='expo-procurement-disclosure')
            approvedAwardCaseNavigation='<p><a href="#/slucaj/expo-procurement-disclosure">Отвори повезани предмет ЕКСПО набавки</a>. Веза ка предмету не мења статус питања.</p>';
        }catch{}
      }
      return '<section class="signals-primary-evidence"><h3>Шта прегледани извор говори, а шта не доказује</h3><p>Кратки прегледи су повезани само са тачним питањем и његовим декларисаним извором или изричито прегледаном допунском везом у учитаној бази. Поклапање адресе не потврђује непромењеност текста. Саопштење органа није аутоматски независно утврђена чињеница, судска одлука или актуелни статус поступка.</p>' + approvedAwardCaseNavigation + accepted.map(record=>'<article><h4>' + escape(record.title) + '</h4><p><strong>Порекло везе:</strong> ' + (supplementalKeys.has(record.sourceId + '\n' + record.sourceUrl) ? 'Изричито прегледана допунска веза. Изворно питање и граф нису аутоматски измењени.' : 'Декларисани извор из учитаног питања.') + '</p>' + (['institutional-context-not-resolution','institutional-counterstatement-not-resolution','normative-context-not-legality','judicial-record-not-case-closure'].includes(record.contextRole) ? '<p><strong>Улога везе:</strong> ' + escape(record.contextLabel) + '</p><p><strong>Атрибуција и услови овог прегледа:</strong> ' + escape(record.rights) + '</p>' : record.reviewBindingKind === 'qualified-html-paragraphs' ? '<p><strong>Атрибуција и услови овог прегледа:</strong> ' + escape(record.rights) + '</p>' : '') + '<p><strong>Врста извора:</strong> ' + escape(sourceTypes[record.sourceType] || 'Врста није утврђена овим приказом') + '</p><p><strong>Сажетак извора:</strong> ' + escape(record.summary) + '</p><p><strong>Граница закључивања:</strong> ' + escape(record.qualification) + '</p><p><strong>Противконтекст и ограничења:</strong> ' + escape(record.countercontext) + '</p><p>' + (record.sourceType === 'official-correspondence-review' && record.dateKind === 'document' ? 'Датум дописа: ' + escape(date(record.sourceDate)) + ' · Датум објаве није потврђен' : record.dateKind === 'report' ? 'Датум извештаја: ' + escape(date(record.sourceDate)) + ' · Датум објаве није потврђен' : record.dateKind === 'decision' ? 'Датум одлуке: ' + escape(date(record.sourceDate)) + ' · Датум објаве није потврђен' : record.dateKind === 'filing' ? 'Датум пријема пријаве: ' + escape(date(record.sourceDate)) : record.dateKind === 'page-date' ? 'Датум наведен на страници: ' + escape(date(record.sourceDate)) : record.dateKind === 'publication' ? 'Објављено: ' + escape(date(record.sourceDate)) : 'Објављено: ' + escape(date(record.publishedAt))) + ' · Преглед сажетка: ' + escape(date(record.reviewedAt)) + '</p>' + (Array.isArray(record.locators) && record.locators.length ? '<h5>Тачно место у извору</h5><ul>' + record.locators.filter(locator=>locator && (typeof locator.section === 'string' || Number.isInteger(locator.page))).map(locator=>'<li>' + locatorLink(record.sourceUrl,locator) + '</li>').join('') + '</ul>' : '<p>Тачно место није наведено у овом прегледу; отворите оригинал.</p>') + '<a href="' + escape(safeUrl(record.sourceUrl)) + '" target="_blank" rel="noopener noreferrer">Отвори прегледани извор ↗</a> · ' + recordNavigation(record) + '</article>').join('') + (unresolved ? '<p role="status">' + unresolved + ' прегледа није приказано јер веза питања и извора или обавезни контекст нису потврђени у тренутном извозу. То није доказ да документ не постоји.</p>' : '') + '</section>';
    };
    const eventProof = signal => {
      const planned = signal.investigationPlan?.chronology;
      if (!Array.isArray(planned) || !planned.length) return '';
      const linkedCases = new Set(caseIds(signal)), accepted = [], seen = new Set();
      let unresolved = 0;
      for (const ref of planned) {
        const item = ref && linkedCases.has(ref.caseId) ? cases.get(ref.caseId) : null;
        const event = Number.isInteger(ref?.eventIndex) && ref.eventIndex >= 0 && Array.isArray(item?.events) ? item.events[ref.eventIndex] : null;
        const ids = [...new Set(Array.isArray(event?.sourceIds) ? event.sourceIds : [])];
        const expected = [...new Set(Array.isArray(ref?.sourceIds) ? ref.sourceIds : [])];
        const resolved = ids.length ? ids.map(id=>resolveSources({sourceIds:[id]},[])) : [];
        if (!event || event.date !== ref.eventDate || !ids.length || ids.some(id=>typeof id !== 'string' || !id) || ids.length !== expected.length || ids.some(id=>!expected.includes(id)) || resolved.some((result,index)=>!Array.isArray(result) || result.length !== 1 || result[0]?.id !== ids[index] || !safeUrl(result[0].url) || window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(result[0],signal.id))) {
          unresolved++;
          continue;
        }
        const key = JSON.stringify([ref.caseId,ref.eventIndex]);
        if (seen.has(key)) continue;
        seen.add(key);
        accepted.push({item,event});
      }
      const shown = accepted.slice(0,10);
      return '<section class="signals-event-proof"><h3>Доказне тачке из садашње хронологије</h3><p>Веза се поново проверава по предмету, индексу догађаја, датуму и тачном списку извора. То није независна провера навода у тексту. Приказано ' + shown.length + ' од ' + accepted.length + ' поново повезаних тачака.</p>' + (shown.length ? '<ol>' + shown.map(({item,event})=>'<li><p><strong>Догађај у извозу:</strong> ' + escape(date(event.date)) + '</p><p>' + escape(event.text || 'Текст догађаја није наведен.') + '</p><p>Место у извору: ' + escape(event.evidenceLocator || event.supportingLocation || 'Није наведено; потребна је провера оригинала') + '</p>' + sourceHTML({sourceIds:event.sourceIds},[],signal.id) + '<a href="#/slucaj/' + escape(encodeURIComponent(item.id)) + '">Пуна хронологија предмета</a></li>').join('') + '</ol>' : '<p>Нема поново повезаних доказних тачака у овом избору.</p>') + (unresolved ? '<p role="status">' + unresolved + ' планираних веза не одговара садашњем догађају или нема доступан извор. Стари текст није пренет.</p>' : '') + (accepted.length > shown.length ? '<p>Остале доказне тачке проверите у повезаним предметима; овај приказ није цела хронологија.</p>' : '') + '</section>';
    };
    const caseContext = signal => {
      const ids = caseIds(signal);
      if (!ids.length) return '<p>Питање нема изричиту везу са предметом у овом снимку. Исход није изведен из имена или близине у мрежи.</p>';
      const outcomes = {UNKNOWN:'Исход није утврђен у извозу',CONVICTED_FINAL:'Правноснажна осуда у предмету',ACQUITTED_FINAL:'Правноснажни ослобађајући исход у предмету',ACQUITTED:'Ослобађајући исход у предмету',DISMISSED:'Одбачен или обустављен поступак у предмету',ONGOING:'Поступак у току према извозу',NOT_APPLICABLE:'Судски исход није примењив на овај предмет'};
      return '<p>Контекст је из тренутно учитаних предмета, а не нова провера. Исход предмета не утврђује личну одговорност сваког учесника. Одговори и каснија стања остају приказани уз старије питање.</p>' + ids.map(id => {
        const item = cases.get(id);
        if (!item) return '<p>Повезани предмет ' + escape(id) + ' није доступан у садашњем извозу. Његов исход и одговори остају непознати.</p>';
        const reply = item.rebuttal;
        return '<section class="signals-case-context"><h4><a href="#/slucaj/' + escape(encodeURIComponent(id)) + '">' + escape(item.title || id) + '</a></h4><p><strong>Последње унето стање:</strong> ' + escape(item.status?.label || 'Није наведено') + '</p><p>Стање на: ' + escape(date(item.status?.asOf)) + '. Исход према извозу: ' + escape(outcomes[item.legalOutcome] || 'Исход захтева проверу') + '.</p>' + (item.unknownNote ? '<p>' + escape(item.unknownNote) + '</p>' : '') + '<h5>Одговор или деманти</h5>' + (reply ? '<blockquote><p>' + escape(reply.text || 'Текст одговора није наведен') + '</p><footer>' + escape(reply.by || 'Аутор није наведен') + ' · Датум: ' + escape(date(reply.date)) + '</footer></blockquote>' + sourceHTML(reply, [],signal.id) : '<p>Одговор није унет у овај предмет. То не значи да одговор не постоји.</p>') + '<a href="#/slucaj/' + escape(encodeURIComponent(id)) + '">Пуна хронологија, учесници и извори предмета</a></section>';
      }).join('');
    };
    const questionNetwork = buildQuestionNetwork({signals:signalRows, sources:sources === undefined ? data?.sources : sources});
    const cards = shown.map((signal, index) => `<article class="signals-card">
      <div class="signals-card-head"><span class="signals-marker">${String(current * 32 + index + 1).padStart(2, '0')}</span><div><span class="signals-kind">${escape(methodLabel(signal.method))}</span><h2>${escape(signal.label || 'Питање за проверу')}</h2></div></div>
      <p class="signals-why">${escape(signal.why || 'Образложење није наведено.')}</p>
      <a href="#/signali?pitanje=${encodeURIComponent(signal.id)}${selectedCase ? '&amp;predmet=' + encodeURIComponent(selectedCase) : ''}">Стална веза за ово питање</a>
      <div class="signals-subjects">${subjects(signal)}${caseIds(signal).map(id => `<a href="#/slucaj/${escape(id)}">Отвори предмет: ${escape(id)}</a>`).join('')}</div>
      <details class="signals-evidence"><summary>Отвори питање и доказе <span aria-hidden="true">+</span></summary>
        <div class="signals-evidence-body">${primaryEvidence(signal)}${eventProof(signal)}${renderQuestionNeighbors(questionNetwork,signal)}<section><h3>Шта треба проверити</h3>${list(signal.requiredEvidence, 'Тражени доказ није наведен.')}</section><section><h3>Шта би оспорило хипотезу</h3>${list(signal.disconfirmers, 'Начин оспоравања није наведен.')}</section><section><h3>Последње стање и одговори у предметима</h3>${caseContext(signal)}</section><section><h3>Извори у овом избору</h3>${sourceHTML(signal)}</section></div>
        <button type="button" class="signals-contribute" data-action="contribute" data-kind="pitanje" data-signal="${escape(signal.id)}">Имам извор за ово питање →</button>
      </details></article>`).join('');
    const button = (value, title, count) => `<button type="button" data-action="filter" data-group="signalMethod" data-value="${escape(value)}" aria-pressed="${method === value}"><span>${escape(title)}</span><b>${count}</b></button>`;
    return `<section class="signals-scene" aria-label="Истраживачки трагови"><header class="signals-intro"><div><span class="signals-kicker">ИСТРАЖИВАЧКА ТАБЛА / ПИТАЊА ЗА ПРОВЕРУ</span><h1>Прати траг.</h1><p>Изабери област, отвори питање и погледај шта недостаје да би се проверило.</p></div><div class="signals-stamp"><strong>${signals.length}</strong><span>питања у бази</span></div></header>
      <p class="signals-caution"><strong>Хипотезе, не пресуде.</strong> Ови сигнали указују на питања и празнине у изворима. Супротстављени наводи нису аутоматски утврђене противречности. Број сигнала није број кривичних дела.</p>
      ${data?.notice ? `<p class="signals-caution">${escape(data.notice)}</p>` : ''}
      <p class="signals-caution">Питања и податке можеш да анализираш и помоћу LLM-а. Приложи извор, исправку или противдоказ преко дугмета на питању. <a href="https://github.com/Vuk97/dosije" target="_blank" rel="noopener noreferrer">Код и подаци на GitHub-у ↗</a>${selected || selectedCase ? ' · <a href="#/signali">Прикажи сва питања</a>' : ''}</p>
      ${heldSignalRows ? '<p role="status">Део записа питања није приказан због неисправног облика или идентификатора. Остала питања су задржана; то није доказ да неприказана питања не постоје.</p>' : ''}${invalidScope ? '<p role="alert">Избор питања или предмета није једнозначан. Ниједно питање није аутоматски изабрано.</p>' : selectedCase ? '<p class="signals-caution">Питања само за тачан предмет: ' + escape(cases.get(selectedCase)?.title || selectedCase) + '. ' + (cases.has(selectedCase) ? '<a href="#/slucaj/' + escape(encodeURIComponent(selectedCase)) + '?source-reference=encoded">Назад на предмет и хронологију</a>' : 'Предмет није доступан у учитаном графу.') + '</p>' : ''}
      <div class="signals-filter-head"><div><span>01 / ИЗАБЕРИ ОБЛАСТ</span><h2>Шта желиш да провериш?</h2></div><p>Изабрани филтер мења приказана питања.</p></div><div class="signals-filters" aria-label="Филтер по методи">${button('all', 'Све области', scoped.length)}${methods.map(item => button(item, methodLabel(item), counts.get(item))).join('')}</div>
      <div class="signals-results-head"><div><span>02 / ОТВОРИ ТРАГ</span><h2>Питања за проверу</h2></div><p aria-live="polite">${filtered.length} у избору · ${filtered.length ? current * 32 + 1 : 0} - ${Math.min((current + 1) * 32, filtered.length)}</p></div><div class="signals-board">${cards || '<p class="signals-empty">Нема питања у овом избору. Изабери другу област.</p>'}</div>
      <nav class="signals-pages" aria-label="Странице питања"><button type="button" data-action="signal-prev" ${current === 0 ? 'disabled' : ''}>← Претходна</button><span>Страна ${current + 1} / ${pages}</span><button type="button" data-action="signal-next" ${current === pages - 1 ? 'disabled' : ''}>Следећа →</button></nav>
      ${selected || selectedCase ? '' : comentionBoard()}
      <p class="signals-footnote">Верзија података: ${escape(data?.version || 'није наведена')}. Присуство субјекта у запису не утврђује одговорност.</p></section>`;
  }

  function comentionBoard(all = window.DOSIJE_COMENTIONS) {
    if (!all || !Array.isArray(all.top) || !all.top.length) return '';
    const label = {jak:'јак', srednji:'средњи', slab:'слаб'};
    const name = id => (all.names[id] || [])[1] || id;
    const route = id => `#/${(all.names[id] || [])[0] === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(id)}`;
    const safe = url => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
    const rows = all.top.slice(0, 40).map(([a, b, articles, sentences, lift, strength, examples]) => {
      const ex = (examples || [])[0];
      const link = ex && safe(ex[3]);
      return `<li class="comention comention-${escape(strength)}"><div><a href="${route(a)}">${escape(name(a))}</a> и <a href="${route(b)}">${escape(name(b))}</a> <span class="comention-badge">${escape(label[strength] || strength)}</span></div><small>${plural(articles, 'заједнички чланак', 'заједничка чланка', 'заједничких чланака')} · ${plural(sentences, 'реченица', 'реченице', 'реченица')} са оба имена · ${escape(String(lift).replace('.', ','))} пута чешће него случајно${link ? ` · <a href="${escape(link)}" target="_blank" rel="noopener noreferrer">пример: ${escape(ex[2] || 'чланак')}</a>` : ''}</small></li>`;
    }).join('');
    return `<section class="signals-comentions comentions" aria-label="Парови који се често помињу заједно"><div class="signals-results-head"><div><span>03 / НОВИ ТРАГОВИ ИЗ ЧЛАНАКА</span><h2>Ко се често помиње заједно, а веза није у бази</h2></div><p>${plural(all.newPairs, 'пар', 'пара', 'парова')} из ${Number(all.articles).toLocaleString('sr-RS')} чланака</p></div>
      <p class="signals-caution">${escape(all.note)} Парови са везом која је већ забележена у бази овде нису приказани.</p><ol class="comention-list">${rows}</ol></section>`;
  }

  function validSegmentContext(record){
    const relevant=record?.reviewBindingKind==='qualified-html-context-segments'||(Array.isArray(record?.locators)&&record.locators.some(l=>l&&Object.hasOwn(l,'segmentIndex')));
    if(!relevant)return true;
    if(record.reviewBindingKind!=='qualified-html-context-segments'||record.sourceType!=='official-statement'||record.contextRole!=='institutional-context-not-resolution'||!['contextLabel','rights'].every(k=>typeof record[k]==='string'&&record[k].trim())||!Array.isArray(record.locators)||!record.locators.length)return false;
    const seen=new Set();return record.locators.every(l=>{
      if(!l||typeof l!=='object'||Array.isArray(l))return false;
      const common=['segmentIndex','kind','headingId','headingText','headingTag','segmentSha256','section'];
      const keys=l.kind==='paragraph'?[...common,'paragraphIndex']:l.kind==='list-item'?[...common,'listIndex','itemIndex']:l.kind==='table-row'?[...common,'tableIndex','rowIndex']:[];
      const pos=n=>Number.isInteger(n)&&n>0,txt=t=>typeof t==='string'&&t.trim();
      const heading=(txt(l.headingId)&&!Object.hasOwn(l,'headingText')&&!Object.hasOwn(l,'headingTag'))||(!Object.hasOwn(l,'headingId')&&txt(l.headingText)&&typeof l.headingTag==='string'&&/^h[1-6]$/.test(l.headingTag));
      if(!keys.length||Object.keys(l).some(k=>!keys.includes(k))||!heading||!pos(l.segmentIndex)||seen.has(l.segmentIndex)||typeof l.segmentSha256!=='string'||!(/^[a-f0-9]{64}$/).test(l.segmentSha256)||!txt(l.section))return false;
      seen.add(l.segmentIndex);return l.kind==='paragraph'?pos(l.paragraphIndex):l.kind==='list-item'?pos(l.listIndex)&&pos(l.itemIndex):pos(l.tableIndex)&&pos(l.rowIndex);
    });
  }

  function validCorrespondenceContext(record){
    if(record?.sourceType!=='official-correspondence-review'&&record?.reviewBindingKind!=='qualified-pdf-context-correspondence')return true;
    return record.sourceType==='official-correspondence-review'&&record.reviewBindingKind==='qualified-pdf-context-correspondence'&&record.contextRole==='institutional-context-not-resolution'&&['contextLabel','rights','sourceDate'].every(k=>typeof record[k]==='string'&&record[k].trim())&&record.dateKind==='document'&&Array.isArray(record.locators)&&record.locators.length>0&&record.locators.every(l=>l&&Number.isInteger(l.page)&&l.page>0&&!['paragraph','blockIndex','segmentIndex'].some(k=>Object.hasOwn(l,k)));
  }
  function validBrContext(record){
    const relevant=record?.reviewBindingKind==='qualified-html-context-br-blocks'||record?.contextRole==='institutional-counterstatement-not-resolution'||(Array.isArray(record?.locators)&&record.locators.some(l=>l&&Object.hasOwn(l,'blockIndex')));
    if(!relevant)return true;
    return record.reviewBindingKind==='qualified-html-context-br-blocks'&&record.contextRole==='institutional-counterstatement-not-resolution'&&record.sourceType==='official-statement'&&['contextLabel','rights'].every(k=>typeof record[k]==='string'&&record[k].trim())&&Array.isArray(record.locators)&&record.locators.length>0&&record.locators.every(l=>l&&Number.isInteger(l.blockIndex)&&l.blockIndex>0&&typeof l.blockSha256==='string'&&/^[a-f0-9]{64}$/.test(l.blockSha256)&&['containerTag','containerId','containerClass','section'].every(k=>typeof l[k]==='string'&&l[k].trim())&&!['page','paragraph','segmentIndex'].some(k=>Object.hasOwn(l,k)));
  }
  function validJudicialRecord(record) {
    const relevant=record?.contextRole==='judicial-record-not-case-closure'||record?.reviewBindingKind==='qualified-html-judicial-context'||['court-judgment-review'].includes(record?.sourceType);
    if(!relevant)return true;
    return record.contextRole==='judicial-record-not-case-closure'&&record.reviewBindingKind==='qualified-html-judicial-context'&&['court-judgment-review'].includes(record.sourceType)&&['contextLabel','rights'].every(k=>typeof record[k]==='string'&&record[k].trim())&&record.criminalOutcomeEstablished===false&&['sourceDate','dateKind','publishedAt'].every(k=>record[k]===undefined)&&Array.isArray(record.locators)&&record.locators.length>0&&record.locators.every(l=>l&&Object.keys(l).every(k=>['paragraph','paragraphSha256','section'].includes(k))&&Number.isInteger(l.paragraph)&&l.paragraph>0&&/^[a-f0-9]{64}$/.test(l.paragraphSha256)&&typeof l.section==='string'&&l.section.trim());
  }

  function validNormativeRecord(record) {
    const relevant=record?.contextRole==='normative-context-not-legality'||record?.reviewBindingKind==='qualified-pdf-normative-context'||['adopted-law','adopted-law-amendment'].includes(record?.sourceType);
    if(!relevant)return true;
    return record.contextRole==='normative-context-not-legality'&&record.reviewBindingKind==='qualified-pdf-normative-context'&&['adopted-law','adopted-law-amendment'].includes(record.sourceType)&&['contextLabel','rights'].every(k=>typeof record[k]==='string'&&record[k].trim())&&record.criminalOutcomeEstablished===false&&['sourceDate','dateKind','publishedAt'].every(k=>record[k]===undefined)&&Array.isArray(record.locators)&&record.locators.length>0&&record.locators.every(l=>l&&Object.keys(l).every(k=>['page','section'].includes(k))&&Number.isInteger(l.page)&&l.page>0&&typeof l.section==='string'&&l.section.trim());
  }

  function validDocxContext(record){
    if(record?.sourceType!=='adopted-financing-law'&&record?.reviewBindingKind!=='qualified-docx-context'&&!(record?.locators||[]).some(l=>l?.ooxmlParagraph!==undefined))return true;
    return record.sourceType==='adopted-financing-law'&&record.reviewBindingKind==='qualified-docx-context'&&record.contextRole==='institutional-context-not-resolution'&&['contextLabel','rights'].every(k=>typeof record[k]==='string'&&record[k].trim())&&Array.isArray(record.locators)&&record.locators.length>0&&record.locators.every(l=>l&&Object.keys(l).every(k=>['ooxmlParagraph','paragraphSha256','section'].includes(k))&&Number.isInteger(l.ooxmlParagraph)&&l.ooxmlParagraph>0&&/^[a-f0-9]{64}$/.test(l.paragraphSha256)&&typeof l.section==='string'&&l.section.trim());
  }
  function locatorLink(sourceUrl,locator){
    if(Number.isInteger(locator.ooxmlParagraph)&&locator.ooxmlParagraph>0)return escape('DOCX пасус '+locator.ooxmlParagraph+': '+locator.section)+' (без директног сидра; није PDF страна)';
    if(Number.isInteger(locator.segmentIndex)&&locator.segmentIndex>0){
      const native=locator.kind==='paragraph'?'Пасус '+locator.paragraphIndex:locator.kind==='table-row'?'Табела '+locator.tableIndex+', ред '+locator.rowIndex+' (укључујући заглавље)':'Листа '+locator.listIndex+', ставка '+locator.itemIndex;
      const heading=locator.headingId||locator.headingTag+' са насловом „'+locator.headingText+'“ (без ID сидра)';
      const label='HTML сегмент '+locator.segmentIndex+' · '+native+' · одељак '+heading+': '+locator.section;
      const url=safeUrl(sourceUrl);return escape(label)+(url?' · <a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">Отвори оригинални билтен</a> (без директног линка на сегмент)':'');
    }
    if(Number.isInteger(locator.blockIndex)&&locator.blockIndex>0){const text='HTML блок '+locator.blockIndex+' одвојен преломима (br) · контејнер '+locator.containerTag+'#'+locator.containerId+'.'+locator.containerClass+': '+locator.section;const url=safeUrl(sourceUrl);return escape(text)+(url?' · <a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">Отвори изворну страницу</a> (без директног линка на блок)':'');}
    if(Number.isInteger(locator.paragraph)&&locator.paragraph>0){const text='Пасус сачуваног текста '+locator.paragraph+': '+(typeof locator.section==='string'?locator.section:'');const url=safeUrl(sourceUrl);return escape(text)+(url?' · <a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">Отвори изворну страницу</a> (без директног линка на пасус)':'');}
    const label=Number.isInteger(locator.page)&&locator.page>0?'PDF страна '+locator.page+': ':'';
    const section=escape(typeof locator.section==='string'?locator.section:'');
    if(!label)return section;
    const safe=safeUrl(sourceUrl);if(!safe)return escape(label)+section;
    const url=new URL(safe);url.hash='page='+locator.page;
    return '<a href="'+escape(url.href)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>'+section;
  }
  function renderQuestionGapReview(signal) {
    const strings = value => Array.isArray(value) ? [...new Set(value.filter(item=>typeof item==='string'&&item.trim()))] : [];
    const evidence = strings(signal.requiredEvidence), disconfirmers = strings(signal.disconfirmers);
    const list = (items,empty) => items.length ? '<ul>'+items.map(item=>'<li>'+escape(item)+'</li>').join('')+'</ul>' : '<p>'+empty+'</p>';
    return '<details class="source-question-gap-review" style="overflow-wrap:anywhere"><summary>Провери извор према доказним празнинама питања</summary>'+
      '<p>Ово је радни списак из постојећег питања, не налаз о овом извору. Навођење извора не значи да је иједна ставка испуњена. Не мења се статус питања.</p>'+
      ['classification','evidenceStatus'].map(key=>typeof signal[key]==='string'&&signal[key].trim()?'<p><strong>'+ (key==='classification'?'Класификација питања:':'Статус доказа:')+'</strong> '+escape(signal[key])+'</p>':'').join('')+
      '<h4>Које доказе питање тражи ('+evidence.length+')</h4>'+
      list(evidence,'Питање нема употребљив списак тражених доказа. То не значи да су докази потпуни.')+
      '<h4>Шта би оповргло претпоставку ('+disconfirmers.length+')</h4>'+
      list(disconfirmers,'У питању није наведен употребљив критеријум оповргавања. То није потврда претпоставке.')+
      '<p>Критеријуми оповргавања нису документовани одговори учесника. У прегледу извора засебно проверите противконтекст, тачно место и границе закључивања.</p></details>';
  }

  function renderSourceLinks({sourceId,sources,data,includeApprovedContext=true}) {
    if(typeof sourceId!=='string'||!Array.isArray(sources)||!Array.isArray(data?.signals))return '';
    const matches=sources.filter(source=>source?.id===sourceId);
    if(matches.length!==1||!safeUrl(matches[0].url)||sources.filter(source=>source?.url===matches[0].url).length!==1)return '';
    const counts=new Map();for(const signal of data.signals)if(typeof signal?.id==='string')counts.set(signal.id,(counts.get(signal.id)||0)+1);
    const encodableId=id=>{if(typeof id!=='string'||!id.trim())return false;try{encodeURIComponent(id);return true;}catch{return false;}};
    const rows=data.signals.filter(signal=>encodableId(signal?.id)&&counts.get(signal.id)===1&&typeof signal.label==='string'&&signal.label.trim()&&Array.isArray(signal.evidenceRefs)&&signal.evidenceRefs.includes(sourceId)&&!window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(matches[0],signal.id));
    const direct=rows.length ? '<section class="source-question-paths"><h2>Питања која наводе овај извор ('+rows.length+')</h2><p>Ово су постојеће изричите везе у пољу извора питања, не нови налази или потврда навода. Приказ не укључује допунске везе ван изворног питања. Отворите питање да проверите шта недостаје и шта би оповргло претпоставку.</p><ul>'+rows.map(signal=>{let href;try{href='#/signali?pitanje='+encodeURIComponent(signal.id);}catch{return '';}return '<li><a href="'+escape(href)+'">'+escape(signal.label)+'</a>'+renderQuestionGapReview(signal)+'</li>';}).join('')+'</ul></section>' : '';
    if(includeApprovedContext!==true)return direct;
    try {
      const context=window.DOSIJE_CURATED_QUESTION_BINDINGS?.resolveForSource?.({sourceId,sources});
      if(context?.automaticGraphFacts!==0||!Array.isArray(context.records))return direct;
      const cards=context.records.filter(item=>item&&typeof item.questionId==='string'&&typeof item.questionLabel==='string'&&item.questionLabel.trim()&&data.signals.filter(signal=>signal?.id===item.questionId).length===1&&item.record?.sourceId===sourceId&&item.record?.sourceUrl===matches[0].url&&validJudicialRecord(item.record)&&validNormativeRecord(item.record)&&validDocxContext(item.record)&&validSegmentContext(item.record)&&validCorrespondenceContext(item.record)&&validBrContext(item.record)&&['institutional-context-not-resolution','institutional-counterstatement-not-resolution','normative-context-not-legality','judicial-record-not-case-closure'].includes(item.record?.contextRole)&&(!(Array.isArray(item.record.locators)&&item.record.locators.some(l=>l&&Object.hasOwn(l,'paragraph')))||(item.record.reviewBindingKind==='qualified-html-context-paragraphs'&&item.record.sourceType==='official-statement')||(item.record.reviewBindingKind==='qualified-html-judicial-context'&&validJudicialRecord(item.record)))&&['contextLabel','summary','qualification','countercontext','rights'].every(key=>typeof item.record[key]==='string'&&item.record[key].trim())&&!window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(matches[0],item.questionId)).map(item=>{
        let href;try{href='#/signali?pitanje='+encodeURIComponent(item.questionId);}catch{return '';}
        const record=item.record;
        return '<article><h3><a href="'+escape(href)+'">'+escape(item.questionLabel)+'</a></h3><p><strong>Улога везе:</strong> '+escape(record.contextLabel)+'</p><p>'+escape(record.summary)+'</p><p><strong>Граница закључивања:</strong> '+escape(record.qualification)+'</p><p><strong>Противконтекст:</strong> '+escape(record.countercontext)+'</p><ul>'+(Array.isArray(record.locators)?record.locators:[]).map(locator=>'<li>'+locatorLink(record.sourceUrl,locator)+'</li>').join('')+'</ul><p><strong>Атрибуција и услови овог прегледа:</strong> '+escape(record.rights)+'</p></article>';
      }).filter(Boolean);
      const supplemental=context.records.filter(item=>item?.bindingKind==='approved-supplemental'&&item.record?.contextRole===undefined&&item.record?.sourceId===sourceId&&item.record?.sourceUrl===matches[0].url&&encodableId(item.questionId)&&typeof item.questionLabel==='string'&&item.questionLabel.trim()&&data.signals.filter(q=>q?.id===item.questionId).length===1&&['summary','qualification','countercontext'].every(k=>typeof item.record[k]==='string'&&item.record[k].trim())&&!window.DOSIJE_SOURCE_SCOPE_CAUTION?.lookup(matches[0],item.questionId)).map(item=>'<article><h3><a href="#/signali?pitanje='+escape(encodeURIComponent(item.questionId))+'">'+escape(item.questionLabel)+'</a></h3><p>'+escape(item.record.summary)+'</p><p><strong>Граница закључивања:</strong> '+escape(item.record.qualification)+'</p><p><strong>Противконтекст:</strong> '+escape(item.record.countercontext)+'</p><h4>Наведено место у постојећој допунској вези</h4>'+(Array.isArray(item.record.locators)&&item.record.locators.some(l=>l&&typeof l.section==='string'&&l.section.trim())?'<ul>'+item.record.locators.filter(l=>l&&typeof l.section==='string'&&l.section.trim()).map(l=>'<li>'+locatorLink(item.record.sourceUrl,l)+'</li>').join('')+'</ul>':'<p>Локатор није наведен у овој вези; отворите питање и оригинал.</p>')+'<p><strong>Атрибуција и услови прегледа:</strong> '+(typeof item.record.rights==='string'&&item.record.rights.trim()?escape(item.record.rights):'Нису наведени у овој постојећој вези; то није дозвола за преузимање или објављивање текста.')+'</p></article>');
      const supplementalHtml=supplemental.length?'<section class="source-question-supplemental-paths"><h2>Изричито одобрене допунске везе ('+supplemental.length+')</h2><p>Ове постојеће уреднички одобрене везе приказане су као засебна категорија, одвојено од изворних референци питања и институционалног контекста. Категорије се могу преклапати; то нису независни докази. Приказ не ствара нову везу, не потврђује навод, не затвара питање и не мења граф. Отворите питање за преглед порекла и ограничења.</p>'+supplemental.join('')+'</section>':'';
      return direct+supplementalHtml+(cards.length?'<section class="source-question-context-paths"><h2>Питања уз која је овај извор допунски контекст</h2><p>Ово нису изворне референце питања нити докази његовог разрешења. Статус питања и граф нису промењени; везе су приказане само након провере извора и прегледаних места у извору.</p>'+cards.join('')+'</section>':'');
    } catch { return direct; }
  }

  window.DOSIJE_SIGNALS_SCENE = Object.freeze({renderPage, renderCaseLink, renderSourceLinks, buildQuestionNetwork});
})();




