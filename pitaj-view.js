/* Питај Досије: page. Reads the address, asks the engine, draws the answer. Text only through textContent. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_PITAJ_VIEW = api; api.boot(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PUBLIC = 'https://vuk97.github.io/dosije/pitaj.html';
  const FIRST = 12;
  const TYPES = {funkcija: 'Ко је био на функцији', 'funkcije-osobe': 'Функције једне особе', predmet: 'Стање предмета', dogadjaji: 'Шта се десило', veza: 'Веза између два актера',
    'predmeti-aktera': 'Предмети у којима се актер појављује', krivica: 'Поступци и исходи, без пресуђивања', mediji: 'Новац са медијских конкурса', izbori: 'Избори 2026', novac: 'Износ из записа', vlasnistvo: 'Ко је власник', mesto: 'Шта сајт има о месту', broj: 'Бројање', 'ko-je': 'Ко је то'};
  const NEAREST = 'Најближе што запис каже', UNSURE = 'Нисам сигуран', TURNS = 6;
  const STATUS = {odgovor: 'Одговор из записа', izbor: 'Потребан је ваш избор', pregled: 'Питање није прочитано у целини, ово је преглед', nema: 'У записима нема', odbijeno: 'Без одговора'};
  const PICK = /^([a-z0-9]{2,12}):([A-Za-z0-9:_ -]{1,120})$/;

  /* ?q=…&izbor=lice:sinisa-mali;predmet:savamala */
  function readAddress(search) {
    let q = '', raw = '';
    try { const p = new URLSearchParams(search || ''); q = (p.get('q') || '').slice(0, 300); raw = (p.get('izbor') || '').slice(0, 600); } catch (_) { return {q: '', picks: {}}; }
    const picks = {};
    let pre = [];      // the earlier questions of the same conversation, oldest first
    try { pre = new URLSearchParams(search || '').getAll('pre').slice(-TURNS).map((v) => v.slice(0, 300).trim()).filter(Boolean); } catch (_) { pre = []; }
    for (const part of raw.split(';')) { const m = PICK.exec(part); if (m) picks[m[1]] = m[2]; }
    return Object.assign({q: q.trim(), picks}, pre.length ? {pre} : {});
  }
  function writeAddress(q, picks, pre) {
    const list = Object.entries(picks || {}).map(([k, v]) => `${k}:${v}`).filter((x) => PICK.test(x));
    return `?q=${encodeURIComponent(q)}${list.length ? `&izbor=${encodeURIComponent(list.join(';'))}` : ''}${(pre || []).slice(-TURNS).map((v) => `&pre=${encodeURIComponent(v)}`).join('')}`;
  }
  const day = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); return m ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : ''; };
  /* Plain text for the copy button: answer, how it was read, first records, edition and link. */
  function citation(a, link, today) {
    const out = [`Питање: ${a.q}`, `Одговор: ${a.sentence}`];
    if (a.how.length) out.push(`Како је израчунато: ${a.how.join('; ')}.`);
    a.records.slice(0, 5).forEach((r, i) => {
      if (!i) out.push('Записи:');
      const src = r.sources.map((x) => `${x.publisher ? `${x.publisher}, ` : ''}${x.title}${x.url ? ` <${x.url}>` : ''}`).slice(0, 2).join('; ');
      out.push(`- ${r.date ? `${r.date.replace(/\.$/, '')}: ` : ''}${r.text}${r.level ? ` [${r.level}]` : ''}${src ? ` Извор: ${src}` : ''}`);
    });
    if (a.pasusi) a.pasusi.lista.forEach((r, i) => { if (!i) out.push(`${a.pasusi.naslov}. ${a.pasusi.uvod}`); out.push(`- ${r.where}${r.date ? `, ${r.date.replace(/\.$/, '')}` : ''}: ${r.text}${r.level ? ` [${r.level}]` : ''}${r.sources[0] ? ` Извор: ${r.sources[0].title}${r.sources[0].url ? ` <${r.sources[0].url}>` : ''}` : ''}`); });
    if (a.total > 5) out.push(`(приказано 5 од ${a.total} записа)`);
    if (a.gaps.length) out.push(`Ограничење: ${a.gaps[0]}`);
    out.push(`Извор: Досије, „Питај Досије", издање ${day(a.edition)} ${link}${today ? ` (приступљено ${today})` : ''}`);
    return out.join('\n');
  }

  function mount(win, engine) {
    const doc = win.document;
    const $ = (id) => doc.getElementById(id);
    const form = $('pitaj-forma'), input = $('pitaj-polje'), list = $('pitaj-predlozi'), box = $('pitaj-odgovor'), examples = $('pitaj-primeri');
    if (!form || !input || !box) return null;
    const h = (tag, props, ...kids) => {
      const node = doc.createElement(tag);
      for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k === 'text') node.textContent = v; else if (k === 'on') for (const [e, f] of Object.entries(v)) node.addEventListener(e, f); else node.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : String(v)); }
      for (const kid of kids.flat()) if (kid) node.appendChild(typeof kid === 'string' ? doc.createTextNode(kid) : kid);
      return node;
    };
    const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); };
    const out = (href, text) => h('a', /^https?:/.test(href) ? {href, text, target: '_blank', rel: 'noopener noreferrer'} : {href, text});
    let turn = 0, choice = -1, items = [], last = null, joined = '', typed = '', suggestionTurn = 0;
    /* The conversation: earlier questions with the first sentence of their answers. It lives on the page and in the address, nowhere else. */
    let talk = [], now = null;
    const thread = doc.createElement('section');
    thread.setAttribute('class', 'pitaj-nit'); thread.setAttribute('aria-label', 'Разговор до сада'); thread.hidden = true;
    if (box.parentNode && box.parentNode.insertBefore) box.parentNode.insertBefore(thread, box);
    const asked = () => talk.map((t) => t.q);
    const brief = (a) => ({q: a.q, said: a.najblize && !a.nisamSiguran ? `${NEAREST}: ${a.lead}` : a.nesiguran || a.status === 'izbor' ? 'Тражен је избор, одговор није дат.' : a.lead || a.sentence, src: a.records.flatMap((r) => r.sources).filter((s) => s.url)[0] || null});
    function drawTalk() {
      clear(thread); thread.hidden = !talk.length; if (!talk.length) return;
      const said = h('span', {cls: 'pitaj-muted', role: 'status'});
      thread.appendChild(h('h2', {text: 'Разговор до сада'}));
      thread.appendChild(h('ol', {}, talk.map((t) => h('li', {}, h('a', {href: `pitaj.html${writeAddress(t.q)}`, text: t.q, on: {click: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); go(t.q, {}, true); }}}),
        h('p', {text: t.said.length > 320 ? `${t.said.slice(0, 317).replace(/\s+\S*$/, '')}…` : t.said}), t.src ? sources({sources: [t.src]}) : null))));
      thread.appendChild(h('p', {cls: 'pitaj-actions'},
        h('button', {type: 'button', text: 'Копирај везу до разговора', on: {click: async () => { said.textContent = now && (await toClipboard(link(now.q, now.picks, asked()))) ? 'Веза је копирана.' : 'Копирање није успело. Веза је у адреси странице.'; }}}),
        h('button', {type: 'button', text: 'Обриши разговор', on: {click: () => { talk = []; last = null; now = null; drawTalk(); go('', {}); if (input.focus) input.focus(); }}}), said));
    }
    /* A shared address holds only the questions; the answers are read again from the records of today. */
    async function recall(pre, mine) {
      const out = [];
      let context = last;
      for (const q of pre || []) {
        if (mine !== turn) return false;
        const a = await engine.ask(q, {});
        if (mine !== turn) return false;
        if (a.status !== 'prazno') { out.push(brief(a)); context = kept(context, a); }
      }
      if (mine !== turn) return false;
      talk = out; last = context; drawTalk();
      return true;
    }
    // a question that got no answer does not change what the conversation is about
    const kept = (context, a) => !context || a.status !== 'odbijeno' || a.key.case || a.key.person || a.key.office
      ? {q: a.q, key: a.key, at: a.at, type: a.type} : context;
    const keep = (a) => { last = kept(last, a); };
    const script = (text) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(text) : text);      // the reader's Latin or Cyrillic

    function sources(record) {
      if (!record.sources.length) return null;
      const p = h('p', {cls: 'pitaj-src'}, record.sources.length > 1 ? 'Извори: ' : 'Извор: ');
      record.sources.slice(0, 5).forEach((s, i) => {
        if (i) p.appendChild(doc.createTextNode('; '));
        p.appendChild(s.url ? out(s.url, s.title) : doc.createTextNode(s.title));
        const tail = [s.publisher, s.date].filter(Boolean).join(', ');
        if (tail) p.appendChild(doc.createTextNode(` (${tail})`));
      });
      return p;
    }
    const record = (r) => h('li', {},
      h('p', {}, r.date ? h('span', {cls: 'pitaj-date', text: r.date}) : null, r.scheduled ? ' (заказано)' : null, r.date && r.where ? ' · ' : null, r.where ? h('span', {cls: 'pitaj-muted', text: r.where}) : null),
      h('p', {text: r.text}), r.note ? h('p', {cls: 'pitaj-muted', text: r.note}) : null,
      r.level ? h('span', {cls: 'pitaj-level', text: r.level}) : null, sources(r), r.href ? h('p', {}, out(r.href, 'Отвори запис на сајту')) : null);

    function records(a) {
      const ul = h('ul', {cls: 'pitaj-records'}, a.records.slice(0, FIRST).map(record));
      const part = [h('h2', {text: a.blocks ? `Последњи датирани записи (${a.records.length})` : `Записи на којима почива (${a.total || a.records.length})`}), ul];
      if (a.records.length < a.total) part.splice(1, 0, h('p', {cls: 'pitaj-muted', text: `Приказано је ${a.records.length} од ${a.total}. Сви су на страници предмета.`}));
      if (a.records.length > FIRST) {
        let shown = FIRST;
        const more = h('button', {type: 'button', text: `Прикажи још (${a.records.length - shown})`, on: {click: () => {
          const next = a.records.slice(shown, shown + 40).map(record);
          next.forEach((n) => ul.appendChild(n)); shown += next.length;
          if (shown >= a.records.length) more.parentNode && more.parentNode.removeChild(more); else more.textContent = `Прикажи још (${a.records.length - shown})`;
        }}});
        part.push(h('p', {}, more));
      }
      return part;
    }
    const table = (t) => h('div', {cls: 'pitaj-table', tabindex: '0', role: 'region', 'aria-label': t.title}, h('table', {}, h('caption', {text: t.title}),
      h('thead', {}, h('tr', {}, t.head.map((x) => h('th', {scope: 'col', text: x})))), h('tbody', {}, t.rows.map((r) => h('tr', {}, r.map((x) => h('td', {text: x})))))));

    const block = (b, box2) => { box2.appendChild(h('h2', {text: b.title})); box2.appendChild(h('ul', {cls: 'pitaj-records'}, b.items.map((x) => h('li', {}, h('p', {}, x.href ? out(x.href, x.text) : x.text), x.note ? h('p', {cls: 'pitaj-muted', text: x.note}) : null)))); };
    const caseTitle = (a) => { const d = engine.info(), row = d && d.c.find((c) => c[0] === a.key.case); return row ? `„${row[1]}"` : ''; };
    function link(q, picks, pre) {
      const loc = win.location || {};
      return `${/^https?:/.test(loc.href || '') ? String(loc.href).split(/[?#]/)[0] : PUBLIC}${writeAddress(q, picks, pre)}`;
    }
    function draw(a, picks) {
      clear(box);
      let card = h('article', {cls: `pitaj-card ${a.status}`});
      card.appendChild(h('p', {cls: 'pitaj-tag', text: (a.nisamSiguran ? [UNSURE, 'питање је покривено само делом'] : a.najblize ? [NEAREST, 'реченице из записа, без измене'] : a.nesiguran ? [UNSURE, 'потребан је ваш избор'] : [STATUS[a.status], TYPES[a.type]]).filter(Boolean).join(' · ')}));
      if (joined && joined === a.q) card.appendChild(h('p', {cls: 'pitaj-muted', text: `Прочитано као наставак разговора: ${typed && typed !== a.q ? `„${typed}" је постало „${a.q}"` : `„${a.q}"`}`}));
      // ten seconds: one sentence, its sources, what must be said beside it; everything else is folded
      card.appendChild(h('p', {cls: 'pitaj-sentence', text: a.lead || a.sentence}));
      // the other sentences of the record stand in full view, each with its own date and source
      if (a.najblize && a.records.length > 1) card.appendChild(h('ul', {cls: 'pitaj-records'}, a.records.slice(1).map(record)));
      const main = card, urls = new Set(), front = (a.najblize ? a.records.slice(0, 1) : a.records).flatMap((r) => r.sources).filter((x) => x.url && !urls.has(x.url) && urls.add(x.url)).slice(0, 3);
      if (front.length) card.appendChild(sources({sources: front}));
      if (a.context) card.appendChild(h('p', {cls: 'pitaj-muted', text: a.context}));
      if (a.note) card.appendChild(h('p', {cls: 'pitaj-note', text: a.note}));
      // no safe answer: the nearest passages of the record, under words that do not call them an answer
      const nearby = () => a.pasusi && card.appendChild(h('section', {cls: 'pitaj-pasusi'}, h('h2', {text: a.pasusi.naslov}), h('p', {text: a.pasusi.uvod}), h('ul', {cls: 'pitaj-records'}, a.pasusi.lista.map(record))));
      const picks1 = a.status === 'izbor' || a.nesiguran;
      if (!picks1) nearby();
      const chips = (title, list, cls) => list.length && main.appendChild(h('div', {cls: 'pitaj-next'}, h('p', {cls: 'pitaj-muted', text: title}), h('ul', {cls: cls || 'pitaj-chips'}, list.map((o) => h('li', {}, h('button', {type: 'button', text: o.text, on: {click: () => (o.follow ? ask(o.follow) : go(o.q, {}, true))}}))))));
      const options = () => a.options.length && card.appendChild(h('ul', {cls: 'pitaj-options'}, a.options.map((o) => h('li', {}, h('button', {type: 'button', on: {click: () => go(o.q, o.pick, true)}}, o.text, o.hint ? h('span', {text: o.hint}) : null)))));
      if (a.status !== 'pregled' && !a.blocks) options();
      if (picks1) nearby();      // the choice stays right under its question
      if (a.offers && a.offers.length && !a.nesiguran) chips('Ово сајт уме да каже:', a.offers, 'pitaj-options');
      if (a.blocks && /^(mesto)$/.test(a.type)) a.blocks.forEach((b) => block(b, card));
      if (/^(odbijeno|nema|pregled)$/.test(a.status) && a.offers) {
        const ready = (a.actions || []).find((l) => /^trazi\.html/.test(l.href));
        card.appendChild(h('p', {cls: 'pitaj-tools'}, h('a', {href: ready ? ready.href : 'trazi.html', text: 'Затражи документ од органа'})));
      } else if (a.actions && a.actions.length) card.appendChild(h('p', {cls: 'pitaj-tools'}, a.actions.map((l) => h('a', {href: l.href, text: l.text}))));
      const next = [...(a.next || [])];
      if (a.type === 'funkcija' && a.status === 'odgovor' && a.key.names && a.key.names.length === 1) next.push({text: 'А пре тога?', follow: 'а пре тога'}, {text: 'А после?', follow: 'а после тога'});
      else if (a.key && a.key.case && a.status === 'odgovor') next.push({text: 'Шта се још не зна?', follow: 'шта се не зна'}, ...(a.type === 'novac' ? [] : [{text: 'Ко је све уписан?', q: `Ко је све учесник: ${caseTitle(a)}`}]));
      if (a.status === 'odgovor') chips('Даље:', next.slice(0, 4));
      const fold = h('details', {cls: 'pitaj-fold'}, h('summary', {text: a.records.length ? `Цео одговор (${a.total || a.records.length} ${(a.total || a.records.length) % 10 === 1 && (a.total || a.records.length) % 100 !== 11 ? 'запис' : 'записа'}), како је израчунато и шта недостаје` : 'Како је израчунато и шта недостаје'}));
      card = fold;
      if (a.lead && a.lead !== a.sentence) card.appendChild(h('p', {text: a.sentence}));
      if (a.facts) { const dl = h('dl', {cls: 'pitaj-facts'}); for (const [k, v] of a.facts) { dl.appendChild(h('dt', {text: k})); dl.appendChild(h('dd', {text: v})); } card.appendChild(dl); }
      if (a.type !== 'mesto') for (const b of a.blocks || []) block(b, card);
      for (const t of a.tables || []) card.appendChild(table(t));
      if (a.status === 'pregled' || a.blocks) options();
      if (a.records.length) records(a).forEach((n) => card.appendChild(n));
      if (a.how.length) { card.appendChild(h('h2', {text: 'Како је израчунато'})); card.appendChild(h('ul', {}, a.how.map((x) => h('li', {text: x})))); }
      if (a.gaps.length) { card.appendChild(h('h2', {text: 'Шта подаци не покривају'})); card.appendChild(h('ul', {}, a.gaps.map((x) => h('li', {text: x})))); }
      if (a.links.length) { card.appendChild(h('h2', {text: a.status === 'odbijeno' ? 'Најближе странице' : 'Даље на сајту'})); card.appendChild(h('ul', {}, a.links.map((l) => h('li', {}, out(l.href, l.text))))); }
      main.appendChild(fold);
      card = main;
      const loud = aloud && aloud.make(a, a.najblize && !a.nisamSiguran ? `${NEAREST}.` : a.nesiguran || a.nisamSiguran ? '' : `${STATUS[a.status]}.`);
      if (loud && !(a.status === 'odgovor' || a.status === 'nema' || a.status === 'pregled')) card.appendChild(h('div', {cls: 'pitaj-actions'}, loud));
      if (a.status === 'odgovor' || a.status === 'nema' || a.status === 'pregled') {
        const said = h('span', {cls: 'pitaj-muted', role: 'status'});
        const copy = h('button', {type: 'button', text: 'Копирај одговор са изворима', on: {click: async () => {
          const now = new Date(), text = citation(a, link(a.q, picks), `${now.getDate()}. ${now.getMonth() + 1}. ${now.getFullYear()}.`);
          said.textContent = (await toClipboard(script(text))) ? 'Копирано, са издањем и везом.' : 'Копирање није успело. Означите текст ручно.';
        }}});
        card.appendChild(h('div', {cls: 'pitaj-actions'}, copy, loud, said));
      }
      card.appendChild(h('p', {cls: 'pitaj-muted', text: `Издање ${day(a.edition)}`}));
      box.appendChild(card);
    }
    async function toClipboard(text) {
      try { if (win.navigator && win.navigator.clipboard && win.navigator.clipboard.writeText) { await win.navigator.clipboard.writeText(text); return true; } } catch (_) { /* fall through to the older way */ }
      try {
        const area = h('textarea', {'aria-hidden': 'true', style: 'position:fixed;left:-999px'});
        area.value = text; doc.body.appendChild(area); area.select();
        const ok = doc.execCommand('copy'); doc.body.removeChild(area); return ok;
      } catch (_) { return false; }
    }
    function drawEmpty() {
      clear(box);
      box.appendChild(h('div', {cls: 'pitaj-card'}, h('p', {cls: 'pitaj-sentence', text: 'Још нема питања.'}), h('p', {text: 'Упишите питање горе или изаберите пример испод. Најбоље раде кратка питања са именом, функцијом, предметом, местом или датумом.'})));
    }
    function drawError(q, picks, retry = () => show(q, picks)) {
      clear(box);
      box.appendChild(h('div', {cls: 'pitaj-card odbijeno'}, h('p', {cls: 'pitaj-sentence', text: 'Записи нису учитани.'}), h('p', {text: 'Проверите везу са интернетом, па покушајте поново. Ово није одговор на питање.'}), h('button', {type: 'button', text: 'Покушај поново', on: {click: retry}})));
    }
    async function show(q, picks, focus, mine = ++turn) {
      if (mine !== turn) return;
      if (aloud) aloud.stop();
      hide();
      input.value = script(q);
      doc.title = q ? `${q} | Питај Досије` : 'Питај | Досије';
      if (!q) { drawEmpty(); box.setAttribute('aria-busy', 'false'); return; }
      box.setAttribute('aria-busy', 'true');
      try { const a = await engine.ask(q, picks); if (mine !== turn) return; if (a.status === 'prazno') { last = null; drawEmpty(); } else { draw(a, picks); keep(a); now = Object.assign(brief(a), {picks: picks || {}}); } if (focus && box.focus) box.focus({preventScroll: false}); } catch (error) { if (mine === turn) drawError(q, picks); if (win.console && win.console.error) win.console.error(error); }
      if (mine === turn) box.setAttribute('aria-busy', 'false');
    }
    function go(q, picks, focus, mine) {
      if (mine === undefined) { mine = ++turn; joined = typed = ''; }
      if (mine !== turn) return;
      if (now && now.q && now.q !== q && q) talk = [...talk.filter((t) => t.q !== now.q && t.q !== q), now].slice(-TURNS);
      else talk = talk.filter((t) => t.q !== q);
      drawTalk();
      const address = writeAddress(q, picks, asked());
      try { if (win.history && win.history.pushState) win.history.pushState(null, '', q ? address : 'pitaj.html'); } catch (_) { /* file:// */ }
      return show(q, picks || {}, focus, mine);
    }
    /* A typed question may lean on the answer above it („а пре тога?"); then the whole question goes into the field and the address. */
    async function ask(q) {
      const mine = ++turn;
      let whole = '';
      try { whole = last && engine.follow ? await engine.follow(q, last) : ''; } catch (error) { if (win.console && win.console.error) win.console.error(error); }
      if (mine !== turn) return;
      joined = whole; typed = q;
      return go(whole || q, {}, true, mine);
    }
    async function restoreAddress(a, mine) {
      try { if (await recall(a.pre, mine)) return show(a.q, a.picks, false, mine); }
      catch (error) {
        if (mine === turn) {
          hide();
          input.value = script(a.q);
          doc.title = a.q ? `${a.q} | Питај Досије` : 'Питај | Досије';
          drawError(a.q, a.picks, () => restoreAddress(a, ++turn));
          box.setAttribute('aria-busy', 'false');
        }
        if (win.console && win.console.error) win.console.error(error);
      }
    }
    // ---- voice: only where the reader's browser has it ----
    const Voice = win.DOSIJE_GLAS, aloud = Voice ? Voice.reader(win, h) : null;
    if (Voice) Voice.microphone(win, h, {row: (form.querySelector && form.querySelector('.pitaj-row')) || form, form, write: (text) => { hide(); input.value = script(text); }});
    // ---- suggestions ----
    function hide() { suggestionTurn += 1; items = []; choice = -1; if (list) { clear(list); list.hidden = true; } input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    async function suggest() {
      if (!list) return;
      hide();
      const mine = suggestionTurn, value = input.value;
      let found;
      try { found = engine.suggestAsync ? await engine.suggestAsync(value) : engine.suggest(value); }
      catch (error) { if (win.console && win.console.error) win.console.error(error); return; }
      if (mine !== suggestionTurn || value !== input.value || !found.length) return;
      items = found;
      found.forEach((q, i) => {
        // A click-only activation (for example from assistive technology) must
        // work too. The mouse path hides this option before any later click.
        const choose = (e) => {
          if (list.children[i] !== option) return;
          e?.preventDefault();
          return go(q, {}, true);
        };
        const option = h('li', {id: `pitaj-predlog-${i}`, role: 'option', 'aria-selected': 'false', text: q, on: {mousedown: choose, click: choose}});
        list.appendChild(option);
      });
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    async function move(step) {
      if (!items.length) { await suggest(); if (!items.length) return; }
      choice = (choice + step + items.length + (choice < 0 && step < 0 ? 1 : 0)) % items.length;
      [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === choice ? 'true' : 'false'));
      input.setAttribute('aria-activedescendant', `pitaj-predlog-${choice}`);
    }
    input.addEventListener('input', suggest);
    input.addEventListener('blur', hide);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); return move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); return move(-1); } else if (e.key === 'Escape') { if (items.length) e.preventDefault(); hide(); } else if (e.key === 'Enter' && choice >= 0) { e.preventDefault(); go(items[choice], {}, true); }
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); return ask(input.value.trim()); });
    if (win.addEventListener) win.addEventListener('popstate', () => {
      const mine = ++turn, a = readAddress(win.location.search);
      now = null; last = null; talk = []; joined = typed = ''; drawTalk();
      return restoreAddress(a, mine);
    });
    if (examples) {
      examples.appendChild(h('h2', {text: 'Примери'}));
      examples.appendChild(h('ul', {}, engine.EXAMPLES.map((q) => h('li', {}, h('a', {href: `pitaj.html${writeAddress(q)}`, text: q, on: {click: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); go(q, {}, true); }}})))));
      examples.appendChild(h('p', {cls: 'pitaj-muted', text: 'Питање се обрађује у вашем прегледачу и не шаље се никоме. Име у било ком падежу, латиница без квачица и једно погрешно слово су у реду.'}));
    }
    const first = readAddress(win.location && win.location.search);
    // Only the fixed header is needed before interaction. Queries and suggestions load their own index.
    const initial = ++turn;
    const ready = (engine.bootstrap ? engine.bootstrap() : engine.init()).then(() => { if (initial === turn) return restoreAddress(first, initial); },
      () => { if (initial === turn) drawError(first.q, first.picks); });
    return {ready, go, ask, show, suggest, move};
  }
  function boot(win) {
    if (!win || !win.document || !win.DOSIJE_PITAJ || !win.fetch) return null;
    const load = (name) => {
      if (!/^(?:[a-z]+(?:-[a-z0-9]+)?|case-catalog-[0-9]+)\.json$/.test(name)) return Promise.reject(new Error('Непознат део индекса'));
      return win.fetch(`pitaj-data/${name}`, {credentials: 'same-origin'}).then((r) => { if (!r.ok) throw new Error(`Део индекса ${name} није учитан`); return r.json(); });
    };
    // „Власт на дан": the same records must answer here, or two pages of one site contradict each other
    let table = null;
    const board = () => {
      if (!win.VlastEngine) return Promise.resolve(null);
      table = table || win.fetch('vlast-data/osnova.json', {credentials: 'same-origin'}).then((r) => { if (!r.ok) throw new Error('Табла није учитана'); return r.json(); })
        .then((data) => ({E: win.VlastEngine, base: win.VlastEngine.prepare(data)})).catch((error) => { table = null; throw error; });
      return table;
    };
    // the election silence is read from the clock of izbori-27.js; without that file nobody is shown as a candidate
    const silent = win.DOSIJE_IZBORI27 ? win.DOSIJE_IZBORI27.serverClock(win).silent : async () => true;
    // the direct kinds of questions: at once for a shared question, otherwise when the reader touches the field
    let extra = null;
    const kinds = () => {
      extra = extra || new Promise((resolve, reject) => {
        const s = win.document.createElement('script');
        s.src = 'pitaj-vrste.js';
        s.onload = () => (win.DOSIJE_PITAJ_VRSTE ? resolve(win.DOSIJE_PITAJ_VRSTE) : reject(new Error('Врсте питања нису учитане')));
        s.onerror = () => { extra = null; reject(new Error('Врсте питања нису учитане')); };
        win.document.head.appendChild(s);
      });
      return extra;
    };
    let sentences = null;
    const nearest = () => {
      sentences = sentences || new Promise((resolve, reject) => {
        const s = win.document.createElement('script'), fail = () => { sentences = null; reject(new Error('Део за најближе реченице није учитан')); };
        s.src = 'pitaj-zapis.js'; s.onload = () => (win.DOSIJE_PITAJ_ZAPIS ? resolve(win.DOSIJE_PITAJ_ZAPIS) : fail()); s.onerror = fail;
        win.document.head.appendChild(s);
      });
      return sentences;
    };
    let steps0 = null;
    const steps = () => {
      steps0 = steps0 || new Promise((resolve, reject) => {
        const s = win.document.createElement('script'), fail = () => { steps0 = null; reject(new Error('Део за кораке у поступку није учитан')); };
        s.src = 'pitaj-korak.js'; s.onload = () => (win.DOSIJE_PITAJ_KORAK ? resolve(win.DOSIJE_PITAJ_KORAK) : fail()); s.onerror = fail;
        win.document.head.appendChild(s);
      });
      return steps0;
    };
    let sure0 = null;
    const sure = () => {
      sure0 = sure0 || new Promise((resolve, reject) => {
        const s = win.document.createElement('script'), fail = () => { sure0 = null; reject(new Error('Део за проверу одговора није учитан')); };
        s.src = 'pitaj-sigurnost.js'; s.onload = () => (win.DOSIJE_PITAJ_SIGURNOST ? resolve(win.DOSIJE_PITAJ_SIGURNOST) : fail()); s.onerror = fail;
        win.document.head.appendChild(s);
      });
      return sure0;
    };
    let text0 = null;
    const passages = () => {
      text0 = text0 || new Promise((resolve, reject) => {
        const s = win.document.createElement('script'), fail = () => { text0 = null; reject(new Error('Део за најближе у запису није учитан')); };
        s.src = 'pitaj-pasusi.js'; s.onload = () => (win.DOSIJE_PITAJ_PASUSI ? resolve(win.DOSIJE_PITAJ_PASUSI) : fail()); s.onerror = fail;
        win.document.head.appendChild(s);
      });
      return text0;
    };
    const quietly = () => { passages().catch(() => null); sure().catch(() => null); steps().catch(() => null); nearest().catch(() => null); kinds().catch(() => null); }, field = win.document.getElementById('pitaj-polje');
    if (/[?&]q=./.test(win.location.search || '')) quietly(); else if (field) field.addEventListener('focus', quietly);
    return mount(win, win.DOSIJE_PITAJ.createEngine({load, board, silent, kinds, nearest, steps, sure, passages}));
  }
  return {mount, boot, readAddress, writeAddress, citation};
});
