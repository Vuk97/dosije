(() => {
  'use strict';
  const plural = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;

  const esc = value => String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
  const href = value => {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  };
  const nature = {
    AGREED_COMMITMENT:'Уговорена обавеза', DISBURSEMENT_REPORTED:'Пријављена исплата',
    REPAYMENT_CLAIMED:'Пријављена отплата', UNKNOWN:'Ток није утврђен'
  };
  const financialClass = {
    CONTRACT_TERM_REPORTED:'Извештај о уговореној обавези', COUNTERPARTY_STATEMENT_REPORTED_BY_CINS:'Изјава друге стране коју преноси ЦИНС',
    EVIDENCE_LIMIT:'Ограничење доступних доказа', PRIMARY_REGULATORY_APPROVAL:'Одлука регулатора о одобрењу',
    REGISTRY_DATA_REPORTED:'Пренети регистарски податак', TREASURY_DATA_REPORTED_BY_CINS:'Податак Управе за трезор који преноси ЦИНС'
  };
  const outcome = {
    CONVICTED_FINAL:'Правноснажна осуда у предмету', ACQUITTED_FINAL:'Правноснажно ослобађање у предмету',
    DISMISSED:'Поступак обустављен или окончан по извору', OVERTURNED:'Пресуда укинута',
    MIXED:'Различити исходи за поједина лица', NOT_APPLICABLE:'Некривични предмет', UNKNOWN:'Коначни правни исход није потврђен'
  };
  const source = item => {
    const link = href(item?.url);
    const label = `${item?.publisher || 'Издавач није наведен'} · ${item?.title || 'Извор'}`;
    return link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>` : `<span>${esc(label)} · веза није доступна</span>`;
  };
  const date = value => esc(value || 'није наведен');
  const list = (items, empty, render) => items.length ? `<div class="cross-links-list">${items.slice(0, 3).map(render).join('')}${items.length > 3 ? `<details><summary>Још записа (${items.length - 3})</summary>${items.slice(3).map(render).join('')}</details>` : ''}</div>` : `<p class="cross-links-empty">${empty}</p>`;

  const corpusContexts = new Map();
  let corpusGeneration = 0;
  const corpusNotice = 'Кандидати из локалног индекса, нису прегледани. Поклапање имена није потврда идентитета, учешћа у предмету или одговорности. За особе се користе вишеречна имена, а извори су издвојени пасуси чланака и проверена PDF тела.';
  const compatibleCorpus = (data, corpus) => corpus?.schemaVersion === 1 && ['SOURCE_PARAGRAPH_RECHECK', 'SOURCE_CONTENT_RECHECK'].includes(corpus.method) && corpus.dataRevision === data?.meta?.revision;
  const corpusRoute = entity => `#/${entity.type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(entity.id)}`;

  function corpusCard(item, {entities, cases, actorId}) {
    const otherActors = item.actorCandidateIds.filter(id => id !== actorId).map(id => entities.get(id)).filter(Boolean);
    const caseRows = item.caseCandidateIds.map(id => cases.get(id)).filter(Boolean);
    return `<article class="corpus-candidate"><span class="corpus-status">НИЈЕ ПРЕГЛЕДАНО</span><h4>${esc(item.title || 'Сачуван документ без издвојеног наслова')}</h4>
      <p>Идентитет: није утврђен. Датум објаве: ${date(item.publishedAt)}. Датум догађаја: није утврђен.</p>
      <p>${item.sources.map(ref => { let publisher = ''; try { publisher = new URL(ref.url).hostname; } catch {} return `${source({...ref,publisher,title:'Отвори извор'})} · Сачувано: ${date(ref.fetchedAt)}`; }).join('<br>') || 'Веза до извора није доступна.'}</p>
      ${caseRows.length ? `<details><summary>Кандидати за предмет (${caseRows.length})</summary><p>Механичко поклапање наслова предмета у индексу. Не потврђује учешће овог актера у предмету.</p>${caseRows.map(row => `<a href="#/slucaj/${encodeURIComponent(row.id)}">${esc(row.title)}</a>`).join(' · ')}</details>` : ''}
      ${otherActors.length ? `<details><summary>Други профили кандидати у истом тексту (${otherActors.length})</summary><p>Засебни профили, укључујући могуће имењаке. Овај списак није веза између актера.</p>${otherActors.slice(0, 12).map(entity => `<a href="${corpusRoute(entity)}">${esc(entity.name)}</a>`).join(' · ')}${otherActors.length > 12 ? `<p>Још ${otherActors.length - 12} кандидата у индексу; нису приказани у овој картици.</p>` : ''}</details>` : ''}
      <details class="corpus-provenance"><summary>Порекло и ограничења</summary><p>Једно сачувано тело: <code>${esc(item.bodyHash)}</code>. ${item.sources.length} изворних URL записа за то тело. Исто тело се броји једном; више URL записа не значи више независних извора.</p><p>${item.textCheck === 'ARTICLE_PARAGRAPH_MATCH' ? 'Име се механички поклапа у пасусу издвојеног чланка. Провера извора и идентитета и даље је потребна.' : item.textCheck === 'PDF_TEXT_NAME_MATCH' ? 'Пуно име се механички поклапа у извученом PDF тексту. Страницу, значење и идентитет треба проверити у оригиналу.' : 'Потврђено поклапање у подржаном пасусу није доступно; то не доказује одсуство помена.'} Статус идентитета: UNKNOWN. Статус прегледа: UNREVIEWED.</p></details></article>`;
  }

  function corpusRows(context) {
    const query = (context.query || '').toLocaleLowerCase('sr-RS');
    return context.ids.filter(id => {
      const row = context.corpus.documents[id];
      if (!query) return true;
      return [row.title, ...row.sources.map(ref => ref.url), ...row.actorCandidateIds.map(actor => context.entities.get(actor)?.name || '')].join(' ').toLocaleLowerCase('sr-RS').includes(query);
    });
  }

  function corpusResults(context) {
    const rows = corpusRows(context);
    return `<p class="corpus-result-count" role="status">${rows.length} кандидата за преглед. Приказано ${Math.min(context.limit, rows.length)}.</p><div class="cross-links-list">${rows.slice(0, context.limit).map(id => corpusCard(context.corpus.documents[id], context)).join('') || '<p>У овом избору нема кандидата. То не доказује одсуство помињања у изворима.</p>'}</div>${rows.length > context.limit ? '<button type="button" class="corpus-more" data-corpus-more>Прикажи још 10 кандидата</button>' : ''}`;
  }

  function corpusSection({entityId, data, corpus, overview = false}) {
    if (!corpus) return '<section class="corpus-candidates"><h3>Документи за проверу</h3><p>Локални индекс кандидата није учитан.</p></section>';
    if (!compatibleCorpus(data, corpus)) return '<section class="corpus-candidates"><h3>Документи за проверу</h3><p>Индекс припада другом извозу података и није приказан.</p></section>';
    const key = overview ? 'overview' : 'actor';
    const ids = overview ? Object.keys(corpus.documents).sort((a,b) => (corpus.documents[b].publishedAt || '').localeCompare(corpus.documents[a].publishedAt || '')) : corpus.byActor[entityId] || [];
    const context = {ids, corpus, data, actorId:entityId, generation:++corpusGeneration, entities:new Map(data.entities.map(entity => [entity.id,entity])), cases:new Map(data.cases.map(row => [row.id,row])), limit:overview ? 10 : 3, query:''};
    corpusContexts.set(key, context);
    return `<section class="corpus-candidates" data-corpus-context="${key}" data-corpus-generation="${context.generation}" aria-label="Документи кандидати за преглед"><header><span>ЛОКАЛНИ КОРПУС / ЗА ПРОВЕРУ</span><h3>${overview ? 'Сачувани документи и кандидати' : 'Документи за проверу имена'} <span>${ids.length}</span></h3><p>${corpusNotice}</p></header>
      ${overview ? `<p>${corpus.stats.indexedBodies} различитих тела · ${corpus.stats.sourceRecords} изворних записа. Кандидати су нађени у ${corpus.stats.bodiesWithArticleCandidates} тела са пасусима чланака${corpus.stats.bodiesWithPdfCandidates ? ` и ${corpus.stats.bodiesWithPdfCandidates} PDF тела` : ''}; остали нису потврда одсуства помена. Претрага обухвата изворне URL-ове и профиле кандидате, без објаве текста чланака.</p><label class="corpus-search">Претражи кандидате<input type="search" data-corpus-search placeholder="Име или извор" autocomplete="off"></label>` : '<p>Број означава документе кандидате, а не утврђена помињања ове особе или субјекта.</p>'}
      <div data-corpus-results>${corpusResults(context)}</div><p class="corpus-limit">${overview ? 'Ниједан кандидат није аутоматски додат у главни граф.' : '<a href="#/istrazivanje">Сви документи на истраживачком столу →</a>'} Потребни су провера идентитета, тачан пасус и независна оцена извора.</p></section>`;
  }

  function renderCorpus({entityId, data, corpus = window.DOSIJE_CORPUS_CANDIDATES}) {
    return corpusSection({entityId,data,corpus});
  }

  function renderCorpusOverview({data, corpus = window.DOSIJE_CORPUS_CANDIDATES}) {
    return corpusSection({data,corpus,overview:true});
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-corpus-more]');
    if (!button) return;
    const section = button.closest('[data-corpus-context]'), context = corpusContexts.get(section?.dataset.corpusContext);
    if (!context || section.dataset.corpusGeneration !== String(context.generation)) return;
    const results = section.querySelector('[data-corpus-results]');
    const list = results?.querySelector('.cross-links-list'), count = results?.querySelector('.corpus-result-count');
    if (!list || !count) return;
    const rows = corpusRows(context), shown = list.querySelectorAll('.corpus-candidate').length;
    if (shown !== Math.min(context.limit, rows.length) || shown >= rows.length) return;
    const limit = context.limit + 10, end = Math.min(limit, rows.length);
    // Append only the newly revealed cards; keep open evidence disclosures,
    // links, and the exact existing DOM nodes for the preceding candidates.
    list.insertAdjacentHTML('beforeend', rows.slice(shown, end).map(id => corpusCard(context.corpus.documents[id], context)).join(''));
    context.limit = limit;
    count.textContent = `${rows.length} кандидата за преглед. Приказано ${end}.`;
    if (end === rows.length) button.remove();
    const heading = list.querySelectorAll('.corpus-candidate')[shown]?.querySelector('h4');
    heading?.setAttribute('tabindex','-1');
    heading?.focus();
  });
  document.addEventListener('input', event => {
    if (!event.target.matches('[data-corpus-search]')) return;
    const section = event.target.closest('[data-corpus-context]'), context = corpusContexts.get(section?.dataset.corpusContext);
    if (!context || section.dataset.corpusGeneration !== String(context.generation)) return;
    context.query = event.target.value;
    context.limit = 10;
    section.querySelector('[data-corpus-results]').innerHTML = corpusResults(context);
  });

  function render({entityId, data, finance, media, metrics, corpus = window.DOSIJE_CORPUS_CANDIDATES, mentions = window.DOSIJE_CORPUS_MENTIONS}) {
    if (!entityId || !data || !Array.isArray(data.entities) || !Array.isArray(data.cases)) return '';
    const entities = new Map(data.entities.map(item => [item.id, item]));
    if (!entities.has(entityId)) return '';
    const sources = new Map((data.sources || []).map(item => [item.id, item]));
    const mediaSources = new Map((media?.sources || []).map(item => [item.id, item]));
    const cases = data.cases.filter(item => (item.participants || []).some(person => person.id === entityId));
    const financeReady = Array.isArray(finance?.assertions), mediaReady = Array.isArray(media?.observations);
    const financeRows = financeReady ? finance.assertions.filter(item => item.from === entityId || item.to === entityId) : [];
    const mediaRows = mediaReady ? media.observations.filter(item => item.entityId === entityId) : [];
    const caseCard = item => {
      const participant = item.participants.find(person => person.id === entityId);
      const refs = (item.sourceIds || []).map(id => sources.get(id)).filter(Boolean);
      const dates = (item.events || []).map(event => event.date).filter(Boolean).sort();
      return `<article><h4><a href="#/slucaj/${encodeURIComponent(item.id)}">${esc(item.title)}</a></h4>
        <p>Улога у предмету: ${esc(participant.role || 'није наведена')}</p>
        <p>Стање према извору: ${esc(item.status?.label || 'није наведено')} · на дан ${date(item.status?.asOf)}${item.verificationStatus === 'AI_SOURCE_REVIEW_PENDING_EDITORIAL' ? ' · чека уредничку проверу' : ''}</p>
        <p>Датуми унетих догађаја: ${dates.length ? `${date(dates[0])} до ${date(dates[dates.length - 1])}` : 'нису наведени'}</p>
        <p>${esc(outcome[item.legalOutcome] || 'Правни исход није наведен')}.</p>
        <p>${refs.length ? refs.slice(0, 2).map(source).join(' · ') : 'Извор није доступан у учитаном запису.'}</p></article>`;
    };
    const financeCard = item => {
      const endpoint = id => { const entity = entities.get(id); return entity ? `<a href="#/${entity.type === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(id)}">${esc(entity.name)}</a>` : esc(id || 'није наведено'); };
      const qualifier = ({ALMOST:'готово ', SLIGHTLY_ABOVE:'нешто више од ', APPROXIMATELY:'приближно '})[item.amountQualifier] || '';
      const amount = item.amount == null ? 'износ није утврђен' : `${esc(qualifier)}${esc(item.amount)} ${esc(item.currency || 'валута није наведена')}`;
      return `<article><h4>${esc(nature[item.amountNature] || nature.UNKNOWN)} · ${amount}</h4>
        <p>${endpoint(item.from)} → ${endpoint(item.to)}</p><p>Догађај: ${date(item.eventDate)} · Период: ${date(item.validity?.start)} до ${date(item.validity?.end)}</p>
        <p>Статус записа: ${esc(financialClass[item.claimClass] || 'није наведен')}</p><p>${esc(item.source?.passage || 'Опис извора није сачуван.')}</p>
        <p>${source(item.source)} · Објављено: ${date(item.publishedAt)}</p></article>`;
    };
    const mediaCard = item => {
      const refs = (item.sourceIds || []).map(id => mediaSources.get(id)).filter(Boolean);
      return `<article><h4>${esc(item.outletName || 'Медиј није наведен')} · ${esc(item.targetName || 'Посматрани субјект')}</h4>
        <p>Период праћења: ${date(item.periodStart)} до ${date(item.periodEnd)}</p>
        <p>${esc(item.finding || 'Налаз није наведен.')}</p>
        <p>${esc(item.limitations || 'Ограничења нису наведена.')}</p><p>Место у извору: ${esc(item.evidenceLocator || 'није наведено')}</p>
        <p>${refs.length ? refs.map(ref => `${source(ref)} · Објављено: ${date(ref.publishedAt)}`).join(' · ') : 'Извор није доступан у учитаном запису.'}</p></article>`;
    };
    const summary = metrics?.forActor(entityId);
    return `<section class="cross-links" aria-label="Повезани предмети, новац и медији"><header><span>ИСТРАЖИТЕ ДАЉЕ</span><h2>Где се овај субјект појављује?</h2><p>Приказане су директне везе забележене у овим скуповима података. Кандидати из корпуса су издвојени за преглед. Помињање не утврђује одговорност.</p>${summary ? `<p>Записи односа: ${summary.relations.length} · Различити субјекти: ${summary.linkedEntityIds.size} · Предмети: ${summary.cases.length} · Пријављени приходи и хартије: ${summary.declarationRelations.length} записа.</p>` : ''}</header>
      <div class="cross-links-grid"><section><h3>Предмети <span>${cases.length}</span></h3>${list(cases, 'У учитаним предметима нема унетог учешћа овог субјекта.', caseCard)}<a href="#/slucajevi">Сви предмети →</a> · <a href="#/hronologija">Хронологија →</a></section>
      <section><h3>Новац и уговори${financeReady ? ` <span>${financeRows.length}</span>` : ''}</h3>${financeReady ? list(financeRows, 'У учитаним новчаним записима нема директне везе са овим субјектом.', financeCard) : '<p>Новчани записи нису учитани.</p>'}<p>Обавеза не потврђује исплату. Повезаност не утврђује незаконитост.</p><a href="#/novac">Сви новчани записи →</a></section>
      <section><h3>Медијска мерења${mediaReady ? ` <span>${mediaRows.length}</span>` : ''}</h3>${mediaReady ? list(mediaRows, 'У учитаним мерењима нема директне везе са овим субјектом.', mediaCard) : '<p>Медијска мерења нису учитана.</p>'}<p>Мерење садржаја само по себи не утврђује контролу или мотив.</p><a href="#/mediji">Сва медијска мерења →</a></section></div>${renderMentions(entityId,mentions)}${renderComentions(entityId)}${document.querySelector('meta[name="dosije-speech-available"][content="1"]') ? window.DOSIJE_SPEECH_PROFILE?.render({entityId,entities}) || "" : ""}${renderCorpus({entityId,data,corpus})}</section>`;
  }

  const eventLabel = {arrest:'хапшење', detention:'притвор', investigation:'истрага', indictment:'оптужница', verdict:'пресуда', resignation:'оставка', appointment:'именовање', dismissal:'смена', election:'избори', procurement:'набавке', corruption:'корупција', property:'имовина', protest:'протест', 'media-pressure':'притисак на медије', money:'износ', pardon:'помиловање', flight:'бекство или потерница'};

  function renderMentions(entityId, all = window.DOSIJE_CORPUS_MENTIONS) {
    if (!all) return '';
    const row = all[entityId];
    if (!row) return '<section class="corpus-mentions"><h3>У медијима</h3><p>У прикупљеним чланцима нема поклапања овог имена. То не значи да медији о њему нису писали.</p></section>';
    const months = Object.entries(row.months || {}).sort(([a], [b]) => a.localeCompare(b)).slice(-24);
    const peak = Math.max(1, ...months.map(([, n]) => n));
    const bars = months.map(([m, n]) => `<span title="${esc(m)}: ${n}" style="display:inline-block;width:8px;margin-right:2px;vertical-align:bottom;background:currentColor;opacity:.7;height:${Math.max(2, Math.round(40 * n / peak))}px"></span>`).join('');
    const outlets = Object.entries(row.sources || {}).slice(0, 8).map(([s, n]) => `${esc(s)} ${n}`).join(' · ');
    const latest = (row.latest || []).map(([pub, src, title, url]) => `<li>${date((pub || '').slice(0, 10))} · ${esc(src)} · <a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(title || url)}</a></li>`).join('');
    const events = (row.events || []).map(ev => `<li><strong>${(ev.kinds || []).map(k => esc(eventLabel[k] || k)).join(', ')}</strong> · ${date((ev.date || '').slice(0, 10))} · ${esc(ev.source)}: <a href="${esc(ev.url)}" rel="noopener noreferrer" target="_blank">${esc(ev.title || 'чланак')}</a></li>`).join('');
    return `<section class="corpus-mentions" aria-label="Помињања у прикупљеним чланцима"><h3>У медијима <span>${row.articles}</span></h3>
      <p>Чланци из прикупљеног корпуса у којима се појављује ово име.${row.ambiguousName ? ' <strong>Исто име има још неки запис у бази: проверите да ли је реч о истој особи.</strong>' : ''} Помен није доказ радње.</p>
      ${bars ? `<div aria-hidden="true" style="height:42px">${bars}</div><p>${esc(months[0][0])} – ${esc(months[months.length - 1][0])}</p>` : ''}
      ${outlets ? `<p>Највише помињања: ${outlets}</p>` : ''}
      ${events ? `<h4>Догађаји у реченицама које га помињу</h4><ul>${events}</ul>` : ''}
      ${latest ? `<h4>Најновији чланци</h4><ul>${latest}</ul>` : ''}</section>`;
  }

  const strengthLabel = {jak:'јак сигнал', srednji:'средњи сигнал', slab:'слаб сигнал'};

  function renderComentions(entityId, all = window.DOSIJE_COMENTIONS) {
    if (!all || !all.byEntity) return '';
    const rows = all.byEntity[entityId] || [];
    const twin = (all.possibleDuplicates || []).filter(([a, b]) => a === entityId || b === entityId);
    if (!rows.length && !twin.length) return '';
    const name = id => (all.names[id] || [])[1] || id;
    const route = id => `#/${(all.names[id] || [])[0] === 'person' ? 'osoba' : 'subjekt'}/${encodeURIComponent(id)}`;
    const example = ([pub, src, title, url]) => {
      const link = href(url);
      return `<li>${date((pub || '').slice(0, 10))} · ${esc(src)} · ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(title || 'чланак')}</a>` : esc(title)}</li>`;
    };
    const item = ([other, articles, sentences, lift, strength, known, examples]) => `<li class="comention comention-${esc(strength)}">
      <div><a href="${route(other)}">${esc(name(other))}</a> <span class="comention-badge">${esc(strengthLabel[strength] || strength)}</span>${known ? ' <span class="comention-known">веза већ забележена у бази</span>' : ''}</div>
      <small>${plural(articles, 'заједнички чланак', 'заједничка чланка', 'заједничких чланака')} · ${plural(sentences, 'реченица', 'реченице', 'реченица')} са оба имена · ${esc(String(lift).replace('.', ','))} пута чешће него случајно</small>
      <details><summary>Чланци</summary><ul>${(examples || []).map(example).join('')}</ul></details></li>`;
    const twins = twin.map(([a, b, n]) => `<li><a href="${route(a === entityId ? b : a)}">${esc(name(a === entityId ? b : a))}</a> · ${plural(n, 'заједнички чланак', 'заједничка чланка', 'заједничких чланака')}</li>`).join('');
    return `<section class="corpus-mentions comentions" aria-label="Ко се помиње заједно"><h3>Често у истим чланцима${rows.length ? ` <span>${rows.length}</span>` : ''}</h3>
      <p>${esc(all.note)}</p>
      ${rows.length ? `<ol class="comention-list">${rows.map(item).join('')}</ol>` : ''}
      ${twins ? `<h4>Могућ двоструки запис</h4><p>Ова имена се поклапају и јављају се заједно далеко изнад случаја. Можда је реч о истом актеру унетом два пута.</p><ul>${twins}</ul>` : ''}
      <p><a href="#/signali">Сви сигнали →</a></p></section>`;
  }

  window.DOSIJE_CROSS_LINKS = Object.freeze({render,renderMentions,renderComentions,renderCorpus,renderCorpusOverview});
})();
