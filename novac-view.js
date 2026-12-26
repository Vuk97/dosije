/* „Прати новац": reading of the address and drawing. Counting and joining are in novac-engine.js. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./novac-engine.js') : root.NovacEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.mount(root);
}(typeof self === 'undefined' ? this : self, (E) => {
  'use strict';
  const TYPE = { o: 'орган који расписује конкурсе', r: 'подносилац на конкурсима', m: 'медиј по називу у датотеци', e: 'организација', l: 'особа' };
  const KIND = {
    call: 'јавни позив', cancelled: 'обустављена набавка', estimate: 'процена вредности', award: 'додела у набавци', contract: 'уговор', framework: 'оквирни споразум',
    calloff: 'уговор на основу оквира', 'contract-cohort': 'група уговора', 'advance-reported': 'аванс према извештају', loan: 'зајам', commitment: 'уговорена обавеза',
    disbursement: 'исплата према извештају', catalogue: 'објава набавке', mention: 'помен у хронологији предмета',
  };
  const AMOUNT = {
    estimate: 'процена', tender: 'понуђена цена', award: 'додељено', contract: 'уговорено', payment: 'исплаћено према извору', advance: 'аванс', allocation: 'издвојено',
    loan: 'зајам', commitment: 'уговорена обавеза', disbursement: 'исплаћено према извештају',
  };
  const LANE = {
    estimate: 'Процене вредности', tender: 'Понуђене цене', award: 'Доделе у набавкама', contract: 'Уговорене вредности', payment: 'Исплате према извору', advance: 'Аванси',
    allocation: 'Издвојена средства', loan: 'Зајмови', commitment: 'Уговорене обавезе', disbursement: 'Исплате према извештајима',
  };
  const LEVEL = { f: 'чињеница по извору', n: 'приписани навод', s: 'спорно' };
  const CHECK = { match: 'износи се слажу са објављеном одлуком', partial: 'пронађен је само део одлуке', mismatch: 'објављена одлука се разликује од датотеке', conflict: 'извори се не слажу' };
  const FIRST_ROWS = 25, LIST = 12, LANES = 8;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = (url) => (/^https?:\/\//.test(url || '') ? esc(url) : '#');
  const link = (url, text) => `<a href="${safe(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const day = (d) => {
    if (!d) return 'дан није наведен';
    if (d.includes('/')) { const [a, b] = d.split('/'); return `од ${day(a)} до ${day(b)}`; }
    const p = d.split('-');
    return p.length === 3 ? `${+p[2]}. ${+p[1]}. ${p[0]}.` : p.length === 2 ? `${+p[1]}. ${p[0]}.` : `${p[0]}.`;
  };
  const percent = (x) => `${E.digits(x * 100, 0)}%`;
  function auditParagraph(counts, asOf) {
    if (!counts) return '';
    return `<p>Државна ревизорска институција има ${counts[0]} ${E.plural(counts[0], 'препоруку', 'препоруке', 'препорука')} за ово тело у својој евиденцији; по ${counts[1]} је поступљено према статусу регистра (стање ${day(asOf)}). Препорука није исто што и налаз ревизије или износ. Наведени статус није независна потврда спровођења. <a href="index.html#/revizija">Препоруке ДРИ</a></p>`;
  }
  const address = (key, year) => `?ko=${encodeURIComponent(key)}${year ? `&god=${year}` : ''}`;

  function readAddress(search) {
    const q = new URLSearchParams(search || ''), year = q.get('god') || '';
    return { key: q.get('ko') || '', q: (q.get('q') || '').slice(0, 120), year: /^20\d\d$/.test(year) ? +year : 0 };
  }

  /* One drawing: one kind of record, one currency. Names are ordinary text and links; only the bands are drawn. */
  function flow({ lines, center, side, owners, note, unit, roomy }) {
    const whole = lines.reduce((s, l) => s + l.value, 0) || 1;
    const H = Math.min(260, 60 + lines.length * 26);
    const parts = lines.map((l) => ({ ...l, thick: Math.max(2, (l.value / whole) * H) }));
    const height = parts.map((l) => Math.max(roomy ? 96 : 58, Math.ceil(l.thick) + 14));
    const tall = height.reduce((s, h) => s + h, 0), bar = parts.reduce((s, l) => s + l.thick, 0);
    let y = 0, stack = (tall - bar) / 2;
    const out = side === 'out';
    const bands = parts.map((l, i) => {
      const at = y + height[i] / 2, from = at - l.thick / 2, to = stack;
      y += height[i]; stack += l.thick;
      const [a, b] = out ? [to, from] : [from, to];
      return `<path class="nv-band${l.rest ? ' rest' : ''}" d="M0 ${a.toFixed(1)}C50 ${a.toFixed(1)} 50 ${b.toFixed(1)} 100 ${b.toFixed(1)}V${(b + l.thick).toFixed(1)}C50 ${(b + l.thick).toFixed(1)} 50 ${(a + l.thick).toFixed(1)} 0 ${(a + l.thick).toFixed(1)}Z"><title>${esc(l.name)}: ${esc(l.label)}</title></path>`;
    }).join('');
    const names = `<ol class="nv-ends">${parts.map((l, i) => `<li style="height:${height[i]}px"><span class="nv-end">${l.key ? `<a href="${address(l.key)}" data-go="${esc(l.key)}">${esc(l.name)}</a>` : esc(l.name)}</span><small>${esc(l.label)}</small></li>`).join('')}</ol>`;
    const svg = `<svg class="nv-bands" viewBox="0 0 100 ${tall}" style="height:${tall}px" preserveAspectRatio="none" aria-hidden="true">${bands}</svg>`;
    const middle = `<div class="nv-center"><b>${esc(center)}</b>${unit ? `<small>${esc(unit)}</small>` : ''}</div>`;
    const people = owners && owners.length ? `<div class="nv-owners"><h3>Власници и руководиоци у запису</h3><ul>${owners.join('')}</ul><p class="nv-muted">Испрекидана линија је документована веза, а не ток новца.</p></div>` : '';
    return `<div class="nv-flow ${out ? 'out' : 'in'}${people ? ' owned' : ''}${roomy ? ' roomy' : ''}">${out ? `${middle}${svg}${names}` : `${names}${svg}${middle}`}${people}</div>${note ? `<p class="nv-muted">${note}</p>` : ''}`;
  }

  function mount(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    const host = $('nv-glavno'), say = $('nv-poruka'), input = $('nv-q'), list = $('nv-predlozi'), select = $('nv-organ');
    let book = null, G = null, waiting = null, current = null, shown = [], active = -1;
    let routeGeneration = 0;
    const json = (name) => fetch(`novac-data/${name}.json`).then((r) => { if (!r.ok) throw new Error(name); return r.json(); });
    const full = () => (waiting = waiting || Promise.all([json('dodele'), json('zapisi')]).then(([grants, extra]) => { G = E.load(book, grants, extra); return G; }).catch((e) => { waiting = null; throw e; }));
    const titles = (rows) => {
      const need = [...new Set(rows.map((i) => G.place[i][0]))].filter((c) => !G.titles[c]);
      return Promise.all(need.map((c) => json(`naslovi-${c}`).then((t) => { G.titles[c] = t; })));
    };
    const titleOf = (i) => { const [c, at] = G.place[i]; return G.titles[c] ? G.titles[c][at] : null; };
    const nameOf = (n) => (n < 0 ? 'подносилац није потврђен' : book.actors[n].name);
    const actorLink = (n) => (n < 0 ? 'Подносилац није потврђен' : `<a href="${address(book.actors[n].key)}" data-go="${esc(book.actors[n].key)}">${esc(book.actors[n].name)}</a>`);
    const cite = (r) => (r.s || []).map((s) => link(G.extra.sources[s][0], esc(G.extra.sources[s][1]))).join('; ');
    const caseLink = (c) => `<a href="index.html#/slucaj/${encodeURIComponent(G.extra.cases[c][0])}">${esc(G.extra.cases[c][1])}</a>`;

    /* ---- one actor ---- */
    function ownersHtml(a) {
      const one = (t, deep) => {
        const who = book.actors[t[0]];
        const up = deep < 3 ? E.ownersOf(G, t[0]) : [];
        return `<li><a href="${address(who.key)}" data-go="${esc(who.key)}">${esc(who.name)}</a><small>${esc(t[2])}${t[3] ? `; ${esc(t[3])}` : ''}. ${t[4] === 'f' ? '' : `<b>${LEVEL[t[4]]}</b>. `}Извор: ${t[5].map((s) => link(G.extra.sources[s][0], esc(G.extra.sources[s][1]))).join('; ')}</small>${up.length ? `<ul>${up.map((u) => one(u, deep + 1)).join('')}</ul>` : ''}</li>`;
      };
      return E.ownersOf(G, a.n).map((t) => one(t, 1));
    }
    function grantFlow(a, rows, owners) {
      const payer = a.type === 'o', groups = E.group(G, rows, payer ? 'r' : 'b');
      const lines = groups.slice(0, LANES).map(([n, sum, count]) => ({ name: nameOf(n), key: n < 0 ? '' : book.actors[n].key, value: sum, label: `${E.short(sum)}, ${E.awards(count)}` }));
      const rest = groups.slice(LANES);
      if (rest.length) {
        const sum = rest.reduce((s, x) => s + x[1], 0);
        lines.push({ name: `Још ${rest.length} ${payer ? E.plural(rest.length, 'подносилац', 'подносиоца', 'подносилаца') : E.plural(rest.length, 'орган', 'органа', 'органа')}`, value: sum, rest: true, label: E.short(sum) });
      }
      return flow({ lines, center: a.name, side: payer ? 'out' : 'in', owners, unit: `${E.awards(rows.length)}, ${E.short(E.total(G, rows))}`,
        note: 'Ширина траке је износ у објављеним доделама на конкурсима за медије. То није доказ исплате.' });
    }
    function recordFlows(a, records, owners) {
      return E.lanes(records, a.n).map((lane, i) => {
        const lines = lane.lines.map(({ record, value, note }) => {
          const other = (lane.side === 'out' ? record.r : record.p) || [];
          return { name: other.length ? other.map(nameOf).join(' и ') : 'друга страна није у запису', key: other.length === 1 ? book.actors[other[0]].key : '',
            value, label: `${E.exact(value, lane.currency)}; ${note || KIND[record.k]}; ${day(record.d)}` };
        });
        return `<h3>${esc(LANE[lane.kind])} у ${lane.currency === 'RSD' ? 'динарима' : lane.currency === 'EUR' ? 'еврима' : 'доларима'}, ${lane.side === 'out' ? 'као наручилац или давалац' : 'као извођач или прималац'}</h3>${flow({ lines, center: a.name, side: lane.side, roomy: true, owners: i ? null : owners,
          note: 'Свака трака је посебан запис. Збир се не даје, јер записи могу да описују исти посао у различитим фазама.' })}`;
      }).join('');
    }
    function yearsHtml(a, all, year) {
      const years = E.byYear(G, all), most = Math.max(...years.map((y) => y[1]));
      return `<div class="nv-years" role="group" aria-label="Изабери годину">${years.map(([y, sum, count]) => `<button type="button" data-year="${y}" aria-pressed="${y === year}"><b>${y}.</b><i style="width:${Math.max(2, (sum / most) * 100).toFixed(1)}%"></i><span>${E.short(sum)}</span><small>${E.awards(count)}</small></button>`).join('')}${year ? '<button type="button" data-year="0" class="nv-all">Све године</button>' : ''}</div>`;
    }
    const checkOf = (i) => G.extra.checks[`${G.grants.b[i]}-${E.yearOf(G, i)}`];
    function grantRow(a, i) {
      const g = G.grants, n = G.ordinal[i], title = titleOf(i), check = checkOf(i), note = G.notes.get(n), twins = G.grants.twins[n];
      const outlet = g.m[i] < 0 ? '' : `за медиј ${a.n === g.m[i] ? esc(nameOf(g.m[i])) : actorLink(g.m[i])}`;
      return `<tr><td data-h="Година">${E.yearOf(G, i)}.</td><td data-h="Врста">додела на конкурсу за медије</td>
        <td data-h="Ко и коме">${a.type === 'o' ? '' : actorLink(g.b[i])}${a.type === 'r' ? '' : `${a.type === 'o' ? '' : ' → '}${actorLink(g.r[i])}`}${outlet ? `<small>${outlet}</small>` : ''}</td>
        <td data-h="Намена">${title === null ? '<span class="nv-muted">назив се учитава</span>' : title ? `<span translate="no">${esc(title)}</span>` : '<span class="nv-muted">назив пројекта није уписан</span>'}${note ? `<small class="nv-note">${esc(note[1])}${note[2] ? ` ${link(note[2], 'Одлука')}` : ''}</small>` : ''}${twins ? `<small class="nv-note">Исти ред је у датотеци уписан ${twins.length + 1} пута, овде је рачунат једном.</small>` : ''}</td>
        <td data-h="Износ" class="num sum">${E.exact(g.a[i], 'RSD')}</td>
        <td data-h="Извор">${link(book.base.grantSource[0], 'Портал отворених података')}<small>запис број ${E.digits(n, 0)}</small>${check ? `<small>${link(check[1], check[2] ? `одлука ${esc(check[2])}` : 'објављена одлука')}: ${CHECK[check[0]]}</small>` : ''}</td></tr>`;
    }
    function recordRow(a, r) {
      const sides = [(r.p || []).map(actorLink).join(', '), (r.r || []).map(actorLink).join(', ')].filter(Boolean).join(' → ') || (r.x || []).map(actorLink).join(', ');
      return `<tr><td data-h="Датум">${day(r.d)}</td><td data-h="Врста">${esc(r.k === 'mention' ? `помен у хронологији: ${r.n}` : KIND[r.k])}</td>
        <td data-h="Ко и коме">${sides}${(r.p || r.r) && r.x ? `<small>и ${r.x.map(actorLink).join(', ')}</small>` : ''}</td>
        <td data-h="Опис">${esc(r.t)}${r.b ? `<small>број акта или поступка: ${esc(r.b)}</small>` : ''}${r.n && r.k !== 'mention' ? `<small>${esc(r.n)}</small>` : ''}${r.c !== undefined ? `<small>Предмет: ${caseLink(r.c)}</small>` : ''}</td>
        <td data-h="Износ" class="num">${(r.a || []).map((x) => `<span>${E.exact(x[1], x[2])}</span><small>${esc(AMOUNT[x[0]])}${x[3] ? `; ${esc(x[3])}` : ''}</small>`).join('') || (r.k === 'mention' ? '<span class="nv-muted">наведен у опису</span>' : '<span class="nv-muted">није у запису</span>')}</td>
        <td data-h="Извор">${cite(r)}</td></tr>`;
    }
    const tableHtml = (caption, first, fourth, body, id) => `<div class="nv-table"><table><caption>${caption}</caption><thead><tr><th scope="col">${first}</th><th scope="col">Врста записа</th><th scope="col">Ко и коме</th><th scope="col">${fourth}</th><th scope="col" class="num">Износ</th><th scope="col">Извор</th></tr></thead><tbody${id ? ` id="${id}"` : ''}>${body}</tbody></table></div>`;

    function payerHtml(all) {
      const years = E.byYear(G, all);
      const rows = years.slice().reverse().map(([y]) => {
        const mine = all.filter((i) => E.yearOf(G, i) === y), c = E.concentration(G, mine), check = checkOf(mine[0]);
        return `<tr><th scope="row" data-h="Година">${y}.</th><td data-h="Додељено" class="num">${E.short(c.whole)}<small>${E.awards(mine.length)}</small></td><td data-h="Највећи износ">${c.first ? `${actorLink(c.first[0])}<small>${E.short(c.first[1])}, ${percent(c.one)}</small>` : ''}</td><td data-h="Удео прва три" class="num">${percent(c.three)}</td><td data-h="Поређење са одлуком">${check ? `${link(check[1], 'одлука')}: ${CHECK[check[0]]}` : 'није рађено'}</td></tr>`;
      }).join('');
      return `<h2 id="koncentracija">Колики део је додељен првима</h2><p>Проценат је рачунат на износе у објављеним доделама за ту годину, не на исплате. Велики удео може да има обично објашњење, на пример само један медиј у месту.</p>
        <div class="nv-table"><table><caption>Удео највећих прималаца по години</caption><thead><tr><th scope="col">Година</th><th scope="col" class="num">Додељено</th><th scope="col">Највећи износ</th><th scope="col" class="num">Удео прва три</th><th scope="col">Поређење са одлуком</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    function togetherHtml(a) {
      const t = E.together(G, a);
      if (!t.list.length) return '';
      return `<h2 id="isti-pozivi">Ко још има доделе код истих органа</h2><p>Датотека не именује појединачни позив. Зато су овде сви ${a.type === 'm' ? 'медији' : 'подносиоци'} са доделом истог органа у истој години. ${E.digits(t.calls, 0)} ${E.plural(t.calls, 'такав пар органа и године постоји', 'таква пара органа и године постоје', 'таквих парова органа и године постоји')} за овај запис. То не значи да су повезани.</p>
        <ol class="nv-rank">${t.list.slice(0, LIST).map((x) => `<li>${actorLink(x.n)}<small>заједно ${x.calls} од ${t.calls}; ${E.short(x.sum)} у тим годинама</small></li>`).join('')}</ol>${t.list.length > LIST ? `<p class="nv-muted">Приказано је ${LIST} од ${E.digits(t.list.length, 0)}.</p>` : ''}`;
    }
    function unknownHtml(a, all, more) {
      const checked = all.filter((i) => checkOf(i)).length;
      const items = [
        'Да ли је новац исплаћен. База нема платне налоге ни податке Управе за трезор по примаоцу.',
        'Доделе на конкурсима за медије пре 2015. и после 2022. године.',
        'Редовне јавне набавке. Из њих база има само појединачно прегледане записе, не цео регистар.',
        'Рекламе и огласи које државне фирме плаћају медијима, субвенције, дотације удружењима ван медија и државна помоћ.',
        'Сами уговори и извештаји о томе како су средства потрошена.',
      ];
      if (all.length) items.push(checked ? `Поређење са објављеном одлуком постоји за ${E.digits(checked, 0)} од ${E.digits(all.length, 0)} ових додела.` : 'Ниједна од ових додела још није упоређена са објављеном одлуком.');
      if (a.type === 'r' && !a.number) items.push('Матични број овог подносиоца није у датотеци, па је запис вођен само по имену.');
      if (a.type === 'm') items.push('Назив медија је преписан из датотеке. Исти медиј може да буде уписан и под другим називом, а исти назив могу да носе два медија.');
      if (a.type === 'r' && !more.c && !a.second) items.push('Овај подносилац није повезан са профилом у Досијеу, па предмети и власници не могу да се покажу.');
      return `<h2 id="ne-zna-se">Шта база не зна</h2><ul class="nv-gaps">${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    }

    async function showActor(a, year, ownsRoute) {
      say.textContent = 'Учитавање записа…';
      await full();
      if (!ownsRoute()) return;
      const all = E.rowsOf(G, a), records = E.recordsOf(G, a), more = G.extra.more[a.n] || {};
      if (year && !E.byYear(G, all).some((y) => y[0] === year)) year = 0;
      const picked = (year ? all.filter((i) => E.yearOf(G, i) === year) : all).sort((x, y) => E.yearOf(G, y) - E.yearOf(G, x) || G.grants.a[y] - G.grants.a[x]);
      if (a.type === 'r' && picked.length) await titles(picked);
      if (!ownsRoute()) return;
      const owners = ownersHtml(a), held = E.reach(G, a.n), graph = !/^(mb|ime|medij|opstina|pokrajinski)-/.test(a.key);
      const alias = Object.entries(book.base.alias).find(([, to]) => to === a.key);
      const profile = graph ? a.key : alias ? alias[0] : '';
      current = { a, year, picked, records, limit: FIRST_ROWS };
      const kinds = [];
      if (all.length) kinds.push(grantFlow(a, all, owners));
      if (records.some((r) => r.a)) kinds.push(recordFlows(a, records, all.length ? null : owners));
      if (!kinds.length && owners.length) kinds.push(`<div class="nv-owners alone"><h3>Власници и руководиоци у запису</h3><ul>${owners.join('')}</ul></div>`);
      const dri = auditParagraph(more.d, G.extra.auditAsOf);
      host.innerHTML = `<article class="nv-actor">
        <p class="nv-type">${esc(a.trader ? 'предузетник, подносилац на конкурсима' : TYPE[a.type])}${a.number ? `, матични број ${esc(a.number)}` : ''}</p>
        <h2 class="nv-name" tabindex="-1">${esc(a.name)}</h2>${a.second && a.type !== 'o' && a.second !== a.name ? `<p class="nv-muted">У Досијеу: ${esc(a.second)}</p>` : ''}
        <p class="nv-answer">${esc(E.sentence(G, a))}</p>
        <p class="nv-actions"><button type="button" data-do="share">Подели везу</button>${all.length || records.length ? '<button type="button" data-do="csv">Преузми табелу (CSV)</button>' : ''}<button type="button" data-do="print">Одштампај</button>${profile ? `<a class="nv-link" href="index.html#/subjekt/${encodeURIComponent(profile)}">Профил у Досијеу</a>` : ''}${more.o || (a.type === 'o' && /^opstina-/.test(a.key)) ? `<a class="nv-link" href="index.html#/opstina/${a.key.slice(8)}">Досије општине</a>` : ''}</p>
        ${kinds.length ? `<section aria-label="Цртеж тока"><h2 id="tok">Ток према запису</h2>${kinds.join('')}</section>` : ''}
        ${a.type === 'l' && held.length ? `<h2>Организације са којима постоји документована веза</h2><p>Новац испод припада записима организације, не особи.</p><ul class="nv-cards">${held.map((x) => `<li><h3>${actorLink(x.n)}</h3><p>${x.path.map((t) => `${esc(book.actors[t[0]].name)}: ${esc(t[2])}${t[4] === 'f' ? '' : ` (${LEVEL[t[4]]})`}, ${esc(book.actors[t[1]].name)}`).join(' → ')}</p><p class="nv-muted">${esc(E.sentence(G, book.actors[x.n]))}</p></li>`).join('')}</ul>` : ''}
        ${a.type !== 'l' && held.length ? `<h2>Где је ово власник, непосредно или посредно</h2><ul class="nv-list">${held.map((x) => `<li>${actorLink(x.n)}<small>${esc(x.path[x.path.length - 1][2])}${x.path[x.path.length - 1][4] === 'f' ? '' : `, ${LEVEL[x.path[x.path.length - 1][4]]}`}${x.path.length > 1 ? `; преко: ${x.path.slice(1).map((t) => esc(book.actors[t[0]].name)).join(', ')}` : ''}</small></li>`).join('')}</ul>` : ''}
        ${all.length ? `<section aria-label="По годинама"><h2 id="godine">По годинама</h2>${yearsHtml(a, all, year)}
          <div id="nv-dodele"></div></section>` : ''}
        ${records.length ? `<h2 id="drugi">${all.length ? 'Записи друге врсте' : 'Записи'}</h2>${tableHtml('Сваки ред је посебан запис. Износи се не сабирају.', 'Датум', 'Опис', records.map((r) => recordRow(a, r)).join(''))}` : ''}
        ${a.type === 'o' && all.length ? payerHtml(all) : ''}
        ${a.type === 'r' || a.type === 'm' ? togetherHtml(a) : ''}
        <h2 id="predmeti">Предмети у којима се појављује</h2>
        ${more.c ? `<ul class="nv-list">${[...new Set(more.c)].map((c) => `<li>${caseLink(c)}</li>`).join('')}</ul><p class="nv-muted">Помињање у предмету није доказ одговорности.</p>` : '<p>Нема предмета у којем је ово име потврђени учесник.</p>'}
        ${dri}
        ${more.i ? `<h2>Исто име, веза није потврђена</h2><p>Ови записи имају исто име, али база нема матични број или други доказ да је реч о истом лицу. Зато нису спојени.</p><ul class="nv-list">${more.i.map(([key, name]) => { const other = book.find(key); return `<li>${other ? `<a href="${address(other.key)}" data-go="${esc(other.key)}">${esc(name)}</a>` : `<a href="index.html#/subjekt/${encodeURIComponent(key)}">${esc(name)}</a>`}</li>`; }).join('')}</ul>` : ''}
        ${unknownHtml(a, all, more)}
      </article>`;
      if (all.length) drawRows();
      select.value = a.type === 'o' ? a.key : '';
      doc.title = `${a.name}: прати новац | Досије`;
      say.textContent = '';
    }
    function drawRows() {
      const model = current, generation = routeGeneration;
      const { a, picked, year, limit } = model, box = $('nv-dodele');
      const part = picked.slice(0, limit);
      box.innerHTML = `${tableHtml(`Доделе ${year ? `у ${year}. години` : 'од новијих ка старијим'}: ${E.awards(picked.length)}, ${E.exact(E.total(G, picked), 'RSD')}`, 'Година', 'Назив пројекта', part.map((i) => grantRow(a, i)).join(''))}
        ${picked.length > limit ? `<p><button type="button" data-do="more">Прикажи још (${E.digits(picked.length - limit, 0)})</button></p>` : ''}`;
      const ownsRows = () => generation === routeGeneration && current === model && current.year === year && current.limit === limit;
      if (part.some((i) => titleOf(i) === null)) titles(part).then(() => { if (ownsRows()) drawRows(); }).catch(() => { if (ownsRows()) say.textContent = 'Називи пројеката нису учитани. Остали подаци су потпуни.'; });
    }
    async function download() {
      const { a, records } = current, rows = E.rowsOf(G, a);
      await titles(rows);
      const head = ['година или датум', 'врста записа', 'ко даје', 'ко прима', 'медиј', 'опис', 'врста износа', 'износ', 'валута', 'напомена', 'број акта или записа', 'извор'];
      const out = [head];
      for (const i of rows) {
        const n = G.ordinal[i], note = G.notes.get(n), g = G.grants;
        out.push([E.yearOf(G, i), 'додела на конкурсу за медије', nameOf(g.b[i]), nameOf(g.r[i]), g.m[i] < 0 ? '' : nameOf(g.m[i]), titleOf(i), 'додељено, није доказ исплате', g.a[i], 'RSD', note ? note[1] : '', `запис ${n}`, book.base.grantSource[0]]);
      }
      for (const r of records) {
        const names = (side) => (r[side] || []).map(nameOf).join(', '), from = r.s.map((s) => G.extra.sources[s][0]).join(' ');
        for (const x of r.a || [['', '', '', '']]) out.push([r.d || '', r.k === 'mention' ? `помен: ${r.n}` : KIND[r.k], names('p'), names('r') || names('x'), '', r.t, x[0] ? AMOUNT[x[0]] : '', x[1], x[2], [x[3], r.k === 'mention' ? '' : r.n].filter(Boolean).join('; '), r.b || '', from]);
      }
      const text = E.csv(out), blob = new win.Blob([win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(text) : text], { type: 'text/csv;charset=utf-8' });
      const a1 = doc.createElement('a');
      a1.href = win.URL.createObjectURL(blob); a1.download = `prati-novac-${a.key}.csv`;
      doc.body.append(a1); a1.click(); a1.remove();
      win.setTimeout(() => win.URL.revokeObjectURL(a1.href), 2000);
      say.textContent = `Табела је преузета, редова: ${E.digits(out.length - 1, 0)}.`;
    }

    /* ---- first page ---- */
    async function showFront(ownsRoute) {
      const f = book.base.front, A = book.actors;
      const go = (n) => `<a href="${address(A[n].key)}" data-go="${esc(A[n].key)}">${esc(A[n].name)}</a>`;
      const who = (n) => (A[n].trader ? 'један предузетник' : go(n));
      const most = A[f.top[0]].sum, yearMost = Math.max(...f.years.map((y) => y[2]));
      const halfRow = ([b, same, hits]) => {
        const last = hits[hits.length - 1], names = [...new Set(hits.map((h) => h[1]))];
        const range = hits.map((h) => h[3] ? h[2] / h[3] : 0);
        return `<tr><th scope="row" data-h="Орган">${go(b)}</th><td data-h="Година са уделом преко половине" class="num">${hits.length}<small>${hits.map((h) => h[0]).join(', ')}</small></td><td data-h="Коме">${names.map(who).join(', ')}<small>${same ? 'исти подносилац сваки пут' : 'различити подносиоци'}</small></td><td data-h="Удео" class="num">${percent(Math.min(...range))} до ${percent(Math.max(...range))}<small>${last[0]}: ${E.short(last[2])} од ${E.short(last[3])}</small></td></tr>`;
      };
      host.innerHTML = `
        <p class="nv-try">Погледај, на пример: ${['opstina-70530', 'danas-newspaper', 'acas-organ-3301', 'telekom-srbija', 'company-novi-pazar-put-doo'].map((k) => book.find(k)).filter(Boolean).map((a) => `<a class="nv-chip" href="${address(a.key)}" data-go="${esc(a.key)}">${esc(a.second && a.type !== 'o' ? a.second : a.name)}</a>`).join(' ')}</p>
        <section><h2>Где је једном подносиоцу додељено више од половине</h2>
        <p>${f.half.length} органа је у бар две године више од половине укупног износа доделило једном подносиоцу, према објављеним доделама. Гледане су само године са најмање три доделе. Ово је рачун на запису и повод за питање, не доказ неправилности.</p>
        <div class="nv-table"><table><caption>Прво органи са највише таквих година, 2015–2022.</caption><thead><tr><th scope="col">Орган</th><th scope="col" class="num">Таквих година</th><th scope="col">Коме</th><th scope="col" class="num">Удео</th></tr></thead><tbody>${f.half.slice(0, 10).map(halfRow).join('')}</tbody><tbody id="nv-pola" hidden>${f.half.slice(10).map(halfRow).join('')}</tbody></table></div>
        ${f.half.length > 10 ? `<p><button type="button" data-do="half">Прикажи свих ${f.half.length}</button></p>` : ''}</section>
        <div class="nv-two"><section><h2>Највећи збирови на конкурсима за медије</h2><p>Збир додељених износа по подносиоцу, 2015–2022, према објављеним доделама. Предузетници нису на овој листи.</p>
        <ol class="nv-rank bars">${f.top.map((n) => `<li>${go(n)}<i style="width:${((A[n].sum / most) * 100).toFixed(1)}%"></i><small>${E.short(A[n].sum)}, ${E.awards(A[n].awards)}</small></li>`).join('')}</ol><p class="nv-muted">Збир Радио телевизије Нови Пазар укључује један запис од 151,6 милиона динара из 2015, који није упоређен са одлуком.</p></section>
        <section><h2>Код највише различитих органа</h2><p>Број општина, градова и других органа који су подносиоцу доделили средства.</p>
        <ol class="nv-rank bars">${f.wide.map(([n, count]) => `<li>${go(n)}<i style="width:${((count / f.wide[0][1]) * 100).toFixed(1)}%"></i><small>${count} ${E.plural(count, 'орган', 'органа', 'органа')}, ${E.short(A[n].sum)}</small></li>`).join('')}</ol></section></div>
        <section id="nv-ugovori"><h2>Највеће забележене уговорене вредности</h2><p class="nv-muted">Учитавање…</p></section>
        <section><h2>Укупно по годинама</h2><p>Додељени износи на конкурсима за медије. Динари су из тих година, без прерачунавања због инфлације.</p><ol class="nv-rank bars">${f.years.map(([y, count, sum]) => `<li><b>${y}.</b><i style="width:${((sum / yearMost) * 100).toFixed(1)}%"></i><small>${E.short(sum)}, ${E.awards(count)}</small></li>`).join('')}</ol></section>
        <section><h2>Шта је у запису, а шта није</h2><ul class="nv-gaps"><li>Доделе на конкурсима за медије од 2015. до 2022: ${E.digits(f.years.reduce((s, y) => s + y[1], 0), 0)}. Извор је датотека са ${link(book.base.grantSource[0], 'Портала отворених података')}. Ред који је у датотеци уписан више пута рачунат је једном, па се збир мало разликује од <a href="index.html#/konkursi">стране са архивским редовима</a>.</li>
        <li>Набавке, уговори, зајмови и помени износа: само појединачно прегледани записи из предмета и докумената.</li><li>Није ту: цео регистар јавних набавки, огласи државних фирми у медијима, субвенције, дотације ван медија и подаци о исплатама.</li>
        <li>Процена, понуда, додела, уговор, аванс и исплата су различите ствари. Овде се никад не сабирају заједно.</li><li>Кандидати на изборима 27. децембра 2026. нису на овој страни.</li></ul></section>`;
      doc.title = 'Прати новац | Досије';
      say.textContent = '';
      select.value = '';
      current = null;
      await full();
      if (!ownsRoute()) return;
      const place = $('nv-ugovori');
      if (!place) return;
      const line = (r, currency) => { const x = r.a.find((v) => v[2] === currency); return `<li><b>${E.exact(x[1], currency)}</b> ${esc(r.t)}<small>${[(r.p || []).map(actorLink).join(', '), (r.r || []).map(actorLink).join(', ')].filter(Boolean).join(' → ')}; ${day(r.d)}; ${esc(x[3])}. Извор: ${cite(r)}</small></li>`; };
      const lists = ['EUR', 'RSD'].map((c) => [c, f.contracts[c].map((n) => G.extra.records[n])]);
      place.innerHTML = `<h2>Највеће забележене уговорене вредности</h2><p>Међу појединачно прегледаним уговорима, не у целој Србији. Вредност у уговору није доказ исплате.</p><div class="nv-two">${lists.map(([c, rows]) => `<div><h3>${c === 'EUR' ? 'У еврима' : 'У динарима'}</h3><ol class="nv-list">${rows.map((r) => line(r, c)).join('')}</ol></div>`).join('')}</div>`;
    }
    function showNothing(q) {
      const near = E.search(book, q.split(/\s+/)[0] || '', 8);
      host.innerHTML = `<h2>Нема записа за „${esc(q)}”</h2><p>Претражене су доделе на конкурсима за медије од 2015. до 2022. и појединачно прегледани уговори, набавке и зајмови. То што записа нема не значи да новца није било.</p>${near.length ? `<p>Слична имена:</p><ul class="nv-list">${near.map((a) => `<li>${actorLink(a.n)}<small>${esc(TYPE[a.type])}</small></li>`).join('')}</ul>` : ''}<p>Име потражи и у <a href="pitaj.html?q=${encodeURIComponent(q)}">Питај</a> или <a href="trazi.html">затражи документ</a> од надлежног органа.</p><p><a class="nv-link" href="prati-novac.html" data-go="">Почетак ове стране</a></p>`;
      doc.title = 'Нема записа: прати новац | Досије';
      say.textContent = '';
    }
    function showMany(q, hits) {
      host.innerHTML = `<h2>Више имена одговара упису „${esc(q)}”</h2><p>Исто или слично име није исто лице. Изабери једно.</p><ul class="nv-list">${hits.map((a) => `<li>${actorLink(a.n)}<small>${esc(describe(a))}</small></li>`).join('')}</ul>`;
      doc.title = `${q}: прати новац | Досије`;
      say.textContent = '';
    }
    const describe = (a) => [a.trader ? 'предузетник' : TYPE[a.type], a.awards ? `${E.awards(a.awards)}, ${E.short(a.sum)}` : '', a.records ? `${E.entries(a.records)} друге врсте` : ''].filter(Boolean).join('; ');

    async function route(focus) {
      // Only the latest route may commit an actor, title, result status or focus.
      const generation = ++routeGeneration, ownsRoute = () => generation === routeGeneration;
      const now = readAddress(win.location.search || (win.DOSIJE_PREDAJA ? win.DOSIJE_PREDAJA('prati-novac.html') : ''));
      try {
        close();
        if (now.key) {
          const a = book.find(now.key);
          if (a) { input.value = ''; await showActor(a, now.year, ownsRoute); } else showNothing(now.key);
        } else if (now.q.trim()) {
          input.value = now.q;
          const hits = E.search(book, now.q, 30);
          if (hits.length === 1) await showActor(hits[0], 0, ownsRoute); else if (hits.length) showMany(now.q, hits); else showNothing(now.q);
        } else await showFront(ownsRoute);
        if (ownsRoute() && focus) { const head = host.querySelector('.nv-name, h2'); host.scrollIntoView({ block: 'start' }); if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); } }
      } catch (error) { if (ownsRoute()) say.textContent = 'Записи нису учитани. Провери везу и покушај поново.'; }
    }
    const go = (url, focus = true) => { win.history.pushState(null, '', url); route(focus); };

    /* ---- suggestions ---- */
    function close() { list.hidden = true; list.innerHTML = ''; shown = []; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function suggest() {
      if (!book) return;
      shown = E.search(book, input.value, 9);
      active = -1;
      if (!shown.length) { close(); return; }
      list.innerHTML = shown.map((a, i) => `<li role="option" id="nv-p${i}" data-pick="${i}" aria-selected="false"><b>${esc(a.name)}</b><small>${esc(describe(a))}</small></li>`).join('');
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function move(step) {
      if (!shown.length) return;
      active = (active + step + shown.length) % shown.length;
      [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
      input.setAttribute('aria-activedescendant', `nv-p${active}`);
      list.children[active].scrollIntoView({ block: 'nearest' });
    }
    input.addEventListener('input', suggest);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!shown.length) suggest(); move(e.key === 'ArrowDown' ? 1 : -1); }
      else if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); go(address(shown[active].key)); }
    });
    input.addEventListener('blur', () => win.setTimeout(close, 150));
    list.addEventListener('pointerdown', (e) => { const li = e.target.closest('[data-pick]'); if (li) { e.preventDefault(); go(address(shown[+li.dataset.pick].key)); } });
    $('nv-forma').addEventListener('submit', (e) => { e.preventDefault(); if (!book) return; const q = input.value.trim(); go(q ? `?q=${encodeURIComponent(q)}` : 'prati-novac.html'); });
    select.addEventListener('change', () => { if (select.value) go(address(select.value)); });
    host.addEventListener('click', async (e) => {
      const to = e.target.closest('[data-go]');
      if (to && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button)) { e.preventDefault(); go(to.dataset.go ? address(to.dataset.go) : 'prati-novac.html'); return; }
      const year = e.target.closest('[data-year]');
      if (year && current) {
        const y = +year.dataset.year === current.year ? 0 : +year.dataset.year;
        win.history.replaceState(null, '', address(current.a.key, y));
        current.year = y; current.limit = FIRST_ROWS;
        const all = E.rowsOf(G, current.a);
        current.picked = (y ? all.filter((i) => E.yearOf(G, i) === y) : all).sort((p, q) => E.yearOf(G, q) - E.yearOf(G, p) || G.grants.a[q] - G.grants.a[p]);
        host.querySelector('.nv-years').outerHTML = yearsHtml(current.a, all, y);
        drawRows();
        const again = host.querySelector(`[data-year="${y || year.dataset.year}"]`); if (again) again.focus();
        return;
      }
      const act = e.target.closest('[data-do]');
      if (!act) return;
      if (act.dataset.do === 'half') {
        const rows = $('nv-pola');
        rows.hidden = false;
        act.parentElement.remove();
        rows.querySelector('a[href]')?.focus();
      }
      if (act.dataset.do === 'more') { current.limit += 100; drawRows(); }
      if (act.dataset.do === 'print') win.print();
      if (act.dataset.do === 'csv') download().catch(() => { say.textContent = 'Табела није направљена. Покушај поново.'; });
      if (act.dataset.do === 'share') {
        const url = win.location.href;
        try { await win.navigator.clipboard.writeText(url); act.textContent = 'Веза је копирана'; } catch { act.insertAdjacentHTML('afterend', `<input class="nv-copy" readonly aria-label="Веза за дељење" value="${esc(url)}">`); act.nextElementSibling.select(); }
      }
    });
    win.addEventListener('popstate', () => { if (book) route(false); });
    json('osnova').then((base) => {
      book = E.open(base);
      const names = book.actors.filter((a) => a.type === 'o').sort((x, y) => x.name.localeCompare(y.name, 'sr'));
      select.insertAdjacentHTML('beforeend', names.map((a) => `<option value="${esc(a.key)}">${esc(a.name)}</option>`).join(''));
      return route(false);
    }).catch(() => { say.textContent = 'Записи нису учитани. Провери везу и освежи страну.'; });
  }
  return { mount, readAddress, flow, auditParagraph };
}));
