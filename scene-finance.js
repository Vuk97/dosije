(() => {
  'use strict';

  const labels = {
    AGREED_COMMITMENT: 'Уговорена обавеза',
    DISBURSEMENT_REPORTED: 'Пријављена исплата',
    REPAYMENT_CLAIMED: 'Пријављена отплата',
    UNKNOWN: 'Непознато'
  };
  const classes = {
    CONTRACT_TERM_REPORTED:'Извештај о уговореној обавези',
    COUNTERPARTY_STATEMENT_REPORTED_BY_CINS:'Изјава друге стране коју преноси ЦИНС',
    EVIDENCE_LIMIT:'Ограничење доступних доказа',
    PRIMARY_REGULATORY_APPROVAL:'Одлука регулатора о одобрењу',
    REGISTRY_DATA_REPORTED:'Пренети регистарски податак',
    TREASURY_DATA_REPORTED_BY_CINS:'Податак Управе за трезор који преноси ЦИНС'
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const sourceUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch {
      return null;
    }
  };
  const formatAmount = value => {
    const raw = String(value);
    if (!/^\d+(?:\.\d+)?$/.test(raw)) return raw;
    const [whole, fraction] = raw.split('.');
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (fraction ? ',' + fraction : '');
  };

  function render(assertions, names = {}, routes = {}) {
    const rows = Array.isArray(assertions) ? assertions : [];
    const indexes = new Map(rows.map((row, index) => [row.id, index]));
    // Reverse navigation uses only the existing exact componentOf field;
    // neither amounts nor counterparties can establish this relationship.
    const exactId = id => typeof id === 'string' && id.length > 0 && id.trim() === id && !/[\u0000-\u001f\u007f]/.test(id);
    const counts = new Map(), components = new Map();
    for (const row of rows) if (exactId(row.id)) counts.set(row.id, (counts.get(row.id) || 0) + 1);
    rows.forEach((row, index) => {
      if (!exactId(row.id) || !exactId(row.componentOf) || row.id === row.componentOf ||
          counts.get(row.id) !== 1 || counts.get(row.componentOf) !== 1) return;
      const parentRow = rows[indexes.get(row.componentOf)];
      if (parentRow.componentOf === row.id) return;
      if (!components.has(row.componentOf)) components.set(row.componentOf, []);
      components.get(row.componentOf).push(index);
    });
    const cards = rows.map((item, index) => {
      const nature = labels[item.amountNature] || labels.UNKNOWN;
      const source = item.source || {};
      const link = sourceUrl(source.url);
      const qualifier = ({ALMOST:'готово ', SLIGHTLY_ABOVE:'нешто више од ', APPROXIMATELY:'приближно '})[item.amountQualifier] || '';
      const amount = item.amount === null || item.amount === undefined
        ? 'Износ није утврђен'
        : `${escape(qualifier)}${escape(formatAmount(item.amount))} ${escape(item.currency || 'Валута није наведена')}`;
      const parent = indexes.get(item.componentOf);
      const component = item.componentOf
        ? parent === undefined ? '<p class="finance-component">Део другог записа који није у овом избору.</p>'
          : `<p class="finance-component">Део већег записа. <button type="button" data-finance-parent="${parent}">Прикажи надређену ставку</button></p>`
        : '';
      const childIndexes = components.get(item.id) || [];
      const childLinks = childIndexes.length
        ? `<p class="finance-components">Саставни записи у овом избору: ${childIndexes.map((target, i) =>
          `<button type="button" data-finance-component="${target}">Прикажи саставни запис${childIndexes.length > 1 ? ' ' + (i + 1) : ''}</button>`).join(' ')}</p>`
        : '';
      const classText = classes[item.claimClass] || 'Статус извора захтева проверу';
      const from = escape(names[item.from] || item.from || 'Пошиљалац није наведен');
      const to = escape(names[item.to] || item.to || 'Прималац није наведен');
      const amountNotice = item.amountNature === 'AGREED_COMMITMENT'
        ? '<p>Уговорена обавеза не потврђује извршену уплату.</p>'
        : item.amountNature === 'UNKNOWN'
          ? '<p>Доступни запис не утврђује новчани ток.</p>'
          : '<p>Ово је пријављени ток новца, са статусом наведеним у извору.</p>';
      return `<article class="finance-record" data-finance-record="${index}" tabindex="-1"><details class="finance-path">
        <summary><span class="finance-node">${from}</span><span class="finance-connection"><small>${escape(nature)}</small><strong>${amount}</strong><b aria-hidden="true">→</b></span><span class="finance-node">${to}</span><span class="finance-open">ДЕТАЉИ +</span></summary>
        <div class="finance-detail">
        ${[item.from,item.to].filter(id=>routes[id]).map(id=>`<p><a href="${escape(routes[id])}">Отвори досије: ${escape(names[id]||id)} →</a></p>`).join('')}
        ${item.percentage != null ? `<span class="finance-share">Удео: ${escape(item.percentage)}%</span>` : ''}
        <p class="finance-dates">Догађај: ${escape(item.eventDate || 'датум није утврђен')} · Период: ${escape(item.validity?.start || '?')} до ${escape(item.validity?.end || '?')}</p>
        <p class="finance-class">Статус записа: ${escape(classText)}</p>
        ${amountNotice}${component}${childLinks}
        <div class="finance-source">
          <p>${escape(source.title || 'Наслов извора није наведен')} · ${escape(source.publisher || 'Издавач није наведен')}</p>
          <p>Сажетак извора: ${escape(source.passage || 'Опис извора није сачуван.')}</p>
          <p>Објављено: ${escape(item.publishedAt || 'датум није наведен')}</p>
          <p>${escape(source.location || 'Место у извору није наведено')}</p>
          ${link ? `<a href="${escape(link)}" target="_blank" rel="noopener noreferrer">Отвори извор</a>` : '<p>Безбедан HTTPS линк није доступан.</p>'}
        </div></div></details></article>`;
    }).join('');
    return `<section class="finance-scene" aria-label="Новчани трагови">
      <header><span>НОВАЦ / УГОВОР / ДОКАЗ</span><h1>Прати новчани запис</h1>
      <p>Свака ставка се приказује засебно. Обавеза, пријављена исплата и непознат ток нису иста ствар.</p></header>
      <div class="finance-board">${cards || '<p>Нема новчаних записа за овај избор.</p>'}</div>
      <p class="finance-limit">Приказ не сабира уговор, његове компоненте и исплате. Повезаност записа не утврђује незаконитост.</p>
    </section>`;
  }

  if (typeof document !== 'undefined') document.addEventListener('click', event => {
    const button = event.target.closest('[data-finance-parent]') || event.target.closest('[data-finance-component]');
    if (!button) return;
    const target = button.dataset.financeParent ?? button.dataset.financeComponent;
    if (button.dataset.financeParent === undefined && !/^(0|[1-9][0-9]*)$/.test(target)) return;
    const parent = document.querySelector(`[data-finance-record="${target}"]`);
    if (parent) { parent.querySelector('details').open = true; parent.scrollIntoView({block:'center'}); parent.focus({preventScroll:true}); }
  });

  window.DOSIJE_FINANCE_SCENE = Object.freeze({ render });
})();
