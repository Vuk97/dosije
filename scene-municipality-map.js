(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const styleText = `.municipality-geo-layers,.municipality-geo-kinds{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:.4rem;margin:0 0 .6rem}.municipality-geo-layers button,.municipality-geo-kinds button{padding:.35rem .75rem;border:1px solid #9fb4a3;border-radius:999px;background:#fff;color:#203b34;font:inherit;font-size:.85rem;cursor:pointer}.municipality-geo-layers button{font-weight:700}.municipality-geo-layers button[aria-pressed=true],.municipality-geo-kinds button[aria-pressed=true]{background:#173d30;border-color:#173d30;color:#fff}.municipality-geo-kinds button{font-size:.78rem;padding:.25rem .6rem}.municipality-media{margin:1rem 0;padding:1rem;background:#fff;border:1px solid #c8d4c6}.municipality-media ol{list-style:none;margin:.6rem 0 0;padding:0}.municipality-media li{padding:.7rem 0;border-top:1px solid #e1e8de}.municipality-media li p{margin:0 0 .3rem;font-size:.95rem;line-height:1.55}.municipality-media small{color:#5d6f66}.municipality-media a{text-decoration:underline}.municipality-kind{display:inline-block;padding:0 .35rem;border-radius:3px;background:#e6efe2;color:#2b4a3c}.municipality-media-note{margin-top:.6rem;font-size:.82rem;color:#5d6f66}.municipality-explorer{margin:1.5rem 0;padding:clamp(1rem,3vw,2rem);background:#eef2e8;border:1px solid #abbcac;color:#203b34}.municipality-explorer h2{margin:.3rem 0;font-size:clamp(1.4rem,2.5vw,2rem)}.municipality-explorer>p{max-width:78ch;line-height:1.55}.municipality-controls{display:grid;grid-template-columns:minmax(13rem,1fr) minmax(13rem,1fr) auto auto;gap:.65rem;align-items:end;margin:1rem 0}.municipality-controls label{display:grid;gap:.3rem;font-weight:700;font-size:.82rem}.municipality-controls select,.municipality-controls input,.municipality-controls button{min-height:2.7rem;padding:.55rem .7rem;border:1px solid #688778;border-radius:.35rem;background:#fff;color:#173d30;font:inherit}.municipality-controls button{cursor:pointer;background:#284d3e;color:white;font-weight:700}.municipality-results{display:grid;gap:.8rem}.municipality-results-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}.municipality-records{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}.municipality-record{padding:.85rem;background:#fff;border-left:3px solid #bd8c44;overflow-wrap:anywhere;break-inside:avoid}.municipality-record h3{margin:0 0 .4rem;font-size:1rem}.municipality-record p{margin:.25rem 0;font-size:.86rem;line-height:1.45}.municipality-record small{display:block;margin-top:.5rem;color:#4e6259;line-height:1.45}.municipality-record a{color:#164e3b;text-decoration:underline}.municipality-pages{display:flex;align-items:center;gap:.6rem;margin:.7rem 0}.municipality-pages button{min-height:2.4rem;padding:.4rem .65rem;border:1px solid #688778;background:#284d3e;color:#fff;font:inherit}.municipality-pages button:disabled{opacity:.5}.municipality-note summary{cursor:pointer}.municipality-note[open] summary{margin-bottom:.4rem}.municipality-note{padding:.85rem 1rem;background:#fff8e8;border:1px solid #ddc99a;line-height:1.5}.municipality-report-title{display:none}.municipality-explorer :focus-visible{outline:3px solid #bd7624;outline-offset:2px}.municipality-geo{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(15rem,1fr);gap:1.2rem;align-items:start;margin:1.2rem 0 1.4rem;padding:1rem;background:#fff;border:1px solid #c9d6c8}.municipality-geo svg{width:100%;height:auto;max-height:78vh;display:block}.municipality-geo path{stroke:#f7faf4;stroke-width:.6;cursor:pointer;transition:opacity .15s}.municipality-geo path:hover,.municipality-geo path:focus-visible{stroke:#173d30;stroke-width:1.6;outline:none}.municipality-geo path.is-selected{stroke:#bd7624;stroke-width:2.4}.municipality-geo .geo-dim path:not(.is-selected){opacity:.55}.municipality-geo-side h3{margin:.1rem 0 .5rem;font-size:1.05rem}.municipality-geo-side ol{margin:0;padding:0;list-style:none;display:grid;gap:.25rem}.municipality-geo-side li button{width:100%;display:flex;justify-content:space-between;gap:.6rem;padding:.42rem .55rem;border:1px solid #d4dfd2;border-radius:.3rem;background:#f6f9f3;color:#173d30;font:inherit;font-size:.9rem;cursor:pointer;text-align:left}.municipality-geo-side li button:hover,.municipality-geo-side li button[aria-pressed=true]{background:#284d3e;color:#fff;border-color:#284d3e}.municipality-geo-legend{display:flex;flex-wrap:wrap;align-items:center;gap:.35rem;margin:.7rem 0 .2rem;font-size:.78rem;color:#4e6259}.municipality-geo-legend i{display:inline-block;width:1.4rem;height:.7rem;border-radius:2px}.municipality-geo-extra{margin-top:.8rem;font-size:.82rem;line-height:1.45;color:#4e6259}.municipality-geo-extra button{margin:.15rem .2rem 0 0;padding:.18rem .45rem;border:1px solid #c9d6c8;border-radius:1rem;background:#f6f9f3;font:inherit;font-size:.78rem;color:#173d30;cursor:pointer}.municipality-geo-credit{grid-column:1/-1;margin:0;font-size:.72rem;color:#6a7b72}.municipality-geo-selected button{margin-left:.3rem;padding:.15rem .5rem;border:1px solid #bd8c44;border-radius:.25rem;background:#fff;color:#7a4b12;font:inherit;font-size:.82rem;cursor:pointer}.municipality-geo-selected{margin:0 0 .8rem;padding:.7rem .8rem;background:#fff8e8;border:1px solid #ddc99a;border-radius:.3rem;font-size:.9rem;line-height:1.45}@media(max-width:900px){.municipality-geo{grid-template-columns:1fr}}@media(max-width:740px){.municipality-controls{grid-template-columns:1fr 1fr}.municipality-controls label:first-child{grid-column:1/-1}.municipality-records{grid-template-columns:1fr}}@media print{body *{visibility:hidden!important}.municipality-explorer,.municipality-explorer *{visibility:visible!important}.municipality-explorer{position:absolute;inset:0;margin:0;padding:0;border:0;background:white;color:black}.municipality-explorer .municipality-controls,.municipality-explorer .municipality-pages,.municipality-explorer .screen-only{display:none!important}.municipality-report-title{display:block}.municipality-records{grid-template-columns:1fr 1fr}.municipality-record{border:1px solid #888;color:black}.municipality-record a{color:black;text-decoration:none}.municipality-explorer .municipality-note{background:white;border:1px solid #777}}`;
  if (typeof document !== 'undefined' && !document.getElementById('municipality-explorer-style')) {
    const style = document.createElement('style');
    style.id = 'municipality-explorer-style'; style.textContent = styleText; document.head.append(style);
  }

  function externalSource(source) {
    try {
      const url = new URL(source.url);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return '';
      return `<a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">${escape(source.title || source.publisher || 'Извор')} ↗</a>`;
    } catch { return ''; }
  }

  const codebookCache = new Map(), modelCache = new WeakMap();
  let geoPending = null;
  let mediaPending = null;
  function loadMedia(url) {
    if (window.DOSIJE_MEDIA_GEO) return Promise.resolve(window.DOSIJE_MEDIA_GEO);
    if (!mediaPending) {
      mediaPending = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = url; script.async = true;
        script.onload = () => resolve(window.DOSIJE_MEDIA_GEO || null);
        script.onerror = () => { mediaPending = null; resolve(null); };
        document.head.append(script);
      });
    }
    return mediaPending;
  }
  const KIND_LABELS = { election: 'избори', money: 'новац', protest: 'протест', property: 'имовина', corruption: 'корупција', verdict: 'пресуда', arrest: 'хапшење', indictment: 'оптужница', investigation: 'истрага', resignation: 'оставка', appointment: 'именовање', pardon: 'помиловање', procurement: 'набавке', detention: 'притвор', dismissal: 'разрешење', flight: 'бекство', 'media-pressure': 'притисак на медије' };
  function loadGeo(url) {
    if (window.DOSIJE_MUNICIPALITY_GEO) return Promise.resolve(window.DOSIJE_MUNICIPALITY_GEO);
    if (!geoPending) {
      geoPending = new Promise(resolve => {
        const script = document.createElement('script');
        script.src = url; script.async = true;
        script.onload = () => resolve(window.DOSIJE_MUNICIPALITY_GEO || null);
        script.onerror = () => { geoPending = null; resolve(null); };
        document.head.append(script);
      });
    }
    return geoPending;
  }
  const GEO_COLORS = ['#e4ece0', '#bcd3b7', '#8fb48a', '#5f8f63', '#346b48', '#173d30'];
  function geoBuckets(values) {
    const sorted = values.filter(v => v > 0).sort((a, b) => a - b);
    if (!sorted.length) return [];
    const q = f => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))];
    return [...new Set([q(.2), q(.4), q(.6), q(.8)])];
  }
  function geoColor(value, cuts) {
    if (!value) return GEO_COLORS[0];
    let index = 1;
    for (const cut of cuts) if (value > cut) index++;
    return GEO_COLORS[Math.min(index, GEO_COLORS.length - 1)];
  }
  function loadPlaces(url) {
    if (!codebookCache.has(url)) {
      const pending = fetch(url).then(response => {
        if (!response.ok) throw new Error(`Шифарник општина није доступан (${response.status}).`);
        return response.text();
      }).then(csv => window.DOSIJE_MUNICIPALITY_MAP.parseCodebook(csv));
      codebookCache.set(url, pending);
      pending.catch(() => { if (codebookCache.get(url) === pending) codebookCache.delete(url); });
    }
    return codebookCache.get(url);
  }
  function buildModel(relations, places) {
    let byLength = modelCache.get(relations);
    if (!byLength) { byLength = new Map(); modelCache.set(relations, byLength); }
    if (!byLength.has(relations.length)) byLength.set(relations.length, window.DOSIJE_MUNICIPALITY_MAP.build(relations, places));
    return byLength.get(relations.length);
  }

  async function mount(root, data, options = {}) {
    if (!root || !Array.isArray(data?.relations) || !Array.isArray(data?.sources) || !window.DOSIJE_MUNICIPALITY_MAP) throw new TypeError('Потребни су елемент, везе, извори и модул за општинске трагове.');
    const [places, geo, media] = await Promise.all([loadPlaces(options.codebookUrl || 'assets/municipality-codebook.csv'), loadGeo(options.geoUrl || 'municipality-geo-data.js'), loadMedia(options.mediaUrl || 'media-geo-data.js')]);
    const model = buildModel(data.relations, places);
    const sources = new Map(data.sources.map(source => [source.id, source]));
    const people = new Map((data.entities || []).filter(entity => entity.type === 'person').map(entity => [entity.id, entity]));
    const names = [...new Map(places.map(place => [place.name, place])).values()].sort((a,b) => a.name.localeCompare(b.name, 'sr'));
    const pageSize = 24, maxPrintRows = 2000;
    const normalizeName = window.DOSIJE_MUNICIPALITY_MAP.normalize;
    const geoByKey = new Map((geo?.features || []).map(feature => [feature.key, feature]));
    const areaOf = name => { const key = normalizeName(name || ''); const target = geo?.aliases?.[key] || key; return geoByKey.has(target) ? target : ''; };
    const titleCase = name => String(name || '').toLocaleLowerCase('sr-RS').replace(/(^|[\s(-])(\S)/g, (m, sep, ch) => sep + ch.toLocaleUpperCase('sr-RS'));
    const areaName = key => geo?.display?.[key] || titleCase(names.find(place => normalizeName(place.name) === key)?.name || key);
    let area = '', layer = 'registry', mediaKind = '';
    let municipality = '', query = '', pages = { candidates: 0, ambiguous: 0, unmatched: 0 }, printing = false, disposed = false;

    function visible(list) {
      const needle = window.DOSIJE_MUNICIPALITY_MAP.normalize(query);
      return list.filter(item => (!area || (item.municipality ? areaOf(item.municipality.name) === area : item.municipalities?.some(name => areaOf(name) === area))) && (!municipality || item.municipality?.name === municipality || item.municipalities?.includes(municipality)) && (!needle || window.DOSIJE_MUNICIPALITY_MAP.normalize(`${item.relation.fromName} ${item.relation.toName} ${item.relation.label}`).includes(needle)));
    }
    function relationCard(item, ambiguous = false, unmatched = false) {
      const relation = item.relation;
      const actorName = escape(relation.fromName || 'Име није наведено');
      const actorLink = people.has(relation.from) && /^[\w-]+$/.test(relation.from || '') ? `<a href="#/osoba/${escape(relation.from)}">${actorName}</a>` : actorName;
      const links = (relation.sourceIds || []).map(id => sources.get(id)).filter(Boolean).map(externalSource).filter(Boolean).join(' · ');
      const period = escape(relation.period || 'период није наведен');
      const sourceDate = relation.asOf ? `Запис преузет ${escape(relation.asOf)}.` : 'Датум преузимања није наведен.';
      const nameMatch = ambiguous
        ? `Неодлучиво поклапање са називима: ${item.municipalities.map(escape).join(', ')}.`
        : unmatched ? 'Назив установе нема препознатљив маркер места са довољним контекстом.'
          : `Назив установе садржи место „${escape(item.municipality.name)}“. То је траг из назива, не потврђена адреса седишта.`;
      return `<article class="municipality-record"><h3>${actorLink}</h3><p><strong>${escape(relation.label || 'Функција из регистра')}</strong></p><p>Установа: ${escape(relation.toName || 'није наведена')}</p><p>Период у извору: ${period}. Отворен крај не потврђује да функција и даље траје.</p><small>${nameMatch} ${sourceDate} ${links || 'У овој вези није доступан кликљив извор.'}${relation.evidenceLocator ? ` · ${escape(relation.evidenceLocator)}` : ''}</small></article>`;
    }
    function section(key, title, list, label, ambiguous = false, unmatched = false) {
      const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      pages[key] = Math.min(pages[key], totalPages - 1);
      const items = printing ? list : list.slice(pages[key] * pageSize, (pages[key] + 1) * pageSize);
      return `<section class="municipality-results"><div class="municipality-results-head"><h3>${title}</h3><span>${list.length.toLocaleString('sr-RS')} ${label}</span></div>${items.length ? `<div class="municipality-records">${items.map(item => relationCard(item, ambiguous, unmatched)).join('')}</div>${!printing ? `<div class="municipality-pages"><button type="button" data-list="${key}" data-step="-1" ${pages[key] === 0 ? 'disabled' : ''}>Претходна</button><span>Страна ${pages[key] + 1} / ${totalPages}</span><button type="button" data-list="${key}" data-step="1" ${pages[key] >= totalPages - 1 ? 'disabled' : ''}>Следећа</button></div>` : ''}` : '<p>Нема записа у овом избору.</p>'}</section>`;
    }
    function mapSection() {
      if (!geo || !geoByKey.size || printing) return '';
      const needle = normalizeName(query);
      const counts = new Map(), outside = new Map();
      const mediaLayer = layer === 'media' && media;
      if (mediaLayer) {
        for (const [key, entry] of Object.entries(media.areas || {})) {
          const n = mediaKind ? (entry.kinds?.[mediaKind] || 0) : entry.n;
          if (n && geoByKey.has(key)) counts.set(key, n);
        }
      } else {
        for (const item of model.candidates) {
          if (needle && !normalizeName(`${item.relation.fromName} ${item.relation.toName} ${item.relation.label}`).includes(needle)) continue;
          const key = areaOf(item.municipality.name);
          if (key) counts.set(key, (counts.get(key) || 0) + 1);
          else outside.set(item.municipality.name, (outside.get(item.municipality.name) || 0) + 1);
        }
      }
      const unit = mediaLayer ? 'реченица' : 'трагова';
      const cuts = geoBuckets([...counts.values()]);
      const total = [...counts.values()].reduce((a, b) => a + b, 0);
      const fmt = n => n.toLocaleString('sr-RS');
      const paths = geo.features.map(feature => {
        const count = counts.get(feature.key) || 0, label = areaName(feature.key);
        return `<path d="${feature.d}" fill="${geoColor(count, cuts)}" data-area="${escape(feature.key)}" class="${feature.key === area ? 'is-selected' : ''}" tabindex="0" role="button" aria-pressed="${feature.key === area}" aria-label="${escape(label)}: ${fmt(count)} ${unit}"><title>${escape(label)}: ${fmt(count)} ${unit}</title></path>`;
      }).join('');
      const selected = area ? geoByKey.get(area) : null;
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || areaName(a[0]).localeCompare(areaName(b[0]), 'sr')).slice(0, 12);
      const legend = [`<i style="background:${GEO_COLORS[0]}"></i><span>0</span>`]
        .concat(cuts.map((cut, k) => `<i style="background:${GEO_COLORS[k + 1]}"></i><span>${(k ? cuts[k - 1] + 1 : 1) === cut ? fmt(cut) : `${fmt(k ? cuts[k - 1] + 1 : 1)}–${fmt(cut)}`}</span>`))
        .concat(cuts.length ? [`<i style="background:${GEO_COLORS[cuts.length + 1]}"></i><span>више од ${fmt(cuts[cuts.length - 1])}</span>`] : []).join('');
      const extra = [...outside.entries()].sort((a, b) => b[1] - a[1]);
      const layers = media ? `<div class="municipality-geo-layers" role="group" aria-label="Шта мапа приказује"><button type="button" data-layer="registry" aria-pressed="${!mediaLayer}">Функције у регистру</button><button type="button" data-layer="media" aria-pressed="${Boolean(mediaLayer)}">Догађаји у медијима</button></div>` : '';
      const kindTotals = new Map();
      if (mediaLayer) for (const entry of Object.values(media.areas || {})) for (const [kind, n] of Object.entries(entry.kinds || {})) kindTotals.set(kind, (kindTotals.get(kind) || 0) + n);
      const kinds = mediaLayer ? `<div class="municipality-geo-kinds" role="group" aria-label="Врста догађаја"><button type="button" data-kind="" aria-pressed="${!mediaKind}">Све врсте</button>${[...kindTotals.entries()].sort((a, b) => b[1] - a[1]).map(([kind]) => `<button type="button" data-kind="${escape(kind)}" aria-pressed="${kind === mediaKind}">${escape(KIND_LABELS[kind] || kind)}</button>`).join('')}</div>` : '';
      const intro = mediaLayer
        ? `Кликни општину да видиш реченице из чланака које је помињу. Боја је број реченица, не мера одговорности. Реченица помиње место, а то не значи да се догађај десио ту.`
        : 'Кликни општину на мапи или на списку да сузиш записе испод. Боја је број трагова, не мера одговорности.';
      const selectedText = mediaLayer
        ? `${fmt(counts.get(area) || 0)} реченица из чланака помиње ово место${mediaKind ? ` (${escape(KIND_LABELS[mediaKind] || mediaKind)})` : ''}.`
        : `${fmt(counts.get(area) || 0)} трагова у називима установа.`;
      const credit = mediaLayer
        ? `${escape(geo.attribution)} Реченице су механички издвојене из корпуса чланака (${fmt(media.events)} реченица о догађајима, ${fmt(media.matched)} помиње неко место). Име места у реченици може бити и презиме или назив установе.`
        : `${escape(geo.attribution)} Општина на мапи је место из назива установе, не потврђено седиште.`;
      return `<section class="municipality-geo${mediaLayer ? ' is-media' : ''}" aria-label="Мапа по општинама">${layers}${kinds}<div><svg viewBox="${geo.viewBox}" role="group" aria-label="Мапа Србије по општинама. Боја показује број ${unit}." class="${area ? 'geo-dim' : ''}">${paths}${selected ? `<circle cx="${selected.cx}" cy="${selected.cy}" r="4" fill="#bd7624" stroke="#fff" stroke-width="1.5" pointer-events="none"></circle>` : ''}</svg><div class="municipality-geo-legend"><strong>${mediaLayer ? 'Реченица' : 'Трагова'} по општини:</strong>${legend}</div></div><div class="municipality-geo-side">${selected ? `<div class="municipality-geo-selected"><strong>${escape(areaName(area))}</strong>: ${selectedText}${geo.aliases && Object.values(geo.aliases).includes(area) ? ' Обухвата и градске општине.' : ''} <button type="button" data-area-clear>Поништи избор</button></div>` : `<p class="municipality-geo-selected">${intro}</p>`}<h3>Највише ${unit}${needle && !mediaLayer ? ' за ову претрагу' : ''}</h3><ol>${top.map(([key, count]) => `<li><button type="button" data-area="${escape(key)}" aria-pressed="${key === area}"><span>${escape(areaName(key))}</span><strong>${fmt(count)}</strong></button></li>`).join('') || `<li>Нема ${unit} у овом избору.</li>`}</ol><p class="municipality-geo-extra">На мапи: ${fmt(total)} ${unit}.${extra.length ? ` Без обриса на овој мапи (${fmt(extra.reduce((a, [, n]) => a + n, 0))}):<br>${extra.slice(0, 40).map(([name, n]) => `<button type="button" data-place="${escape(name)}">${escape(titleCase(name))} · ${fmt(n)}</button>`).join('')}` : ''}</p></div><p class="municipality-geo-credit">${credit}</p></section>${mediaLayer && area ? mediaList() : ''}`;
    }
    function mediaList() {
      const entry = media?.areas?.[area];
      const items = (entry?.items || []).filter(item => !mediaKind || item[1].includes(mediaKind));
      const total = mediaKind ? entry?.kinds?.[mediaKind] : entry?.n;
      const available = Number.isInteger(total) && total > 0;
      const shown = `${items.length} приказаних${available ? ` од ${total.toLocaleString('sr-RS')} у задржаном индексу` : ''}`;
      const empty = available ? `У задржаном индексу има реченица${mediaKind ? ' ове врсте' : ''}, али ниједна није у приказу најновијих реченица за изабрано место.` : `У задржаном индексу нема реченица${mediaKind ? ' ове врсте' : ''} за изабрано место.`;
      const outlet = id => String(id || '').replace(/-(newsroom|newspaper|magazine|portal)$/, '').replace(/-/g, ' ');
      const safeUrl = url => /^https?:\/\//.test(url || '') ? url : '';
      return `<section class="municipality-media" aria-label="Реченице из чланака"><div class="municipality-results-head"><h3>Шта чланци кажу: ${escape(areaName(area))}</h3><span>${shown}</span></div>${items.length ? `<ol>${items.map(([date, kinds, sentence, title, url, source]) => `<li><p>${sentence ? escape(sentence) : `<em>${escape(title || 'Чланак')}</em>`}</p><small>${escape(date || 'датум није наведен')} · ${kinds.map(kind => `<span class="municipality-kind">${escape(KIND_LABELS[kind] || kind)}</span>`).join(' ')} · ${safeUrl(url) ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(outlet(source))} ↗</a>` : escape(outlet(source))}</small></li>`).join('')}</ol>` : `<p>${empty}</p>`}<p class="municipality-media-note">У приказу је највише 40 најновијих реченица по месту, пре филтрирања по врсти. Реченица је траг за отварање чланка. Помен места или имена не потврђује догађај, идентитет ни одговорност. Датум је датум објаве.</p></section>`;
    }
    function render() {
      if (disposed) return;
      const candidates = visible(model.candidates);
      const uncertain = visible(model.ambiguous);
      const unmatched = visible(model.unmatched);
      const printCount = candidates.length + uncertain.length + unmatched.length;
      const canPrint = Boolean(municipality || area || query) && printCount <= maxPrintRows;
      const reportDate = new Date().toLocaleDateString('sr-RS');
      root.innerHTML = `<section class="municipality-explorer" aria-label="Општински трагови у функцијама регистра"><span>ПРОСТОРНИ ТРАГОВИ · РЕГИСТАР ФУНКЦИЈА</span><h2>Која се места помињу у називима установа?</h2><p>Ово је претрага трагова у већ учитаним регистарским функцијама. Место је издвојено само када се његов назив из шифарника јавних набавки јединствено појави у називу установе и има јасан контекст локације. То не доказује општину седишта, локалну надлежност, пребивалиште особе ни активан мандат.</p><form class="municipality-controls"><label>Општина или град из шифарника<select name="municipality"><option value="">Сва места</option>${names.map(place => `<option value="${escape(place.name)}" ${place.name === municipality ? 'selected' : ''}>${escape(place.name)}${place.ambiguousCodebookName ? ' · двосмислено у шифарнику' : ''}</option>`).join('')}</select></label><label>Потражи особу, установу или функцију<input name="query" value="${escape(query)}" autocomplete="off" placeholder="На пример: име или назив установе"></label><button type="submit">Претражи</button><button type="button" data-print ${canPrint ? '' : 'disabled'}>Штампај / сачувај PDF</button></form><div class="municipality-report-title"><h1>Општински трагови у називима установа</h1><p>Датум извештаја: ${reportDate}. ${municipality ? `Избор: ${escape(municipality)}.` : area ? `Избор на мапи: ${escape(areaName(area))}.` : 'Избор: сва места из шифарника.'} Претрага имена: ${escape(query || 'нема')}. Поклапања назива установе: ${candidates.length.toLocaleString('sr-RS')} кандидата, ${uncertain.length.toLocaleString('sr-RS')} двосмислених и ${unmatched.length.toLocaleString('sr-RS')} записа без маркера места. Штампани извештај обухвата све ове резултате, не само видљиву страну. Обухват: регистарске функције учитане у Досијеу.</p></div>${mapSection()}<details class="municipality-note" ${printing ? 'open' : ''}><summary><strong>Како читати резултат.</strong> Поклапање је траг у називу установе, не потврда општине.</summary> Записи потичу из огледала регистра, везани су за своје локалне изворне записе и нису независно проверени у Агенцији. Шифарник је из скупа отворених података Канцеларије за јавне набавке, објављен као СОДЛ. Скуп је назван „2015“ и служи овде само као речник ознака. Два истоимена уноса остају двосмислена. Поклапање је траг у називу, не потврда општине.</details><div class="screen-only"><p>Поклапање назива не значи да смо особу спојили са општином. Записи без маркера места и вишеструка поклапања одвојено су приказани. Имена остају засебна по ID-у.${printCount > maxPrintRows ? ` Изабрано ${printCount.toLocaleString('sr-RS')} записа. Сузи избор до ${maxPrintRows.toLocaleString('sr-RS')} или мање да бисте штампали.` : !canPrint ? ' Изабери општину или име да би штампани извештај имао јасан обухват.' : ''}</p></div>${section('candidates', 'Место са јасним контекстом у називу', candidates, 'могућих трагова')}${uncertain.length ? section('ambiguous', 'Више могућих маркера, није разврстано', uncertain, 'двосмислених записа', true) : ''}${unmatched.length ? section('unmatched', 'Нема маркера места са довољним контекстом', unmatched, 'записа без маркера', false, true) : ''}<footer class="screen-only"><p>Извор шифарника: <a href="https://data.gov.rs/sr/datasets/shifarnitsi/" target="_blank" rel="noopener noreferrer">Портал отворених података, Шифарници ↗</a>. Извор функције и период приказани су на свакој картици.</p><p><a href="https://imovina-funkcionera.online/mapa" target="_blank" rel="noopener noreferrer">Спољна мапа и општински извештаји са изворном методологијом ↗</a></p></footer></section>`;
    }
    function submit(event) {
      if (!event.target.matches('.municipality-controls')) return;
      event.preventDefault(); municipality = event.target.elements.municipality.value; if (municipality) area = ''; query = event.target.elements.query.value.trim(); pages = { candidates: 0, ambiguous: 0, unmatched: 0 }; render();
    }
    function click(event) {
      if (event.target.closest('[data-print]') && !event.target.closest('[data-print]').disabled) { printing = true; render(); window.print(); return; }
      const layerTarget = event.target.closest('[data-layer]');
      if (layerTarget) { layer = layerTarget.dataset.layer === 'media' ? 'media' : 'registry'; mediaKind = ''; render(); root.querySelector(`[data-layer="${layer}"]`)?.focus?.({ preventScroll: true }); return; }
      const kindTarget = event.target.closest('[data-kind]');
      if (kindTarget) { mediaKind = kindTarget.dataset.kind || ''; render(); root.querySelector(`[data-kind="${CSS.escape(mediaKind)}"]`)?.focus?.({ preventScroll: true }); return; }
      const areaTarget = event.target.closest('[data-area]');
      if (areaTarget && geoByKey.has(areaTarget.dataset.area)) { area = area === areaTarget.dataset.area ? '' : areaTarget.dataset.area; municipality = ''; pages = { candidates: 0, ambiguous: 0, unmatched: 0 }; const focusKey = area; render(); root.querySelector(`.municipality-geo-side [data-area="${CSS.escape(focusKey)}"], .municipality-geo [data-area-clear]`)?.focus?.({ preventScroll: true }); return; }
      if (event.target.closest('[data-area-clear]')) { area = ''; pages = { candidates: 0, ambiguous: 0, unmatched: 0 }; render(); return; }
      const placeTarget = event.target.closest('[data-place]');
      if (placeTarget) { municipality = placeTarget.dataset.place; area = ''; pages = { candidates: 0, ambiguous: 0, unmatched: 0 }; render(); return; }
      const button = event.target.closest('[data-step]');
      if (button && !button.disabled && button.dataset.list in pages) { pages[button.dataset.list] = Math.max(0, pages[button.dataset.list] + Number(button.dataset.step)); render(); }
    }
    function keydown(event) {
      const path = event.target.closest?.('path[data-area]');
      if (path && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); path.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    }
    const afterPrint = () => { printing = false; render(); };
    root.addEventListener('submit', submit); root.addEventListener('click', click); root.addEventListener('keydown', keydown); window.addEventListener('afterprint', afterPrint); render();
    return () => { disposed = true; root.removeEventListener('submit', submit); root.removeEventListener('click', click); root.removeEventListener('keydown', keydown); window.removeEventListener('afterprint', afterPrint); root.innerHTML = ''; };
  }

  window.DOSIJE_MUNICIPALITY_SCENE = Object.freeze({ mount });
})();
