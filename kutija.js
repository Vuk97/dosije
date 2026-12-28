/* „Једна кутија" on the home page: one field that takes a name, a question, a problem, a date, an article, a link or a file.
   kutija-engine.js decides what was typed; the answers come from the tools the site already has: rentgen-engine.js,
   pitaj-engine.js (through its own page script), nadlezni-engine.js and vlast-engine.js. Each is fetched only when a reading
   needs it. What the reader types, pastes or opens stays in this browser. Text goes in through textContent only.
   The home page is drawn twice (home-first.js, then app.js): the box is one node that moves into each [data-kutija]. */
(function (win) {
  'use strict';
  const doc = win.document;
  const EXAMPLES = ['Горан Весић', 'Докле је стигао предмет надстрешница?', 'Комуналци ми не одговарају на пријаву', '5. март 2023.'];
  const WHAT = {a: 'Особа', o: 'Установа', s: 'Странка', f: 'Фирма', p: 'Предмет', m: 'Општина'};
  const LEVEL = {c: 'чињеница по извору', n: 'приписани навод', s: 'спорно', z: 'закључак', h: 'сумња', u: ''};
  const OTHER = {ime: 'Име или предмет', pitanje: 'Питање', problem: 'Мој проблем', tekst: 'Текст чланка'};
  const TOP = ['predsednik-republike', 'predsednik-vlade', 'predsednik-skupstine', 'm:finansije', 'm:mup', 'm:spoljni', 'm:odbrana'];
  const isHome = () => !win.location.hash || win.location.hash === '#' || win.location.hash === '#/';

  // ---------- small helpers ----------
  const h = (tag, props, ...kids) => {
    const node = doc.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'text') node.textContent = v; else if (k === 'on') for (const [e, f] of Object.entries(v)) node.addEventListener(e, f); else node.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat(3)) if (kid) node.append(kid);
    return node;
  };
  const web = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) && !u.username ? u.href : ''; } catch { return ''; } };
  const away = (url, text) => h('a', {href: url, text, target: '_blank', rel: 'noopener noreferrer'});
  const go = (href, text, main) => h('a', {href, text, cls: main ? 'kt-main' : 'kt-go'});
  const dot = (v) => { const t = String(v || '').trim(); return !t || /[.!?…]$/.test(t) ? t : `${t}.`; };
  const day = (iso) => { const m = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/.exec(iso || ''); return !m ? String(iso || '') : [m[3] && `${+m[3]}.`, m[2] && `${+m[2]}.`, `${m[1]}.`].filter(Boolean).join(' '); };
  const count = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;
  const short = (v, n) => { const t = String(v || '').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t; };
  const site = (k, id) => `#/${{a: 'osoba', o: 'subjekt', p: 'slucaj', m: 'opstina'}[k]}/${encodeURIComponent(id)}`;
  const today = () => new Date(win.Date.now()).toLocaleDateString('sv-SE', {timeZone: 'Europe/Belgrade'});

  // ---------- loading, each thing once; a failed one may be asked for again ----------
  const kept = new Map();
  const once = (key, make) => { if (!kept.has(key)) kept.set(key, make().catch((error) => { kept.delete(key); throw error; })); return kept.get(key); };
  const script = (src) => once(src, () => new Promise((done, fail) => { const s = h('script', {src}); s.onload = done; s.onerror = () => { s.remove(); fail(new Error(src)); }; doc.head.append(s); }));
  const json = (name) => once(name, () => win.fetch(name, {credentials: 'same-origin'}).then((r) => { if (!r.ok) throw new Error(name); return r.json(); }));
  const engine = () => script('kutija-engine.js').then(() => win.KutijaEngine);
  const reader = () => script('vlast-engine.js').then(() => script('rentgen-engine.js')).then(() => win.RentgenEngine);
  const names = () => once('names', () => Promise.all([reader(), json('rentgen-data/osnova.json')]).then(([R, data]) => R.prepare(data)));
  const law = () => once('law', () => Promise.all([script('nadlezni-engine.js'), json('nadlezni-data/osnova.json')]).then(([, data]) => ({data, ix: win.NadlezniEngine.index(data.problemi)})));
  const board = () => once('board', () => Promise.all([script('vlast-engine.js'), json('vlast-data/osnova.json')]).then(([, data]) => win.VlastEngine.prepare(data)));
  /* „Питај" as pitaj.html runs it: its page script makes the engine with all its parts, and finds no form to draw into. */
  const ask = () => once('ask', async () => {
    for (const src of ['vlast-engine.js', 'izbori-27.js', 'pitaj-engine.js', 'pitaj-view.js']) await script(src);
    let made = null;
    const own = {
      document: {createElement: (tag) => doc.createElement(tag), head: doc.head, getElementById: () => null}, location: {search: ''},
      DOSIJE_PITAJ: {...win.DOSIJE_PITAJ, createEngine: (parts) => (made = win.DOSIJE_PITAJ.createEngine(parts))},
    };
    win.DOSIJE_PITAJ_VIEW.boot(new Proxy(own, {get: (o, key) => { if (key in o) return o[key]; const v = win[key]; return typeof v === 'function' && /^[a-z]/.test(String(key)) ? v.bind(win) : v; }}));
    await made.init();
    return made;
  });

  // ---------- the answers ----------
  const sources = (rows) => { const list = rows.filter((s) => s && web(s.url)).slice(0, 3); return list.length ? h('p', {cls: 'kt-src'}, list.length > 1 ? 'Извори: ' : 'Извор: ', list.map((s, i) => [i ? '; ' : '', away(web(s.url), s.name || 'извор'), s.date ? `, ${s.date}` : ''])) : null; };
  const cite = (pool, ids) => sources([...new Set(ids || [])].map((id) => pool[id]).filter(Boolean).map((s) => ({name: s[1] || s[0], date: day(s[2]), url: s[3]})));
  const links = (...list) => h('p', {cls: 'kt-links'}, list);
  const chips = (title, list) => (list.length ? h('div', {cls: 'kt-more'}, h('p', {text: title}), h('ul', {}, list.map(([text, act, hint]) => h('li', {}, h('button', {type: 'button', on: {click: act}}, text, hint ? h('small', {text: hint}) : null))))) : null);
  const label = (x) => WHAT[x.k === 'o' ? {s: 's', f: 'f'}[x.type] || 'o' : x.k];

  async function nameCard(x, brief) {
    const [K, ix, R] = await Promise.all([engine(), names(), reader()]);
    const top = [h('p', {cls: 'kt-kind', text: label(x)}), h('h3', {text: x.name})];
    if (x.k === 'm') {
      return [top, h('p', {text: 'Досије општине: ко је на власти, новац, предмети и записи који помињу то место.'}),
        links(go(site('m', x.id), 'Отвори општину', true), go(`novine.html?mesto=${encodeURIComponent(x.id)}`, 'Зидне новине'))];
    }
    const [raw, table] = await Promise.all([json(`kutija-data/z-${K.part(x.id)}.json`), board().catch(() => null)]);
    const record = {...raw, s: {...raw.s}};
    if (table) Object.entries(table.sources).forEach(([id, s]) => { record.s[id] = record.s[id] || s; });
    const caseRow = (id, role) => h('li', {}, h('a', {href: site('p', id), text: ix.cs.get(id)[1]}), role ? h('span', {cls: 'kt-role', text: `У запису: ${dot(role)}`}) : null,
      h('span', {cls: 'kt-stage'}, h('b', {text: 'Докле је стигло: '}), dot(record.c[id].st) || 'стање није уписано.'));
    const newest = (ids) => ids.map((id) => ({id, ...R.lastStep(record.c[id])})).filter((s) => s.date && s.date <= today()).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const event = (s, named) => s && h('div', {cls: 'kt-last'}, h('p', {}, h('b', {text: `${named ? 'Последње забележено у тим предметима' : 'Последње забележено'}, ${day(s.date)} `}), dot(s.text || 'Опис није уписан'), LEVEL[s.level] && s.level !== 'c' ? h('span', {cls: 'kt-level', text: LEVEL[s.level]}) : null, named ? h('span', {cls: 'kt-role', text: ix.cs.get(s.id)[1]}) : null), cite(record.s, s.src));
    if (x.k === 'p') {
      const c = record.c[x.id];
      if (!c) throw new Error('record');
      return [top, h('p', {cls: 'kt-lead'}, h('b', {text: 'Докле је стигло: '}), dot(c.st) || 'стање није уписано.', c.as ? h('span', {cls: 'kt-soft', text: ` Стање на дан ${day(c.as)}`}) : null),
        brief ? null : event(newest([x.id])),
        links(go(site('p', x.id), 'Отвори предмет', true), go(`prica.html?predmet=${x.id}`, 'За два минута'), go(`trazi.html?predmet=${x.id}`, 'Затражи документ'))];
    }
    const row = (x.k === 'a' ? record.p : record.o)[x.id], found = R.report(ix, record, table, R.fromIds([{k: x.k, id: x.id}]), today());
    if (!row) throw new Error('record');
    const who = (x.k === 'a' ? found.people : found.orgs)[0], cases = who.cases, on = (who.on || []).filter((f) => f.s !== 'u' || f.why);
    const moved = (id) => (R.lastStep(record.c[id]) || {}).date || '';
    cases.sort((a, b) => (moved(a.id) < moved(b.id) ? 1 : -1));
    return [top, row[0] ? h('p', {cls: 'kt-lead', text: dot(row[0])}) : null, x.k === 'a' && row[1] ? h('p', {cls: 'kt-soft', text: `Стање на дан ${day(row[1])}`}) : null,
      brief ? null : on.length ? h('ul', {cls: 'kt-now'}, on.slice(0, 2).map((f) => h('li', {}, h('b', {text: f.title}), ` ${f.period}`, f.why ? h('span', {cls: 'kt-soft', text: ' (последње познато стање)'}) : null, cite(record.s, f.src)))) : cite(record.s, x.k === 'a' ? row[2] : row[1]),
      cases.length ? h('div', {}, h('h4', {text: `Предмети (${cases.length})`}), h('ul', {cls: 'kt-cases'}, cases.slice(0, brief ? 1 : 3).map((c) => caseRow(c.id, c.role)))) : h('p', {cls: 'kt-soft', text: 'У запису нема предмета уз то име.'}),
      brief ? null : event(newest(cases.map((c) => c.id)), true),
      who.note ? h('p', {cls: 'kt-soft', text: 'У регистру функционера постоји и запис са истим именом. Није потврђено да је то иста особа, па његови подаци нису додати.'}) : null,
      h('p', {cls: 'kt-soft', text: cases.length ? 'Помињање у предмету није доказ кривице.' : ''}),
      links(go(site(x.k, x.id), cases.length > 3 ? 'Цео профил и сви предмети' : 'Цео профил', true), go(`sklopi.html?s=a.${encodeURIComponent(x.id)}`, 'Склопи досије'))];
  }
  async function forName(r, brief) {
    if (r.one) {
      const x = r.list[0], rest = brief ? [] : r.list.slice(1, 4);
      return [r.typo ? h('p', {cls: 'kt-note', text: 'Тако написано име немам. Ово је најближе по писању, провери да ли си на то мислио.'}) : null, await nameCard(x, brief),
        chips('Слично име:', rest.map((o) => [o.name, () => answer({kind: 'ime', one: true, list: [o]}), label(o)]))];
    }
    const open = async (x, button) => { const card = h('div', {cls: 'kt-in'}); button.after(card); button.setAttribute('aria-expanded', 'true'); button.disabled = true; wait(card); try { fill(card, await nameCard(x, true)); } catch { fill(card, failed(() => { button.disabled = false; card.remove(); open(x, button); })); } };
    return [h('p', {cls: 'kt-lead', text: r.typo ? 'Тако написано немам. Ово је најближе по писању.' : 'Више записа одговара томе. Изабери на шта мислиш.'}),
      h('ul', {cls: 'kt-pick'}, r.list.slice(0, brief ? 3 : 6).map((x) => h('li', {}, h('button', {type: 'button', 'aria-expanded': 'false', on: {click: (e) => open(x, e.currentTarget)}}, x.name, h('small', {text: label(x)}))))),
      r.more > r.list.length ? h('p', {cls: 'kt-soft', text: `Има их још ${r.more - r.list.length}. Допиши реч више.`}) : null];
  }

  async function forQuestion(text, brief, picks = {}, sub) {
    const E = await ask(), a = await E.ask(text, picks);
    const address = `pitaj.html?q=${encodeURIComponent(text)}${Object.keys(picks).length ? `&izbor=${encodeURIComponent(Object.entries(picks).map((p) => p.join(':')).join(';'))}` : ''}`;
    if (!sub && (a.type === 'ko-je' || a.type === 'funkcije-osobe') && a.status === 'odgovor') told = 'Разумео сам ово као име.';
    const options = (a.options || []).slice(0, 5).map((o) => [o.text, async () => { const box = out.querySelector('[data-pitanje]'); wait(box); try { fill(box, await forQuestion(o.q, brief, o.pick || {}, true)); } catch { fill(box, failed(() => answer({kind: 'pitanje'}))); } }, o.hint]);
    // no safe answer: the nearest passages of the record, in the same words as on pitaj.html
    const near = a.pasusi ? h('div', {cls: 'kt-near'}, h('h4', {text: a.pasusi.naslov}), h('p', {text: a.pasusi.uvod}), h('ul', {cls: 'kt-cases'}, a.pasusi.lista.slice(0, brief ? 1 : 3).map((r) => h('li', {}, h('a', {href: r.href.replace(/^index\.html/, ''), text: r.where}), h('p', {cls: 'kt-soft', text: [r.date, r.level].filter(Boolean).join(' · ')}), h('p', {text: r.text}), sources((r.sources || []).map((s) => ({name: s.publisher || s.title, date: s.date, url: s.url}))))))) : null;
    if (near && a.status === 'odbijeno') return h('div', {'data-pitanje': true}, h('p', {cls: 'kt-kind', text: 'Без одговора'}), near, chips('На шта мислиш?', brief ? options.slice(0, 2) : options), links(go(address, 'Питај друкчије', true), go('trazi.html', 'Затражи документ')));
    if (a.status === 'odbijeno' && !options.length) return unknown(a.type === 'nerazumljivo' ? '' : a.lead || a.sentence, address);
    const seen = new Set(), src = (a.records || []).slice(0, a.najblize ? 1 : 6).flatMap((r) => r.sources || []).filter((s) => s.url && !seen.has(s.url) && seen.add(s.url)).map((s) => ({name: s.publisher || s.title, date: s.date, url: s.url}));
    const level = [...new Set((a.records || []).slice(0, 3).map((r) => r.level).filter((v) => v && !/^ниво није/.test(v)))].slice(0, 2).join(', ');
    const state = a.nisamSiguran || a.nesiguran ? 'Нисам сигуран' : a.najblize ? 'Најближе што запис каже' : {odgovor: 'Одговор из записа', izbor: 'Потребан је твој избор', pregled: 'Преглед, питање није прочитано у целини', nema: 'У записима нема'}[a.status] || 'Без одговора';
    return h('div', {'data-pitanje': true}, h('p', {cls: 'kt-kind', text: state}), h('p', {cls: 'kt-lead', text: short(a.lead || a.sentence, brief ? 260 : 700)}),
      level ? h('p', {cls: 'kt-soft', text: `Ниво: ${level}.`}) : null, sources(src), a.note && !brief ? h('p', {cls: 'kt-note', text: a.note}) : null, near,
      chips(a.status === 'izbor' || a.nesiguran ? 'На шта мислиш?' : 'Даље:', brief ? options.slice(0, 2) : options),
      links(go(address, 'Настави разговор', true), a.status === 'nema' ? go('trazi.html', 'Затражи документ') : null));
  }

  async function problemCard(card, data, brief) {
    const said = card.rok.map((id) => data.tvrdnje[id]).filter(Boolean).slice(0, brief ? 1 : 2);
    return [h('p', {cls: 'kt-kind', text: 'Проблем'}), h('h3', {text: card.naslov}), h('p', {cls: 'kt-lead'}, h('b', {text: 'Прво пиши: '}), dot(card.prvi.organ)), brief ? null : h('p', {text: card.prvi.opis}),
      h('h4', {text: 'Рок'}), card.rokPotvrdjen ? null : h('p', {cls: 'kt-note', text: `Рок нисмо потврдили. ${card.rokNapomena || 'У ономе што смо прочитали рок за одговор није наведен.'}`}),
      said.map((c) => h('div', {}, h('p', {text: c.tekst}), sources([{name: `${data.zakoni[c.zakon].ime}, члан ${c.clan}`, url: data.zakoni[c.zakon].url}]))),
      links(go(`nadlezni.html?problem=${card.id}`, 'Отвори готов допис', true)), brief ? null : h('p', {cls: 'kt-soft', text: 'Ово је вођење кроз поступак, а не правни савет.'})];
  }
  async function forProblem(r, text, brief) {
    const {data, ix} = await law(), list = r.list || win.NadlezniEngine.search(ix, text).slice(0, 3).map((x) => x.card);
    if (!list.length) return [h('p', {cls: 'kt-lead', text: 'Не препознајем тај проблем.'}), h('p', {text: 'Погледај списак проблема за које имамо надлежни орган, рок и готов допис.'}), links(go('nadlezni.html', 'Сви проблеми', true))];
    const others = (cards, title) => chips(title, cards.map((c) => [c.naslov, () => answer({kind: 'problem', sure: true, list: [c, ...list.filter((x) => x !== c)]})]));
    if (!r.sure) return [h('p', {cls: 'kt-lead', text: 'Нисам сигуран који је ово проблем. Изабери најближи.'}), others(list, 'Да ли је то:'), links(go('nadlezni.html', 'Ништа од овога, покажи све'))];
    return [await problemCard(list[0], data, brief), brief ? null : others(list.slice(1), 'Ако није то:')];
  }

  async function forText(text) {
    const [R, ix, raw, table] = await Promise.all([reader(), names(), json('rentgen-data/zapis.json'), board().catch(() => null)]);
    R.connect(ix, raw, table);
    const found = R.scan(ix, text), when = R.articleDate(found, today()), rep = R.report(ix, raw, table, found, when.day), whole = [...new Set([...rep.named, ...rep.shared].map((c) => c.id))];
    const parts = [rep.people.length && count(rep.people.length, 'особа', 'особе', 'особа'), rep.orgs.length && count(rep.orgs.length, 'установа', 'установе', 'установа'), rep.named.length && count(rep.named.length, 'предмет', 'предмета', 'предмета'), rep.towns.length && count(rep.towns.length, 'општина', 'општине', 'општина')].filter(Boolean);
    const open = h('button', {type: 'button', cls: 'kt-main', text: 'Отвори цео налаз', on: {click: () => hand('rentgen.html', {tekst: text}, 'Прегледач не дозвољава предају текста. Отвори рентген и налепи текст поново.')}});
    if (!parts.length) return [h('p', {cls: 'kt-lead', text: 'У овом тексту нисам препознао ниједно име из записа.'}), h('p', {text: 'То не значи да о њему нема података, само да га овде немамо.'}), links(open)];
    return [h('p', {cls: 'kt-lead', text: `У тексту су препознати: ${parts.join(', ')}.`}),
      rep.people.length ? h('ul', {cls: 'kt-now'}, rep.people.slice(0, 5).map((p) => h('li', {}, h('a', {href: site('a', p.id), text: p.name}), p.on.length ? h('span', {cls: 'kt-role', text: `${p.on[0].title}, ${p.on[0].period}`}) : null, p.cases.length ? h('span', {cls: 'kt-role', text: count(p.cases.length, 'предмет', 'предмета', 'предмета')}) : null))) : null,
      !rep.people.length && rep.orgs.length ? h('ul', {cls: 'kt-now'}, rep.orgs.slice(0, 5).map((o) => h('li', {}, h('a', {href: site('o', o.id), text: o.name})))) : null,
      whole.length ? h('div', {}, h('h4', {text: 'Предмети уз овај текст'}), h('ul', {cls: 'kt-cases'}, whole.slice(0, 3).map((id) => h('li', {}, h('a', {href: site('p', id), text: ix.cs.get(id)[1]}), h('span', {cls: 'kt-stage'}, h('b', {text: 'Докле је стигло: '}), dot(raw.c[id].st) || 'стање није уписано.'))))) : null,
      rep.open.length ? h('p', {cls: 'kt-soft', text: `За још ${rep.open.length === 1 ? 'једно име' : count(rep.open.length, 'име', 'имена', 'имена')} нисам сигуран, јер исто име носи више људи.`}) : null,
      links(open), h('p', {cls: 'kt-soft', text: 'Текст је прочитан у твом прегледачу и није послат никоме.'})];
  }

  async function forDay(d) {
    const table = await board(), V = win.VlastEngine;
    if (d.iso < V.MIN) return [h('p', {cls: 'kt-lead', text: `Табла власти почиње од ${day(V.MIN)}`}), links(go('vlast.html', 'Отвори таблу', true))];
    if (d.iso > today()) return [h('p', {cls: 'kt-lead', text: 'Тај дан још није дошао.'}), links(go('vlast.html', 'Ко је на власти данас', true))];
    const rows = TOP.map((id) => table.posts.find((p) => p[0] === id)).filter(Boolean).map((p) => {
      const on = V.postOn(table, p[0], d.iso), firm = on.holders, ids = firm.slice(0, 1).flatMap((x) => x.t.r.flatMap((r) => r[7]));
      const who = firm.map((x) => table.people[x.p][1]).join(on.state === 'smena' ? ' и ' : ' или ');
      const note = on.state === 'smena' ? ' (дан смене)' : on.state === 'sukob' ? ' (записи се разликују)' : on.state === 'nesigurno' ? ' (несигурно за тај дан)' : '';
      const s = ids.map((id) => table.sources[id]).find((x) => x && web(x[3]));
      return [h('dt', {text: p[2]}), h('dd', {}, who ? h('b', {text: who}) : 'није забележено', note, s ? [' ', h('a', {cls: 'kt-tiny', href: web(s[3]), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Извор за ${p[2]}: ${s[1] || s[0]}`, text: 'извор'})] : null)];
    });
    return [h('p', {cls: 'kt-kind', text: 'Власт на дан'}), h('h3', {text: day(d.iso)}), d.whole ? null : h('p', {cls: 'kt-soft', text: 'Дан није наведен, па је узет први у месецу.'}), h('dl', {cls: 'kt-board'}, rows),
      links(go(`vlast.html?dan=${d.iso}`, 'Сви министри и функције', true), go(`#/godine/${d.iso.slice(0, 4)}`, `Шта се дешавало ${d.iso.slice(0, 4)}.`))];
  }

  /* An article may already be a source here. The steps stand at once, this line comes above them when the record is read. */
  async function knownLink(l, box) {
    let mine = [];
    try {
      const [K, ix, raw] = await Promise.all([engine(), names(), json('rentgen-data/zapis.json')]);
      const ids = new Set(Object.entries(raw.s).filter(([, s]) => (K.link(s[3] || '') || {}).path === l.path && l.path.includes('/')).map(([id]) => id));
      if (ids.size) mine = Object.entries(raw.c).filter(([, c]) => [...c.s, ...((c.l || [])[3] || []), ...((c.k || [])[4] || [])].some((id) => ids.has(id))).map(([id]) => ({id, title: ix.cs.get(id)[1], st: raw.c[id].st}));
    } catch { /* the steps below help without it */ }
    if (mine.length) fill(box, [h('p', {cls: 'kt-lead', text: 'Та страница је већ извор у нашем запису.'}), h('ul', {cls: 'kt-cases'}, mine.slice(0, 3).map((c) => h('li', {}, h('a', {href: site('p', c.id), text: c.title}), h('span', {cls: 'kt-stage'}, h('b', {text: 'Докле је стигло: '}), dot(c.st)))))]);
  }
  function forLink(l) {
    const known = h('div', {});
    knownLink(l, known);
    if (l.document) return [known, h('p', {cls: 'kt-lead', text: `Ово је веза до документа на ${l.host}. Овај сајт не може сам да га преузме.`}), h('ol', {}, h('li', {text: 'Отвори везу и сачувај документ на уређају.'}), h('li', {text: 'Врати се и изабери га овде, па га скенер чита.'})), links(h('button', {type: 'button', cls: 'kt-main', text: 'Изабери документ', on: {click: () => files.click()}}), away(l.url, 'Отвори везу'))];
    return [known, h('p', {cls: 'kt-lead', text: `Ово је страница на ${l.host}. Овај сајт не може сам да је прочита.`}), h('ol', {}, h('li', {text: 'Отвори чланак и копирај његов текст.'}), h('li', {text: 'Налепи текст овде. Одмах ћеш видети ко је у њему.'})),
      links(away(l.url, 'Отвори чланак'), go('dodatak.html', 'Дугме које то ради само')), h('p', {cls: 'kt-soft', text: 'Дугме „Досије уз вест“ једном додаш у прегледач, па се налаз отвара поред чланка.'})];
  }
  function forFiles(list) {
    const size = list.reduce((n, f) => n + f.size, 0), name = list.length > 1 ? count(list.length, 'датотека', 'датотеке', 'датотека') : list[0].name;
    return [h('h3', {text: short(name, 80)}), h('p', {cls: 'kt-soft', text: `${size > 1e6 ? `${(size / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(size / 1000))} KB`}. Остаје на твом уређају.`}),
      h('p', {text: 'Скенер чита уговор, одлуку или слику папира и показује шта запис зна о именима, износима и роковима у њему.'}),
      links(h('button', {type: 'button', cls: 'kt-main', text: 'Прочитај у скенеру', on: {click: () => hand('skener.html', {files: list}, 'Прегледач не дозвољава предају документа. Отвори скенер и изабери га тамо поново.')}}), go('sef.html', 'Прво га очисти и закључај')),
      h('p', {cls: 'kt-soft', text: 'Сеф за доказе уклања скривене податке из слике. Тамо документ бираш поново.'})];
  }
  function unknown(reason, address) {
    return [h('p', {cls: 'kt-kind', text: 'Не знам'}), h('p', {cls: 'kt-lead', text: reason || 'О томе овде немам запис, па не нагађам.'}), reason ? null : h('p', {text: 'Пробај са именом, функцијом, предметом или годином. Ако податак треба да постоји, можеш да га затражиш.'}),
      links(reason && address ? go(address, 'Питај друкчије', true) : null, go('trazi.html', 'Затражи документ од органа', !reason), go('#/doprinesi', 'Предложи извор'), !reason && address ? go(address, 'Питај друкчије') : null)];
  }
  const failed = (again) => [h('p', {cls: 'kt-lead', text: 'Запис није учитан.'}), h('p', {text: 'Провери везу са интернетом. Ово није одговор на оно што си уписао.'}), links(h('button', {type: 'button', cls: 'kt-main', text: 'Покушај поново', on: {click: again}}))];

  // ---------- the box ----------
  let K = null, current = '', long = '', readings = [], turn = 0, working = false, told = '', known = {}, dropped = null, used = false;
  const id = (name) => `kutija-${name}`;
  const field = h('textarea', {id: id('polje'), rows: '1', maxlength: '60000', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: 'false', enterkeyhint: 'search', placeholder: 'Име, питање, проблем…', 'aria-describedby': id('pomoc')});
  // the page guard of the election silence reads fields named q
  const mirror = h('input', {type: 'hidden', name: 'q'});
  const files = h('input', {type: 'file', id: id('dat'), multiple: true, accept: 'image/*,.pdf,.docx,.txt', hidden: true});
  const wipe = h('button', {type: 'button', cls: 'kt-x', 'aria-label': 'Обриши', hidden: true, text: '×'});
  const status = h('p', {cls: 'kt-status', role: 'status'}), other = h('div', {cls: 'kt-other', role: 'group', 'aria-label': 'Читај друкчије', hidden: true});
  const hints = h('ul', {cls: 'kt-hints', 'aria-label': 'Предлози из записа', hidden: true}), out = h('div', {cls: 'kt-out', id: id('odgovor'), role: 'region', 'aria-label': 'Одговор', tabindex: '-1', hidden: true});
  const share = h('button', {type: 'button', cls: 'kt-share', text: 'Копирај везу до одговора', hidden: true});
  const form = h('form', {cls: 'kt-form', role: 'search', action: 'pitaj.html', method: 'get'},
    h('label', {for: id('polje'), text: 'Шта те занима?'}),
    h('div', {cls: 'kt-row'}, field, wipe, h('button', {type: 'submit', cls: 'kt-send', text: 'Покажи'})), mirror,
    h('div', {cls: 'kt-under'}, h('p', {id: id('pomoc'), text: 'Може датум и цео текст чланка. Не шаље се никоме.'}), h('button', {type: 'button', cls: 'kt-file', text: 'Документ или слика', on: {click: () => files.click()}}), files));
  const examples = h('div', {cls: 'kt-try'}, h('p', {text: 'Пробај:'}), h('ul', {}, EXAMPLES.map((text) => h('li', {}, h('button', {type: 'button', text, on: {click: () => { put(text); run(); }}})))));
  const node = h('section', {cls: 'kutija', 'aria-label': 'Једна кутија за све'}, form, hints, examples, h('div', {cls: 'kt-said'}, status, other), out, share);

  const fill = (box, content) => box.replaceChildren(...[content].flat(4).filter(Boolean));
  const wait = (box) => fill(box, h('div', {cls: 'kt-wait'}, h('span', {}), h('span', {}), h('span', {})));
  const grow = () => { field.style.height = 'auto'; field.style.height = `${Math.min(field.scrollHeight + 2, 170)}px`; };
  function put(text) { field.value = text; long = ''; dropped = null; wipe.hidden = !text; mirror.value = text.slice(0, 300); grow(); }
  function address(text) {
    if (!isHome()) return;
    const u = new URL(win.location.href);
    if (text) u.searchParams.set('q', text); else u.searchParams.delete('q');
    if (u.href !== win.location.href) try { win.history.replaceState(win.history.state, '', u.href); } catch { /* file:// */ }
  }
  function reset() {
    turn += 1; working = false; current = ''; readings = []; fill(out, []); out.hidden = share.hidden = other.hidden = true; hints.hidden = true; status.textContent = ''; examples.hidden = false; node.classList.remove('kt-on'); address('');
  }

  /* Reads the text again with every index it asks for. */
  async function understand(text) {
    K = K || await engine();
    for (;;) {
      const got = K.understand(text, known);
      if (!got.need) return got.readings;
      status.textContent = 'Гледам у запис…';
      if (got.need === 'names') known.names = await names(); else known.problems = (await law()).ix;
    }
  }
  async function run() {
    const text = field.value.trim();
    if (!text) { if (dropped) return; status.textContent = 'Прво упиши или налепи нешто.'; field.focus(); return; }
    begin();
    const mine = turn;
    current = text;
    try { readings = await understand(text); } catch { if (mine === turn) end(failed(run), ''); return; }
    if (mine === turn) await show(K.choose(readings), mine);
  }
  function begin() {
    turn += 1; working = used = true; hints.hidden = true; examples.hidden = true; other.hidden = share.hidden = true; node.classList.add('kt-on');
    status.textContent = 'Читам…'; out.hidden = false; out.setAttribute('aria-busy', 'true'); wait(out);
  }
  function end(content, said) {
    working = false; fill(out, content); out.setAttribute('aria-busy', 'false'); status.textContent = said; settle();
    // on a phone the answer starts under the fold: bring the field to the top and close the keyboard
    if (status.getBoundingClientRect().bottom > win.innerHeight * 0.55) {
      if (win.matchMedia && win.matchMedia('(pointer: coarse)').matches) field.blur();
      win.scrollBy({top: form.getBoundingClientRect().top - 12, behavior: win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }
  }
  const said = (r) => (r.kind === 'ime' && r.one ? {a: 'име особе', o: 'име установе или фирме', p: 'предмет', m: 'општину'}[r.list[0].k] : K.KINDS[r.kind]);
  const make = (r, brief) => (r.kind === 'ime' ? forName(r, brief) : r.kind === 'problem' ? forProblem(r, current, brief) : r.kind === 'tekst' ? forText(current) : r.kind === 'datum' ? forDay(r.day) : r.kind === 'veza' ? forLink(r.link) : forQuestion(current, brief));
  async function show(list, mine) {
    told = '';
    const two = list.length > 1;
    status.textContent = `${two ? `Може бити ${said(list[0])} или ${said(list[1])}.` : `Разумео сам ово као ${said(list[0])}.`} Учитавам…`;
    let cards;
    try { cards = await Promise.all(list.map((r) => make(r, two))); } catch (error) { if (win.console) win.console.warn(error); if (mine === turn) end(failed(() => answer(list[0])), ''); return; }
    if (mine !== turn) return;
    end(cards.map((c) => h('article', {cls: 'kt-card'}, c)), two ? `Може бити ${said(list[0])} или ${said(list[1])}. Ево обоје укратко.` : told || `Разумео сам ово као ${said(list[0])}.`);
    draw(list);
    // a private matter or a whole article is never put into the address
    const open = list.every((r) => /^(ime|pitanje|datum)$/.test(r.kind)) && current.length <= 300;
    address(open ? current : ''); share.hidden = !open;
  }
  /* The buttons for another reading. */
  function draw(shown) {
    const kinds = shown.map((r) => r.kind), size = current.split(/\s+/).length;
    const list = ['ime', 'pitanje', 'problem', 'tekst'].filter((k) => (kinds.length > 1 || !kinds.includes(k)) && (k !== 'tekst' || size > 7) && (k !== 'ime' || size < 10) && !(kinds.includes('datum') && k !== 'pitanje') && !kinds.includes('veza') && !kinds.includes('fajl'));
    fill(other, [h('span', {text: kinds.length > 1 ? 'Само:' : 'Није то? Читај као:'}), list.map((k) => h('button', {type: 'button', text: OTHER[k], on: {click: () => force(k)}}))]);
    other.hidden = !list.length;
  }
  async function force(kind) {
    let r = readings.find((x) => x.kind === kind) || {kind};
    if (kind === 'ime' && !r.list) {
      try { known.names = await names(); r = {kind, ...K.pick(K.names(known.names, current))}; } catch { r = {kind}; }
      if (!r.list) { begin(); end(h('article', {cls: 'kt-card'}, unknown('Ниједно име, фирма, општина ни предмет у запису није написан тако.', `pitaj.html?q=${encodeURIComponent(current.slice(0, 300))}`)), 'Прочитано као име или предмет.'); draw([r]); return; }
    }
    if (kind === 'problem' && r.ask) r = {kind};
    if (kind === 'problem' && !r.list) { try { known.problems = (await law()).ix; r = {kind, ...(K.problem(known.problems, current) || {})}; } catch { /* the answer says so */ } }
    answer(r);
  }
  function answer(r) { begin(); return show([r], turn); }
  function openFiles(list) {
    const got = [...list];
    if (!got.length) return;
    put(''); begin(); current = ''; dropped = got; address('');
    end(h('article', {cls: 'kt-card'}, forFiles(got)), 'Разумео сам ово као документ.');
    out.querySelector('.kt-main').focus({preventScroll: true});
    wipe.hidden = false;
  }
  async function hand(page, data, sorry) {
    status.textContent = 'Отварам…';
    let ok = false;
    try { await script('primopredaja.js'); ok = await win.DOSIJE_PRIMOPREDAJA.put(page, data); } catch { /* said below */ }
    if (ok) win.location.href = `${page}${win.DOSIJE_PRIMOPREDAJA.SIGN}`;
    else { status.textContent = sorry; if (!out.querySelector('[data-rucno]')) out.append(h('p', {cls: 'kt-links', 'data-rucno': true}, go(page, 'Отвори алат'))); }
  }

  // ---------- while the reader types ----------
  let timer = 0;
  function hint() {
    const text = field.value.trim();
    hints.hidden = true;
    if (!K || !known.names || text.length < 3 || text.length > 200 || text === current) return;
    const got = K.understand(text, {names: known.names, problems: known.problems}).readings, list = got.find((r) => r.kind === 'ime');
    // the parts for a question are the heaviest: they start on their way as soon as it looks like one
    if (got[0] && got[0].kind === 'pitanje' && got[0].score > 0.8 && !(win.navigator.connection && win.navigator.connection.saveData)) ask().catch(() => {});
    const found = list ? list.list.slice(0, 4) : [];
    fill(hints, found.map((x) => h('li', {}, h('button', {type: 'button', on: {click: () => { put(x.name); current = x.name; readings = [{kind: 'ime', score: 1, one: true, list: [x]}, {kind: 'pitanje', score: 0.3}]; answer(readings[0]); }}}, x.name, h('small', {text: label(x)})))));
    hints.hidden = !found.length;
  }
  const warm = () => { engine().then((e) => { K = e; return names(); }).then((ix) => { known.names = ix; hint(); }).catch(() => {}); };
  field.addEventListener('focus', warm);
  field.addEventListener('input', () => {
    grow(); wipe.hidden = !field.value; mirror.value = field.value.slice(0, 300);
    if (!field.value.trim()) { reset(); return; }
    win.clearTimeout(timer); timer = win.setTimeout(hint, 120);
  });
  field.addEventListener('paste', (e) => {
    const got = e.clipboardData && e.clipboardData.files;
    if (got && got.length && !e.clipboardData.getData('text')) { e.preventDefault(); openFiles(got); return; }
    if (!field.value.trim()) win.setTimeout(() => { const t = field.value.trim(); if (t.length > 259 || /^(https?:\/\/|www\.)\S+$/i.test(t)) run(); }, 0);
  });
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); run(); }
    else if (e.key === 'ArrowDown' && !hints.hidden) { e.preventDefault(); hints.querySelector('button').focus(); }
    else if (e.key === 'Escape' && !hints.hidden) { e.stopPropagation(); hints.hidden = true; }
  });
  hints.addEventListener('keydown', (e) => {
    const all = [...hints.querySelectorAll('button')], at = all.indexOf(doc.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const to = at + (e.key === 'ArrowDown' ? 1 : -1); (all[to] || field).focus(); } else if (e.key === 'Escape') { e.stopPropagation(); field.focus(); hints.hidden = true; }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  wipe.addEventListener('click', () => { put(''); reset(); field.focus(); });
  files.addEventListener('change', () => { openFiles(files.files); files.value = ''; });
  for (const type of ['dragenter', 'dragover', 'dragleave', 'drop']) node.addEventListener(type, (e) => {
    if (!e.dataTransfer || ![...e.dataTransfer.types].some((t) => t === 'Files' || t === 'text/plain')) return;
    e.preventDefault(); node.classList.toggle('kt-over', type === 'dragenter' || type === 'dragover');
    if (type !== 'drop') return;
    if (e.dataTransfer.files.length) openFiles(e.dataTransfer.files); else { put(e.dataTransfer.getData('text/plain')); run(); }
  });
  share.addEventListener('click', async () => {
    const link = `${win.location.href.split(/[?#]/)[0]}?q=${encodeURIComponent(current)}`;
    try { await win.navigator.clipboard.writeText(link); share.textContent = 'Веза је копирана'; } catch { share.textContent = 'Веза је у адреси странице'; }
    win.setTimeout(() => { share.textContent = 'Копирај везу до одговора'; }, 2500);
  });

  // ---------- the reader's script ----------
  /* The app turns only what it draws itself into Latin. The box does the same for its own node with the letters of pismo.js,
     which is fetched only then; on this page pismo.js itself changes nothing. */
  const before = new Map(), inLatin = () => { try { return JSON.parse(win.localStorage.getItem('dosije.workspace.v1')).script === 'lat'; } catch { return false; } };
  let latin = null, watch = null;
  function swap(target, key, get, set) {
    const text = get(), done = latin(text || '');
    if (!text || done === text) return;
    before.set(target, {...before.get(target), [key]: [text, done, set]}); set(done);
  }
  function under(root) {
    const walk = doc.createTreeWalker(root, 4), list = root.nodeType === 3 ? [root] : [];
    while (walk.nextNode()) list.push(walk.currentNode);
    for (const t of list) if (t.parentElement && t.parentElement !== field) swap(t, 'text', () => t.data, (v) => { t.data = v; });
    if (root.nodeType === 1) for (const el of [root, ...root.querySelectorAll('[aria-label],[placeholder]')]) for (const a of ['aria-label', 'placeholder']) if (el.hasAttribute(a)) swap(el, a, () => el.getAttribute(a), (v) => el.setAttribute(a, v));
  }
  async function letters() {
    if (!inLatin()) {
      if (!watch) return;
      watch.disconnect(); watch = null;
      before.forEach((row, target) => Object.entries(row).forEach(([key, [text, done, set]]) => { if ((key === 'text' ? target.data : target.getAttribute(key)) === done) set(text); }));
      before.clear(); return;
    }
    if (watch) return;
    if (!latin) {
      const lang = doc.documentElement.lang;
      try { await script('pismo.js'); } catch { return; }
      win.DOSIJE_PISMO.set('cyr', true); doc.documentElement.lang = lang; latin = win.DOSIJE_PISMO.latin;
      if (!inLatin() || watch) return;
    }
    under(node);
    watch = new win.MutationObserver((list) => list.forEach((c) => (c.type === 'childList' ? c.addedNodes.forEach(under) : under(c.target))));
    watch.observe(node, {subtree: true, childList: true, characterData: true});
  }

  // ---------- one box, two drawings of the home page ----------
  let place = 0;
  const note = () => { if (node.isConnected) place = node.getBoundingClientRect().top; };
  function mount() {
    const spot = doc.querySelector('[data-kutija]');
    if (!spot || spot.contains(node)) return;
    const typing = moved, at = [field.selectionStart, field.selectionEnd], before = place;
    spot.replaceChildren(node); grow();
    if (used && before) win.scrollBy(0, node.getBoundingClientRect().top - before);      // the header of the whole app pushed it down
    if (typing) { field.focus({preventScroll: true}); field.setSelectionRange(...at); }
    note(); letters();
  }
  let moved = false;
  field.addEventListener('focus', () => { moved = true; });
  field.addEventListener('blur', () => { if (field.isConnected) moved = false; });
  win.addEventListener('scroll', note, {passive: true});
  if (typeof win.MutationObserver === 'function') new win.MutationObserver(mount).observe(doc.getElementById('app') || doc.body, {childList: true, subtree: true});
  mount();

  /* The rest of the home page is large. It waits while the reader types or an answer is on its way, otherwise under a second. */
  let start = null;
  const busy = () => working || (doc.activeElement === field && win.scrollY < win.innerHeight);
  function settle() { note(); if (start) { win.clearTimeout(settle.timer); settle.timer = win.setTimeout(() => { if (start && !busy()) { const f = start; start = null; note(); f(); } }, 900); } }
  field.addEventListener('blur', settle);
  win.addEventListener('scroll', settle, {passive: true});
  const hold = (f) => { start = f; settle(); };

  /* index.html?q=… answers at once; leaving the home page takes the question out of the address. */
  function fromAddress() {
    if (!isHome()) { if (new URLSearchParams(win.location.search).has('q')) { const u = new URL(win.location.href); u.searchParams.delete('q'); try { win.history.replaceState(win.history.state, '', u.href); } catch { /* file:// */ } } return; }
    let q = '';
    try { q = (new URLSearchParams(win.location.search).get('q') || '').slice(0, 300).trim(); } catch { /* no question */ }
    if (q && q !== current) { put(q); run(); }
  }
  /* „Back" from a case to an answer changes the question and the part after # at once; some browsers then send no hashchange,
     and the app would keep the case on the screen under the address of the home page. */
  let was = win.location.href, heard = false;
  win.addEventListener('hashchange', () => { heard = true; fromAddress(); was = win.location.href; });
  win.addEventListener('popstate', () => {
    const from = was, to = win.location.href;
    heard = false;
    win.setTimeout(() => { if (!heard && from.split('#')[1] !== to.split('#')[1] && win.location.href === to) win.dispatchEvent(new win.HashChangeEvent('hashchange', {oldURL: from, newURL: to})); was = win.location.href; }, 0);
  });
  win.DOSIJE_KUTIJA = {hold, run, put, openFiles, examples: EXAMPLES, node};
  fromAddress();
}(window));
