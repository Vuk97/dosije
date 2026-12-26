/* Зидне новине: избор места, лист на екрану, штампа и слика. Мери се прави лист, па на папиру стоји исто што и на екрану. */
(() => {
  'use strict';
  const E = window.DOSIJE_NOVINE, T = window.DOSIJE_TISINA, P = window.DOSIJE_PISMO;
  const $ = (id) => document.getElementById(id);
  const tr = (t) => (P ? P.text(t) : t);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = (v) => esc(E.hyphens(tr(String(v))));
  const quiet = () => !T || T.quiet();
  const load = (name) => fetch(`novine-data/${name}.json`).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
  const paper = $('nn-papir'), message = $('nn-poruka');
  const pageStyle = document.head.appendChild(document.createElement('style'));
  let meta = null, data = null, issue = null, ids = [], off = new Set(), size = 'A4', asked = 0, place = null, fill = 1, natural = null;

  /* ---- the sheet ---- */
  const src = (refs) => ` <span class="nn-src">[${refs.join(', ')}]</span>`;
  function item(it, lead) {
    const last = it.ask ? 'ask' : 'p', p = it.p.map((x, n) => `<p>${n === 0 && it.b ? `<strong>${t(it.b)}</strong> ` : ''}${t(x)}${last === 'p' && n === it.p.length - 1 ? src(it.refs) : ''}</p>`).join('');
    const text = p + (it.ask ? `<p>${t(it.ask)}${src(it.refs)}</p>` : '');
    const rows = it.rows ? `<div class="nn-rows">${it.rows.map(([a, b]) => `<div><span>${t(a)}</span><span>${t(b)}</span></div>`).join('')}</div>` : '';
    const top = it.chart ? Math.max(...it.chart.map((r) => r[1]), 1) : 1;
    const chart = it.chart ? `<div class="nn-chart">${it.chart.map(([y, v, s]) => `<div><span>${t(y)}</span><i style="width:${(55 * v / top).toFixed(1)}%"></i><span>${t(s)}</span></div>`).join('')}</div>` : '';
    const badge = it.badge ? `<p class="nn-b"><span class="nn-badge">${esc(tr(it.badge))}</span></p>` : '', when = it.meta ? `<p class="nn-meta">${t(it.meta)}</p>` : '';
    const after = it.after ? `<p>${t(it.after)}</p>` : '';
    if (it.form !== undefined) {
      return `<div class="nn-item nn-form"><p><strong>${t('Захтев за приступ информацији од јавног значаја')}</strong></p><p>${t('Орган:')} ${it.form ? t(it.form) : '<u></u>'}</p><p>${t('Тражим копију документа:')}</p><u></u><u></u><u></u><p>${t('Молим да одговорите у року од 15 дана од пријема захтева.')}${src(it.refs)}</p><p>${t('Име, презиме и адреса:')}</p><u></u><u></u><p>${t('Датум и потпис:')}</p><u></u></div>`;
    }
    if (lead) {
      const side = rows + chart;
      return `<section class="nn-lead${side ? ' cols2' : ''}"><div><h3>${esc(tr(it.h || it.b))}</h3>${badge}${when}<div class="nn-text">${it.h ? text : text.replace(/<strong>.*?<\/strong> /, '')}${after}</div></div>${side ? `<div>${side}</div>` : ''}</section>`;
    }
    return `<div class="nn-item">${it.h ? `<h4>${esc(tr(it.h))}</h4>` : ''}${badge}${when}${text}${rows}${chart}${after}</div>`;
  }
  let code = ['', ''];
  function qrSvg(url) {
    if (code[0] === url) return code[1];
    const m = E.qr(url), n = m.length;
    let d = '';
    m.forEach((row, y) => { for (let x = 0; x < n; x += 1) if (row[x]) { let w = 1; while (row[x + w]) w += 1; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } });
    code = [url, `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="${esc(tr('Код који води на страну о овом месту'))}"><path d="${d}"/></svg>`];
    return code[1];
  }
  function html(s, k) {
    const kind = s.parent ? `${s.kind}, ${s.parent}` : s.kind;
    const cols = s.sections.map((x) => `<section class="nn-sec"><h3>${t(x.title)}</h3>${x.items.map((it) => item(it)).join('')}</section>`).join('');
    return `<article class="nn-sheet" translate="no" lang="${P && P.script === 'lat' ? 'sr-Latn' : 'sr-Cyrl'}" style="--u:${size === 'A3' ? 1.41429 : 1}mm;--k:${k}"><div class="nn-in">
<header><div class="nn-top"><b>${t('Зидне новине')}</b><span>${t('Лист о јавном послу за огласну таблу')}</span></div><h2 class="nn-place"><span>${esc(tr(s.place))}</span></h2><div class="nn-line"><span>${t(kind)}</span><span>${t(`Стање записа: ${s.edition}`)}</span><span>${t('Издаје Досије, збирка јавних записа')}</span></div></header>
${s.lead ? item(s.lead, true) : ''}
${cols ? `<div class="nn-cols${k >= 1.16 ? ' two' : ''}">${cols}</div>` : ''}
${s.presumption ? `<p class="nn-pre">${t(s.presumption)}</p>` : ''}
<section class="nn-steps"><h3>${t('Шта можеш да урадиш')}</h3><div class="nn-three">${s.steps.map(([h, x], n) => `<div><p><strong>${n + 1}. ${t(h)}.</strong> ${t(x)}${n < 2 ? src(s.law) : ''}</p></div>`).join('')}</div></section>
<footer class="nn-foot"><div><h3>${t('Извори')}</h3><div class="nn-sources">${s.sources.map(([n, x]) => `<p>[${n}] ${t(x)}</p>`).join('')}</div></div><div class="nn-qr">${qrSvg(s.url)}<p>${t('Извори са везама и готова писма')}</p></div></footer>
</div></article>`;
  }

  const LETTERS = [1.42, 1.38, 1.34, 1.3, 1.26, 1.22, 1.18, 1.15, 1.12, 1.1, 1.08, 1.06, 1.04, 1.02, 1];
  function draw(list, k) {
    paper.innerHTML = html(E.sheet(issue, list), k);
    const sheet = paper.firstElementChild, name = sheet.querySelector('.nn-place'), word = name.firstElementChild;
    const wide = word.offsetWidth, room = name.clientWidth;
    if (wide > room) name.style.fontSize = `calc(${(23 * room / wide * 0.99).toFixed(2)} * var(--u))`;
    return sheet;
  }
  /* Height of the content against the paper, and nothing sticking out of its column. */
  function measure(sheet) {
    const css = getComputedStyle(sheet), room = sheet.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom), inner = sheet.firstElementChild;
    return { room, used: inner.offsetHeight, wide: inner.scrollWidth > inner.clientWidth + 1 || [...sheet.querySelectorAll('.nn-cols,.nn-sources,.nn-rows,.nn-badge')].some((x) => x.scrollWidth > x.clientWidth + 2) };
  }
  const fits = (list, k) => { const m = measure(draw(list, k)); return m.used <= m.room - 2 && !m.wide; };
  function compose() {
    issue = E.items(data, meta, { quiet: quiet(), tisina: T });
    ids = E.fit(issue, off, (list) => fits(list, 1));
    fill = LETTERS.find((k) => fits(ids, k)) || 1;
    const sheet = draw(ids, fill);
    natural = measure(sheet);                                                    // before the rest of the page is shared out between the parts
    sheet.firstElementChild.classList.add('full');
    pageStyle.textContent = `@page{size:${size} portrait;margin:0}`;
    zoom();
  }
  function zoom() {
    const sheet = paper.firstElementChild;
    if (!sheet) return;
    const scale = Math.min(1, paper.parentElement.clientWidth / sheet.offsetWidth);
    sheet.style.transform = scale < 1 ? `scale(${scale})` : '';
    paper.style.width = `${sheet.offsetWidth * scale}px`;
    paper.style.height = `${sheet.offsetHeight * scale}px`;
  }

  function choices() {
    const on = new Set(ids), groups = new Map(), lead = issue.items.find((it) => on.has(it.id));
    for (const it of issue.items) { const key = it === lead ? 'Главна вест' : it.sec === 'near' ? `Предмети: ${data.p}` : E.SECTIONS[it.sec]; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(it); }
    const order = ['Главна вест', ...Object.keys(E.SECTIONS).map((k) => (k === 'near' ? `Предмети: ${data.p}` : E.SECTIONS[k]))];
    $('nn-stavke').innerHTML = [...new Set(order)].filter((k) => groups.has(k)).map((k) => `<h3>${esc(k)}</h3>${groups.get(k).map((it) => `<label><input type="checkbox" value="${esc(it.id)}"${off.has(it.id) ? '' : ' checked'}><span>${esc(it.label)}${!off.has(it.id) && !on.has(it.id) ? '<small>Нема места на листу. Искључи нешто друго.</small>' : ''}</span></label>`).join('')}`).join('');
  }
  function refresh() {
    compose(); choices();
    $('nn-tisina').hidden = !quiet();
  }

  /* ---- a picture of the sheet: every word is drawn where the page has put it, so nothing is laid out twice ---- */
  function picture(width = 1800) {
    const sheet = paper.firstElementChild, before = sheet.style.transform;
    sheet.style.transform = 'none';
    const box = sheet.getBoundingClientRect(), scale = width / box.width, canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = Math.round(box.height * scale);
    const g = canvas.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.scale(scale, scale); g.translate(-box.left, -box.top); g.fillStyle = '#000'; g.strokeStyle = '#000'; g.textBaseline = 'alphabetic';
    if ('fontKerning' in g) g.fontKerning = 'normal';
    const line = (x, y, w, h) => { if (w > 0 && h > 0) g.fillRect(x, y, w, h); };
    for (const el of sheet.querySelectorAll('*')) {
      if (el.closest('svg')) continue;
      const css = getComputedStyle(el), r = el.getBoundingClientRect(), b = ['Top', 'Right', 'Bottom', 'Left'].map((s) => parseFloat(css[`border${s}Width`]) || 0);
      if (b.some(Boolean)) {
        if (css.borderTopStyle === 'dashed') { g.save(); g.lineWidth = b[0]; g.setLineDash([b[0] * 4, b[0] * 3]); g.strokeRect(r.left + b[0] / 2, r.top + b[0] / 2, r.width - b[0], r.height - b[0]); g.restore(); }
        else { line(r.left, r.top, r.width, b[0]); line(r.right - b[1], r.top, b[1], r.height); line(r.left, r.bottom - b[2], r.width, b[2]); line(r.left, r.top, b[3], r.height); }
      }
      const rule = parseFloat(css.columnRuleWidth), n = parseInt(css.columnCount, 10);
      if (n > 1 && rule && css.columnRuleStyle === 'solid') {
        const gap = parseFloat(css.columnGap), top = r.top + b[0] + parseFloat(css.paddingTop), w = (r.width - gap * (n - 1)) / n;
        for (let i = 1; i < n; i += 1) line(r.left + i * w + (i - 0.5) * gap - rule / 2, top, rule, r.bottom - top);
      }
    }
    const svg = sheet.querySelector('.nn-qr svg'), q = svg.getBoundingClientRect(), cells = svg.viewBox.baseVal.width;
    g.save(); g.translate(q.left, q.top); g.scale(q.width / cells, q.height / cells); g.fill(new Path2D(svg.querySelector('path').getAttribute('d'))); g.restore();
    const walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT), range = document.createRange();
    const seen = () => [...range.getClientRects()].filter((r) => r.width > 0.2);       // a break leaves an empty box on the line before
    let font = '', ascent = 0;
    while (walk.nextNode()) {
      const node = walk.currentNode, text = node.data, css = getComputedStyle(node.parentElement);
      const f = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      if (f !== font) { font = f; g.font = f; const m = g.measureText('Хg'); ascent = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent); }
      const parts = /[^\s\u00ad]+/g;
      for (let m = parts.exec(text); m; m = parts.exec(text)) {
        // A long piece may still be cut by the edge of the column; then it is drawn letter by letter.
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const boxes = seen(); if (!boxes.length) continue;
        if (boxes.length > 1 && new Set(boxes.map((r) => Math.round(r.top))).size > 1) {
          for (let i = 0; i < m[0].length; i += 1) { range.setStart(node, m.index + i); range.setEnd(node, m.index + i + 1); const r = seen().pop(); if (r) g.fillText(m[0][i], r.left, r.top + r.height * ascent); }
          continue;
        }
        const r = boxes[0], y = r.top + r.height * ascent;
        let out = m[0];
        const next = m.index + m[0].length;
        if (text[next] === '\u00ad') { range.setStart(node, next + 1); range.setEnd(node, next + 2); const n = seen().pop(); if (n && Math.abs(n.top - r.top) > r.height / 2) out += '-'; }
        g.fillText(out, r.left, y);
      }
    }
    sheet.style.transform = before;
    return canvas;
  }
  const shown = () => paper.textContent.replace(/\u00ad/g, '');
  /* The last look before anything leaves the page: the clock may have moved since the sheet was drawn.
     The same selection must still own it after every asynchronous step. */
  function current(mine) {
    if (mine !== asked || !place || !data || !issue || $('nn-list').hidden) {
      const e = new Error('selection changed'); e.name = 'AbortError'; throw e;
    }
  }
  async function ready() {
    const mine = asked; current(mine);
    if (T && T.ready) await T.ready();
    current(mine);
    if (issue.quiet !== quiet()) refresh();
    if (quiet() && E.barred(shown(), T)) throw new Error('silence');
    return mine;
  }
  const fileName = () => `zidne-novine-${place[0]}-${data.e}.png`;
  const imageText = new WeakMap();
  function imageCurrent(mine, text) {
    current(mine);
    if (quiet() && E.barred(text, T)) throw new Error('silence');
  }
  async function image() {
    const mine = await ready(); current(mine); const name = fileName(), text = shown();
    imageCurrent(mine, text);
    return new Promise((done, fail) => picture().toBlob((b) => {
      try {
        imageCurrent(mine, text);
        if (!b) throw new Error('png');
        const file = new File([b], name, { type: 'image/png' }); imageText.set(file, text); done(file);
      } catch (e) { fail(e); }
    }, 'image/png'));
  }
  const say = (text) => { message.textContent = text; };
  const guard = (fn) => async () => { try { await fn(); } catch (e) { if (e.name !== 'AbortError') say('Није успело. Пробај поново или одштампај лист у датотеку.'); } };
  $('nn-stampaj').addEventListener('click', guard(async () => { const mine = await ready(); current(mine); window.print(); }));
  $('nn-slika').addEventListener('click', guard(async () => {
    const mine = asked, f = await image(); imageCurrent(mine, imageText.get(f)); const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); say('Слика је сачувана.');
  }));
  $('nn-podeli').addEventListener('click', guard(async () => { const mine = asked, file = await image(); imageCurrent(mine, imageText.get(file)); await navigator.share({ files: [file] }); }));
  try { $('nn-podeli').hidden = !(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch { /* no sharing */ }

  /* ---- choosing ---- */
  const link = (p) => `<li><a href="novine.html?mesto=${p[0]}" data-mesto="${p[0]}"${place && place[0] === p[0] ? ' aria-current="true"' : ''}>${esc(p[1])}${p[4] ? `<small>${esc(p[4])}</small>` : ''}</a></li>`;
  function results() {
    const q = $('nn-mesto').value.trim(), found = q ? E.find(meta.places, q) : [];
    $('nn-nadjeno').innerHTML = found.slice(0, 12).map(link).join('');
    if (q) say(found.length ? (found.length > 12 ? `Нађено места: ${found.length}. Упиши још које слово.` : 'Изабери место.') : 'Нема места са тим именом. Лист постоји за општине и градове, не за села.');
    return found;
  }
  function clearSheet() {
    place = null; data = null; issue = null; ids = []; off = new Set(); fill = 1; natural = null;
    $('nn-list').hidden = true; $('nn-naslov').textContent = ''; $('nn-stavke').innerHTML = '';
    paper.innerHTML = ''; paper.style.width = ''; paper.style.height = '';
    document.title = tr('Зидне новине | Досије');
  }
  async function open(p, { focus = false, keep = false } = {}) {
    const mine = ++asked;
    clearSheet(); say('Учитавање…');
    let got;
    try {
      got = await load(p[0]);
      if (mine !== asked) return;
      // The directory and each place may be cached separately. Bind the
      // canonical place, edition and its literal municipal QR target before
      // using the payload under the selected title or export filename.
      const matches = Array.isArray(meta?.places) ? meta.places.filter((row) => Array.isArray(row) && row[0] === p[0]) : [];
      if (meta?.v !== 1 || got?.v !== 1 || typeof meta.edition !== 'string' || !meta.edition
        || matches.length !== 1 || ![0, 1, 2, 3, 4].every((i) => matches[0][i] === p[i])
        || got.g !== p[0] || got.n !== p[1] || got.k !== p[2] || got.c !== p[3]
        || (got.p === undefined ? '' : got.p) !== p[4] || got.e !== meta.edition
        || typeof meta.site !== 'string' || !meta.site || got.q !== `${meta.site}#/opstina/${p[3]}`) throw new Error('identity');
      if (T && T.ready) await T.ready();
    } catch (e) { if (mine === asked) say(e?.message === 'identity' ? 'Подаци и списак места се не поклапају. Освежи страницу.' : 'Подаци о месту нису учитани. Провери везу и пробај поново.'); return; }
    if (mine !== asked) return;
    place = p; data = got;
    if (!keep) { const u = new URL(location.href); u.search = `?mesto=${p[0]}`; u.hash = ''; if (u.href !== location.href) history.pushState(null, '', u); }
    $('nn-list').hidden = false;
    $('nn-naslov').textContent = p[4] ? `${p[1]}, ${p[4]}` : p[1];
    $('nn-nadjeno').innerHTML = ''; $('nn-mesto').value = '';
    refresh();
    document.title = tr(`${p[1]} | Зидне новине | Досије`);
    say('Лист је спреман.');
    if (focus) $('nn-list').focus();
  }
  $('nn-forma').addEventListener('submit', (e) => { e.preventDefault(); const f = results(); if (f.length === 1 || (f[0] && E.fold(f[0][1]) === E.fold($('nn-mesto').value))) open(f[0], { focus: true }); });
  $('nn-mesto').addEventListener('input', results);
  $('nn-nadjeno').addEventListener('click', (e) => { const a = e.target.closest('a[data-mesto]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open(meta.places.find((p) => p[0] === a.dataset.mesto), { focus: true }); });
  $('nn-stavke').addEventListener('change', (e) => { if (!data) return; const id = e.target.value; if (e.target.checked) off.delete(id); else off.add(id); refresh(); const same = [...$('nn-stavke').querySelectorAll('input')].find((x) => x.value === id); if (same) same.focus(); say('Лист је промењен.'); });
  document.querySelectorAll('input[name=nn-papir]').forEach((r) => r.addEventListener('change', () => { size = r.value; if (data) refresh(); }));
  window.addEventListener('resize', zoom);
  window.addEventListener('dosije-pismo', () => { if (data) refresh(); });
  window.addEventListener('beforeprint', () => { if (issue && issue.quiet !== quiet()) refresh(); });
  window.addEventListener('popstate', () => {
    const want = new URLSearchParams(location.search).get('mesto'), p = meta && E.resolve(meta, want);
    if (p) { open(p, { keep: true }); return; }
    ++asked; clearSheet();
    if (meta) say(want ? 'Тог места нема на списку. Упиши име општине или града.' : `Упиши своје место. На списку је ${meta.places.length} општина и градова.`);
  });

  load('mesta').then(async (m) => {
    meta = m;
    const want = new URLSearchParams(location.search).get('mesto'), p = E.resolve(meta, want);
    say(want && !p ? 'Тог места нема на списку. Упиши име општине или града.' : `Упиши своје место. На списку је ${meta.places.length} општина и градова.`);
    if (p) await open(p, { keep: true });
  }).catch(() => say('Списак места није учитан. Провери везу и пробај поново.'));

  /* For the tests: the same path the reader takes, one place after another. */
  window.DOSIJE_NOVINE_STRANA = { open, refresh, picture, image, shown, get state() { const s = paper.firstElementChild, m = natural, last = s && [...s.firstElementChild.children].pop().getBoundingClientRect(), b = s && s.getBoundingClientRect(); return { place: place && place[0], ids: ids.slice(), all: issue && issue.items.map((i) => i.id), fill, quiet: issue && issue.quiet, room: m && m.room, used: m && m.used, wide: m && m.wide, bottom: b && (last.bottom - b.top) / b.height }; },
    get meta() { return meta; }, get issue() { return issue; }, get ids() { return ids; } };
})();
