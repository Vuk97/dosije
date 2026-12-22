/* „Власт на дан": the page. Rules are in vlast-engine.js; here only reading of the address and drawing. */
(function (root, make) {
  const api = make(typeof module === 'object' && module.exports ? require('./vlast-engine.js') : root.VlastEngine);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.mount(root);
}(typeof self === 'undefined' ? this : self, (E) => {
  'use strict';
  const MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const MONTHS_OF = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const REACH = 15;
  const FIRST_EVENTS = 8;
  const FOLD = 3;
  const KIND = { r: 'Регистар функција', d: 'Функција наведена у пријави имовине', p: 'Профил у Досијеу' };
  const LEVEL = { c: 'чињеница по извору', n: 'приписани навод', s: 'спорно', z: 'закључак', h: 'сумња', u: 'ниво није уписан' };
  const TAG = { c: 'потврђено записом', o: 'престанак није забележен', u: 'несигурно' };
  const STATE = { vd: 'вршилац дужности', po: 'председник привременог органа' };
  const LAST_KNOWN = 'последње познато стање';
  const longDate = (day) => `${+day.slice(8)}. ${MONTHS_OF[+day.slice(5, 7) - 1]} ${day.slice(0, 4)}.`;
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);

  function length(days) {
    if (days < 60) return `${days} ${plural(days, 'дан', 'дана', 'дана')}`;
    const months = Math.floor(days / 30.4375), y = Math.floor(months / 12), m = months % 12;
    const parts = [];
    if (y) parts.push(`${y} ${plural(y, 'годину', 'године', 'година')}`);
    if (m) parts.push(`${m} ${plural(m, 'месец', 'месеца', 'месеци')}`);
    return `око ${parts.join(' и ')}`;
  }

  /* An address may be typed by anyone: only real days between 2000 and today pass. */
  function readAddress(search, today) {
    const q = new URLSearchParams(search || '');
    const take = (name) => { const v = q.get(name); return v === null || v === '' ? '' : E.isDay(v) && v >= E.MIN && v <= today ? v : null; };
    const day = take('dan'), other = take('uporedi');
    return { day: day || today, other: other || '', bad: day === null || other === null };
  }
  const writeAddress = (day, other) => `?dan=${day}${other ? `&uporedi=${other}` : ''}`;

  /* The date as the record gives it: the narrowest record that holds the edge of the term. */
  function edge(t, which) {
    const w = which === 'a' ? t.a : t.b;
    if (!w) return '';
    if (w[0] === w[1]) return E.srDate(w[0]);
    if (which === 'a' ? t.ad : t.bd) return `${E.srDate(w[0])} или ${E.srDate(w[1])}`;
    const exact = [w[0].slice(0, 7), w[0].slice(0, 4)].find((v) => { const s = E.spanOf(v); return s[0] === w[0] && s[1] === w[1]; });
    return exact ? E.srDate(exact) : `између ${E.srDate(w[0])} и ${E.srDate(w[1])}`;
  }
  function period(t) {
    if (t.seen) return `забележено само: ${t.seen.map((w) => E.srDate(w[0] === w[1] ? w[0] : w[0].slice(0, 4))).join(', ')}`;
    return t.b ? `од ${edge(t, 'a')} до ${edge(t, 'b')}` : `од ${edge(t, 'a').replace(/\.$/, '')}, престанак није забележен`;
  }
  function reason(base, h) {
    const t = h.t;
    switch (h.why) {
      case 'pocetak': return `Почетак је забележен само као ${edge(t, 'a')} Не знамо да ли је функција тог дана већ почела.`;
      case 'pocetak-razlika': return `Записи дају различит дан почетка: ${edge(t, 'a')}`;
      case 'kraj': return `Крај је забележен само као ${edge(t, 'b')} Не знамо да ли је функција тог дана још трајала.`;
      case 'kraj-razlika': return `Записи дају различит дан престанка: ${edge(t, 'b')}`;
      case 'sledeci': return 'Престанак није забележен, а наредни запис почиње негде у том периоду.';
      case 'izmedju': return 'Забележено је пре и после тог дана, али не и за сам дан.';
      case 'star-upis': return 'Упис нема датум престанка, а превише је стар да би важио као доказ за тај дан.';
      case 'posle-snimka': return `Регистар је прочитан ${E.srDate(base.snapshot)} После тога промена није проверена.`;
      case 'posle-vlade': return `Последња провера: по изјави од ${E.srDate(base.cabinetSeen[0])} нова Влада још није била изабрана. После тога није проверено.`;
      case 'samo-godina': return `Извор потврђује функцију само за ${E.srDate(h.at[0].slice(0, 4))}, без дана.`;
      case 'dan': return 'Извор потврђује функцију баш за тај дан.';
      case 'vlada': return `Регистар је прочитан ${E.srDate(base.snapshot)} По изјави од ${E.srDate(base.cabinetSeen[0])} нова Влада још није била изабрана.`;
      default: return '';
    }
  }
  const isLast = (h) => h.why === 'posle-snimka' || h.why === 'posle-vlade';
  const tagOf = (h) => (isLast(h) ? LAST_KNOWN : TAG[h.s]);
  function acting(t, day) {
    if (!t.v || !t.a) return '';
    const so = E.daysBetween(t.a[1], day) + 1;
    const rough = t.a[0] !== t.a[1] ? 'најмање ' : '';
    if (so < 1) return STATE[t.v];
    return `${STATE[t.v]}, тог дана ${rough}${length(so)}${t.b && t.b[1] > day ? `; укупно ${length(E.daysBetween(t.a[1], t.b[0]) + 1)}` : ''}`;
  }

  function tally(rows) {
    const n = { c: 0, o: 0, k: 0, u: 0, sukob: 0, prazno: 0, nema: 0 };
    for (const r of rows) {
      if (r.state === 'nema' || r.state === 'prazno' || r.state === 'sukob') n[r.state] += 1;
      else n[r.holders.some((h) => h.s === 'c') ? 'c' : r.holders.some((h) => h.s === 'o') ? 'o' : r.holders.some(isLast) ? 'k' : 'u'] += 1;
    }
    return n;
  }

  function stateText(row) {
    if (row.state === 'nema') return 'немамо запис за тај дан';
    if (row.state === 'prazno') return row.vacant.k === 't' ? 'привремена овлашћења' : 'мандат престао према извору';
    if (row.state === 'sukob') return 'записи се не слажу';
    return '';
  }
  const urls = (base, t) => [...new Set(t.r.flatMap((r) => r[7].concat(r[10] ? r[10][1] : [])))].map((i) => base.sources[i][3]).filter(Boolean);

  function csv(base, day, rows, address) {
    const cell = (v) => { let s = String(v === undefined || v === null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const out = [['дан', 'група', 'функција', 'стање', 'носилац', 'ознака особе', 'својство', 'од', 'до', 'напомена', 'извори']];
    const group = Object.fromEntries(base.groups);
    for (const row of rows) {
      const p = base.post[row.key];
      if (!row.holders.length) out.push([day, group[p[1]], p[2], stateText(row), '', '', '', '', '', row.vacant ? row.vacant.t : '', row.vacant ? row.vacant.s.map((i) => base.sources[i][3]).join(' ') : '']);
      for (const h of row.holders) {
        out.push([day, group[p[1]], p[2], row.state === 'sukob' ? stateText(row) : tagOf(h), base.people[h.p][1], base.people[h.p][0], h.t.v ? STATE[h.t.v] : '',
          h.t.a ? edge(h.t, 'a') : '', h.t.b ? edge(h.t, 'b') : '', h.t.seen ? `${period(h.t)}. ${reason(base, h)}` : reason(base, h), urls(base, h.t).join(' ')]);
      }
    }
    out.push([`Извор: Досије, Власт на дан, издање ${base.edition}, ${address}`]);
    return `\ufeff${out.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
  }

  const cite = (base, day, other, address) => `Досије, „Власт на дан ${longDate(day)}${other ? ` и ${longDate(other)}` : ''}”, издање од ${longDate(base.edition)} ${address}`;

  function asText(base, day, rows, address) {
    const lines = [`Власт на дан ${longDate(day)}`, ''];
    for (const [key, label] of base.groups) {
      lines.push(label.toUpperCase());
      for (const row of rows.filter((r) => base.post[r.key][1] === key)) {
        const who = row.holders.map((h) => `${base.people[h.p][1]}${h.t.v ? ` (${STATE[h.t.v]})` : ''}, ${period(h.t)} [${tagOf(h)}]`).join(' | ');
        lines.push(`${base.post[row.key][2]}: ${row.state === 'sukob' ? 'записи се не слажу: ' : ''}${who || stateText(row)}`);
      }
      lines.push('');
    }
    lines.push(cite(base, day, '', address));
    return lines.join('\n');
  }

  function mount(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    const el = (tag, attrs, ...kids) => {
      const node = doc.createElement(tag);
      for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v === true ? '' : v);
      for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== '') node.appendChild(typeof kid === 'object' ? kid : doc.createTextNode(String(kid)));
      return node;
    };
    const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); return node; };
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const start = readAddress(win.location.search, today);
    const state = { day: start.day, other: start.other, all: false };
    let base = null, happened = null, days = [];
    const monthNo = (day) => (+day.slice(0, 4) - 2000) * 12 + +day.slice(5, 7) - 1;
    const address = () => new URL(writeAddress(state.day, state.other), win.location.href.split(/[?#]/)[0]).href;
    const say = (text) => { clear($('vl-poruka')).appendChild(doc.createTextNode(text)); };
    const person = (p) => el('a', { href: `index.html#/osoba/${encodeURIComponent(base.people[p][0])}` }, base.people[p][1]);
    const linkOut = (i) => { const s = base.sources[i]; return s && /^https?:/.test(s[3]) ? el('a', { href: s[3], rel: 'noopener noreferrer', target: '_blank' }, `${s[1] || 'извор'}: ${s[0]}${s[2] ? `, ${E.srDate(s[2])}` : ''}`) : null; };
    const srcList = (ids) => ids.map((i) => el('p', {}, linkOut(i)));
    const jump = (day, label) => { const b = el('button', { type: 'button' }, label); b.addEventListener('click', () => go(day, state.other, true)); return b; };

    function records(t) {
      return el('ul', { class: 'vl-recs' }, t.r.map(([k, title, inst, from, to, by, level, ids, note, seen, closed]) => el('li', {},
        el('p', {}, el('b', {}, KIND[k]), ` · ${LEVEL[level] || LEVEL.u}`),
        el('p', {}, inst ? `${title}, ${inst}` : title, note ? ` (${note})` : ''),
        el('p', {}, seen ? `Забележено: ${seen.map(E.srDate).join(', ')}` : `Период у запису: од ${E.srDate(from)} ${to ? `до ${E.srDate(to)}` : 'престанак није наведен'}`),
        by ? el('p', {}, `Именовање: ${by}`) : k === 'p' ? null : el('p', { class: 'vl-muted' }, 'Ко је именовао: није у запису.'),
        closed ? [el('p', {}, `Престанак: ${closed[0]}`), srcList(closed[1])] : null,
        srcList(ids))));
    }

    function holder(row, h) {
      const t = h.t;
      return el('div', { class: 'vl-holder' },
        el('p', { class: 'vl-who' }, person(h.p)),
        el('p', { class: 'vl-when' }, period(t)),
        t.v ? el('p', { class: 'vl-when' }, el('span', { class: 'vl-tag vd' }, acting(t, state.day))) : null,
        row.state === 'smena' ? el('span', { class: 'vl-tag' }, h.out ? 'тог дана предаје дужност' : 'тог дана преузима дужност') : el('span', { class: `vl-tag ${h.s}` }, tagOf(h)),
        reason(base, h) ? el('p', { class: 'vl-why' }, reason(base, h)) : null,
        el('details', {}, el('summary', {}, `Запис и извори (${t.r.length})`), records(t),
          h.why === 'vlada' || h.why === 'posle-vlade' ? [srcList(base.cabinetSeen[2])] : null));
    }

    function around(row) {
      const line = (label, t) => el('p', {}, `${label}: `, person(t.p), ` (${t.v ? `${STATE[t.v]}, ` : ''}${period(t)})`);
      if (!row.prev && !row.next) return null;
      return el('div', { class: 'vl-side' }, row.prev ? line('Претходни забележен', row.prev) : null, row.next ? line('Следећи забележен', row.next) : null);
    }

    function card(row) {
      const post = base.post[row.key], best = row.holders[0];
      const kind = row.state === 'nema' || row.state === 'prazno' || row.state === 'sukob' ? row.state : best.s;
      const kids = [el('p', { class: 'vl-post' }, post[2])];
      if (row.state === 'sukob') kids.push(el('span', { class: 'vl-tag sukob' }, 'записи се не слажу'), el('p', { class: 'vl-why' }, 'Два записа наводе различите особе за исти дан. Приказујемо оба.'));
      kids.push(row.holders.map((h) => holder(row, h)));
      if (row.state === 'prazno') {
        kids.push(el('span', { class: 'vl-tag nema' }, stateText(row)), el('p', { class: 'vl-why' }, `${base.people[row.vacant.p][1]}: ${row.vacant.t}`), srcList(row.vacant.s));
      }
      if (row.state === 'nema') {
        kids.push(el('p', { class: 'vl-why' }, 'Немамо запис за тај дан. То не значи да је место било празно.'),
          el('p', { class: 'vl-side' }, el('a', { href: 'index.html#/doprinesi' }, 'Допуни'), ' · ', el('a', { href: 'trazi.html#tz-free', title: `Тражи: ${post[4]}` }, 'Затражи документ'), ` (${post[4]})`));
      }
      if (row.maybe.length) kids.push(el('p', { class: 'vl-side' }, 'Могуће и: ', row.maybe.map((h, n) => [n ? ', ' : '', person(h.p)])));
      if (!post[3] && row.holders.length) kids.push(el('p', { class: 'vl-side' }, 'Списак може бити непотпун.'));
      kids.push(around(row));
      return el('li', { class: `vl-card ${kind}` }, kids);
    }

    function save(name, text) {
      const url = win.URL.createObjectURL(new win.Blob([text], { type: 'text/csv;charset=utf-8' }));
      const a = el('a', { href: url, download: name });
      doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
      win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
    }
    async function copy(text, done, box) {
      try { await win.navigator.clipboard.writeText(text); say(done); } catch (_) {
        const area = el('textarea', { class: 'vl-copy', readonly: true, 'aria-label': 'Текст за копирање' });
        area.value = text; clear(box).appendChild(area); area.focus(); area.select(); say('Означи и копирај текст испод.');
      }
    }
    function actions(rows) {
      const box = el('div', {});
      const button = (label, run) => { const b = el('button', { type: 'button' }, label); b.addEventListener('click', run); return b; };
      return [el('div', { class: 'vl-actions' },
        button('Копирај везу и навод', () => copy(cite(base, state.day, state.other, address()), 'Навод са адресом је копиран.', box)),
        button('Копирај таблу као текст', () => copy(asText(base, state.day, rows, address()), 'Табла је копирана са наводом.', box)),
        button('Преузми CSV', () => save(`vlast-${state.day}.csv`, csv(base, state.day, rows, address())))), box];
    }

    function drawBoard(rows) {
      const n = tally(rows);
      const chip = (kind, count, text) => (count ? el('li', {}, el('span', { class: `vl-tag ${kind}` }, `${count} ${text}`)) : null);
      return [el('h2', {}, `Ко је држао функције ${longDate(state.day)}`),
        el('ul', { class: 'vl-sum', 'aria-label': 'Стање табле' }, chip('c', n.c, 'потврђено записом'), chip('o', n.o, 'без забележеног престанка'), chip('u', n.k, 'последње познато стање'), chip('u', n.u, 'несигурно'),
          chip('sukob', n.sukob, 'са записима који се не слажу'), chip('nema', n.prazno, 'без носиоца према извору'), chip('nema', n.nema, 'без записа')),
        state.day > base.edition ? el('p', { class: 'vl-muted' }, `Подаци су закључени ${longDate(base.edition)}`) : null,
        actions(rows),
        el('nav', { class: 'vl-jump', 'aria-label': 'Делови табле' }, base.groups.map(([key, label]) => el('a', { href: `#vl-${key}` }, label))),
        base.groups.map(([key, label]) => {
          const mine = rows.filter((r) => base.post[r.key][1] === key), empty = mine.filter((r) => r.state === 'nema');
          const fold = empty.length > FOLD;       // many gaps in one group: name them in one line, cards one press away
          const shown = fold ? mine.filter((r) => r.state !== 'nema') : mine;
          return [el('h3', { id: `vl-${key}`, tabindex: '-1' }, label), shown.length ? el('ul', { class: 'vl-grid' }, shown.map(card)) : null,
            fold ? el('details', { class: 'vl-gaps' }, el('summary', {}, `Немамо запис за тај дан: ${empty.length} ${plural(empty.length, 'функција', 'функције', 'функција')}`),
              el('ul', { class: 'vl-grid' }, empty.map(card))) : null,
            fold ? el('p', { class: 'vl-muted' }, `${empty.map((r) => base.post[r.key][2]).join(', ')}.`) : null];
        })];
    }

    function drawCompare() {
      const [a, b] = [state.day, state.other].sort();
      const c = E.compare(base, a, b), A = E.srDate(a), B = E.srDate(b);
      const names = (keys) => keys.map((k) => base.post[k][2]).join(', ');
      const bucket = (title, list, text, none) => el('section', { class: 'vl-bucket' }, el('h3', {}, `${title} (${list.length})`),
        list.length ? el('ul', {}, list.map((r) => el('li', {}, person(r.p), r.u ? ' (несигурно)' : '', el('small', {}, text(r))))) : el('p', { class: 'vl-muted' }, none));
      const cellOf = (row, day) => el('td', { 'data-day': E.srDate(day) }, row.holders.length ? row.holders.filter((h) => !h.out).map((h) => el('div', {}, person(h.p), el('small', {}, `${h.t.v ? `${STATE[h.t.v]}; ` : ''}${tagOf(h)}`)))
        : el('span', { class: 'vl-muted' }, stateText(row)));
      const changed = (p) => { const s = (r) => r.holders.filter((h) => !h.out).map((h) => h.p).sort().join(); return p.a.holders.length && p.b.holders.length && s(p.a) !== s(p.b); };
      return [el('h2', {}, `${longDate(a)} и ${longDate(b)}`),
        el('p', { class: 'vl-muted' }, 'Иста особа значи исти запис о особи, никад само исто име. „Није више на табли” значи да је функција тог другог дана забележена код неког другог. Не говори зашто.'),
        el('div', { class: 'vl-buckets' },
          bucket('Променили функцију', c.moved, (r) => `${names(r.was)} → ${names(r.is)}`, 'Нико од забележених.'),
          bucket('Нису више на табли', c.left, (r) => names(r.was), 'Нико од забележених.'),
          bucket('Нови на табли', c.came, (r) => names(r.is), 'Нико од забележених.'),
          bucket('Остали на истој функцији', c.stayed, (r) => names(r.is) + (r.lost.length ? `; више не: ${names(r.lost)}` : '') + (r.gained.length ? `; сада и: ${names(r.gained)}` : ''), 'Нико од забележених.')),
        c.unknown.length ? el('p', { class: 'vl-muted' }, `Не може да се упореди, јер за један од два дана немамо запис: ${names(c.unknown.map((x) => x.key))}.`) : null,
        el('div', { class: 'vl-table vl-compare' }, el('table', {}, el('caption', {}, 'Функција по функција. Истакнути су редови у којима је носилац други.'),
          el('thead', {}, el('tr', {}, ['Функција', A, B].map((x) => el('th', { scope: 'col' }, x)))),
          el('tbody', {}, c.posts.filter((p) => p.a.state !== 'nema' || p.b.state !== 'nema').map((p) => el('tr', { class: changed(p) ? 'promena' : null },
            el('th', { scope: 'row' }, base.post[p.key][2]), cellOf(p.a, a), cellOf(p.b, b))))))];
    }

    function drawEvents() {
      const box = clear($('vl-tada'));
      box.appendChild(el('h2', {}, 'Шта се тада дешавало'));
      if (!happened) { box.appendChild(el('p', { class: 'vl-muted' }, happened === null ? 'Учитавање догађаја…' : 'Догађаји нису учитани. Освежи страницу.')); return; }
      const near = E.eventsAround(happened.e, state.day, REACH);
      box.appendChild(el('p', { class: 'vl-muted' }, `Датирани записи из предмета, од ${E.srDate(near.from)} до ${E.srDate(near.to)} Поклапање је само календарско: не показује везу догађаја са особама на табли.`));
      const item = ([date, id, n, text, level, planned, sources]) => el('li', {}, el('time', { datetime: date }, E.srDate(date)), el('div', {},
        el('a', { href: `index.html#/slucaj/${encodeURIComponent(id)}?dogadjaj=${n}` }, happened.c[id]),
        el('p', {}, text), el('small', { class: 'vl-muted' }, `${planned ? 'заказано · ' : ''}${LEVEL[level]} · ${sources} ${plural(sources, 'извор', 'извора', 'извора')}`)));
      const list = near.exact, shown = state.all ? list : list.slice(0, FIRST_EVENTS);
      if (list.length) box.appendChild(el('ol', { class: 'vl-events' }, shown.map(item)));
      else box.appendChild(el('p', {}, 'У том раздобљу немамо догађај са тачним даном.'));
      if (shown.length < list.length) { const more = el('button', { type: 'button' }, `Прикажи свих ${list.length}`); more.addEventListener('click', () => { state.all = true; drawEvents(); }); box.appendChild(more); }
      if (near.month.length) box.appendChild(el('details', {}, el('summary', {}, `Забележено само као тај месец (${near.month.length})`), el('ol', { class: 'vl-events' }, near.month.map(item))));
    }

    function drawAbout() {
      const c = base.coverage, share = (n) => `${(100 * n / c.days).toFixed(0)}%`;
      clear($('vl-o')).appendChild(el('details', {}, el('summary', {}, 'Колико дана покривају записи и како се рачуна'),
        el('p', {}, `Удео дана од ${E.srDate(c.from)} до ${E.srDate(c.to)} за које имамо запис. Празнине су позив на допуну.`),
        el('div', { class: 'vl-table' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Функција'), ['Потврђено', 'Без забележеног престанка', 'Несигурно', 'Без записа'].map((x) => el('th', { scope: 'col', class: 'num' }, x)))),
          el('tbody', {}, base.posts.map(([key, , label]) => { const v = c.posts[key]; return el('tr', {}, el('th', { scope: 'row' }, label), [v[0], v[1], v[2], c.days - v[0] - v[1] - v[2]].map((n) => el('td', { class: 'num' }, share(n)))); })))),
        el('ul', {}, ['Запис „од 2018.” не доказује ниједан одређен дан те године, па је цела година несигурна.',
          'Последњи забележен дан још припада носиоцу. Кад двоје имају исти дан, приказан је као дан смене.',
          `Упис без датума престанка важи до наредног носиоца, до избора нове Владе или најдуже четири године. Регистар је прочитан ${E.srDate(base.snapshot)}`,
          'Период из пријаве имовине навела је сама особа. Он не показује акт о именовању.',
          'Записи се спајају по ознаци особе, никад само по имену.'].map((x) => el('li', {}, x))),
        el('p', {}, el('a', { href: 'index.html#/godine' }, 'Године моћи'), ' показују исто раздобље по годинама и предметима.')));
    }

    function draw() {
      const rows = E.board(base, state.day);
      $('vl-dan').value = state.day; $('vl-drugi').value = state.other; $('vl-bez').hidden = !state.other;
      $('vl-mesec').value = monthNo(state.day);
      clear($('vl-mesec-ime')).appendChild(doc.createTextNode(`${MONTHS[+state.day.slice(5, 7) - 1]} ${state.day.slice(0, 4)}.`));
      $('vl-mesec').setAttribute('aria-valuetext', `${MONTHS[+state.day.slice(5, 7) - 1]} ${state.day.slice(0, 4)}.`);
      $('vl-pre').disabled = !days.some((d) => d < state.day); $('vl-posle').disabled = !days.some((d) => d > state.day);
      for (const b of $('vl-prekretnice').childNodes) b.setAttribute('aria-pressed', String(b.getAttribute('data-dan') === state.day));
      const box = clear($('vl-tabla'));
      for (const node of (state.other ? [drawCompare(), el('details', {}, el('summary', {}, `Цела табла за ${longDate(state.day)}`), drawBoard(rows))] : drawBoard(rows)).flat(4)) if (node) box.appendChild(node);
      drawEvents();
      const n = tally(rows);
      say(`${longDate(state.day)} Забележен носилац за ${n.c + n.o + n.k + n.u + n.sukob} од ${rows.length} функција.`);
      doc.title = `Власт на дан ${E.srDate(state.day)} | Досије`;
    }
    function go(day, other, push) {
      state.day = day; state.other = other === day ? '' : other; state.all = false;
      try { win.history[push ? 'pushState' : 'replaceState'](null, '', writeAddress(state.day, state.other)); } catch (_) { /* file:// */ }
      draw();
    }

    async function load() {
      const get = async (name) => { const r = await win.fetch(`vlast-data/${name}.json`); if (!r.ok) throw new Error(name); return r.json(); };
      try { base = E.prepare(await get('osnova')); } catch (_) { say('Записи нису учитани. Провери везу и освежи страницу.'); return; }
      days = E.changes(base);
      for (const id of ['vl-dan', 'vl-drugi']) $(id).setAttribute('max', today);
      $('vl-mesec').setAttribute('max', monthNo(today));
      for (const [day, label] of [[today, 'Данас'], ...base.turning.filter((t) => t[0] <= today).reverse()]) {
        const b = jump(day, ''); b.setAttribute('data-dan', day);
        b.appendChild(el('small', {}, E.srDate(day))); b.appendChild(doc.createTextNode(label)); $('vl-prekretnice').appendChild(b);
      }
      drawAbout(); draw();
      if (start.bad) say('Адреса није садржала исправан дан од 2000. до данас, па приказујемо данашњи дан или таблу без поређења.');
      $('vl-forma').addEventListener('submit', (e) => {
        e.preventDefault();
        const a = $('vl-dan').value, b = $('vl-drugi').value, ok = (d) => E.isDay(d) && d >= E.MIN && d <= today;
        if (!ok(a) || (b && !ok(b))) say('Унеси дан од 1. јануара 2000. до данас.'); else go(a, b, true);
      });
      $('vl-dan').addEventListener('change', () => { const a = $('vl-dan').value; if (E.isDay(a) && a >= E.MIN && a <= today) go(a, state.other, true); });
      $('vl-bez').addEventListener('click', () => go(state.day, '', true));
      $('vl-pre').addEventListener('click', () => go(days.filter((d) => d < state.day).pop() || state.day, state.other, true));
      $('vl-posle').addEventListener('click', () => go(days.find((d) => d > state.day) || state.day, state.other, true));
      $('vl-mesec').addEventListener('input', () => {
        const m = +$('vl-mesec').value, month = `${2000 + Math.floor(m / 12)}-${String(m % 12 + 1).padStart(2, '0')}`;
        const last = E.spanOf(month)[1], day = `${month}-${state.day.slice(8)}`;
        const pick = day > last ? last : day;
        go(pick > today ? today : pick, state.other, false);
      });
      win.addEventListener('popstate', () => { const s = readAddress(win.location.search, today); state.day = s.day; state.other = s.other; draw(); });
      try { happened = await get('dogadjaji'); } catch (_) { happened = false; }
      drawEvents();
    }
    return load();
  }

  return { mount, readAddress, writeAddress, longDate, length, edge, period, reason, tagOf, tally, stateText, csv, cite, asText };
}));
