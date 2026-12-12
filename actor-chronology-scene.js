(() => {
  'use strict';
  const identity = /^[A-Za-z0-9][A-Za-z0-9_-]{0,179}$/;
  const monthKey = /^[0-9]{4}-(?:0[1-9]|1[0-2])$/;
  const dateKey = /^[0-9]{4}-(?:0[1-9]|1[0-2])(?:-[0-9]{2})?$/;
  const labels = Object.freeze({
    arrest: 'хапшење', detention: 'притвор', investigation: 'истрага',
    indictment: 'оптужница', verdict: 'пресуда', resignation: 'оставка',
    appointment: 'именовање', dismissal: 'смена', election: 'избори',
    procurement: 'набавка', contract: 'уговор', corruption: 'корупција',
    property: 'имовина', protest: 'протест', 'media-pressure': 'притисак на медије',
    money: 'износ', pardon: 'помиловање', flight: 'бекство или потерница',
  });
  const kindLabel = key => Object.hasOwn(labels, key) ? labels[key] : '';
  const monthName = new Intl.DateTimeFormat('sr-Cyrl-RS', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  const state = new WeakMap();

  function render(id) {
    if (typeof id !== 'string' || !identity.test(id)) return '';
    return `<section class="corpus-mentions actor-chronology" aria-label="Месечна хронологија медијских помена">
      <details data-actor-chronology="${id}" style="overflow-wrap:anywhere;min-width:0">
        <summary>У медијима по месецима</summary>
        <p>Број различитих URL адреса у делу извора који је обрађен за ово издање, не у свим медијима. Датуми чланака су датуми објаве.
        Ознаке су механички сигнали ниске поузданости: помен имена није доказ идентитета, радње или кривице.
        Документовани записи из јавне хронологије приказују се одвојено од броја чланака.</p>
        <div class="actor-chronology-content" aria-live="polite"></div>
      </details>
    </section>`;
  }

  function append(parent, tag, value) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    parent.append(node);
    return node;
  }

  function safeLink(value) {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  async function read(actor, name) {
    const response = await fetch(`actor-chronology/${actor}/${name}.json`, {credentials: 'same-origin'});
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Actor chronology request failed');
    return response.json();
  }

  function status(message, value) {
    message.textContent = value;
    message.hidden = !value;
  }

  function validMonth(item) {
    return item && typeof item.month === 'string' && monthKey.test(item.month)
      && Number.isSafeInteger(item.pages)
      && (item.pages > 0 && !Object.hasOwn(item, 'rows')
          || item.pages === 0 && item.articles === 0
            && Array.isArray(item.rows) && item.rows.length === item.records)
      && Number.isSafeInteger(item.articles) && item.articles >= 0
      && Number.isSafeInteger(item.records) && item.records >= 0;
  }

  async function openActor(panel) {
    const actor = panel.dataset.actorChronology;
    if (!identity.test(actor) || state.has(panel)) return;
    const area = panel.querySelector('.actor-chronology-content');
    state.set(panel, true);
    const message = area.querySelector('.actor-chronology-index-status') || append(area, 'p');
    message.className = 'actor-chronology-index-status';
    status(message, 'Учитавање месеци…');
    try {
      const index = await read(actor, 'index');
      if (!panel.isConnected) return;
      if (index === null) {
        status(message, 'Хронологија за овај профил није доступна у овом издању.');
        return;
      }
      if (index.version !== 1 || index.actor !== actor || !Array.isArray(index.months)
          || !index.months.every(validMonth)) throw new Error('Invalid actor chronology');
      const months = index.months;
      if (!months.length) {
        status(message, 'У овом извозу нема месеци са проверљивом везом до извора.');
        return;
      }
      status(message, '');
      for (const item of months) {
        const detail = append(area, 'details');
        append(detail, 'summary', `${monthName.format(new Date(item.month + '-01T00:00:00Z'))} · чланци: ${item.articles} · јавни записи: ${item.records}`);
        const tags = Object.entries(item.kinds || {}).filter(([kind, n]) => kindLabel(kind) && Number.isSafeInteger(n) && n > 0)
          .map(([kind, n]) => `${kindLabel(kind)}: ${n}`);
        if (tags.length) append(detail, 'p', 'Ознаке садржаја чланака (ниска поузданост): ' + tags.join(' · '));
        const note = append(detail, 'p');
        note.setAttribute('role', 'status');
        const list = append(detail, 'ul');
        const more = append(detail, 'button', 'Учитај још наслова');
        more.type = 'button';
        more.hidden = true;
        const rowState = {actor, item, loaded: 0, busy: false, note, list, more};
        more.addEventListener('click', () => nextPage(detail, rowState));
        detail.addEventListener('toggle', () => {
          if (!detail.open || rowState.loaded) return;
          if (item.pages === 0) {
            showRows(rowState, item.rows);
            rowState.loaded = 1;
          } else {
            nextPage(detail, rowState);
          }
        });
      }
    } catch {
      if (panel.isConnected) {
        state.delete(panel);
        status(message, 'Хронологија није учитана. Затворите и поново отворите приказ да покушате поново.');
      }
    }
  }

  function showRows(lane, rows) {
    for (const item of rows) {
      if (!item || typeof item.title !== 'string' || typeof item.source !== 'string'
          || typeof item.date !== 'string' || !dateKey.test(item.date)
          || item.date.slice(0, 7) !== lane.item.month || !Array.isArray(item.kinds)) continue;
      const url = safeLink(item.url);
      if (!url) continue;
      const row = append(lane.list, 'li');
      const source = append(row, 'a', item.title);
      source.href = url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      const kinds = item.kinds.map(kindLabel).filter(Boolean);
      const isRecord = item.kinds.includes('public-record');
      const prefix = isRecord ? 'Запис у хронологији' : 'Објављено';
      append(row, 'p', `${prefix}: ${item.date} · ${item.source}`);
      if (kinds.length) append(row, 'p', (isRecord ? 'Ознаке јавне хронологије (контекст, не доказ): ' :
        'Ознаке садржаја чланка (ниска поузданост): ') + kinds.join(', '));
    }
  }

  async function nextPage(detail, lane) {
    if (lane.busy || lane.loaded >= lane.item.pages) return;
    lane.busy = true;
    lane.more.disabled = true;
    status(lane.note, 'Учитавање наслова…');
    try {
      const page = await read(lane.actor, lane.item.month + '-' + (lane.loaded + 1));
      if (!detail.isConnected) return;
      if (page?.month !== lane.item.month || !Array.isArray(page.rows)) throw new Error('Invalid month');
      showRows(lane, page.rows);
      lane.loaded += 1;
      lane.more.hidden = lane.loaded >= lane.item.pages;
      status(lane.note, lane.list.children.length ? '' : 'Нема доступних наслова у овом делу извоза.');
    } catch {
      if (detail.isConnected) {
        lane.more.hidden = false;
        status(lane.note, 'Наслови нису учитани. Покушајте поново.');
      }
    } finally {
      lane.busy = false;
      lane.more.disabled = false;
    }
  }

  document.addEventListener('toggle', ({target}) => {
    if (target.open && target.matches('details[data-actor-chronology]')) openActor(target);
  }, true);
  window.DOSIJE_ACTOR_CHRONOLOGY = Object.freeze({render});
})();
