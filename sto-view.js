/* „Истражни сто" (sto.html): the page. The rules are in sto-engine.js, the texts and sources in the shards of „Склопи досије".
   The board lives in the address after #, so it never reaches a server. Nothing is stored and nothing is sent. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./sklopi-core.js'), require('./sto-engine.js'));
  else make(root.DOSIJE_SKLOPI, root.DOSIJE_STO).start(root);
}(typeof self === 'undefined' ? this : self, (C, E) => {
  'use strict';
  const { esc } = C;
  const COLOR = { FACT: '#7fc39a', ZAPIS: '#8fc6d6', ALLEGATION: '#f1c77f', DISPUTED: '#ff9d8c' };
  const DASH = { FACT: '', ZAPIS: '', ALLEGATION: '7 5', DISPUTED: '2 5' };
  const SHORT = { FACT: 'документовано', ZAPIS: 'улога у предмету', ALLEGATION: 'приписано', DISPUTED: 'спорно' };
  const REVIEW = { ceka: 'Чека уредничку проверу.', registar: 'Према приказу регистра функционера. Оригинални запис Агенције није независно проверен.' };
  const TYPES = { ...C.TYPES, organization: 'организација' };
  const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  const stop = (t) => (/[.!?…]$/.test(String(t).trim()) ? String(t).trim() : `${String(t).trim()}.`);
  const day = (v) => (v ? C.parseDate(v)?.o || v : '');
  const link = (id, type) => `index.html#/${E.isCase(id) ? `slucaj/${id.slice(2)}` : `${type === 'person' ? 'osoba' : 'subjekt'}/${id}`}`;

  /* ---- the drawing: two columns, readable at 360 px without scaling ---- */
  function wrap(text, width, most) {
    const max = Math.max(8, Math.floor(width / 7.7)), rows = [];
    let row = '';
    for (let w of String(text).split(/\s+/)) {
      while (w.length > max) { if (row) { rows.push(row); row = ''; } const cut = w.lastIndexOf('-', max - 1) > 2 ? w.lastIndexOf('-', max - 1) + 1 : max - 1; rows.push(w[cut - 1] === '-' ? w.slice(0, cut) : `${w.slice(0, cut)}-`); w = w.slice(cut); }
      if (!row) row = w; else if (row.length + 1 + w.length <= max) row += ` ${w}`; else { rows.push(row); row = w; }
    }
    if (row) rows.push(row);
    if (rows.length <= most) return rows;
    return [...rows.slice(0, most - 1), `${rows[most - 1].slice(0, max - 1).trimEnd()}…`];
  }
  /* Which column a card stands in: people start on the left, the rest on the right, and a card moves over while that leaves
     fewer ties inside one column. Then the cards are ordered so that tied ones stand at similar heights. */
  function columns(all, ties) {
    const at = new Map(all.map((n) => [n.id, n.person ? 0 : 1])), own = (id) => ties.filter((l) => l.a === id || l.b === id).map((l) => (l.a === id ? l.b : l.a)).filter((x) => at.has(x));
    const near = new Map(all.map((n) => [n.id, own(n.id)])), count = (s) => all.filter((n) => at.get(n.id) === s).length;
    for (let round = 0, moved = true; moved && round < 12; round++) {
      moved = false;
      for (const n of all) {
        const s = at.get(n.id), same = near.get(n.id).filter((x) => at.get(x) === s).length, gain = same * 2 - near.get(n.id).length + (count(s) - count(1 - s) - 1) * 0.35;
        if (gain > 0.01) { at.set(n.id, 1 - s); moved = true; }
      }
    }
    const cols = [0, 1].map((s) => all.filter((n) => at.get(n.id) === s));
    const pos = new Map(); const mark = () => cols.forEach((c) => c.forEach((n, i) => pos.set(n.id, (i + 0.5) / c.length)));
    mark();
    for (let round = 0; round < 6; round++) {
      const c = cols[round % 2 ? 0 : 1], w = new Map(c.map((n) => { const t = near.get(n.id).filter((x) => at.get(x) !== at.get(n.id)); return [n.id, t.length ? t.reduce((q, x) => q + pos.get(x), 0) / t.length : pos.get(n.id)]; }));
      c.sort((x, y) => w.get(x.id) - w.get(y.id) || (x.id < y.id ? -1 : 1)); mark();
    }
    return { cols, at };
  }
  /* pins and nodes: [{id, name, type, person, wide}]; ties: lines of the engine. */
  function draw(pins, nodes, ties, width, title) {
    const narrow = width < 560, gut = narrow ? 18 : 74, mid = narrow ? 62 : Math.max(150, width * 0.26), card = Math.min(330, (width - gut * 2 - mid) / 2);
    const left = (width - card * 2 - mid) / 2, right = width - left - card, pad = 8, lh = 16, gap = narrow ? 14 : 18, order = new Map(pins.map((p, i) => [p.id, i]));
    const { cols, at } = columns([...pins.map((p, i) => ({ ...p, no: i + 1 })), ...nodes], ties);
    const place = (list, x) => {
      let y = 14;
      return list.map((n, i) => { const rows = wrap(n.name, card - pad * 2 - (n.no ? 22 : 0), narrow ? 6 : 4), h = rows.length * lh + 17 + pad * 2 - 2, r = { ...n, x, y, h, rows, i }; y += h + gap; return r; });
    };
    const L = place(cols[0], left), R = place(cols[1], right);
    const end = (list) => (list.length ? list[list.length - 1].y + list[list.length - 1].h : 0), H = Math.max(end(L), end(R), 60) + 14;
    for (const list of [L, R]) { const shift = (H - 14 - end(list)) / 2; if (shift > 0) list.forEach((n) => { n.y += shift; }); }
    const box = new Map([...L, ...R].map((n) => [n.id, n])), isPin = (n) => order.has(n.id);
    const side = new Map();                                     // several lines of one card leave it at different heights
    const port = (n, k) => { const all = side.get(`${n.id}|${k}`) || 0; side.set(`${n.id}|${k}`, all + 1); const total = ties.filter((l) => l.a === n.id || l.b === n.id).length; return n.y + n.h * ((all + 1) / (total + 1)); };
    const paths = ties.filter((l) => box.has(l.a) && box.has(l.b)).sort((p, q) => box.get(p.a).y + box.get(p.b).y - box.get(q.a).y - box.get(q.b).y).map((l) => {
      const a = box.get(l.a), b = box.get(l.b);
      let d;
      if (at.get(a.id) === at.get(b.id)) {                      // both in one column: an arc on its outer side
        const out = at.get(a.id) ? 1 : -1, x = at.get(a.id) ? right + card : left, y1 = port(a, 'o'), y2 = port(b, 'o'), bulge = Math.min(left - 5, 12 + Math.abs(y2 - y1) * 0.16);
        d = `M${x} ${y1.toFixed(1)}C${x + out * bulge * 1.3} ${y1.toFixed(1)} ${x + out * bulge * 1.3} ${y2.toFixed(1)} ${x} ${y2.toFixed(1)}`;
      } else {
        const p = at.get(a.id) ? b : a, q = at.get(a.id) ? a : b, x1 = left + card, x2 = right, y1 = port(p, 'i'), y2 = port(q, 'i'), m = (x1 + x2) / 2;
        d = `M${x1} ${y1.toFixed(1)}C${m} ${y1.toFixed(1)} ${m} ${y2.toFixed(1)} ${x2} ${y2.toFixed(1)}`;
      }
      const faint = [a, b].some((n) => n.wide && !isPin(n)), says = `${a.name} и ${b.name}: ${SHORT[l.level]}${l.edges.length > 1 ? `, ${l.edges.length} ${plural(l.edges.length, 'веза', 'везе', 'веза')}` : ''}`;
      return `<g role="button" tabindex="0" data-line="${esc(l.key)}" aria-label="${esc(says)}"><title>${esc(says)}</title><path class="h" d="${d}" fill="none" stroke="#fff" stroke-opacity="0" stroke-width="16"/>`
        + `<path class="l" d="${d}" fill="none" stroke="${COLOR[l.level]}" stroke-width="${l.edges.length > 1 ? 3.6 : 2.2}"${DASH[l.level] ? ` stroke-dasharray="${DASH[l.level]}"` : ''}${faint ? ' stroke-opacity=".45"' : ''} stroke-linecap="round"/></g>`;
    });
    const cards = [...L, ...R].map((n) => {
      const pin = isPin(n), x = n.x + pad + (pin ? 22 : 0);
      return `<g><rect x="${n.x}" y="${n.y.toFixed(1)}" width="${card}" height="${n.h}" rx="7" fill="${pin ? '#f4ecd8' : '#1b4240'}" stroke="${pin ? '#e58d62' : n.wide ? '#54766b' : '#8aa89a'}"${n.wide && !pin ? ' stroke-dasharray="4 4"' : ''}/>`
        + (pin ? `<circle cx="${n.x + 15}" cy="${(n.y + 17).toFixed(1)}" r="10" fill="#c4532f"/><text x="${n.x + 15}" y="${(n.y + 21.5).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${n.no}</text>` : '')
        + n.rows.map((r, i) => `<text x="${x}" y="${(n.y + pad + 12 + i * lh).toFixed(1)}" font-size="13" font-weight="700" fill="${pin ? '#1d2b27' : '#fff'}">${esc(r)}</text>`).join('')
        + `<text x="${x}" y="${(n.y + pad + 11 + n.rows.length * lh).toFixed(1)}" font-size="12" fill="${pin ? '#5a4632' : '#c4d4c5'}">${esc(n.type)}</text></g>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(width)} ${Math.ceil(H)}" width="${Math.round(width)}" height="${Math.ceil(H)}" role="group" aria-label="${esc(title)}" font-family="system-ui,-apple-system,'Segoe UI',sans-serif"><rect width="100%" height="100%" fill="#0c2223"/>${paths.join('')}${cards.join('')}</svg>`;
  }

  /* ---- the kept file: one page with the picture and the whole text, no scripts and no outside parts ---- */
  function dossier(m, svg, address, made) {
    const n = new Map(), cite = (list) => list.map((s) => { if (!n.has(s.url)) n.set(s.url, { no: n.size + 1, ...s }); return `<a href="#i${n.get(s.url).no}">[${n.get(s.url).no}]</a>`; }).join(' ');
    const tie = (l) => l.edges.map((e) => { const t = m.detail(e); return t ? `<li><b>${esc(m.name(e.a))} – ${esc(m.name(e.b))}:</b> ${esc(stop(t.ps ? `${t.t.replace(/[.]$/, '')}, ${t.ps}` : t.t))} <i>${esc(E.LEVELS[t.level])}${t.pt ? `; време по извору: ${esc(stop(t.pt))}` : e.kind === 'case' ? '.' : '; без датума.'}</i> ${t.o ? `${esc(t.o)} ` : ''}${esc(REVIEW[t.r] || '')} ${cite(t.src)}</li>` : ''; }).join('');
    const body = `<h2>Закачено</h2><ol>${m.pins.map((p) => `<li><b>${esc(p.name)}</b>, ${esc(p.type)}. ${esc(p.about)}</li>`).join('')}</ol>
<h2>Шта их повезује</h2><ul>${m.lines.map(tie).join('') || '<li>Није забележена ниједна веза.</li>'}</ul>
<h2>Исто време, исто место</h2><ul>${m.same.map((s) => `<li><b>${esc(s.body)}</b>: ${esc(stop(s.when))} ${s.who.map((w) => esc(stop(`${w.name}: ${w.posts.join('; ')}`))).join(' ')} ${cite(s.src)}</li>`).join('') || '<li>Није забележено.</li>'}</ul>
<h2>Временска линија</h2><p>Датуми су само поређани. Редослед у времену није доказ узрока.</p><ul>${m.rows.map((r) => `<li><b>${esc(r.w.o)}</b> (${r.pins.map((p) => m.no(p)).join(', ')}) ${esc(r.text)}${r.note ? ` <i>${esc(r.note)}</i>` : ''} ${cite(r.src)}</li>`).join('')}</ul>
<h2>Шта не знамо</h2><ul>${m.gaps.map((g) => `<li>${esc(g)}</li>`).join('') || '<li>Нема отворених ставки по правилима стола.</li>'}</ul>`;
    const list = [...n.values()].map((s) => `<li id="i${s.no}">${esc(s.publisher)}: ${esc(s.title)}. ${s.published ? `Објављено ${esc(day(s.published))}` : 'Датум објаве није забележен.'} ${s.checked ? `Прочитано ${esc(day(s.checked))}` : ''} <a href="${esc(s.url)}">${esc(s.url)}</a></li>`).join('');
    return `<!doctype html><html lang="sr-Cyrl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Истражни сто: ${esc(m.pins.map((p) => p.name).join(', '))}</title><style>body{max-width:860px;margin:0 auto;padding:16px;font:16px/1.5 Georgia,serif;color:#1d2b27;background:#fff;overflow-wrap:anywhere}svg{max-width:100%;height:auto}li{margin:.35rem 0}a{color:#7a3417}</style></head><body><h1>Истражни сто</h1><p>Састављено ${esc(made)} из записа Досијеа, издање ${esc(day(m.edition))} Веза није кривица. Оптужба није пресуда. Проверите извор пре објављивања.</p><p>Исти сто на мрежи: <a href="${esc(address)}">${esc(address)}</a></p>${svg}<p>Пуна зелена линија: документовано по извору. Пуна плава: улога у запису предмета. Испрекидана жута: приписано извору. Тачкаста црвена: спорно.</p>${body}<h2>Извори</h2><ol>${list}</ol></body></html>`;
  }

  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), T = () => win.DOSIJE_TISINA;
    const cache = new Map(), PRES = 'p:izbori-za-predsednika-republike-2026';
    let G = null, index = new Map(), found = [], pick = -1, model = null, vlast = null, turn = 0, note = '', shown = 0, base = [];
    const say = (t) => { $('st-poruka').textContent = t; };
    const quiet = () => Boolean(T()?.quiet?.());
    const clean = (v) => (v && quiet() ? T().without(v) : v);
    // The Assembly's own list was read on 24 October 2026, and a new convocation sits since November: „актуелни" there means the fourteenth.
    const about = (v) => clean(v)?.replace('у актуелном сазиву', 'у 14. сазиву, по списку од 24. октобра 2026.');
    const get = (f) => clean(cache.get(f)) || null;
    const name = (id) => index.get(id)?.ime || 'запис који се не приказује', type = (id) => index.get(id)?.tip, kind = (id) => TYPES[type(id)] || 'запис';
    const json = async (p) => { const r = await win.fetch(p); if (!r.ok) throw new Error(p); return r.json(); };
    const fill = async (files) => {
      const want = files.filter((f) => !cache.get(f));
      for (let i = 0; i < want.length; i += 6) await Promise.all(want.slice(i, i + 6).map((f) => json(`sklopi-podaci/${f}`).then((v) => cache.set(f, v)).catch(() => cache.set(f, null))));
      return want.filter((f) => !cache.get(f)).length;
    };
    const allowed = (id) => G.offered(id) && index.has(id) && !(quiet() && id === PRES);
    const pinsNow = () => E.decode(win.location.hash);
    const go = (pins) => { const h = E.encode(pins); win.history.pushState(null, '', h || win.location.pathname + win.location.search); return show(); };

    /* ---- search ---- */
    const close = () => { $('st-predlozi').hidden = true; $('st-q').setAttribute('aria-expanded', 'false'); $('st-q').removeAttribute('aria-activedescendant'); pick = -1; };
    function suggest() {
      const q = $('st-q').value, taken = pinsNow();
      if (!G) return;
      found = C.search(base.filter((r) => allowed(r.key2) && !taken.includes(r.key2)), q, 10);
      const list = $('st-predlozi');
      if (C.fold(q).length < 2) return close();
      list.innerHTML = found.length ? found.map((r, i) => `<li id="st-p${i}" role="option" aria-selected="false" data-i="${i}">${esc(r.ime)}<small>${esc(TYPES[r.tip] || r.tip)}${about(r.opis) ? `: ${esc(about(r.opis))}` : ''}</small></li>`).join('')
        : '<li role="option" aria-disabled="true" aria-selected="false">Нема таквог записа међу онима који се нуде.</li>';
      list.hidden = false; $('st-q').setAttribute('aria-expanded', 'true'); pick = -1;
    }
    const mark = (n) => { pick = found.length ? (n + found.length) % found.length : -1; [...$('st-predlozi').children].forEach((li, i) => li.setAttribute('aria-selected', String(i === pick))); if (pick >= 0) { $('st-q').setAttribute('aria-activedescendant', `st-p${pick}`); $('st-predlozi').children[pick].scrollIntoView({ block: 'nearest' }); } };
    function choose(i) {
      const r = found[i], pins = pinsNow();
      if (!r) return;
      $('st-q').value = ''; close();
      if (pins.length >= E.MAX) { say('На столу је већ осам записа. Скини један, па закачи следећи.'); return; }
      go([...pins, r.key2]);
    }

    /* ---- one board ---- */
    async function show() {
      const my = ++turn, asked = pinsNow(), pins = asked.filter(allowed).slice(0, E.MAX), out = asked.length - pins.length;
      note = out ? ` Из адреса није закачено: ${out}. На сто стаје осам записа, а људи без јавне функције се не каче.` : '';
      $('st-radnje').hidden = !pins.length;
      const ready = `<ul class="st-ready">${G.data.boards.filter((b) => b.p.join() !== pins.join()).map((b) => `<li><a href="${E.encode(b.p)}">${esc(b.n)}<small>${esc(b.o)}</small></a></li>`).join('')}</ul>`;
      $('st-gotovi').innerHTML = pins.length ? `<details><summary>Готови столови</summary>${ready}</details>` : `<h2>Почни од готовог стола</h2>${ready}`;
      $('st-zakaceno').innerHTML = pins.map((p, i) => `<li><b class="st-no">${i + 1}</b><a href="${esc(link(p, type(p)))}">${esc(name(p))}</a><button type="button" data-skini="${esc(p)}" aria-label="Скини са стола: ${esc(name(p))}">×</button></li>`).join('');
      for (const id of ['st-tabla', 'st-veze', 'st-isto', 'st-vreme', 'st-rupe']) $(id).innerHTML = '';
      model = null;
      if (!pins.length) { say(`Сто је празан. Закачи два записа или отвори готов сто.${note}`); return; }
      say('Тражим везе у записима…');
      const all = E.pairs(G, pins).map((p) => (quiet() ? { ...p, shared: p.shared.filter((s) => s.id !== PRES), paths: p.paths.filter((w) => !w.ids.includes(PRES)) } : p));
      const people = pins.filter((p) => type(p) === 'person');
      const [bad] = await Promise.all([fill(E.shards(pins, all)), people.length > 1 && !vlast ? json('vlast-data/osnova.json').then((v) => { vlast = v; }).catch(() => { note += ' Подаци о мандатима нису учитани, па одељак о истом телу може да буде непотпун.'; }) : null]);
      if (my !== turn) return;
      if (bad) note += ` ${bad} ${plural(bad, 'датотека није учитана', 'датотеке нису учитане', 'датотека није учитано')}, па неке везе немају текст. Освежи страницу.`;
      build(pins, all);
    }
    function build(pins, all) {
      const every = E.lines(all), detail = (e) => E.detail(e, get, G.data.sr), gaps = E.holes(G, pins, all, get, name);
      const on = new Set(every.flatMap((l) => [l.a, l.b]).filter((x) => !pins.includes(x)));
      // The drawing holds the records that touch most pins; the list under it holds all.
      const touch = (id) => every.filter((l) => (l.a === id && pins.includes(l.b)) || (l.b === id && pins.includes(l.a))).length;
      const ranked = [...on].sort((a, b) => G.wide(a) - G.wide(b) || touch(b) - touch(a) || G.degree(a) - G.degree(b) || (a < b ? -1 : 1)), nodes = ranked.slice(0, 14);
      model = { pins: pins.map((id) => ({ id, name: name(id), type: kind(id), person: type(id) === 'person', about: about(index.get(id)?.opis) || '' })), all, lines: every, nodes: nodes.map((id) => ({ id, name: name(id), person: type(id) === 'person', type: G.wide(id) ? (G.duty.has(id) ? 'по дужности' : 'много веза') : kind(id), wide: G.wide(id) })), left: ranked.length - nodes.length,
        same: pins.length > 1 ? E.together(pins, get, clean(vlast)) : [], rows: E.timeline(pins, all, get, name, G.data.sr), holes: gaps, detail, name, no: (id) => pins.indexOf(id) + 1, edition: G.data.edition };
      const n = every.reduce((s, l) => s + l.edges.length, 0);
      say(pins.length === 1 ? `Закачен је један запис. Закачи још један да би се виделе везе.${note}` : `${pins.length} ${plural(pins.length, 'закачен запис', 'закачена записа', 'закачених записа')}, ${n} ${plural(n, 'веза', 'везе', 'веза')} на ${every.length} ${plural(every.length, 'линији', 'линије', 'линија')}.${note}`);
      board(); if (pins.length > 1) { ties(); same(); } time(); unknown();
    }
    const picture = (width) => draw(model.pins, model.nodes, model.lines, width, 'Закачени записи имају број, заједнички записи су без броја');
    const sample = (l) => `<svg width="34" height="10" aria-hidden="true"><path d="M1 5H33" stroke="${COLOR[l]}" stroke-width="3"${DASH[l] ? ` stroke-dasharray="${DASH[l]}"` : ''}/></svg>`;
    function board() {
      const host = $('st-tabla'); shown = host.clientWidth;
      host.innerHTML = `<div class="st-board">${picture(Math.max(300, shown - 2))}</div><ul class="st-legend">${Object.keys(COLOR).map((l) => `<li>${sample(l)}${esc(E.LEVELS[l])}</li>`).join('')}</ul>`
        + `<p class="sd-muted">Притисни линију за извор и датум. Дебља линија има више веза.${model.nodes.some((x) => x.wide) ? ' Испрекидан оквир имају записи са много веза и органи који по дужности поступају са многима. Заједничка веза са њима сама по себи не говори много.' : ''}${model.left ? ` На слику није стало још ${model.left}, сви су у списку испод.` : ''}</p>`;
    }
    const open = (l, text) => `<button type="button" data-line="${esc(l.key)}">${esc(text)}</button>${l.edges.length > 1 ? ` <span class="st-meta">и још ${l.edges.length - 1}</span>` : ''}<span class="st-lvl lv-${l.level}">${SHORT[l.level]}</span>`;
    const lineOf = (x, y) => model.lines.find((l) => l.key === (x < y ? `${x}|${y}` : `${y}|${x}`));
    const first = (l) => model.detail(l.edges[0])?.t || 'текст везе није учитан';
    function ties() {
      const pinned = new Set(model.pins.map((p) => p.id)), tiedOnes = model.all.filter(E.tied), none = model.all.filter((p) => !E.tied(p));
      const card = (p) => {
        const items = [];
        if (p.direct.length) { const l = lineOf(p.a, p.b); items.push(`<li>Директно: ${open(l, first(l))}</li>`); }
        for (const s of p.shared.filter((x) => !pinned.has(x.id))) items.push(`<li>Заједничко: <b>${esc(name(s.id))}</b>${s.wide ? ` <span class="st-meta">(${G.duty.has(s.id) ? 'орган који по дужности поступа са многима' : 'много веза'})</span>` : ''}<span class="st-steps">${model.no(p.a)}: ${open(lineOf(p.a, s.id), first(lineOf(p.a, s.id)))}</span><span class="st-steps">${model.no(p.b)}: ${open(lineOf(p.b, s.id), first(lineOf(p.b, s.id)))}</span></li>`);
        const via = p.shared.filter((x) => pinned.has(x.id));
        if (via.length) items.push(`<li>Оба записа имају везу и са: ${via.map((s) => `${esc(name(s.id))} <span class="st-meta">(${model.no(s.id)})</span>`).join(', ')}.</li>`);
        for (const w of p.paths) items.push(`<li>Пут од три везе: ${esc(w.ids.map(name).join(' → '))}${w.edges.map((e, i) => { const l = lineOf(w.ids[i], w.ids[i + 1]); return `<span class="st-steps">${i + 1}. ${open(l, first(l))}</span>`; }).join('')}</li>`);
        if (p.found > p.paths.length) items.push(`<li class="st-meta">Приказана су три најјача пута од ${p.found}.</li>`);
        return `<div class="st-pair"><h3><span class="st-no">${model.no(p.a)}</span> ${esc(name(p.a))} и <span class="st-no">${model.no(p.b)}</span> ${esc(name(p.b))}</h3><ul>${items.join('')}</ul></div>`;
      };
      const strong = tiedOnes.filter((p) => p.direct.length || p.shared.some((s) => !pinned.has(s.id) && !s.wide)), rest = tiedOnes.filter((p) => !strong.includes(p));
      strong.sort((x, y) => (y.direct.length > 0) - (x.direct.length > 0));
      const six = strong.slice(0, 6), later = strong.slice(6);
      $('st-veze').innerHTML = `<h2>Шта их повезује</h2>${six.map(card).join('') || '<p>Између закачених записа нема директне везе ни непосредно заједничког записа.</p>'}`
        + (later.length ? `<details><summary>Још ${later.length} ${plural(later.length, 'повезан пар', 'повезана пара', 'повезаних парова')}</summary>${later.map(card).join('')}</details>` : '')
        + (rest.length ? `<details${strong.length ? '' : ' open'}><summary>Повезани само посредно: ${rest.length} ${plural(rest.length, 'пар', 'пара', 'парова')}</summary>${rest.map(card).join('')}</details>` : '')
        + (none.length ? `<details><summary>Без забележене везе: ${none.length} ${plural(none.length, 'пар', 'пара', 'парова')}</summary><ul class="sd-plain">${none.map((p) => `<li>${esc(name(p.a))} и ${esc(name(p.b))}</li>`).join('')}</ul><p class="sd-muted">То значи само да је нема у нашим записима.</p></details>` : '');
    }
    const sources = (list) => `<ol class="st-src">${list.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.publisher || 'Извор')}: ${esc(s.title)}</a> <span class="st-meta">${s.published ? `објављено ${esc(day(s.published))}` : 'датум објаве није забележен'}${s.checked ? `, прочитано ${esc(day(s.checked))}` : ''}</span></li>`).join('')}</ol>`;
    const more = (list) => (list.length ? `<details><summary>${list.length} ${plural(list.length, 'извор', 'извора', 'извора')}</summary>${sources(list)}</details>` : '');
    function same() {
      if (model.pins.filter((p) => type(p.id) === 'person').length < 2) return;
      $('st-isto').innerHTML = `<h2>Исто време, исто место</h2>${model.same.map((s) => `<div class="st-same${s.sure ? '' : ' maybe'}"><p><b>${esc(s.body)}</b>: ${esc(stop(s.when))}</p>${s.who.map((w) => `<p>${esc(w.name)}: ${w.posts.map(esc).join('; ')}</p>`).join('')}${more(s.src)}</div>`).join('') || '<p>Нису забележени у истом телу у исто време.</p>'}`
        + '<p class="sd-muted">Рачунају се само дани које оба записа сигурно покривају. Заједнички мандат показује да су били у истом телу, не да су нешто заједно одлучили.</p>';
    }
    function time() {
      const rows = model.rows, years = new Map();
      for (const r of rows) { const y = r.w.a.slice(0, 4); if (!years.has(y)) years.set(y, []); years.get(y).push(r); }
      if (!rows.length) return;
      let before = null;
      const several = (list) => new Set(list.flatMap((r) => r.pins)).size > 1, both = [...years].filter(([, list]) => several(list)).map(([y]) => y), open = new Set(both.length ? both.slice(-3) : [[...years.keys()].pop()]);
      const html = [...years].map(([y, list]) => `<details${open.has(y) ? ' open' : ''}><summary><b>${y}.</b> <span class="st-meta">${list.length} ${plural(list.length, 'запис', 'записа', 'записа')}${several(list) ? ', више закачених' : ''}</span></summary><ol>${list.map((r) => {
        const g = E.gap(before, r); before = r;
        return `${g === null ? '' : `<li class="gap">${g ? `${g} ${plural(g, 'дан', 'дана', 'дана')} касније` : 'истог дана'}</li>`}<li><div>${r.pins.map((p) => `<span class="st-no" title="${esc(name(p))}">${model.no(p)}</span>`).join('')}</div><div><p><time>${esc(r.w.o)}</time> <span class="st-meta">${esc(r.kind)}${r.level ? `, ${SHORT[r.level]}` : ''}</span></p><p>${esc(r.text)}</p>${r.note ? `<p class="st-meta">${esc(r.note)}</p>` : ''}${more(r.src)}</div></li>`;
      }).join('')}</ol></details>`).join('');
      $('st-vreme').innerHTML = `<h2>Заједничка временска линија</h2><p class="st-warn">Страна само ређа датуме један поред другог. То што се нешто десило после нечег другог не значи да се десило због тога.</p><p class="sd-muted">Број испред записа показује на кога се односи: ${model.pins.map((p, i) => `<span class="st-no">${i + 1}</span> ${esc(p.name)}`).join(', ')}. Отворене су најновије године у којима записе има више закачених.</p>${years.size > 3 ? '<p><button type="button" class="sd-soft" data-godine>Отвори све године</button></p>' : ''}<div class="st-years">${html}</div>`;
    }
    const ask = (id, e) => `<a href="${id ? `trazi.html?predmet=${encodeURIComponent(id)}` : 'trazi.html'}">Затражи документ</a><a href="nadlezni.html${e === 'contract' ? '?problem=namesten-tender' : e === 'case' ? '?problem=sud-kasni' : ''}">Ко је надлежан</a>`;
    function unknown() {
      const h = model.holes, parts = [], flat = [];
      const block = (title, list, about) => { if (list.length) parts.push(`<details${parts.length < 2 ? ' open' : ''}><summary>${esc(title)}: ${list.length}</summary>${about ? `<p class="sd-muted">${about}</p>` : ''}<ul class="st-holes">${list.join('')}</ul></details>`); };
      const row = (what, paper, links) => { flat.push(`${what} Документ који би то решио: ${paper}.`); return `<li><p>${esc(what)}</p><p class="st-meta">Документ који би то решио: ${esc(paper)}.</p>${links}</li>`; };
      block('Закачено без иједне везе', h.alone.map((x) => row(`${name(x.id)}: нема забележене везе ни са једним другим записом на столу.`, 'уговор, решење о именовању или извод из регистра у коме стоје оба имена', ask('', ''))), 'Празно место у нашим записима није доказ да везе нема.');
      block('Поступци без познатог исхода', h.open.filter((x) => !x.none).map((x) => row(`${name(x.id)}: ${x.stage ? `последња позната фаза је „${x.stage}“` : 'фаза поступка није прегледана'}. ${x.known}`.trim(), 'одлука тужилаштва или суда', ask(x.ask ? x.id.slice(2) : '', 'case'))));
      block('Шта предмет сам оставља отвореним', h.open.filter((x) => x.none && x.known).map((x) => row(`${name(x.id)}: ${x.known}`, 'уговор, одлука или извештај органа о коме је реч', ask(x.ask ? x.id.slice(2) : '', ''))), 'У овим предметима у запису нема поступка пред тужилаштвом или судом.');
      const tie = (r) => row(`${r.names[0]} и ${r.names[1]}: ${stop(r.t.t)}`, r.paper, `<button type="button" class="st-line" data-line="${esc([r.e.a, r.e.b].sort().join('|'))}">Отвори везу</button> ${ask(r.ask, r.e.kind)}`);
      block('Спорне везе', h.claims.map(tie));
      block('Везе без датума', h.undated.map(tie), 'Без датума се не зна да ли је веза постојала у време других догађаја на столу.');
      block('Везе са само једним издавачем извора', h.single.map(tie), 'Један извор може да буде сасвим поуздан, али га нико други у запису не потврђује.');
      model.gaps = flat;
      $('st-rupe').innerHTML = `<h2>Шта не знамо</h2>${parts.join('') || '<p>По правилима овог стола нема отворених ставки. То не значи да се све зна.</p>'}`;
    }
    function dialog(key) {
      const l = model?.lines.find((x) => x.key === key), d = $('st-prozor');
      if (!l) return;
      const side = (id) => (G.offered(id) || E.isCase(id) ? `<a href="${esc(link(id, type(id)))}">${esc(name(id))}</a>` : esc(name(id)));
      d.innerHTML = `<div class="sd-head"><h2 id="st-prozor-naslov" tabindex="-1">${side(l.a)} и ${side(l.b)}</h2><button type="button" data-zatvori>Затвори</button></div>${l.edges.map((e) => {
        const t = model.detail(e);
        if (!t) return '<section><p>Текст ове везе није учитан. Освежи страницу.</p></section>';
        return `<section><p><b>${esc(t.t)}</b><span class="st-lvl lv-${t.level}">${esc(E.LEVELS[t.level])}</span></p>${t.ps ? `<p>${esc(t.ps)}</p>` : ''}${t.o ? `<p>${esc(t.o)}</p>` : ''}
          <p class="st-meta">${e.kind === 'case' ? 'Улога је описана у запису предмета. Бити у предмету не значи кривицу.' : t.pt ? `Време по извору: ${esc(stop(t.pt))}` : 'Време није забележено.'} ${esc(REVIEW[t.r] || '')}</p>
          <h3>${t.whole ? 'Извори целог предмета' : 'Извор'}</h3>${sources(t.src)}<p class="st-meta">Документ који би ово потврдио: ${esc(E.PAPER[e.kind])}.</p><p class="sd-tools">${ask(e.kind === 'case' && G.data.ask.includes(e.b.slice(2)) ? e.b.slice(2) : '', e.kind)}</p></section>`;
      }).join('')}`;
      d.showModal(); d.querySelector('h2').focus();
    }
    function save() {
      const now = new Date(), made = now.toLocaleDateString('sr-Cyrl-RS', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/Belgrade' });
      const url = win.URL.createObjectURL(new win.Blob([dossier(model, picture(820), win.location.href, made)], { type: 'text/html;charset=utf-8' })), a = doc.createElement('a');
      a.href = url; a.download = `istrazni-sto-${now.toISOString().slice(0, 10)}.html`; doc.body.append(a); a.click(); a.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 10000);
      say('Сачувана је једна датотека са сликом, везама и изворима. Отвара се у прегледачу и без интернета.');
    }

    const q = $('st-q');
    q.addEventListener('input', suggest); q.addEventListener('focus', () => q.value && suggest());
    q.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if ($('st-predlozi').hidden) suggest(); mark(pick + (ev.key === 'ArrowDown' ? 1 : pick < 0 ? 0 : -1)); } else if (ev.key === 'Escape') close();
    });
    $('st-forma').addEventListener('submit', (ev) => { ev.preventDefault(); if (!$('st-predlozi').hidden) choose(Math.max(0, pick)); });
    $('st-predlozi').addEventListener('mousedown', (ev) => ev.preventDefault());
    $('st-predlozi').addEventListener('click', (ev) => { const li = ev.target.closest('[data-i]'); if (li) choose(Number(li.dataset.i)); });
    doc.addEventListener('click', (ev) => {
      const t = ev.target.closest('[data-line],[data-skini],[data-zatvori],[data-godine]');
      if (!ev.target.closest('#st-forma')) close();
      if (!t) return;
      if (t.dataset.line) dialog(t.dataset.line); else if (t.dataset.skini) { go(pinsNow().filter((p) => p !== t.dataset.skini)); q.focus(); } else if ('godine' in t.dataset) { doc.querySelectorAll('#st-vreme details').forEach((d) => { if (d.querySelector('summary b')) d.open = true; }); } else $('st-prozor').close();
    });
    // The skip link must not replace the board in the address.
    doc.querySelector('.sd-skip').addEventListener('click', (ev) => { ev.preventDefault(); $('st-sto').focus(); $('st-sto').scrollIntoView(); });
    $('st-tabla').addEventListener('keydown', (ev) => { const g = ev.target.closest('g[data-line]'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); dialog(g.dataset.line); } });
    $('st-prozor').addEventListener('click', (ev) => { if (ev.target === $('st-prozor')) $('st-prozor').close(); });
    $('st-ocisti').addEventListener('click', () => { go([]); q.focus(); });
    $('st-sacuvaj').addEventListener('click', () => model && save());
    $('st-veza').addEventListener('click', async () => { try { await win.navigator.clipboard.writeText(win.location.href); say('Веза је копирана. Ко је отвори, види исти сто.'); } catch { say(win.location.href); } });
    win.addEventListener('popstate', () => G && show()); win.addEventListener('hashchange', () => G && show());
    let wait = 0;
    win.addEventListener('resize', () => { win.clearTimeout(wait); wait = win.setTimeout(() => { if (model && $('st-tabla').clientWidth !== shown) board(); }, 150); });

    return Promise.all([json('sto-data/graf.json'), json('sklopi-podaci/indeks.json'), Promise.resolve(T()?.ready?.()).catch(() => {})]).then(([data, idx]) => {
      G = E.graph(data);
      base = C.searchable(idx).map((r) => ({ ...r, key2: r.k === 'p' ? `p:${r.id}` : r.id }));
      index = new Map(base.map((r) => [r.key2, r]));
      suggest();
      return show();
    }).catch(() => say('Записи нису учитани. Провери мрежу и освежи страницу.'));
  }
  return { start, draw, dossier, wrap };
}));
