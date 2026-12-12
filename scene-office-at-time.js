(function (global) {
  'use strict';

  function node(tag, value) {
    const result = document.createElement(tag);
    if (value !== undefined) result.textContent = value;
    return result;
  }

  function sourceLink(source) {
    try {
      const url = new URL(source?.url);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
      const a = node('a', source.title || url.hostname);
      a.href = url.href;
      a.rel = 'noopener noreferrer';
      return a;
    } catch {
      return null;
    }
  }

  function render(caseRecord, sourceById) {
    const dates = global.DosijeOfficeAtTimeData?.cases?.[caseRecord?.id];
    if (!dates?.length) return null;
    const graph = global.DOSIJE_DATA || {};
    const names = new Map((graph.entities || []).map(item => [item.id, item.name]));
    const sources = sourceById && typeof sourceById.get === 'function' ? sourceById :
      new Map((graph.sources || []).map(item => [item.id, item]));
    const section = node('section');
    section.className = 'office-at-time';
    section.append(node('h3', 'Ко је био на функцији?'));
    section.append(node('p', 'Функција и надлежност не доказују учешће у догађају, одговорност или кривицу.'));
    section.append(node('p', 'Поређење се заснива на уписаном периоду везе и датуму догађаја. Везе на нивоу целог предмета нису нужно везане за појединачни догађај. Доња и горња граница могу бити непознате.'));
    for (const event of dates) {
      const details = node('details');
      details.append(node('summary', 'Догађај ' + (event.index + 1) + ' · ' + (event.date || 'непознат датум')));
      if (event.scope === 'case') {
        details.append(node('p', 'Контекст учесника целог предмета, не утврђена надлежност за овај догађај.'));
      }
      const rows = event.rows.flatMap(row => {
        const links = row.sourceIds.map(id => sourceLink(sources.get(id))).filter(Boolean);
        if (!links.length) return [];
        const li = node('li');
        li.dataset.relationId = row.relationId;
        const status = row.status === 'within' ? 'датум је унутар забележеног периода' : 'није утврђено ко је тада био на функцији';
        li.append(node('strong', (names.get(row.personId) || row.personId) + ' · ' + row.role));
        li.append(node('p', (names.get(row.institutionId) || row.institutionId) + ' · ' + status + ' · од ' +
          (row.from || 'непознато') + ', до ' + (row.to || 'непознато')));
        li.append(node('span', 'Веза ' + row.relationId + ' · Извори: '));
        links.forEach((link, index) => {
          if (index) li.append(', ');
          li.append(link);
        });
        return [li];
      });
      if (rows.length) {
        const list = node('ul');
        list.append(...rows);
        details.append(list);
      } else {
        details.append(node('p', 'Нема довољно података у графу да се утврди функција на овај датум.'));
      }
      section.append(details);
    }
    return section;
  }
  global.DosijeOfficeAtTime = {render};
})(typeof window === 'undefined' ? globalThis : window);
