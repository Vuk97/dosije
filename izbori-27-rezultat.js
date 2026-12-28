/* Results of the presidential vote of 27 December 2026, for izbori-27.html.
   Pure functions: they take the shipped file izbori-27-rezultat.json and give back text and markup.
   When they may run is decided by izbori-27.js, never here. The file is filled by scripts/izbori_rezultat.py;
   check() repeats its rules, so a file that was edited by hand and does not add up is not shown. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_IZBORI27_REZULTAT = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const FILE = 'izbori-27-rezultat.json';
  const CLOSED = '2026-12-27T20:00:00+01:00';                                   // no result was published before this moment
  // Only these sites count as an official source. The same list is in scripts/izbori_rezultat.py (a test compares them).
  const OFFICIAL = ['rik.parlament.gov.rs', 'stat.gov.rs', 'pravno-informacioni-sistem.rs'];
  // Checked on 26 December 2026. docs/izbori-vece.md repeats them.
  const SOURCES = [
    ['РИК: резултати избора', 'https://www.rik.parlament.gov.rs/542645/rezultati/', 'бројеви по местима, са преузимањем у XLSX и CSV'],
    ['РИК: записници, председнички избори 2026', 'https://www.rik.parlament.gov.rs/zapisnici/924971', 'скенирани записници бирачких одбора'],
    ['РИК: конференције за медије', 'https://www.rik.parlament.gov.rs/sekcija/56/konferencije-za-medije.php', 'излазност и први резултати'],
    ['РИК: уживо', 'https://www.rik.parlament.gov.rs/tekst/307/uzivo.php', 'пренос седница и конференција'],
    ['РИК: саопштења', 'https://www.rik.parlament.gov.rs/sekcija/34/saopstenja-za-javnost.php', 'писане објаве'],
    ['Републички завод за статистику: председнички избори', 'https://www.stat.gov.rs/oblasti/izbori/predsednicki-izbori/', 'обрада после коначних резултата, не исте вечери'],
    ['Правно-информациони систем (Службени гласник)', 'https://pravno-informacioni-sistem.rs/', 'коначни акти кад буду објављени'],
  ];
  const LAW = 'https://www.rik.parlament.gov.rs/extfile/sr/41934/Zakon%20o%20izboru%20predsednika%20Republike.pdf';

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const int = n => Number.isInteger(n) && n >= 0;
  // Two decimals, half up, counted in whole numbers so that 0,005 never depends on binary fractions.
  const hundredths = (part, whole) => Math.floor((part * 20000 + whole) / (2 * whole));
  const pct = (part, whole) => whole ? `${(hundredths(part, whole) / 100).toFixed(2).replace('.', ',')}%` : 'није познато';
  const votes = n => { const a = n % 100, b = n % 10; return `${num(n)} ${b === 1 && a !== 11 ? 'глас' : b > 1 && b < 5 && (a < 12 || a > 14) ? 'гласа' : 'гласова'}`; };
  // The time is written with the Belgrade offset, so it is read from the text and does not depend on the visitor.
  const when = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(iso); return `${+m[3]}. ${+m[2]}. ${m[1]}. у ${m[4]}.${m[5]}`; };

  function official(url) {
    try {
      const u = new URL(url);
      return u.protocol === 'https:' && !u.username && !u.password && !u.port && OFFICIAL.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
    } catch { return false; }
  }
  const time = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?\+01:00$/.test(v) ? Date.parse(v) : NaN;
  const sum = list => list.reduce((a, b) => a + b, 0);

  /* '' when the file may be shown, otherwise the first thing that is wrong with it. */
  function check(d) {
    if (!d || d.version !== 1 || d.election !== '2026-12-27' || !['empty', 'partial', 'final'].includes(d.state)) return 'облик';
    const t = d.turnout;
    if (t && (!official(t.url) || !(time(t.publishedAt) >= Date.parse('2026-12-27T07:00:00+01:00')) || !int(t.appeared) || !int(t.registered) || t.appeared > t.registered || !/^\d\d\.\d\d$/.test(t.until))) return 'излазност';
    const numbers = ['stations', 'registered', 'registeredProcessed', 'appeared', 'ballots', 'valid', 'invalid'].filter(k => d[k] != null);
    if (d.state === 'empty') return numbers.length || (d.candidates || []).length || (d.municipalities || []).length || d.source ? 'празно стање са бројевима' : '';
    if (!d.source || !d.source.title || !official(d.source.url)) return 'извор';
    if (!(time(d.publishedAt) >= Date.parse(CLOSED)) || !(time(d.updatedAt) >= time(d.publishedAt))) return 'време';
    const s = d.stations;
    if (!s || !int(s.processed) || !int(s.total) || s.processed < 1 || s.processed > s.total) return 'бирачка места';
    if (![d.registered, d.ballots, d.valid, d.invalid].every(int) || d.ballots < 1 || d.ballots !== d.valid + d.invalid) return 'листићи';
    if ([d.registeredProcessed, d.appeared].some(v => v != null && !int(v))) return 'бирачи';
    const reached = d.registeredProcessed ?? d.registered;
    if (reached > d.registered || d.ballots > reached || (d.appeared != null && (d.appeared < d.ballots || d.appeared > reached))) return 'бирачи';
    const c = d.candidates;
    if (!Array.isArray(c) || c.length !== 3 || c.some((x, i) => x.order !== i + 1 || !x.name || !int(x.votes) || x.share !== hundredths(x.votes, d.ballots) / 100)) return 'кандидати';
    if (new Set(c.map(x => x.name)).size !== 3 || sum(c.map(x => x.votes)) > d.valid) return 'збир гласова';
    if (d.state === 'final' && (s.processed !== s.total || sum(c.map(x => x.votes)) !== d.valid || (d.registeredProcessed != null && d.registeredProcessed !== d.registered))) return 'коначни резултати';
    const m = d.municipalities || [];
    if (new Set(m.map(r => r[0])).size !== m.length) return 'општине';
    for (const [id, processed, total, registered, appeared, valid, invalid, v] of m)
      if (!/^\d{5}$/.test(id) || ![processed, total, registered, appeared, valid, invalid, ...v].every(int) || processed > total || appeared > registered || valid + invalid > appeared || v.length !== 3 || sum(v) > valid) return `општина ${id}`;
    if (m.length && [[1, s.processed], [5, d.valid], [6, d.invalid]].some(([at, n]) => sum(m.map(r => r[at])) !== n)) return 'збир општина';
    if (m.length && c.some((x, i) => sum(m.map(r => r[7][i])) !== x.votes)) return 'збир општина';
    const r = d.secondRound;
    if (r && (!official(r.url) || !/^\d{4}-\d\d-\d\d$/.test(r.decision) || !/^\d{4}-\d\d-\d\d$/.test(r.date) || r.date <= r.decision || Date.parse(r.date) - Date.parse(r.decision) > 15 * 864e5)) return 'други круг';
    return '';
  }

  /* Law on the Election of the President, art. 21: elected is who has more than half of the votes OF THE VOTERS WHO VOTED,
     so invalid ballots count in the base. The rest: how many ballots can still come. When the registered voters of the
     processed stations are known, no more than the registered voters of the other stations; otherwise everybody not yet counted.
     won / second = no possible rest can change it; open = it still can. */
  function verdict(d) {
    const rest = d.state === 'final' || d.stations.processed === d.stations.total ? 0
      : d.registered - (d.registeredProcessed ?? d.ballots);
    const order = [...d.candidates].sort((a, b) => b.votes - a.votes || a.order - b.order);
    const [first, second, third] = order;
    const kind = 2 * first.votes > d.ballots + rest ? 'won' : 2 * first.votes + rest <= d.ballots ? 'second' : 'open';
    // Art. 23: the two with most votes; more of them only when the places are tied.
    const pair = second.votes === third.votes ? order : [first, second];
    return { kind, rest, order, tied: first.votes === second.votes, need: Math.floor(d.ballots / 2) + 1,
      pair, pairSure: rest === 0 || second.votes - third.votes > rest };
  }

  const links = () => `<ul class="iz-izvori">${SOURCES.map(([name, url, what]) => `<li><a href="${esc(url)}">${name}</a>: ${what}</li>`).join('')}</ul>`;
  const lawLink = art => `<a href="${LAW}">Закон о избору председника Републике, ${art}</a>`;
  const join = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} и ${names.at(-1)}`;

  function turnoutNote(t) {
    return t ? `<p><b>Последња објављена излазност:</b> до ${esc(t.until)} гласало је ${num(t.appeared)} од ${num(t.registered)} уписаних бирача (${pct(t.appeared, t.registered)}). <a href="${esc(t.url)}">Извор</a>, објављено ${when(t.publishedAt)}.</p>` : '';
  }
  const NEVER = 'Овде нема излазних анкета, процена ни бројева које објављују странке, изборни штабови и медији.';
  function empty(d, failed) {
    return `<section id="rezultat" aria-labelledby="h-rezultat"><h2 id="h-rezultat">Резултати</h2>
      <p class="iz-notice"><b>Гласање је завршено у 20.00.</b> ${failed ? 'Датотека са резултатима није учитана или није исправна, па бројеви нису приказани.' : 'У Досије још није унет ниједан званичан резултат.'} Бројеви ће се појавити овде кад их објави Републичка изборна комисија и кад буду проверени.</p>
      ${turnoutNote(d && d.turnout)}
      <p>${NEVER}</p>
      <h3>Где се резултати објављују</h3>${links()}
      <p class="iz-muted">Адресе су проверене 26. децембра 2026. У прегледаним објавама РИК-а тада није било најављено време првих резултата.</p>${later()}</section>`;
  }
  const later = () => `<p class="iz-muted">Коначни резултати не стижу исте вечери. Локалне комисије имају 96 сати од затварања бирачких места за збирне извештаје, после тога постоји рок за приговоре, а РИК доноси укупан извештај у року од 96 сати пошто прими све збирне извештаје. ${lawLink('чланови 18 до 20')}</p>`;

  function round(d, v) {
    const name = x => esc(x.name), top = v.order[0], done = d.state === 'final';
    const rule = `Изабран је кандидат који добије више од половине гласова бирача који су гласали. У ту основу улазе и неважећи листићи. ${lawLink('члан 21')}`;
    const left = v.rest ? ` На необрађеним местима може да буде још највише ${num(v.rest)} гласача.` : '';
    let head, why;
    if (v.kind === 'won') {
      head = done ? 'Други круг није потребан' : 'По овим бројевима други круг неће бити потребан';
      why = `${name(top)} има ${votes(top.votes)}. Половина плус један је ${num(v.need)}, од ${num(d.ballots)} гласача.${left}${v.rest ? ' Ни кад би сви они гласали за друге, то не би променило исход.' : ''}${done ? '' : ' Исход није званичан док РИК не објави коначне резултате.'}`;
    } else if (v.kind === 'second') {
      head = done ? 'Следи други круг' : 'По овим бројевима следи други круг';
      why = `Нико нема више од половине. За то је потребно ${num(v.need)} од ${num(d.ballots)} гласова, а највише има ${name(top)}: ${num(top.votes)}.${left}${v.rest ? ' Ни кад би сви они гласали за једног кандидата, то не би било довољно.' : ''} `
        + (v.pairSure ? `У други круг ${v.pair.length > 2 ? 'иду, због једнаког броја гласова,' : 'иду'} ${join(v.pair.map(name))}.` : 'Ко иде у други круг још зависи од необрађених места.')
        + (done ? '' : ' Исход није званичан док РИК не објави коначне резултате.');
    } else {
      head = 'Још се не зна да ли следи други круг';
      why = `За избор у првом кругу сада би било потребно ${num(v.need)} од ${num(d.ballots)} гласова, а ${name(top)} има ${num(top.votes)}.${left} Њихови гласови још могу да промене одговор, у оба смера.`;
    }
    const s = d.secondRound, day = x => { const m = x.split('-'); return `${+m[2]}. ${+m[1]}. ${m[0]}.`; };
    const date = v.kind === 'won' ? '' : s
      ? `<p><b>Други круг је ${day(s.date)}</b> РИК је одлуку донео ${day(s.decision)} <a href="${esc(s.url)}">Одлука РИК-а</a></p>`
      : `<p>${v.kind === 'open' ? 'Ако други круг буде потребан, датум' : 'Датум другог круга'} још није одређен. РИК доноси одлуку у року од три дана пошто резултати постану коначни, а гласање се понавља најкасније 15 дана од те одлуке. ${lawLink('чланови 22 и 23')}</p>`;
    return `<div class="iz-krug" data-ishod="${v.kind}"><h3>${head}</h3><p>${why}</p><p class="iz-muted">${rule}</p>${date}</div>`;
  }

  /* october: the national row of the parliamentary vote, {registered, voted}, or null. */
  function html(d, october) {
    const v = verdict(d), done = d.state === 'final', s = d.stations, top = v.order[0], next = v.order[1];
    const lead = v.tied ? `Једнак број гласова имају ${join(v.order.filter(x => x.votes === top.votes).map(x => esc(x.name)))}: по ${votes(top.votes)}.`
      : `${done ? 'Највише гласова има' : 'За сада води'} <b>${esc(top.name)}</b>, са ${pct(top.votes, d.ballots)}. Испред кандидата на другом месту је за ${votes(top.votes - next.votes)}.`;
    const rows = v.order.map(x => `<tr><th scope="row"><span class="iz-no" title="Редни број на листићу">${x.order}</span> ${esc(x.name)}</th><td>${num(x.votes)}</td><td>${pct(x.votes, d.ballots)}</td></tr>
      <tr class="iz-traka" aria-hidden="true"><td colspan="3"><i><b style="width:${(100 * x.votes / d.ballots).toFixed(2)}%"></b></i></td></tr>`).join('');
    const base = done ? d.registered : s.processed === s.total ? d.registered : d.registeredProcessed;
    const turnout = d.appeared != null && base
      ? `${pct(d.appeared, base)}: изашло је ${num(d.appeared)} од ${num(base)} уписаних бирача${s.processed < s.total ? ' на обрађеним местима' : ''}.`
        + (october && s.processed === s.total ? ` На изборима за посланике 25. октобра било је ${pct(october.voted, october.registered)}.` : '')
      : 'Не може да се израчуна из онога што је објављено.';
    return `<section id="rezultat" aria-labelledby="h-rezultat"><h2 id="h-rezultat">Резултати</h2>
      <p class="iz-stanje" data-stanje="${d.state}"><b>${done ? 'Коначни резултати' : 'Делимични резултати'}.</b> Обрађено је ${num(s.processed)} од ${num(s.total)} бирачких места (${pct(s.processed, s.total)}).${done ? '' : ' Бројеви ће се мењати.'}</p>
      <p class="iz-lead">${lead}</p>
      <table class="iz-glasovi"><caption>Гласови по кандидату. Процена и анкета нема: само пребројани гласови.</caption>
        <thead><tr><th scope="col">Кандидат</th><th scope="col">Гласова</th><th scope="col">Удео</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="iz-muted">Трака иде од нуле до 100%, а црта је на половини. Удео је од ${num(d.ballots)} бирача који су гласали, заједно са неважећим листићима, јер тако рачуна закон. Удео само од важећих листића је нешто већи.</p>
      ${round(d, v)}
      <dl class="iz-facts">
        <div><dt>Излазност</dt><dd>${turnout}</dd></div>
        <div><dt>Листићи у кутијама</dt><dd>${num(d.ballots)}: важећих ${num(d.valid)}, неважећих ${num(d.invalid)} (${pct(d.invalid, d.ballots)}).</dd></div>
        <div><dt>Уписано бирача</dt><dd>${num(d.registered)}</dd></div>
        <div><dt>Извор</dt><dd><a href="${esc(d.source.url)}">${esc(d.source.title)}</a>, објављено ${when(d.publishedAt)}</dd></div>
        <div><dt>Последња измена овде</dt><dd role="status">${when(d.updatedAt)}</dd></div>
      </dl>
      ${s.processed < s.total ? turnoutNote(d.turnout) : ''}<p class="iz-muted">${NEVER}</p>
      <div id="iz-opstine"></div>
      <details><summary>Сви званични извори</summary>${links()}</details>${done ? '' : later()}</section>`;
  }

  /* --- by municipality ---------------------------------------------------------------------------------------- */
  // October rows of official-registers.json: [id, name, region, map shape, stations, registered, voted, valid, invalid, votes].
  function places(d, october) {
    const old = new Map(october.map(r => [r[0], r]));
    return d.municipalities.map(([id, processed, total, registered, appeared, valid, invalid, v]) => {
      const o = old.get(id);
      return { id, name: o ? o[1] : id, map: o ? o[3] : null, processed, total, registered, appeared, ballots: valid + invalid, votes: v,
        // A part of a municipality is not compared with the whole of it.
        before: o && processed === total && o[5] ? { voted: o[6], registered: o[5] } : null };
    });
  }
  const share = (a, b) => b ? hundredths(a, b) : null;                          // in hundredths of a percent
  const value = (p, what) => what === 0 ? share(p.appeared, p.registered) : share(p.votes[what - 1], p.ballots);
  const show = h => h == null ? 'нема' : `${(h / 100).toFixed(2).replace('.', ',')}%`;
  const diff = h => `${h > 0 ? '+' : h < 0 ? '−' : ''}${(Math.abs(h) / 100).toFixed(2).replace('.', ',')}`;

  /* what: 0 = turnout, 1..3 = the candidate with that number on the ballot. */
  function table(list, what, byValue, names) {
    const rows = [...list].sort((a, b) => (byValue ? (value(b, what) ?? -1) - (value(a, what) ?? -1) : 0) || a.name.localeCompare(b.name, 'sr'));
    const head = what === 0 ? ['Излазност', '25. октобар', 'Разлика'] : ['Удео', 'Гласова', 'Обрађено'];
    return `<table><caption>${what === 0 ? 'Излазност по општинама и разлика у процентним поенима' : `${esc(names[what - 1])}: гласови по општинама`}</caption>
      <thead><tr><th scope="col">Општина</th>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(p => {
        const now = value(p, what), before = p.before && share(p.before.voted, p.before.registered);
        const cells = what === 0 ? [show(now), before == null ? 'нема' : show(before), before == null || now == null ? 'нема' : diff(now - before)]
          : [show(now), num(p.votes[what - 1]), `${p.processed}/${p.total}`];
        return `<tr><th scope="row">${esc(p.name)}</th>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table>`;
  }
  const STEPS = 5;
  function map(list, what, geo, names) {
    const sums = new Map();
    for (const p of list) if (p.map && p.processed) {
      const x = sums.get(p.map) || sums.set(p.map, { appeared: 0, registered: 0, ballots: 0, votes: [0, 0, 0] }).get(p.map);
      x.appeared += p.appeared; x.registered += p.registered; x.ballots += p.ballots; x.votes = x.votes.map((n, i) => n + p.votes[i]);
    }
    const all = [...sums.values()].map(x => value(x, what)).filter(x => x != null);
    if (!all.length || !geo) return '';
    const low = Math.floor(Math.min(...all) / 100), high = Math.max(low + STEPS, Math.ceil(Math.max(...all) / 100)), step = (high - low) / STEPS;
    const klass = h => Math.min(STEPS - 1, Math.floor((h / 100 - low) / step));
    const say = what === 0 ? 'Излазност' : `Удео: ${names[what - 1]}`, at = i => (low + i * step).toFixed(1).replace('.', ',').replace(',0', '');
    return `<figure class="iz-karta"><svg viewBox="${esc(geo.viewBox)}" role="img" aria-label="${esc(say)} на карти. Исти подаци су у табели.">${geo.features.map(f => {
      const x = sums.get(f.key), h = x ? value(x, what) : null;
      return `<path d="${esc(f.d)}" class="${h == null ? 'nema' : `k${klass(h)}`}"><title>${esc((geo.display || {})[f.key] || f.key)}: ${show(h)}</title></path>`;
    }).join('')}</svg><figcaption><b>${esc(say)}</b><ul>${Array.from({ length: STEPS }, (_, i) => `<li><i class="k${i}"></i>${at(i)} до ${at(i + 1)}%</li>`).join('')}<li><i class="nema"></i>нема података</li></ul>
      Београд, Ниш, Ужице и Пожаревац су на карти по једна целина. Иностранство, заводи за извршење кривичних санкција и места на Косову и Метохији нису на карти, а јесу у табели. ${esc(geo.attribution || '')}</figcaption></figure>`;
  }

  return { FILE, CLOSED, OFFICIAL, SOURCES, check, official, verdict, empty, html, places, table, map, value, pct, num, hundredths };
});
