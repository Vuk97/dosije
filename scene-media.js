(() => {
  'use strict';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const url = value => {
    try { const parsed = new URL(value); return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : null; }
    catch { return null; }
  };
  const sourceLink = source => {
    const href = url(source?.url);
    return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(source.publisher)} · ${esc(source.title)} ↗</a>` : '<span>Веза до извора није доступна.</span>';
  };
  const period = (start, end) => `${start || 'непознато'} / ${end || 'непознато'}`;
  const countLabel = count => `${count} ${count % 10 === 1 && count % 100 !== 11 ? 'приказ' : 'приказа'}`;
  const mediaCount = count => `${count} ${count % 10 === 1 && count % 100 !== 11 ? 'медиј' : 'медија'}`;
  const documentCount = count => `${Number(count).toLocaleString('sr-RS')} ${count % 10 === 1 && count % 100 !== 11 ? 'документ' : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? 'документа' : 'докумената'}`;
  const proposalOutlets = {
    'crta-tv-news-post-election-2022': ['TV Pink', 'RTS 1'],
    'crta-tv-campaign-2023-first-36-days': ['TV Pink', 'RTS 1', 'TV B92', 'TV Prva', 'TV Happy'],
    'share-online-election-preliminary-2023': ['Novosti', 'Informer', 'Alo', 'Kurir', 'N1', 'Nova.rs', '021']
  };
  const months = ['Јануар', 'Фебруар', 'Март', 'Април', 'Мај', 'Јун', 'Јул', 'Август', 'Септембар', 'Октобар', 'Новембар', 'Децембар'];
  const fmt = value => Number(value).toLocaleString('sr-RS');
  const plural = (count, one, few, many) => count % 10 === 1 && count % 100 !== 11 ? one : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? few : many;
  const datedBodyLabel = count => `${fmt(count)} ${plural(count, 'датиран чланак', 'датирана чланка', 'датираних чланака')}`;
  const recordLabel = count => `${fmt(count)} ${plural(count, 'запис', 'записа', 'записа')} мониторинга`;
  const metricNames = {
    share_of_non_election_news_featuring_target: 'Присуство у неизборним вестима',
    share_of_news_content_about_target: 'Удео садржаја о актеру',
    share_of_rem_coded_campaign_and_official_content_for_campaign_list: 'Удео времена изборне листе',
    share_of_time_among_presidential_candidates: 'Удео времена међу кандидатима',
    share_of_target_coverage_assessed_neutral: 'Неутралан тон',
    share_of_target_coverage_assessed_positive: 'Позитиван тон',
    share_of_target_coverage_assessed_negative: 'Негативан тон'
  };

  function records(media, proposals) {
    const sources = new Map(), urlCounts = new Map();
    for (const source of Array.isArray(media?.sources) ? media.sources : []) {
      if (typeof source?.id === 'string' && source.id.trim()) sources.set(source.id, sources.has(source.id) ? null : source);
      const href = typeof source?.url === 'string' ? url(source.url) : null;
      if (href) urlCounts.set(href, (urlCounts.get(href) || 0) + 1);
    }
    const observations = (media?.observations || []).map(item => {
      const selected = [], refs = Array.isArray(item.sourceIds) ? item.sourceIds : null;
      let sourceHeld = refs === null;
      for (const id of new Set(refs || [])) {
        const source = typeof id === 'string' ? sources.get(id) : null;
        const href = typeof source?.url === 'string' ? url(source.url) : null;
        if (!href || urlCounts.get(href) !== 1) { sourceHeld = true; continue; }
        selected.push(source);
      }
      return {kind:'observation', outlet:item.outletName, platform:'tv', start:item.periodStart,
        end:item.periodEnd, item, sources:selected, sourceHeld};
    });
    const proposed = (proposals?.proposals || []).map(item => ({
      kind: 'proposal', outlets: proposalOutlets[item.id] || [], platform: item.id.startsWith('share-') ? 'online' : 'tv',
      start: item.periodStart, end: item.periodEnd, item, sources: [item.source]
    })).filter(record => record.outlets.length);
    return observations.filter(record => record.outlet).concat(proposed).map((record, index) => ({
      ...record, index,
      target: record.item.targetName || (record.item.id.startsWith('share-') ? 'Власт' : 'Власт и опозиција'),
      method: record.sources.map(source => source?.publisher).filter(Boolean).join(' · ') || (record.sourceHeld ? 'Извор није једнозначно разрешен' : 'Извор није наведен'),
      measure: record.kind === 'proposal' ? (record.platform === 'online' ? 'qualitative' : 'tone') : record.item.tone || record.item.metric?.includes('assessed_') ? 'tone' : 'exposure'
    }));
  }

  function timelineData() {
    const raw = window.DOSIJE_MEDIA_TIMELINE;
    if (raw?.schemaVersion !== 1 || !Array.isArray(raw.sources)) return null;
    return {...raw, sources: raw.sources.filter(item => typeof item.domain === 'string' && Array.isArray(item.months)).map(item => ({
      domain: item.domain,
      undatedCount: Number.isSafeInteger(item.undatedCount) && item.undatedCount >= 0 ? item.undatedCount : null,
      months: item.months.filter(month => /^\d{4}-(0[1-9]|1[0-2])$/.test(month.month) && Number.isSafeInteger(month.count) && month.count >= 0).map(month => ({
        ...month, links: (Array.isArray(month.links) ? month.links : []).filter(link => url(link?.url)).slice(0, 3)
      }))
    }))};
  }

  function observation(record) {
    const item = record.item;
    const validPercent = item.unit === '%' && Number.isFinite(item.value) && item.value >= 0 && item.value <= 100;
    const value = Number.isFinite(item.value) ? `${esc(String(item.value).replace('.', ','))}${esc(item.unit || '')}` : 'Описни налаз';
    const tone = item.metric?.includes('assessed_');
    const nestedTone = Number.isFinite(item.tone?.negativePct) && item.tone.negativePct >= 0 && item.tone.negativePct <= 100;
    return `<article class="media-lens-card" data-media-row="${record.index}">
      <div class="media-lens-card-top"><span>УНЕТИ НАЛАЗ ИЗВОРА · ${tone ? 'ТОН' : 'ЗАСТУПЉЕНОСТ'}</span><time>${esc(period(record.start, record.end))}</time></div>
      <h3>${esc(record.outlet)}</h3><p class="media-lens-target">${esc(item.targetName || item.metric)}</p>
      <h4>${esc(metricNames[item.metric] || 'Мера извора')}</h4>
      <div class="media-lens-value">${value}</div>${validPercent ? `<div class="media-lens-meter" aria-hidden="true"><i style="width:${item.value}%"></i></div>` : ''}
      <p>${esc(item.finding)}</p>${nestedTone ? `<div class="media-lens-tone"><strong>${esc(item.tone.negativePct)}% негативног тона</strong><p>Засебна мера: ${esc(item.tone.scope)}.</p><p><strong>Бројилац:</strong> негативно оцењен садржај о актеру. <strong>Именилац:</strong> сав посматрани садржај о том актеру, а не сав програм. Апсолутна величина и поступак кодирања тона нису засебно структурирани у овом запису.</p></div>` : ''}<details><summary>Шта чини проценат и како је мерено</summary>
      <p><strong>Бројилац:</strong> ${esc(item.numerator || (tone ? `${metricNames[item.metric]} у кодираном садржају о актеру.` : 'Садржај или време посвећено наведеном актеру, према мери извора.'))}</p>
      <p><strong>Метод:</strong> ${esc(item.methodology || 'Није наведен.')}</p>
      <p><strong>Именилац:</strong> ${esc(item.denominator || 'Није наведен; не рачунамо свој проценат.')}</p>
      <p><strong>Апсолутни обим:</strong> ${esc(item.sampleSize || 'Није издвојен као структурирани број. Удео је преузет из извора, није поново израчунат.')}</p>
      <p><strong>Ограничење:</strong> ${esc(item.limitations || 'Није наведено.')}</p>
      <p><strong>Место у извору:</strong> ${esc(item.evidenceLocator || 'Није наведено.')}</p></details>
      <div class="media-lens-source">${record.sources.map(source => `${sourceLink(source)}<small>Објављено: ${esc(source.publishedAt || 'није наведено')}</small>`).join('') || (record.sourceHeld ? '' : 'Извор није доступан у овом запису.')}${record.sourceHeld ? '<p class="media-lens-source-held">Неке референце извора нису приказане јер извор или његова адреса нису једнозначно разрешени.</p>' : ''}</div></article>`;
  }

  function proposal(record) {
    const item = record.item;
    return `<article class="media-lens-card media-lens-proposal" data-media-row="${record.index}">
      <div class="media-lens-card-top"><span>ПРЕДЛОГ ЗА ПРОВЕРУ · ${record.platform === 'tv' ? 'ТЕЛЕВИЗИЈА' : 'ОНЛАЈН'}</span><time>${esc(period(record.start, record.end))}</time></div>
      <h3>${esc(record.outlets.join(' · '))}</h3><p class="media-lens-target">Предмет: ${esc(record.target)}. Налаз извора за посматрани узорак, укључујући и друге медије.</p><p class="media-lens-status">Предлог за проверу није прихваћено мерење Досијеа.</p>
      ${item.findingsAttributedToSource.map(finding => `<p>${esc(finding)}</p>`).join('')}
      <details><summary>Узорак, метод и ограничења</summary><p><strong>Обухват:</strong> ${esc(item.scope)}</p>
      <p><strong>Метод:</strong> ${esc(item.method)}</p><p><strong>Бројилац и именилац:</strong> ${esc(item.denominators)}</p>
      ${item.limits.map(limit => `<p>${esc(limit)}</p>`).join('')}<p><strong>Место у извору:</strong> ${esc(item.source?.locator)}</p></details>
      <div class="media-lens-source">${sourceLink(item.source)}<small>Објављено: ${esc(item.source?.publishedAt || 'није наведено')}</small></div></article>`;
  }

  function coverage() {
    const data = window.DOSIJE_MEDIA_COVERAGE;
    if (!Array.isArray(data?.outlets)) return '';
    const fmt = value => value == null ? 'Није пописано' : Number(value).toLocaleString('sr-RS');
    return `<details class="media-coverage"><summary><span>ПОКРИВЕНОСТ ИЗВОРА</span><strong>Шта имамо по медију</strong><small>${mediaCount(data.outlets.length)} · снимак ${esc(data.snapshotAt.slice(0, 10))}</small></summary>
      <div class="media-coverage-body"><p>Мапа показује стање локалне обраде и јавног основног извоза у тренутку снимка. Каталог адреса није исто што и преузет чланак. Скупови се преклапају и не сабирају.</p>
      <label>Пронађи медиј <input type="search" data-coverage-search placeholder="Назив медија" autocomplete="off"></label>
      <p data-coverage-count aria-live="polite">${mediaCount(data.outlets.length)}</p><div class="media-coverage-grid">${data.outlets.map(item => `<details class="media-coverage-card" data-coverage-row data-name="${esc(item.name.toLocaleLowerCase('sr'))}"><summary><strong>${esc(item.name)}</strong><span>${documentCount(item.documents)} у локалном корпусу</span></summary><dl>
      <div><dt>Адресе у архивским каталозима</dt><dd>${fmt(item.discovered)}</dd></div><div><dt>Чланци у реду за обраду</dt><dd>${fmt(item.pending)}</dd></div><div><dt>Пролазно обрађени чланци</dt><dd>${fmt(item.processedTransiently)}</dd></div><div><dt>Сачувани кратки одломци</dt><dd>${fmt(item.excerpts)}</dd></div><div><dt>Извори у основном јавном извозу</dt><dd>${fmt(item.publicSources)}</dd></div></dl></details>`).join('')}</div>
      <p>Документи укључују различите врсте страница. Основни извоз је делимично обрађен и садржи записе за преглед. Број извора не означава проверене тврдње или јавну објаву. Пролазна обрада не значи да је цело тело сачувано. „Није пописано“ не значи да архиве нема.</p></div></details>`;
  }

  function resourceStatus() {
    const data = window.DOSIJE_RESOURCE_STATUS;
    if (data?.schemaVersion !== 1 || !Array.isArray(data.sources)) return '';
    const number = value => Number.isSafeInteger(value) && value >= 0 ? fmt(value) : 'Непознато';
    const available = (key, value) => data.available?.[key] ? number(value) : 'Непознато';
    const totals = data.totals || {};
    return `<details id="resource-status" class="media-coverage"><summary><span>ПОПИС И ОБРАДА РЕСУРСА</span><strong>Да ли је све преузето и обрађено?</strong><small>${number(totals.registeredMedia)} пописаних медија · ${number(totals.knownUrls)} познатих адреса</small></summary><div class="media-coverage-body"><p><strong>Потпуна архива није утврђена.</strong> Ово је мапа локалних улаза. Откривени URL није потпуна архива сајта. Снимак: ${esc(data.snapshotAt)}.</p><p>Подешени ресурси: ${number(data.configuredResources?.feeds)} фида, ${number(data.configuredResources?.structuredSources)} структурираних извора и ${number(data.configuredResources?.structuredDatasets)} скупова података. Ови спискови се преклапају и не сабирају.</p><label>Пронађи сајт или медиј<input type="search" data-resource-status-search placeholder="Назив или домен" autocomplete="off"></label><p data-resource-status-count aria-live="polite">${number(data.sources.length)} извора и сајтова</p><div class="media-coverage-grid">${data.sources.map(item => `<details class="media-coverage-card" data-resource-status-row data-name="${esc(`${item.name} ${item.domain}`.toLocaleLowerCase('sr'))}"><summary><strong>${esc(item.name)}</strong><span>${number(item.knownUrls)} познатих адреса</span></summary><small>${esc(item.domain)} · ${item.registeredMedia ? 'У регистру медија' : 'Други забележени сајт'}</small><dl><div><dt>У архивским каталозима</dt><dd>${available('catalogs', item.discovered)}</dd></div><div><dt>Ред: чека / завршено / неуспело</dt><dd>${data.available?.queues ? `${number(item.pending)} / ${number(item.done)} / ${number(item.failed)}` : 'Непознато'}</dd></div><div><dt>Сукоб статуса реда за исти URL</dt><dd>${number(item.queueConflicts)}</dd></div><div><dt>Присутан сачуван објекат</dt><dd>${number(item.storedObjectPresent)}</dd></div><div><dt>Пријављен пролазни резултат</dt><dd>${available('catalogs', item.transientResultsReported)}</dd></div><div><dt>Индекс одговара сачуваном хешу</dt><dd>${available('index', item.indexedStoredHash)}</dd></div><div><dt>Завршена механичка анализа сачуваног хеша</dt><dd>${available('analysis', item.analyzedStoredHash)}</dd></div><div><dt>Анализа хеша прескочена или незавршена</dt><dd>${available('analysis', item.analysisNotCompleteStoredHash)}</dd></div><div><dt>Покривеност целе архиве</dt><dd>Непознато</dd></div></dl></details>`).join('')}</div><details><summary>Како су бројеви настали и где су ограничења</summary>${(data.limits || []).map(limit => `<p>${esc(limit)}</p>`).join('')}<p>Интервал читања: ${esc(data.startedAt)} / ${esc(data.snapshotAt)}. Хеш снимка: <code>${esc(data.snapshotSha256)}</code>.</p><ul>${(data.inputs || []).map(input => `<li>${esc(input.path)}: ${esc(input.status)}${input.sha256 || input.projectionSha256 ? ` · SHA256 <code>${esc(input.sha256 || input.projectionSha256)}</code>` : ''}${input.capturedAt ? ` · ${esc(input.capturedAt)}` : ''}</li>`).join('')}</ul></details></div></details>`;
  }

  function registeredSources() {
    const data = window.DOSIJE_SOURCE_COVERAGE;
    if (data?.schemaVersion !== 1 || !Array.isArray(data.sources)) return '';
    const rows = data.sources.filter(item => typeof item.domain === 'string');
    const coverageLabels = {BODY_RECORDS_REPORTED: 'Забележени су записи тела чланака', METADATA_ONLY: 'Само URL метаподаци', NO_RECORDS_IN_SAMPLE: 'Нема записа у овом узорку', UNKNOWN: 'Непознато'};
    const rightsLabels = {UNKNOWN: 'Непознато'};
    return `<details class="media-registry media-coverage"><summary><span>РЕГИСТАР ИЗВОРА</span><strong>Медији и покривеност</strong><small>${fmt(rows.length)} регистрованих извора</small></summary><div class="media-coverage-body"><p>Бројеви представљају URL метаподатке у индексу. Нула не доказује да чланци не постоје. Права коришћења се не подразумевају из доступности адресе.</p><div class="media-lens-controls"><label>Претражи регистроване медије<input type="search" data-registry-search placeholder="Назив или домен" autocomplete="off"></label><label>Покривеност индекса<select data-registry-filter><option value="">Сви извори</option><option value="indexed">Са URL метаподацима</option><option value="empty">Без URL метаподатака</option><option value="unknown">Непознат број</option></select></label></div><p data-registry-count aria-live="polite">${fmt(rows.length)} извора</p><div class="media-coverage-grid">${rows.map(item => {
      const count = Number.isSafeInteger(item.sourceRecords) && item.sourceRecords >= 0 ? item.sourceRecords : null;
      const terms = url(item.termsUrl);
      const notes = Array.isArray(item.notes) ? item.notes.join(' ') : item.notes;
      const historical = (window.DOSIJE_MEDIA_COVERAGE?.outlets || []).find(row => row.id === item.id);
      return `<article class="media-registry-card" data-registry-row data-name="${esc(`${item.name || ''} ${item.domain}`.toLocaleLowerCase('sr'))}" data-index="${count === null ? 'unknown' : count ? 'indexed' : 'empty'}"><h4>${esc(item.name || item.domain)}</h4><small>${esc(item.domain)}</small><p><strong>${count === null ? 'Непознат број' : fmt(count)}</strong> URL метаподатака</p><p><strong>Покривеност:</strong> ${esc(coverageLabels[item.coverageStatus] || 'Статус захтева тумачење')} <small>(${esc(item.coverageStatus || 'UNKNOWN')})</small></p><p><strong>Права:</strong> ${esc(rightsLabels[item.rightsStatus] || 'Статус захтева тумачење')} <small>(${esc(item.rightsStatus || 'UNKNOWN')})</small></p>${historical ? `<details><summary>Остале фазе прикупљања</summary><p>Адресе у архивским каталозима: ${fmt(historical.discovered)} · У реду: ${fmt(historical.pending)} · Пролазно обрађено: ${fmt(historical.processedTransiently)} · Кратки одломци: ${fmt(historical.excerpts)} · Извори у главном извозу: ${fmt(historical.publicSources)}. Снимак: ${esc(window.DOSIJE_MEDIA_COVERAGE?.snapshotAt || 'непознато')}.</p></details>` : ''}${notes ? `<p>${esc(notes)}</p>` : ''}${terms ? `<a href="${esc(terms)}" target="_blank" rel="noopener noreferrer">Услови извора ↗</a>` : '<p>Веза ка условима није наведена; право коришћења остаје непознато.</p>'}</article>`;
    }).join('')}</div><p data-registry-empty hidden>Нема регистрованих извора за овај избор.</p>${(data.limits || []).map(limit => `<p>${esc(limit)}</p>`).join('')}</div></details>`;
  }

  function eventSourceItem(source) {
    const href = url(source.linkUrl) || url(source.finalUrl) || url(source.url);
    const date = /^\d{4}-\d{2}-\d{2}/.test(source.publicationDate || '') ? source.publicationDate.slice(0, 10) : 'датум непознат';
    const paragraphs = (Array.isArray(source.paragraphs) ? source.paragraphs : []).map(row => row.articleParagraph).filter(value => Number.isSafeInteger(value) && value >= 0);
    return `<li>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(source.outletId || 'Извор')} ↗</a>` : 'Изворна веза захтева проверу.'}<small>${esc(date)}${paragraphs.length ? ` · пасуси ${paragraphs.slice(0, 8).join(', ')}` : ' · места у пасусима нису наведена'}</small></li>`;
  }

  function eventSignalsContent() {
    const data = window.DOSIJE_MEDIA_EVENTS;
    if (!Array.isArray(data?.categories)) return '<details class="media-event-signals media-coverage"><summary><span>НЕПРОВЕРЕНИ МЕХАНИЧКИ СИГНАЛИ</span><strong>Догађаји у изворима</strong></summary><div class="media-coverage-body"><p>Попис механичких сигнала још није учитан. То не значи да догађаја није било.</p></div></details>';
    const categories = data.categories.filter(item => typeof item.id === 'string');
    const count = value => Number.isSafeInteger(value) && value >= 0 ? fmt(value) : 'непознато';
    return `<details class="media-event-signals media-coverage"><summary><span>НЕПРОВЕРЕНИ МЕХАНИЧКИ СИГНАЛИ</span><strong>Догађаји у изворима</strong><small>${categories.length} категорија за ручни преглед</small></summary><div class="media-coverage-body"><p>Механички сигнали из пасуса служе проналажењу извора. Нису проверени догађаји, тврдње или оцена тона. Број докумената није број независних потврда. Категорије се могу преклапати.</p><label>Категорија за преглед<select data-event-category><option value="">Све категорије</option>${categories.map(item => `<option value="${esc(item.id)}">${esc(item.label || item.id)}</option>`).join('')}</select></label><div class="media-index-grid">${categories.map(item => `<article data-event-category-row="${esc(item.id)}"><h4>${esc(item.label || item.id)}</h4><p><strong>${count(item.documentCount)}</strong> докумената · ${count(item.sourceUrlCount)} изворних URL · ${count(item.paragraphCueCount)} сигнала у пасусима</p><details><summary>По медију и години</summary>${(Array.isArray(item.byOutletYear) ? item.byOutletYear : []).map(row => `<p>${esc(row.outletId || 'Медиј непознат')} · ${/^\d{4}$/.test(String(row.year)) ? esc(row.year) : 'година непозната'} · ${count(row.documentCount)} докумената</p>`).join('') || '<p>Датирани преглед по медију није доступан.</p>'}</details><details><summary>Примери извора</summary><ul data-event-list>${(Array.isArray(item.sources) ? item.sources : []).slice(0, 6).map(source => {
      return eventSourceItem(source);
    }).join('') || '<li>Примери извора нису издвојени.</li>'}</ul>${(item.sources?.length > 6 || data.sourceCatalog && item.documentCount > 6) ? `<button type="button" data-event-more="${esc(item.id)}" data-shown="6">Прикажи још извора</button>` : ''}</details><small>Укупан број прелази број приказаних примера. Извоз је изоставио ${count(item.sourcesOmitted)} извора.</small></article>`).join('')}</div>${(Array.isArray(data.limitations) ? data.limitations : []).map(limit => `<p>${esc(limit)}</p>`).join('')}</div></details>`;
  }

  function eventSignals() {
    const data = window.DOSIJE_MEDIA_EVENTS;
    const counts = data?.summary?.statusCounts;
    const labels = data?.statusLabels;
    if (!counts || !labels) return eventSignalsContent();
    const statuses = Object.entries(counts).filter(([, count]) => Number.isSafeInteger(count) && count > 0);
    const indexed = data?.mentionIndexCoverage?.unknownOutletUrlsWithIndexedBody;
    return `${eventSignalsContent()}<details class="media-coverage"><summary><strong>Шта је стварно обрађено?</strong></summary><div class="media-coverage-body"><p>Стања се односе на сачуване адресе у медијском пролазу. Индексна страница није чланак. Непрепознат извор може бити институција или медиј који недостаје у регистру.</p>${Number.isSafeInteger(indexed) ? `<p>Од адреса ван медијског регистра, ${fmt(indexed)} има тело забележено у засебном индексу помињања. То само по себи не потврђује успешну екстракцију текста или проверу садржаја.</p>` : ''}<ul>${statuses.map(([key, count]) => `<li>${esc(labels[key] || key)}: ${fmt(count)}</li>`).join('')}</ul></div></details>`;
  }

  function headlineEvents() {
    const data = window.DOSIJE_HEADLINE_EVENTS;
    if (data?.schemaVersion !== 1 || !Array.isArray(data.records)) return '';
    const records = data.records.filter(item => url(item.url) && Array.isArray(item.categories));
    const categories = new Map(records.flatMap(item => item.categories).map(item => [item.id, item.label]));
    const publishers = [...new Set(records.map(item => item.publisher))].sort((a, b) => a.localeCompare(b, 'sr'));
    return `<details class="media-event-signals media-coverage"><summary><span>НОВИ ИЗВОРИ / ЗА ПРОВЕРУ</span><strong>Шта се помиње у вестима?</strong><small>${fmt(records.length)} наслова са сигналом</small></summary><div class="media-coverage-body"><p>Категорије су механичка поклапања у насловима, не потврђени догађаји. Датум је датум објаве, не нужно догађаја. Идентитет, контекст и тон захтевају проверу целог извора. Различити медији могу пренети исту вест.</p><div class="media-lens-controls"><label>Медиј<select data-headline-publisher><option value="">Сви медији</option>${publishers.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select></label><label>Тема<select data-headline-category><option value="">Све теме</option>${[...categories].map(([id, label]) => `<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label></div><p data-headline-count>${fmt(records.length)} наслова</p><div class="media-index-grid">${records.map(item => `<article data-headline-row data-publisher="${esc(item.publisher)}" data-categories="${esc(item.categories.map(category => category.id).join(' '))}"><small>${esc(item.publisher)} · ${esc(item.publishedAt || 'датум непознат')}</small><h4><a href="${esc(url(item.url))}" target="_blank" rel="noopener noreferrer">${esc(item.title)} ↗</a></h4><p>${item.categories.map(category => esc(category.label)).join(' · ')}</p><small>Тон: није утврђен · идентитет: за проверу</small></article>`).join('')}</div></div></details>`;
  }

  function render(media, proposals) {
    const rows = records(media, proposals), timeline = timelineData();
    const outlets = [...new Set(rows.flatMap(row => row.outlets || [row.outlet]))].sort((a, b) => a.localeCompare(b, 'sr'));
    const years = [...new Set(rows.flatMap(row => [row.start?.slice(0, 4), row.end?.slice(0, 4)]).concat(timeline?.sources.flatMap(source => source.months.map(month => month.month.slice(0, 4))) || []).filter(Boolean))].sort().reverse();
    const options = values => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'sr')).map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('');
    return `<section class="media-lens" aria-label="Истраживач медијских мерења"><header><span>МЕДИЈ / АКТЕР / ВРЕМЕ / ДОКАЗ</span><h2>Како је ко извештавао?</h2><p>Погледај тон и заступљеност у одређеном узорку. Отвори метод, па провери извор.</p></header><div class="media-lens-actions"><button type="button" class="media-ownership-link" data-media-ownership>Власништво и финансирање ↗</button><small>Засебни изворни односи. Мотив остаје непознат без доказа.</small></div>
      <div class="media-lens-key"><span>● Унети налази извора</span><span>○ Предлози за проверу</span><span>▦ Попис извора без оцене тона</span></div>
      <div class="media-lens-controls"><label>Медиј<select data-media-filter="outlet"><option value="">Сви медији</option>${outlets.map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select></label>
      <label>Платформа<select data-media-filter="platform"><option value="">Све платформе</option><option value="tv">Телевизија</option><option value="online">Онлајн</option></select></label>
      <label>Година<select data-media-filter="year"><option value="">Све године</option>${years.map(year => `<option value="${esc(year)}">${esc(year)}</option>`).join('')}</select></label>
      <label>О коме се извештава<select data-media-filter="target"><option value="">Сви актери</option>${options(rows.map(row => row.target))}</select></label>
      <label>Извор и метод мониторинга<select data-media-filter="method"><option value="">Сви извори и методи</option>${options(rows.map(row => row.method))}</select></label>
      <label>Шта је мерено<select data-media-filter="measure"><option value="">Све мере</option><option value="tone">Тон извештавања</option><option value="exposure">Заступљеност актера</option><option value="qualitative">Описни третман актера</option></select></label>
      <label>Статус налаза<select data-media-filter="status"><option value="">Унети налази и предлози</option><option value="observation">Само унети налази извора</option><option value="proposal">Само предлози за проверу</option></select></label></div>
      <section class="media-calendar" aria-label="Календар извора и мониторинга"><div class="media-calendar-heading"><div><span>ИЗАБЕРИ МЕСЕЦ</span><h3>Временски прозор</h3></div><label>Година календара<select data-calendar-year>${years.map(year => `<option value="${esc(year)}">${esc(year)}</option>`).join('')}</select></label><button type="button" data-media-reset>Поништи филтере</button></div>
      <p>Месец бира налазе чији се период преклапа са њим. Кружић означава мониторинг; број означава датирана чланка по медијском домену, без оцене садржаја.</p><div class="media-calendar-grid" data-media-calendar></div><p data-media-selection aria-live="polite"></p></section>
      <p class="media-lens-limit">Мере различитих студија нису аутоматски упоредиве. Заступљеност није позитиван тон. Портал и телевизија истог имена нису исти узорак. Тон не утврђује припадност, контролу или мотив. Власништво и финансирање читају се кроз засебне, временски означене изворне односе у архиви.</p>
      <div class="media-lens-results"><h3>Налази мониторинга</h3><p data-media-count aria-live="polite">${countLabel(rows.length)}</p></div><div class="media-lens-grid">${rows.map(row => row.kind === 'observation' ? observation(row) : proposal(row)).join('')}</div>
      <p class="media-lens-empty" data-media-empty hidden>Нема налаза за овај избор. То не значи да извештавања није било. Прошири период или поништи филтере.</p>
      <section class="media-index" aria-label="Датирани попис извора"><div class="media-index-heading"><div><span>ПРИКУПЉАЊЕ, БЕЗ ОЦЕНЕ ТОНА</span><h3>Извори у времену</h3></div>${timeline ? `<label>Портал у попису<select data-media-domain><option value="">Сви пописани портали</option>${options(timeline.sources.map(source => source.domain))}</select></label>` : ''}</div><p>Овај слој показује датирана чланка по медијском домену, не број независних извора. Ниједан број није проценат подршке, критике или проверених тврдњи. Избор портала овде мења попис и бројеве календара; мониторинг има свој филтер медија.</p><div data-media-index></div>${timeline ? `<details><summary>Порекло и ограничења пописа</summary><p>Снимак: ${esc(timeline.generatedAt || 'није наведен')}.</p>${(timeline.limits || []).map(limit => `<p>${esc(limit)}</p>`).join('')}</details>` : ''}</section>
      ${headlineEvents()}${resourceStatus()}${eventSignals()}${registeredSources() || coverage()}<details class="media-lens-method"><summary>Како читати приказ и где су празнине</summary><p>Унети налази су приписана мерења објављених извора. Овај приказ није нова независна провера. Предлози нису прихваћени записи. Не сабирамо проценте различитих узорака и не израчунавамо оцену редакције.</p><p>Бројилац описује мерени део, именилац целину у конкретној студији. Месечни календар не ствара месечне вредности тона из вишемесечне студије. Непознат мотив или контрола остају непознати.</p>${(media?.missing || []).map(limit => `<p>${esc(limit)}</p>`).join('')}</details></section>`;
  }

  function bind(root) {
    if (!root || root.dataset.mediaLensBound) return;
    root.dataset.mediaLensBound = 'true';
    const headlinePublisher = root.querySelector('[data-headline-publisher]');
    const headlineCategory = root.querySelector('[data-headline-category]');
    const filterHeadlines = () => {
      const rows = [...root.querySelectorAll('[data-headline-row]')];
      for (const row of rows) row.hidden = !!(headlinePublisher.value && row.dataset.publisher !== headlinePublisher.value || headlineCategory.value && !row.dataset.categories.split(' ').includes(headlineCategory.value));
      root.querySelector('[data-headline-count]').textContent = `${fmt(rows.filter(row => !row.hidden).length)} наслова`;
    };
    if (headlinePublisher && headlineCategory) {
      headlinePublisher.addEventListener('change', filterHeadlines);
      headlineCategory.addEventListener('change', filterHeadlines);
    }
    const resourceSearch = root.querySelector('[data-resource-status-search]');
    if (typeof resourceSearch?.addEventListener === 'function') resourceSearch.addEventListener('input', () => {
      const query = resourceSearch.value.trim().toLocaleLowerCase('sr');
      const resourceRows = [...root.querySelectorAll('[data-resource-status-row]')];
      for (const row of resourceRows) row.hidden = !row.dataset.name.includes(query);
      root.querySelector('[data-resource-status-count]').textContent = `${fmt(resourceRows.filter(row => !row.hidden).length)} извора и сајтова`;
    });
    const data = records(window.DOSIJE_MEDIA, window.DOSIJE_MEDIA_PROPOSALS), timeline = timelineData();
    const filters = [...root.querySelectorAll('[data-media-filter]')];
    const calendarYear = root.querySelector('[data-calendar-year]');
    const calendar = root.querySelector('[data-media-calendar]');
    const domain = root.querySelector('[data-media-domain]');
    let selectedMonth = '';
    const defaultYear = data.map(row => row.start?.slice(0, 4)).filter(Boolean).sort().at(-1) || calendarYear.value;
    calendarYear.value = defaultYear;
    const overlaps = (row, from, to) => !!row.start && !!row.end && row.start.slice(0, 7) <= to && row.end.slice(0, 7) >= from;
    const matches = (row, selected, includePeriod = true) => (!selected.outlet || (row.outlets || [row.outlet]).includes(selected.outlet))
      && (!selected.platform || row.platform === selected.platform) && (!selected.target || row.target === selected.target)
      && (!selected.method || row.method === selected.method) && (!selected.measure || row.measure === selected.measure)
      && (!selected.status || row.kind === selected.status)
      && (!includePeriod || !selected.year || overlaps(row, `${selected.year}-${selectedMonth || '01'}`, `${selected.year}-${selectedMonth || '12'}`));
    const update = () => {
      const selected = Object.fromEntries(filters.map(filter => [filter.dataset.mediaFilter, filter.value]));
      let observations = 0, proposals = 0;
      for (const row of root.querySelectorAll('[data-media-row]')) {
        const record = data[Number(row.dataset.mediaRow)];
        row.hidden = !record || !matches(record, selected);
        if (!row.hidden) record.kind === 'observation' ? observations++ : proposals++;
      }
      root.querySelector('[data-media-count]').textContent = `${fmt(observations)} ${plural(observations, 'унети налаз', 'унета налаза', 'унетих налаза')} · ${fmt(proposals)} ${plural(proposals, 'предлог', 'предлога', 'предлога')} за проверу`;
      root.querySelector('[data-media-empty]').hidden = observations + proposals !== 0;
      const year = calendarYear.value;
      const sources = (timeline?.sources || []).filter(source => !domain?.value || source.domain === domain.value);
      calendar.innerHTML = year ? months.map((name, index) => {
        const month = String(index + 1).padStart(2, '0'), key = `${year}-${month}`;
        const count = sources.reduce((total, source) => total + source.months.filter(item => item.month === key).reduce((sum, item) => sum + item.count, 0), 0);
        const monitored = data.filter(row => matches(row, selected, false) && overlaps(row, key, key)).length;
        return `<button type="button" data-media-month="${month}" aria-pressed="${selected.year === year && selectedMonth === month}" aria-label="${esc(name)} ${esc(year)}: ${timeline ? `${datedBodyLabel(count)}, ` : ''}${recordLabel(monitored)}"><strong>${name}</strong><span>${timeline ? datedBodyLabel(count) : 'Попис није учитан'}</span><small>${monitored ? `● ${recordLabel(monitored)}` : 'Без налаза мониторинга'}</small></button>`;
      }).join('') : '<p>Нема датираних записа за календар.</p>';
      root.querySelector('[data-media-selection]').textContent = selected.year ? `Изабран период: ${selectedMonth ? `${months[Number(selectedMonth) - 1]} ` : ''}${selected.year}. Приказани су налази који се преклапају са периодом.` : `Налази из свих година. Календар приказује ${year || 'непознату годину'}.`;
      const indexRoot = root.querySelector('[data-media-index]');
      if (!timeline) {
        indexRoot.innerHTML = '<p class="media-lens-empty">Датирани попис извора није учитан. Налази мониторинга и њихови извори остају доступни.</p>';
        return;
      }
      const from = selected.year ? `${selected.year}-${selectedMonth || '01'}` : '', to = selected.year ? `${selected.year}-${selectedMonth || '12'}` : '9999-12';
      const indexed = sources.map(source => ({...source, selected: source.months.filter(item => item.month >= from && item.month <= to)}));
      const total = indexed.reduce((sum, source) => sum + source.selected.reduce((count, month) => count + month.count, 0), 0);
      const undated = sources.every(source => source.undatedCount !== null) ? sources.reduce((sum, source) => sum + source.undatedCount, 0) : null;
      indexRoot.innerHTML = `<p class="media-index-total"><strong>${fmt(total)}</strong> датираних чланака у избору</p><p>Без датума у изабраним порталима: ${undated === null ? 'није пописано' : fmt(undated)}. Не распоређујемо их у календар.</p><details class="media-index-list"><summary>Отвори медије и примере извора</summary><div class="media-index-grid">${indexed.filter(source => source.selected.some(month => month.count)).map(source => {
        const count = source.selected.reduce((sum, month) => sum + month.count, 0);
        const links = source.selected.flatMap(month => month.links).slice(0, 3);
        return `<article><h4>${esc(source.domain)}</h4><p>${datedBodyLabel(count)} у избору</p>${links.length ? `<ul>${links.map(link => `<li>${sourceLink({...link, publisher: source.domain})}</li>`).join('')}</ul><small>Примери из пописа, без оцене садржаја.</small>` : '<p>Примери веза нису издвојени.</p>'}</article>`;
      }).join('') || '<p>Нема датираних чланака у овом избору. То не доказује да медиј није извештавао.</p>'}</div></details>`;
    };
    for (const filter of filters) filter.addEventListener('change', () => {
      if (filter.dataset.mediaFilter === 'year') {selectedMonth = ''; if (filter.value) calendarYear.value = filter.value;}
      update();
    });
    calendarYear.addEventListener('change', () => {
      selectedMonth = ''; root.querySelector('[data-media-filter="year"]').value = calendarYear.value; update();
    });
    calendar.addEventListener('click', event => {
      const button = event.target.closest('[data-media-month]');
      if (!button) return;
      selectedMonth = selectedMonth === button.dataset.mediaMonth ? '' : button.dataset.mediaMonth;
      root.querySelector('[data-media-filter="year"]').value = calendarYear.value; update();
    });
    domain?.addEventListener('change', update);
    root.querySelector('[data-media-reset]').addEventListener('click', () => {
      filters.forEach(filter => {filter.value = '';}); selectedMonth = ''; calendarYear.value = defaultYear;
      if (domain) domain.value = ''; update();
    });
    root.querySelector('[data-media-ownership]').addEventListener('click', () => {
      const archive = root.ownerDocument.querySelector('[data-media-details]');
      if (archive) {
        const reduced = root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        archive.open = true;
        archive.querySelector(':scope > summary')?.focus({preventScroll: true});
        archive.scrollIntoView({behavior: reduced ? 'instant' : 'smooth', block: 'start'});
      }
    });
    const coverageSearch = root.querySelector('[data-coverage-search]');
    const coverageRows = [...root.querySelectorAll('[data-coverage-row]')];
    if (coverageSearch) coverageSearch.addEventListener('input', () => {
      const query = coverageSearch.value.trim().toLocaleLowerCase('sr');
      let visible = 0;
      for (const row of coverageRows) {
        row.hidden = !row.dataset.name.includes(query);
        if (!row.hidden) visible++;
      }
      root.querySelector('[data-coverage-count]').textContent = mediaCount(visible);
    });
    const registrySearch = root.querySelector('[data-registry-search]'), registryFilter = root.querySelector('[data-registry-filter]');
    const updateRegistry = () => {
      let count = 0;
      for (const row of root.querySelectorAll('[data-registry-row]')) {
        row.hidden = !row.dataset.name.includes(registrySearch.value.trim().toLocaleLowerCase('sr')) || !!registryFilter.value && row.dataset.index !== registryFilter.value;
        if (!row.hidden) count++;
      }
      root.querySelector('[data-registry-count]').textContent = `${fmt(count)} извора`;
      root.querySelector('[data-registry-empty]').hidden = count !== 0;
    };
    registrySearch?.addEventListener('input', updateRegistry);
    registryFilter?.addEventListener('change', updateRegistry);
    const categoryFilter = root.querySelector('[data-event-category]');
    categoryFilter?.addEventListener('change', () => {
      for (const row of root.querySelectorAll('[data-event-category-row]')) row.hidden = !!categoryFilter.value && row.dataset.eventCategoryRow !== categoryFilter.value;
    });
    let eventCatalogPromise = null;
    root.addEventListener('click', async event => {
      const button = event.target.closest('[data-event-more]');
      if (!button || !root.contains(button)) return;
      const category = (window.DOSIJE_MEDIA_EVENTS?.categories || []).find(item => item.id === button.dataset.eventMore);
      const list = button.closest('[data-event-category-row]')?.querySelector('[data-event-list]');
      if (!category || !list) return;
      if (window.DOSIJE_MEDIA_EVENTS.sourceCatalog && category.sources.length < category.documentCount) {
        button.disabled = true;
        try {
          const summary = window.DOSIJE_MEDIA_EVENTS;
          if (summary.sourceCatalog !== 'media-event-sources.json') throw new Error('invalid catalog path');
          eventCatalogPromise ||= fetch('media-event-sources.json').then(response => {
            if (!response.ok) throw new Error('catalog unavailable');
            return response.json();
          }).then(catalog => {
            if (catalog.schemaVersion !== 1 || catalog.sourceSnapshotHash !== summary.sourceSnapshotHash ||
                catalog.parserHash !== summary.parserHash || catalog.classifierHash !== summary.classifierHash) throw new Error('catalog identity mismatch');
            return catalog;
          });
          const catalog = await eventCatalogPromise;
          if (!Array.isArray(catalog.categories?.[category.id]) || catalog.categories[category.id].length !== category.documentCount) throw new Error('catalog incomplete');
          category.sources = catalog.categories[category.id];
        } catch {
          eventCatalogPromise = null;
          button.disabled = false;
          button.textContent = 'Извори нису учитани. Покушај поново.';
          return;
        }
        button.disabled = false;
      }
      const shown = Number(button.dataset.shown) || 6;
      list.insertAdjacentHTML('beforeend', category.sources.slice(shown, shown + 30).map(eventSourceItem).join(''));
      button.dataset.shown = String(Math.min(shown + 30, category.sources.length));
      button.hidden = Number(button.dataset.shown) >= category.sources.length;
    });
    update();
  }

  window.DOSIJE_MEDIA_SCENE = Object.freeze({ render, bind });
})();
