/* Шта истиче: detention terms, limitation dates and scheduled hearings, by the reader's clock in Belgrade time.
   The dates are computed when the page is built (scripts/build_sat.py); here a row only learns whether its day has passed.
   A passed term never says that somebody is still detained or is free. Nothing leaves the browser. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const DAY = 864e5, MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const OF = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const WORDS = { 2: 'две', 3: 'три', 4: 'четири', 5: 'пет', 6: 'шест', 8: 'осам', 10: 'десет', 12: 'дванаест', 15: 'петнаест', 20: 'двадесет', 30: 'тридесет', 40: 'четрдесет' };
  const NAMES = { pritvor: 'Притвор', zadrzavanje: 'Задржавање', zabrana: 'Мера уместо притвора', poternica: 'Потерница', pusten: 'Пуштени', odbijeno: 'Притвор није одређен' };
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const daysText = (n) => `${num(n)} ${plural(n, 'дан', 'дана', 'дана')}`;
  const yearsText = (n) => `${n} ${plural(n, 'година', 'године', 'година')}`;
  const wordYears = (n) => `${WORDS[n]} ${n < 5 ? 'године' : 'година'}`;
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // when(): 25. децембра 2026, or a month alone in the nominative. whenOf(): the genitive, after „од" and „до".
  function when(d) {
    const [y, m, day] = d.split('-').map(Number);
    return day ? `${day}. ${OF[m - 1]} ${y}.` : m ? `${MONTHS[m - 1]} ${y}.` : `${y}. година`;
  }
  const whenOf = (d) => { const [y, m, day] = d.split('-').map(Number); return day ? when(d) : m ? `${OF[m - 1]} ${y}.` : `${y}. године`; };
  const utc = (iso) => Date.parse(`${iso}T00:00:00Z`);
  // A month or a year counts to its last day, so nothing passes too early.
  function lastDay(d) {
    const [y, m, day] = d.split('-').map(Number);
    return new Date(day ? utc(d) : Date.UTC(m ? y : y + 1, m || 0, 0)).toISOString().slice(0, 10);
  }
  // The day in Belgrade at this moment. A term ends when that day is over there, wherever the reader is.
  const today = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  const left = (d, day) => Math.round((utc(lastDay(d)) - utc(day)) / DAY);
  // Whole years, then the rest in days, from the calendar and not from an average year.
  function span(from, to) {
    const [y1, m1, d1] = from.split('-').map(Number), [y2, m2, d2] = to.split('-').map(Number);
    let years = y2 - y1 - (m2 < m1 || m2 === m1 && d2 < d1 ? 1 : 0);
    const mark = new Date(Date.UTC(y1 + years, m1 - 1, d1));
    if (mark.getUTCDate() !== d1) mark.setUTCDate(0);                           // 29 February in a common year
    return { years, days: Math.round((utc(to) - mark.getTime()) / DAY) };
  }
  function longLeft(d, day) {
    const n = left(d, day);
    if (n < 61) return daysText(Math.max(0, n));
    const s = span(day, lastDay(d));
    return s.years ? `${yearsText(s.years)}${s.days ? ` и ${daysText(s.days)}` : ''}` : daysText(n);
  }

  /* tece: the term runs. prosao: its last day is over and the record has no newer step. noviji: the record already holds a newer step.
     bez: no source gives a term. gotov: released, or detention was not ordered. */
  function state(row, day) {
    if (row.v === 'pusten' || row.v === 'odbijeno') return 'gotov';
    if (row.z) return 'noviji';
    if (!row.e) return 'bez';
    return left(row.e, day) < 0 ? 'prosao' : 'tece';
  }
  function verdict(row, day) {
    const s = state(row, day);
    if (s === 'gotov') return row.v === 'pusten' ? 'Забележено пуштање на слободу' : 'Суд није одредио притвор';
    if (s === 'noviji') return `Има новијег записа од ${whenOf(row.z[0])}`;
    if (s === 'bez') return row.v === 'poternica' ? 'Рок не тече у нашем запису' : 'Извори не наводе до када траје';
    if (s === 'prosao') return row.v === 'zabrana' ? `Рок мере је прошао ${whenOf(row.e)} Записа о продужењу или укидању још нема.` : `Рок је прошао ${whenOf(row.e)} Записа о продужењу или пуштању још нема.`;
    const n = left(row.e, day), low = row.r ? left(row.r, day) : n;
    if (n === 0) return 'Рок истиче данас';
    if (low < 0) return `Најраније је могао да истекне ${whenOf(row.r)}, а најкасније истиче за ${daysText(n)}`;
    return low === n ? `Још ${daysText(n)}` : `Још ${low} до ${daysText(n)}`;
  }
  // How the last day was counted, in words.
  function counted(row) {
    if (!row.e) return '';
    if (row.v === 'zadrzavanje') return `Задржавање траје најдуже 48 сати. Час почетка није објављен, па је последњи могући дан ${when(row.e)}`;
    if (row.m) return `Мера је одређена на ${WORDS[row.m]} ${plural(row.m, 'месец', 'месеца', 'месеци')}, најкасније до ${whenOf(row.e)}`;
    const base = row.l ? `Лишење слободе: ${when(row.l)}` : `Одређен је ${when(row.d)}`;
    const times = row.p === 1 ? `Рок је до ${row.j} дана` : `Рок је до ${row.j} дана, продужен ${row.p === 2 ? 'једном' : 'два пута'}`;
    return `${base} ${times}, па истиче ${row.r ? `између ${whenOf(row.r)} и ${whenOf(row.e)}` : `најкасније ${whenOf(row.e)}`}${row.x ? ' Исти дан наводи и извор.' : ''}`;
  }
  // The working of a limitation date in plain words.
  function working(row) {
    const years = wordYears(row.y), twice = wordYears(2 * row.y);
    const act = `Време дела по извору: ${row.f ? `од ${whenOf(row.f)} до ${whenOf(row.d)}` : when(row.d)}`;
    return `${act}${/\.$/.test(act) ? '' : '.'} Највећа казна је ${WORDS[row.h] || row.h} година затвора. За толику казну закон даје ${years}, а ни уз прекиде не може дуже од ${twice}.`;
  }
  const limitOver = (row, day) => left(row.e, day) < 0;
  // Part of the whole time that has passed, for the bar.
  function share(row, day) {
    const a = utc(lastDay(row.d)), b = utc(lastDay(row.e));
    return Math.min(1, Math.max(0, (utc(day) - a) / (b - a)));
  }
  function order(data, day) {
    const by = (f) => (a, b) => f(a) - f(b) || a.i.localeCompare(b.i), group = (s) => data.pritvor.filter((r) => state(r, day) === s);
    return {
      tece: group('tece').sort(by((r) => utc(r.e))), noviji: group('noviji'), prosao: group('prosao').sort(by((r) => -utc(r.e))), bez: group('bez').sort(by((r) => -utc(r.d))), gotov: group('gotov').sort(by((r) => -utc(r.d))),
      zastarelost: [...data.zastarelost].sort(by((r) => utc(lastDay(r.e)))),
      gotovo: [...data.gotovo].sort(by((r) => -lasted(r))),
      zakazano: [...data.zakazano].sort(by((r) => utc(r.d))),
    };
  }
  // Years between the two dates of a time-barred case. Rough dates give a rough number, so months are left out.
  function lasted(row) {
    const [a, b] = [row.d[0], row.e[0]];
    if (a.length === 10 && b.length === 10) return span(a, b).years;
    const at = (d) => { const [y, m] = d.split('-').map(Number); return y * 12 + (m ? m - 1 : 0); };
    return Math.max(1, Math.floor((at(b) - at(a) + (a.length === 4 ? -11 : 0)) / 12));
  }

  /* Calendar file. One all-day entry a row, on the last day of the term. */
  function entry(row, day) {
    if (row.q && row.y) return { i: row.i, d: lastDay(row.e), t: `Застарева: ${row.k}`, x: `${row.q}, ${row.a}. ${working(row)}${row.e.length < 10 ? ' Извор не даје тачан дан, па је у календару последњи дан тог периода.' : ''}`, s: row.s };
    if (row.v) return state(row, day) === 'tece' ? { i: row.i, d: row.e, t: `Истиче ${row.v === 'zabrana' ? 'мера' : row.v === 'zadrzavanje' ? 'задржавање' : 'притвор'}: ${row.k}`, x: `${counted(row)} Рок може да буде продужен или укинут раније.`, s: row.s } : null;
    return row.t && row.d.length === 10 && left(row.d, day) >= 0 ? { i: row.i, d: row.d, t: `Заказано: ${row.n}`, x: row.t, s: row.s } : null;
  }
  const slip = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  // A line of a calendar file is at most 75 bytes; Cyrillic letters are two bytes each.
  function fold(line) {
    const out = []; let part = '', size = 0;
    for (const c of line) {
      const n = new TextEncoder().encode(c).length;
      if (size + n > (out.length ? 74 : 75)) { out.push(part); part = ''; size = 0; }
      part += c; size += n;
    }
    return [...out, part].join('\r\n ');
  }
  function calendar(entries, address, stamp, tr = (s) => s) {
    const flat = (iso) => iso.replace(/-/g, ''), next = (iso) => new Date(utc(iso) + DAY).toISOString().slice(0, 10);
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dosije//Sta istice//SR', 'CALSCALE:GREGORIAN',
      ...entries.flatMap((e) => ['BEGIN:VEVENT', `UID:${e.i}@dosije-sta-istice`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${flat(e.d)}`, `DTEND;VALUE=DATE:${flat(next(e.d))}`,
        `SUMMARY:${slip(tr(e.t))}`, `DESCRIPTION:${slip(`${tr(e.x)}\n${tr('Извор')}: ${e.s[0][2]}`)}`, `URL:${address}#${e.i}`, 'TRANSP:TRANSPARENT', 'END:VEVENT']),
      'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }

  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), tr = (s) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(s) : s);
    const address = win.location.href.replace(/[?#].*$/, '');
    let data, day, rows;
    const sources = (r) => `<p class="st-src">Извор: ${r.s.map(([name, at, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}${at ? `, ${esc(when(at).replace(/ година$/, '.'))}` : ''}</a>`).join(' · ')}</p>`;
    const link = (r) => (r.c ? `<a class="st-case" href="index.html#/slucajevi/${encodeURIComponent(r.c)}">${esc(r.n)}</a>` : `<span class="st-case">${esc(r.n)}</span>`);
    const tools = (r) => `<p class="st-tools">${entry(r, day) ? `<button type="button" data-ics="${esc(r.i)}" aria-label="Сачувај у календар: ${esc(r.k || r.n)}">У календар</button>` : ''}<button type="button" data-veza="${esc(r.i)}" aria-label="Копирај везу: ${esc(r.k || r.n)}">Копирај везу</button></p>`;
    const bar = (part) => `<div class="st-progress" aria-hidden="true"><i style="width:${(part * 100).toFixed(1)}%"></i></div>`;

    const more = (inner) => `<details><summary>Рачун и напомена</summary>${inner}</details>`;
    function person(r) {
      const s = state(r, day), n = s === 'tece' ? left(r.e, day) : null;
      return `<li class="st-card s-${s}" id="${esc(r.i)}" tabindex="-1"><p class="st-tag">${esc(NAMES[r.v])}</p><h3>${esc(r.k)}</h3>
        <p class="st-now">${esc(verdict(r, day))}${s === 'tece' && n > 0 ? `<span>до ${esc(whenOf(r.e))}</span>` : ''}</p>
        ${s === 'tece' ? bar(1 - n / Math.max(1, left(r.e, r.l || r.d))) : ''}
        ${r.z ? `<p>${esc(r.z[1])}</p>` : ''}
        <p>Предмет: ${link(r)}</p>
        ${more(`<p>${esc(r.dt || `${r.v === 'pusten' ? 'Одлука' : r.v === 'odbijeno' ? 'Одлука' : r.p > 1 ? 'Последње продужење' : 'Одређено'}: ${when(r.d)}`)} ${esc(r.o === 'Суд' ? 'Извор не наводи који је суд одлучио.' : `${r.o}.`)}</p>
        ${r.e ? `<p>${esc(counted(r))}</p>` : ''}${r.t ? `<p>${esc(r.t)}</p>` : ''}`)}${sources(r)}${tools(r)}</li>`;
    }
    function limit(r) {
      const over = limitOver(r, day);
      return `<li class="st-card st-limit${over ? ' s-prosao' : ''}" id="${esc(r.i)}" tabindex="-1"><p class="st-tag">${esc(r.q)}</p><h3>${esc(r.k)}</h3>
        <p class="st-now">${over ? `По овом рачуну рок је прошао: ${esc(when(r.e))} Да ли је орган то утврдио, запис не каже.` : `${r.g ? 'Најраније ' : ''}${esc(when(r.e))}<span>још ${esc(longLeft(r.e, day))}</span>`}</p>
        ${bar(share(r, day))}
        <p>Кривични законик, ${esc(r.a)}. Предмет: ${link(r)}</p>
        ${r.g ? `<p>Ако је реч о тежем облику (${esc(r.g[1])}), казна је до ${esc(WORDS[r.g[0]])} година, а рок истиче касније: ${esc(when(r.g[2]))}</p>` : ''}
        ${r.w ? '<p>Пресуда је донета, а запис не каже да ли је правоснажна. Ако јесте, овај рок више не важи.</p>' : ''}
        ${more(`<p>${esc(working(r))}</p>
        ${r.b ? `<p>${esc(r.b[1])} ${left(r.b[0], day) < 0 ? 'Краћи рок, без нових радњи, прошао би' : 'Ако после тога није било нових радњи, краћи рок истиче'} ${esc(whenOf(r.b[0]))}</p>` : ''}
        ${r.t ? `<p>${esc(r.t)}</p>` : ''}`)}${sources(r)}${tools(r)}</li>`;
    }
    const ended = (r) => `<li class="st-card st-ended" id="${esc(r.i)}" tabindex="-1"><p class="st-now">${r.u ? 'Најмање ' : ''}${esc(yearsText(lasted(r)))}</p><h3>${esc(r.k)}</h3>
        <p class="st-tag">${esc(r.q)}</p><p>Од: ${esc(when(r.d[0]))} (${esc(r.d[1])}). До: ${esc(when(r.e[0]))} (${esc(r.e[1])}).</p><p>${esc(r.t)}</p><p>Предмет: ${link(r)}</p>${sources(r)}${tools(r)}</li>`;
    function planned(r) {
      const n = left(r.d, day);
      return `<li class="st-card${n < 0 ? ' s-prosao' : ''}" id="${esc(r.i)}" tabindex="-1"><p class="st-now">${esc(when(r.d))}<span>${n < 0 ? 'Датум је прошао. Исход још није у овом запису.' : n === 0 ? 'данас' : `за ${esc(daysText(n))}`}</span></p>
        <h3>${esc(r.n)}</h3><p>${esc(r.t)}</p>${r.c ? `<p><a href="index.html#/slucajevi/${encodeURIComponent(r.c)}">Отвори предмет</a></p>` : ''}${sources(r)}${tools(r)}</li>`;
    }
    const cards = (list, draw) => `<ol class="st-cards">${list.map(draw).join('')}</ol>`;
    const part = (title, text, list, draw) => (list.length ? `<h3 class="st-sub">${title} <span>${list.length}</span></h3>${text ? `<p class="st-muted">${text}</p>` : ''}${cards(list, draw)}` : '');

    function draw() {
      day = today(win.Date.now());
      const o = order(data, day), first = o.tece[0], limits = o.zastarelost.find((r) => !limitOver(r, day));
      rows = new Map([...data.pritvor, ...data.zastarelost, ...data.gotovo, ...data.zakazano].map((r) => [r.i, r]));
      $('st-zbir').textContent = (`${first ? `Први рок који истиче: ${first.k}, ${whenOf(first.e)} ` : ''}${limits ? `Најранија застарелост на списку: ${when(limits.e)}` : ''}`.trim());
      $('st-skok').innerHTML = [['pritvor', 'Притвор', data.pritvor.length], ['zastarelost', 'Застарелост', data.zastarelost.length], ['gotovo', 'Већ застарело', data.gotovo.length], ['zakazano', 'Заказано', data.zakazano.length]]
        .filter((x) => x[2]).map(([id, name, n]) => `<a href="#${id}"><b>${n}</b> ${name}</a>`).join('');
      $('st-pritvor').innerHTML = part('Рок тече', '', o.tece, person) + part('Има новијег записа', '', o.noviji, person)
        + part('Рок је прошао, а новијег записа нема', 'Не знамо да ли су ове особе у притвору или на слободи.', o.prosao, person)
        + part('Без рока у изворима', '', o.bez, person) + part('Пуштени или притвор није одређен', '', o.gotov, person);
      $('st-zastarelost').innerHTML = cards(o.zastarelost, limit);
      $('st-izvan').innerHTML = `<h3 class="st-sub">Шта није у рачуну <span>${data.izvan.n}</span></h3><p class="st-muted">Још ${data.izvan.n} ${plural(data.izvan.n, 'отворен предмет није', 'отворена предмета нису', 'отворених предмета није')} овде, јер у изворима нисмо нашли и дело и време када је учињено, или их још нисмо проверили. Ово су неки од њих:</p>
        <ul class="st-out">${data.izvan.r.map(([i, t, why]) => `<li><a href="index.html#/slucajevi/${encodeURIComponent(i)}">${esc(t)}</a> ${esc(why)}</li>`).join('')}</ul>`;
      $('st-gotovo').innerHTML = cards(o.gotovo, ended);
      $('st-gotovo-broj').textContent = (`У ${data.gotovo.length} ${plural(data.gotovo.length, 'предмету', 'предмета', 'предмета')} из записа гоњење је застарело, у целини или делом. Број година је време између два наведена датума.${data.held ? ' Један ред није приказан током изборне тишине.' : ''}`);
      $('st-zakazano').innerHTML = cards(o.zakazano, planned);
      $('zakazano').hidden = !data.zakazano.length;
      const steps = data.law.r, line = ([over, years], k) => `<tr><td>${k === steps.length - 1 ? 'до једне године или новчана' : `преко ${over} ${plural(over, 'године', 'године', 'година')}`}</td><td>${yearsText(years)}</td><td>${yearsText(2 * years)}</td></tr>`;
      $('st-rokovi').innerHTML = `<div class="st-scroll" tabindex="0" role="region" aria-label="Табела рокова"><table><caption>Рокови из члана 103 Кривичног законика</caption><thead><tr><th scope="col">Највећа казна</th><th scope="col">Рок</th><th scope="col">Најдуже, уз прекиде</th></tr></thead><tbody>${steps.map(line).join('')}</tbody></table></div>
        <p>Законик: <a href="${esc(data.law.u)}" target="_blank" rel="noopener noreferrer">${esc(data.law.n)}</a>, прочитан ${esc(whenOf(data.law.d))} Подаци о притвору проверени су ${esc(whenOf(data.checked))} <a href="sat-data/osnova.json" download="sta-istice.json">Преузми податке (JSON)</a></p>`;
      $('st-poruka').textContent = '';
    }
    function save(name, list) {
      const stamp = new win.Date(win.Date.now()).toISOString().replace(/[-:]|\.\d+/g, '');
      const url = win.URL.createObjectURL(new win.Blob([calendar(list, address, stamp, tr)], { type: 'text/calendar;charset=utf-8' }));
      const a = doc.createElement('a'); a.href = url; a.download = name; doc.body.append(a); a.click(); a.remove();
      win.setTimeout(() => win.URL.revokeObjectURL(url), 2000);
      say(`Сачувано у датотеку ${name}. Отвори је да датуми уђу у твој календар.`);
    }
    const say = (text) => { $('st-poruka').textContent = text; };
    async function copy(id) {
      const url = `${address}#${id}`;
      try { await win.navigator.clipboard.writeText(url); say('Веза је копирана.'); } catch (_) { win.history.replaceState(null, '', `#${id}`); mark(); say('Веза ка овом реду је сада у адреси странице.'); }
    }
    function mark() {
      let id = '';
      try { id = decodeURIComponent(win.location.hash.slice(1)); } catch (_) { /* a broken address opens the page from the top */ }
      doc.querySelectorAll('.st-card.here').forEach((x) => x.classList.remove('here'));
      const row = rows.has(id) && $(id);
      if (row) { row.classList.add('here'); const d = row.querySelector('details'); if (d) d.open = true; row.scrollIntoView({ block: 'center' }); row.focus({ preventScroll: true }); }
      else if (id && $(id)) $(id).scrollIntoView();
    }
    doc.addEventListener('click', (ev) => {
      const b = ev.target.closest && ev.target.closest('button[data-ics],button[data-veza],button[data-sve]');
      if (!b || !data) return;
      if (b.dataset.veza) copy(b.dataset.veza);
      else if (b.dataset.ics) save(`${b.dataset.ics}.ics`, [entry(rows.get(b.dataset.ics), day)]);
      else save('sta-istice.ics', [...rows.values()].map((r) => entry(r, day)).filter(Boolean).sort((a, c) => utc(a.d) - utc(c.d)));
    });
    win.addEventListener('hashchange', () => { if (data) mark(); });
    // A page left open over midnight in Belgrade is drawn again.
    const fresh = () => { if (data && today(win.Date.now()) !== day) draw(); };
    win.setInterval(fresh, 60000);
    doc.addEventListener('visibilitychange', fresh);
    win.fetch('sat-data/osnova.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { data = d; draw(); mark(); })
      .catch(() => { say('Подаци нису учитани. Провери везу са интернетом и освежи страницу.'); });
  }
  return { start, state, verdict, counted, working, left, lastDay, today, span, longLeft, lasted, order, entry, calendar, fold, when, whenOf, limitOver };
});
