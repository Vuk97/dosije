/* „Шта се померило": the page. States, days and steps come from the build; here only filtering, address, CSV and drawing. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.mount(root);
}(typeof self === 'undefined' ? this : self, () => {
  'use strict';
  const MONTHS = ['јануар', 'фебруар', 'март', 'април', 'мај', 'јун', 'јул', 'август', 'септембар', 'октобар', 'новембар', 'децембар'];
  const MONTHS_OF = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const VIEWS = [['pomera', 'Помера се'], ['stoji', 'Стоји'], ['hapsenje', 'Ново хапшење'], ['optuznica', 'Оптужни акт'], ['presuda', 'Пресуда'],
    ['okoncano', 'Окончано раније'], ['bez', 'Без корака органа'], ['svi', 'Сви предмети']];
  const KIND_VIEW = { hapsenje: 'h', optuznica: 'o', presuda: 'v' };
  const STATE = { pomera: 'има нов корак после избора', stoji: 'нема забележен нов корак', okoncano: 'окончан пре избора', bez: 'нема забележен корак органа' };
  const PAGE = 15;
  const LONGEST = 12;
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const daysText = (n) => `${n.toLocaleString('sr-Latn-RS').replace(/,/g, '.')} ${plural(n, 'дан', 'дана', 'дана')}`;
  function when(d) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return `${+d.slice(8)}. ${MONTHS_OF[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}.`;
    if (/^\d{4}-\d{2}$/.test(d)) return `${MONTHS[+d.slice(5) - 1]} ${d.slice(0, 4)}.`;
    return `${d}.`;
  }
  const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d);

  /* The address may be typed by anyone: only known views, bodies and places pass. */
  function readAddress(search, data) {
    const q = new URLSearchParams(search || '');
    const pick = (name, ok, other) => (ok.includes(q.get(name)) ? q.get(name) : other);
    return { prikaz: pick('prikaz', VIEWS.map((v) => v[0]), 'pomera'), organ: pick('organ', Object.keys(data.bodies).filter(Boolean), ''), mesto: pick('mesto', places(data), '') };
  }
  function writeAddress(f) {
    const q = [`prikaz=${f.prikaz}`];
    if (f.organ) q.push(`organ=${f.organ}`);
    if (f.mesto) q.push(`mesto=${encodeURIComponent(f.mesto)}`);
    return `?${q.join('&')}`;
  }
  const places = (data) => [...new Set(data.cases.flatMap((c) => c.m))].sort((a, b) => a.localeCompare(b, 'sr'));

  function fits(c, f) {
    if (f.mesto && !c.m.includes(f.mesto)) return false;
    if (f.organ && !c.k.some((s) => s.b.includes(f.organ))) return false;
    if (f.prikaz === 'svi') return true;
    const kind = KIND_VIEW[f.prikaz];
    // with a body chosen, the arrest or the charge must be a step of that body
    return kind ? c.k.some((s) => s.k.includes(kind) && (!f.organ || s.b.includes(f.organ))) : c.z === f.prikaz;
  }
  const newest = (c) => (c.k.length ? c.k[c.k.length - 1].d : '');
  function choose(data, f) {
    return data.cases.filter((c) => fits(c, f)).sort((a, b) => (newest(b) > newest(a) ? 1 : newest(b) < newest(a) ? -1 : (b.n === null ? -1 : b.n) - (a.n === null ? -1 : a.n) || a.i.localeCompare(b.i)));
  }

  /* One act recorded in several cases is one act in the calendar. */
  function acts(data) {
    const seen = new Map(), out = [];
    for (const c of data.cases) for (const s of c.k) {
      const key = s.a ? `${s.d}|${s.a}` : `${c.i}|${s.n}`;
      if (seen.has(key)) { const row = seen.get(key); row.c.push(c); row.contexts.push({ c, s }); }
      else { const row = { s, c: [c], contexts: [{ c, s }] }; seen.set(key, row); out.push(row); }
    }
    return out.sort((a, b) => (a.s.d < b.s.d ? -1 : a.s.d > b.s.d ? 1 : 0));
  }
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  function weeks(data) {
    const DAY = 864e5, first = Date.parse(`${data.change}T00:00:00Z`) + DAY, last = Date.parse(`${data.edition}T00:00:00Z`);
    const start = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY, rows = [];
    for (let t = start; t <= last; t += 7 * DAY) rows.push({ from: iso(Math.max(t, first)), to: iso(Math.min(t + 6 * DAY, last)), items: [] });
    const months = new Map();
    for (const row of acts(data)) {
      if (isDay(row.s.d)) { const w = rows.find((r) => row.s.d >= r.from && row.s.d <= r.to); if (w) w.items.push(row); }
      else { if (!months.has(row.s.d)) months.set(row.s.d, []); months.get(row.s.d).push(row); }
    }
    return { rows, months: [...months].map(([d, items]) => ({ d, items })) };
  }
  /* A name that is on the ballot is not put on the front list, and a contract or a report has no ruling to wait for. */
  const longest = (data) => data.cases.filter((c) => c.z === 'stoji' && c.n !== null && !c.x && !c.c).sort((a, b) => b.n - a.n || a.i.localeCompare(b.i));

  function daysLine(c) {
    if (c.n !== null) {
      const steps = c.k.length ? c.k : [c.p], last = steps.filter((s) => isDay(s.d)).sort((a, b) => (a.d < b.d ? 1 : -1))[0];
      return `${last && last.o ? 'Од објаве последњег корака' : 'Од последњег забележеног корака'}: ${daysText(c.n)}.`;
    }
    return c.p || c.k.length ? 'Дани нису рачунати: последњи корак је забележен без дана.' : '';
  }

  function csv(data, rows, address) {
    const cell = (v) => { let s = String(v === undefined || v === null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const out = [['предмет', 'ознака предмета', 'стање', 'општина или град', 'кад', 'датум', 'врста', 'орган', 'корак', 'дана од последњег корака до издања', 'извори']];
    const line = (c, side, s) => out.push([c.t, c.i, STATE[c.z], c.m.join(', '), side, s ? s.d : '', s && s.k ? s.k.map((k) => data.kinds[k]).join(', ') : '', s && s.b ? s.b.map((b) => data.bodies[b]).join(', ') : '',
      s ? s.t : '', c.n, s ? s.s.map((i) => data.sources[i][2]).join(' ') : '']);
    for (const c of rows) {
      if (c.p || !c.k.length) line(c, c.p ? 'последњи пре избора' : '', c.p);
      for (const s of c.u) line(c, 'октобар 2026, не зна се да ли пре или после избора', s);
      for (const s of c.k) line(c, s.o ? 'после избора, дан објаве' : 'после избора', s);
    }
    out.push([`Извор: Досије, Шта се померило, издање ${data.edition}, ${address}`]);
    return `\ufeff${out.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
  }

  // Exact HTML-pinned, bounded public data. An advertised compact edition
  // never falls back to a different, independently cached legacy catalogue.
  async function openCompact(win, getBytes, anchor) {
    const fail = () => { throw new Error('identity'); };
    const exact = (v,k) => !!v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).length===k.length && k.every(x=>Object.hasOwn(v,x));
    const hex = v => typeof v==='string' && /^[a-f0-9]{64}$/.test(v);
    const cap=64000, wholeCap=900000;
    if(!hex(anchor)||!win.crypto?.subtle||!win.TextEncoder||!win.TextDecoder) fail();
    const enc=new win.TextEncoder(), dec=new win.TextDecoder('utf-8',{fatal:true});
    const hash=async b=>Array.from(new Uint8Array(await win.crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
    const parse=b=>{const t=dec.decode(b),v=JSON.parse(t);if(JSON.stringify(v)!==t)fail();return v;};
    const refs=new Map();
    async function atom(ref){
      if(!exact(ref,['sha256','bytes'])||!hex(ref.sha256)||!Number.isSafeInteger(ref.bytes)||ref.bytes<1||ref.bytes>cap)fail();
      const key=ref.sha256;
      if(!refs.has(key))refs.set(key,(async()=>{const raw=await getBytes('compact/'+key+'.json',cap);if(!(raw instanceof Uint8Array)||raw.length!==ref.bytes||await hash(raw)!==key)fail();return raw;})().catch(e=>{refs.delete(key);throw e;}));
      const b=await refs.get(key);if(b.length!==ref.bytes)fail();return b;
    }
    async function packet(ref){
      if(!ref||!hex(ref.sha256)||!Number.isSafeInteger(ref.bytes)||ref.bytes<1||ref.bytes>wholeCap)fail();
      if(!Object.hasOwn(ref,'parts'))return parse(await atom(ref));
      if(!exact(ref,['sha256','bytes','parts'])||!Array.isArray(ref.parts)||!ref.parts.length||ref.parts.length>wholeCap)fail();
      const parts=await Promise.all(ref.parts.map(atom)),texts=parts.map(b=>{const v=parse(b);if(!exact(v,['text'])||typeof v.text!=='string'||!v.text)fail();return v.text;});
      const b=enc.encode(texts.join(''));if(b.length!==ref.bytes||await hash(b)!==ref.sha256)fail();return parse(b);
    }
    const raw=await getBytes('compact/root.json',cap);if(!(raw instanceof Uint8Array)||raw.length>cap||await hash(raw)!==anchor)fail();
    const root=parse(raw);
    if(!exact(root,['v','edition','caseCount','meta','summaryParts','sourceCount','sourceParts'])||root.v!==1||typeof root.edition!=='string'||!root.edition||!Number.isSafeInteger(root.caseCount)||root.caseCount<1||!Number.isSafeInteger(root.sourceCount)||root.sourceCount<0||!Array.isArray(root.summaryParts)||!root.summaryParts.length||!Array.isArray(root.sourceParts))fail();
    const m=await packet(root.meta);
    if(!exact(m,['v','edition','change','kinds','bodies','offices','promises','officeSources'])||m.v!==1||m.edition!==root.edition||typeof m.change!=='string'||!Array.isArray(m.promises)||!m.officeSources||typeof m.officeSources!=='object'||Array.isArray(m.officeSources))fail();
    const chunks=await Promise.all(root.summaryParts.map(packet));if(!chunks.every(Array.isArray))fail();
    const rows=chunks.flat(),by=new Map(),groups=new Map();
    if(rows.length!==root.caseCount)fail();
    for(const r of rows){
      const c=r?.summary;
      if(!exact(r,['summary','ref'])||!c||typeof c.i!=='string'||!c.i||by.has(c.i)||typeof c.t!=='string'||!Array.isArray(c.m)||!Array.isArray(c.k)||!Array.isArray(c.u)||!Object.hasOwn(STATE,c.z))fail();
      by.set(c.i,r);
      const ref=r.ref;
      if(!ref||typeof ref!=='object')fail();
      if(Object.hasOwn(ref,'caseSHA256')){
        if(!exact(ref,['sha256','bytes','caseSHA256'])||!hex(ref.sha256)||!hex(ref.caseSHA256)||!Number.isSafeInteger(ref.bytes)||ref.bytes<1||ref.bytes>cap||c.x)fail();
        if(!groups.has(ref.sha256))groups.set(ref.sha256,[]);
        groups.get(ref.sha256).push(r);
      }
    }
    function summary(c){
      const step=s=>Object.fromEntries(Object.entries(s).filter(([k])=>['d','n','k','b','a','o'].includes(k)));
      const r={i:c.i,t:c.t,z:c.z,m:c.m,n:c.n,p:c.p?Object.fromEntries(Object.entries(c.p).filter(([k])=>['d','n','o'].includes(k))):null,k:c.k.map(step),u:c.u.map(step)};
      for(const k of ['x','c'])if(Object.hasOwn(c,k))r[k]=c[k];return r;
    }
    const data={...m,sources:{...m.officeSources},cases:rows.map(r=>r.summary)};
    const cached=new Map(),groupCache=new Map();
    function validateCase(r,p){
      const c=p?.case;
      if(!exact(p,['case','sources'])||!c||c.i!==r.summary.i||JSON.stringify(summary(c))!==JSON.stringify(r.summary)||!p.sources||typeof p.sources!=='object'||Array.isArray(p.sources))fail();
      const ids=[...new Set([...(c.p?.s||[]),...c.k.flatMap(s=>s.s),...c.u.flatMap(s=>s.s)])];
      if(ids.length!==Object.keys(p.sources).length||ids.some(i=>!Object.hasOwn(p.sources,i)||!Array.isArray(p.sources[i])||p.sources[i].length!==3||p.sources[i].some(v=>typeof v!=='string')))fail();
      return p;
    }
    function groupPacket(ref){
      const key=ref.sha256;
      if(!groupCache.has(key))groupCache.set(key,(async()=>{
        const members=groups.get(key),raw=await packet({sha256:key,bytes:ref.bytes});
        if(!members||members.length<2||members.some(r=>r.ref.bytes!==ref.bytes||r.summary.x)||!exact(raw,['packets'])||!Array.isArray(raw.packets)||raw.packets.length!==members.length)fail();
        const expected=new Map(members.map(r=>[r.summary.i,r])),verified=new Map(),sources={};
        for(const p of raw.packets){
          const id=p?.case?.i,r=expected.get(id);
          if(!r||verified.has(id)||await hash(enc.encode(JSON.stringify(p)))!==r.ref.caseSHA256)fail();
          verified.set(id,validateCase(r,p));
          for(const [sid,v]of Object.entries(p.sources)){
            if(Object.hasOwn(sources,sid)&&JSON.stringify(sources[sid])!==JSON.stringify(v))fail();
            sources[sid]=v;
          }
        }
        return verified;
      })().catch(e=>{groupCache.delete(key);throw e;}));
      return groupCache.get(key);
    }
    function casePacket(id){
      if(!by.has(id))return Promise.reject(new Error('identity'));
      if(!cached.has(id))cached.set(id,(async()=>{
        const r=by.get(id);
        if(Object.hasOwn(r.ref,'caseSHA256')){
          const verified=await groupPacket(r.ref),p=verified.get(id);if(!p)fail();return p;
        }
        return validateCase(r,await packet(r.ref));
      })().catch(e=>{cached.delete(id);throw e;}));
      return cached.get(id);
    }
    async function loadCases(ids){
      const packets=await Promise.all(ids.map(casePacket)),sources={...data.sources};
      for(const p of packets)for(const [i,v]of Object.entries(p.sources)){
        if(Object.hasOwn(sources,i)&&JSON.stringify(sources[i])!==JSON.stringify(v))fail();
        sources[i]=v;
      }
      data.sources=sources;return packets.map(p=>p.case);
    }
    async function loadCalendar(contexts){
      const cases=await loadCases(contexts.map(r=>r.c.i));
      return contexts.map((r,i)=>{
        const c=cases[i],steps=c.k.filter(s=>s.n===r.s.n&&s.d===r.s.d&&s.a===r.s.a);
        if(steps.length!==1)fail();return {c,s:steps[0]};
      });
    }
    return {data,loadCases,loadCalendar};
  }

  function mount(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id);
    const el = (tag, attrs, ...kids) => {
      const node = doc.createElement(tag);
      for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v === true ? '' : v);
      for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== '' && kid !== false) node.appendChild(typeof kid === 'object' ? kid : doc.createTextNode(String(kid)));
      return node;
    };
    const fill = (node, ...kids) => { while (node.firstChild) node.removeChild(node.firstChild); node.append(...kids.flat(3).filter(Boolean)); return node; };
    const on = (node, fn) => { node.addEventListener('click', fn); return node; };
    let data, f, shown = PAGE, lazy = null, drawEpoch = 0, loadingMore = false;

    const src = (ids) => el('p', { class: 'pp-src' }, 'Извор: ', ids.map((i) => { const [name, day, url] = data.sources[i]; return el('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, day ? `${name}, ${when(day)}` : name); }));
    const link = (c) => el('a', { href: `index.html#/slucaj/${encodeURIComponent(c.i)}` }, c.t);
    const stepBody = (s) => [el('p', {}, el('time', isDay(s.d) ? { datetime: s.d } : {}, when(s.d)), ' ', s.k ? s.k.map((k) => el('span', { class: `pp-tag ${k}` }, data.kinds[k])) : '', s.o ? el('span', { class: 'pp-src' }, 'дан објаве; дан одлуке није наведен') : ''), el('p', {}, s.t), src(s.s)];

    function next(c) {
      if (c.r) return el('p', { class: 'pp-next' }, el('b', {}, 'Следеће питање: '), `${c.r[1]}. ${c.r[2]} `, el('br'), el('a', { href: `trazi.html?z=${encodeURIComponent(c.r[0])}` }, `Готов захтев: ${c.r[3]}`));
      return c.q ? el('p', { class: 'pp-next' }, el('b', {}, 'Шта још не знамо: '), c.q.length > 230 ? `${c.q.slice(0, c.q.lastIndexOf(' ', 230))}…` : c.q) : null;
    }
    function card(c) {
      const steps = [...c.k].reverse();
      const list = (items) => el('ul', { class: 'pp-steps' }, items.map((s) => el('li', {}, stepBody(s))));
      return el('li', { class: `pp-card ${c.z}` }, el('h3', {}, link(c)),
        el('p', { class: 'pp-state' }, [c.m.join(', '), STATE[c.z], c.c ? 'није кривични предмет' : ''].filter(Boolean).join(' · '), '. ', daysLine(c)),
        steps.length ? [list(steps.slice(0, 2)), steps.length > 2 ? el('details', {}, el('summary', {}, `Још ${steps.length - 2} ${plural(steps.length - 2, 'корак', 'корака', 'корака')} после избора`), list(steps.slice(2))) : ''] : '',
        c.u.length ? [el('p', { class: 'pp-muted' }, 'Октобар 2026, не зна се да ли пре или после избора:'), list(c.u)] : '',
        c.p ? el('ul', { class: 'pp-steps' }, el('li', { class: 'pre' }, el('p', {}, el('b', {}, 'Последњи корак пре избора')), stepBody(c.p)))
          : el('p', { class: 'pp-muted' }, c.k.length ? 'Пре избора у овом предмету није забележен корак органа.' : 'У овом предмету није забележен ниједан корак органа.'),
        c.z === 'okoncano' ? el('p', { class: 'pp-muted' }, `Стање: ${c.l}`) : next(c));
    }

    function paintRows(rows, push, appendFrom = null, hydrated = null) {
      const address = writeAddress(f);
      if (push) win.history.replaceState(null, '', address);
      for (const b of doc.querySelectorAll('[data-prikaz]')) b.setAttribute('aria-pressed', String(b.dataset.prikaz === f.prikaz));
      $('pp-organ').value = f.organ; $('pp-mesto').value = f.mesto;
      const label = VIEWS.find((v) => v[0] === f.prikaz)[1];
      $('pp-poruka').textContent = rows.length ? `${label}: ${rows.length} ${plural(rows.length, 'предмет', 'предмета', 'предмета')}` : `${label}: нема предмета за овај избор. Промени орган или место.`;
      const list = $('pp-lista');
      // More must retain the reader's open disclosures and earlier card nodes.
      if (appendFrom === null) fill(list, (hydrated || rows.slice(0, shown)).map(card));
      else list.append(...(hydrated || rows.slice(appendFrom, shown)).map(card));
      $('pp-jos').hidden = rows.length <= shown;
      $('pp-jos').textContent = `Прикажи још (${Math.max(0, rows.length - shown)})`;
    }
    function focusMore(at) { const a = $('pp-lista').children[at]; if (a) a.querySelector('a').focus(); }
    function draw(push, appendFrom = null, focus = false) {
      const rows = choose(data, f), epoch=++drawEpoch;
      if(!lazy){paintRows(rows,push,appendFrom);if(focus)focusMore(appendFrom);return;}
      if(push)win.history.replaceState(null,'',writeAddress(f));
      if(appendFrom===null){
        fill($('pp-lista'));$('pp-poruka').textContent='Учитавање предмета…';$('pp-jos').hidden=true;
      }
      loadingMore=true;$('pp-jos').disabled=true;
      return lazy.loadCases(rows.slice(appendFrom===null?0:appendFrom,shown).map(c=>c.i)).then(cases=>{
        if(epoch!==drawEpoch)return;
        paintRows(rows,false,appendFrom,cases);if(focus)focusMore(appendFrom);
      }).catch(()=>{
        if(epoch!==drawEpoch)return;
        if(appendFrom!==null){shown=appendFrom;$('pp-jos').hidden=false;}
        $('pp-poruka').textContent='Подаци нису учитани. Освежи страницу или пробај касније.';
      }).finally(()=>{if(epoch===drawEpoch){loadingMore=false;$('pp-jos').disabled=false;}});
    }
    const set = (change) => { f = { ...f, ...change }; shown = PAGE; draw(true); };
    function detail(summary, load, render) {
      if(!lazy)return el('details',{},summary,render(load));
      const status=el('p',{role:'status',class:'pp-muted'},'Отвори за учитавање.');
      const node=el('details',{},summary,status);let pending=false,done=false;
      node.addEventListener('toggle',()=>{
        if(!node.open||pending||done)return;
        pending=true;status.textContent='Учитавање…';
        Promise.resolve().then(load).then(value=>{
          const content=render(value);node.removeChild(status);node.append(content);done=true;
        }).catch(()=>{status.textContent='Подаци нису учитани. Затвори и отвори поново.';}).finally(()=>{pending=false;});
      });
      return node;
    }

    function calendar() {
      const w = weeks(data), top = Math.max(1, ...w.rows.map((r) => r.items.length));
      // One calendar act still counts once, but each case retains its own
      // recorded wording, date role and sources rather than borrowing another's.
      const items = (list) => el('ul', { class: 'pp-steps' }, list.map((r) => el('li', {}, r.contexts.map(({ c, s }) => [el('p', {}, link(c)), stepBody(s)]))));
      const calDetail=(summary,list)=>{
        if(!lazy)return el('details',{},summary,items(list));
        return detail(summary,async()=>{
          const contexts=await lazy.loadCalendar(list.flatMap(r=>r.contexts));let at=0;
          return list.map(r=>({contexts:contexts.slice(at,at+=r.contexts.length)}));
        },items);
      };
      const count = (n) => `${n} ${plural(n, 'корак', 'корака', 'корака')}`;
      const span = (r) => (r.from === r.to ? when(r.from) : r.from.slice(0, 7) === r.to.slice(0, 7) ? `${+r.from.slice(8)}–${+r.to.slice(8)}. ${MONTHS_OF[+r.to.slice(5, 7) - 1]}` : `${+r.from.slice(8)}. ${MONTHS_OF[+r.from.slice(5, 7) - 1]} – ${+r.to.slice(8)}. ${MONTHS_OF[+r.to.slice(5, 7) - 1]}`);
      fill($('pp-nedelje'), el('h2', {}, 'Кораци по недељама'),
        el('p', { class: 'pp-muted' }, 'Сваки корак органа после избора, са извором. Исти чин забележен у више предмета броји се једном.'),
        el('ul', { class: 'pp-weeks' }, w.rows.map((r) => el('li', {}, r.items.length ? calDetail(el('summary', {}, el('span', { class: 'pp-week' }, span(r)),
          el('span', { class: 'pp-track', 'aria-hidden': 'true' }, el('span', { class: 'pp-fill', style: `width:${(100 * r.items.length) / top}%` })), el('span', { class: 'pp-num' }, count(r.items.length))), r.items) : el('p', { class: 'pp-muted' }, `${span(r)}: нема забележеног корака`))),
        w.months.map((m) => el('li', {}, calDetail(el('summary', {}, el('span', { class: 'pp-week' }, `${when(m.d)[0].toUpperCase()}${when(m.d).slice(1)} Дан није забележен`), el('span', { class: 'pp-track' }), el('span', { class: 'pp-num' }, count(m.items.length))), m.items)))));
    }
    function still() {
      const rows = longest(data), undated = data.cases.filter((c) => c.z === 'stoji' && c.n === null && !c.c).length;
      const row = (c) => el('li', {}, el('p', {}, el('b', { class: 'days' }, daysText(c.n)), ' · ', link(c)), el('p', { class: 'pp-src' }, `Последњи забележени корак: ${when(c.p.d)}`), next(c));
      const render = visible => fill($('pp-najduze'), el('h2', {}, 'Најдуже без новог корака'),
        el('p', { class: 'pp-muted' }, 'Предмети у којима се може чекати одлука органа, а у прегледаним изворима нема новог корака. То не значи да орган не ради. Уговори, извештаји и медијска истраживања нису у овом списку.',
          undated ? ` За још ${undated} ${plural(undated, 'такав предмет', 'таква предмета', 'таквих предмета')} последњи корак нема дан, па дани нису рачунати.` : ''),
        el('ol', { class: 'pp-plain' }, visible.map(row)),
        rows.length > LONGEST ? detail(el('summary', {}, `Прикажи осталих ${rows.length - LONGEST}`),
          lazy?()=>lazy.loadCases(rows.slice(LONGEST).map(c=>c.i)):rows.slice(LONGEST), c=>el('ol',{class:'pp-plain'},c.map(row))) : '');
      if(!lazy)return render(rows.slice(0,LONGEST));
      fill($('pp-najduze'),el('p',{role:'status'},'Учитавање…'));
      return lazy.loadCases(rows.slice(0,LONGEST).map(c=>c.i)).then(render).catch(()=>fill($('pp-najduze'),el('p',{role:'status'},'Подаци нису учитани. Освежи страницу.')));
    }
    function offices() {
      const WHAT = { od: 'почетак мандата', do: 'престанак мандата', vd: 'почетак вршења дужности', 'kraj-vd': 'престанак вршења дужности', ovl: 'привремена овлашћења' };
      const o = data.offices; if (!o) return;
      fill($('pp-funkcije'), el('h2', {}, 'Ко је сада на функцији'), el('p', { class: 'pp-muted' }, 'Промене на кључним функцијама забележене после избора. Функција није доказ одговорности.'),
        el('ul', { class: 'pp-plain' }, o.rows.map((r) => el('li', {}, el('p', {}, el('b', {}, r[4]), `, ${r[3]}`), el('p', {}, `${WHAT[r[5]]}, ${r[0] === r[1] ? when(r[0]) : when(r[0].slice(0, 7))}`), src(r[6])))),
        o.cabinet ? [el('p', {}, `Према изјави од ${when(o.cabinet[0])} нова Влада још није била изабрана. Дотадашњи министри раде у техничком мандату.`), src(o.cabinet[1])] : '',
        el('p', {}, el('a', { href: `vlast.html?dan=${data.edition}&uporedi=2026-10-24` }, 'Упореди све функције пре избора и сада')));
    }
    function deadlines() {
      const group = (g, title, empty) => { const rows = data.promises.filter((r) => r.g === g); return el('div', {}, el('h3', {}, title), rows.length ? el('ul', { class: 'pp-plain' }, rows.map((r) => el('li', {}, el('p', {}, r.t), el('p', {}, el('b', {}, `Рок: ${r.r}`), ` Стање у нашим подацима: ${r.s}.`, r.h ? ` У хронологији постоји корак од ${when(r.h)}` : ''), el('p', { class: 'pp-src' }, 'Извор: ', el('a', { href: r.o[1], rel: 'noopener noreferrer', target: '_blank' }, r.o[0]))))) : el('p', { class: 'pp-muted' }, empty)); };
      fill($('pp-rokovi'), el('h2', {}, 'Рокови најављени после избора'), el('p', { class: 'pp-muted' }, 'Само рокови који су у подацима о обећањима, једнако за стару и нову власт. Док нова Влада није изабрана, нема ни њених рокова.'),
        el('div', { class: 'pp-two' }, group('nova', 'Нова скупштинска већина', 'Нема забележених рокова.'), group('stara', 'Влада у техничком мандату и друге власти', 'Нема забележених рокова.')));
    }
    function rules() {
      const many = new Set(acts(data).flatMap((r) => r.c.map((c) => c.i))).size;
      fill($('pp-pravila'), el('h2', {}, 'Како је рачунато'), el('ul', {}, [
        `Дани се рачунају од 25. октобра 2026, дана ванредних избора, до дана издања, ${when(data.edition)}`,
        'Корак је радња органа: суда, тужилаштва, полиције, Скупштине, Владе, општине или другог јавног тела. Изјава, медијски текст и нечија тврдња нису корак.',
        '„Стоји” значи да у прегледаним изворима нема новог корака, не да га нема.',
        'Датум без дана се приказује, али се не претвара у број дана. Заказана рочишта и будући рокови нису кораци.',
        'Окончани предмети имају правоснажан исход или обуставу пре избора.',
        'Осумњичени и оптужени нису криви док суд то правоснажно не утврди.',
        `Нових корака има у ${many} ${plural(many, 'предмету', 'предмета', 'предмета')}, од укупно ${data.cases.length}.`].map((t) => el('li', {}, t))));
    }

    function start(d, transport = null) {
      data = d; lazy=transport; f = readAddress(win.location.search, data);
      const n = (z) => data.cases.filter((c) => c.z === z).length;
      const tiles = [['pomera', 'има нов корак органа после избора'], ['stoji', 'нема забележен нов корак'], ['okoncano', 'окончано пре избора'], ['bez', 'нема ниједан забележен корак органа']];
      fill($('pp-zbir'), tiles.map(([z, t]) => on(el('button', { type: 'button', class: z, 'data-prikaz': z, 'aria-pressed': 'false' }, el('b', {}, n(z)), t), () => set({ prikaz: z, organ: '', mesto: '' }))));
      fill($('pp-prikaz'), VIEWS.map(([z, t]) => on(el('button', { type: 'button', 'data-prikaz': z, 'aria-pressed': 'false' }, t), () => set({ prikaz: z }))));
      const bodies = new Map(); for (const c of data.cases) for (const b of new Set(c.k.flatMap((s) => s.b))) if (b) bodies.set(b, (bodies.get(b) || 0) + 1);
      fill($('pp-organ'), el('option', { value: '' }, 'сви органи'), [...bodies].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([b, k]) => el('option', { value: b }, `${data.bodies[b]} (${k})`)));
      fill($('pp-mesto'), el('option', { value: '' }, 'сва места'), places(data).map((m) => el('option', { value: m }, `${m} (${data.cases.filter((c) => c.m.includes(m)).length})`)));
      $('pp-organ').addEventListener('change', (e) => set({ organ: e.target.value }));
      $('pp-mesto').addEventListener('change', (e) => set({ mesto: e.target.value, prikaz: e.target.value ? 'svi' : f.prikaz }));
      $('pp-forma').addEventListener('submit', (e) => e.preventDefault());
      on($('pp-ponisti'), () => set({ prikaz: 'pomera', organ: '', mesto: '' }));
      on($('pp-jos'), () => { if(loadingMore)return;const at = shown; shown += PAGE * 2; draw(false, at, true); });
      on($('pp-podeli'), async () => {
        const url = new URL(writeAddress(f), win.location.href).href, b = $('pp-podeli');
        try { await win.navigator.clipboard.writeText(url); b.textContent = 'Веза је копирана'; } catch (_) { win.prompt('Копирај везу:', url); }
        win.setTimeout(() => { b.textContent = 'Копирај везу ка овом приказу'; }, 2500);
      });
      on($('pp-csv'), () => {
        const choice={...f},rows=choose(data,choice),address=new URL(writeAddress(choice),win.location.href).href;
        const save=checked=>{
          const url = win.URL.createObjectURL(new win.Blob([csv(data, checked, address)], { type: 'text/csv;charset=utf-8' }));
          const a = el('a', { href: url, download: `sta-se-pomerilo-${choice.prikaz}-${data.edition}.csv` }); doc.body.append(a); a.click(); a.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
        };
        if(!lazy){save(rows);return;}
        const button=$('pp-csv');button.disabled=true;
        lazy.loadCases(rows.map(c=>c.i)).then(save).catch(()=>{$('pp-poruka').textContent='Подаци за CSV нису учитани. Покушај поново.';}).finally(()=>{button.disabled=false;});
      });
      draw(false); calendar(); still(); offices(); deadlines(); rules();
    }
    const marker=doc.querySelector?.('meta[name="dosije-posle-compact"]');
    const fail=()=>{$('pp-poruka').textContent='Подаци нису учитани. Освежи страницу или пробај касније.';};
    if(marker){
      const getBytes=async(name,cap)=>{const r=await win.fetch('posle-data/'+name);if(!r.ok)throw new Error(r.status);const b=new Uint8Array(await r.arrayBuffer());if(b.length>cap)throw new Error('identity');return b;};
      openCompact(win,getBytes,marker.getAttribute('content')).then(t=>start(t.data,t)).catch(fail);
    }else{
      win.fetch('posle-data/osnova.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d=>start(d)).catch(fail);
    }
  }
  return { mount, openCompact, when, readAddress, writeAddress, places, fits, choose, acts, weeks, longest, daysLine, csv, plural, VIEWS };
}));
