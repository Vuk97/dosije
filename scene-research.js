(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const array = value => Array.isArray(value) ? value : [];
  const count = value => Number.isFinite(value) && value >= 0 ? String(value) : 'непознато';
  const date = value => {
    if (!value) return 'није наведен';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
    return match ? `${Number(match[3])}.${Number(match[2])}.${match[1]}.` : 'није наведен';
  };
  const safeUrl = value => {
    try { const url = new URL(String(value)); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
    catch { return ''; }
  };
  const labels = {...(window.DOSIJE_CLAIM_LABELS || {ALLEGATION:'Приписани навод', INFERENCE:'Закључак за проверу', HYPOTHESIS:'Хипотеза', DISPUTED:'Оспорени навод'}), FACT:'Предложена чињеница'};
  const question = task => {
    const raw = String(task?.question || '');
    const match = /^(?:Verify or disconfirm this source-bound analytical question: |Verify this specific public professional evidence gap: )([\s\S]*?)(?:\. Read the original cited passages and counterevidence\.| Treat parent assertions as hypotheses\.)/.exec(raw);
    if (match && /[А-Ша-шЂђЈјЉљЊњЋћЏџ]/.test(match[1])) return match[1];
    if (task?.kind === 'asset_acquisition_context_review') {
      if (task.assetComparison?.eligibility === 'REVIEWABLE_REPORTED_ROW_DISAPPEARANCE') return 'Зашто се раније наведени редови не поклапају са каснијом пријавом?';
      if (task.assetComparison?.eligibility === 'NOT_COMPARABLE_BY_REPORTED_ACQUISITION_YEAR') return 'Шта објашњава ново приказане ставке и њихову годину стицања?';
      if (task.assetComparison?.eligibility === 'REVIEWABLE_WITH_SCHEMA_TRANSITION') return 'Да ли промена обрасца објашњава разлику између пријава?';
      return 'Шта објашњава разлику између две имовинске пријаве?';
    }
    if (task?.kind === 'media_paragraph_review') return 'Шта у изворном пасусу пише и на кога се односи?';
    if (task?.kind === 'rss_headline_identity_review') return 'На кога се наслов односи и шта потврђује изворни чланак?';
    if (task?.kind === 'unknown_case_outcome') return 'Који је последњи исход потврђен извором?';
    return 'Који извор може да разреши ово питање?';
  };
  const subjectList = (ids, entities, entityRoute) => array(ids).map(id => {
    const entity = entities.get(id);
    if (!entity) return '';
    const href = entityRoute(entity);
    return href ? `<a href="${escape(href)}">${escape(entity.name)}</a>` : `<span>${escape(entity.name)}</span>`;
  }).join('');
  const source = item => {
    const url = safeUrl(item?.url);
    const title = escape(item?.title || item?.publisher || 'Извор');
    return `<li>${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>` : title}<p>${escape(item?.publisher || 'Издавач није наведен')} · ${escape(item?.supportingLocation || 'Место у извору није наведено')}</p><small>Објављено: ${date(item?.publishedAt)} · Догађај: ${date(item?.eventDate)}</small></li>`;
  };
  const rssSources = task => {
    const evidence = task?.rssHeadline;
    if (task?.kind !== 'rss_headline_identity_review' || evidence?.evidenceStatus !== 'HEADLINE_ONLY' || evidence?.identityStatus !== 'UNRESOLVED') return '';
    const leads = array(evidence.feedLeads).slice(0, 2).map(item => {
      const url = safeUrl(item?.url);
      const words = String(item?.title || 'Наслов извора').split(/\s+/);
      const title = escape(words.slice(0, 25).join(' ') + (words.length > 25 ? '…' : ''));
      return `<li>${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>` : title}<p>${escape(String(item?.publisher || 'Издавач није наведен').slice(0, 160))} · Објављено: ${date(item?.publishedAt)}</p>${url && item?.publisher === '021.rs' ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">Цео текст прочитајте на 021.rs ↗</a>` : ''}</li>`;
    }).join('');
    return `<div class="research-board-detail"><strong>Идентитет није потврђен.</strong><p>Само наслов из јавног фида. Пасус чланка и датум догађаја тек треба проверити.${evidence.ambiguousName ? ' Исти облик имена има више кандидата.' : ''}</p><ul>${leads}</ul>${array(evidence.feedLeads).length > 2 ? '<p>Приказана су највише два записа фида за овај чланак.</p>' : ''}<small>Обухват је ограничен. Проверавају се поједини падежни облици пуних имена и присвојна презимена уз додатни именски ослонац. Лица из регистра без везе са предметом и самостална презимена нису обрађени.</small></div>`;
  };
  const assetEvidence = task => {
    if (task?.kind !== 'asset_acquisition_context_review') return '';
    const evidence = task.assetComparison;
    if (!evidence) return '<div class="research-board-detail"><p>Пара пријава нема у овом извозу. Детаљи: непознато (UNKNOWN).</p></div>';
    const report = (row, label) => {
      const mirror = safeUrl(row?.mirrorUrl), original = safeUrl(row?.originalAcasUrl);
      const id = /^[0-9]{1,20}$/.test(String(row?.id)) ? String(row.id) : 'непознат';
      return `<li><strong>${label}: ${escape(date(row?.filedAt))}</strong><p>Пријава ${escape(id)} · непокретности: ${escape(count(row?.propertyCount))}</p>${mirror ? `<a href="${escape(mirror)}" target="_blank" rel="noopener noreferrer">Снимак огледала ↗</a>` : '<span>Снимак огледала: UNKNOWN</span>'} · ${original ? `<a href="${escape(original)}" target="_blank" rel="noopener noreferrer">Оригинал Агенције ↗</a>` : '<span>Оригинал: UNKNOWN</span>'}</li>`;
    };
    const eligibility = evidence.eligibility === 'REVIEWABLE_REPORTED_ROW_DISAPPEARANCE'
      ? 'Ранији редови нису нађени под истим кључем приказа у каснијој пријави. Могућа је промена описа, удела или обрасца; отуђење није утврђено.'
      : evidence.eligibility === 'NOT_COMPARABLE_BY_REPORTED_ACQUISITION_YEAR'
      ? 'Година стицања недостаје или је ван интервала. Поређење прихода за ове ставке није утврђено.'
      : evidence.eligibility === 'REVIEWABLE_WITH_SCHEMA_TRANSITION'
        ? 'Могућа промена обрасца око 2020. Упоредивост захтева проверу.'
        : evidence.eligibility === 'REVIEWABLE_WITHOUT_VALUATION'
          ? 'Приказана година стицања је у интервалу пријава. То није потврда датума куповине.'
          : 'Упоредивост података: непознато (UNKNOWN).';
    return `<div class="research-board-detail research-board-asset"><strong>Два снимка истог регистарског профила</strong><ul>${report(evidence.from, 'Ранија пријава')}${report(evidence.to, 'Каснија пријава')}</ul><p>Ново приказани редови означени куповином: <strong>${escape(count(evidence.newPurchaseRows))}</strong>. Други нови редови: <strong>${escape(count(evidence.otherNewRows))}</strong>. Више се не наводе: <strong>${escape(count(evidence.rowsNoLongerListed))}</strong>.</p><p>${eligibility}</p><p><strong>Непознато (UNKNOWN):</strong> датуми самих куповина, кредит и хипотека. „У пријавама од“ није датум стицања. Ненаведени ред није доказ продаје.</p><small>Ово су разлике приказа секундарног извора. Оригинали Агенције и могуће исправке тек треба да се провере; нема процене вредности или закључка о незаконитости.</small></div>`;
  };
  const recentMediaPassages = preview => {
    if (preview?.selection !== 'RECENTLY_UPDATED_MEDIA_PASSAGES' || !Array.isArray(preview.items)) return '';
    const items = preview.items.filter(item => safeUrl(item.sourceUrl) && Number.isSafeInteger(item.paragraph) && item.paragraph > 0);
    return `<details class="research-board-detail"><summary>Пасуси у чланцима за проверу · ${items.length}</summary><p>Избор последњих задатака из реда. Поклапање са актером није потврда идентитета или тврдње. Отвори чланак и провери контекст.</p><ul>${items.map(item => `<li><a href="${escape(safeUrl(item.sourceUrl))}" target="_blank" rel="noopener noreferrer">Изворни чланак ↗</a> · пасус ${escape(item.paragraph)} · идентитет за проверу</li>`).join('') || '<li>Нема пасуса у овом снимку.</li>'}</ul></details>`;
  };
  const recentRss = (preview, entities, entityRoute) => {
    if (!preview || preview.selection !== 'RECENTLY_UPDATED_QUEUED_RSS') return '';
    const items = array(preview.items), groups = [];
    for (let start = 0; start < items.length; start += 12) {
      const cards = items.slice(start, start + 12).map(task => `<article class="research-board-card"><div class="research-board-card-top"><span>ПИТАЊЕ ИЗ ВЕСТИ</span><span>ИЗВОР</span></div><h3>${escape(question(task))}</h3><div class="research-board-subjects">${subjectList(task.subject_ids, entities, entityRoute)}</div>${rssSources(task)}</article>`).join('');
      groups.push(`<details class="research-board-detail"${start === 0 ? ' open' : ''}><summary>Питања ${start + 1} до ${Math.min(start + 12, items.length)} од ${items.length}</summary><div class="research-board-grid">${cards}</div></details>`);
    }
    return `<section aria-label="Питања из најскорије освежених вести"><div class="research-board-heading"><div><span>ИСТИ ЛОКАЛНИ РЕД / ПОСЕБАН ИЗБОР</span><h2>Питања из вести</h2></div><p>Изабрано ${items.length} од ${escape(count(preview.totalQueued))} питања из вести на чекању.</p></div><p>Ово је снимак најскорије ажурираних питања у реду, а не редослед објављивања вести. Исти задаци могу бити и у мешовитом прегледу изнад; не броје се поново. ${preview.limited ? `Снимак је ограничен на ${escape(count(preview.limit))} питања; остала остају у локалном реду.` : 'Избор обухвата сва питања из вести на чекању у овом снимку.'} Отворите групе испод да прегледате сва питања из избора.</p>${groups.join('') || '<p>У овом снимку нема питања из вести на чекању.</p>'}${recentMediaPassages(window.DOSIJE_RESEARCH?.recentMediaPassages)}</section>`;
  };
  function renderPage({data, view = 'queue', page = 0, entities = new Map(), entityRoute = () => ''} = {}) {
    const available = Boolean(data && typeof data === 'object');
    const counts = data?.counts || {};
    const frontier = array(data?.frontier);
    const proposals = array(data?.proposals);
    const attempts = array(data?.attempts).filter(item => item?.status === 'FAILED').slice().reverse();
    const views = [
      ['queue','На чекању',counts.QUEUED], ['claimed','Преузето',counts.CLAIMED], ['review','За преглед',counts.PROPOSED],
      ['failed','Неуспели задаци',counts.FAILED], ['unknown','Без новог налаза',counts.NO_NEW_EVIDENCE]
    ];
    if (!views.some(item => item[0] === view)) view = 'queue';
    const items = view === 'queue' ? frontier : view === 'review' ? proposals : view === 'failed' ? attempts : [];
    const size = 12;
    const pages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.max(0, Math.min(Number.isFinite(Number(page)) ? Math.floor(Number(page)) : 0, pages - 1));
    const shown = items.slice(current * size, current * size + size);
    const cards = view === 'queue' ? shown.map((task, index) => `<article class="research-board-card"><div class="research-board-card-top"><span>ПИТАЊЕ ЗА ПРОВЕРУ</span><span>Приоритет ${escape(count(task.priority))}</span></div><h3>${escape(question(task))}</h3><div class="research-board-subjects">${subjectList(task.subject_ids, entities, entityRoute)}</div><p>Питање је на чекању. Извори и супротни докази тек треба да се провере.</p>${rssSources(task)}${assetEvidence(task)}<button type="button" data-action="contribute" data-kind="pitanje" data-task="${current * size + index}">Имам извор за ово питање ↗</button></article>`).join('') : view === 'review' ? shown.map(proposal => `<article class="research-board-card research-board-proposal"><div class="research-board-card-top"><span>ПРЕДЛОГ ЗА ПРЕГЛЕД</span><span>${escape(date(proposal.finished_at))}</span></div><h3>${escape(question(proposal))}</h3><div class="research-board-subjects">${subjectList(proposal.subject_ids, entities, entityRoute)}</div><p>Предлог није уреднички потврђен нити аутоматски унет у главни граф.</p><details><summary>Отвори тврдње и изворе <span>+</span></summary><div class="research-board-detail">${array(proposal.claims).map(claim => `<section><h4>${escape(labels[claim.claimClass] || 'Тврдња за проверу')}</h4><p>${escape(claim.text)}</p><ul>${array(claim.sources).map(source).join('') || '<li>Извор није наведен.</li>'}</ul></section>`).join('') || '<p>Тврдње нису доступне у овом извозу.</p>'}<h4>Шта остаје непознато</h4>${array(proposal.gaps).length ? `<ul>${proposal.gaps.map(gap => `<li>${escape(gap)}</li>`).join('')}</ul>` : '<p>Ограничења нису наведена у овом извозу.</p>'}</div></details></article>`).join('') : view === 'failed' ? shown.map(attempt => `<article class="research-board-card"><div class="research-board-card-top"><span>НЕУСПЕЛИ ПОКУШАЈ</span><span>${escape(date(attempt.finished_at))}</span></div><h3>Покушај ${escape(attempt.id)}</h3><p>Покушај није дао прихваћен резултат. Разлог и тренутни статус задатка захтевају посебну проверу.</p></article>`).join('') : '';
    const empty = !available ? 'Извоз стања није доступан. Статус задатака је непознат.' : view === 'claimed' ? 'Појединачни преузети задаци нису доступни у овом приказу. Сам снимак не потврђује тренутну активност.' : view === 'unknown' ? 'Завршетак без новог налаза не доказује да доказ не постоји. Појединачни текући задаци нису доступни у овом приказу.' : view === 'failed' ? 'У извозу нема историје неуспелих покушаја.' : view === 'review' ? 'У извозу нема предлога за приказ.' : 'У извозу нема питања за приказ.';
    const pagination = items.length > size ? `<nav class="research-board-pages" aria-label="Странице приказа"><button type="button" data-action="filter" data-group="researchPage" data-value="${current - 1}" ${current === 0 ? 'disabled' : ''}>← Претходна</button><span>Страна ${current + 1} / ${pages}</span><button type="button" data-action="filter" data-group="researchPage" data-value="${current + 1}" ${current === pages - 1 ? 'disabled' : ''}>Следећа →</button></nav>` : '';
    return `<section class="research-board" aria-label="Истраживачки сто"><header class="research-board-intro"><div><span class="research-board-kicker">ИСТРАЖИВАЧКИ СТО / ОД ПИТАЊА ДО ПРОВЕРЕ</span><h1>Питање је почетак.</h1><p>Пронађи питање, предложи извор или прегледај шта још чека проверу.</p></div><div class="research-board-note"><span>СТАЊЕ ИЗВОЗА</span><strong>${available ? escape(date(data.updatedAt)) : 'Непознато'}</strong><small>Снимак локалног рада, не приказ активности уживо.</small></div></header><div class="research-board-steps"><div><b>01</b><span>Питање</span><small>Празнина или траг у изворима</small></div><div><b>02</b><span>Провера</span><small>Извори и супротни докази</small></div><div><b>03</b><span>Преглед</span><small>Предлог чека уредничку оцену</small></div></div><p class="research-board-caution"><strong>Траг није доказ кривице.</strong> Предлози и питања захтевају независну проверу. Недоступан документ сам по себи не доказује да институција није поступала.</p>${array(data?.proposalErrors).length ? `<p class="research-board-caution"><strong>${array(data.proposalErrors).length} предлога захтева поновну проверу.</strong> Нису у приказу прихваћених предлога; сачувани рад није обрисан.</p>` : ''}<div class="research-board-heading"><div><span>ИЗАБЕРИ СТАТУС</span><h2>Шта желиш да погледаш?</h2></div><p>Бројеви се односе на задатке у извезеном стању.</p></div><div class="research-board-filters" aria-label="Статус истраживања">${views.map(([id,label,value]) => `<button type="button" data-action="filter" data-group="researchView" data-value="${id}" aria-pressed="${view === id}"><span>${label}</span><strong>${escape(available ? count(value) : 'непознато')}</strong></button>`).join('')}</div><div class="research-board-results"><div><span>ПРЕГЛЕД</span><h2>${views.find(item => item[0] === view)[1]}</h2></div><p>${view === 'queue' ? (data?.frontierPreview?.selection === 'DIVERSIFIED_BY_KIND' ? `Приказано ${frontier.length} питања из различитих врста, од укупно ${count(data.frontierPreview.totalQueued)} на чекању.` : `Приказано ${frontier.length} питања из извоза, ред може бити већи.`) : view === 'claimed' ? 'Статус из снимка, без потврде активности уживо.' : view === 'failed' ? 'Историја неуспелих покушаја, не списак тренутно неуспелих задатака.' : view === 'review' ? `Предлога у овом извозу: ${proposals.length}.` : 'Исход без новог налаза није коначан одговор.'}</p></div><div class="research-board-grid">${cards || `<p class="research-board-empty">${empty}</p>`}</div>${pagination}${view === 'queue' ? recentRss(data?.recentRss, entities, entityRoute) : ''}<footer class="research-board-footer"><a href="#/tragovi">Истраживачки трагови ↗</a><a href="#/signali">Методе и питања за проверу ↗</a><a href="#/doprinesi">Предложи извор ↗</a></footer></section>`;
  }
  window.DOSIJE_RESEARCH_SCENE = Object.freeze({renderPage, question});
})();
