/* „Моји захтеви": the reader's own list of sent requests, kept only in this browser.
   A record holds dates, the authority, the case and the document asked for. It never holds the
   reader's name, address or contact: only the keys in clean() are ever written. */
(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./trazi-view.js') : root.DOSIJE_TRAZI_VIEW);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_TRAZI_MOJI = api;
})(typeof self !== 'undefined' ? self : this, function (V) {
  'use strict';
  const { addDays, srDate, esc, fold, plural } = V;
  const KEY = 'dosije.zahtevi.v1';
  const FORMAT = 'dosije-moji-zahtevi';
  const MAX = 300;
  const FILE_MAX = 2_000_000;
  const SITE = 'https://vuk97.github.io/dosije/';
  const NEW_ISSUE = 'https://github.com/Vuk97/dosije/issues/new';
  const TEMPLATE = 'odgovor-na-zahtev.md';
  const URL_LIMIT = 7800; // same limit as the contribution form in app.js
  const STATUS = { poslat: 'послат', odgovoreno: 'одговорено', odbijeno: 'одбијено', cutanje: 'ћутање' };
  const REMOVED = '[лични податак уклоњен]';

  const line = (v, max) => Array.from(String(v == null ? '' : v).replace(/[\ud800-\udfff]/gu, '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim()
    .replace(/\S+@\S+\.\S+/g, REMOVED).replace(/(^|\D)\d{13}(?!\d)/g, `$1${REMOVED}`)).slice(0, max).join('');
  const day = (v) => (addDays(v, 0) ? String(v) : '');
  const slug = (v) => (/^[a-z0-9][a-z0-9-]{0,119}$/.test(String(v || '')) ? String(v) : '');

  /* The only shape that is stored, exported or restored. Everything else is dropped. */
  function clean(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const rec = {
      id: slug(raw.id), req: slug(raw.req), case: slug(raw.case), body: line(raw.body, 200), remedy: raw.remedy === 'spor' ? 'spor' : 'zalba',
      doc: line(raw.doc, 600), period: line(raw.period, 120), urgent: raw.urgent === true,
      sent: day(raw.sent), received: day(raw.received), extended: day(raw.extended), got: day(raw.got), again: day(raw.again),
      status: Object.hasOwn(STATUS, raw.status) ? raw.status : 'poslat'
    };
    return rec.id && rec.body && rec.doc && rec.sent ? rec : null;
  }
  function cleanAll(rows) {
    const byId = new Map();
    for (const raw of Array.isArray(rows) ? rows : []) { const rec = clean(raw); if (rec) byId.set(rec.id, rec); }
    return [...byId.values()].slice(0, MAX);
  }
  const pack = (rows) => ({ format: FORMAT, version: 1, requests: cleanAll(rows) });
  function unpack(text) {
    let box = null;
    try { box = JSON.parse(String(text).replace(/^\ufeff/, '')); } catch (_) { return null; }
    if (!box || box.format !== FORMAT || box.version !== 1 || !Array.isArray(box.requests)) return null;
    return cleanAll(box.requests);
  }
  /* Does a free text repeat what the reader typed as name, address or contact? */
  const repeats = (rec, person) => ['name', 'address', 'contact'].some((k) => {
    const own = fold(person && person[k]);
    return own.length > 3 && ` ${fold(`${rec.doc} ${rec.body} ${rec.period}`)} `.includes(` ${own} `);
  });

  /* 15 days from receipt; a longer term set by the authority counts up to 40 days (čl. 16). */
  function deadline(rec) {
    const from = rec.received || rec.sent;
    const plain = addDays(from, 15), limit = addDays(from, 40);
    const longer = Boolean(rec.extended && rec.extended > plain);
    return { from, last: longer ? (rec.extended > limit ? limit : rec.extended) : plain, longer, capped: longer && rec.extended > limit };
  }
  function problem(rec, today) {
    if (rec.sent > today) return 'Датум слања је у будућности. Провери датуме.';
    if ([rec.received, rec.extended, rec.got, rec.again].some((d) => d && d < rec.sent)) return 'Један од датума је пре датума слања. Провери датуме.';
    return '';
  }
  /* What to do now. The remedies are the ones in trazi-view.js (REMEDY, LETTERS). */
  function next(rec, today) {
    const spor = rec.remedy === 'spor';
    if (rec.status === 'odgovoreno') {
      return { step: 'javno', due: '', kind: spor ? '' : 'delimicno', text: 'Стигао је одговор. Пошаљи га као јавни прилог да би могао да уђе у предмет као извор.'
        + (spor ? '' : ' Ако је одговор непотпун, припреми жалбу Поверенику што пре: рок за жалбу на одлуку је 15 дана од пријема.') };
    }
    if (rec.status === 'odbijeno') {
      const kind = spor ? 'tuzba-odluka' : 'odbijanje', what = spor ? 'тужба Управном суду' : 'жалба Поверенику';
      if (!rec.got) return { step: 'upisi', due: '', kind, text: `Упиши дан када је одлука стигла. Од тог дана тече рок од ${spor ? 30 : 15} дана: ${what}.` };
      const due = addDays(rec.got, spor ? 30 : 15);
      return today > due ? { step: 'isteklo', due: '', kind: '', text: `Рок за корак „${what}“ истекао је ${srDate(due)} Можеш да пошаљеш нов захтев.` }
        : { step: spor ? 'spor' : 'zalba', due, kind, text: `Следећи корак је ${what}, најкасније ${srDate(due)}` };
    }
    const { last, longer } = deadline(rec);
    if (today <= last) return { step: 'cekaj', due: last, kind: '', text: `Чекај одговор до ${srDate(last)}${longer ? ' То је продужени рок.' : ''}` };
    const late = `Рок за одговор истекао је ${srDate(last)}`;
    if (!spor) {
      const due = addDays(last, 365);
      return today > due ? { step: 'isteklo', due: '', kind: '', text: `${late} Прошао је и рок за жалбу због ћутања. Можеш да пошаљеш нов захтев.` }
        : { step: 'zalba', due, kind: 'cutanje', text: `${late} Ако одговора нема, следећи корак је жалба Поверенику, најкасније ${srDate(due)}` };
    }
    if (!rec.again) return { step: 'naknadni', due: '', kind: 'naknadni', text: `${late} Ако одговора нема, пошаљи накнадни захтев и упиши дан када га је орган примио.` };
    const wait = addDays(rec.again, 7);
    return today <= wait ? { step: 'cekaj', due: wait, kind: '', text: `Чекај одлуку о накнадном захтеву до ${srDate(wait)}` }
      : { step: 'spor', due: '', kind: 'tuzba-cutanje', text: `Ни накнадни рок није донео одлуку (истекао је ${srDate(wait)}). Следећи корак је тужба Управном суду.` };
  }
  const SUMMARY = { cekaj: 'Истиче рок за одговор', zalba: 'Последњи дан за жалбу Поверенику', spor: 'Последњи дан за тужбу Управном суду' };
  function calendar(rows, today) {
    return V.calendar(rows.filter((rec) => !problem(rec, today)).map((rec) => ({ rec, now: next(rec, today) })).filter((x) => x.now.due)
      .map(({ rec, now }) => ({ id: rec.id, last: now.due, stamp: rec.sent, summary: `${SUMMARY[now.step]}: ${rec.body}`,
        description: `Тражено: ${rec.doc}\nЗахтев послат: ${srDate(rec.sent)}\n${now.text}` })));
  }

  /* A draft for the public issue form. GitHub shows it; only the reader can send it. */
  function issueURL(rec, title) {
    let doc = Array.from(rec.doc);
    for (;;) {
      const cut = doc.length < Array.from(rec.doc).length;
      const body = ['<!-- ПРЕ СЛАЊА: пријава је јавна и остаје у историји. Обриши своје име, адресу, потпис, е-пошту, телефон и ЈМБГ, као и податке приватних лица. Провери и саме документе. -->', '',
        `**Предмет**: ${rec.case ? `${title || rec.case} (${SITE}#/slucaj/${rec.case})` : 'није везан за предмет'}`, `**Орган**: ${rec.body}`,
        `**Тражени документ**: ${doc.join('')}${cut ? '…' : ''}`, `**Ознака захтева**: ${rec.req || 'свој захтев'}`, `**Захтев послат**: ${srDate(rec.sent)}`,
        `**Одговор стигао**: ${srDate(rec.got) || '[датум]'}`, '', '**Шта је стигло** (врста документа, број и датум)', '', '**Веза ка документу или тачан цитат са страном**', '',
        '**Шта документ показује, а шта не показује**', '', '- [ ] Уклонио/ла сам личне податке из текста и из докумената.'].join('\n');
      const url = `${NEW_ISSUE}?${new URLSearchParams({ template: TEMPLATE, title: line(`Одговор на захтев: ${title || rec.body}`, 120), body })}`;
      if (url.length <= URL_LIMIT || !doc.length) return url;
      doc = doc.slice(0, Math.floor(doc.length * 0.8));
    }
  }

  const caseTitle = (data, id) => (data.cases[id] ? data.cases[id].t : (data.other || {})[id]) || '';
  function item(data, rec, today) {
    const bad = problem(rec, today), now = next(rec, today), title = caseTitle(data, rec.case), term = deadline(rec);
    const field = (name, label) => `<label>${label}<input type="date" data-f="${name}" value="${esc(rec[name])}"></label>`;
    const waiting = rec.status === 'poslat' || rec.status === 'cutanje';
    const row = data.rows.find((r) => r.i === rec.req);
    const name = row && line(V.askText(data, row), 600) === rec.doc ? row.h : rec.doc.charAt(0).toUpperCase() + rec.doc.slice(1);
    return `<li class="tz-item" data-id="${esc(rec.id)}"><h3>${esc(name)}</h3>`
      + `<p class="tz-meta"><span>${esc(rec.body)}</span><span>${esc(STATUS[rec.status])}</span><span>послат ${esc(srDate(rec.sent))}</span></p>`
      + (rec.case ? `<p class="tz-muted">Предмет: <a href="index.html#/slucaj/${encodeURIComponent(rec.case)}">${esc(title || rec.case)}</a></p>` : '')
      + `<p class="tm-next">${esc(bad || now.text)}</p>`
      + (waiting && !bad && !rec.received ? '<p class="tz-muted">Рок је рачунат од дана слања. По закону тече од дана када је орган примио захтев, па упиши и тај дан.</p>' : '')
      + (waiting && term.capped ? '<p class="tz-muted">Продужени рок не може да буде дужи од 40 дана од пријема. Рачунато је 40 дана.</p>' : '')
      + (waiting && rec.urgent && now.step === 'cekaj' ? '<p class="tz-muted">У захтеву је тражен одговор у року од 48 сати. Овде је рачунат редован рок.</p>' : '')
      + `<div class="tm-fields"><label>Статус<select data-f="status">${Object.entries(STATUS).map(([k, t]) => `<option value="${k}"${k === rec.status ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`
      + field('received', 'Орган је примио захтев')
      + (waiting ? field('extended', 'Нови рок који је орган одредио') : field('got', rec.status === 'odbijeno' ? 'Одлука је стигла' : 'Одговор је стигао'))
      + (waiting && rec.remedy === 'spor' && (rec.again || now.step !== 'cekaj') ? field('again', 'Орган је примио накнадни захтев') : '') + '</div>'
      + `<details class="tm-answer"${rec.status === 'odgovoreno' ? ' open' : ''}><summary>Стигао је одговор</summary><p><b>Пријава је јавна.</b> Пре слања обриши своје име, адресу, потпис, е-пошту, телефон и ЈМБГ, као и податке приватних лица. Провери и сам документ.</p>`
      + `<p>Веза отвара нацрт на GitHub-у са предметом, органом, траженим документом, ознаком захтева и датумима. Ништа се не објављује док тамо не потврдиш слање. Потребан је GitHub налог.</p>`
      + `<a class="tz-ask" href="${esc(issueURL(rec, title))}" target="_blank" rel="noopener noreferrer">Отвори нацрт јавног прилога</a></details>`
      + `<div class="tz-actions">${!bad && now.kind ? `<button type="button"${now.step === 'javno' ? ' class="tz-second"' : ''} data-do="pismo" data-kind="${esc(now.kind)}">${{ zalba: 'Припреми жалбу', javno: 'Непотпун одговор: жалба', naknadni: 'Припреми накнадни захтев' }[now.step] || (rec.remedy === 'spor' ? 'Припреми тужбу' : 'Припреми жалбу')}</button>` : ''}`
      + `<button type="button" class="tz-second" data-do="brisi" aria-label="Обриши захтев: ${esc(name)}">Обриши</button></div></li>`;
  }

  function mount(doc, data, win, app, clock) {
    const $ = (id) => doc.getElementById(id);
    const on = (id, type, fn) => { const el = $(id); if (el) el.addEventListener(type, fn); };
    const val = (id) => { const el = $(id); return el ? String(el.value || '') : ''; };
    const put = (id, v) => { const el = $(id); if (el) el.value = v; };
    const text = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    if (!app || !$('tm-list')) return null;
    let backupRead = 0;
    const today = () => { const d = clock ? clock() : new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    function load() {
      try { return unpack(win.localStorage.getItem(KEY)) || []; } catch (_) { return []; }
    }
    function store(rows) {
      try {
        if (rows.length) win.localStorage.setItem(KEY, JSON.stringify(pack(rows))); else win.localStorage.removeItem(KEY);
        return true;
      } catch (_) { text('tm-msg', 'Прегледач не дозвољава чување. Преузми подсетник (.ics) или писмо.'); return false; }
    }
    function show() {
      const now = today();
      const order = (rec) => (rec.status === 'odgovoreno' ? '9999-2' : next(rec, now).due || (next(rec, now).step === 'isteklo' ? '9999-1' : '0'));
      const rows = load().sort((a, b) => order(a).localeCompare(order(b)) || a.id.localeCompare(b.id));
      const list = $('tm-list');
      list.innerHTML = rows.map((rec) => item(data, rec, now)).join('');
      text('tm-sum', rows.length ? `Моји захтеви (${rows.length})` : 'Моји захтеви');
      const empty = $('tm-empty'), tools = $('tm-tools');
      if (empty) empty.hidden = rows.length > 0;
      if (tools) tools.hidden = !rows.length;
      return rows;
    }
    const reveal = () => { const box = $('moji'); if (box) box.open = true; };
    const ask = (question) => (typeof win.confirm === 'function' ? win.confirm(question) : true);

    on('tm-save', 'click', () => {
      const p = app.person(), row = app.state.row, now = today();
      const rec = clean({ id: `z-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, req: row ? row.i : '', case: row ? row.c : val('tz-f-case'),
        body: p.body, remedy: app.remedy(), doc: p.ask, period: p.period, urgent: p.health, sent: val('tm-sent'), received: val('tz-sent'), status: 'poslat' });
      if (!rec) { text('tm-saved', 'Упиши орган, шта тражиш и дан слања.'); return; }
      const bad = problem(rec, now);
      if (bad) { text('tm-saved', bad); return; }
      if (repeats(rec, p)) { text('tm-saved', 'У опису документа је твоје име, адреса или контакт. Избриши их из поља „Шта тражиш“, па сачувај.'); return; }
      const rows = load();
      if (rows.some((r) => r.req === rec.req && r.body === rec.body && r.doc === rec.doc && r.sent === rec.sent)) { text('tm-saved', 'Тај захтев је већ у списку „Моји захтеви“.'); return; }
      if (rows.length >= MAX) { text('tm-saved', `Списак је пун (${MAX}). Обриши старе захтеве.`); return; }
      if (!store([...rows, rec])) { text('tm-saved', 'Није сачувано: прегледач не дозвољава чување.'); return; }
      show();
      reveal();
      text('tm-saved', `Сачувано у „Моји захтеви“ на врху странице. ${next(rec, now).text}`);
    });

    const target = (event, what) => (event.target && event.target.closest ? event.target.closest(what) : null);
    const idOf = (el) => { const host = el.closest('[data-id]'); return host ? host.getAttribute('data-id') : ''; };
    on('tm-list', 'change', (event) => {
      const el = target(event, '[data-f]');
      if (!el) return;
      const id = idOf(el), name = el.getAttribute('data-f');
      if (!['status', 'received', 'extended', 'got', 'again'].includes(name)) return;
      if (!store(load().map((rec) => (rec.id === id ? { ...rec, [name]: el.value } : rec)))) return;
      const rec = show().find((r) => r.id === id);
      text('tm-msg', rec ? problem(rec, today()) || next(rec, today()).text : '');
      const again = $('tm-list').querySelector && $('tm-list').querySelector(`[data-id="${id}"] [data-f="${name}"]`);
      if (again) again.focus();
    });
    on('tm-list', 'click', (event) => {
      const el = target(event, '[data-do]');
      if (!el) return;
      const rec = load().find((r) => r.id === idOf(el));
      if (!rec) return;
      if (el.getAttribute('data-do') === 'brisi') {
        if (!ask('Обрисати овај захтев са списка? Брисање не може да се опозове.')) return;
        if (!store(load().filter((r) => r.id !== rec.id))) return;
        ++backupRead;
        show();
        text('tm-msg', 'Захтев је обрисан са списка.');
        const sum = $('tm-sum');
        if (sum && sum.focus) sum.focus();
        return;
      }
      const row = data.rows.find((r) => r.i === rec.req);
      if (row) app.open(row, true); else { app.free(rec.case); put('tz-f-ask', rec.doc); put('tz-f-period', rec.period); }
      put('tz-f-body', rec.body);
      put('tz-f-remedy', rec.remedy);
      app.letters();
      put('tz-s-kind', el.getAttribute('data-kind'));
      put('tz-sent', rec.received);
      put('tm-sent', rec.sent);
      put('tz-s-sent', rec.sent);
      put('tz-s-got', rec.got);
      put('tz-s-again', rec.again);
      app.letters();
      const step = $('tz-step4');
      if (step) { step.focus({ preventScroll: true }); step.scrollIntoView({ block: 'start' }); }
    });
    on('tm-ics', 'click', () => {
      const file = calendar(load(), today());
      if (!file) { text('tm-msg', 'Ниједан сачувани захтев сада нема рок за календар.'); return; }
      const n = (file.match(/BEGIN:VEVENT/g) || []).length;
      app.save('rokovi-moji-zahtevi.ics', 'text/calendar;charset=utf-8', file);
      text('tm-msg', `Календар је преузет: ${n} ${plural(n, 'рок', 'рока', 'рокова')}.`);
    });
    on('tm-backup', 'click', () => {
      app.save('dosije-moji-zahtevi.json', 'application/json', JSON.stringify(pack(load()), null, 1) + '\n');
      text('tm-msg', 'Копија је преузета. У њој су захтеви са списка, без имена и адресе.');
    });
    on('tm-file', 'change', async (event) => {
      const read = ++backupRead;
      const input = event.target, file = input.files && input.files[0];
      if (!file) return;
      let rows = null;
      try { if (file.size <= FILE_MAX) rows = unpack(await file.text()); } catch (_) { rows = null; }
      if (read !== backupRead) return;
      input.value = '';
      if (!rows) { text('tm-msg', 'Ово није исправна копија списка. Ништа није промењено.'); return; }
      const merged = cleanAll([...load(), ...rows]);
      if (!store(merged)) return;
      show();
      text('tm-msg', `Враћено из копије: ${rows.length} ${plural(rows.length, 'захтев', 'захтева', 'захтева')}.`);
    });
    on('tm-clear', 'click', () => {
      if (!ask('Обрисати све сачуване захтеве из овог прегледача? Брисање не може да се опозове.')) return;
      if (!store([])) return;
      ++backupRead;
      show();
      text('tm-msg', 'Све је обрисано из овог прегледача.');
    });
    if (win.addEventListener) win.addEventListener('storage', (event) => {
      if (!event.key || event.key === KEY) {
        // Only a removal/clear of this local store revokes a pending explicit restore.
        if (event.newValue === null) {
          try { if (event.storageArea === win.localStorage) ++backupRead; } catch (_) { /* unavailable */ }
        }
        show();
      }
    });

    put('tm-sent', today());
    if (show().length || (win.location && win.location.hash === '#moji')) reveal();
    return { load, show };
  }

  return { mount, clean, cleanAll, pack, unpack, repeats, deadline, problem, next, calendar, issueURL, item, KEY, STATUS, URL_LIMIT, TEMPLATE };
});
