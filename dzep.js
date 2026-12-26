/* Досије у џепу: reads three files made with the edition (dzep-data/) and draws them. Works with no internet after the
   first visit (dzep-sw.js). What the reader follows, has read and has answered stays in this browser. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function (root) {
  'use strict';
  if (!root.DOSIJE_FOLLOW && typeof require === 'function') require('./follow-feed.js');
  const FOLLOW = root.DOSIJE_FOLLOW;
  const KEY = 'dosije.dzep.v1', DESK = 'dosije.workspace.v1';      // the second one is the reader's desk on the main site
  const ID = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,199}$/, PLACE = /^[А-ШЂЈЉЊЋЏа-шђјљњћџ .-]{2,40}$/;
  const MONTHS = 'јануара фебруара марта априла маја јуна јула августа септембра октобра новембра децембра'.split(' ');
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = (iso) => { const p = String(iso || '').slice(0, 10).split('-'); return !p[0] ? '' : p[2] ? `${+p[2]}. ${+p[1]}. ${p[0]}.` : p[1] ? `${+p[1]}. ${p[0]}.` : `${p[0]}.`; };
  const longDay = (iso) => { const p = iso.split('-'); return `${+p[2]}. ${MONTHS[p[1] - 1]} ${p[0]}.`; };
  const plural = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many}`;
  const link = (u) => (/^https:\/\//.test(u || '') ? u : '');
  const belgradeDay = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  };
  const dayNumber = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5);
  const dayBefore = (iso) => new Date(Date.parse(`${iso}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

  /* --- questions of the day: the same five for everyone on one day in Belgrade --- */
  const SLOTS = [['dan'], ['god', 'dok'], ['org', 'nad', 'rok'], ['izn', 'kon'], ['fun']];
  const BLOCK = 21;                                                             // no question twice within three weeks of one block
  const mix = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
  const subject = (q) => (/^(?:dan|fun)\./.test(q.i) ? q.i.split('.')[2] : q.i);
  function questionsOfDay(all, iso) {
    const n = dayNumber(iso), from = n - (n % BLOCK), used = new Set();
    let today = [];
    for (let d = from; d <= n; d += 1) {
      const about = new Set();
      today = [];
      for (const kinds of SLOTS) {
        // The smallest hash wins, so one new question in an edition changes few days.
        const kind = kinds[mix(`${d}|${kinds}`) % kinds.length];
        let best = null, low = Infinity;
        for (const strict of [true, false]) {
          for (const q of all) {
            if (q.k !== kind || used.has(q.i) || (strict && about.has(subject(q)))) continue;
            const h = mix(`${d}|${q.i}`);
            if (h < low) { low = h; best = q; }
          }
          if (best) break;
        }
        if (!best) best = all[mix(`${d}|${kind}`) % all.length];
        used.add(best.i); about.add(subject(best)); today.push(best);
      }
    }
    return today;
  }
  const done = (entry) => Boolean(entry && entry.o.length === entry.i.length && entry.i.length);
  function streak(quiz, iso) {
    let n = 0, d = done(quiz[iso]) ? iso : dayBefore(iso);
    while (done(quiz[d])) { n += 1; d = dayBefore(d); }
    return n;
  }
  function totals(quiz) {
    const days = Object.values(quiz).filter(done);
    return { days: days.length, right: days.reduce((n, e) => n + e.d.filter(Boolean).length, 0), all: days.reduce((n, e) => n + e.d.length, 0) };
  }
  function resultText(entry, iso, address) {
    return `Досије, пет питања дана, ${day(iso)}\n${entry.d.map((x) => (x ? '■' : '□')).join(' ')}  ${entry.d.filter(Boolean).length} од ${entry.d.length}\n${address}`;
  }

  /* --- following --- */
  const emptyState = () => ({ v: 1, videno: {}, novo: {}, mesta: [], kviz: {}, citano: [], izdanje: '' });
  function readState(raw) {
    let s; try { s = JSON.parse(raw); } catch { s = null; }
    const out = emptyState();
    if (!s || s.v !== 1) return out;
    const map = (v, ok) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, x]) => ok(k, x)));
    out.videno = map(s.videno, (k, x) => x && typeof x.seenAt === 'string' && Array.isArray(x.keys));
    out.novo = map(s.novo, (k, x) => Array.isArray(x) && x.every((y) => /^[0-9a-f]{8}$/.test(y)));
    out.mesta = (Array.isArray(s.mesta) ? s.mesta : []).filter((x) => typeof x === 'string' && PLACE.test(x));
    out.kviz = map(s.kviz, (k, x) => /^\d{4}-\d\d-\d\d$/.test(k) && x && [x.i, x.o, x.d].every(Array.isArray));
    out.citano = (Array.isArray(s.citano) ? s.citano : []).filter((x) => ID.test(x));
    out.izdanje = typeof s.izdanje === 'string' ? s.izdanje : '';
    return out;
  }
  // Only `saved` and `follow` of the desk change; a desk this page cannot read is left alone.
  function readDesk(raw) {
    if (raw === null) return { version: 1, saved: [], drafts: [], script: 'cyr', follow: {} };
    try { const d = JSON.parse(raw); return d && d.version === 1 && Array.isArray(d.saved) && Array.isArray(d.drafts) ? d : null; } catch { return null; }
  }
  /* What one followed thing holds: rows of a case or an actor, or of all cases of a place. */
  function rowsOf(data, id) {
    if (id.startsWith('m:')) {
      const cases = data.mesta[id.slice(2)];
      if (!cases) return null;
      const c = cases.flatMap((n) => (data.stavke[data.redom[n]]?.c || []).map((r) => [...r.slice(0, 7), data.redom[n]]));
      return { n: c.length, c: c.sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0)) };
    }
    return data.stavke[id] || null;
  }
  /* Compares this edition with the one seen last. New rows wait in `novo` until the reader says they are read. */
  function compare(state, data, ids, now) {
    for (const id of Object.keys(state.videno)) if (!ids.includes(id)) { delete state.videno[id]; delete state.novo[id]; }
    for (const id of ids) {
      const item = rowsOf(data, id);
      if (!item) continue;
      const before = state.videno[id];
      if (before) {
        const fresh = FOLLOW.unseen(item, before).map((r) => r[0]), here = new Set(item.c.map((r) => r[0]));
        const rows = [...new Set([...(state.novo[id] || []), ...fresh])].filter((k) => here.has(k));
        if (rows.length) state.novo[id] = rows; else delete state.novo[id];
      }
      state.videno[id] = FOLLOW.seenEntry(item, now, '', before ? before.keys.slice(0, 400) : []);
    }
    state.izdanje = data.e;
    return news(state, data, ids);
  }
  function news(state, data, ids) {
    const seen = new Set(), out = [];
    for (const id of ids) {
      const item = rowsOf(data, id), keys = new Set(state.novo[id] || []);
      const rows = item ? item.c.filter((r) => keys.has(r[0])) : [];
      rows.forEach((r) => seen.add(r[0]));
      if (rows.length) out.push({ id, rows });
    }
    return { items: out, count: seen.size };
  }
  function nameOf(data, stories, id) {
    if (id.startsWith('m:')) return id.slice(2);
    return stories.get(id)?.t || data.ko[id]?.[0] || '';
  }
  const listLink = (ids) => `#prati=${ids.map((x) => (x.startsWith('m:') ? `m:${encodeURIComponent(x.slice(2))}` : x)).join(',')}`;
  const cleanIds = (list) => [...new Set((Array.isArray(list) ? list : []).filter((x) => typeof x === 'string' && (x.startsWith('m:') ? PLACE.test(x.slice(2)) : ID.test(x))))].slice(0, 500);
  function readLink(hash) {
    const m = /^#prati=(.+)$/.exec(hash);
    if (!m) return null;
    return cleanIds(m[1].split(',').map((x) => { try { return decodeURIComponent(x); } catch { return ''; } }));
  }
  // Accepts a list saved here and a copy of the desk from the main site.
  function readFile(text) {
    const v = JSON.parse(text);
    if (v && v.dosijeDzep === 1) return cleanIds(v.prati);
    if (v && v.version === 1 && Array.isArray(v.saved)) return cleanIds(v.saved);
    throw new Error('unknown file');
  }

  /* --- stories --- */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function storyOfDay(list, full, iso) {                                       // the same rule as prica-view.js
    const pool = list.filter((c) => c.k >= full).map((c) => c.i).sort();
    if (!pool.length) return null;
    let step = Math.max(1, Math.round(pool.length * 0.382));
    while (gcd(step, pool.length) !== 1) step += 1;
    return pool[(dayNumber(iso) * step) % pool.length];
  }
  const fold = (text, latin) => latin(String(text)).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function matches(text, query, latin) {
    const words = fold(query, latin).split(/[^a-z0-9]+/).filter(Boolean), hay = ` ${fold(text, latin).replace(/[^a-z0-9]+/g, ' ')}`;
    return words.length > 0 && words.every((w) => hay.includes(` ${w}`) || (w.length > 5 && hay.includes(` ${w.slice(0, -2)}`)));
  }
  // Actor routes are already authored by Priča; the same-edition pocket roster independently supplies their type.
  function actorRoster(price, changes) {
    return typeof price?.v === 'string' && price.v.length === 16 && /^[a-f0-9]{16}$/.test(price.v) && price.v === changes?.v
      && typeof price.e === 'string' && price.e.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(price.e) && price.e === changes.e
      && changes.ko && typeof changes.ko === 'object' && !Array.isArray(changes.ko) ? changes.ko : null;
  }
  function participantName(row, actors) {
    const name = esc(row.i);
    if (!actors || typeof row.a !== 'string' || row.a.trim() !== row.a) return name;
    const parts = row.a.split('/');
    if (parts.length !== 2 || !['osoba', 'subjekt'].includes(parts[0]) || !ID.test(parts[1]) || !Object.hasOwn(actors, parts[1])) return name;
    const actor = actors[parts[1]];
    if (!Array.isArray(actor) || actor.length !== 2 || typeof actor[0] !== 'string' || !actor[0] || actor[1] !== (parts[0] === 'osoba' ? 'o' : 's')) return name;
    return `<a class="dz-actor-link" href="index.html#/${esc(row.a)}" aria-label="${name} — Отвори профил (потребан интернет)">${name}</a>`;
  }
  function rowHTML(card, r, actors) {
    if (card.k === 'ko') return `<li><b>${participantName(r, actors)}</b><span>${esc(r.t)}</span>${r.f ? `<small class="dz-soft">Функција ${esc(r.f[0].replace(/\.$/, ''))}: ${esc(r.f[1])}.</small>` : ''}</li>`;
    if (card.k === 'novac') return `<li><b class="dz-sum">${esc(r.a)}</b><b>${esc(r.v[0].toUpperCase() + r.v.slice(1))}${r.d ? ` · ${esc(r.d)}` : ''}</b>${r.t ? `<p>${esc(r.t)}</p>` : ''}</li>`;
    return `<li>${r.d ? `<time>${esc(r.d)}</time>` : ''}${r.i ? `<b>${esc(r.i)}</b>` : ''}<p>${esc(r.t)}</p></li>`;
  }
  function sourceHTML(story, ids, open) {
    const rows = [...new Set(ids)].map((i) => story.z[i]).filter((z) => z && link(z[3]));
    return rows.length ? `<details class="dz-src"${open ? ' open' : ''}><summary>Извори (${rows.length})</summary><ul>${rows.map(([who, title, when, url]) => `<li><a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(title || who)}</a> <span>${esc(who)}${when ? `, ${day(when)}` : ''}</span></li>`).join('')}</ul></details>` : '';
  }
  function cardHTML(story, own, card, n, actors) {
    const not = card.k === 'ne-znamo';
    return `<article class="dz-page" data-n="${n}" tabindex="-1" aria-labelledby="dz-h${n}"><div class="dz-in"><p class="dz-tag${not ? ' dz-not' : ''}">${not ? 'Шта не знамо' : 'Шта пише у запису'}</p>
      ${n ? `<h2 id="dz-h${n}">${esc(not ? story.t : card.h)}</h2>` : `<h1 id="dz-h0">${esc(story.t)}</h1><p class="dz-soft">${esc([story.m.join(', '), story.y].filter(Boolean).join(' · '))}</p>`}
      ${(card.w || []).map((t) => `<p><b>${esc(t)}</b></p>`).join('')}${card.r.length ? `<ul class="dz-rows">${card.r.map((r) => rowHTML(card, r, actors)).join('')}</ul>` : ''}
      ${card.v > 0 ? `<p class="dz-soft">И још ${card.v} на страни предмета.</p>` : ''}${card.o ? `<p class="dz-care">${esc(own[card.o])}</p>` : ''}${sourceHTML(story, card.s)}</div></article>`;
  }

  /* --- result picture --- */
  function drawResult(canvas, entry, iso, address, tr, run) {
    const W = 1080, H = 1080, ctx = canvas.getContext('2d'), serif = 'Georgia, "Times New Roman", serif', sans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    canvas.width = W; canvas.height = H;
    ctx.fillStyle = '#0f2a2b'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#f1c77f'; ctx.fillRect(0, 0, W, 16);
    ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; ctx.font = `900 60px ${serif}`; ctx.fillText(tr('Досије'), 80, 80);
    ctx.fillStyle = '#f1c77f'; ctx.font = `800 40px ${sans}`; ctx.fillText(tr('Пет питања дана'), 80, 190);
    ctx.fillStyle = '#d6e2d2'; ctx.font = `400 38px ${sans}`; ctx.fillText(tr(longDay(iso)), 80, 245);
    ctx.fillStyle = '#fff'; ctx.font = `900 230px ${serif}`; ctx.fillText(`${entry.d.filter(Boolean).length}/${entry.d.length}`, 72, 340);
    entry.d.forEach((ok, n) => {
      const x = 80 + n * 132;
      ctx.lineWidth = 8; ctx.strokeStyle = ok ? '#7fd195' : '#e58d62'; ctx.fillStyle = '#7fd195';
      if (ok) ctx.fillRect(x, 640, 108, 108); else ctx.strokeRect(x + 4, 644, 100, 100);
    });
    ctx.fillStyle = '#d6e2d2'; ctx.font = `400 38px ${sans}`;
    ctx.fillText(tr(run > 1 ? `Низ: ${plural(run, 'дан', 'дана', 'дана')} заредом` : 'Пун квадрат је тачан одговор.'), 80, 800);
    ctx.fillStyle = '#54766b'; ctx.fillRect(80, 900, W - 160, 2);
    ctx.fillStyle = '#f1c77f'; ctx.font = `700 34px ${sans}`; ctx.fillText(address.replace(/^https?:\/\//, ''), 80, 940, W - 160);
  }

  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), view = $('dz-prikaz'), message = $('dz-poruka'), body = doc.body;
    const tr = (t) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(t) : t), latin = (t) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.latin(t) : t);
    const store = { get(k) { try { return win.localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { win.localStorage.setItem(k, v); return true; } catch { return false; } } };
    const say = (t) => { $('dz-javi').textContent = ''; win.setTimeout(() => { $('dz-javi').textContent = t; }, 50); };
    const wanted = doc.querySelector('meta[name="dzep-izdanje"]').content, here = new win.URL('dzep.html', win.location.href).href;
    const now = () => new Date(win.Date.now()).toISOString().replace(/\.\d+Z$/, 'Z');
    let state = readState(store.get(KEY)), price, promene, pitanja, stories, install = null, touched = false, offline = '', shown = '', today = belgradeDay(win.Date.now());
    const save = () => store.set(KEY, JSON.stringify(state));
    const desk = () => readDesk(store.get(DESK));
    const followed = () => [...(desk()?.saved || []).filter((x) => typeof x === 'string'), ...state.mesta.map((x) => `m:${x}`)];

    async function get(name) {
      // Every file carries the mark of its edition. A file of another edition is asked for once more, past the browser's copy.
      for (const cache of ['default', 'reload']) {
        const r = await win.fetch(`dzep-data/${name}.json`, { cache });
        if (!r.ok) throw new Error(String(r.status));
        const v = await r.json();
        if (!wanted || v.v === wanted) return v;
      }
      throw new Error('edition');
    }
    (async () => {
      try { [price, promene, pitanja] = await Promise.all([get('price'), get('promene'), get('pitanja')]); } catch (e) {
        message.textContent = e.message === 'edition' ? 'Управо стиже ново издање. Освежи страницу за који минут.' : 'Садржај није учитан. Провери везу и освежи страницу.';
        worker();
        return;
      }
      stories = new Map(price.price.map((s) => [s.i, s]));
      compare(state, promene, followed(), now()); save(); badge();
      message.hidden = true;
      route();
      worker();
    })();

    function badge() {
      const n = news(state, promene, followed()).count, el = $('dz-broj');
      el.hidden = !n; el.textContent = n > 99 ? '99+' : n;
      el.setAttribute('aria-label', plural(n, 'нова промена', 'нове промене', 'нових промена'));
      try { if (n) win.navigator.setAppBadge?.(n)?.catch(() => {}); else win.navigator.clearAppBadge?.()?.catch(() => {}); } catch { /* not supported */ }
    }
    function setFollow(id, on) {
      if (id.startsWith('m:')) state.mesta = on ? [...new Set([...state.mesta, id.slice(2)])] : state.mesta.filter((x) => x !== id.slice(2));
      else {
        const d = desk();
        if (!d) { say('Списак на радном столу не може да се прочита, па није мењан.'); return false; }
        d.saved = on ? [...new Set([...d.saved, id])] : d.saved.filter((x) => x !== id);
        d.follow = d.follow && typeof d.follow === 'object' ? d.follow : {};
        if (on) d.follow[id] ||= { seenAt: now(), baseline: true }; else delete d.follow[id];
        if (!store.set(DESK, JSON.stringify(d))) { say('Прегледач не дозвољава чување.'); return false; }
      }
      compare(state, promene, followed(), now()); save(); badge();
      return true;
    }
    const followButton = (id, what) => { const on = followed().includes(id); return `<button type="button" class="${on ? 'dz-alt' : ''}" data-prati="${esc(id)}" aria-pressed="${on}"><span class="dz-sr">${esc(what)}: </span>${on ? 'Пратиш' : 'Прати'}</button>`; };
    const storyRow = (s, note) => `<li><a class="dz-open" href="#predmet=${esc(s.i)}"><b>${esc(s.t)}</b><span>${esc(note ?? s.u)}</span></a></li>`;

    /* --- screens --- */
    const KIND = { event: 'Нов догађај', status: 'Стање предмета', source: 'Нов извор', office: 'Функција или улога', 'case-event': 'Догађај у предмету' };
    function changeHTML(r, ownCase) {
      let label = r[4], url = r[5], who = r[6], id = ownCase || r[7] || '';
      if (typeof label === 'number') { id = promene.redom[label]; const e = promene.stavke[id].c.find((x) => x[0] === r[0]); label = e ? e[4] : 'Нов догађај у овом предмету.'; url = e?.[5]; who = e?.[6]; }
      const s = stories.get(id);
      return `<li class="dz-change"><time>${esc(KIND[r[3]] || '')}${r[2] ? ` · ${day(r[2])}` : ''}</time><p>${esc(label)}</p><small>${s ? `<a href="#predmet=${esc(id)}">${esc(s.t)}</a>` : ''}${link(url) ? `${s ? ' · ' : ''}<a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(who || 'Извор')}</a>` : ''}</small></li>`;
    }
    function newsHTML() {
      const ids = followed(), n = news(state, promene, ids);
      if (!ids.length) return `<section class="dz-card"><h2>Од твоје последње посете</h2><p>Изабери људе, предмете или општине. Кад у новом издању нешто стигне о њима, видећеш то овде.</p><p class="dz-row"><a class="dz-go" href="#pratim">Изабери шта пратиш</a></p></section>`;
      if (!n.items.length) return `<section class="dz-card"><h2>Од твоје последње посете</h2><p>Нема промена у ономе што пратиш (${ids.length}). Издање од ${longDay(promene.e)}</p></section>`;
      const drawn = new Set();
      return `<section class="dz-card"><h2>Од твоје последње посете</h2><p>${plural(n.count, 'промена', 'промене', 'промена')} у ономе што пратиш.</p>${n.items.map(({ id, rows }) => {
        const left = rows.filter((r) => !drawn.has(r[0])); left.forEach((r) => drawn.add(r[0]));
        return left.length ? `<h3>${esc(nameOf(promene, stories, id))}</h3><ul class="dz-list">${left.slice(0, 5).map((r) => changeHTML(r, stories.has(id) ? id : '')).join('')}</ul>${left.length > 5 ? `<details><summary>Још ${left.length - 5}</summary><ul class="dz-list">${left.slice(5).map((r) => changeHTML(r, stories.has(id) ? id : '')).join('')}</ul></details>` : ''}` : '';
      }).join('')}<p class="dz-row"><button type="button" data-do="procitano">Прочитано</button></p></section>`;
    }
    function screenToday() {
      const entry = state.kviz[today], s = stories.get(storyOfDay(price.price, price.full, today)), run = streak(state.kviz, today);
      const latest = price.price.filter((x) => x.d).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)).slice(0, 5);
      const quiz = done(entry) ? `<p>Данас: <b>${entry.d.filter(Boolean).length} од ${entry.d.length}</b>. ${run > 1 ? `Низ: ${plural(run, 'дан', 'дана', 'дана')}.` : ''} Нова питања стижу у поноћ.</p><p class="dz-row"><a class="dz-go" href="#pitanja">Погледај одговоре</a></p>`
        : `<p>Ко је био на функцији, које године, у ком року. Уз сваки одговор стоји извор.${run ? ` Низ: ${plural(run, 'дан', 'дана', 'дана')}.` : ''}</p><p class="dz-row"><a class="dz-go" href="#pitanja">${entry?.o.length ? 'Настави' : 'Почни'}</a></p>`;
      view.innerHTML = `<p class="dz-k">${esc(longDay(today))}</p><h1 tabindex="-1">Досије у џепу</h1>
        <div data-novosti>${newsHTML()}</div>
        <section class="dz-card"><h2>Пет питања дана</h2>${quiz}</section>
        ${s ? `<section class="dz-card"><p class="dz-k">Прича дана</p><h2>${esc(s.t)}</h2><p>${esc(s.u)}</p><p class="dz-row"><a class="dz-go" href="#predmet=${esc(s.i)}">Прочитај</a></p></section>` : ''}
        <section class="dz-card"><h2>Најновије у запису</h2><ul class="dz-list">${latest.map((x) => storyRow(x, `Последњи корак: ${day(x.d)}`)).join('')}</ul></section>
        <section class="dz-card" id="dz-uredjaj"></section>`;
      device();
    }
    function device() {
      const box = $('dz-uredjaj');
      if (!box) return;
      const apple = /iPhone|iPad|iPod/.test(win.navigator.userAgent), alone = win.matchMedia('(display-mode: standalone)').matches || win.navigator.standalone;
      const status = { da: `Сачувано на овом уређају. Предмети, питања и списак раде и без интернета. Издање од ${longDay(price.e)}`, ne: 'Овај прегледач не може да сачува страну за рад без интернета.', cuva: 'Чува се на уређају…', greska: 'Чување није успело. Покушаће поново кад следећи пут отвориш страну.', stop: 'Рад без интернета је искључен.', server: 'Рад без интернета је привремено искључен за све. Страна ради док имаш везу.' }[offline] || '';
      box.innerHTML = `<h2>На твом телефону</h2><p role="status">${esc(status)}</p>
        ${alone ? '' : install ? '<p class="dz-row"><button type="button" data-do="instaliraj">Стави на почетни екран</button></p>' : `<p class="dz-soft">${apple ? 'На почетни екран: у Сафарију притисни Подели, па „Додај на почетни екран“.' : 'На почетни екран: отвори мени прегледача, па „Додај на почетни екран“ или „Инсталирај“.'}</p>`}
        ${offline === 'da' ? '<p>Без интернета ради и <a href="nadlezni.html">Ко је надлежан</a>.</p>' : ''}
        ${apple ? '' : `<p class="dz-soft">${alone ? 'Кад читаш вест, означи текст, притисни „Подели“ и изабери Досије.' : 'Кад је Досије на почетном екрану, означени текст вести можеш да му пошаљеш дугметом „Подели“.'} Отвара се <a href="rentgen.html">Рентген чланка</a>. Текст остаје на телефону.</p>`}
        <p class="dz-soft">Шта пратиш, читаш и одговараш остаје на овом уређају. Ништа се не шаље и нема бројача посета. Током изборне тишине неки предмети нису у џепном издању.</p>
        <details><summary>Избриши или искључи</summary><p class="dz-row"><button type="button" class="dz-alt" data-do="iskljuci">${offline === 'stop' ? 'Укључи' : 'Искључи'} рад без интернета</button><button type="button" class="dz-alt" data-do="obrisi">Избриши резултате и ознаке прочитаног</button></p></details>`;
    }
    function screenCases() {
      view.innerHTML = `<h1 tabindex="-1">Предмети</h1><p class="dz-soft">${plural(price.price.length, 'предмет', 'предмета', 'предмета')}, сваки у неколико картица, са извором. Раде и без интернета.</p>
        <label for="dz-q">Нађи по називу, месту или речи</label><input id="dz-q" type="search" autocomplete="off" maxlength="80">
        <p class="dz-row"><button type="button" class="dz-alt" data-do="neprocitani" aria-pressed="false">Само непрочитани</button></p><p id="dz-n" class="dz-soft" role="status"></p><ul id="dz-lista" class="dz-list"></ul>`;
      const input = $('dz-q'), list = [...price.price].sort((a, b) => ((a.d || '') < (b.d || '') ? 1 : -1));
      const draw = () => {
        const only = view.querySelector('[data-do="neprocitani"]').getAttribute('aria-pressed') === 'true', read = new Set(state.citano), q = input.value.trim();
        const rows = list.filter((s) => (!only || !read.has(s.i)) && (!q || matches(`${s.t} ${s.u} ${s.m.join(' ')}`, q, latin)));
        $('dz-n').textContent = q || only ? `Нађено: ${rows.length}` : '';
        $('dz-lista').innerHTML = rows.map((s) => storyRow(s, [s.m.join(', '), s.d ? `последњи корак ${day(s.d)}` : '', read.has(s.i) ? 'прочитано' : ''].filter(Boolean).join(' · '))).join('');
      };
      input.addEventListener('input', draw);
      view.querySelector('[data-do="neprocitani"]').addEventListener('click', (e) => { e.target.setAttribute('aria-pressed', String(e.target.getAttribute('aria-pressed') !== 'true')); e.target.classList.toggle('dz-alt'); draw(); });
      draw();
    }
    const kindName = (id) => (id.startsWith('m:') ? `општина или град${promene.mesta[id.slice(2)]?.length ? `, предмета: ${promene.mesta[id.slice(2)].length}` : ', још нема предмет'}` : stories.has(id) ? 'предмет' : promene.ko[id]?.[1] === 'o' ? 'особа' : 'установа, фирма или странка');
    const known = (id) => Boolean(nameOf(promene, stories, id)) && (id.startsWith('m:') ? promene.mesta[id.slice(2)] : promene.stavke[id]);
    const pickRow = (id) => { const name = nameOf(promene, stories, id); return `<li class="dz-pick"><span>${stories.has(id) ? `<a href="#predmet=${esc(id)}">${esc(name)}</a>` : esc(name)}<small>${esc(kindName(id))}</small></span>${followButton(id, name)}</li>`; };
    let everything = null, importGeneration = 0;
    function screenFollow(add) {
      const fresh = add ? add.filter((id) => known(id) && !followed().includes(id)) : [];
      view.innerHTML = `<h1 tabindex="-1">Пратим</h1>
        ${add ? `<section class="dz-card"><h2>Списак са везе</h2>${fresh.length ? `<p>Додати ово у твој списак?</p><ul class="dz-list">${fresh.map((id) => `<li class="dz-change">${esc(nameOf(promene, stories, id))}</li>`).join('')}</ul><p class="dz-row"><button type="button" data-do="dodaj">Додај (${fresh.length})</button><a class="dz-go" href="#pratim">Не додај</a></p>` : '<p>Све са ове везе већ пратиш, или није у овом издању.</p>'}</section>` : ''}
        <div data-novosti>${newsHTML()}</div>
        <section class="dz-card"><label for="dz-ko">Нађи особу, предмет, установу или општину</label><input id="dz-ko" type="search" autocomplete="off" maxlength="80"><p id="dz-n" class="dz-soft" role="status"></p><ul id="dz-nadjeno" class="dz-list"></ul></section>
        <section class="dz-card" id="dz-spisak"></section>
        <section class="dz-card"><h2>Пренеси списак</h2><p class="dz-soft">Списак је исти као на <a href="index.html#/radni-sto">радном столу</a> у овом прегледачу. На други уређај га преносиш везом или датотеком. У вези пише шта пратиш, па пази коме је шаљеш.</p>
          <p class="dz-row"><button type="button" class="dz-alt" data-do="veza">Копирај везу</button><button type="button" class="dz-alt" data-do="datoteka">Сачувај датотеку</button><button type="button" class="dz-alt" data-do="uvezi">Учитај датотеку</button><input id="dz-uvoz" type="file" accept="application/json,.json" hidden></p><p id="dz-prenos" role="status"></p></section>`;
      drawFollowed();
      $('dz-ko').addEventListener('input', () => drawFound());
      view.querySelector('[data-do="dodaj"]')?.addEventListener('click', () => { fresh.forEach((id) => setFollow(id, true)); win.location.hash = '#pratim'; });
      const importField = $('dz-uvoz'), importStatus = $('dz-prenos');
      importField.addEventListener('change', async (e) => {
        if ($('dz-uvoz') !== importField) return;
        const generation = ++importGeneration, hash = win.location.hash;
        const current = () => generation === importGeneration && hash === win.location.hash && $('dz-uvoz') === importField;
        const file = e.target.files[0];
        if (!file || !current()) return;
        try {
          if (file.size > 5e6) throw new Error('size');
          const text = await file.text();
          if (!current()) return;
          win.location.hash = listLink(readFile(text));
        } catch { if (current()) importStatus.textContent = 'Ово није списак из Досијеа.'; }
      });
    }
    function drawFollowed() {
      const ids = followed(), box = $('dz-spisak');
      if (box) box.innerHTML = `<h2>Твој списак (${ids.length})</h2>${ids.length ? `<ul class="dz-list">${ids.map((id) => (known(id) ? pickRow(id) : `<li class="dz-pick"><span>${esc(id)}<small>није у џепном издању</small></span>${followButton(id, id)}</li>`)).join('')}</ul>` : '<p class="dz-soft">Списак је празан.</p>'}`;
    }
    function drawFound() {
      const q = $('dz-ko').value.trim();
      everything ||= [...[...stories.keys()], ...Object.keys(promene.ko), ...Object.keys(promene.mesta).map((m) => `m:${m}`)].map((id) => [id, nameOf(promene, stories, id)]);
      const rows = q.length < 2 ? [] : everything.filter(([, name]) => matches(name, q, latin)).slice(0, 25);
      $('dz-n').textContent = q.length < 2 ? '' : rows.length ? `Нађено: ${rows.length}${rows.length === 25 ? ' и више' : ''}` : 'Нема у џепном издању. Пробај краћу реч, или потражи на главном сајту.';
      $('dz-nadjeno').innerHTML = rows.map(([id]) => pickRow(id)).join('');
    }

    let answered = false;                                                       // the explanation of the last answer is on the screen
    function screenQuiz(focus) {
      const byId = new Map(pitanja.q.map((q) => [q.i, q]));
      let entry = state.kviz[today];
      // Started on another edition: the same questions stay, unless one of them is no longer in the record.
      if (!entry || (!done(entry) && entry.i.some((i) => !byId.has(i)))) entry = state.kviz[today] = { i: questionsOfDay(pitanja.q, today).map((q) => q.i), o: [], d: [] };
      const list = entry.i.map((i) => byId.get(i)), n = entry.o.length, last = answered;
      const at = last ? n - 1 : n, dots = `<div class="dz-dots" role="img" aria-label="Одговорено ${n} од ${list.length}">${list.map((_, k) => `<i class="${k < n ? (entry.d[k] ? 'da' : 'ne') : ''}"></i>`).join('')}</div>`;
      if (at >= list.length) { screenResult(entry, list, dots); return; }
      const q = list[at], given = last ? entry.o[at] : -1;
      view.innerHTML = `<p class="dz-k">Пет питања дана · ${esc(day(today))}</p>${dots}<h1 class="dz-q" tabindex="-1">${esc(q.p)}</h1><div class="dz-answers">${answersHTML(q, given)}</div>
        ${last ? `${noteHTML(q, entry.d[at])}<p class="dz-row"><button type="button" data-do="dalje">${n === list.length ? 'Резултат' : 'Следеће питање'}</button></p>` : `<p class="dz-soft">Питање ${at + 1} од ${list.length}</p>`}`;
      if (focus) (last ? view.querySelector('.dz-care') : view.querySelector('h1')).focus();
    }
    const answersHTML = (q, given) => q.a.map((a, k) => {
      const mark = given < 0 ? '' : k === q.t ? 'da' : k === given ? 'ne' : '';
      return `<button type="button" data-odgovor="${k}" class="${mark}"${given < 0 ? '' : ' disabled'}>${esc(a)}${mark ? `<small>${mark === 'da' ? 'тачно' : 'твој одговор'}</small>` : ''}</button>`;
    }).join('');
    const noteHTML = (q, ok) => `<div class="dz-care" tabindex="-1"><p><b>${ok ? 'Тачно.' : `Није тачно. Тачан одговор: ${esc(q.a[q.t])}.`}</b></p><p>${esc(q.o)}</p>${q.w ? `<p class="dz-soft">${esc(q.w)}</p>` : ''}<p>Извор: <a href="${esc(link(q.s[1]))}" rel="noopener noreferrer" target="_blank">${esc(q.s[0])}</a>${q.c && stories.has(q.c) ? ` · <a href="#predmet=${esc(q.c)}">Предмет укратко</a>` : ` · <a href="${esc(q.l)}">Више на сајту</a>`}</p></div>`;
    function screenResult(entry, list, dots) {
      const right = entry.d.filter(Boolean).length, t = totals(state.kviz), run = streak(state.kviz, today);
      view.innerHTML = `<p class="dz-k">Пет питања дана · ${esc(day(today))}</p>${dots}<h1 tabindex="-1">Данас: ${right} од ${list.length}</h1>
        <ul class="dz-nums"><li><b>${run}</b>${plural(run, 'дан', 'дана', 'дана').replace(/^\d+ /, '')} заредом</li><li><b>${t.days}</b>${plural(t.days, 'одигран дан', 'одиграна дана', 'одиграних дана').replace(/^\d+ /, '')}</li><li><b>${t.all ? Math.round((100 * t.right) / t.all) : 0}%</b>тачних</li></ul>
        <p class="dz-row"><button type="button" data-do="slika">Слика за дељење</button><button type="button" class="dz-alt" data-do="tekst">Копирај као текст</button></p><p id="dz-prenos" role="status"></p>
        <p class="dz-soft">Нова питања стижу у поноћ по београдском времену. Сви тог дана добијају иста.</p>
        <h2>Одговори и извори</h2>${list.map((q, k) => (q ? `<details class="dz-card"><summary>${entry.d[k] ? '✓' : '✗'} ${esc(q.p)}</summary>${noteHTML(q, entry.d[k])}</details>` : '')).join('')}
        <p class="dz-soft">Питања су склопљена из записа Досијеа. Ако мислиш да је неко погрешно, <a href="index.html#/doprinesi">јави исправку</a>.</p>`;
    }
    function answer(k) {
      const entry = state.kviz[today], q = pitanja.q.find((x) => x.i === entry.i[entry.o.length]);
      if (!q || answered) return;
      entry.o.push(k); entry.d.push(k === q.t);
      const old = Object.keys(state.kviz).sort(); while (old.length > 500) delete state.kviz[old.shift()];
      save(); answered = true; screenQuiz(true);
      say(k === q.t ? 'Тачно.' : `Није тачно. Тачан одговор: ${q.a[q.t]}.`);
    }

    function screenStory(id) {
      const s = stories.get(id);
      if (!s) { body.classList.remove('dz-reading'); view.innerHTML = '<h1 tabindex="-1">Овај предмет није у џепном издању</h1><p><a class="dz-go" href="#predmeti">Сви предмети</a></p>'; return; }
      body.classList.add('dz-reading');
      const all = s.c.length + 1, people = s.c.filter((c) => c.k === 'ko').flatMap((c) => c.r).map((r) => String(r.a || '').split('/')[1]).filter((x) => x && promene.stavke[x]);
      view.innerHTML = `<div class="dz-steps" role="progressbar" aria-label="Картица" aria-valuemin="1" aria-valuemax="${all}">${'<i></i>'.repeat(all)}</div><div class="dz-head"><button type="button" class="dz-alt" data-do="zatvori">✕<span class="dz-sr"> Затвори</span></button><p>${esc(s.t)}</p></div>
        <div class="dz-track">${s.c.map((c, n) => cardHTML(s, price.own, c, n, actorRoster(price, promene))).join('')}<article class="dz-page" data-n="${all - 1}" tabindex="-1" aria-labelledby="dz-kraj"><div class="dz-in"><h2 id="dz-kraj">Прати или сазнај више</h2><ul class="dz-list">${[id, ...s.m.map((m) => `m:${m}`), ...people].filter(known).map(pickRow).join('')}</ul>
          <p class="dz-row"><a class="dz-go" href="index.html#/slucaj/${encodeURIComponent(id)}">Цео предмет</a><a class="dz-go" href="trazi.html?predmet=${encodeURIComponent(id)}">Затражи документ</a></p><p class="dz-soft">За ове две стране је потребан интернет.</p>${sourceHTML(s, Object.keys(s.z))}</div></article></div>
        <div class="dz-foot"><button type="button" class="dz-alt" data-do="nazad">‹ Назад</button><button type="button" data-do="napred">Даље ›</button></div>`;
      const track = view.querySelector('.dz-track'), pages = [...track.children], bar = view.querySelector('.dz-steps');
      let at = 0, timer = 0;
      const mark = (speak) => {
        pages.forEach((p, n) => { p.inert = n !== at; });
        [...bar.children].forEach((x, n) => x.classList.toggle('on', n <= at));
        bar.setAttribute('aria-valuenow', at + 1); bar.setAttribute('aria-valuetext', `Картица ${at + 1} од ${all}`);
        view.querySelector('[data-do="nazad"]').disabled = at === 0; view.querySelector('[data-do="napred"]').disabled = at === all - 1;
        if (at === all - 1 && !state.citano.includes(id)) { state.citano.push(id); save(); }
        if (speak) say(`Картица ${at + 1} од ${all}: ${pages[at].querySelector('h1,h2').textContent}`);
      };
      const go = (n) => { at = Math.max(0, Math.min(all - 1, n)); track.scrollTo({ left: at * track.clientWidth, behavior: win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); mark(true); };
      track.addEventListener('scroll', () => { win.clearTimeout(timer); timer = win.setTimeout(() => { if (!track.clientWidth) return; const n = Math.round(track.scrollLeft / track.clientWidth); if (n !== at && pages[n]) { at = n; mark(true); } }, 90); }, { passive: true });
      screenStory.go = (step) => go(at + step);
      screenStory.fix = () => track.scrollTo({ left: at * track.clientWidth, behavior: 'instant' });
      mark(false);
    }

    /* --- moving around --- */
    let from = '#predmeti';
    function route(event) {
      if (!price) return;
      // A local file import belongs to the screen and reader action that began it.
      ++importGeneration;
      today = belgradeDay(win.Date.now());
      const hash = win.location.hash || '#danas', add = readLink(hash), story = /^#predmet=([A-Za-z0-9._~-]+)$/.exec(hash);
      const tab = story ? 'predmeti' : add ? 'pratim' : { '#predmeti': 'predmeti', '#pratim': 'pratim', '#pitanja': 'pitanja' }[hash] || 'danas';
      if (!story) { from = hash; body.classList.remove('dz-reading'); }
      answered = false;
      doc.querySelectorAll('.dz-tabs a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (story) screenStory(story[1]); else if (tab === 'predmeti') screenCases(); else if (tab === 'pratim') screenFollow(add); else if (tab === 'pitanja') screenQuiz(); else screenToday();
      doc.title = tr(story && stories.get(story[1]) ? `${stories.get(story[1]).t} | Досије у џепу` : { danas: 'Досије у џепу', predmeti: 'Предмети | Досије у џепу', pratim: 'Пратим | Досије у џепу', pitanja: 'Пет питања дана | Досије у џепу' }[tab]);
      shown = tab;
      if (event) { win.scrollTo(0, 0); (story ? view.querySelector('.dz-page') || view.querySelector('h1') : view.querySelector('h1'))?.focus({ preventScroll: true }); }
    }
    win.addEventListener('hashchange', route);
    win.addEventListener('resize', () => { if (body.classList.contains('dz-reading')) screenStory.fix?.(); });
    // Left open overnight: a new day has new questions.
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden && price && !body.classList.contains('dz-reading') && belgradeDay(win.Date.now()) !== today) route(); });
    doc.addEventListener('keydown', (e) => {
      if (!body.classList.contains('dz-reading') || e.altKey || e.ctrlKey || e.metaKey) return;
      const what = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (what) { e.preventDefault(); screenStory.go(what); } else if (e.key === 'Escape') win.location.hash = from;
    });
    const copy = async (text, note, ok) => { try { await win.navigator.clipboard.writeText(text); note.textContent = ok; } catch { note.textContent = text; } };
    const download = (blob, name) => { const a = doc.createElement('a'); a.href = win.URL.createObjectURL(blob); a.download = name; a.click(); win.setTimeout(() => win.URL.revokeObjectURL(a.href), 5000); };
    view.addEventListener('click', async (e) => {
      const pick = e.target.closest('[data-prati]'), option = e.target.closest('[data-odgovor]'), what = e.target.closest('[data-do]')?.dataset.do;
      if (pick) {
        const id = pick.dataset.prati, on = pick.getAttribute('aria-pressed') !== 'true';
        if (!setFollow(id, on)) return;
        for (const b of view.querySelectorAll('[data-prati]')) if (b.dataset.prati === id) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('dz-alt', on); b.lastChild.data = on ? 'Пратиш' : 'Прати'; }
        // The list is redrawn unless the pressed button stands in it: focus must not vanish.
        if ($('dz-spisak') && !$('dz-spisak').contains(pick)) drawFollowed();
        const box = view.querySelector('[data-novosti]'); if (box && !box.contains(pick)) box.innerHTML = newsHTML();
      } else if (option && !option.disabled) answer(+option.dataset.odgovor);
      else if (what === 'dalje') { answered = false; screenQuiz(true); view.querySelector('h1').focus(); }
      else if (what === 'procitano') { state.novo = {}; save(); badge(); route(); view.querySelector('h1').focus(); say('Означено као прочитано.'); }
      else if (what === 'zatvori') win.location.hash = from;
      else if (what === 'nazad') screenStory.go(-1);
      else if (what === 'napred') screenStory.go(1);
      else if (what === 'veza') copy(here + listLink(followed()), $('dz-prenos'), 'Веза је копирана.');
      else if (what === 'datoteka') { download(new win.Blob([JSON.stringify({ dosijeDzep: 1, sacuvano: today, prati: followed() }, null, 1)], { type: 'application/json' }), `dosije-pratim-${today}.json`); $('dz-prenos').textContent = 'Датотека је сачувана.'; }
      else if (what === 'uvezi') $('dz-uvoz').click();
      else if (what === 'tekst') copy(tr(resultText(state.kviz[today], today, `${here}#pitanja`)), $('dz-prenos'), 'Резултат је копиран.');
      else if (what === 'slika') picture();
      else if (what === 'instaliraj' && install) { install.prompt(); await install.userChoice.catch(() => {}); install = null; device(); }
      else if (what === 'iskljuci') { if (offline === 'stop') { store.set(`${KEY}.stop`, ''); offline = ''; worker(); } else { store.set(`${KEY}.stop`, '1'); await remove(); offline = 'stop'; } device(); }
      else if (what === 'obrisi' && win.confirm(tr('Избрисати резултате питања и ознаке прочитаног? Списак онога што пратиш остаје.'))) { state.kviz = {}; state.citano = []; save(); route(); }
    });
    function picture() {
      const dialog = $('dz-slika'), entry = state.kviz[today], address = `${here}#pitanja`;
      dialog.innerHTML = `<h2 id="dz-slika-n">Слика за дељење</h2><canvas role="img" aria-label="${esc(resultText(entry, today, ''))}"></canvas><p class="dz-row dz"><button type="button" data-pic="send" hidden>Подели</button><button type="button" data-pic="save">Преузми слику</button><button type="button" class="dz-alt" data-pic="close">Затвори</button></p><p role="status"></p>`;
      const canvas = dialog.querySelector('canvas'), note = dialog.querySelector('[role="status"]');
      drawResult(canvas, entry, today, address, tr, streak(state.kviz, today));
      let file = null;
      canvas.toBlob((b) => { if (!b) return; file = new win.File([b], `dosije-pitanja-${today}.png`, { type: 'image/png' }); try { dialog.querySelector('[data-pic="send"]').hidden = !win.navigator.canShare?.({ files: [file] }); } catch { /* download stays */ } }, 'image/png');
      dialog.onclick = async (e) => {
        const what = e.target.closest('[data-pic]')?.dataset.pic;
        if (what === 'close' || e.target === dialog) dialog.close();
        else if (what === 'save' && file) { download(file, file.name); note.textContent = tr('Слика је преузета.'); }
        else if (what === 'send' && file) try { await win.navigator.share({ files: [file], text: tr(resultText(entry, today, address)) }); } catch (err) { if (err.name !== 'AbortError') note.textContent = tr('Дељење није успело. Преузми слику.'); }
      };
      dialog.showModal();
    }

    /* --- offline copy and new editions --- */
    ['pointerdown', 'keydown'].forEach((x) => doc.addEventListener(x, () => { touched = true; }, { capture: true, once: true }));
    win.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; device(); });
    win.addEventListener('appinstalled', () => { install = null; device(); });
    async function remove() {
      for (const r of await win.navigator.serviceWorker?.getRegistrations() || []) if (/\/dzep-sw\.js$/.test((r.active || r.waiting || r.installing)?.scriptURL || '')) await r.unregister();
      for (const n of await win.caches?.keys() || []) if (n.startsWith('dosije-dzep:')) await win.caches.delete(n);
    }
    const set = (value) => { offline = value; if (shown === 'danas') device(); };
    async function worker() {
      const sw = win.navigator.serviceWorker;
      if (!sw) { set('ne'); return; }
      // Catches what another app shares (dzep.webmanifest). It keeps no page, so turning the offline copies off does not touch it.
      sw.register('podela-sw.js', { scope: './podela', updateViaCache: 'none' }).catch(() => {});
      if (doc.querySelector('meta[name="dzep-radnik"]')?.content === '0') { await remove().catch(() => {}); set('server'); return; }   // the kill switch
      if (store.get(`${KEY}.stop`)) { set('stop'); return; }
      let leaving = false;
      const had = Boolean(sw.controller);
      sw.addEventListener('controllerchange', () => { if (leaving) win.location.reload(); });
      function offer(reg) {
        const move = () => { leaving = true; reg.waiting?.postMessage('predji'); };
        // Nobody has touched the page yet: go straight to the new edition.
        if (!touched && !body.classList.contains('dz-reading')) { move(); return; }
        const bar = $('dz-izdanje');
        bar.hidden = false; bar.innerHTML = 'Стигло је ново издање. <button type="button">Отвори га</button>';
        bar.querySelector('button').onclick = move;
      }
      try {
        const reg = await sw.register('dzep-sw.js', { scope: './dzep.html', updateViaCache: 'none' });
        if (reg.waiting && had) offer(reg); else if (reg.active) set('da');
        const watch = (w) => {
          if (!w) return;
          if (!reg.active) set('cuva');
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && reg.active && reg.active !== w) offer(reg);
            else if (w.state === 'activated') set('da');
            else if (w.state === 'redundant' && !reg.active) set('greska');
          });
        };
        watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
        doc.addEventListener('visibilitychange', () => { if (!doc.hidden) reg.update().catch(() => {}); });
        sw.register('dzep-sw.js', { scope: './nadlezni.html', updateViaCache: 'none' }).catch(() => {});
      } catch { set(sw.controller ? 'da' : 'greska'); }
    }
  }
  return { questionsOfDay, streak, totals, resultText, belgradeDay, storyOfDay, readState, readDesk, rowsOf, compare, news, listLink, readLink, readFile, matches, cardHTML, actorRoster, emptyState, plural, SLOTS, start };
});
