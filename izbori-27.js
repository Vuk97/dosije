/* Page about the presidential vote of 27 December 2026.
   The static HTML holds only voting information. This script asks for the candidate data
   only outside the election silence, and takes it off the page again when the silence starts. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_IZBORI27 = api; api.start(root); }
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  // Absolute instants with the Belgrade offset, so the visitor's time zone does not matter.
  // Law on the Election of MPs, art. 6 para. 3: 48 hours before the voting day, and that day until polls close.
  // A second round: add its window at the end of this list and of the same list in izborna-tisina.js, nowhere else.
  // tools/tests/test-izbori27.cjs keeps the two equal and tries both, and the edition script, with a made-up second window.
  const SILENCE = [{ from: '2026-12-25T00:00:00+01:00', to: '2026-12-27T20:00:00+01:00' }];
  const DATA = 'izbori-27-data.json';
  const windows = SILENCE.map(w => ({ from: Date.parse(w.from), to: Date.parse(w.to) }));

  const isSilent = ms => !Number.isFinite(ms) || windows.some(w => ms >= w.from && ms < w.to);
  function nextChange(ms) {
    const later = windows.flatMap(w => [w.from, w.to]).filter(t => t > ms);
    return later.length ? Math.min(...later) : null;
  }

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dot = v => esc(v) + (/[.!?]$/.test(v || '') ? '' : '.');
  const day = iso => {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(iso || '');
    if (!m) return '';
    return m[3] ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : m[2] ? `${+m[2]}. ${m[1]}.` : `${m[1]}.`;
  };
  const safe = url => /^https:\/\//.test(url || '') ? esc(url) : '#';

  function cite(data, ids) {
    return ` <span class="iz-src">${ids.map(id => {
      const s = data.sources[id];
      return s ? `<a href="${safe(s.url)}" title="${esc(s.title)}">${esc(s.publisher)}${s.date ? `, ${day(s.date)}` : ''}</a>` : '';
    }).filter(Boolean).join('; ')}</span>`;
  }
  const none = text => `<p class="iz-muted">${text}</p>`;
  const list = (rows, one, empty) => rows.length ? `<ul>${rows.map(r => `<li>${one(r)}</li>`).join('')}</ul>` : none(empty);
  const caseLink = c => `<a href="index.html#/slucaj/${encodeURIComponent(c.id)}">${esc(c.title)}</a>`;
  const dated = (data, r) => `${r.years ? `<b>${esc(r.years)}</b> ` : ''}${esc(r.text)}${cite(data, r.sourceIds)}`;

  function candidate(data, c) {
    const d = c.declaration;
    return `<article class="iz-card" aria-labelledby="k-${c.order}">
      <h3 id="k-${c.order}"><span class="iz-no">${c.order}</span> ${esc(c.name)}</h3>
      <h4>Ко је предложио кандидата</h4><p>${dated(data, c.proposer)}</p>
      <h4>Јавне функције и рад у јавним установама</h4>${list(c.offices, r => dated(data, r), 'Досије нема такав запис.')}
      <h4>Раније кандидатуре за председника</h4>${list(c.earlier, r => dated(data, r), 'Досије нема запис о ранијој кандидатури.')}
      <h4>Предмети у Досијеу</h4>${list(c.cases, r => `${caseLink(r)}<br>Улога: ${dot(r.role)}<br>Стање: ${dot(r.status)} ${esc(r.outcome)}.`, 'Досије нема предмет у ком се појављује.')}
      <h4>Забележене везе</h4>${list(c.ties, r => `<b>${esc(r.name)}</b>: ${esc(r.items.join('; '))}${cite(data, r.sourceIds)}`, 'Досије нема забележену везу изван горе наведених предмета.')}
      <h4>Имовинска пријава</h4>${d ? `<p>Број пријава у регистру: ${d.count}. Последња је поднета ${day(d.filedAt)} Разлог: ${esc(d.type)}. <a href="${safe(d.url)}">Агенција за спречавање корупције</a>; <a href="${safe(d.mirror)}">преглед</a></p>` : none('Досије нема повезану имовинску пријаву.')}
      <h4>Шта Досије нема</h4><dl class="iz-missing">${c.missing.map(m => `<div><dt>${esc(m.question)}</dt><dd>${esc(m.answer)}</dd></div>`).join('')}</dl>
    </article>`;
  }

  function more(data) {
    const law = `<a href="${safe(data.constitution.url)}">${esc(data.constitution.title)}</a>`;
    const power = r => `${esc(r.text)} <span class="iz-src">${esc(r.article)}</span>`;
    return `<section id="kandidati" aria-labelledby="h-kandidati"><h2 id="h-kandidati">Кандидати, редом са гласачког листића</h2>
      <p>Редослед је одређен жребом у РИК-у 11. децембра. Сваки кандидат има иста поља, па се види и где података нема. Дужина зависи од тога колико је записа, а не од оцене. Појављивање у предмету не значи да је неко осумњичен: уз сваки предмет пише у којој улози.</p>
      <div class="iz-cards">${data.candidates.map(c => candidate(data, c)).join('')}</div></section>
      <section id="ovlascenja" aria-labelledby="h-ovlascenja"><h2 id="h-ovlascenja">Шта председник може, а шта не може</h2>
      <p>Извор за све ставке: ${law}.</p>
      <div class="iz-two"><div><h3>Може</h3>${list(data.can, power, '')}</div><div><h3>Не може, или не може сам</h3>${list(data.cannot, power, '')}</div></div></section>
      <section id="ceka" aria-labelledby="h-ceka"><h2 id="h-ceka">Шта чека новог председника и нову владу</h2>
      <p>Отворени предмети и њихов последњи документовани корак. Поступке воде тужилаштва и судови, не председник ни Влада. Истрага и оптужница нису пресуда.</p>
      <p class="iz-muted">${esc(data.openRule)}</p>
      <ol class="iz-open">${data.openCases.map(c => `<li><h3>${caseLink(c)}</h3><p><b>${day(c.date)}</b> ${esc(c.step)}${cite(data, c.sourceIds)}</p><p class="iz-muted">Стање: ${dot(c.status)} Издавача: ${c.publishers}, извора: ${c.sources}.</p></li>`).join('')}</ol></section>`;
  }

  // „петак 25. децембра" from the text of the window itself: written with the Belgrade offset, so the visitor's zone does not matter.
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const IN = ['у недељу', 'у понедељак', 'у уторак', 'у среду', 'у четвртак', 'у петак', 'у суботу'];
  const UNTIL = ['недеље', 'понедељка', 'уторка', 'среде', 'четвртка', 'петка', 'суботе'];
  function moment(iso, days) {
    const [, y, m, d, h, min] = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(iso);
    return `${days[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${+d}. ${MONTHS[m - 1]} у ${h}.${min}`;
  }
  const UNSURE_LINE = 'Тачно време сада не може да се провери, па ова страна приказује само податке о гласању. Освежите страну кад имате везу.';
  function line(ms) {
    const now = SILENCE.find((w, i) => ms >= windows[i].from && ms < windows[i].to), next = SILENCE.find((w, i) => ms < windows[i].from);
    if (now || !Number.isFinite(ms)) return `Траје изборна тишина, до ${moment((now || SILENCE.at(-1)).to, UNTIL)}. Ова страна сада приказује само податке о гласању. Остали делови враћају се после затварања бирачких места.`;
    const past = SILENCE.filter((w, i) => ms >= windows[i].to).at(-1);
    const after = past ? `Бирачка места су затворена ${moment(past.to, IN).replace(/^у \S+ /, '')} и изборна тишина је завршена. Резултате објављује Републичка изборна комисија.` : '';
    const before = next ? `Изборна тишина ${past ? 'пред други круг ' : ''}почиње ${moment(next.from, IN)} и траје до ${moment(next.to, UNTIL)}. Тада ова страна приказује само податке о гласању.` : '';
    return [after, before].filter(Boolean).join(' ');
  }

  /* One clock for every page that must respect the silence (this page and pitaj.html). */
  function serverClock(win) {
    const state = { offset: 0, slack: 1000, sure: false };
    const now = () => win.Date.now() + state.offset;
    // The Date header is cut to whole seconds and is a little old when it arrives: the silence starts early by that much, never late.
    const quiet = () => isSilent(now()) || isSilent(now() + state.slack);
    // The visitor's clock can be wrong. The server's own Date header corrects it when it can be read.
    async function sync() {
      try {
        const sent = win.Date.now();
        const r = await win.fetch('izbori-27.html', { method: 'HEAD', cache: 'no-store' });
        const server = Date.parse(r.headers.get('date') || '');
        if (Number.isFinite(server)) { state.offset = server - win.Date.now(); state.slack = 1000 + Math.max(0, win.Date.now() - sent); state.sure = true; }
      } catch { /* offline: keep what is known */ }
    }
    // Without the server's time the answer is „silent": show less, never more.
    const silent = async () => { if (!state.sure) await sync(); return !state.sure || quiet(); };
    return { now, quiet, sync, silent, state };
  }

  function start(win) {
    const doc = win.document;
    const box = doc.getElementById('iz-more');
    const status = doc.getElementById('iz-status');
    if (!box || !status) return null;
    let data = null, timer = 0, ready = null;
    const { now, quiet, sync, state } = serverClock(win);

    /* Results: only after the polls of the first round have closed, and never during a later silence. */
    const R = win.DOSIJE_IZBORI27_REZULTAT, place = doc.getElementById('iz-rezultat');
    const counted = () => state.sure && !quiet() && now() >= windows[0].to;
    let shown = '', result = null, extra = null, beat = 0;
    const clear = () => { if (place) { place.replaceChildren(); shown = ''; result = null; } };
    const json = async (name, o) => { const r = await win.fetch(name, o); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    async function results() {
      win.clearTimeout(beat);
      if (!R || !place) return;
      if (!counted()) return clear();
      let got = null, failed = false;
      try { got = await json(`${R.FILE}?m=${Math.floor(now() / 60000)}`, { cache: 'no-store' }); failed = R.check(got) !== ''; } catch { failed = true; }
      if (!counted()) return clear();                                            // a silence may have started meanwhile
      // A lost connection does not take away the numbers that were already checked.
      if (!(failed && result)) {
        const has = !failed && got.state !== 'empty', key = failed ? 'x' : JSON.stringify(got);
        if (key !== shown) {
          if (has && !extra) try { extra = (await json('official-registers.json')).elections.find(e => e.id === 'parlament-2026') || null; } catch { extra = null; }
          if (!counted()) return clear();
          shown = key; result = has ? got : null;
          place.innerHTML = has ? R.html(got, extra && extra.totals) : R.empty(failed ? null : got, failed);
          if (has && got.municipalities && got.municipalities.length) await byPlace(got);
        }
      }
      beat = win.setTimeout(results, result && result.state === 'final' ? 900000 : 120000);
    }
    let choice = { what: 0, order: 'ime', find: '' };
    async function byPlace(d) {
      const host = doc.getElementById('iz-opstine');
      if (!host) return;
      if (!win.DOSIJE_MUNICIPALITY_GEO) await new Promise(done => { const s = doc.createElement('script'); s.src = 'municipality-geo-data.js'; s.onload = s.onerror = done; doc.head.append(s); });
      if (!counted() || result !== d) return;
      const list = R.places(d, extra ? extra.municipalities : []), names = d.candidates.map(c => c.name), geo = win.DOSIJE_MUNICIPALITY_GEO;
      host.innerHTML = `<h3>По општинама</h3><div class="iz-izbor"><label>Прикажи <select id="iz-sta"><option value="0">Излазност</option>${names.map((n, i) => `<option value="${i + 1}">${esc(n)}</option>`).join('')}</select></label>
        <label>Поређај <select id="iz-red"><option value="ime">по азбуци</option><option value="broj">од највећег</option></select></label></div>
        <div class="iz-dvoje"><div id="iz-karta"></div><div id="iz-tabela" class="iz-klizi" tabindex="0" role="region" aria-label="Табела по општинама"></div></div>`;
      const what = doc.getElementById('iz-sta'), order = doc.getElementById('iz-red');
      what.value = String(choice.what); order.value = choice.order;
      const paint = () => {
        choice = { what: Number(what.value), order: order.value };
        doc.getElementById('iz-karta').innerHTML = R.map(list, choice.what, geo, names);
        doc.getElementById('iz-tabela').innerHTML = R.table(list, choice.what, choice.order === 'broj', names);
      };
      what.addEventListener('change', paint); order.addEventListener('change', paint);
      paint();
    }
    // The static page is written for the days before the vote.
    let intro = '';
    function heading() {
      const over = counted(), h = doc.getElementById('iz-naslov'), p = doc.getElementById('iz-uvod');
      if (p && !intro) intro = p.textContent;
      if (over) doc.title = 'Резултати гласања 27. децембра | Досије';
      if (h) h.textContent = over ? 'Резултати гласања 27. децембра' : 'Пред гласање 27. децембра';
      if (p) p.textContent = !over ? intro : 'Овде су само званични бројеви Републичке изборне комисије, са извором и временом. Испод су правила гласања и шта Досије има о кандидатима.';
    }

    async function draw() {
      win.clearTimeout(timer);
      // Without the server's time a wrong device clock would show the candidates during the silence: show less instead.
      if (!state.sure) {
        status.textContent = UNSURE_LINE;
        box.replaceChildren(); data = null; clear();
        timer = win.setTimeout(again, 60000);
        return;
      }
      status.textContent = line(quiet() && !isSilent(now()) ? now() + state.slack : now());
      heading();
      if (quiet()) { box.replaceChildren(); data = null; clear(); }
      else await results();                                                      // the numbers first, the rest of the page after them
      if (!quiet() && !data) {
        try {
          const r = await win.fetch(DATA);
          if (!r.ok) throw new Error(String(r.status));
          const got = await r.json();
          // The silence may have started while the data was on its way.
          if (!quiet()) { data = got; box.innerHTML = more(got); }
        } catch {
          box.innerHTML = '<p class="iz-notice">Остали делови стране нису учитани. Освежите страну.</p>';
        }
      }
      const next = nextChange(now());
      if (next !== null) timer = win.setTimeout(draw, Math.max(250, Math.min(next - now() - state.slack, 60000)));
    }
    const again = () => { ready = sync().then(draw); return ready; };
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) { if (quiet()) { box.replaceChildren(); clear(); } again(); } });
    win.addEventListener('pageshow', e => { if (e.persisted) { box.replaceChildren(); data = null; clear(); again(); } });
    again();
    return { settled: () => ready };
  }

  return { SILENCE, isSilent, nextChange, line, more, serverClock, start };
});
