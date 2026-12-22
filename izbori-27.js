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
  // If there is a second round, add its window here.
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

  const SILENT_LINE = 'Траје изборна тишина, до недеље 27. децембра у 20.00. Ова страна сада приказује само податке о гласању. Остали делови враћају се после затварања бирачких места.';
  const BEFORE_LINE = 'Изборна тишина почиње у петак 25. децембра у 00.00 и траје до недеље 27. децембра у 20.00. Тада ова страна приказује само податке о гласању.';
  const AFTER_LINE = 'Бирачка места су затворена 27. децембра у 20.00 и изборна тишина је завршена. Резултате објављује Републичка изборна комисија.';
  const UNSURE_LINE = 'Тачно време сада не може да се провери, па ова страна приказује само податке о гласању. Освежите страну кад имате везу.';
  const line = ms => isSilent(ms) ? SILENT_LINE : ms < windows[0].from ? BEFORE_LINE : AFTER_LINE;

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
    async function draw() {
      win.clearTimeout(timer);
      // Without the server's time a wrong device clock would show the candidates during the silence: show less instead.
      if (!state.sure) {
        status.textContent = UNSURE_LINE;
        box.replaceChildren(); data = null;
        timer = win.setTimeout(again, 60000);
        return;
      }
      status.textContent = quiet() ? SILENT_LINE : line(now());
      if (quiet()) { box.replaceChildren(); data = null; }
      else if (!data) {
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
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) { if (quiet()) box.replaceChildren(); again(); } });
    win.addEventListener('pageshow', e => { if (e.persisted) { box.replaceChildren(); data = null; again(); } });
    again();
    return { settled: () => ready };
  }

  return { SILENCE, isSilent, nextChange, line, more, serverClock, start };
});
