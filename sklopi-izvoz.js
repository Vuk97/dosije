/* „Склопи досије": one renderer for the page, print and the standalone file, plus Markdown, CSV and JSON.
   Every export carries the edition, its date, the link and the caution. Reader notes are always escaped
   and always marked as the reader's. */
((root, factory) => {
  const api = factory(typeof module === 'object' && module.exports ? require('./sklopi-core.js') : root.DOSIJE_SKLOPI);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_SKLOPI_IZVOZ = api;
})(globalThis, C => {
  'use strict';
  const { esc, safeUrl } = C;
  const TITLE = 'Склопљени досије';
  const NOTE = 'Белешка читаоца, није запис Досијеа', LINK_NOTE = 'Белешка из примљене везе, није запис Досијеа';
  const TIME_NOTE = 'Функција на дан догађаја не доказује учешће, одговорност ни кривицу. Наведене су само функције са забележеним почетком и крајем.';
  const TIES_NOTE = 'Забележене чињенице, без закључка о њиховом значењу. Заједнички предмет или исто тело не значи да су изабрани деловали заједно.';
  const SHARED = { neposredno: 'наводи више изабраних', predmet: 'из заједничког предмета, запис их не наводи све' };
  const stop = text => (/[.!?…]$/.test(text) ? text : text + '.');
  const title = d => d.predmeti.map(x => x.ime).join(' · ') || TITLE;
  const lead = d => `Издање ${d.izdanje} од ${C.parseDate(d.datum)?.o || d.datum}`;
  const limits = d => [
    ...(d.filteri.length ? [stop(`Укључен је избор: ${d.filteri.join('; ')}`)] : []),
    ...(d.sakriveno.length ? [`Сакривених ставки, по избору читаоца: ${d.sakriveno.length}.`] : []),
    ...(d.nestalo ? [`Ставки из везе које више не постоје у овом издању: ${d.nestalo}.`] : []),
    ...(d.nedostaje.length ? [`Непотпуно: део података није учитан (датотека: ${d.nedostaje.length}). Освежите страницу.`] : []),
  ];

  /* ---- HTML ---- */
  const a = (url, text) => (safeUrl(url) ? `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text));
  const refs = br => (br.length ? `<span class="sk-br">${br.map(n => `<a href="#izvor-${n}" data-act="izvor" data-n="${n}" aria-label="Извор ${n}">[${n}]</a>`).join('')}</span>` : '');
  const lines = text => esc(text).replace(/\r?\n/g, '<br>');
  function notes(x, live, id) {
    const shared = x.izLinka ? `<div class="sk-note sk-note-link"><b>${LINK_NOTE}:</b> ${lines(x.izLinka)}</div>` : '';
    if (!live) return (x.beleska ? `<div class="sk-note"><b>${NOTE}:</b> ${lines(x.beleska)}</div>` : '') + shared;
    return `<details class="sk-note"${x.beleska ? ' open' : ''}><summary>${x.beleska ? NOTE : 'Додај белешку'}</summary><label><span class="sk-sr">${NOTE}</span>` +
      `<textarea data-note="${esc(id)}" maxlength="${C.NOTE_MAX}" rows="2">${esc(x.beleska)}</textarea></label></details>${shared}`;
  }
  const hide = (live, id, what) => (live ? `<button type="button" class="sk-hide" data-act="skr" data-id="${esc(id)}" aria-label="Сакриј: ${esc(String(what).slice(0, 80))}">Сакриј</button>` : '');
  const tag = (text, cls = '') => `<span class="sk-tag${cls}">${esc(text)}</span>`;

  function rowHtml(r, live) {
    const concerns = [
      ...(r.predmeti.length ? [`Предмет: ${r.predmeti.map(p => a(p.url, p.ime)).join(', ')}`] : []),
      ...(r.tice.length ? [`Тиче се: ${r.tice.map(esc).join(', ')}`] : []),
      ...(r.uloge.length ? [`Учесници предмета које запис не наводи: ${r.uloge.map(u => esc(u.ime) + (u.uloga ? ` (${esc(u.uloga)})` : '')).join('; ')}`] : []),
    ];
    return `<li class="sk-row${r.zajednicki ? ` sk-${r.zajednicki}` : ''}" data-row="${esc(r.id)}"><p class="sk-when"><b>${esc(r.oznaka)}</b>${r.napomenaDatuma ? ` <small>${esc(r.napomenaDatuma)}</small>` : ''}</p>` +
      `<div><p class="sk-tags">${tag(r.vrsta)}${r.korak ? tag(r.korak) : ''}${r.najava ? tag('најављено, исход није забележен') : ''}${tag(r.nivo, ' sk-level')}${r.provera ? tag(r.provera) : ''}${r.zajednicki ? tag(SHARED[r.zajednicki], ' sk-shared') : ''}</p>` +
      `<p class="sk-text">${esc(r.tekst)} ${refs(r.br)}</p>${concerns.length ? `<p class="sk-who">${concerns.join('<br>')}</p>` : ''}${notes(r, live, r.id)}${hide(live, r.id, r.tekst)}</div></li>`;
  }
  const item = (x, live, body, what) => `<li data-row="${esc(x.id)}">${body}${'beleska' in x ? notes(x, live, x.id) : ''}${hide(live, x.id, what)}</li>`;
  const asOf = x => `${x.status || x.opis ? esc(x.status || x.opis) : 'Стање није наведено'}${x.na ? ` (стање на дан ${esc(x.na)})` : ''}${x.ceka ? '. Предмет чека додатни уреднички преглед' : ''}`;
  const block = (id, name, body, note = '') => `<section class="sk-block" aria-labelledby="sk-${id}"><h2 id="sk-${id}" tabindex="-1">${name}</h2>${note ? `<p class="sk-muted">${note}</p>` : ''}${body}</section>`;

  function render(d, { live = false } = {}) {
    const lim = limits(d);
    const head = `<header class="sk-head"><h1 id="sk-naslov" tabindex="-1">${TITLE}</h1><p class="sk-lead">${esc(title(d))}</p><p class="sk-meta">${esc(lead(d))}${d.veza ? ` · <a href="${esc(safeUrl(d.veza))}">веза до овог избора</a>` : ''}</p>` +
      `<p class="sk-caution">${esc(d.napomena)}</p>${lim.length ? `<ul class="sk-limits">${lim.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${notes(d, live, '_')}</header>`;
    const subjects = block('izabrani', 'Изабрани', `<ul class="sk-list">${d.predmeti.map(x => `<li><b>${a(x.url, x.ime)}</b> ${tag(x.tip)} ${x.k === 'p' ? asOf(x) : esc(x.opis)}${x.ishod ? `. ${esc(x.ishod)}` : ''} ${refs(x.br)}${x.bez ? `<br><small>Учесника без уређеног профила, који се не могу додати: ${x.bez}</small>` : ''}</li>`).join('')}</ul>`);
    const time = block('hronologija', 'Заједничка хронологија', (d.redovi.length ? `<ol class="sk-axis">${d.redovi.map(r => rowHtml(r, live)).join('')}</ol>` : '<p>Нема датираних записа у овом избору.</p>') +
      (live && d.sakriveno.length ? `<details class="sk-hidden"><summary>Сакривене ставке (${d.sakriveno.length})</summary><ul>${d.sakriveno.map(x => `<li>${esc([x.datum, x.tekst].filter(Boolean).join(' · ').slice(0, 160))} <button type="button" data-act="vrati" data-id="${esc(x.id)}" aria-label="Врати: ${esc(x.tekst.slice(0, 80))}">Врати</button></li>`).join('')}</ul><button type="button" data-act="vrati-sve">Врати све</button></details>` : ''),
    `Приказано записа: ${d.redovi.length} од ${d.ukupno}. Истакнути су записи који се тичу двоје или више изабраних.`);
    const s = d.spaja;
    const ties = block('spaja', 'Шта их спаја', [
      s.predmeti.length ? `<h3>Заједнички предмети</h3><ul class="sk-list">${s.predmeti.map(x => item(x, live, `<b>${a(x.url, x.ime)}</b>: ${asOf(x)} ${refs(x.br)}<ul>${x.uloge.map(u => `<li>${esc(u.ime)}: ${esc(u.uloga)}${u.pravno ? ` <small>(правни положај по запису: ${esc(u.pravno)})</small>` : ''}</li>`).join('')}</ul>`, x.ime)).join('')}</ul>` : '',
      s.veze.length ? `<h3>Забележене непосредне везе</h3><ul class="sk-list">${s.veze.map(x => item(x, live, `<b>${esc(x.od)} – ${esc(x.ka)}</b>: ${esc(stop(x.tekst))} Период: ${esc(stop(x.period))} ${tag(x.nivo, ' sk-level')}${x.provera ? tag(x.provera) : ''} ${refs(x.br)}${x.opis ? `<br><small>${esc(x.opis)}</small>` : ''}`, x.tekst)).join('')}</ul>` : '',
      s.tela.length ? `<h3>Исто тело у исто време</h3><ul class="sk-list">${s.tela.map(x => item(x, live, `<b>${esc(x.telo)}</b>, ${esc(x.kada)} ${refs(x.br)}<ul>${x.ko.map(k => `<li>${esc(k.ime)}: ${esc(k.funkcija)} (${esc(k.period)})</li>`).join('')}</ul>`, x.telo)).join('')}</ul>` : '',
    ].join('') || '<p>Досије нема забележену заједничку ставку за овај избор. То није доказ да везе нема.</p>', TIES_NOTE);
    const held = d.funkcije.length || d.bezPerioda.length ? block('funkcije', 'Функције у време догађаја',
      `<ul class="sk-list">${d.funkcije.map(f => `<li><b>${esc(f.oznaka)}</b> ${esc(f.tekst)}<ul>${f.ko.map(k => `<li>${esc(k.ime)}: ${esc(k.funkcija)}, ${esc(k.period)} ${refs(k.br)}</li>`).join('')}</ul></li>`).join('')}</ul>` +
      (d.bezPerioda.length ? `<h3>Забележене функције без утврђеног периода</h3><ul class="sk-list">${d.bezPerioda.map(x => item(x, live, `${esc(x.ime)}: ${esc(stop(x.funkcija))} <small>${esc(x.period)}${x.provera ? `; ${esc(x.provera)}` : ''}</small> ${refs(x.br)}`, x.funkcija)).join('')}</ul>` : ''), TIME_NOTE) : '';
    const open = block('neznamo', 'Шта не знамо', d.neznamo.length ? `<ul class="sk-list">${d.neznamo.map(x => item(x, live, `<b>${a(x.url, x.ime)}</b>: ${esc(x.tekst)}${x.na ? ` <small>(стање на дан ${esc(x.na)})</small>` : ''} ${refs(x.br)}`, x.ime)).join('')}</ul>` : '<p>За овај избор нема забележених отворених питања. Додајте предмет да бисте их видели.</p>');
    const biblio = block('izvori', 'Извори', `<ol class="sk-izvori">${d.izvori.map(x => `<li id="izvor-${x.n}" tabindex="-1">${x.izdavac ? `${esc(x.izdavac)}. ` : ''}${a(x.url, x.naslov)}. ${x.datum ? esc(C.parseDate(x.datum)?.o || x.datum) : 'Датум објаве није наведен.'}${x.provereno ? ` Проверено ${esc(C.parseDate(x.provereno)?.o || x.provereno)}` : ''} <span class="sk-url">${esc(x.url)}</span>${x.sourceId ? ` <span class="sk-source-id">ID записа извора: <code>${esc(x.sourceId)}</code></span>` : ''}</li>`).join('')}</ol>`);
    return `<article class="sk-doc">${head}${subjects}${time}${ties}${held}${open}${biblio}</article>`;
  }

  const FILE_CSS = 'body{font:16px/1.5 Georgia,serif;color:#111;background:#fff;max-width:46rem;margin:2rem auto;padding:0 1rem}h1,h2,h3{line-height:1.2}a{color:#174f45}ol.sk-axis{list-style:none;padding:0}.sk-row{border-left:3px solid #bbb;padding:.2rem .8rem;margin:.8rem 0;break-inside:avoid}.sk-neposredno{border-color:#b4552d;background:#fbf3ec}.sk-when,.sk-tags,.sk-text,.sk-who{margin:.2rem 0}.sk-who,.sk-muted,small{color:#444;font-size:.88rem}.sk-tag{display:inline-block;border:1px solid #999;border-radius:3px;padding:0 .3rem;margin:0 .3rem .2rem 0;font:.75rem/1.5 system-ui,sans-serif}.sk-caution{border-left:4px solid #b4552d;padding-left:.7rem}.sk-note{border:1px dashed #777;padding:.3rem .6rem;margin:.4rem 0}.sk-url{overflow-wrap:anywhere;font-size:.8rem;color:#444}@page{size:A4;margin:18mm}';
  const html = d => `<!doctype html>\n<html lang="sr-Cyrl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${esc(title(d))} | Досије</title><style>${FILE_CSS}</style></head><body>${render(d).replace(/ data-act="izvor" data-n="\d+"/g, '')}<footer><p>${esc(lead(d))} ${d.veza ? `Веза: <span class="sk-url">${esc(d.veza)}</span>` : ''}</p><p>${esc(d.napomena)}</p></footer></body></html>\n`;

  /* ---- Markdown ---- */
  const md = v => String(v ?? '').replace(/\s*\r?\n\s*/g, ' ').replace(/[\\`*_{}\[\]<>#|~!]/g, '\\$&');
  /* A note line must not turn into a list or a heading underline. */
  const mdLine = v => md(v).replace(/^(\s*)([-+=])/, '$1\\$2').replace(/^(\s*\d+)([.)])/, '$1\\$2');
  const mdUrl = u => safeUrl(u).replace(/[()<>\s]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  const mdLink = (u, t) => (mdUrl(u) ? `[${md(t)}](${mdUrl(u)})` : md(t));
  const mdRefs = br => (br.length ? ' ' + br.map(n => `[^${n}]`).join('') : '');
  function mdNotes(x, pad = '') {
    const one = (label, text) => (text ? [`${pad}> **${label}:**`, ...String(text).split(/\r?\n/).map(l => `${pad}> ${mdLine(l)}`), ''] : []);
    return [...one(NOTE, x.beleska), ...one(LINK_NOTE, x.izLinka)];
  }
  const mdItem = (text, x) => { const n = mdNotes(x, '  '); return n.length ? [`- ${text}`, '', ...n] : [`- ${text}`]; };
  function markdown(d) {
    const s = d.spaja, out = [`# ${TITLE}: ${md(title(d))}`, '', `${md(lead(d))}${d.veza ? ` Веза: <${mdUrl(d.veza)}>` : ''}`, '', `**${md(d.napomena)}**`, '', ...limits(d).map(x => `- ${md(x)}`), '', ...mdNotes(d)];
    out.push('## Изабрани', '', ...d.predmeti.map(x => `- ${mdLink(x.url, x.ime)} (${md(x.tip)}): ${md(x.opis || 'опис није наведен')}${x.na ? ` (стање на дан ${md(x.na)})` : ''}${x.ceka ? ', чека додатни уреднички преглед' : ''}${x.ishod ? `. ${md(x.ishod)}` : ''}${mdRefs(x.br)}`), '');
    out.push('## Заједничка хронологија', '');
    for (const r of d.redovi) {
      const marks = [r.vrsta, r.korak, r.najava ? 'најављено, исход није забележен' : '', r.nivo, r.provera, SHARED[r.zajednicki] || '', r.napomenaDatuma].filter(Boolean);
      out.push(...mdItem(`**${md(r.oznaka)}** ${md(r.tekst)}${mdRefs(r.br)} *(${md(marks.join('; '))})*${r.predmeti.length ? ` Предмет: ${r.predmeti.map(p => mdLink(p.url, p.ime)).join(', ')}.` : ''}${r.tice.length ? ` Тиче се: ${r.tice.map(md).join(', ')}.` : ''}${r.uloge.length ? ` Учесници предмета које запис не наводи: ${r.uloge.map(u => md(`${u.ime} (${u.uloga})`)).join('; ')}.` : ''}`, r));
    }
    out.push('', '## Шта их спаја', '', md(TIES_NOTE), '');
    for (const x of s.predmeti) out.push(...mdItem(`Заједнички предмет ${mdLink(x.url, x.ime)}: ${md(x.status || 'стање није наведено')}${x.na ? ` (стање на дан ${md(x.na)})` : ''}.${mdRefs(x.br)} ${x.uloge.map(u => md(`${u.ime}: ${u.uloga}${u.pravno ? ` (правни положај по запису: ${u.pravno})` : ''}`)).join('; ')}`, x));
    for (const x of s.veze) out.push(...mdItem(`${md(x.od)} – ${md(x.ka)}: ${md(stop(x.tekst))} Период: ${md(stop(x.period))} *(${md([x.nivo, x.provera].filter(Boolean).join('; '))})*${mdRefs(x.br)}`, x));
    for (const x of s.tela) out.push(...mdItem(`Исто тело: ${md(x.telo)}, ${md(stop(x.kada))} ${x.ko.map(k => md(`${k.ime}: ${k.funkcija} (${k.period})`)).join('; ')}${mdRefs(x.br)}`, x));
    if (!s.predmeti.length && !s.veze.length && !s.tela.length) out.push('Досије нема забележену заједничку ставку за овај избор. То није доказ да везе нема.');
    if (d.funkcije.length || d.bezPerioda.length) out.push('', '## Функције у време догађаја', '', md(TIME_NOTE), '');
    for (const f of d.funkcije) out.push(`- **${md(f.oznaka)}** ${md(f.tekst)}`, ...f.ko.map(k => `  - ${md(k.ime)}: ${md(k.funkcija)}, ${md(k.period)}${mdRefs(k.br)}`));
    for (const x of d.bezPerioda) out.push(`- ${md(x.ime)}: ${md(stop(x.funkcija))} ${md(x.period)}${x.provera ? `; ${md(x.provera)}` : ''}${mdRefs(x.br)}`);
    out.push('', '## Шта не знамо', '');
    if (!d.neznamo.length) out.push('За овај избор нема забележених отворених питања.');
    for (const x of d.neznamo) out.push(...mdItem(`${mdLink(x.url, x.ime)}: ${md(x.tekst)}${x.na ? ` (стање на дан ${md(x.na)})` : ''}${mdRefs(x.br)}`, x));
    out.push('', '## Извори', '', ...d.izvori.map(x => `[^${x.n}]: ${x.izdavac ? `${md(x.izdavac)}. ` : ''}${mdLink(x.url, x.naslov)}. ${x.datum ? md(C.parseDate(x.datum)?.o || x.datum) : 'Датум објаве није наведен.'}${x.provereno ? ` Проверено ${md(C.parseDate(x.provereno)?.o || x.provereno)}` : ''}${x.sourceId ? ` · ID записа извора: ${md(x.sourceId)}` : ''}`), '');
    return out.join('\n').replace(/\n{3,}/g, '\n\n');
  }

  /* ---- CSV of the timeline ---- */
  /* A cell that a spreadsheet would run as a formula gets an apostrophe in front. */
  const cell = v => { let t = String(v ?? ''); if (/^[\s]*[=+\-@]/.test(t) || /^[\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
  const COLUMNS = ['ред', 'датум', 'до', 'датум како се чита', 'тачност', 'врста', 'ниво', 'провера', 'запис', 'предмет', 'тиче се', 'учесници предмета', 'више изабраних', 'извори', 'адресе извора', 'белешка читаоца', 'белешка из везе', 'издање', 'датум издања', 'веза', 'напомена'];
  function csv(d) {
    const tail = [d.izdanje, d.datum, d.veza, d.napomena], url = n => d.izvori[n - 1].url;
    const rows = d.redovi.map((r, i) => [i + 1, r.datum, r.do, r.oznaka, r.napomenaDatuma, r.najava ? `${r.vrsta}, најављено` : r.vrsta, r.nivo, r.provera, r.tekst, r.predmeti.map(p => p.ime).join('; '), r.tice.join('; '),
      r.uloge.map(u => `${u.ime}: ${u.uloga}`).join('; '), SHARED[r.zajednicki] || '', r.br.join('; '), r.br.map(url).join(' '), r.beleska, r.izLinka, ...tail]);
    if (!rows.length) rows.push([...Array(COLUMNS.length - tail.length).fill(''), ...tail]);
    return '\ufeff' + [COLUMNS, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  function json(d) {
    const { izdanje, datum, veza, napomena, beleska, izLinka, sakriveno, ...rest } = d;
    return JSON.stringify({ vrsta: 'dosije-sklopljeni', verzija: 1, izdanje, datum, veza, napomena, sakrivenoStavki: sakriveno.length,
      beleskeSuCitaoceve: true, beleska, beleskaIzVeze: izLinka, ...rest }, null, 1) + '\n';
  }

  /* ---- code for a newsroom's page ---- */
  function iframe(base, state, pismo = 'cyr') {
    const only = state.s.length === 1 && state.s[0].k === 'p';
    const url = `${base}ugradi.html?` + (only ? `predmet=${state.s[0].id}` : C.encode(state)) + (pismo === 'lat' ? '&pismo=lat' : '');
    return `<iframe src="${esc(url)}" title="Досије" width="100%" height="520" loading="lazy" referrerpolicy="no-referrer" style="border:1px solid #789786;border-radius:8px"></iframe>`;
  }

  return { render, html, markdown, csv, json, iframe, title, limits, NOTE, LINK_NOTE, COLUMNS };
});
