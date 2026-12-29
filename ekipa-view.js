/* Из установе у установу (ekipa.html). Data: ekipa-data/ekipa.json, made by scripts/build_ekipa.py; every row on it was read by hand (research/ekipa-pregled.tsv). */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root.document) api.start(root);
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const KINDS = [['ekipe', 'Заједно прешли'], ['stolice', 'Поново на истом месту'], ['ljudi', 'Са места на место']];
  const REGISTER = 'https://imovina-funkcionera.online/funkcioner/';
  // The ordinary explanation, by the kind of case. It is always visible on the card.
  const WHY = {
    vlada: 'Помоћнике министра и државне секретаре поставља Влада, по правилу на предлог министра. Кад министар промени ресор, често поведе сараднике са којима већ ради.',
    osnivac: 'Чланове одбора и директоре у оба тела поставља исти оснивач. Нова именовања се често доносе на истој седници, па људи искусни у једном одбору пређу у други.',
    mandat: 'Мандати у општини трају четири године. Кад истекну, скупштина бира и нове одборе јавних предузећа, а чланови се често траже међу људима који су већ радили у општини.',
    odbornik: 'Надзорни одбор градског предузећа бира градска скупштина, па се чланови често траже међу људима који у њој већ седе. По закону функционер по правилу врши само једну функцију, па је напуштање скупштине пре именовања уредан пут.',
    kultura: 'Закон о култури дозвољава да иста особа буде члан истог одбора највише два пута, по четири године (чланови 42 и 46). Прелазак у одбор друге установе је зато дозвољен и уобичајен начин да неко настави да ради.',
    savet: 'Део чланова савета високе школе поставља оснивач. Он често бира људе који већ седе у сличним саветима.',
    malo: 'У малом месту мало је људи који познају здравство и социјалну заштиту, па исти људи често седе у више одбора.',
    konkurs: 'Кад директору истекне мандат, до краја конкурса неко мора да потписује. Зато се постави вршилац дужности, а после конкурса исти директор може да буде поново изабран. Вршилац дужности се поставља и кад је директор дуже одсутан.',
    zamena: 'Оба предузећа припадају истом граду, а градска скупштина поставља оба директора. Град може да процени да је неко кориснији у другом предузећу.',
    lanac: 'Кад једно директорско место остане празно, оснивач често постави директора из друге своје куће. Тиме се празни следеће место, па се цео низ помери.',
    posao: 'Директора и начелника поставља оснивач или Влада, а председника општине бира скупштина општине. Кад једно место остане празно, често се бира неко ко већ има искуство у руковођењу.'
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
  const count = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;
  const day = (n) => `${n % 100}. ${MONTHS[Math.floor(n / 100) % 100 - 1]} ${Math.floor(n / 1e4)}.`;
  const time = (n) => Date.UTC(Math.floor(n / 1e4), Math.floor(n / 100) % 100 - 1, n % 100);
  const days = (a, b) => Math.round((time(b) - time(a)) / 864e5);
  const span = (n) => { const m = Math.round(n / 30.44), y = Math.floor(m / 12); return n < 61 ? count(n, 'дан', 'дана', 'дана') : [y ? count(y, 'година', 'године', 'година') : '', m % 12 ? count(m % 12, 'месец', 'месеца', 'месеци') : ''].filter(Boolean).join(' и '); };
  const DIGRAPH = { љ: 'lj', њ: 'nj', џ: 'dz', ђ: 'dj', ж: 'z', ћ: 'c', ч: 'c', ш: 's', đ: 'dj', ž: 'z', ć: 'c', č: 'c', š: 's', а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c' };
  /** One spelling for Cyrillic, Latin and Latin without marks. */
  const fold = (s) => String(s || '').toLowerCase().replace(/[^\u0000-\u007f]/g, (c) => DIGRAPH[c] || ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  // The usual end of a profile address, the same rule as slug() in build_ustanova.py.
  const slug = (name) => name.toLowerCase().replace(/[^\u0000-\u007f]/g, (c) => DIGRAPH[c] || c).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* ---- one card ---- */
  const outside = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const profile = (p) => REGISTER + (typeof p[0] === 'number' ? `${p[0]}-${slug(p[1])}` : p[0]);
  const person = (d, i) => { const p = d.osobe[i]; return p[2] ? `<a href="index.html#/osoba/${encodeURIComponent(p[2])}">${esc(p[1])}</a>` : outside(profile(p), esc(p[1])); };
  const body = (d, i) => { const b = d.tela[i]; return b[1] ? `<a href="ustanova.html?u=${encodeURIComponent(b[1])}">${esc(b[0])}</a>` : esc(b[0]); };
  const row = (r) => `${esc(r[0])}, од ${day(r[1])} ${r[2] ? `до ${day(r[2])}` : r[4] ? `и даље у пријави коју је особа последњу поднела (${day(r[3])})` : 'без уписаног краја'}${r[4] && r[2] ? ' (по пријави)' : ''}`;
  const why = (c) => `<p class="ek-zasto"><b>Обично објашњење.</b> ${esc(WHY[c.o] || '')}${c.nap ? ` ${esc(c.nap)}` : ''}</p>`;

  /** Bars of every person over the same years; the white line is the day of the joint move. */
  function strips(d, flow, copied) {
    const all = flow.l.flatMap((p) => [...p[1], ...p[2]]), from = Math.max(20120101, Math.min(...all.map((r) => r[1]))), a = time(Math.floor(from / 1e4) * 1e4 + 101), b = time(copied), at = (n) => Math.max(0, Math.min(100, 100 * (time(n) - a) / (b - a)));
    const bar = (r, kind) => `<i class="${kind}${r[2] ? '' : ' pp'}" style="left:${at(r[1]).toFixed(1)}%;width:${Math.max(.8, at(r[3]) - at(r[1])).toFixed(1)}%"></i>`;
    const y0 = Math.floor(from / 1e4), y1 = Math.floor(copied / 1e4), step = Math.max(1, Math.ceil((y1 - y0) / 5)), years = [];
    for (let y = y0; y <= y1; y += step) if (at(y * 1e4 + 101) < 90) years.push(`<span style="left:${at(y * 1e4 + 101).toFixed(1)}%">${y}.</span>`);
    return `<ul class="ek-traka">${flow.l.map((p) => `<li><b>${person(d, p[0])}</b><div class="ek-red" aria-hidden="true">${p[1].map((r) => bar(r, 'ek-a')).join('')}${p[2].map((r) => bar(r, 'ek-b')).join('')}<u style="left:${at(flow.od).toFixed(1)}%"></u></div></li>`).join('')}</ul><div class="ek-osa" aria-hidden="true">${years.join('')}</div>`;
  }

  function flowText(f) {
    const n = f.l.length, wait = days(f.od, f.do);
    const parts = [wait ? `Дошли су између ${day(f.od)} и ${day(f.do)}, у размаку од ${count(wait, 'дан', 'дана', 'дана')}.` : `Сви су дошли истог дана, ${day(f.od)}`];
    parts.push(f.doslo === n ? (f.preTu ? 'Тада у то тело није дошао нико други.' : 'Пре њих у копији нема никога у том телу.') : `Тада је у то тело ушло укупно ${count(f.doslo, 'особа', 'особе', 'особа')}, а ${n} су из ове екипе.`);
    parts.push(f.otislo === n ? 'Сви су у исто време напустили старо место.' : f.otislo ? `Старо место ${plural(f.otislo, 'напустила је', 'напустиле су', 'напустило је')} ${count(f.otislo, 'особа', 'особе', 'особа')}, за остале је крај уписан касније или није уписан.` : 'Старо место тада нису напустили, или крај није уписан.');
    parts.push(`Заједно су били до ${count(Math.max(1, f.z[0]), 'месец', 'месеца', 'месеци')} на старом и до ${count(Math.max(1, f.z[1]), 'месец', 'месеца', 'месеци')} на новом месту.`);
    return parts.join(' ');
  }
  const flow = (d, f) => `<div class="ek-put"><i class="ek-a" aria-hidden="true"></i><span>Из: ${body(d, f.a)}</span><i class="ek-b" aria-hidden="true"></i><span>У: ${body(d, f.b)}</span></div>${strips(d, f, num(d.kopija))}<p>${flowText(f)}</p>`;
  const raw = (d, list) => `<details><summary>Шта тачно пише у регистру</summary><ul class="ek-upis">${list.map(([i, groups]) => `<li>${outside(profile(d.osobe[i]), `${esc(d.osobe[i][1])}, профил у регистру`)}${groups.map(([b, rs]) => `<br>${esc(d.tela[b][0])}: ${rs.map(row).join('; ')}`).join('')}</li>`).join('')}</ul></details>`;
  const num = (iso) => +String(iso).replace(/-/g, '');

  function team(d, c) {
    const n = c.u, place = c.f.flatMap((f) => [...d.tela[f.a][2], ...d.tela[f.b][2]]).map((m) => placeName(d, m)).filter(Boolean)[0];
    const title = c.f.length > 1 ? `${esc(place)}: исти људи, други одбори` : `${esc(d.tela[c.f[0].b][0])}: ${count(n, 'особа', 'особе', 'особа')} са истог старог места`;
    return `<li class="ek-card" id="r-${c.k}"><h3>${title}</h3>${c.f.map((f) => flow(d, f)).join('<hr>')}${why(c)}${raw(d, c.f.flatMap((f) => f.l.map((p) => [p[0], [[f.a, p[1]], [f.b, p[2]]]])))}</li>`;
  }
  const placeName = (d, code) => (d.mesta.find((m) => m[0] === code) || [])[1];

  const acting = (r) => /^в\.? ?д/i.test(r[0]);
  function chair(d, c) {
    const first = c.t[0], names = [...new Set(c.t.map((t) => t[1]))];
    const from = (t) => Math.min(...t[2].map((r) => r[1])), to = (t) => Math.max(...t[2].map((r) => r[3])), last = (t) => t[2].find((r) => r[3] === to(t) && !r[2]) || t[2].find((r) => r[3] === to(t)), open = (t) => !last(t)[2];
    const until = (t) => (!open(t) ? `до ${day(to(t))}` : last(t)[4] ? `уписано у пријави од ${day(to(t))}` : 'и даље, без уписаног краја');
    let title, text;
    if (c.v === 'povratak') {
      const back = c.t[c.t.length - 1];
      title = `${esc(d.tela[first[0]][0])}: поново иста особа на челу`;
      text = `${person(d, first[1])} је на челу, затим ${c.t.slice(1, -1).map((t) => `${person(d, t[1])}${open(t) ? '' : ` (${span(days(from(t), to(t)))})`}`).join(', па ')}, а од ${day(from(back))} поново ${person(d, back[1])}.`;
    } else if (c.v === 'zamena') {
      title = 'Два директора заменила су предузећа';
      text = `${names.map((i) => person(d, i)).join(' и ')} водили су два предузећа истог града, а онда је свако прешао на место оног другог.`;
    } else {
      title = `Ланац директора: ${esc((d.tela[c.t[1][0]][2] || []).map((m) => placeName(d, m))[0] || '')}`;
      text = `${person(d, c.t[2][1])} одлази са места на које одмах долази ${person(d, first[1])}, дотле на челу друге установе.`;
    }
    const order = c.v === 'povratak' ? c.t : [...c.t].sort((x, y) => from(x) - from(y));
    return `<li class="ek-card" id="r-${c.k}"><h3>${title}</h3><p>${text}</p><ol class="ek-koraci">${order.map((t) => `<li class="${t[1] === first[1] ? 'isti' : ''}"><b>${person(d, t[1])}</b><small>${c.v === 'povratak' ? '' : `${body(d, t[0])}<br>`}од ${day(from(t))} ${until(t)}${t[2].every(acting) ? ', само као вршилац дужности' : ''}</small></li>`).join('')}</ol>${c.v === 'povratak' ? `<p>${d.tela[first[0]][1] ? `<a href="ustanova.html?u=${encodeURIComponent(d.tela[first[0]][1])}">Сви који су водили ову установу</a>` : ''}</p>` : ''}${why(c)}${raw(d, names.map((i) => [i, c.t.filter((t) => t[1] === i).map((t) => [t[0], t[2]])]))}</li>`;
  }

  function walker(d, c) {
    const gap = c.q;
    const quick = (c.n > 2 ? 'Најбржи прелаз. ' : '') + (gap === 0 ? 'Ново место почиње истог дана кад се старо завршило.' : gap < 0 ? `Ново место почиње ${count(-gap, 'дан', 'дана', 'дана')} пре краја старог.` : `Између два места ${gap % 10 === 1 && gap % 100 !== 11 ? 'прошао' : 'прошло'} је ${count(gap, 'дан', 'дана', 'дана')}.`);
    return `<li class="ek-card" id="r-${c.k}"><h3>${person(d, c.p)}</h3><p class="ek-kad">${count(c.n, 'јавно тело', 'јавна тела', 'јавних тела')} на чијем је челу ${c.n > 1 ? 'једно за другим' : ''}</p><ol class="ek-koraci">${c.t.map(([b, lab, a, e, until]) => `<li><b>${body(d, b)}</b><small>${esc(lab)}, од ${day(a)} ${e ? `до ${day(e)}, ${span(days(a, e))}` : `и даље, без уписаног краја, ${span(days(a, num(d.kopija)))} до дана копије`}</small></li>`).join('')}</ol><p>${quick}</p>${why(c)}${raw(d, [[c.p, c.t.map((t) => [t[0], t[5]])]])}</li>`;
  }


  /* ---- choosing ---- */
  const parts = (kind, c) => (kind === 'ekipe' ? { b: c.f.flatMap((f) => [f.a, f.b]), p: c.f.flatMap((f) => f.l.map((x) => x[0])) } : kind === 'stolice' ? { b: c.t.map((t) => t[0]), p: c.t.map((t) => t[1]) } : kind === 'ljudi' ? { b: c.t.map((t) => t[0]), p: [c.p] } : { b: [c[0]], p: [c[1]] });
  function choose(d, kind, town, q) {
    const words = fold(q).split(' ').filter(Boolean);
    return d[kind].filter((c) => {
      const x = parts(kind, c);
      if (town && !x.b.some((b) => d.tela[b][2].includes(town))) return false;
      const text = ` ${fold([...x.b.map((b) => `${d.tela[b][0]} ${d.tela[b][2].map((m) => placeName(d, m)).join(' ')}`), ...x.p.map((p) => d.osobe[p][1])].join(' '))}`;
      return words.every((w) => text.includes(` ${w}`));
    });
  }
  const cards = (d, kind, list) => `<ul class="ek-cards">${list.map((c) => ({ ekipe: team, stolice: chair, ljudi: walker })[kind](d, c)).join('')}</ul>`;
  const INTRO = {
    ekipe: 'Двоје или више људи који су седели у једном телу, па у размаку од највише 60 дана стигли у друго. Горе су мала тела у која су скоро сви стигли са истог места. Редослед не говори да је нешто спорно.',
    stolice: 'Директор одлази, дође неко други, па се врати исти. Или два директора замене предузећа. Или се цео низ директора помери за једно место.',
    ljudi: 'Ко је водио највише јавних тела једно за другим и ко је из једног руководећег места прешао у друго за највише 60 дана.'
  };
  const rules = (d) => `<h2>Како је рађено</h2><p>Прочитано је ${d.zbir.profila.toLocaleString('sr-Latn').replace(/,/g, '.')} профила из копије регистра функционера од ${day(num(d.kopija))} Особа је увек један профил. Два иста имена никад нису спојена.</p>
    <p>Прво смо тражили људе који су се срели у три различита тела. Таквих парова има само ${d.zbir.tri}, а кад се прочитају, то су судије које су редом радиле у истим судовима, министри који по функцији седе у фонду и болница спојена са домом здравља. Зато овде тражимо заједнички прелазак из једног тела у друго.</p>
    <p>Рачунар је нашао ${d.zbir.nadjenoEkipa} група, ${d.zbir.nadjenoStolica} столица и ${d.zbir.nadjenoLjudi} људи. Сваки ред је упоређен са изворним уписом. Остали су само они који нису ново име исте установе, спајање, место по функцији или грешка у датуму.</p>
    <details><summary>Шта овде не може да се види</summary><p>Регистар чува завршене функције тек од ${day(num(d.odKada))} Старије се виде само ако су још отворене или ако их је особа навела у пријави. Зато ова листа није потпуна и није поређење странака ни градова.</p><p>Град, његова скупштина, веће и управа рачунају се као једно тело. Избори одборника и посланика, судије и тужиоци, школски одбори, одбори вртића и изборне комисије нису узети. Функција без уписаног краја може да буде и само незатворен ред, па је на траци бледа и рачуна се највише четири године, а вршилац дужности годину дана.</p><p>Два члана закона о култури прочитана су у <a href="https://nb.rs/wp-content/uploads/2021/09/Zakon_o_kulturi.pdf" target="_blank" rel="noopener noreferrer">тексту на страни Народне библиотеке</a>.</p></details>`;

  /* ---- the page ---- */
  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), tr = (s) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(s) : s);
    const host = $('ek-glavno');
    if (!host) return;
    const clean = (text) => text.replace(/(\d{4})\.,/g, '$1,').replace(/(\d{4})\.\.(?=[\s<])/g, '$1.');
    let d = null, all = false, state = { sta: 'ekipe', mesto: '', q: '' };
    const read = () => { const s = new URLSearchParams(win.location.search), sta = s.get('sta'); state = { sta: KINDS.some((k) => k[0] === sta) ? sta : 'ekipe', mesto: /^\d{5}$/.test(s.get('mesto') || '') ? s.get('mesto') : '', q: (s.get('q') || '').slice(0, 80) }; };
    const write = (push) => { const s = new URLSearchParams(); if (state.sta !== 'ekipe') s.set('sta', state.sta); if (state.mesto) s.set('mesto', state.mesto); if (state.q) s.set('q', state.q); const url = `ekipa.html${String(s) ? `?${s}` : ''}`; win.history[push ? 'pushState' : 'replaceState'](null, '', url); };
    function draw() {
      const found = Object.fromEntries(KINDS.map(([k]) => [k, choose(d, k, state.mesto, state.q)])), narrow = state.mesto || state.q;
      if (narrow && !found[state.sta].length) { const other = KINDS.find(([k]) => found[k].length); if (other) state.sta = other[0]; }
      $('ek-vrste').innerHTML = tr(KINDS.map(([k, name]) => `<button type="button" data-sta="${k}" aria-pressed="${k === state.sta}">${name} <span class="sd-count">${found[k].length}</span></button>`).join(''));
      const list = found[state.sta], show = all || narrow ? list : list.slice(0, 8), town = state.mesto && placeName(d, state.mesto);
      $('ek-poruka').textContent = tr(!list.length ? 'Овде нема ниједног реда који смо прочитали и потврдили. То не значи да се ништа није променило.' : narrow ? `${town ? `${town}: ` : ''}${count(KINDS.reduce((n, [k]) => n + found[k].length, 0), 'ред', 'реда', 'редова')} у четири списка.` : 'Изабери место или упиши име. Или погледај шта је најређе.');
      host.innerHTML = tr(clean(`${INTRO[state.sta] ? `<p class="sd-muted">${INTRO[state.sta]}</p>` : ''}${list.length ? cards(d, state.sta, show) : ''}${show.length < list.length ? `<p><button type="button" data-svi>Прикажи свих ${list.length}</button></p>` : ''}${state.mesto ? `<p><a href="ustanova.html?mesto=${state.mesto}">Све установе и људи у месту ${esc(town || '')}</a></p>` : ''}`));
    }
    const fill = () => { $('ek-mesto').value = state.mesto; if ($('ek-mesto').value !== state.mesto) state.mesto = $('ek-mesto').value = ''; $('ek-q').value = state.q; };
    win.fetch('ekipa-data/ekipa.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((data) => {
      d = data; read();
      const has = new Set(KINDS.flatMap(([k]) => d[k].flatMap((c) => parts(k, c).b.flatMap((b) => d.tela[b][2]))));
      $('ek-mesto').innerHTML += tr(d.mesta.filter((m) => has.has(m[0])).map((m) => `<option value="${m[0]}">${esc(m[1])}</option>`).join(''));
      $('ek-pravila').innerHTML = tr(rules(d));
      fill(); draw();
    }).catch(() => { $('ek-poruka').textContent = tr('Подаци нису учитани. Провери везу и освежи страницу.'); });
    doc.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-sta]'), more = e.target.closest('[data-svi]');
      if (tab) { state.sta = tab.dataset.sta; all = false; write(true); draw(); $('ek-vrste').querySelector(`[data-sta="${state.sta}"]`).focus(); }
      if (more) { all = true; draw(); const next = host.querySelectorAll('.ek-card')[8]; if (next) { next.tabIndex = -1; next.focus(); } }
    });
    $('ek-mesto').addEventListener('change', (e) => { if (d) { state.mesto = e.target.value; write(true); draw(); } });
    $('ek-q').addEventListener('input', (e) => { if (d) { state.q = e.target.value.trim(); write(false); draw(); } });
    $('ek-forma').addEventListener('submit', (e) => e.preventDefault());
    win.addEventListener('popstate', () => { if (d) { read(); fill(); all = false; draw(); } });
  }
  return { start, choose, cards, rules, team, chair, walker, fold, slug, span, count, day, profile, parts, KINDS, WHY, INTRO };
});
