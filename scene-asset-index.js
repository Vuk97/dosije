/* Преглед постојећег индекса. Стање и филтрирање остају у app.js. */
(function (global) {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const text = value => value == null || String(value).trim() === '' || String(value).trim() === '-' ? 'Није издвојено' : String(value).replace('mil.', 'милиона');
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? `${value.slice(8,10)}.${value.slice(5,7)}.${value.slice(0,4)}.` : 'Датум није издвојен';
  const url = value => { try { const parsed = new URL(String(value)); return ['http:','https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : ''; } catch { return ''; } };
  const number = value => Number(value).toLocaleString('sr-RS');
  const PAGE_SIZE = 12;
  const cyrillic = {а:'a',б:'b',в:'v',г:'g',д:'d',ђ:'dj',е:'e',ж:'z',з:'z',и:'i',ј:'j',к:'k',л:'l',љ:'lj',м:'m',н:'n',њ:'nj',о:'o',п:'p',р:'r',с:'s',т:'t',ћ:'c',у:'u',ф:'f',х:'h',ц:'c',ч:'c',џ:'dz',ш:'s'};
  let organizationSearchIndex = [];

  function normalizeSearch(value) {
    return String(value ?? '').toLowerCase()
      .replace(/[а-яђјљњћџ]/g, character => cyrillic[character] || character)
      .replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function organizationMatches(query) {
    const needle = normalizeSearch(query).trim();
    return needle.length < 2 ? [] : organizationSearchIndex.filter(option => option.search.includes(needle));
  }

  function renderOrganizationOptions(root, query, activeIndex = 0) {
    const list = root.querySelector('#registry-organization-options');
    const status = root.querySelector('#registry-organization-status');
    const input = root.querySelector('#registry-organization-search');
    const matches = organizationMatches(query), shown = matches.slice(0, 8);
    if (normalizeSearch(query).trim().length < 2) {
      list.hidden = true;
      list.replaceChildren();
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', 'false');
      status.textContent = 'Унесите најмање два слова за претрагу.';
      return;
    }
    if (!shown.length) {
      list.hidden = true;
      list.replaceChildren();
      input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded', 'false');
      status.textContent = 'Нема поклапања. Пробајте други део назива.';
      return;
    }
    const active = Math.min(Math.max(0, activeIndex), shown.length - 1);
    list.innerHTML = shown.map((option, index) => `<div id="registry-organization-option-${index}" class="asset-index-org-option" role="option" aria-selected="${index === active}" data-organization-index="${index}" data-organization-id="${esc(option.id)}">${esc(option.name)}</div>`).join('');
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', `registry-organization-option-${active}`);
    input.dataset.activeIndex = String(active);
    status.textContent = matches.length > shown.length
      ? `Приказано ${number(shown.length)} од ${number(matches.length)} организација. Користите стрелице и Enter за избор.`
      : `${number(matches.length)} организација. Користите стрелице и Enter за избор.`;
  }

  function selectOrganization(root, option) {
    const input = root.querySelector('#registry-organization-search');
    const value = root.querySelector('#registry-organization');
    const selected = root.querySelector('#registry-organization-selected');
    const clear = root.querySelector('#registry-organization-clear');
    const list = root.querySelector('#registry-organization-options');
    const status = root.querySelector('#registry-organization-status');
    const nextValue = option ? String(option.id) : 'all';
    const changed = value.value !== nextValue;
    value.value = nextValue;
    input.value = '';
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
    list.hidden = true;
    list.replaceChildren();
    selected.textContent = option ? `Изабрано: ${option.name}` : 'Све организације';
    clear.hidden = !option;
    clear.setAttribute('aria-label', option ? `Уклони филтер организације ${option.name}` : 'Уклони филтер организације');
    status.textContent = option ? `Изабрана организација: ${option.name}.` : 'Приказане су све организације.';
    if (changed) value.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function organizationControl(event) {
    const input = event.target.closest('#registry-organization-search');
    if (input) return input.closest('.asset-index-org-filter');
    return event.target.closest('.asset-index-org-filter');
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('input', event => {
      if (event.target.id === 'registry-organization-search') renderOrganizationOptions(organizationControl(event), event.target.value);
    });
    document.addEventListener('keydown', event => {
      if (event.target.id !== 'registry-organization-search') return;
      const root = organizationControl(event), matches = organizationMatches(event.target.value);
      if (event.key === 'Escape') {
        const list = root.querySelector('#registry-organization-options');
        list.hidden = true;
        event.target.removeAttribute('aria-activedescendant');
        event.target.setAttribute('aria-expanded', 'false');
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!matches.length) return;
        event.preventDefault();
        const current = Number(event.target.dataset.activeIndex);
        const next = event.key === 'ArrowDown'
          ? (Number.isFinite(current) ? (current + 1) % Math.min(matches.length, 8) : 0)
          : (Number.isFinite(current) ? (current - 1 + Math.min(matches.length, 8)) % Math.min(matches.length, 8) : Math.min(matches.length, 8) - 1);
        renderOrganizationOptions(root, event.target.value, next);
        return;
      }
      if (event.key === 'Enter') {
        const list = root.querySelector('#registry-organization-options');
        if (!list || list.hidden || event.target.getAttribute('aria-expanded') !== 'true') return;
        const active = Number(event.target.dataset.activeIndex);
        if (!Number.isInteger(active) || active < 0 || active >= Math.min(matches.length, 8)) return;
        event.preventDefault();
        selectOrganization(root, matches[active]);
      }
    });
    document.addEventListener('mousedown', event => {
      if (event.target.closest('#registry-organization-options [role="option"]')) event.preventDefault();
    });
    document.addEventListener('click', event => {
      const optionElement = event.target.closest('#registry-organization-options [data-organization-index]');
      if (optionElement) {
        const root = optionElement.closest('.asset-index-org-filter');
        const match = organizationMatches(root.querySelector('#registry-organization-search').value)[Number(optionElement.dataset.organizationIndex)];
        if (match) selectOrganization(root, match);
        return;
      }
      const clear = event.target.closest('#registry-organization-clear');
      if (clear) {
        const root = clear.closest('.asset-index-org-filter');
        selectOrganization(root, null);
        root.querySelector('#registry-organization-search').focus();
        return;
      }
      if (!event.target.closest('.asset-index-org-filter')) {
        document.querySelectorAll('.asset-index-org-filter [role="listbox"]:not([hidden])').forEach(list => {
          list.hidden = true;
          const input = list.closest('.asset-index-org-filter').querySelector('#registry-organization-search');
          input.removeAttribute('aria-activedescendant');
          input.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  function renderAnalytics({ profiles = [], entities = [], entityRoute, limit = 10 } = {}) {
    const logic = global.DOSIJE_ASSET_LOGIC;
    if (!logic?.registryPropertyRanking) return '<p role="status">Аналитика пријава није доступна. Логика за поређење није учитана.</p>';
    const ranking = logic.registryPropertyRanking(profiles, entities, { limit });
    const byId = new Map(entities.map(entity => [entity.id, entity]));
    const rows = ranking.rows.map(({ profile, report, count, rank }) => {
      const entity = byId.get(profile.entityId);
      const candidate = entity && typeof entityRoute === 'function' ? entityRoute(entity) : '';
      const officialId = /^\d+$/.test(String(profile.officialId || '')) ? String(profile.officialId) : '';
      const recordHref = officialId ? `#/registar-imovine/person/${officialId}` : '';
      const href = /^#\//.test(candidate) ? candidate : recordHref;
      const name = href ? `<a href="${esc(href)}">${esc(profile.name)}</a>` : esc(profile.name);
      const source = url(report.sourceUrl);
      return `<li value="${rank}" class="asset-index-ranking-row"><span class="asset-index-ranking-rank" aria-label="Ранг ${rank}">${rank}.</span><div class="asset-index-ranking-person"><strong>${name}</strong><span>Пријава ${esc(date(report.filedAt))}${Number.isSafeInteger(profile.reportCount) && profile.reportCount >= 0 ? ` · ${number(profile.reportCount)} пријава у профилу` : ' · број пријава није издвојен'}</span><div class="asset-index-ranking-links">${recordHref ? `<a href="${esc(recordHref)}">Цео запис</a>` : ''}${source ? `<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">Извор ове пријаве ↗</a>` : '<span>Извор није издвојен</span>'}</div></div><div class="asset-index-ranking-count"><strong>${number(count)}</strong><span>непокретности</span></div></li>`;
    }).join('');
    return `<section class="asset-index-analytics" aria-label="Поређење броја непокретности"><div class="asset-index-analytics-heading"><div><span class="asset-index-kicker">ПОРЕЂЕЊЕ У АКТИВНОМ ИЗБОРУ</span><h3>Непокретности у последњој доступној пријави</h3></div><span>Највећи бројеви · ${number(ranking.rows.length)} приказано</span></div><p class="asset-index-analytics-coverage" role="status" aria-live="polite">Читљив број: <strong>${number(ranking.knownCount)} од ${number(ranking.populationCount)} профила</strong> у активном избору. Непознат број: <strong>${number(ranking.unknownCount)}</strong>.</p><p class="asset-index-analytics-method">Бројач је број непокретности у приказу једне последње прочитане пријаве профила. Именилац је број профила у активном избору, пре пагинације. Филтри изнад мењају и овај преглед. Година филтрира последњу доступну пријаву, а не историјски снимак регистра за ту годину.</p>${rows ? `<ol class="asset-index-ranking-list">${rows}</ol>` : `<p class="asset-index-analytics-empty">${ranking.populationCount ? 'Нема читљивих бројева за рангирање. Непознато није нула.' : 'Нема профила у активном избору. Промените филтере.'}</p>`}<details class="asset-index-analytics-limits"><summary>Како читати ранг и изворе</summary><p>Редослед је по броју непокретности, без процене вредности и без пондерисања удела. Једнаки бројеви деле ранг, а затим се ређају по имену. Године се не сабирају. Иста непокретност може бити наведена у више профила. Више ставки није доказ незаконитости. Увоз није попис регистра, а оригинали Агенције нису независно проверени.</p></details></section>`;
  }

  // profiles је цео филтрирани избор; page важи за картице, analytics.limit за ранг.
  function renderResults({ profiles = [], entities = [], categories = [], organizations = [], page = 0, pageSize = PAGE_SIZE, entityRoute, analytics = {} } = {}) {
    const byId = new Map(entities.map(e => [e.id, e]));
    const roleNames = new Map(categories.map(c => [c.id, c.label]));
    const orgNames = new Map(organizations.map(o => [o.id, o.name]));
    const pages = Math.max(1, Math.ceil(profiles.length / pageSize));
    const current = Math.min(Math.max(0, page), pages - 1);
    const cards = profiles.slice(current * pageSize, (current + 1) * pageSize).map(p => {
      const entity = byId.get(p.entityId), latest = entity?.registrySummary?.latestReport;
      const href = entity && typeof entityRoute === 'function' ? entityRoute(entity) : '';
      const officialId = /^\d+$/.test(String(p.officialId || '')) ? String(p.officialId) : '';
      const source = url(latest?.sourceUrl);
      const original = url(latest?.originalUrl);
      const name = href && /^#\//.test(href) ? `<a href="${esc(href)}">${esc(p.name)}</a>` : esc(p.name);
      const roles = (p.roleCategories || []).map(id => roleNames.get(id) || id).join(' · ');
      const offices = (p.orgIds || []).map(id => orgNames.get(id) || id).join(' · ');
      const fields = latest ? [['Непокретности',latest.propertyCount],['Објекти',latest.buildingsDisplay],['Земљиште',latest.landDisplay],['Возила',latest.vehiclesDisplay],['Годишњи приход по приказу',latest.annualIncomeDisplay]] : [];
      return `<article class="asset-index-card"><header><div><span>ПРОФИЛ РЕГИСТРА${officialId ? ' · ' + esc(officialId) : ''}</span><h3>${name}</h3></div><strong>${esc(latest ? date(latest.filedAt) : 'Нема прочитане пријаве')}</strong></header>${roles || offices ? `<p class="asset-index-context">${roles ? esc(roles) : 'Категорија функције није разврстана'}${offices ? '<br>' + esc(offices) : ''}</p>` : ''}${latest ? `<dl>${fields.map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(text(value))}</dd></div>`).join('')}</dl>` : '<p>Пријава није прочитана у учитаном запису. То није доказ да је нема.</p>'}<footer>${officialId ? `<a href="#/registar-imovine/person/${esc(officialId)}">Цео запис и пријаве <span aria-hidden="true">↗</span></a>` : ''}${source ? `<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">Извор пријаве <span aria-hidden="true">↗</span></a>` : ''}${original ? `<a href="${esc(original)}" target="_blank" rel="noopener noreferrer">Оригинал Агенције <span aria-hidden="true">↗</span></a>` : ''}<span>${Number.isFinite(p.reportCount) ? number(p.reportCount) + ' пријава у профилу' : 'Број пријава није издвојен'}</span></footer></article>`;
    }).join('');
    return `${renderAnalytics({ profiles, entities, entityRoute, limit: analytics.limit })}<div class="asset-index-result-head" role="status" aria-live="polite"><strong>${number(profiles.length)} профила у избору</strong><span>Страна ${current + 1} од ${pages}</span></div><div class="asset-index-cards">${cards || '<p>Нема профила за овај избор. Промените филтер или појам претраге.</p>'}</div><div class="asset-index-pagination"><button type="button" data-action="registry-asset-prev"${current === 0 ? ' disabled' : ''}>Претходна</button><span>Страна ${current + 1} / ${pages}</span><button type="button" data-action="registry-asset-next"${current + 1 >= pages ? ' disabled' : ''}>Следећа</button></div>`;
  }

  function render({ index, categories = [], filters = {}, filingTypeLabel = value => value, resultsHtml = '' } = {}) {
    if (!index || !Array.isArray(index.profiles)) return '<p role="status">Индекс пријава није доступан.</p>';
    const profiles = index.profiles;
    const organizations = index.organizations || [];
    organizationSearchIndex = organizations.map(option => ({ ...option, search: normalizeSearch(option.name) }));
    const options = (items, selected) => items.map(([value, label]) => `<option value="${esc(value)}"${selected === value ? ' selected' : ''}>${esc(label)}</option>`).join('');
    const categoryOptions = [['all','Све категорије'], ...categories.map(c => ['role:' + c.id,c.label]), ['unknown','Неразврстане функције']];
    const filingOptions = [['all','Све врсте пријава'], ...(index.filingTypes || []).map(type => [type,filingTypeLabel(type)]), ...(profiles.some(p => !p.filingTypes.length) ? [['unknown','Без сачуване врсте']] : [])];
    const buttons = (group, items, selected) => `<div class="asset-index-pills">${items.map(([value,label]) => `<button type="button" data-action="filter" data-group="${group}" data-value="${esc(value)}" aria-pressed="${selected === value}">${esc(label)}</button>`).join('')}</div>`;
    const selectedOrganization = organizations.find(option => String(option.id) === String(filters.organization));
    const organizationFilter = selectedOrganization ? String(selectedOrganization.id) : 'all';
    return `<section class="asset-index" aria-label="Пријављена имовина"><header class="asset-index-hero"><div><span class="asset-index-kicker">ЈАВНА ФУНКЦИЈА / ПРИЈАВЕ / ВРЕМЕ</span><h1>Имовина кроз време<span>.</span></h1><p>Претражи профиле, упореди пријаве и отвори изворне записе.</p><div class="asset-index-links"><a href="#/registar-imovine">Цео индекс извора <span aria-hidden="true">↗</span></a><a href="#/imovina/poredjenje">Пореди два профила <span aria-hidden="true">↗</span></a></div></div><aside><span>УЧИТАНИ УЗОРАК</span><strong>${number(profiles.length)}</strong><p>профила у учитаном узорку</p><small>Увоз траје. Ово није попис регистра.</small></aside></header><div class="asset-index-scope"><strong>Шта гледате</strong><p>Свака пријава је засебан снимак, а датум пријаве није нужно датум стицања. Пријављена имовина не означава незаконитост. Бројеви и површине су прикази извора, без процене вредности или порекла.</p></div><div class="asset-index-explore"><div class="asset-index-heading"><div><span class="asset-index-kicker">ПРОНАЂИ ПРОФИЛ</span><h2>Почни од имена или функције</h2></div><p>Сваки резултат води ка запису и извору.</p></div><div class="asset-index-controls"><label>Име, функција или број<input id="registry-asset-search" type="search" value="${esc(filters.query || '')}" placeholder="Претражи профиле" autocomplete="off"></label><label>Година последње пријаве<select id="registry-year">${options([['all','Све године'], ...(index.years || []).map(y => [y,y]), ...(profiles.some(p => !p.latestYear) ? [['unknown','Без датума пријаве']] : [])], filters.year || 'all')}</select></label><div class="asset-index-org-filter"><label for="registry-organization-search">Организација функције</label><div class="asset-index-org-combobox"><input id="registry-organization-search" type="search" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="registry-organization-options" aria-describedby="registry-organization-help" autocomplete="off" placeholder="Претражи ${number(organizations.length)} организација"><input id="registry-organization" type="hidden" value="${esc(organizationFilter)}"><div id="registry-organization-options" class="asset-index-org-options" role="listbox" aria-label="Резултати претраге организација" hidden></div></div><div class="asset-index-org-selection"><span id="registry-organization-selected" role="status" aria-live="polite">${selectedOrganization ? `Изабрано: ${esc(selectedOrganization.name)}` : 'Све организације'}</span><button id="registry-organization-clear" class="asset-index-org-clear" type="button"${selectedOrganization ? '' : ' hidden'}>Уклони филтер</button></div><p id="registry-organization-help" class="asset-index-org-help">Унесите најмање два слова. Избор задржава филтер организације.</p><p id="registry-organization-status" class="asset-index-org-status" role="status" aria-live="polite">Унесите најмање два слова за претрагу.</p></div></div><details class="asset-index-filter"${(filters.category && filters.category !== 'all') || (filters.filingType && filters.filingType !== 'all') ? ' open' : ''}><summary>Категорија функције и врста пријаве</summary><p>Категорија функције</p>${buttons('registryCategory',categoryOptions,filters.category || 'all')}<p>Врста пријаве</p>${buttons('registryFilingType',filingOptions,filters.filingType || 'all')}<small>Категорије су изведене из текста функције. Странка се не изводи из органа именовања. Врста пријаве је преузета из извора.</small></details><div id="registry-asset-results">${resultsHtml}</div></div><p class="asset-index-footnote">Учитани узорак обухвата профиле са сачуваним резимеом регистра у бази. Профили без прочитаних пријава доступни су у целом индексу извора. Иста непокретност може бити наведена у више профила. Оригинал Агенције није независно проверен.</p></section>`;
  }
  global.DOSIJE_ASSET_INDEX = Object.freeze({ PAGE_SIZE, render, renderResults, renderAnalytics });
  if (typeof module !== 'undefined' && module.exports) module.exports = global.DOSIJE_ASSET_INDEX;
})(typeof window !== 'undefined' ? window : globalThis);
