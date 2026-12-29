/* Предмет за два минута: draws the cards of one case from prica-data/<id>.json, or the entry page without ?predmet=.
   Nothing leaves the browser: the picture for sharing is drawn here, on a canvas. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const DIR = 'prica-data/';
  const MONTHS = 'јануара фебруара марта априла маја јуна јула августа септембра октобра новембра децембра'.split(' ');
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const validId = (id) => /^[a-z0-9][a-z0-9-]{0,120}$/.test(id || '');
  const day = (iso) => {
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(iso || '');
    return !m ? '' : m[3] ? `${+m[3]}. ${+m[2]}. ${m[1]}.` : m[2] ? `${+m[2]}. ${m[1]}.` : `${m[1]}.`;
  };
  const longDay = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]}. ${MONTHS[m[2] - 1]} ${m[1]}.` : day(iso); };
  const days = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'дан' : 'дана'}`;
  const cards = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'картица' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'картице' : 'картица'}`;

  /* --- choice of the day: the same for everyone on one calendar day in Belgrade, every story once before any repeats --- */
  const belgradeDay = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function storyOfDay(index, iso) {
    const pool = index.cases.filter((c) => !c.x && c.k >= index.full).map((c) => c.i).sort();
    if (!pool.length) return null;
    let step = Math.max(1, Math.round(pool.length * 0.382));
    while (gcd(step, pool.length) !== 1) step += 1;
    const n = Math.floor(Date.parse(`${iso}T00:00:00Z`) / 864e5);
    return pool[(n * step) % pool.length];
  }
  function shelves(index) {
    const open = index.cases.filter((c) => !c.x);
    const dated = open.filter((c) => Number.isInteger(c.n));
    return {
      newest: [...dated].sort((a, b) => a.n - b.n || (a.i < b.i ? -1 : 1)).slice(0, 6),
      waiting: dated.filter((c) => !c.z && !c.c).sort((a, b) => b.n - a.n || (a.i < b.i ? -1 : 1)).slice(0, 6),
      places: [...open.reduce((m, c) => { c.m.forEach((p) => m.set(p, [...(m.get(p) || []), c])); return m; }, new Map())].sort((a, b) => a[0].localeCompare(b[0], 'sr')),
    };
  }
  const plain = (text, latin) => latin(String(text)).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function find(index, query, latin, hold) {
    const words = plain(query, latin).split(/[^a-z0-9]+/).filter(Boolean);
    if (!words.length || words.join('').length < 2) return null;
    const rows = [];
    for (const c of index.cases) {
      if (hold && c.x) continue;
      const title = ` ${plain(c.t, latin)}`, rest = ` ${plain([c.u, ...c.m, ...c.w].join(' '), latin)}`;
      // Serbian endings change: a word of the question may be longer than the one in the record by two letters
      const at = (hay, w) => hay.includes(` ${w}`) || hay.includes(`„${w}`) || (w.length > 5 && hay.includes(` ${w.slice(0, -2)}`));
      if (!words.every((w) => at(title, w) || at(rest, w))) continue;
      rows.push([words.filter((w) => at(title, w)).length, c]);
    }
    return rows.sort((a, b) => b[0] - a[0] || (a[1].i < b[1].i ? -1 : 1)).map((r) => r[1]);
  }

  /* --- cards --- */
  function sourcesHTML(story, ids, more) {
    const rows = ids.map((i) => story.z[i]).filter(Boolean);
    if (!rows.length) return '';
    return `<details class="pr-src"><summary>Извори (${rows.length})</summary><ul>${rows.map(([who, title, when, url]) =>
      `<li><a href="${esc(url)}" rel="noopener noreferrer">${esc(title || who)}</a> <span>${esc(who)}${when ? `, ${day(when)}` : ''}</span></li>`).join('')}</ul>${more}</details>`;
  }
  const caseHref = (story) => `index.html#/slucaj/${encodeURIComponent(story.i)}`;
  function rowHTML(card, r) {
    if (card.k === 'ko') return `<li><a class="pr-name" href="index.html#/${esc(r.a)}">${esc(r.i)}</a><span>${esc(r.t)}</span>${r.f ? `<small>Функција ${esc(r.f[0].replace(/\.$/, ''))}: ${esc(r.f[1])}.</small>` : ''}</li>`;
    if (card.k === 'novac') return `<li><b class="pr-sum">${esc(r.a)}</b><span class="pr-kind">${esc(r.v[0].toUpperCase() + r.v.slice(1))}${r.d ? ` · ${esc(r.d)}` : ''}</span>${r.t ? `<p>${esc(r.t)}</p>` : r.u ? `<small>Реченица са овим износом је на картици „${esc(r.u)}“.</small>` : ''}</li>`;
    return `<li>${r.d ? `<time>${esc(r.d)}</time>` : ''}${r.i ? `<b class="pr-by">${esc(r.i)}</b>` : ''}<p>${esc(r.t)}</p></li>`;
  }
  const displayWords = (card) => card.k === 'organi' && card.outcomeDisplay ? [...card.w.slice(0, -1), card.outcomeDisplay] : (card.w || []);
  function size(card) {
    const n = card.r.reduce((sum, r) => sum + (r.t || '').length + (r.i || '').length + (r.f ? 60 : 0) + 25, 0) + displayWords(card).join('').length;
    return n < 220 ? 'xl' : n < 420 ? 'l' : n < 680 ? 'm' : 's';
  }
  function cardHTML(story, own, card, n, all) {
    const first = n === 0;
    const place = first ? [card.p?.join(', '), card.y].filter(Boolean).join(' · ') : '';
    const total = story.n > card.s.length && first ? `<p>Предмет укупно има ${story.n} извора. Сви су на <a href="${caseHref(story)}">страни предмета</a>.</p>` : '';
    return `<article class="pr-card pr-${size(card)} pr-k-${card.k}" id="kartica-${n + 1}" data-n="${n}" aria-labelledby="pr-h-${n}" tabindex="-1"><div class="pr-in">
      <p class="pr-kicker">${first ? 'Предмет за два минута' : esc(story.t)}</p>
      ${first ? `<h1 id="pr-h-0">${esc(story.t)}</h1>${place ? `<p class="pr-place">${esc(place)}</p>` : ''}` : `<h2 id="pr-h-${n}">${esc(card.h)}</h2>`}
      ${card.w ? `<div class="pr-own">${displayWords(card).map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
      ${card.r.length ? `<ul class="pr-rows">${card.r.map((r) => rowHTML(card, r)).join('')}</ul>` : ''}
      ${card.v > 0 ? `<p class="pr-muted">И још ${card.v} у запису, на <a href="${caseHref(story)}">страни предмета</a>.</p>` : ''}
      ${card.o ? `<p class="pr-caution">${esc(own[card.o])}</p>` : ''}
      ${sourcesHTML(story, card.s, total)}
      ${first ? `<p class="pr-hint pr-muted">Превуци или притисни „Даље“. Укупно ${cards(all)}.</p>` : ''}</div></article>`;
  }
  function lastHTML(story, n, feed) {
    const q = encodeURIComponent(story.i);
    const ask = story.q ? `Готов захтев органу за оно што не знамо (${story.q})` : 'Напиши захтев органу за оно што не знамо';
    const every = Object.keys(story.z);
    return `<article class="pr-card pr-m pr-k-dalje" id="kartica-${n + 1}" data-n="${n}" aria-labelledby="pr-h-${n}" tabindex="-1"><div class="pr-in">
      <p class="pr-kicker">${esc(story.t)}</p><h2 id="pr-h-${n}">Шта можеш да урадиш</h2>
      <ul class="pr-do">
        <li><a href="trazi.html?predmet=${q}"><b>Затражи документ</b><span>${ask}</span></a></li>
        <li><a href="${caseHref(story)}"><b>Отвори цео предмет</b><span>Сви датуми и извори, и дугме за праћење</span></a></li>
        ${feed ? `<li><a href="feeds/slucaj/${q}.xml" type="application/atom+xml"><b>Прати промене</b><span>Адреса за твој читач вести</span></a></li>` : ''}
        <li><a href="sklopi.html?predmet=${q}"><b>Склопи досије</b><span>Споји предмет са људима и фирмама</span></a></li>
        <li><button type="button" data-do="link"><b>Копирај адресу приче</b><span>Пошаљи је коме хоћеш</span></button></li>
        <li><a href="prica.html"><b>Друга прича</b><span>Данашња прича и претрага</span></a></li>
      </ul>${sourcesHTML(story, every, '')}</div></article>`;
  }

  /* --- picture --- */
  /* What the picture says about a card. Whole sentences only: a text that does not fit loses its last sentence, never its middle. */
  function pictureText(story, own, n) {
    const card = story.c[Math.min(n, story.c.length - 1)] === undefined || n >= story.c.length ? story.c[0] : story.c[n];
    const r = card.r[0];
    let head = '', text = '';
    if (card.k === 'ko') text = card.r.slice(0, 4).map((x) => `${x.i}: ${x.t}`).join('\n');
    else if (card.k === 'novac') { head = r.a; text = [`${r.v[0].toUpperCase()}${r.v.slice(1)}${r.d ? `, ${r.d}` : '.'}`, r.t || ''].join('\n').trim(); }
    else if (card.k === 'organi') text = [...displayWords(card), ...(r ? [`${r.d ? r.d + ' ' : ''}${r.t}`] : [])].join('\n');
    else { head = r.d || ''; text = r.t; }
    const src = [...new Set(card.s.map((i) => story.z[i]?.[0]).filter(Boolean))];
    return { title: story.t, label: card.k === 'sta' ? '' : card.h, head, text, caution: card.o ? own[card.o] : '',
      source: `Извор: ${src.slice(0, 3).join(', ')}${src.length > 3 ? ' и други' : ''}`, edition: `Издање од ${longDay(story.e)}` };
  }
  function wrap(ctx, text, width) {
    const out = [];
    for (const part of String(text).split('\n')) {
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
    const fit = (text, font, from, to, room, ratio) => {
      for (let s = from; ; s -= 2) { ctx.font = font(s); const lines = wrap(ctx, text, w); if (lines.length * s * ratio <= room || s <= to) return { s, lines, step: s * ratio }; }
    };
    ctx.fillStyle = '#fff'; ctx.font = `900 46px ${serif}`; ctx.fillText(tr('Досије'), M, 56);
    ctx.font = `800 25px ${sans}`; ctx.fillStyle = '#f1c77f'; ctx.textAlign = 'right'; ctx.fillText(tr('ПРЕДМЕТ ЗА ДВА МИНУТА'), W - M, 72); ctx.textAlign = 'left';
    // foot, from the bottom up
    ctx.font = `700 27px ${sans}`;
    const url = wrap(ctx, address.replace(/^https?:\/\//, '').replace(/([/?&=])/g, '$1\u200b').split('\u200b').reduce((a, part) => { const l = a[a.length - 1]; if (ctx.measureText(l + part).width > w) a.push(part); else a[a.length - 1] = l + part; return a; }, ['']).join('\n'), w);
    ctx.font = `400 27px ${sans}`;
    const src = [...wrap(ctx, tr(p.source), w), tr(p.edition)];
    let y = H - 60 - (url.length + src.length) * 38;
    const foot = y;
    ctx.fillStyle = '#d6e2d2'; y = put(src, M, y, 38);
    ctx.fillStyle = '#f1c77f'; ctx.font = `700 27px ${sans}`; put(url, M, y, 38);
    let bottom = foot - 34;
    ctx.fillStyle = '#54766b'; ctx.fillRect(M, bottom, w, 2);
    if (p.caution) {
      ctx.font = `700 31px ${sans}`;
      const lines = wrap(ctx, tr(p.caution), w - 60), h = lines.length * 42 + 36;
      bottom -= h + 26;
      ctx.fillStyle = '#1c4440'; ctx.fillRect(M, bottom, w, h); ctx.fillStyle = '#f1c77f'; ctx.fillRect(M, bottom, 8, h);
      put(lines, M + 34, bottom + 20, 42);
    }
    const title = fit(tr(p.title), (s) => `900 ${s}px ${serif}`, p.label ? 46 : 68, 34, p.label ? 170 : 330, 1.16);
    ctx.fillStyle = '#fff'; y = put(title.lines, M, 150, title.step) + 26;
    if (p.label) { ctx.fillStyle = '#f1c77f'; ctx.font = `800 34px ${sans}`; y = put(wrap(ctx, tr(p.label), w), M, y, 44) + 14; }
    if (p.head) { ctx.fillStyle = '#eef1df'; const h = fit(tr(p.head), (s) => `900 ${s}px ${serif}`, 58, 38, 140, 1.15); y = put(h.lines, M, y, h.step) + 18; }
    const room = bottom - 30 - y;
    let text = tr(p.text), body = fit(text, (s) => `400 ${s}px ${serif}`, 54, 32, room, 1.36), cut = false;
    while (body.lines.length * body.step > room && /[.!?][\s\n]+\S/.test(text)) {
      text = text.includes('\n') ? text.slice(0, text.lastIndexOf('\n')) : text.replace(/^([\s\S]*[.!?])\s[\s\S]*$/, '$1');
      body = fit(text, (s) => `400 ${s}px ${serif}`, 54, 32, room, 1.36); cut = true;
    }
    ctx.font = `400 ${body.s}px ${serif}`;
    ctx.fillStyle = '#eef1df'; put(body.lines, M, y, body.step);
    return { overflow: body.lines.length * body.step > room, cut, size: body.s };
  }

  // The generated HTML independently anchors the exact header bytes. A declared proof
  // edition never falls back to the full legacy catalogue on malformed or stale data.
  async function directStory(win, getBytes, id, anchor) {
    const fail = () => { throw new Error('identity'); };
    if (!validId(id) || !/^[0-9a-f]{64}$/.test(anchor || '') || !win.crypto?.subtle || !win.TextEncoder || !win.TextDecoder) fail();
    const enc = new win.TextEncoder(), dec = new win.TextDecoder('utf-8', {fatal:true});
    const hex = v => Array.from(v, b => b.toString(16).padStart(2,'0')).join('');
    const unhex = v => { if (typeof v !== 'string' || !/^[0-9a-f]{64}$/.test(v)) fail(); return Uint8Array.from(v.match(/../g), x => parseInt(x,16)); };
    const hash = async (...parts) => { const b = new Uint8Array(parts.reduce((n,p) => n+p.length,0)); let n=0; for (const p of parts) {b.set(p,n);n+=p.length;} return new Uint8Array(await win.crypto.subtle.digest('SHA-256',b)); };
    const same = (v, keys) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length===keys.split(',').length && keys.split(',').every(k=>Object.hasOwn(v,k));
    const [h,p,story] = await Promise.all([getBytes('story-proof/root.json',2048),getBytes(`story-proof/case-${id}.json`,2048),getBytes(`${id}.json`,12000)]);
    if(h.length>2048 || p.length>2048 || story.length>12000 || hex(await hash(h)) !== anchor) fail();
    let root, proof, data;
    try { root=JSON.parse(dec.decode(h)); proof=JSON.parse(dec.decode(p)); } catch (_) { fail(); }
    if (!same(root,'count,edition,own,root,v') || root.v !== 1 || typeof root.edition !== 'string' || !root.edition || !Number.isSafeInteger(root.count) || root.count < 1 || !same(root.own,'iznosi,navod,prvo,sud,uloga') || Object.values(root.own).some(v=>typeof v!=='string'||!v)) fail();
    const editionDate = new Date(`${root.edition}T00:00:00Z`);
    if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(root.edition) || root.edition.startsWith('0000-') || !Number.isFinite(editionDate.getTime()) || editionDate.toISOString().slice(0,10)!==root.edition) fail();
    if(Object.values(root.own).some(v=>!v.replace(/[\p{White_Space}\u001c-\u001f\uFEFF]/gu,''))) fail();
    const own={iznosi:root.own.iznosi,navod:root.own.navod,prvo:root.own.prvo,sud:root.own.sud,uloga:root.own.uloga};
    if(JSON.stringify({count:root.count,edition:root.edition,own,root:root.root,v:root.v})!==dec.decode(h)) fail();
    if (!same(proof,'ordinal,row,siblings') || !Number.isSafeInteger(proof.ordinal) || proof.ordinal < 0 || proof.ordinal >= root.count || !Array.isArray(proof.siblings)) fail();
    const r=proof.row;
    if (!same(r,'edition,held,i,k,storySHA256,t') || r.i !== id || r.edition !== root.edition || typeof r.t !== 'string' || !r.t || typeof r.held !== 'boolean' || !Number.isSafeInteger(r.k) || r.k < 1 || hex(await hash(story)) !== r.storySHA256) fail();
    // Exact scalar canonical object: all keys are literal ASCII and values are typed above.
    const canonical=JSON.stringify({edition:r.edition,held:r.held,i:r.i,k:r.k,storySHA256:r.storySHA256,t:r.t});
    if(`{"ordinal":${proof.ordinal},"row":${canonical},"siblings":${JSON.stringify(proof.siblings)}}`!==dec.decode(p)) fail();
    let digest=await hash(enc.encode('prica-row-v1\0'),enc.encode(canonical)), i=proof.ordinal, n=root.count, pos=0;
    while(n>1){const sibling=unhex(proof.siblings[pos++]); if(i===n-1 && n%2 && hex(sibling)!==hex(digest)) fail(); digest=await hash(enc.encode('prica-node-v1\0'),...(i%2?[sibling,digest]:[digest,sibling])); i=Math.floor(i/2); n=Math.ceil(n/2);}
    if(pos!==proof.siblings.length || hex(digest)!==hex(unhex(root.root))) fail();
    try { data=JSON.parse(dec.decode(story)); } catch (_) { fail(); }
    if(data?.v!==1 || data.i!==id || data.e!==root.edition || data.t!==r.t || !Array.isArray(data.c) || data.c.length+1!==r.k) fail();
    return [{v:1,edition:root.edition,own:root.own,cases:[{i:r.i,t:r.t,k:r.k}]},data];
  }

  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    const params = new win.URLSearchParams(win.location.search);
    const message = $('pr-poruka'), box = $('pr-prica');
    const tr = (text) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(text) : text);
    const latin = (text) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.latin(text) : text);
    // The election silence is read from the clock of izbori-27.js; without it nothing about a candidate is shown.
    const silent = win.DOSIJE_IZBORI27 ? win.DOSIJE_IZBORI27.serverClock(win).silent : async () => true;
    const get = (name) => win.fetch(DIR + name).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    const id = params.get('predmet');
    if (id !== null) story(id); else entry();

    async function story(caseId) {
      let index, data;
      try {
        if (!validId(caseId)) throw new Error('404');
        const proofAnchor = doc.querySelector?.('meta[name="dosije-prica-proof"]');
        if (proofAnchor) {
          const getBytes = async (name, cap) => {
            const response = await win.fetch(DIR+name); if (!response.ok) throw new Error(String(response.status));
            const bytes = new Uint8Array(await response.arrayBuffer()); if (bytes.length>cap) throw new Error('identity'); return bytes;
          };
          [index,data] = await directStory(win,getBytes,caseId,proofAnchor.getAttribute('content'));
        } else {
          // Only an actual old, unsealed HTML edition takes the unchanged v1 path.
          [index, data] = await Promise.all([get('index.json'), get(`${caseId}.json`)]);
        }
        // The directory and story may be cached independently. Only the exact
        // requested case, from this directory edition, can own the reader.
        const matches = Array.isArray(index?.cases) ? index.cases.filter((row) => row?.i === caseId) : [];
        if (index?.v !== 1 || data?.v !== 1 || typeof index.edition !== 'string' || !index.edition
          || matches.length !== 1 || data.i !== caseId || data.e !== index.edition
          || typeof data.t !== 'string' || !data.t || data.t !== matches[0].t
          || !Array.isArray(data.c) || data.c.length + 1 !== matches[0].k) throw new Error('identity');
      } catch (e) {
        message.innerHTML = e.message === '404' ? 'Нема предмета на овој адреси. <a href="prica.html">Нађи предмет</a>.' : e.message === 'identity' ? 'Прича и списак предмета се не поклапају. Освежи страницу.' : 'Прича није учитана. Провери везу и освежи страницу.';
        return;
      }
      if (data.x && await silent()) {
        message.innerHTML = 'Ова прича се не приказује током изборне тишине, до недеље 27. децембра 2026. у 20.00. <a href="prica.html">Друге приче</a>.';
        return;
      }
      message.hidden = true;
      doc.title = `${tr(data.t)} | ${tr('Предмет за два минута')}`;
      const own = index.own, all = data.c.length + 1;
      let now = Math.min(all, Math.max(1, parseInt(params.get('kartica'), 10) || 1)) - 1, text = params.get('tekst') === '1';
      box.setAttribute('aria-label', data.t);
      box.innerHTML = `<div class="pr-progress" role="progressbar" aria-label="Картица" aria-valuemin="1" aria-valuemax="${all}">${'<i></i>'.repeat(all)}</div>
        <div class="pr-track" id="pr-track">${data.c.map((c, n) => cardHTML(data, own, c, n, all)).join('')}${lastHTML(data, all - 1, false)}</div>
        <div class="pr-tools" role="group" aria-label="Кретање кроз причу">
          <button type="button" data-do="pre" aria-label="Претходна картица">‹<span> Назад</span></button>
          <button type="button" data-do="slika" aria-label="Слика за дељење" class="pr-soft"><span class="pr-long">Слика за дељење</span><span class="pr-short">Слика</span></button>
          <button type="button" data-do="tekst" class="pr-soft" aria-pressed="false" aria-label="Читај као текст"></button>
          <button type="button" data-do="posle" aria-label="Следећа картица"><span>Даље </span>›</button></div>
        <p class="pr-sr" id="pr-javi" aria-live="polite"></p>`;
      const track = $('pr-track'), list = [...track.children], bar = box.querySelector('.pr-progress');
      const calm = win.matchMedia('(prefers-reduced-motion: reduce)');
      const button = (what) => box.querySelector(`.pr-tools [data-do="${what}"]`);
      const forcedScript = params.get('pismo');
      const explicitScript = forcedScript === 'lat' || forcedScript === 'cyr';
      function address(withCard, withText = true) {
        const q = new win.URLSearchParams({ predmet: caseId });
        if (withCard && now) q.set('kartica', now + 1);
        if (withText && text) q.set('tekst', '1');
        // Keep only the supported explicit writing-script choice from this link.
        // If the reader changes it, the link follows the current visible script.
        if (explicitScript) {
          const current = win.DOSIJE_PISMO?.script;
          q.set('pismo', current === 'lat' || current === 'cyr' ? current : forcedScript);
        }
        return `prica.html?${q}`;
      }
      function mark(speak) {
        list.forEach((el, n) => { el.inert = !text && n !== now; });
        [...bar.children].forEach((el, n) => el.classList.toggle('on', n <= now));
        bar.setAttribute('aria-valuenow', now + 1);
        bar.setAttribute('aria-valuetext', `Картица ${now + 1} од ${all}`);
        button('pre').disabled = now === 0; button('posle').disabled = now === all - 1;
        win.history.replaceState(null, '', address(true));
        if (speak) $('pr-javi').textContent = `Картица ${now + 1} од ${all}: ${list[now].querySelector('h1,h2').textContent}`;
      }
      function go(n, smooth = true) {
        now = Math.min(all - 1, Math.max(0, n));
        track.scrollTo({ left: now * track.clientWidth, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
        list[now].scrollTop = 0;
        mark(true);
      }
      function mode() {
        doc.body.classList.toggle('pr-on', !text);
        button('tekst').setAttribute('aria-pressed', String(text));
        button('tekst').innerHTML = `<span class="pr-long">Читај ${text ? 'по картицама' : 'као текст'}</span><span class="pr-short">${text ? 'Картице' : 'Текст'}</span>`;
        if (!text) track.scrollTo({ left: now * track.clientWidth, behavior: 'instant' });
        mark(false);
        if (text && now) list[now].scrollIntoView();
      }
      let timer = 0;
      track.addEventListener('scroll', () => {
        win.clearTimeout(timer);
        timer = win.setTimeout(() => {
          if (text || !track.clientWidth) return;
          const n = Math.round(track.scrollLeft / track.clientWidth);
          if (n !== now) { now = Math.min(all - 1, Math.max(0, n)); mark(true); }
        }, 90);
      }, { passive: true });
      win.addEventListener('resize', () => { if (!text) track.scrollTo({ left: now * track.clientWidth, behavior: 'instant' }); });
      if (explicitScript) {
        const routePath = new win.URL(win.location.href).pathname;
        win.addEventListener('dosije-pismo', () => {
          const current = new win.URL(win.location.href);
          if (current.pathname === routePath && current.searchParams.get('predmet') === caseId) win.history.replaceState(null, '', address(true));
        });
      }
      doc.addEventListener('keydown', (e) => {
        if (text || e.altKey || e.ctrlKey || e.metaKey || $('pr-slika').open) return;
        const to = { ArrowRight: now + 1, ArrowLeft: now - 1, PageDown: now + 1, PageUp: now - 1, Home: 0, End: all - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); go(to);
      });
      box.addEventListener('click', (e) => {
        const what = e.target.closest('[data-do]')?.dataset.do;
        if (what === 'pre') go(now - 1);
        else if (what === 'posle') go(now + 1);
        else if (what === 'tekst') { text = !text; mode(); }
        else if (what === 'slika') picture(data, own, now, address(true));
        else if (what === 'link') copy(new win.URL(address(false, false), win.location.href).href, e.target.closest('button').querySelector('span'));
      });
      mode();
      // The address for a news reader is shown only when the edition has one for this case.
      win.fetch('feeds/index.json').then((r) => (r.ok ? r.json() : null)).then((f) => {
        const has = f?.slucaj && (Array.isArray(f.slucaj) ? f.slucaj.includes(caseId) : Object.hasOwn(f.slucaj, caseId));
        if (has) { const old = list[all - 1]; old.insertAdjacentHTML('beforebegin', lastHTML(data, all - 1, true)); list[all - 1] = old.previousElementSibling; old.remove(); mark(false); }
      }).catch(() => {});
    }

    async function copy(value, note) {
      try { await win.navigator.clipboard.writeText(value); note.textContent = tr('Адреса је копирана.'); } catch { note.textContent = value; }
    }
    function picture(data, own, n, path) {
      const dialog = $('pr-slika'), p = pictureText(data, own, n), link = new win.URL(path, win.location.href);
      link.searchParams.delete('tekst');
      dialog.innerHTML = `<h2 id="pr-slika-naslov">Слика за дељење</h2><canvas role="img" aria-label="${esc([p.title, p.label, p.head, p.text, p.caution, p.source].filter(Boolean).join('. '))}"></canvas>
        <div class="pr-tools"><button type="button" data-pic="send" hidden>Подели</button><button type="button" data-pic="save">Преузми слику</button>
        <button type="button" class="pr-soft" data-pic="link">Копирај адресу</button><button type="button" class="pr-soft" data-pic="close">Затвори</button></div><p class="pr-muted" role="status"></p>`;
      const canvas = dialog.querySelector('canvas'), note = dialog.querySelector('[role="status"]');
      draw(canvas, p, link.href, tr);
      let file = null;
      canvas.toBlob((blob) => {
        if (!blob) return;
        file = new win.File([blob], `dosije-${data.i}-${n + 1}.png`, { type: 'image/png' });
        try { dialog.querySelector('[data-pic="send"]').hidden = !win.navigator.canShare?.({ files: [file] }); } catch { /* download stays */ }
      }, 'image/png');
      dialog.onclick = async (e) => {
        const what = e.target.closest('[data-pic]')?.dataset.pic;
        if (what === 'close' || e.target === dialog) dialog.close();
        else if (what === 'link') copy(link.href, note);
        else if (what === 'save' && file) {
          const a = doc.createElement('a'); a.href = win.URL.createObjectURL(file); a.download = file.name; a.click();
          win.setTimeout(() => win.URL.revokeObjectURL(a.href), 5000);
          note.textContent = tr('Слика је преузета.');
        } else if (what === 'send' && file) {
          try { await win.navigator.share({ files: [file], title: tr(p.title), text: `${tr(p.title)} ${link.href}` }); } catch (err) { if (err.name !== 'AbortError') note.textContent = tr('Дељење није успело. Преузми слику.'); }
        }
      };
      dialog.showModal();
    }

    async function entry() {
      const holder = $('pr-ulaz'), input = $('pr-q'), found = $('pr-nadjeno'), count = $('pr-broj'), place = params.get('mesto') || '';
      let index;
      try { index = await get('index.json'); } catch { message.textContent = 'Приче нису учитане. Провери везу и освежи страницу.'; return; }
      message.hidden = true; box.hidden = true; holder.hidden = false;
      const href = (c) => `prica.html?predmet=${encodeURIComponent(c.i)}`;
      const row = (c, note) => `<li><a href="${href(c)}"><b>${esc(c.t)}</b><span>${esc(note || [c.m.join(', '), c.y].filter(Boolean).join(' · '))}</span></a></li>`;
      const by = new Map(index.cases.map((c) => [c.i, c])), s = shelves(index), today = by.get(storyOfDay(index, belgradeDay(win.Date.now())));
      const agoText = (c) => `Запис од ${longDay(c.d)} ${c.n ? `Од тада ${days(c.n)}.` : ''}`;
      $('pr-police').innerHTML = `${today ? `<section class="pr-today" aria-labelledby="pr-danas"><p class="pr-kicker" id="pr-danas">Данашња прича</p><h2><a href="${href(today)}">${esc(today.t)}</a></h2><p>${esc(today.u)}</p>
          <p><a class="pr-go" href="${href(today)}">Прелистај, ${cards(today.k)}</a></p><p class="pr-muted">Бира се по датуму, редом кроз све потпуне приче. Избор није оцена важности.</p></section>` : ''}
        <section aria-labelledby="pr-novo"><h2 id="pr-novo">Најновији запис</h2><ul class="pr-list">${s.newest.map((c) => row(c, agoText(c))).join('')}</ul></section>
        <section aria-labelledby="pr-ceka"><h2 id="pr-ceka">Најдуже без новог записа</h2><p class="pr-muted">Предмети без окончаног поступка у запису. Дани се броје до издања од ${longDay(index.edition)} Новији догађај можда постоји, али га овде нема.</p><ul class="pr-list">${s.waiting.map((c) => row(c, agoText(c))).join('')}</ul></section>
        <section aria-labelledby="pr-mesta"><h2 id="pr-mesta">По месту</h2><label for="pr-mesto">Изабери општину или град</label><select id="pr-mesto"><option value="">Изабери</option>${s.places.map(([name, rows]) => `<option value="${esc(name)}"${name === place ? ' selected' : ''}>${esc(name)} (${rows.length})</option>`).join('')}</select><ul class="pr-list" id="pr-u-mestu"></ul></section>`;
      const select = $('pr-mesto');
      const remember = (key, value) => { const q = new win.URLSearchParams(win.location.search); if (value) q.set(key, value); else q.delete(key); win.history.replaceState(null, '', `prica.html${q.size ? `?${q}` : ''}`); };
      const drawPlace = () => { const rows = s.places.find((p) => p[0] === select.value)?.[1] || []; $('pr-u-mestu').innerHTML = rows.map((c) => row(c, c.u)).join(''); };
      select.addEventListener('change', () => { remember('mesto', select.value); drawPlace(); });
      drawPlace();
      const hold = await silent();
      const search = () => {
        const rows = find(index, input.value, latin, hold);
        count.textContent = rows === null ? '' : rows.length ? `Нађено: ${rows.length}${rows.length > 20 ? ', приказано 20' : ''}` : 'Нема предмета са тим речима. Пробај краћу реч.';
        found.innerHTML = (rows || []).slice(0, 20).map((c) => row(c)).join('');
      };
      input.value = params.get('q') || '';
      input.addEventListener('input', () => { remember('q', input.value.trim()); search(); });
      $('pr-trazi').addEventListener('submit', (e) => { e.preventDefault(); search(); });
      search();
    }
  }
  return { validId, day, longDay, days, cards, belgradeDay, storyOfDay, shelves, find, pictureText, wrap, draw, cardHTML, lastHTML, directStory, start };
});
