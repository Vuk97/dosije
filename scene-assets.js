(function (global) {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '')
    ? `${value.slice(8, 10)}.${value.slice(5, 7)}.${value.slice(0, 4)}.` : 'Датум није наведен';
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(value));
  const text = value => value === null || value === undefined || String(value).trim() === ''
    ? 'Није издвојено' : String(value).replace(/mil\./g, 'милиона');
  const url = value => {
    try { const link = new URL(value); return link.protocol === 'https:' ? link.href : ''; }
    catch { return ''; }
  };
  const fields = [
    ['Непокретности', 'propertyCount'],
    ['Објекти', 'buildingsDisplay'],
    ['Земљиште', 'landDisplay'],
    ['Возила', 'vehiclesDisplay'],
    ['Годишњи приход по приказу извора', 'annualIncomeDisplay']
  ];
  const available = value => value !== null && value !== undefined && String(value).trim() !== '' && String(value).trim() !== '-';

  function render(profile) {
    const reports = Array.isArray(profile?.reports) ? profile.reports.filter(Boolean) : [];
    const dated = reports.filter(report => validDate(report.filedAt)).sort((a, b) =>
      b.filedAt.localeCompare(a.filedAt) || String(b.id ?? '').localeCompare(String(a.id ?? '')));
    const undated = reports.filter(report => !validDate(report.filedAt));
    const ordered = [...dated, ...undated];
    const officialId = String(profile?.officialId ?? profile?.id ?? '');
    const identity = /^\d+$/.test(officialId) ? `ID профила у извору ${escape(officialId)}` : 'ID профила у извору није наведен';
    const cards = ordered.map((report, index) => {
      const candidate = index < dated.length - 1 ? dated[index + 1] : null;
      const previous = candidate && candidate.filedAt < report.filedAt && dated.filter(item => item.filedAt === candidate.filedAt).length === 1 ? candidate : null;
      const changes = previous ? fields.filter(([, key]) => available(report[key]) && available(previous[key]) && String(report[key]).trim() !== String(previous[key]).trim()) : [];
      const values = fields.map(([label, key]) => `<div><dt>${escape(label)}</dt><dd>${escape(text(report[key]))}</dd></div>`).join('');
      const changesHtml = changes.length
        ? `<ul>${changes.map(([label, key]) => `<li>${escape(label)}: ${escape(text(previous[key]))} → ${escape(text(report[key]))}</li>`).join('')}</ul>`
        : '<p>Нема упоредивих различитих збирних приказа међу издвојеним пољима.</p>';
      const source = url(report.sourceUrl), original = url(report.originalUrl);
      const local = /^\d+$/.test(officialId) && /^\d+$/.test(String(report.id ?? ''))
        ? `<a href="#/registar-imovine/person/${escape(officialId)}/prijava/${escape(report.id)}">Детаљи пријаве у Досијеу</a>` : '';
      const links = [local, source && `<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">Приказ извора</a>`, original && `<a href="${escape(original)}" target="_blank" rel="noopener noreferrer">Оригинал Агенције</a>`].filter(Boolean).join('');
      return `<details class="asset-scene-card"${index === 0 ? ' open' : ''}><summary><span class="asset-scene-marker" aria-hidden="true"></span><span><small>${dated.length && report.filedAt === dated[0].filedAt ? 'НАЈНОВИЈИ ДАТУМ ПРЕУЗЕТЕ ПРИЈАВЕ' : 'ПРИЈАВА'}</small><strong>${date(report.filedAt)}</strong></span><span class="asset-scene-expand">Погледај пријаву</span></summary><div class="asset-scene-body"><dl>${values}</dl>${previous ? `<div class="asset-scene-changes"><h4>Разлика у приказу према пријави ${date(previous.filedAt)}</h4>${changesHtml}<p>Разлика у запису није сама по себи доказ стицања или отуђења.</p></div>` : ''}<details class="asset-question"><summary>Шта треба проверити о пореклу имовине?</summary><p>Да ли се пријављени приходи и други документовани извори средстава могу повезати са конкретним стицањем? За поређење су потребни датум и цена, кредити, други приходи и расположива средства. Број станова и плата сами не дају одговор.</p></details><nav aria-label="Извори пријаве">${links || '<span>Линк ка пријави није издвојен.</span>'}</nav></div></details>`;
    }).join('');
    return `<section class="asset-scene" aria-label="Преглед имовинских пријава"><header><span>ИМОВИНА / ПРИЈАВЕ / ВРЕМЕ</span><h3>Прати пријаве кроз време</h3><p>${escape(profile?.name || 'Профил из регистра')} · ${identity} · ${reports.length} преузетих пријава</p><p>Свака пријава је снимак у свом датуму. Износи и површине се не сабирају кроз пријаве.</p></header><div class="asset-scene-track">${cards || '<p>Пријаве нису издвојене из доступног записа. То не доказује да их нема.</p>'}</div><p class="asset-scene-note">Подаци су пренети из приказа извора. Оригинал Агенције није независно проверен. Пријава имовине не означава незаконитост.</p></section>`;
  }

  global.DOSIJE_ASSET_SCENE = Object.freeze({ render });
  if (typeof module !== 'undefined' && module.exports) module.exports = global.DOSIJE_ASSET_SCENE;
})(typeof window !== 'undefined' ? window : globalThis);
