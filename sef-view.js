/* „Сеф за доказе": the page. Files stay as handles to the reader's own disk and are read only while they are worked on.
   Nothing is stored, sent, or written into the address or the title. „Обриши све" and leaving the page drop everything. */
(() => {
  'use strict';
  const E = window.DOSIJE_SEF, $ = (id) => document.getElementById(id);
  const tr = (s) => (window.DOSIJE_PISMO ? window.DOSIJE_PISMO.text(s) : s);
  let items = [], run = 0, last = 0, packageRevision = 0, busy = Promise.resolve(), canvasWorks = null;
  const links = new Set();
  const packageChanged = () => { packageRevision += 1; };
  const MAX_ITEMS = 200, MANY_PIXELS = 100e6;

  function el(tag, props, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'class') node.className = v; else if (k === 'on') for (const [name, f] of Object.entries(v)) node.addEventListener(name, f);
      else if (k in node && typeof v !== 'string') node[k] = v; else if (v !== undefined && v !== false) node.setAttribute(k, v);
    }
    node.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
    return node;
  }
  const own = (text) => el('span', {translate: 'no'}, text);
  const link = (blob) => { const u = URL.createObjectURL(blob); links.add(u); return u; };
  const drop = (u) => { if (u && links.delete(u)) URL.revokeObjectURL(u); };
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many; };
  const say = (text, id = 'sf-poruka') => { $(id).textContent = text; };
  const breath = () => new Promise((r) => { setTimeout(r, 20); });
  function save(blob, name) {
    const u = link(blob), a = el('a', {href: u, download: name});
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => drop(u), 60000);
  }

  // ---------- adding ----------
  function add(list) {
    const files = [...list], mine = run;
    if (!files.length) return;
    busy = busy.then(async () => {
      const refused = [];
      let added = 0;
      for (const file of files) {
        if (mine !== run) return;
        if (file.size > E.MAX_FILE) { refused.push([file.name, 'има више од 100 MB']); continue; }
        if (!file.size) { refused.push([file.name, 'је празна']); continue; }
        if (items.length >= MAX_ITEMS) { refused.push([file.name, 'прелази границу од 200 датотека']); continue; }
        say(`Читам датотеку ${added + refused.length + 1} од ${files.length}…`);
        await breath();
        const x = {id: last += 1, file, name: file.name, size: file.size, added: Date.now(), note: '', boxes: [], rows: [], left: [], copy: null, withCopy: true, withOriginal: false, small: false};
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          x.kind = E.kindOf(bytes);
          x.hash = await E.sha256(bytes);
          if (mine !== run) return;
          if (items.some((y) => y.hash === x.hash)) { refused.push([file.name, 'је већ додата']); continue; }
          await study(x, bytes);
        } catch (e) { refused.push([file.name, 'не може да се прочита']); continue; }
        if (mine !== run) return;
        items.push(x); if (logBox.checked || ready(x) && x.withCopy || x.withOriginal) packageChanged(); added += 1;
        $('sf-stavke').append(card(x));
        refresh();
      }
      if (mine !== run) return;
      const node = $('sf-poruka');
      node.replaceChildren(`${added ? `${plural(added, 'Додата је', 'Додате су', 'Додато је')} ${added} ${plural(added, 'датотека', 'датотеке', 'датотека')}.` : 'Ништа није додато.'}`,
        ...refused.flatMap(([name, why]) => [' ', own(name), ` ${why}.`]));
    });
  }
  const PICTURE = {jpeg: 1, png: 1, webp: 1};
  async function study(x, bytes) {
    if (PICTURE[x.kind]) {
      const r = await E.readImage(bytes, x.kind);
      Object.assign(x, {sort: 'slika', rows: r.rows, hidden: r.hidden, lossy: r.lossy, broken: !r.whole});
      try { await picture(x); } catch (e) { x.trouble = problem(e); }
    } else if (x.kind === 'pdf') { const r = await E.readPdf(bytes); Object.assign(x, {sort: 'pdf', rows: r.rows, locked: r.locked}); }
    else if (x.kind === 'zip') {
      x.sort = 'drugo';
      try {
        const r = await E.readOffice(bytes);
        if (r.office) { x.rows = r.rows; x.sort = r.word ? 'word' : 'office'; }
      } catch (e) { x.sort = 'drugo'; }
      if (x.sort === 'word') {
        try { const r = await E.cleanDocx(bytes); x.left = r.left; await keep(x, r.bytes, 'dokument', 'docx', 0); } catch (e) { x.trouble = problem(e); }
      }
    } else x.sort = 'drugo';
  }
  const problem = (e) => ({makro: 'Документ има програм (макро) или дигитални потпис. Чишћење би га покварило, па није рађено.', platno: 'Овај прегледач не дозвољава страни да прочита нацртану слику, па покривање овде не може да ради. Тако се понаша Tor Browser. Пробај у другом прегледачу.',
    velika: 'Слика је превелика за овај уређај. Изабери мању копију или други уређај.', provera: 'Провера чисте копије није прошла, па је страна није задржала.' }[e && e.message] || 'Ову датотеку страна није успела поуздано да очисти.');
  async function keep(x, bytes, stem, ext, covered) {
    if (x.copy) drop(x.copy.view);
    x.copy = {blob: new Blob([bytes], {type: {jpg: 'image/jpeg', png: 'image/png'}[ext] || 'application/octet-stream'}), name: `${stem}-${x.id}.${ext}`, size: bytes.length, hash: await E.sha256(bytes), made: Date.now(), covered};
    x.stale = false;
  }

  // ---------- pictures ----------
  async function open(blob) {
    const u = link(blob), img = new Image();
    try { img.src = u; await img.decode(); if (!img.naturalWidth) throw new Error('velika'); return img; } catch (e) { throw new Error('velika'); } finally { drop(u); }
  }
  function sheet(w, h) {
    const c = el('canvas', {width: w, height: h}), g = c.getContext('2d');
    if (!g) throw new Error('velika');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1);
    if (g.getImageData(0, 0, 1, 1).data[3] !== 255) throw new Error('velika');
    g.clearRect(0, 0, 1, 1);
    return [c, g];
  }
  /* Some browsers answer with noise when a page reads a canvas back. Then a drawn copy would be worthless. */
  function canvasOk() {
    if (canvasWorks !== null) return canvasWorks;
    const c = el('canvas', {width: 16, height: 16}), g = c.getContext('2d');
    for (let i = 0; i < 256; i += 1) { g.fillStyle = `rgb(${i},${255 - i},${(i * 7) % 256})`; g.fillRect(i % 16, i >> 4, 1, 1); }
    const d = g.getImageData(0, 0, 16, 16).data;
    canvasWorks = true;
    for (let i = 0; i < 256; i += 1) if (Math.abs(d[i * 4] - i) > 1 || Math.abs(d[i * 4 + 1] - 255 + i) > 1) canvasWorks = false;
    return canvasWorks;
  }
  const cover = (g, boxes, w, h) => { g.fillStyle = '#000'; for (const b of boxes) { const p = E.toPixels(b, w, h); g.fillRect(p.x, p.y, p.w, p.h); } };
  async function picture(x) {
    const boxes = x.boxes.map((b) => ({...b}));
    if (!canvasOk()) {
      if (boxes.length || x.small || x.kind === 'webp') throw new Error('platno');
      const bytes = E.stripImage(new Uint8Array(await x.file.arrayBuffer()), x.kind);
      if (!await E.isBare(bytes)) throw new Error('provera');
      await keep(x, bytes, 'slika', x.kind === 'png' ? 'png' : 'jpg', 0);
      x.how = 'Скривени подаци су изрезани, а сама слика није поново нацртана, јер овај прегледач то не дозвољава. Ако је окренута на страну, то је зато што је и податак о положају уклоњен.';
      return;
    }
    const img = await open(x.file), w = img.naturalWidth, h = img.naturalHeight;
    if (w * h > MANY_PIXELS) throw new Error('velika');
    let [c, g] = sheet(w, h);
    if (x.lossy) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
    g.drawImage(img, 0, 0, w, h);
    cover(g, boxes, w, h);
    const part = x.small ? Math.min(1, 2000 / Math.max(w, h)) : 1;
    if (part < 1) {
      const sw = Math.max(1, Math.round(w * part)), sh = Math.max(1, Math.round(h * part)), [c2, g2] = sheet(sw, sh);
      g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, sw, sh); cover(g2, boxes, sw, sh);
      c.width = 0; [c, g] = [c2, g2];
    }
    const type = x.lossy ? 'image/jpeg' : 'image/png', blob = await new Promise((r) => { c.toBlob(r, type, 0.92); });
    const cw = c.width, ch = c.height;
    c.width = 0;
    if (!blob) throw new Error('velika');
    const bytes = E.stripImage(new Uint8Array(await blob.arrayBuffer()));
    if (!await E.isBare(bytes)) throw new Error('provera');
    const again = await open(new Blob([bytes], {type}));                              // what the recipient will see, read back
    if (again.naturalWidth !== cw || again.naturalHeight !== ch) throw new Error('provera');
    if (boxes.length) {
      const [c3, g3] = sheet(cw, ch);
      g3.drawImage(again, 0, 0);
      for (const b of boxes) { const p = E.toPixels(b, cw, ch); if (p.w > 0 && p.h > 0 && !E.isFlat(g3.getImageData(p.x, p.y, p.w, p.h).data, p.w, p.h, !x.lossy)) throw new Error('provera'); }
      c3.width = 0;
    }
    await keep(x, bytes, 'slika', x.lossy ? 'jpg' : 'png', boxes.length);
    x.how = `Слика је поново нацртана, ${cw} × ${ch} пиксела, без иједног додатног податка.${boxes.length ? ' Покривени делови су прочитани из готове копије: у њима је само црна боја.' : ''}`;
  }

  // ---------- one file ----------
  function facts(rows) {
    const dl = el('dl', {class: 'sf-facts'});
    for (const [key, title] of E.GROUPS) for (const r of rows.filter((y) => y[0] === key)) dl.append(el('dt', {}, r[1] || title), el('dd', key === 'ostalo' ? {} : {translate: 'no'}, r[2]));
    return dl;
  }
  const LEFT = {ime: ['Име и даље пише у самом тексту: ', '.'], putanja: ['Остала је путања са рачунара, на пример у вези до друге датотеке.', ''], deo: ['Није прегледан уграђен део: ', '.'], komentari: ['Текст коментара је остао. Имена аутора су замењена бројевима.', ''], izmene: ['Праћене измене су остале. Виде се и обрисане речи.', '']};
  function summary(x) {
    const danger = x.rows.filter((r) => r[0] !== 'ostalo' && r[0] !== 'program').length;
    if (x.sort === 'slika') return x.rows.length ? (danger ? 'У слици су сакривени и ови подаци:' : 'У слици постоје додатни записи:') : x.hidden ? 'У слици има додатних записа које страна не уме да прочита.' : 'У слици нема скривених података које страна препознаје.';
    if (x.sort === 'pdf') return x.locked ? 'PDF је заштићен, па подаци о аутору не могу да се прочитају.' : x.rows.length ? 'У PDF-у пише и ово:' : 'У PDF-у нису нађени подаци о аутору. То не значи да их нема.';
    if (x.sort === 'word' || x.sort === 'office') return x.rows.length ? 'У документу пише и ово:' : 'У документу нису нађени подаци о аутору.';
    return 'Страна не уме да прочита шта је скривено у овој врсти датотеке.';
  }
  function card(x) {
    const node = el('article', {class: 'sf-card', id: `sf-k-${x.id}`, tabindex: '-1', 'aria-label': `Датотека ${x.id}`});
    paint(x, node);
    return node;
  }
  function redraw(x) { const node = $(`sf-k-${x.id}`); if (node) paint(x, node); refresh(); }
  function paint(x, node) {
    const ok = x.copy && !x.stale, note = el('textarea', {id: `sf-b-${x.id}`, rows: '3', autocomplete: 'off', maxlength: '4000', on: {input: (e) => { if (x.note !== e.target.value && logBox.checked) packageChanged(); x.note = e.target.value; }}});
    note.value = x.note;
    const body = [el('h3', {}, own(x.name)), el('p', {}, el('span', {class: `sf-tag ${ok ? 'good' : 'bad'}`}, ok ? 'Чиста копија је спремна' : x.stale ? 'Направи копију поново' : 'Није очишћено'), el('span', {class: 'sf-muted'}, ` ${E.bytesText(x.size)}`)),
      el('p', {}, summary(x)), x.rows.length ? facts(x.rows) : null];
    if (x.trouble) body.push(el('p', {class: 'sf-warn'}, x.trouble));
    if (x.sort === 'pdf') body.push(el('p', {class: 'sf-warn'}, el('b', {}, 'Ова страна не чисти PDF.'), ' Аутор, датуми, раније верзије и скривени слојеви остају у њему. Црни правоугаоник нацртан преко текста у PDF-у често не брише текст испод. Сигурније је да отвориш страницу, направиш снимак екрана и додаш ту слику овде.'));
    if (x.sort === 'office') body.push(el('p', {class: 'sf-warn'}, el('b', {}, 'Није очишћено.'), ' Од докумената страна чисти само Word (.docx). Направи снимак екрана онога што желиш да предаш и додај ту слику.'));
    if (x.sort === 'drugo') body.push(el('p', {class: 'sf-warn'}, el('b', {}, 'Није очишћено.'), ' Ова врста датотеке може да садржи место, време, уређај и имена. Глас и позадина на снимку могу да открију ко снима. Слику у другом облику (на пример HEIC) сачувај као JPEG па је додај поново.'));
    if (x.broken) body.push(el('p', {class: 'sf-warn'}, 'Датотека је оштећена или непотпуна. Провери да ли се види цела слика.'));
    if (x.sort === 'slika') body.push(coverer(x));
    if (ok) body.push(result(x));
    body.push(el('label', {for: note.id}, 'Твоја белешка: где, када и како је датотека настала и како је дошла до тебе'), note,
      el('p', {class: 'sf-muted'}, 'Белешка иде у дневник. Не пиши ништа што одаје тебе ако то не желиш.'),
      el('details', {}, el('summary', {}, 'Отисак и време'), el('p', {}, 'Оригинал: ', el('span', {class: 'sf-hash', translate: 'no'}, x.hash)), ok ? el('p', {}, 'Чиста копија: ', el('span', {class: 'sf-hash', translate: 'no'}, x.copy.hash)) : null, el('p', {}, `Додато: ${E.utc(x.added)}`)),
      el('button', {type: 'button', on: {click: () => remove(x)}}, 'Уклони са стране'));
    node.replaceChildren(...body.filter(Boolean));
  }
  function result(x) {
    const box = el('div', {}, el('h4', {}, 'Чиста копија'));
    if (x.sort === 'slika') { if (!links.has(x.copy.view)) x.copy.view = link(x.copy.blob); box.append(el('img', {class: 'sf-result', src: x.copy.view, alt: 'Чиста копија слике'}), el('p', {class: 'sf-muted'}, x.how || '')); }
    if (x.sort === 'word') {
      box.append(el('p', {}, 'Уклоњени су подаци о документу, имена у коментарима и праћеним изменама, датуми измена и скривени подаци у сликама. Текст није мењан. Отвори копију и провери је пре него што је даш.'));
      if (x.left.length) box.append(el('p', {}, el('b', {}, 'Шта је остало:')), el('ul', {class: 'sf-list'}, x.left.map(([kind, what]) => el('li', {}, LEFT[kind][0], what ? own(what) : '', LEFT[kind][1]))));
    }
    box.append(el('div', {class: 'sf-row'}, el('button', {type: 'button', on: {click: () => save(x.copy.blob, x.copy.name)}}, 'Преузми чисту копију'), el('span', {class: 'sf-muted'}, own(x.copy.name), `, ${E.bytesText(x.copy.size)}`)));
    return box;
  }
  function remove(x) {
    if (logBox.checked || ready(x) && x.withCopy || x.withOriginal) packageChanged();
    if (x.copy) drop(x.copy.view);
    items = items.filter((y) => y !== x);
    const node = $(`sf-k-${x.id}`); if (node) node.remove();
    refresh(); say('Датотека је уклоњена са стране. На твом уређају је и даље.');
    (items.length ? $('sf-pregled') : $('sf-biraj')).focus();
  }

  // ---------- covering ----------
  function coverer(x) {
    const d = el('details', {class: 'sf-cover', open: !!x.editing, on: {toggle: () => { x.editing = d.open; if (d.open && !d.dataset.on) { d.dataset.on = '1'; editor(x, d); } }}}, el('summary', {}, 'Покриј део слике'));
    return d;
  }
  async function editor(x, d) {
    let img;
    try { img = await open(x.file); } catch (e) { d.append(el('p', {class: 'sf-warn'}, problem(e))); return; }
    const w = img.naturalWidth, h = img.naturalHeight, part = Math.min(1, 1800 / Math.max(w, h));
    const c = el('canvas', {width: Math.max(1, Math.round(w * part)), height: Math.max(1, Math.round(h * part)), role: 'img', 'aria-label': 'Слика на којој покриваш делове'});
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const stage = el('div', {class: 'sf-stage'}, c), pane = el('div', {class: 'sf-window'}, stage), count = el('p', {class: 'sf-muted', role: 'status'});
    const limit = (v, a, b) => Math.max(a, Math.min(b, v));
    const place = (b, node) => { node.style.left = `${b.x * 100}%`; node.style.top = `${b.y * 100}%`; node.style.width = `${b.w * 100}%`; node.style.height = `${b.h * 100}%`; };
    /* A change makes the ready copy worthless at once, so an uncovered copy can never leave by mistake. */
    const changed = () => {
      if (logBox.checked || x.withCopy) packageChanged();
      if (!x.stale && x.copy) { x.stale = true; const card = $(`sf-k-${x.id}`), old = card.querySelector('.sf-result'); if (old) old.parentElement.remove(); const tag = card.querySelector('.sf-tag'); tag.className = 'sf-tag bad'; tag.textContent = 'Направи копију поново'; refresh(); }
      count.textContent = x.boxes.length ? `Означено делова: ${x.boxes.length}. Важи тек кад направиш копију.` : 'Ниједан део није означен.';
    };
    const point = (e) => { const r = stage.getBoundingClientRect(); return [limit((e.clientX - r.left) / r.width, 0, 1), limit((e.clientY - r.top) / r.height, 0, 1)]; };
    function show(b) {
      const node = el('button', {type: 'button', class: 'sf-box', 'aria-label': 'Покривени део. Стрелице га померају, Shift и стрелице мењају величину, Delete га уклања.'});
      place(b, node);
      node.addEventListener('keydown', (e) => {
        const move = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); x.boxes = x.boxes.filter((y) => y !== b); node.remove(); changed(); (stage.querySelector('.sf-box') || adder).focus(); return; }
        if (!move) return;
        e.preventDefault();
        const s = e.ctrlKey ? 0.002 : 0.01;
        if (e.shiftKey) { b.w = limit(b.w + move[0] * s, 0.005, 1 - b.x); b.h = limit(b.h + move[1] * s, 0.005, 1 - b.y); }
        else { b.x = limit(b.x + move[0] * s, 0, 1 - b.w); b.y = limit(b.y + move[1] * s, 0, 1 - b.h); }
        place(b, node); changed();
      });
      node.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        e.stopPropagation(); node.setPointerCapture(e.pointerId);
        const [px, py] = point(e), from = {...b};
        node.onpointermove = (m) => { const [mx, my] = point(m); b.x = limit(from.x + mx - px, 0, 1 - b.w); b.y = limit(from.y + my - py, 0, 1 - b.h); place(b, node); if (b.x !== from.x || b.y !== from.y) changed(); };
        node.onpointerup = node.onpointercancel = () => { node.onpointermove = node.onpointerup = node.onpointercancel = null; if (b.x !== from.x || b.y !== from.y) changed(); };
      });
      stage.append(node);
      return node;
    }
    stage.addEventListener('pointerdown', (e) => {
      if (e.button || stage.classList.contains('move')) return;
      e.preventDefault(); stage.setPointerCapture(e.pointerId);
      const [px, py] = point(e), b = {x: px, y: py, w: 0, h: 0}, node = show(b);
      stage.onpointermove = (m) => { const [mx, my] = point(m); b.x = Math.min(px, mx); b.y = Math.min(py, my); b.w = Math.abs(mx - px); b.h = Math.abs(my - py); place(b, node); };
      const end = (keepIt) => () => { stage.onpointermove = stage.onpointerup = stage.onpointercancel = null; const r = stage.getBoundingClientRect(); if (keepIt && b.w * r.width > 4 && b.h * r.height > 4) { x.boxes.push(b); changed(); } else node.remove(); };
      stage.onpointerup = end(true); stage.onpointercancel = end(false);
    });
    const adder = el('button', {type: 'button', on: {click: () => { const b = {x: 0.35, y: 0.4, w: 0.3, h: 0.2}; x.boxes.push(b); const node = show(b); changed(); node.focus({preventScroll: true}); }}}, 'Додај правоугаоник');
    const zoom = el('select', {id: `sf-u-${x.id}`, on: {change: () => { stage.style.width = `${zoom.value}%`; }}}, ...[['100', 'цела'], ['200', '2 пута'], ['400', '4 пута']].map(([v, t]) => el('option', {value: v}, t)));
    const mode = el('input', {type: 'checkbox', on: {change: () => stage.classList.toggle('move', mode.checked)}});
    const small = el('input', {type: 'checkbox', checked: x.small, on: {change: () => { x.small = small.checked; changed(); }}});
    x.boxes.forEach(show);
    const make = el('button', {type: 'button', class: 'sf-main', on: {click: () => remake(x, make)}}, 'Направи чисту копију');
    d.append(el('p', {}, 'Превуци преко онога што не сме да се види: лица, имена, таблице, бројеви. Покрива се пуном црном бојом. Замагљење не нудимо, јер се замагљен текст или лице понекад могу поново препознати.'),
      el('div', {class: 'sf-row'}, adder, el('button', {type: 'button', on: {click: () => { x.boxes = []; stage.querySelectorAll('.sf-box').forEach((n) => n.remove()); changed(); }}}, 'Уклони све')),
      el('label', {for: zoom.id}, 'Увећање'), zoom, el('label', {class: 'sf-check'}, mode, el('span', {}, 'Помери увећану слику уместо цртања')), pane, count,
      el('label', {class: 'sf-check'}, small, el('span', {}, 'Смањи копију на највише 2000 пиксела', el('small', {}, 'Мања датотека и мање ситних трагова сензора. Ситан текст може да постане нечитљив.'))), make);
    count.textContent = x.boxes.length ? `Означено делова: ${x.boxes.length}.` : 'Ниједан део није означен.';
  }
  function remake(x, button) {
    const mine = run;
    button.disabled = true; say('Правим чисту копију…');
    busy = busy.then(async () => {
      await breath();
      if (mine !== run || !items.includes(x)) return;
      const want = JSON.stringify([x.boxes, x.small]);
      x.trouble = '';
      try { await picture(x); if (JSON.stringify([x.boxes, x.small]) !== want) x.stale = true; } catch (e) { x.stale = false; if (x.copy) drop(x.copy.view); x.copy = null; x.trouble = problem(e); }
      if (mine !== run || !items.includes(x)) return;
      if (logBox.checked || x.withCopy) packageChanged();
      redraw(x); say(x.copy && !x.stale ? 'Чиста копија је спремна и проверена.' : 'Копија није направљена.');
      $(`sf-k-${x.id}`).focus();
    });
  }

  // ---------- lists under the cards ----------
  const ready = (x) => x.copy && !x.stale;
  function refresh() {
    for (const id of ['sf-pregled', 'sf-dnevnik', 'sf-paket', 'sf-traka']) $(id).hidden = !items.length;
    $('sf-broj').textContent = `У овој страни: ${items.length} ${plural(items.length, 'датотека', 'датотеке', 'датотека')}`;
    const pick = (x, key, name, label, extra) => { const box = el('input', {type: 'checkbox', checked: x[key], on: {change: () => { if (x[key] !== box.checked) packageChanged(); x[key] = box.checked; }}}); return el('label', {class: 'sf-check'}, box, el('span', {}, label, own(name), extra ? el('small', {}, extra) : null)); };
    $('sf-izbor').replaceChildren(...items.map((x) => el('div', {class: 'sf-pick'},
      ready(x) ? pick(x, 'withCopy', x.copy.name, 'Чиста копија: ') : null,
      pick(x, 'withOriginal', x.name, 'Оригинал: ', ready(x) ? 'Са свим скривеним подацима' : 'Није очишћено. У пакет иде онако како јесте.'))),
    el('div', {class: 'sf-pick'}, el('label', {class: 'sf-check'}, logBox, el('span', {}, 'Дневник', el('small', {}, 'Отисци, имена оригинала и твоје белешке')))));
  }
  const logBox = el('input', {type: 'checkbox', checked: true, on: {change: packageChanged}});
  const logText = () => tr2(E.logText(items.map((x) => ({...x, copy: ready(x) ? x.copy : null})), Date.now()));
  /* The script switch changes the words of the page, never a name or a note: they stay as the reader wrote them. */
  function tr2(text) {
    if (!window.DOSIJE_PISMO || window.DOSIJE_PISMO.script !== 'lat') return text;
    const kept = [], hide = (s) => { kept.push(s); return `\u0001${kept.length - 1}\u0002`; };
    const marked = text.split('\n').map((line) => (/^ {6}/.test(line) ? hide(line) : line.replace(/^(\d+\. Оригинал: |   Чиста копија: |   Где, када и како је настао: )(?!не постоји$|није наведено$)(.*)$/, (_, a, b) => a + hide(b)))).join('\n');
    return tr(marked).replace(/\u0001(\d+)\u0002/g, (_, i) => kept[+i]);
  }
  $('sf-dnevnik-txt').addEventListener('click', () => save(new Blob([`\ufeff${logText()}`], {type: 'text/plain;charset=utf-8'}), 'dnevnik.txt'));

  // ---------- passphrase and package ----------
  const field = $('sf-lozinka');
  function phrase(mine) {
    $('sf-lozinka-blok').hidden = false;
    field.value = mine ? '' : E.suggest(7);
    $('sf-lozinka-n').textContent = mine ? 'Твоја лозинка' : 'Предложена лозинка';
    $('sf-lozinka-kako').textContent = mine ? 'Најмање шест различитих речи, или најмање 20 различитих и неповезаних знакова. Не користи стих, пословицу, имена ни датуме. Људи бирају предвидљиво, па је предложена лозинка сигурнија.'
      : `Седам речи насумично изабраних у твом прегледачу са списка од ${E.WORDS.length} речи. То је око ${E.bits(7)} бита случајности. Препиши их тачно, са размацима. Ако промениш иједну реч, ова процена више не важи.`;
    if (mine) field.focus();
  }
  $('sf-predlozi').addEventListener('click', () => phrase(false));
  $('sf-svoja').addEventListener('click', () => phrase(true));
  const tell = (t) => say(t, 'sf-paket-poruka');
  $('sf-zakljucaj').addEventListener('click', () => {
    const mine = run, button = $('sf-zakljucaj');
    if (button.disabled) return;
    if ($('sf-lozinka-blok').hidden) phrase(false);
    const why = E.weakness(field.value);
    if (why) { tell(why === 'prazna' ? 'Упиши лозинку или узми предложену.' : 'Ова лозинка је преслаба, па пакет није направљен. Узми предложену, или упиши најмање шест различитих речи.'); field.focus(); return; }
    const lozinka = field.value, chosen = items.flatMap((x) => [ready(x) && x.withCopy ? [x.copy.blob, x.copy.name, x.copy.hash] : null, x.withOriginal ? [x.file, x.name, x.hash] : null]).filter(Boolean);
    if (!chosen.length) { tell('Ниједна датотека није изабрана за пакет.'); return; }
    if (chosen.reduce((n, c) => n + c[0].size, 0) > E.MAX_PACK - 1e6) { tell('Изабране датотеке заједно имају више од 100 MB. Направи више пакета или изабери мање.'); return; }
    const log = logBox.checked ? logText() : '', revision = packageRevision;
    const current = () => mine === run && revision === packageRevision;
    const requireCurrent = () => { if (!current()) throw new Error('izbor-promenjen'); };
    button.disabled = true; tell('Закључавам. То може да потраје.');
    busy = busy.then(async () => {
      await breath();
      try {
        requireCurrent();
        const files = [], used = new Set();
        for (const [blob, name, hash] of chosen) {
          requireCurrent();
          const data = new Uint8Array(await blob.arrayBuffer());
          requireCurrent();
          const actualHash = await E.sha256(data);
          requireCurrent();
          if (actualHash !== hash) throw new Error('promenjena');
          let free = name;
          for (let i = 2; used.has(free.toLowerCase()); i += 1) free = name.replace(/(\.[^.]*)?$/, (ext) => ` (${i})${ext}`);
          used.add(free.toLowerCase()); files.push({name: free, data});
        }
        if (log) files.push({name: 'dnevnik.txt', data: new TextEncoder().encode(`\ufeff${log}`)});
        const sealed = await E.seal(files, lozinka);
        requireCurrent();
        tell('Проверавам да ли се пакет отвара…'); await breath();
        requireCurrent();
        const back = await E.unseal(sealed, lozinka, window.crypto);
        requireCurrent();
        for (let i = 0; i < files.length; i += 1) {
          requireCurrent();
          if (back[i].name !== files[i].name || await E.sha256(back[i].data) !== back[i].sha256) throw new Error('provera');
          requireCurrent();
        }
        const parts = await E.pack(sealed, tr, window.DOSIJE_PISMO && window.DOSIJE_PISMO.script === 'lat' ? 'sr-Latn' : 'sr-Cyrl');
        requireCurrent();
        const blob = new Blob(parts, {type: 'text/html'});
        save(blob, 'paket.html');
        tell(`Пакет је направљен: ${files.length} ${plural(files.length, 'датотека', 'датотеке', 'датотека')}, ${E.bytesText(blob.size)}. Провера је прошла: отвара се овом лозинком. Лозинку пошаљи другим путем.`);
      } catch (e) {
        if (mine === run) tell({'izbor-promenjen': 'Избор или садржај дневника је промењен. Пакет није преузет; провери избор и покушај поново.', promenjena: 'Једна датотека је промењена на диску од кад је додата. Уклони је и додај поново.', preveliko: 'Изабране датотеке заједно имају више од 100 MB.'}[e && e.message] || 'Пакет није направљен. Датотеке су можда превелике за овај уређај, или су премештене.');
      } finally { button.disabled = false; }
    });
  });

  // ---------- where to go: only what nadlezni.html says, with its sources ----------
  const CASES = [['mito', []], ['imovina-funkcionera', []], ['uzbunjivac', ['uzb-organ', 'uzb-javnost', 'uzb-anon']]];
  const secondReview = (claim) => {
    // Match the existing Nadležni source-review distinction; this is not a legal-validity finding.
    if (!Object.hasOwn(claim, 'provera')) return ' Није проверено други пут.';
    const date = claim.provera?.dan;
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const time = Date.parse(date + 'T00:00:00Z');
      if (Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date)
        return ' Друга провера ' + date.split('-').reverse().map(Number).join('. ') + '.';
    }
    return ' Датум друге провере није утврђен.';
  };
  $('sf-dalje').addEventListener('toggle', async function once() {
    if (!$('sf-dalje').open) return;
    $('sf-dalje').removeEventListener('toggle', once);
    const box = $('sf-dalje-sadrzaj');
    try {
      const answer = await fetch('nadlezni-data/osnova.json');
      if (!answer.ok) throw new Error();
      const D = await answer.json(), away = (url, text) => (/^https:\/\/[^\s"'<>]+$/.test(url) ? el('a', {href: url, rel: 'noopener noreferrer'}, text) : text);
      box.replaceChildren(...CASES.map(([id, more]) => [D.problemi.find((p) => p.id === id), more]).filter(([p]) => p).map(([p, more]) => el('section', {}, el('h3', {}, p.naslov), el('p', {}, el('b', {}, p.prvi.organ), `. ${p.prvi.opis}`),
        p.prvi.sajtovi.length ? el('ul', {class: 'sf-list'}, p.prvi.sajtovi.map((k) => el('li', {}, away(D.sajtovi[k].url, D.sajtovi[k].ime)))) : null,
        el('ul', {class: 'sf-list'}, [...p.nadleznost, ...more].filter((k) => D.tvrdnje[k]).map((k) => { const c = D.tvrdnje[k], law = D.zakoni[c.zakon]; return el('li', {}, `${c.tekst} `, away(law.url, `${law.ime}${c.clan ? `, члан ${c.clan}` : ''}`), el('span', {class: 'sf-muted'}, `, прочитано ${law.procitano.split('-').reverse().map(Number).join('. ')}.`), el('span', {class: 'sf-muted sf-second-review'}, secondReview(c))); })),
        el('p', {}, el('a', {href: `nadlezni.html?problem=${p.id}`}, 'Рокови, садржај пријаве и шта ако ћуте')))),
      el('p', {class: 'sf-muted'}, 'То што закон нешто забрањује или налаже није обећање да ће се тако и догодити. Отварањем ових страна остављаш траг у историји прегледача.'));
    } catch (e) { box.replaceChildren(el('p', {}, 'Подаци нису учитани. Исто пише на страни ', el('a', {href: 'nadlezni.html'}, 'Ко је надлежан'), '.')); }
  });

  // ---------- clearing ----------
  function wipe() {
    run += 1; items = []; last = 0;
    links.forEach((u) => URL.revokeObjectURL(u)); links.clear();
    for (const id of ['sf-stavke', 'sf-izbor']) $(id).replaceChildren();
    field.value = ''; $('sf-ulaz').value = ''; $('sf-lozinka-blok').hidden = true; logBox.checked = true; tell(''); refresh();
  }
  $('sf-obrisi').addEventListener('click', () => { wipe(); say('Обрисано је све са ове стране. Оригинали и преузете датотеке су и даље на твом уређају. Њих страна не може да обрише.'); $('sf-biraj').focus(); });
  window.addEventListener('beforeunload', (e) => { if (items.length) e.preventDefault(); });
  window.addEventListener('pagehide', () => { wipe(); say(''); });

  $('sf-otisak').textContent = E.HASH_LINE;
  $('sf-biraj').addEventListener('click', () => $('sf-ulaz').click());
  $('sf-ulaz').addEventListener('change', (e) => { add(e.target.files); e.target.value = ''; });
  const zone = $('sf-drop');
  for (const name of ['dragenter', 'dragover']) window.addEventListener(name, (e) => { e.preventDefault(); zone.classList.add('over'); });
  for (const name of ['dragleave', 'drop']) window.addEventListener(name, (e) => { e.preventDefault(); if (name === 'drop' || !e.relatedTarget) zone.classList.remove('over'); });
  window.addEventListener('drop', (e) => { if (e.dataTransfer) add(e.dataTransfer.files); });
  if (!window.crypto || !window.crypto.subtle || typeof DecompressionStream === 'undefined') { $('sf-biraj').disabled = true; say('Овај прегледач је застарео и не уме све што је страни потребно. Отвори је у новијем.'); }
})();
