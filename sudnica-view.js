/* Судница: at which stage each case stands, since when nothing new is in our record, and how long the stages took.
   The stage and the steps are reviewed by hand (scripts/sudnica_*.tsv); the browser only counts days, filters and draws.
   Nothing leaves the browser: the picture for sharing is drawn here, on a canvas. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const DAY = 864e5, MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const OF = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  // The order of the board: the road from a report to a final ruling, then the ways out of it.
  const BOARD = ['prijava', 'predistraga', 'istraga', 'pre', 'optuznica', 'sudjenje', 'prvostepena', 'pravosnazno', 'bezpresude', 'drugi', 'nejasno', 'nema'];
  const ABOUT = { prijava: 'Поднета је пријава или орган нешто проверава.', predistraga: 'Тужилаштво прикупља податке пре истраге.', istraga: 'Запис каже да је истрага отворена.',
    pre: 'Има осумњичених или увиђаја, али запис не каже да ли је у току предистрага или истрага.', optuznica: 'Поднета је оптужница или оптужни предлог. Почетак суђења није забележен.',
    sudjenje: 'Суђење је почело, или је пресуда укинута и чека се нова.', prvostepena: 'Није коначна, или запис не каже да је правоснажна.', pravosnazno: 'Пресуда или споразум су коначни: осуда или ослобађање.',
    bezpresude: 'Одбачено, обустављено, застарело или окончано помиловањем.', drugi: 'Није кривични поступак: парница, управни или дисциплински поступак, арбитража, Европски суд.',
    nejasno: 'Има радњи органа, али се из записа не види фаза.', nema: 'У запису нема поступка пред тужилаштвом или судом. То не значи да га није било.' };
  const VIEWS = [['tabla', 'Све по фазама'], ['stoji', 'Најдуже без новог корака'], ['posle', 'Покренуло се после 25. октобра 2026.'], ['traje', 'Колико траје']];
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  const daysText = (n) => `${num(n)} ${plural(n, 'дан', 'дана', 'дана')}`;
  const casesText = (n) => `${n} ${plural(n, 'предмет', 'предмета', 'предмета')}`;
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function when(d, whole) {
    const [y, m, day] = d.split('-').map(Number);
    if (day) return whole ? `${day}. ${OF[m - 1]} ${y}.` : `${day}. ${m}. ${y}.`;
    return m ? `${MONTHS[m - 1]} ${y}.` : `${y}.`;
  }
  const utc = (iso) => Date.parse(`${iso}T00:00:00Z`);
  // A month or a year is read as its first day (low) or its last day (high).
  function edge(d, high) {
    const [y, m, day] = d.split('-').map(Number);
    if (day) return utc(d);
    return high ? Date.UTC(m ? y : y + 1, m || 0, 0) : Date.UTC(y, (m || 1) - 1, 1);
  }
  const today = (ms) => utc(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)));

  /* Days since the last recorded step of an open proceeding. „least": the exact day is not in the record, so at least that many passed. */
  function wait(proc, open, now) {
    if (!open.includes(proc.z) || !proc.k.length) return null;
    const steps = proc.k.filter((s) => s.v !== 'stanje'), list = steps.length ? steps : proc.k;
    const step = list.reduce((a, b) => (edge(b.d, true) >= edge(a.d, true) ? b : a));
    const n = Math.round((now - edge(step.d, true)) / DAY);
    return { n: Math.max(0, n), fresh: n < 0, least: step.d.length < 10 || step.w === 'o', step, news: !steps.length };
  }
  // The proceeding whose waiting stands for the case: the most advanced open one, and of those the one that moved last.
  function lead(c, data, now) {
    const order = Object.keys(data.stages);
    return c.p.map((p) => ({ p, w: wait(p, data.open, now) })).filter((x) => x.w)
      .sort((a, b) => order.indexOf(b.p.z) - order.indexOf(a.p.z) || a.w.n - b.w.n)[0] || null;
  }
  const lastStep = (c) => c.p.flatMap((p) => p.k).filter((s) => s.v !== 'stanje').sort((a, b) => edge(b.d, true) - edge(a.d, true))[0] || null;
  const movedAfter = (c, day) => c.p.some((p) => p.k.some((s) => s.v !== 'stanje' && edge(s.d, false) > utc(day)));
  function waitText(w) {
    if (!w) return '';
    if (w.fresh || w.n === 0) return `${w.news ? 'Последња вест је' : 'Нов корак је'} ${w.step.d.length < 10 ? 'из овог месеца' : 'од данас'}`;
    return `${w.least ? 'Најмање ' : ''}${daysText(w.n)}${w.news ? ' од последње вести' : ' без новог корака'}`;
  }

  const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj' };
  const fold = (s) => String(s || '').toLowerCase().replace(/[а-џčćšžđ]/g, (c) => LAT[c] || c);
  function text(c, data) {
    return fold([c.t, ...c.m, data.topics[c.g], ...c.p.flatMap((p) => [p.n, p.b, data.bodies[p.o], ...p.k.map((s) => s.t)])].join(' '));
  }
  function choose(data, f, now) {
    // a longer word is matched without its case ending: „надстрешница" also finds „надстрешнице"
    const words = fold(f.q).split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 5 ? w.replace(/(?:ima|ama|om|em|og|[aeiou])$/, '') : w));
    const rows = data.cases.filter((c) => (!f.faza || c.z === f.faza) && (!f.organ || c.p.some((p) => p.o === f.organ)) && (!f.mesto || c.m.includes(f.mesto)) && (!f.tema || c.g === f.tema)
      && (!words.length || (c._t = c._t || text(c, data)) && words.every((w) => c._t.includes(w))));
    if (f.prikaz === 'stoji') return rows.map((c) => ({ c, l: lead(c, data, now) })).filter((x) => x.l).sort((a, b) => b.l.w.n - a.l.w.n || a.c.i.localeCompare(b.c.i)).map((x) => x.c);
    if (f.prikaz === 'posle') return rows.filter((c) => movedAfter(c, data.change)).sort((a, b) => edge(lastStep(b).d, true) - edge(lastStep(a).d, true) || a.i.localeCompare(b.i));
    return rows;
  }
  function readAddress(search, data) {
    const q = new URLSearchParams(search), pick = (key, ok) => (ok(q.get(key)) ? q.get(key) : '');
    const has = (o) => (v) => v !== null && Object.prototype.hasOwnProperty.call(o, v);
    return { prikaz: pick('prikaz', (v) => VIEWS.some((x) => x[0] === v)) || 'tabla', faza: pick('faza', has(data.stages)), organ: pick('organ', has(data.bodies)),
      mesto: pick('mesto', (v) => data.cases.some((c) => c.m.includes(v))), tema: pick('tema', has(data.topics)), q: (q.get('q') || '').slice(0, 80), predmet: pick('predmet', (v) => data.cases.some((c) => c.i === v)) };
  }
  function writeAddress(f) {
    const q = new URLSearchParams();
    for (const k of ['prikaz', 'faza', 'organ', 'mesto', 'tema', 'q', 'predmet']) if (f[k] && !(k === 'prikaz' && f[k] === 'tabla')) q.set(k, f[k]);
    const s = q.toString();
    return `sudnica.html${s ? `?${s}` : ''}`;
  }
  /* A length in the units a reader thinks in. */
  function long(days, rough) {
    const about = rough ? 'око ' : '';
    if (days < 60) return `${about}${daysText(days)}`;
    const months = Math.round(days / 30.44);
    if (months < 24) return `${about}${months} ${plural(months, 'месец', 'месеца', 'месеци')}`;
    const y = Math.floor(months / 12), m = months % 12;
    return `${about}${y} ${plural(y, 'година', 'године', 'година')}${m ? ` и ${m} ${plural(m, 'месец', 'месеца', 'месеци')}` : ''}`;
  }
  function totals(data, now) {
    const leads = data.cases.map((c) => lead(c, data, now)).filter(Boolean);
    // A case may have a final proceeding alongside an open or unclear one.
    const open = data.cases.filter((c) => c.p.some((p) => data.open.includes(p.z)));
    return { all: data.cases.length, open: open.length, final: data.cases.filter((c) => c.z === 'pravosnazno').length,
      year: open.filter((c) => { const l = lead(c, data, now); return l && l.w.n > 365; }).length, leads: leads.length };
  }
  function overviewText(t) {
    return `У ${casesText(t.open)} бар један поступак је у запису разврстан као отворен или нејасан. У ${t.year} од њих за најдаље стигли такав поступак прошло је више од годину дана од последњег забележеног корака (или последње вести ако корак није наведен). У ${casesText(t.final)} бар један поступак је разврстан као правоснажан. Бројеви се могу преклапати; ово није потврда тренутног стања поступака.`;
  }
  /* The gaps between neighbouring steps, for the strip drawn to scale. */
  function gaps(proc, open, now) {
    const out = proc.k.map((s, i) => ({ s, days: i ? Math.max(0, Math.round((edge(s.d, false) - edge(proc.k[i - 1].d, false)) / DAY)) : 0, rough: s.d.length < 10 || i > 0 && proc.k[i - 1].d.length < 10 }));
    const w = wait(proc, open, now);
    return { rows: out, wait: w, most: Math.max(1, ...out.map((r) => r.days), w ? w.n : 0) };
  }

  function pictureText(c, data, now) {
    const l = lead(c, data, now), p = l ? l.p : c.p.find((x) => x.z === c.z) || c.p[0], s = l ? l.w.step : [...p.k].reverse().find((x) => x.v !== 'stanje') || p.k[p.k.length - 1];
    const wide = c.p.length > 1 ? c.p.filter((x) => x !== p).map((x) => `${x.n}: ${data.stages[x.z].toLowerCase()}`).join('. ') : '';
    return { title: c.t, stage: data.stages[p.z], name: p.n, days: l && !l.w.fresh && l.w.n ? num(l.w.n) : '', least: !!(l && l.w.least),
      unit: l ? `${plural(l.w.n, 'дан', 'дана', 'дана')} ${l.w.news ? 'од последње вести у нашем запису' : 'без новог корака у нашем запису'}` : '',
      step: s ? `${s.w === 'o' ? 'Објављено ' : ''}${s.d.length < 10 && s.w !== 'o' ? when(s.d)[0].toUpperCase() + when(s.d).slice(1) : when(s.d, true)} ${s.t}` : 'У запису нема корака са датумом.', other: wide,
      caution: p.z === 'pravosnazno' || p.z === 'drugi' ? '' : p.z === 'prvostepena' ? 'Првостепена пресуда није коначна.' : p.z === 'bezpresude' ? 'Окончање без пресуде није утврђивање кривице.' : 'Ко је пријављен, осумњичен или оптужен, није тиме и осуђен.',
      source: s ? `Извор: ${[...new Set(s.s.map((i) => data.sources[i][0]))].slice(0, 3).join(', ')}` : '', edition: l ? `Запис од ${when(data.edition, true)} Бројано до ${when(new Date(now).toISOString().slice(0, 10), true)}` : `Запис од ${when(data.edition, true)}` };
  }
  function wrap(ctx, value, width) {
    const out = [];
    for (const part of String(value).split('\n')) {
      let line = '';
      for (const word of part.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > width) { out.push(line); line = word; } else line = next;
      }
      out.push(line);
    }
    return out;
  }
  function draw(canvas, p, address, tr) {
    const W = 1080, H = 1350, M = 80, w = W - 2 * M;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const serif = 'Georgia, "Times New Roman", serif', sans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#0f2a2b'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f1c77f'; ctx.fillRect(0, 0, W, 14);
    ctx.textBaseline = 'top';
    const put = (lines, x, y, step) => { lines.forEach((l, i) => ctx.fillText(l, x, y + i * step)); return y + lines.length * step; };
    const fit = (value, font, from, to, room, ratio) => { for (let s = from; ; s -= 2) { ctx.font = font(s); const lines = wrap(ctx, value, w); if (lines.length * s * ratio <= room || s <= to) return { s, lines, step: s * ratio }; } };
    ctx.fillStyle = '#fff'; ctx.font = `900 46px ${serif}`; ctx.fillText(tr('Досије'), M, 56);
    ctx.font = `800 25px ${sans}`; ctx.fillStyle = '#f1c77f'; ctx.textAlign = 'right'; ctx.fillText(tr('СУДНИЦА'), W - M, 72); ctx.textAlign = 'left';
    // foot, from the bottom up; a long address is cut at its own signs, never inside a name
    ctx.font = `700 27px ${sans}`;
    const url = address.replace(/^https?:\/\//, '').replace(/([/?&=-])/g, '$1\u200b').split('\u200b').reduce((a, part) => { const l = a[a.length - 1]; if (ctx.measureText(l + part).width > w) a.push(part); else a[a.length - 1] = l + part; return a; }, ['']);
    ctx.font = `400 27px ${sans}`;
    const src = [...(p.source ? wrap(ctx, tr(p.source), w) : []), tr(p.edition)];
    let y = H - 60 - (url.length + src.length) * 38, bottom = y - 30;
    ctx.fillStyle = '#d6e2d2'; y = put(src, M, y, 38);
    ctx.fillStyle = '#f1c77f'; ctx.font = `700 27px ${sans}`; put(url, M, y, 38);
    ctx.fillStyle = '#54766b'; ctx.fillRect(M, bottom, w, 2);
    if (p.caution) {
      ctx.font = `700 30px ${sans}`;
      const lines = wrap(ctx, tr(p.caution), w - 60), h = lines.length * 40 + 34;
      bottom -= h + 24;
      ctx.fillStyle = '#1c4440'; ctx.fillRect(M, bottom, w, h); ctx.fillStyle = '#f1c77f'; ctx.fillRect(M, bottom, 8, h);
      put(lines, M + 34, bottom + 18, 40);
    }
    const title = fit(tr(p.title), (s) => `900 ${s}px ${serif}`, 60, 34, 210, 1.15);
    ctx.fillStyle = '#fff'; y = put(title.lines, M, 146, title.step) + 24;
    ctx.fillStyle = '#f1c77f'; ctx.font = `800 36px ${sans}`; y = put(wrap(ctx, tr(p.name ? `${p.name}: ${p.stage.toLowerCase()}` : p.stage), w), M, y, 46) + 14;
    if (p.days) {
      if (p.least) { ctx.fillStyle = '#d6e2d2'; ctx.font = `700 32px ${sans}`; y = put([tr('најмање')], M, y, 36); }
      ctx.fillStyle = '#e58d62'; ctx.font = `900 168px ${serif}`; ctx.fillText(p.days, M - 6, y); y += 176;
      ctx.fillStyle = '#eef1df'; ctx.font = `700 34px ${sans}`; y = put(wrap(ctx, tr(p.unit), w), M, y, 44) + 24;
    }
    const other = p.other ? `\n${p.other}.` : '', room = bottom - 26 - y;
    let value = tr(p.step + other), body = fit(value, (s) => `400 ${s}px ${serif}`, 44, 28, room, 1.34), cut = false;
    while (body.lines.length * body.step > room && /[.!?][\s\n]+\S/.test(value)) {
      value = value.includes('\n') ? value.slice(0, value.lastIndexOf('\n')) : value.replace(/^([\s\S]*[.!?])\s[\s\S]*$/, '$1');
      body = fit(value, (s) => `400 ${s}px ${serif}`, 44, 28, room, 1.34); cut = true;
    }
    ctx.font = `400 ${body.s}px ${serif}`; ctx.fillStyle = '#eef1df'; put(body.lines, M, y, body.step);
    return { overflow: body.lines.length * body.step > room, cut, size: body.s };
  }

  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), tr = (s) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(s) : s);
    let data, f, now = today(Date.now()), opened = false, more = new Set();
    const sources = (s) => `<span class="sd-src">Извор: ${s.s.map((i) => { const [name, day, url] = data.sources[i]; return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}${day ? `, ${esc(when(day))}` : ''}</a>`; }).join(' ')}</span>`;
    const stamp = (s) => `<time${s.d.length === 10 ? ` datetime="${s.d}"` : ''}>${esc(when(s.d))}</time>`;

    // The card cites the selected step only, in its existing source order.
    const additionalStepSources = (s) => {
      const seen = new Set([s.s[0]]);
      return s.s.slice(1).map(id => {
        if (seen.has(id) || !Object.hasOwn(data.sources, id)) return '';
        seen.add(id);
        const row = data.sources[id];
        if (!Array.isArray(row) || row.length !== 3 || typeof row[0] !== 'string' || typeof row[2] !== 'string' ||
            !/^https:\/\/[^\s"'<>\\]+$/.test(row[2])) return '';
        try {
          const url = new URL(row[2]);
          if (url.protocol !== 'https:' || url.username || url.password) return '';
        } catch (_) { return ''; }
        return ` · <a href="${esc(row[2])}" target="_blank" rel="noopener noreferrer">${esc(row[0])}</a>`;
      }).join('');
    };

    function card(c) {
      const l = lead(c, data, now), p = l ? l.p : c.p.find((x) => x.z === c.z), s = l ? l.w.step : lastStep(c);
      const rest = c.p.filter((x) => x !== p);
      return `<li class="sd-card z-${c.z}"><h3><button type="button" data-predmet="${esc(c.i)}">${esc(c.t)}</button></h3>
        <p class="sd-state"><span class="sd-tag z-${p.z}">${esc(data.stages[p.z])}</span>${p.n ? ` ${esc(p.n)}` : ''}</p>
        ${l ? `<p class="sd-wait">${esc(waitText(l.w))}</p>` : ''}
        ${s ? `<p class="sd-last">${stamp(s)} ${esc(data.kinds[s.v])}${s.w === 'o' ? ' (дан објаве)' : ''}. <a href="${esc(data.sources[s.s[0]][2])}" target="_blank" rel="noopener noreferrer">${esc(data.sources[s.s[0]][0])}</a>${additionalStepSources(s)}</p>` : ''}
        ${rest.length ? `<p class="sd-other">${rest.map((x) => `${esc(x.n || 'Други поступак')}: ${esc(data.stages[x.z].toLowerCase())}`).join('. ')}.</p>` : ''}</li>`;
    }
    const list = (key, rows, first) => {
      const all = more.has(key), shown = all ? rows : rows.slice(0, first);
      return `<ol class="sd-cards">${shown.map(card).join('')}</ol>${rows.length > shown.length ? `<button type="button" class="sd-soft" data-jos="${key}">Прикажи још ${rows.length - shown.length}</button>` : ''}`;
    };
    function board(rows) {
      return BOARD.map((z) => {
        const mine = rows.filter((c) => c.z === z);
        if (!mine.length) return '';
        mine.sort((a, b) => { const x = lead(a, data, now), y = lead(b, data, now); return (y ? y.w.n : -1) - (x ? x.w.n : -1) || (lastStep(b) && lastStep(a) ? edge(lastStep(b).d, true) - edge(lastStep(a).d, true) : 0) || a.i.localeCompare(b.i); });
        const head = `<h2 id="f-${z}">${esc(data.stages[z])} <span class="sd-count">${mine.length}</span></h2><p class="sd-muted">${esc(ABOUT[z])}</p>`;
        if (z === 'nema') return `<section class="sd-stage" aria-labelledby="f-nema">${head}<details${f.faza === 'nema' || f.q ? ' open' : ''}><summary>Списак</summary><ul class="sd-plain">${mine.map((c) => `<li><button type="button" class="sd-link" data-predmet="${esc(c.i)}">${esc(c.t)}</button></li>`).join('')}</ul></details></section>`;
        return `<section class="sd-stage" aria-labelledby="f-${z}">${head}${list(z, mine, f.faza ? 60 : 6)}</section>`;
      }).join('');
    }
    function lengths() {
      const title = (i) => data.cases.find((c) => c.i === i).t;
      return `<p class="sd-muted">Рачунају се само кривични поступци у Досијеу у којима су забележена оба датума. Поступци који још чекају следећи корак нису у броју, па стварно чекање може да буде дуже. Ово нису подаци о свим поступцима у Србији. Средња вредност (половина је трајала краће, половина дуже) стоји само где има бар ${data.min} случајева. Где је познат само месец, рачуната је његова средина.</p>
        ${data.spans.filter((s) => s.n).map((s) => {
    const most = Math.max(...s.r.map((r) => r.d), 1);
    return `<section class="sd-span" aria-labelledby="t-${s.k}"><h2 id="t-${s.k}">${esc(s.h)}</h2><p class="sd-muted">${esc(s.t)}</p>
          <p class="sd-big">${s.m === undefined ? `<b>${s.n}</b> ${plural(s.n, 'случај', 'случаја', 'случајева')}, премало за средњу вредност` : `<b>${esc(long(s.m, s.r.some((r) => r.p)))}</b> је средња вредност, из ${s.n} ${plural(s.n, 'случаја', 'случаја', 'случајева')}`}</p>
          <p>${s.n > 1 ? `Најкраће ${esc(long(s.r[0].d, s.r[0].p))}, најдуже ${esc(long(s.r[s.n - 1].d, s.r[s.n - 1].p))}.` : ''}</p>
          <details${s.n < data.min ? ' open' : ''}><summary>Који су то предмети (${s.n})</summary><ol class="sd-bars">${s.r.map((r) => `<li><button type="button" class="sd-link" data-predmet="${esc(r.i)}">${esc(title(r.i))}${r.n ? `, ${esc(r.n)}` : ''}</button><span class="sd-barline"><i style="width:${Math.max(1, Math.round(r.d / most * 100))}%"></i></span><span>${esc(long(r.d, r.p))}: ${esc(when(r.a))} до ${esc(when(r.b))} (${esc(data.kinds[r.v])})</span></li>`).join('')}</ol></details></section>`;
  }).join('')}`;
    }
    function strip(p) {
      const g = gaps(p, data.open, now), a = p.k.length ? edge(p.k[0].d, false) : 0, z = g.wait ? now : p.k.length ? edge(p.k[p.k.length - 1].d, false) : 0;
      const at = (t) => (z > a ? (Math.min(t, z) - a) / (z - a) * 100 : 0);
      const line = z > a ? `<div class="sd-scale" aria-hidden="true"><i class="run" style="width:${at(edge(p.k[p.k.length - 1].d, false))}%"></i>${p.k.map((s) => `<i class="dot${s.v === 'stanje' ? ' news' : ''}" style="left:${at(edge(s.d, false))}%"></i>`).join('')}</div><p class="sd-ends" aria-hidden="true"><span>${esc(when(p.k[0].d))}</span><span>${g.wait ? 'данас' : esc(when(p.k[p.k.length - 1].d))}</span></p>` : '';
      const gap = (days, rough, label) => `<li class="sd-gap"><i style="width:${Math.max(1, Math.round(days / g.most * 100))}%"></i><span>${esc(label || long(days, rough))}</span></li>`;
      return `${line}<ol class="sd-steps">${g.rows.map((r, i) => `${i && r.days ? gap(r.days, r.rough) : ''}<li class="${r.s.v === 'stanje' ? 'news' : ''}"><p>${stamp(r.s)} <span class="sd-tag">${esc(data.kinds[r.s.v])}</span>${r.s.w === 'o' ? ' <span class="sd-src">дан објаве</span>' : ''}</p><p>${esc(r.s.t)}</p>${sources(r.s)}</li>`).join('')}${g.wait ? `<li class="sd-gap now"><i style="width:${Math.max(1, Math.round(g.wait.n / g.most * 100))}%"></i><span>${esc(waitText(g.wait))} у нашем запису</span></li>` : ''}</ol>`;
    }
    function detail(c) {
      const far = c.p.length > 1 ? `<p class="sd-muted">Предмет има ${c.p.length} ${plural(c.p.length, 'поступак', 'поступка', 'поступака')} који нису у истој фази или се воде одвојено. На табли стоји онај који је најдаље стигао.</p>` : '';
      const next = c.r ? `<p class="sd-next"><b>${utc(c.r[0]) >= now ? 'Најављено' : 'Било је најављено'} за ${esc(when(c.r[0], true))}:</b> ${esc(c.r[1])}${utc(c.r[0]) < now ? ' Исход још није у запису.' : ''}</p>` : '';
      return `<div class="sd-head"><h2 id="sd-predmet-naslov" tabindex="-1">${esc(c.t)}</h2><button type="button" data-zatvori aria-label="Затвори">Затвори</button></div>
        ${far}${c.p.map((p) => `<section><p class="sd-state"><span class="sd-tag z-${p.z}">${esc(data.stages[p.z])}</span>${p.n ? ` <b>${esc(p.n)}</b>` : ''}${p.o ? ` · ${esc(data.bodies[p.o])}` : ''}</p>${p.b ? `<p>${esc(p.b)}</p>` : ''}${p.k.length ? strip(p) : `<p class="sd-muted">${p.z === 'nema' ? esc(ABOUT.nema) : 'У запису нема корака са датумом.'}</p>`}</section>`).join('')}${next}
        <div class="sd-tools"><button type="button" data-slika>Подели слику</button><button type="button" class="sd-soft" data-kopiraj>Копирај везу</button>
        <a href="index.html#/slucaj/${encodeURIComponent(c.i)}">Цео предмет</a><a href="prica.html?predmet=${encodeURIComponent(c.i)}">Прочитај за два минута</a><a href="trazi.html?predmet=${encodeURIComponent(c.i)}">Затражи документ</a></div><p class="sd-muted" role="status"></p>`;
    }
    async function copy(value, note) {
      try { await win.navigator.clipboard.writeText(value); note.textContent = tr('Веза је копирана.'); } catch { note.textContent = value; }
    }
    const full = (address) => new win.URL(address, win.location.href).href;
    const caseLink = (id) => full(writeAddress({ predmet: id }));

    function picture(c) {
      const dialog = $('sd-slika'), p = pictureText(c, data, now), link = caseLink(c.i);
      dialog.innerHTML = `<h2 id="sd-slika-naslov">Слика за дељење</h2><canvas role="img" aria-label="${esc([p.title, p.stage, p.days && `${p.least ? 'најмање ' : ''}${p.days} ${p.unit}`, p.step, p.caution].filter(Boolean).join('. '))}"></canvas>
        <div class="sd-tools"><button type="button" data-pic="send" hidden>Подели</button><button type="button" data-pic="save">Преузми слику</button><button type="button" class="sd-soft" data-pic="link">Копирај везу</button><button type="button" class="sd-soft" data-pic="close">Затвори</button></div><p class="sd-muted" role="status"></p>`;
      const canvas = dialog.querySelector('canvas'), note = dialog.querySelector('[role="status"]');
      draw(canvas, p, link, tr);
      let file = null;
      canvas.toBlob((blob) => {
        if (!blob) return;
        file = new win.File([blob], `sudnica-${c.i}.png`, { type: 'image/png' });
        try { dialog.querySelector('[data-pic="send"]').hidden = !win.navigator.canShare?.({ files: [file] }); } catch { /* download stays */ }
      }, 'image/png');
      dialog.onclick = async (e) => {
        const what = e.target.closest('[data-pic]')?.dataset.pic;
        if (what === 'close' || e.target === dialog) dialog.close();
        else if (what === 'link') copy(link, note);
        else if (what === 'save' && file) {
          const a = doc.createElement('a'); a.href = win.URL.createObjectURL(file); a.download = file.name; a.click();
          win.setTimeout(() => win.URL.revokeObjectURL(a.href), 5000); note.textContent = tr('Слика је преузета.');
        } else if (what === 'send' && file) {
          try { await win.navigator.share({ files: [file], title: tr(p.title), text: `${tr(p.title)} ${link}` }); } catch (err) { if (err.name !== 'AbortError') note.textContent = tr('Дељење није успело. Преузми слику.'); }
        }
      };
      dialog.showModal();
    }

    function show(push) {
      now = today(Date.now());
      const rows = choose(data, f, now), any = f.faza || f.organ || f.mesto || f.tema || f.q;
      win.history[push ? 'pushState' : 'replaceState'](null, '', writeAddress(f));
      for (const b of $('sd-prikaz').children) b.setAttribute('aria-pressed', String(b.dataset.prikaz === f.prikaz));
      const base = choose(data, { ...f, faza: '' }, now), biggest = Math.max(1, ...BOARD.filter((z) => z !== 'nema').map((z) => base.filter((c) => c.z === z).length));
      $('sd-staza').hidden = $('sd-forma').hidden = f.prikaz === 'traje';
      for (const b of $('sd-staza').children) {
        const n = base.filter((c) => c.z === b.dataset.faza).length;
        b.querySelector('b').textContent = n; b.querySelector('i').style.width = `${Math.min(100, Math.round(n / biggest * 100))}%`;
        b.setAttribute('aria-pressed', String(b.dataset.faza === f.faza)); b.disabled = !n && b.dataset.faza !== f.faza;
      }
      $('sd-organ').value = f.organ; $('sd-mesto').value = f.mesto; $('sd-tema').value = f.tema;
      if ($('sd-q').value !== f.q) $('sd-q').value = f.q;
      $('sd-ponisti').disabled = !any;
      const label = f.prikaz === 'traje' ? 'Трајање по корацима' : rows.length ? `${casesText(rows.length)}${f.prikaz === 'stoji' ? ', од најдужег чекања' : f.prikaz === 'posle' ? ' са кораком после избора 25. октобра 2026, од најновијег' : ''}` : 'Нема предмета за овај избор.';
      $('sd-poruka').textContent = label;
      $('sd-tabla').innerHTML = f.prikaz === 'traje' ? lengths() : f.prikaz === 'tabla' ? board(rows) : rows.length ? list(f.prikaz, rows, 24) : '';
      const c = f.predmet && data.cases.find((x) => x.i === f.predmet), dialog = $('sd-predmet');
      if (c) { dialog.innerHTML = detail(c); if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; $('sd-predmet-naslov').focus(); } else if (dialog.open) dialog.close();
    }
    function openCase(id) { f = { ...f, predmet: id }; opened = true; show(true); }
    // The case has its own address: „back" closes it, and closing it goes back when it was opened here.
    function closeCase() { if (!f.predmet) return; if (opened) { opened = false; win.history.back(); } else { f = { ...f, predmet: '' }; show(false); } }

    function ready(value) {
      data = value; f = readAddress(win.location.search, data);
      const t = totals(data, now);
      $('sd-zbir').innerHTML = overviewText(t);
      $('sd-prikaz').innerHTML = VIEWS.map(([k, n]) => `<button type="button" data-prikaz="${k}">${n}</button>`).join('');
      $('sd-staza').innerHTML = BOARD.map((z) => `<button type="button" data-faza="${z}" class="z-${z}"><b></b><span>${esc(data.stages[z])}</span><em><i></i></em></button>`).join('');
      const options = (first, pairs) => `<option value="">${first}</option>${pairs.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join('')}`;
      const used = new Set(data.cases.flatMap((c) => c.p.map((p) => p.o)));
      $('sd-organ').innerHTML = options('Сви органи', Object.entries(data.bodies).filter(([k]) => used.has(k)));
      $('sd-mesto').innerHTML = options('Сва места', [...new Set(data.cases.flatMap((c) => c.m))].sort((a, b) => a.localeCompare(b, 'sr')).map((m) => [m, m]));
      $('sd-tema').innerHTML = options('Све теме', Object.entries(data.topics));
      $('sd-pravila').innerHTML = `<h2>Како је рађено</h2><ul><li>Фазу сваког поступка смо прочитали из записа предмета. Кад је запис не каже јасно, пише „Није јасно из записа".</li><li>Предмет са више поступака стоји код оног који је најдаље стигао. Остали су на картици.</li><li>„Најмање" значи да дан последњег корака није познат: зна се само месец, година или дан објаве.</li><li>Вест да поступак и даље траје није нов корак и не прекида бројање.</li><li>Орган у филтеру је онај код ког је поступак по запису. То не значи да је он крив за трајање.</li><li>Рокове застарелости не рачунамо.</li>${data.held ? '<li>Предмети у вези са кандидатима и председничким изборима нису овде до краја изборне тишине.</li>' : ''}</ul><p class="sd-muted">Запис је од ${esc(when(data.edition, true))} Дани се рачунају до данас.</p>`;
      $('sd-prikaz').onclick = (e) => { const b = e.target.closest('[data-prikaz]'); if (b) { f = { ...f, prikaz: b.dataset.prikaz }; show(true); } };
      $('sd-staza').onclick = (e) => { const b = e.target.closest('[data-faza]'); if (b) { f = { ...f, faza: f.faza === b.dataset.faza ? '' : b.dataset.faza }; show(true); } };
      for (const k of ['organ', 'mesto', 'tema']) $(`sd-${k}`).onchange = (e) => { f = { ...f, [k]: e.target.value }; show(true); };
      let timer; $('sd-q').oninput = (e) => { win.clearTimeout(timer); timer = win.setTimeout(() => { f = { ...f, q: e.target.value.trim() }; show(false); }, 160); };
      $('sd-forma').onsubmit = (e) => { e.preventDefault(); win.clearTimeout(timer); const q = $('sd-q').value.trim(); if (q !== f.q) { f = { ...f, q }; show(false); } $('sd-spisak').focus(); };
      $('sd-ponisti').onclick = () => { f = { ...f, faza: '', organ: '', mesto: '', tema: '', q: '' }; show(true); };
      $('sd-veza').onclick = () => copy(full(writeAddress({ ...f, predmet: '' })), $('sd-poruka'));
      $('sd-tabla').onclick = (e) => {
        const c = e.target.closest('[data-predmet]'), j = e.target.closest('[data-jos]');
        if (c) openCase(c.dataset.predmet);
        else if (j) { const n = j.previousElementSibling.children.length; const at = j.closest('.sd-stage')?.querySelector('h2')?.id; more.add(j.dataset.jos); show(false); (at ? $(at).closest('.sd-stage') : $('sd-tabla')).querySelectorAll('.sd-card button')[n]?.focus(); }
      };
      const dialog = $('sd-predmet');
      dialog.onclick = (e) => {
        if (e.target === dialog || e.target.closest('[data-zatvori]')) closeCase();
        else if (e.target.closest('[data-slika]')) picture(data.cases.find((c) => c.i === f.predmet));
        else if (e.target.closest('[data-kopiraj]')) copy(caseLink(f.predmet), dialog.querySelector('[role="status"]'));
      };
      dialog.oncancel = (e) => { if (e.target === dialog) { e.preventDefault(); closeCase(); } };
      win.addEventListener('popstate', () => { const was = f.predmet; opened = false; f = readAddress(win.location.search, data); show(false); if (was && !f.predmet) doc.querySelector(`#sd-tabla [data-predmet="${was}"]`)?.focus(); });
      show(false);
    }
    win.fetch('sudnica-data/osnova.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(ready)
      .catch(() => { $('sd-poruka').textContent = tr('Подаци нису учитани. Освежи страницу.'); });
  }
  return { start, wait, lead, choose, readAddress, writeAddress, long, when, edge, today, totals, overviewText, gaps, movedAfter, pictureText, waitText, fold, BOARD, ABOUT, VIEWS };
});
