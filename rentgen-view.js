/* „Рентген чланка": the page. Recognition and the record are in rentgen-engine.js; here only drawing and the address.
   The text lives in the textarea and in memory. It is never stored, sent or written into the address.
   From another page or app it comes only as a message (take), and is read only after the reader has seen what came. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./rentgen-engine.js') : root.RentgenEngine, typeof module === 'object' && module.exports ? require('./vlast-engine.js') : root.VlastEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.RentgenView = api; api.mount(root); }
}(typeof self === 'undefined' ? this : self, (E, V) => {
  'use strict';
  const EXAMPLES = [
    'Оптужница за тринаест лица\n17. септембар 2025.\n\nВише јавно тужилаштво у Новом Саду подигло је измењену оптужницу против тринаест лица због пада надстрешнице на Железничкој станици. Међу окривљенима су некадашњи министар Горан Весић и Анита Димоски.\n\nНадстрешница се срушила 1. новембра 2024. године и усмртила 16 особа. Оптужница је раније враћана на допуну истраге. О потврђивању оптужнице одлучује суд. Кривица није утврђена ни Весићу ни осталима.',
    'Istraga o nabavkama EPS-a\n13. 2. 2025.\n\nViše javno tužilaštvo u Beogradu saopštilo je da je pokrenulo istragu protiv 15 lica zbog sumnji u zloupotrebu nabavki EPS-a od 2018. do 2021. godine. Među osumnjičenima je Milorad Grčić.\n\nIstraga nije presuda. Grčić i ostali osumnjičeni imaju pravo da iznesu odbranu. Državna revizorska institucija ranije je proveravala poslovanje javnih preduzeća.',
  ];
  const KIND = {a: 'особа', o: 'установа', p: 'предмет', m: 'општина'};
  const LEVEL = {c: 'чињеница по извору', n: 'приписани навод', s: 'спорно', z: 'закључак', h: 'сумња', u: 'ниво није уписан'};
  const STEP = {complaint: 'пријава', investigation: 'истражна радња', indictment: 'радња у вези с оптужницом', hearing: 'судска процесна радња', ruling: 'судска одлука', closure: 'обустава или одбацивање'};
  const OUTCOME = {UNKNOWN: 'Правни исход није утврђен у прегледаним изворима.', NOT_APPLICABLE: '', CONVICTED_FINAL: 'Правноснажна осуда у предмету.', ACQUITTED_FINAL: 'Правноснажно ослобађање у предмету.', DISMISSED: 'Поступак обустављен или пријава одбачена.'};
  const ACTING = {vd: 'вршилац дужности', po: 'председник привременог органа'};
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const dot = (v) => (/[.!?…]$/.test(v) ? v : `${v}.`);
  const low = (v) => (/^\p{Lu}\p{Ll}/u.test(v) ? v[0].toLowerCase() + v.slice(1) : v);
  const site = (k, id) => `index.html#/${{a: 'osoba', o: 'subjekt', p: 'slucaj', m: 'opstina'}[k]}/${encodeURIComponent(id)}`;

  function draw(record) {
    const cite = (ids, all = false) => {
      const rows = [...new Set(ids || [])].map((i) => record.s[i]).filter((s) => s && /^https?:\/\/[^\s"'<>]+$/.test(s[3]));
      // Compact mentions keep their existing three-source limit; the full case
      // card also exposes the remaining explicitly projected case citations.
      const shown = rows.slice(0, 3);
      if (all) for (const s of rows.slice(3)) {
        try { const url = new URL(s[3]); if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !s[3].includes('\\')) shown.push(s); } catch (_) {}
      }
      return shown.length ? ` <span class="rg-src">Извор: ${shown.map((s) => `<a href="${esc(s[3])}" target="_blank" rel="noopener noreferrer" title="${esc(s[0])}">${esc(s[1] || 'извор')}${s[2] ? `, ${V.srDate(s[2])}` : ''}</a>`).join('; ')}</span>` : '';
    };
    const state = (f) => (f.why === 'posle-snimka' || f.why === 'posle-vlade' ? 'последње познато стање' : f.conflict ? 'записи се разликују' : f.s === 'c' ? 'потврђено записом' : f.s === 'o' ? 'престанак није забележен' : 'несигурно за тај дан');
    const func = (f) => `<li><b>${esc(f.title)}</b>${f.acting ? `, ${ACTING[f.acting]}` : ''}<br><span class="rg-muted">${esc(f.period)}</span> <span class="rg-tag ${f.s}">${state(f)}</span>${cite(f.src)}</li>`;
    const caseLink = (id, title) => `<a href="${site('p', id)}">${esc(title)}</a>`;
    const step = (s) => `<b>${V.srDate(s.date)}</b> ${s.kind ? `${STEP[s.kind] || ''}${s.text ? ': ' : '.'}` : ''}${s.text ? esc(dot(s.text)) : ''}${s.level && s.level !== 'c' && s.level !== 'u' ? ` <span class="rg-tag">${LEVEL[s.level]}</span>` : ''}${cite(s.src)}`;
    return {cite, func, caseLink, step};
  }

  /* One card: person, body, case or municipality. */
  function card(ix, record, board, k, id, day, extra = {}) {
    const d = draw(record), many = (rows, make, n) => `<ul class="rg-list">${rows.slice(0, n).map(make).join('')}</ul>${rows.length > n ? `<details><summary>Још ${rows.length - n}</summary><ul class="rg-list">${rows.slice(n).map(make).join('')}</ul></details>` : ''}`;
    const inCases = (rows) => (rows.length ? many(rows, (c) => { const s = E.lastStep(record.c[c.id]); return `<li>${d.caseLink(c.id, ix.cs.get(c.id)[1])}<br>Улога у запису: ${esc(dot(c.role))}${record.c[c.id].st ? `<br><span class="rg-muted">Стање:</span> ${esc(dot(record.c[c.id].st))}` : ''}${s ? `<br><span class="rg-muted">${s.step ? 'Последњи институционални корак' : 'Последњи забележен догађај'}:</span> ${d.step(s)}` : ''}</li>`; }, 4) : '<p class="rg-muted">Досије нема предмет у ком се појављује.</p>');
    const casesOf = (who) => Object.entries(record.c).flatMap(([c, row]) => row.p.filter((p) => p[0] === who).map((p) => ({id: c, role: p[1]})));
    if (k === 'a') {
      const p = ix.person.get(id), r = record.p[id], on = E.functionsOn(record, board, id, day);
      return `<p class="rg-kicker">Особа</p><h3>${esc(p[1])}</h3>${r[0] ? `<p>${esc(dot(r[0]))}${r[1] ? ` <span class="rg-muted">Стање на дан ${V.srDate(r[1])}</span>` : ''}</p>` : ''}
        <h4>Функције на дан ${V.srDate(day)}</h4>${!board ? '<p class="rg-muted">Табла функција није учитана.</p>' : on.length ? `<ul class="rg-list">${on.map(d.func).join('')}</ul>` : '<p class="rg-muted">За тај дан није забележена јавна функција. То не значи да је није било.</p>'}
        <h4>Предмети</h4>${inCases(casesOf(id))}
        ${extra.picked ? '<p class="rg-note">Потврдио си да је реч о овој особи. Текст то сам не каже.</p>' : ''}${p[2][0][1] === 1 ? '<p class="rg-note">У регистру функционера постоји и запис са истим именом. Није потврђено да је то иста особа, па његови подаци нису додати.</p>' : ''}
        <p><a class="rg-link" href="${site('a', id)}">Отвори профил</a></p>`;
    }
    if (k === 'o') { const o = ix.org.get(id), r = record.o[id]; return `<p class="rg-kicker">${{s: 'Странка', f: 'Фирма'}[o[2]] || 'Установа'}</p><h3>${esc(o[1])}</h3>${r[0] ? `<p>${esc(dot(r[0]))}</p>` : ''}<h4>Предмети</h4>${inCases(casesOf(id))}<p><a class="rg-link" href="${site('o', id)}">Отвори запис</a></p>`; }
    if (k === 'p') {
      const c = ix.cs.get(id), r = record.c[id], s = E.lastStep(r);
      return `<p class="rg-kicker">Предмет</p><h3>${esc(c[1])}</h3><p><b>Стање:</b> ${esc(dot(r.st || 'није уписано'))}${r.as ? ` <span class="rg-muted">На дан ${V.srDate(r.as)}</span>` : ''} ${OUTCOME[r.o] || ''}</p>
        ${s ? `<h4>${s.step ? 'Последњи институционални корак' : 'Последњи забележен догађај'}</h4><p>${d.step(s)}</p>` : ''}${r.p.length ? `<h4>Актери и улоге у запису</h4>${many(r.p, ([who, role]) => { const p = ix.person.get(who) || ix.org.get(who); return `<li><a href="${site(ix.person.has(who) ? 'a' : 'o', who)}">${esc(p[1])}</a>: ${esc(dot(role))}</li>`; }, 6)}` : ''}
        <p>${d.cite(r.s, true)}</p><p class="rg-acts"><a class="rg-link" href="${site('p', id)}">Отвори предмет</a>${r.r ? `<a class="rg-link" href="trazi.html?predmet=${encodeURIComponent(id)}">Затражи документ</a>` : ''}</p>`;
    }
    const m = ix.town.get(id);
    return `<p class="rg-kicker">Општина или град</p><h3>${esc(m[1])}</h3><p>Досије има страну ове општине са регистрима и записима.</p><p><a class="rg-link" href="${site('m', id)}">Отвори страну општине</a></p>`;
  }

  /* The text back, with marks. Where a name stands inside a longer phrase, the shorter mark wins on its own letters. */
  function marked(text, hits, open) {
    const cuts = [...new Set([0, text.length, ...hits.flatMap((h) => [h.from, h.to]), ...[...text.matchAll(/\n+/g)].flatMap((m) => [m.index, m.index + m[0].length])])].sort((a, b) => a - b);
    let out = '<p>', prev = -1;
    for (let i = 0; i + 1 < cuts.length; i += 1) {
      const [a, b] = [cuts[i], cuts[i + 1]], piece = text.slice(a, b);
      if (/^\n+$/.test(piece)) { if (prev >= 0) out += '</mark>'; prev = -1; out += '</p><p>'; continue; }
      const on = hits.map((h, n) => [h, n]).filter(([h]) => h.from <= a && h.to >= b).sort((x, y) => (x[0].to - x[0].from) - (y[0].to - y[0].from));
      const n = on.length ? on[0][1] : -1;
      if (n !== prev) {
        if (prev >= 0) out += '</mark>';
        if (n >= 0) { const h = hits[n]; out += `<mark class="rg-m ${h.k}${open(h) ? ' q' : ''}" role="button" tabindex="0" data-h="${n}">`; }
        prev = n;
      }
      out += esc(piece);
    }
    return `${out}${prev >= 0 ? '</mark>' : ''}</p>`.replace(/<p>\s*<\/p>/g, '');
  }

  function summary(ix, r) {
    const parts = [[r.people.length, 'особа', 'особе', 'особа'], [r.orgs.length, 'установа', 'установе', 'установа'], [r.named.length, 'предмет', 'предмета', 'предмета'], [r.towns.length, 'општина', 'општине', 'општина']].filter((x) => x[0]).map(([n, a, b, c]) => `${n} ${plural(n, a, b, c)}`);
    const n = r.pairs.length, both = r.pairs.filter((p) => p.cases.length).length;
    return `<p class="rg-big">${parts.length ? `Препознато: ${parts.join(', ')}.` : 'Ниједно име из овог текста није препознато у запису.'}${n ? ` У запису је ${n} ${plural(n, 'повезан пар', 'повезана пара', 'повезаних парова')}${both ? `, од тога ${both} кроз исти предмет` : ''}.` : ''}${r.open.length ? ` За ${r.open.length} ${plural(r.open.length, 'име', 'имена', 'имена')} треба твоја потврда.` : ''}</p>`;
  }
  const more = (rows, n, name) => (rows.length <= n ? rows.join('') : `${rows.slice(0, n).join('')}<li class="rg-more"><details><summary>Прикажи још ${rows.length - n} ${name}</summary><ul class="rg-list">${rows.slice(n).join('')}</ul></details></li>`);

  function page(ix, record, board, found, r, shared) {
    const d = draw(record), out = [summary(ix, r)];
    const chip = (k, id, name, times) => `<button type="button" class="rg-chip ${k}" data-k="${k}" data-id="${esc(id)}">${esc(name)}${times > 1 ? ` <small>×${times}</small>` : ''}</button>`;
    const chips = [...r.people.map((p) => chip('a', p.id, p.name, p.times)), ...r.named.map((c) => chip('p', c.id, c.title, c.times)), ...r.orgs.map((o) => chip('o', o.id, o.name, o.times)), ...r.towns.map((m) => chip('m', m.id, m.name, m.times))];
    if (chips.length) out.push(`<div class="rg-chips" role="group" aria-label="Препознато, отвори картицу">${chips.join('')}</div>`);
    if (r.open.length) out.push(`<section class="rg-open" aria-label="Нејасна имена"><h2>О коме је реч?</h2><ul class="rg-list">${r.open.map((o) => {
      const who = o.ids.map((i) => ix.person.get(i));
      const why = o.unsure === 'imenjak' ? `Више особа са овим именом.${o.others ? ` У регистру функционера ${plural(o.others, 'је', 'су', 'је')} још ${o.others} ${plural(o.others, 'запис', 'записа', 'записа')} са истим именом.` : ''}` : 'Име је често, а текст не каже да је реч о особи из записа.';
      return `<li><b>${esc(who[0][1])}</b>. ${why} Подаци се не приказују док не потврдиш.<div class="rg-acts">${who.map((p) => `<button type="button" data-potvrdi="${esc(p[0])}">Реч је о: ${esc(p[1])}${record.p[p[0]][0] ? `, ${esc(low(record.p[p[0]][0]).slice(0, 90))}` : ''}</button>`).join('')}</div></li>`;
    }).join('')}</ul></section>`);
    const join = E.joinHref(r.sure), cases = [...r.named, ...r.shared].filter((c) => record.c[c.id].r);
    if (r.sure.length) out.push(`<div class="rg-acts rg-do">${join ? `<a class="rg-link" href="${join}">Склопи досије о њима</a>` : ''}${cases.slice(0, 2).map((c) => `<a class="rg-link" href="trazi.html?predmet=${encodeURIComponent(c.id)}">Затражи документ${cases.length > 1 ? `: ${esc(c.title.length > 44 ? c.title.slice(0, 42).replace(/\s\S*$/, '') + '…' : c.title)}` : ''}</a>`).join('')}<button type="button" data-radi="veza">Копирај везу</button><button type="button" data-radi="izvori">Копирај изворе</button><button type="button" data-radi="stampa">Одштампај</button></div><p class="rg-muted">Веза садржи само ознаке препознатих и датум. Текста у њој нема.</p>`);

    const miss = r.missing.map((m) => (m.k === 'funkcija' ? `<li><b>${esc(m.name)}</b> на дан ${V.srDate(r.day)}: ${esc(dot(low(m.title) + (m.acting ? `, ${ACTING[m.acting]}` : '')))} <span class="rg-muted">${esc(m.period)}</span>${d.cite(m.src)}</li>`
      : m.k === 'predmet' ? `<li>${esc(m.who.slice(0, 4).join(', '))}: ${m.who.length > 4 ? 'и други ' : ''}у истом предмету ${d.caseLink(m.id, m.title)}.${d.cite(m.src)}</li>`
        : `<li>${d.caseLink(m.id, m.title)}: ${m.step.step ? 'последњи институционални корак' : 'последњи забележен догађај'}${m.after ? ', после датума чланка' : ''}. ${d.step(m.step)}${m.status ? `<br><span class="rg-muted">Стање у запису${m.asOf ? `, ${V.srDate(m.asOf)}` : ''}:</span> ${esc(dot(m.status))}` : ''}</li>`));
    out.push(`<section class="rg-miss"><h2>Шта у тексту не пише</h2>${shared ? '<p>Отворен је списак без текста, па овде стоји све што запис има о њима.</p>' : miss.length ? '<p>У запису постоји, у налепљеном тексту није нађено. То није замерка чланку.</p>' : ''}${miss.length ? `<ul class="rg-list">${more(miss, 7, plural(miss.length - 7, 'запис', 'записа', 'записа'))}</ul>` : '<p class="rg-muted">Нема записа који би овде стајао.</p>'}</section>`);

    if (r.pairs.length) {
      const pairs = r.pairs.map((p) => `<li><b>${esc(p.a.name)}</b> и <b>${esc(p.b.name)}</b><ul>${p.cases.map((c) => `<li>Исти предмет: ${d.caseLink(c.id, c.title)}. <span class="rg-muted">${esc(p.a.name)}: ${esc(dot(low(c.a)))} ${esc(p.b.name)}: ${esc(dot(low(c.b)))}</span>${d.cite(record.c[c.id].s.slice(0, 2))}</li>`).join('')}${p.ties.slice(0, 4).map((t) => `<li>Забележена веза: ${esc(dot(t.label))}${t.period ? ` <span class="rg-muted">${esc(dot(t.period))}</span>` : ''} <span class="rg-tag">${LEVEL[t.level]}</span>${d.cite(t.src)}</li>`).join('')}</ul></li>`);
      out.push(`<section><h2>Ко је с ким у запису</h2><p class="rg-muted">Исти предмет или веза значи само да запис помиње обоје. Улоге се разликују.</p><ul class="rg-list rg-pairs">${more(pairs, 5, plural(pairs.length - 5, 'пар', 'пара', 'парова'))}</ul></section>`);
    }
    if (!shared) {
      const sure = new Set(r.sure.map((x) => `${x.k}.${x.id}`));
      out.push(`<section><h2>Текст са ознакама</h2><p class="rg-legend">${Object.entries(KIND).map(([k, v]) => `<span class="rg-m ${k}">${v}</span>`).join(' ')} <span class="rg-m a q">нејасно име</span></p><div id="rg-obelezen" class="rg-text" translate="no">${marked(found.text, found.hits, (h) => h.unsure && !h.ids.some((i) => sure.has(`a.${i}`)))}</div></section>`);
      const uniq = (rows) => [...new Set(rows)];
      const a = uniq(found.amounts.map((x) => x.raw)), t = uniq(found.dates.map((x) => x.raw));
      if (a.length || t.length) out.push(`<section><h2>Износи и датуми у тексту</h2><p class="rg-muted">Пописани онако како су написани. Нису проверавани.</p><dl class="rg-facts" translate="no">${a.length ? `<dt>Износи</dt><dd>${a.map(esc).join('; ')}</dd>` : ''}${t.length ? `<dt>Датуми</dt><dd>${t.map(esc).join('; ')}</dd>` : ''}</dl></section>`);
    }
    return out.join('');
  }

  /* Sources of everything the page has shown, numbered, as plain text. */
  function bibliography(record, r, today, url) {
    const ids = [...r.people.flatMap((p) => p.on.flatMap((f) => f.src)), ...r.pairs.flatMap((p) => [...p.ties.flatMap((t) => t.src), ...p.cases.flatMap((c) => record.c[c.id].s.slice(0, 2))]), ...r.missing.flatMap((m) => m.src), ...r.named.flatMap((c) => record.c[c.id].s)];
    const seen = new Set(), rows = url ? [`Чланак: ${url}`] : [];
    for (const i of ids) { const s = record.s[i]; if (!s || !s[3] || seen.has(s[3])) continue; seen.add(s[3]); rows.push(`${seen.size}. ${s[0]}${s[1] ? `. ${s[1]}` : ''}${s[2] ? `, ${V.srDate(s[2])}` : '.'} ${s[3]}`); }
    return `Извори, Досије, преузето ${V.srDate(today)}\n${rows.join('\n')}`;
  }

  /* The button for the bookmarks bar. It opens this page and, when the page says it is listening, hands the text over in a
     message to this site alone. Nothing of the text or of the address of the news goes into a URL. */
  function bookmarklet(base) {
    const run = function (B) { let s = String(getSelection()), d = document, day = ''; if (s.trim().length < 40) { let box = d.body, most = 0; d.querySelectorAll('article,[itemprop=articleBody],main').forEach((e) => { let n = 0; e.querySelectorAll('p').forEach((p) => { n += p.innerText.length; }); if (n > most) { most = n; box = e; } }); const rows = [...box.querySelectorAll('h1,h2,h3,p,li')].map((e) => e.innerText.trim()).filter((x) => x.length > 3), h = d.querySelector('h1'); if (h && !rows.includes(h.innerText.trim())) rows.unshift(h.innerText.trim()); s = rows.join('\n\n'); } const m = d.querySelector('meta[property="article:published_time"]'), t = d.querySelector('time[datetime]'); day = ((m && m.content) || (t && t.getAttribute('datetime')) || '').slice(0, 10); const O = new URL(B).origin, w = open(B + '#prima'); if (!w) return; const hear = function (e) { if (e.source !== w || e.origin !== O || e.data !== 'dosije-cekam') return; removeEventListener('message', hear); w.postMessage({dosije: 1, tekst: s.slice(0, 60000), dan: day, adresa: location.origin + location.pathname}, O); }; addEventListener('message', hear); };
    return `javascript:(${run.toString().replace(/\s+/g, ' ')})(${JSON.stringify(base)})`.replace(/%/g, '%25');
  }

  /* A message from another window or from the share worker: only the known fields, only strings, within the size. */
  const LINKS = /(?:https?:\/\/|www\.)\S+/gi;
  function take(data, today) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.tekst !== 'string') return {error: 'oblik'};
    if (data.tekst.length > E.MAX_TEXT) return {error: 'velicina'};
    for (const key of ['dan', 'adresa', 'naslov']) if (data[key] !== undefined && (typeof data[key] !== 'string' || data[key].length > 2000)) return {error: 'oblik'};
    const clean = (v) => v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
    const text = clean(data.tekst), title = clean(data.naslov || ''), words = text.replace(LINKS, ' ').replace(/\s+/g, ' ').trim();
    if (!text && !title && !data.adresa) return {error: 'prazno'};
    let url = '';
    try { const u = new URL(data.adresa || (text.match(LINKS) || [''])[0]); if (/^https?:$/.test(u.protocol) && u.href.length <= 500) url = u.origin + u.pathname; } catch { /* no address */ }
    const day = V.isDay(data.dan) && data.dan >= '2000-01-01' && data.dan <= today ? data.dan : '';
    const full = title && words.length >= 200 && !text.startsWith(title) ? `${title}\n\n${text}` : text;
    return {text: words ? full.slice(0, E.MAX_TEXT) : title, day, url, few: words.length < 200};
  }

  function mount(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    if (!$('rg-forma')) return null;
    const today = new Date(win.Date.now()).toLocaleDateString('sv-SE', {timeZone: 'Europe/Belgrade'});
    const box = $('rg-tekst'), dan = $('rg-dan'), nalaz = $('rg-nalaz'), karta = $('rg-karta');
    let ix = null, record = null, board = null, found = null, last = null, picked = [], shared = false, url = '', back = null, ready = null, typed = false, arrived = null;
    // The newest reader action owns any result, focus, source URL and status after loading.
    let readGeneration = 0, pendingRead = null;
    dan.max = today; dan.value = today;
    let told = false;
    const say = (text) => { told = true; $('rg-poruka').textContent = text; };
    const get = (name) => win.fetch(name).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
    const first = get('rentgen-data/osnova.json').then((data) => { ix = E.prepare(data); if (!told) say('Спремно. Налепи текст или пробај пример.'); });
    const load = () => { ready = ready || Promise.all([first, get('rentgen-data/zapis.json'), get('vlast-data/osnova.json').catch(() => null)]).then(([, z, v]) => { board = v ? V.prepare(v) : null; record = z; E.connect(ix, z, board); }).catch((error) => { ready = null; throw error; }); return ready; };
    const fail = () => say('Запис није учитан. Провери везу са интернетом и покушај поново.');
    first.catch(() => { if (!readGeneration) fail(); });
    box.addEventListener('focus', () => load().catch(() => {}), {once: true});

    const keep = () => { const address = found && last ? E.encode(last.sure, last.day) : ''; try { win.history.replaceState(null, '', address ? `#${address}` : win.location.pathname + win.location.search); } catch { /* the page works without it */ } };
    function show(focus) {
      last = E.report(ix, record, board, found, dan.value || today, picked);
      nalaz.innerHTML = page(ix, record, board, found, last, shared);
      nalaz.hidden = false;
      close();
      keep();
      say(shared ? 'Отворен је дељени списак. Текст чланка није део везе.' : `Прочитано ${found.tokens.length} ${plural(found.tokens.length, 'реч', 'речи', 'речи')}.`);
      if (focus) { nalaz.focus({preventScroll: true}); nalaz.scrollIntoView({block: 'start'}); }
    }
    async function read(day, articleUrl) {
      const generation = ++readGeneration;
      if (!box.value.trim()) { say('Прво налепи текст.'); box.focus(); return; }
      pendingRead = generation;
      say('Читање текста…');
      try { await load(); } catch { if (generation === readGeneration) { pendingRead = null; fail(); } return; }
      if (generation !== readGeneration) return;
      pendingRead = null;
      if (articleUrl !== undefined) url = articleUrl;
      picked = []; shared = false;
      found = E.scan(ix, box.value);
      const auto = day && day <= today ? {day, how: 'stranica'} : E.articleDate(found, today);
      if (!typed) dan.value = auto.day;
      $('rg-dan-kako').textContent = typed ? 'Датум си изабрао сам.' : {red: 'Датум је прочитан из реда на почетку или на крају текста. Провери га.', poslednji: 'Узет је најкаснији пун датум у тексту. Провери га, чланак може бити новији.', danas: 'У тексту нема пуног датума, па је узет данашњи. Промени га ако је чланак старији.', stranica: 'Датум је преузет са странице чланка.'}[auto.how];
      show(true);
    }
    function clear() {
      ++readGeneration;
      box.value = ''; found = null; last = null; picked = []; typed = false; url = ''; shared = false;
      nalaz.innerHTML = ''; nalaz.hidden = true; $('rg-stampa').innerHTML = ''; drop(); close(); dan.value = today; keep();
      $('rg-dan-kako').textContent = 'Датум се чита из текста. Можеш да га промениш.';
      say('Текст је обрисан.'); box.focus();
    }
    function close() { if (karta.hidden) return; karta.hidden = true; karta.innerHTML = ''; if (back && doc.contains(back)) back.focus({preventScroll: true}); back = null; }
    function openCard(html, from) {
      karta.innerHTML = `<div class="rg-sheet-top"><button type="button" class="rg-x" data-radi="zatvori">Затвори</button></div>${html}`;
      back = from; karta.hidden = false; karta.scrollTop = 0; karta.focus({preventScroll: true});
    }
    function press(el) {
      if (el.dataset.h !== undefined) {
        const h = found.hits[+el.dataset.h], mine = h.k === 'a' && h.unsure ? h.ids.find((i) => picked.includes(i)) : h.id;
        if (!mine) { const open = nalaz.querySelector('.rg-open'); if (open) { open.scrollIntoView({block: 'center'}); (open.querySelector(`[data-potvrdi="${h.ids[0]}"]`) || open).focus({preventScroll: true}); } return; }
        openCard(card(ix, record, board, h.k, mine, last.day, {picked: picked.includes(mine)}), el);
      } else openCard(card(ix, record, board, el.dataset.k, el.dataset.id, last.day, {picked: picked.includes(el.dataset.id)}), el);
    }
    async function copy(text, done) {
      try { await win.navigator.clipboard.writeText(text); say(done); } catch {
        openCard(`<h3>Копирај ручно</h3><textarea class="rg-copy" readonly rows="8" aria-label="Текст за копирање">${esc(text)}</textarea>`, doc.activeElement); karta.querySelector('textarea').select();
      }
    }
    function print() {
      $('rg-stampa').innerHTML = `<h2>Картице препознатих</h2>${last.sure.filter((x) => x.k !== 'm').map((x) => `<article>${card(ix, record, board, x.k, x.id, last.day, {})}</article>`).join('')}`;
      nalaz.querySelectorAll('details').forEach((x) => { x.open = true; });
      win.print();
    }

    $('rg-forma').addEventListener('submit', (e) => { e.preventDefault(); read(''); });
    $('rg-obrisi').addEventListener('click', clear);
    dan.addEventListener('change', () => { typed = !!dan.value; if (found && dan.value && V.isDay(dan.value) && dan.value <= today) { $('rg-dan-kako').textContent = 'Датум си изабрао сам.'; show(false); } });
    doc.querySelectorAll('[data-primer]').forEach((b) => b.addEventListener('click', () => { typed = false; url = ''; box.value = EXAMPLES[+b.dataset.primer]; read(''); }));
    box.addEventListener('input', () => {
      if (pendingRead === readGeneration) say('Текст је промењен. Покрени читање када будеш спреман.');
      ++readGeneration; typed = false; url = '';
    });
    doc.addEventListener('click', (e) => {
      const el = e.target.closest('[data-h],[data-k],[data-radi],[data-potvrdi]');
      if (!el) return;
      if (el.dataset.potvrdi) { picked.push(el.dataset.potvrdi); show(false); nalaz.focus({preventScroll: true}); say('Потврђено. Подаци су додати у налаз.'); return; }
      const act = el.dataset.radi;
      if (!act) press(el);
      else if (act === 'zatvori') close();
      else if (act === 'veza') copy(`${win.location.href.split('#')[0]}#${E.encode(last.sure, last.day)}`, 'Веза је копирана. Садржи само ознаке и датум, без текста.');
      else if (act === 'izvori') copy(bibliography(record, last, today, url), 'Извори су копирани.');
      else if (act === 'stampa') print();
    });
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('mark[data-h]')) { e.preventDefault(); press(e.target); }
    });
    const code = bookmarklet(new URL('rentgen.html', win.location.href).href.split(/[?#]/)[0]);
    $('rg-dugme').setAttribute('href', code);
    $('rg-dugme').addEventListener('click', (e) => { e.preventDefault(); say('Ово дугме превуци на траку са обележивачима, па га кликни на страници вести.'); });
    $('rg-dugme-kopiraj').addEventListener('click', () => copy(code, 'Код дугмета је копиран.'));

    /* What came from another window or app. It is shown first, as plain text; reading starts on the reader's word. */
    const drop = () => { arrived = null; const b = $('rg-stiglo'); if (b) { b.hidden = true; $('rg-stiglo-tekst').textContent = ''; } };
    function arrive(data, from) {
      const got = take(data, today), b = $('rg-stiglo');
      if (got.error) { say({oblik: 'Стигла је порука коју ова страна не разуме. Ништа није преузето. Копирај текст и налепи га.', velicina: 'Текст је предугачак и није преузет. Означи само део, копирај га и налепи.', prazno: 'Није стигао никакав текст. Копирај чланак и налепи га овде.'}[got.error]); return; }
      arrived = got;
      $('rg-stiglo-n').textContent = got.few ? 'Није стигао текст чланка' : 'Стигао је текст';
      $('rg-stiglo-ko').textContent = got.few ? `${from} Стигла је само веза или кратак текст. Ова страна не може да отвори други сајт и прочита га уместо тебе. Отвори чланак, означи текст, изабери „Копирај“, па га налепи у поље испод.` : `${from} Дужина: ${got.text.length.toLocaleString('sr-RS')} знакова. Погледај почетак, па одлучи.`;
      $('rg-stiglo-tekst').textContent = got.text.length > 700 ? `${got.text.slice(0, 700)}…` : got.text;
      $('rg-stiglo-tekst').hidden = !got.text;
      $('rg-stiglo-da').hidden = !got.text;
      $('rg-stiglo-da').textContent = got.few ? 'Ипак прочитај ово' : 'Прочитај';
      b.hidden = false; b.focus({preventScroll: true}); b.scrollIntoView({block: 'start'});
      say('');
    }
    $('rg-stiglo-da').addEventListener('click', async () => { const a = arrived; if (!a) return; drop(); typed = false; box.value = a.text; await read(a.day, a.url); });
    $('rg-stiglo-ne').addEventListener('click', () => { drop(); say('Стигли текст је одбачен.'); box.focus(); });
    /* Opened by the button on a news page: one message, only from the window that opened this one. */
    function listen() {
      const from = win.opener;
      if (!from) { say('Сајт са ког долазиш не дозвољава предају текста. Копирај чланак и налепи га овде.'); return; }
      const end = () => { win.removeEventListener('message', hear); win.clearTimeout(timer); try { win.opener = null; } catch { /* keep going */ } };
      const hear = (e) => { if (e.source !== from) return; end(); let host = ''; try { host = new URL(e.origin).host; } catch { /* a local file */ } arrive(e.data && e.data.dosije === 1 ? e.data : null, host ? `Послао га је сајт ${host}.` : 'Послала га је страна коју си отворио.'); };
      const timer = win.setTimeout(() => { end(); say('Текст није стигао. Копирај чланак и налепи га овде.'); }, 10000);
      win.addEventListener('message', hear);
      say('Чека се текст са странице…');
      from.postMessage('dosije-cekam', '*');                                      // says only that this page is ready
    }
    /* „Подели" on the phone: podela-sw.js holds the text and gives it once. */
    async function fetchShared() {
      say('Преузима се подељени текст…');
      let got = null;
      try {
        const reg = await win.navigator.serviceWorker.getRegistration('podela'), channel = new win.MessageChannel();
        got = await new Promise((done) => { channel.port1.onmessage = (e) => done(e.data); reg.active.postMessage('dosije-daj', [channel.port2]); win.setTimeout(() => done(null), 5000); });
      } catch { /* no worker */ }
      if (got) arrive(got, 'Поделио си га из друге апликације.'); else say('Подељени текст више није ту. Подели га поново или га налепи.');
    }

    /* The box on the home page (primopredaja.js): the reader already asked for this text to be read. */
    async function fromBox() {
      const got = await win.DOSIJE_PRIMOPREDAJA.arrived('rentgen.html');
      if (!got || typeof got.tekst !== 'string' || !got.tekst.trim()) { say('Текст са почетне стране више није ту. Налепи га овде.'); box.focus(); return; }
      typed = false; box.value = got.tekst.slice(0, E.MAX_TEXT);
      await read('');
    }

    async function fromAddress() {
      const hash = win.location.hash;
      if (win.DOSIJE_PRIMOPREDAJA && hash === win.DOSIJE_PRIMOPREDAJA.SIGN) { await fromBox(); return; }
      if (hash === '#prima' || hash === '#podeljeno') { try { win.history.replaceState(null, '', win.location.pathname + win.location.search); } catch { /* keep going */ } (hash === '#prima' ? listen : fetchShared)(); return; }
      if (!/[#&]s=/.test(hash)) return;
      const generation = ++readGeneration, current = () => generation === readGeneration && win.location.hash === hash;
      try { await first; } catch { if (current()) fail(); return; }
      if (!current()) return;
      const a = E.decode(hash, ix);
      if (!a.ids.length) { say('Ова веза не садржи ниједан познат запис.'); return; }
      try { await load(); } catch { if (current()) fail(); return; }
      if (!current()) return;
      url = ''; box.value = ''; picked = []; shared = true; found = E.fromIds(a.ids); typed = true; dan.value = a.day && a.day <= today ? a.day : today;
      show(false);
    }
    win.addEventListener('hashchange', fromAddress);
    const started = fromAddress();
    return {started};
  }
  return {EXAMPLES, card, marked, page, bibliography, bookmarklet, take, mount};
}));
