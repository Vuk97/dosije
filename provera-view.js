/* Шта вреди проверити: questions from the Agency's register, for every town by the same rules.
   The data holds only facts (scripts/build_provera.py); the words around a row are here, the same for every person. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.start(root);
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const STEP = 20, NONE = 'bez';
  const AGENCY = id => `https://publicacas.acas.rs/#/acas/funkcionerIzvestajDetails/${id}`;
  const MIRROR = 'https://imovina-funkcionera.online/funkcioner/';
  const LAW = 'https://www.paragraf.rs/propisi/zakon-o-sprecavanju-korupcije.html';
  const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's', č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj' };
  const fold = s => String(s || '').toLowerCase().replace(/[а-џčćšžđ]/g, c => LAT[c] || c);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = iso => { const p = String(iso || '').split('-').map(Number); return p.length === 3 ? `${p[2]}. ${p[1]}. ${p[0]}.` : ''; };
  const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const many = (n, one, few, lot) => { const a = n % 10, b = n % 100; return `${num(n)} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : lot}`; };
  const rowsWord = n => many(n, 'питање', 'питања', 'питања');
  const out = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
  const list = items => `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`;

  /* One entry per kind: what the records say, how it was computed, ordinary explanations, the rule, what would settle it. */
  const KIND = {
    funkcije: {
      say: q => `Пријава од ${day(q.d)} наводи месечну накнаду за ${many(q.p.length, 'функцију', 'функције', 'функција')} без уписаног краја.`,
      facts: q => q.p.map(p => `${esc(p[0])}, ${esc(p[1])}<small>${esc(p[3])} динара месечно, од ${day(p[2])} ${p[4] ? 'Исти орган стоји и у регистру функција.' : 'У регистру функција тог дана нема овог органа, стоји само у пријави.'}</small>`),
      how: 'Узети су само редови последње пријаве са називом функције, месечним износом већим од нуле и без датума краја. Исти орган под два имена броји се једном. Најмање две функције нису изабране директно на изборима.',
      may: ['Закон или други пропис тражи да иста особа врши обе функције.', 'Агенција је дала сагласност, а она се не види у јавном делу регистра.', 'Нека функција је престала, а крај није уписан.', 'Одборници и посланици смеју да имају још неку функцију у границама закона.'],
      rule: 'Члан 56. Закона о спречавању корупције: једна јавна функција, а друга само ако то налаже пропис или уз сагласност Агенције.',
      need: 'Одлука Агенције о сагласности за сваку додатну функцију, или пропис који на њу обавезује.',
      ask: q => `Тражим копију одлуке о сагласности за вршење друге јавне функције за функционера из пријаве број ${q.r}, или обавештење да сагласност није тражена.`,
    },
    udeo: {
      say: q => q.u.length === 1 ? `Пријава од ${day(q.d)} наводи удео од ${q.u[0][1]} одсто у фирми, а истог дана у регистру стоји и јавна функција.` : `Пријава од ${day(q.d)} наводи уделе веће од 3 одсто на ${many(q.u.length, 'месту', 'места', 'места')}, а истог дана у регистру стоји и јавна функција.`,
      facts: q => q.u.map(u => `${esc(u[0])}<small>удео ${esc(u[1])} одсто</small>`),
      how: 'Узет је сваки удео већи од 3 одсто из последње пријаве, поднете од 1. септембра 2020. Задруге, предузетници, фондације и школе нису узете. Назив фирме је преписан из регистра.',
      note: q => q.rok ? 'У регистру јавна функција стоји и 31 дан пре ове пријаве, па је рок од 30 дана за пренос права већ био прошао.' : 'Пријава је поднета у првих 30 дана функције, па рок за пренос права тада још није истекао.',
      may: ['Управљачка права су пренета на другу особу, а јавни приказ то не показује.', 'Фирма не послује или је у међувремену продата.', 'Удео није на име функционера. Јавни приказ не каже чији је.', 'Правило се на ову функцију можда не односи у целини. То може да потврди само Агенција.'],
      rule: 'Чланови 51. и 52. Закона о спречавању корупције: управљачка права се преносе у року од 30 дана, осим за удео до 3 одсто.',
      need: 'Обавештење Агенцији о томе на кога су пренета управљачка права, и историја власника фирме у АПР-у.',
      ask: q => `Тражим копију обавештења о преносу управљачких права у привредном друштву ${q.u.slice(0, 3).map(u => `„${u[0]}”`).join(', ')}${q.u.length > 3 ? ' и осталим друштвима' : ''} за функционера из пријаве број ${q.r}.`,
    },
    kupovina: {
      say: q => `Између пријава од ${day(q.pre[0])} и ${day(q.d)} број непокретности је порастао са ${q.pre[2]} на ${q.na}. Као купљено је први пут наведено:`,
      facts: q => q.k.map(k => `${esc(k[0])}, ${/\d/.test(k[1]) ? esc(k[1]) : 'површина није наведена'}${k[2] ? `<small>део ${esc(k[2])}</small>` : ''}`)
        .concat(q.g ? [`приход из јавних извора у новијој пријави: ${esc(q.g)} годишње`] : []),
      how: 'Упоређене су две узастопне пријаве. Узето је најмање две одвојене куповине: станови, куће и пословни простори се броје сваки за себе, а све земљиште заједно највише као једна. Гараже се не броје. Број непокретности мора бити већи него у свим ранијим пријавама, а функција уписана бар половину тог времена. Цена се не процењује.',
      note: q => q.kr ? 'У истој пријави стоји и куповина на кредит.' : '',
      may: ['Уштеђевина, кредит, продаја друге имовине, наслеђе или приход других чланова домаћинства.', 'Више редова је једна куповина, на пример стан или локал уписан у деловима.', 'Купљено раније, а уписано тек у овој пријави.', 'Грешка у упису површине или основа.'],
      rule: 'Члан 69. Закона о спречавању корупције: битна промена имовине пријављује се за претходну годину.',
      need: 'Део пријаве о основу и извору средстава и извештај Агенције о провери имовине, ако постоји.',
      ask: q => `Тражим податак да ли је пријава број ${q.r} била предмет провере тачности и потпуности података, и копију извештаја о провери ако постоји.`,
    },
  };

  const text = q => q.t || (q.t = fold([q.n, q.l, ...q.f.flatMap(f => [f[0], f[1]]), ...(q.p || []).flatMap(p => [p[0], p[1]]), ...(q.u || []).map(u => u[0])].join(' ')));
  function matches(q, f) {
    if (f.vrsta && q.v !== f.vrsta) return false;
    if (f.mesto === NONE ? q.m.length : f.mesto && !q.m.includes(f.mesto)) return false;
    return fold(f.q).split(/[^a-z0-9]+/).filter(Boolean).every(w => text(q).includes(w));
  }
  const post = (f, data) => `${esc(f[0])}, ${esc(f[1])}<small>од ${day(f[2])} ${f[3] ? `до ${day(f[3])}` : `уписано без краја у копији од ${day(data.kopija)}`}${!f[3] && /^Народна скупштина/.test(f[1]) ? ' Мандати 14. сазива завршени су 17. новембра 2026.' : ''}</small>`;

  function rowHTML(q, data) {
    const k = KIND[q.v], note = k.note ? k.note(q) : '', over = q.f.length && q.f.every(f => f[3]);
    return `<article class="pr-red"><span class="sd-tag">питање за проверу</span> <span class="sd-state">${esc(data.vrste[q.v])}</span>
      <h2>${esc(q.n)} <small lang="sr-Latn">у регистру: ${esc(q.l)}</small></h2>
      <p>${esc(k.say(q))}</p>${list(k.facts(q))}${note ? `<p>${note}</p>` : ''}
      <p><strong>Функције у регистру на дан пријаве</strong></p>${list(q.f.map(f => post(f, data)))}${over ? '<p>Све ове функције су у међувремену завршене.</p>' : ''}
      <p>${out(AGENCY(q.r), `Пријава у Агенцији од ${day(q.d)}`)}${q.pre ? ` ${out(AGENCY(q.pre[1]), `Старија пријава од ${day(q.pre[0])}`)}` : ''} ${out(MIRROR + q.s, 'Цео профил у огледалу регистра')}</p>
      <details><summary>Обична објашњења и како се проверава</summary>
        <p><strong>Шта може да објасни ово</strong></p>${list(k.may.map(esc))}
        <p><strong>Како је добијено.</strong> ${k.how}</p>
        <p><strong>Правило.</strong> ${out(LAW, k.rule)}</p>
        <p><strong>Документ који би решио питање.</strong> ${k.need}</p>
        <p class="pr-zahtev"><strong>Текст за захтев Агенцији:</strong> ${esc(k.ask(q))}</p>
        <p><a href="trazi.html">Направи захтев за документ</a></p>
      </details></article>`;
  }

  function totalsHTML(data) {
    const z = data.zbir, n = data.redovi.length;
    return `<ul class="pr-brojke"><li><strong>${num(z.profila)}</strong><span>профила прочитано</span></li><li><strong>${num(z.saPrijavom)}</strong><span>има бар једну пријаву у копији</span></li>
      <li><strong>${num(z.proverljivo)}</strong><span>има пријаву од 1. септембра 2020. и функцију тог дана, па је могло да се рачуна</span></li><li><strong>${num(n)}</strong><span>${rowsWord(n).replace(/^\S+ /, '')} за проверу</span></li></ul>
      <p class="sd-muted">Копија регистра је од ${day(data.kopija)} Од тада су неке функције могле да престану, па „уписано без краја” не значи да особа и сада ради тај посао.</p>`;
  }
  /* What the register holds for the chosen town, so that an empty list is not read as a clean one. */
  function townHTML(f, data) {
    if (f.mesto === NONE) return '<p class="sd-muted">Овде су органи чији назив не помиње место: министарства, Скупштина, покрајински и други државни органи.</p>';
    const m = data.mesta[f.mesto]; if (!m) return '';
    return `<p class="sd-muted">${esc(m[0])}: ${many(m[1], 'функционер', 'функционера', 'функционера')} са функцијом уписаном без краја, од тога ${num(m[2])} са пријавом од 1. септембра 2020. За остале нема шта да се упореди. Зато мало питања не значи да је све проверено.</p>`;
  }
  function rulesHTML(data) {
    const z = data.zbir, n = k => data.redovi.filter(q => q.v === k).length;
    return `<h2>Како је рађено</h2>
      <p>Извор је сачувана копија регистра Агенције за спречавање корупције од ${day(data.kopija)} Прочитана је у ${out('https://imovina-funkcionera.online/', 'огледалу регистра')}, а свака пријава води и на оригинал у Агенцији. Пријаве нису прочитане код ${num(z.necitko)} профила, јер страна није могла да се рашчлани.</p>
      <h3>Врсте питања и праг</h3>
      <ul><li>${esc(data.vrste.funkcije)}: ${n('funkcije')}. Две плаћене функције су честе и често дозвољене, па нису ред. Таквих је ${num(z.dvePlacene)}.</li>
      <li>${esc(data.vrste.udeo)}: ${n('udeo')}. Рачуна се по особи, не по фирми.</li>
      <li>${esc(data.vrste.kupovina)}: ${n('kupovina')}. Једна куповина између две пријаве није ред. Таквих случајева је ${num(z.jednaKupovina)}.</li></ul>
      <h3>Редослед</h3>
      <p>Прво иду питања иза којих стоји више одвојених уписа, па новија пријава, па име. Уписи су пријава, функција у регистру, потврда плаћене функције, старија пријава и истек рока од 30 дана. Место на списку није оцена особе.</p>
      <h3>Како је одређено место</h3>
      <p>Место се чита из назива органа, на пример „Скупштина општине Брус”. Орган који у називу нема место је под „Орган без места у називу”.</p>
      <h3>Ручна провера</h3>
      <p>Сви редови су упоређени са копијом регистра 26. децембра 2026. Прва правила за куповине нису издржала проверу, па су пооштрена и списак је поново прочитан. Жива страна Агенције није могла да се отвори.</p>
      <h3>Шта овде нема</h3>
      <p>Нема веза између фирме и уговора или конкурса истог органа. Регистар не даје матични број фирме, а по називу и месту није нађен ниједан поуздан пар. Нема адреса, чланова породице, вредности имовине ни процена.</p>
      <p>Уочена грешка исправља се чим се потврди. <a href="index.html#/metod">Метод Досијеа</a>. Посланици су посебно на страни <a href="poslanici.html">Посланици</a>.</p>`;
  }

  /* The address holds the filter: ?mesto=70343&vrsta=udeo&q=ime */
  function readAddress(search, data) {
    const s = new URLSearchParams(search), at = s.get('mesto') || '', kind = s.get('vrsta') || '';
    return { mesto: at === NONE || Object.hasOwn(data.mesta, at) ? at : '', vrsta: Object.hasOwn(data.vrste, kind) ? kind : '', q: (s.get('q') || '').slice(0, 80) };
  }
  function writeAddress(f) {
    const s = new URLSearchParams(); for (const k of ['mesto', 'vrsta', 'q']) if (f[k]) s.set(k, f[k]);
    return s.toString() ? '?' + s : '';
  }

  function start(win) {
    const doc = win.document, $ = id => doc.getElementById(id), ids = { mesto: 'pr-mesto', vrsta: 'pr-vrsta', q: 'pr-q' };
    let data, f, shown = STEP;
    const options = (el, items, value) => { el.innerHTML = items.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''); el.value = value; };
    function draw() {
      const rows = data.redovi.filter(q => matches(q, f)), count = (m, v) => data.redovi.filter(q => matches(q, { mesto: m, vrsta: v, q: '' })).length;
      if ($('pr-mesto').options.length < 2) options($('pr-mesto'), [['', `Цела Србија (${data.redovi.length})`], [NONE, `Орган без места у називу (${count(NONE, '')})`], ...Object.entries(data.mesta).map(([k, m]) => [k, `${m[0]} (${count(k, '')})`]).sort((a, b) => a[1].localeCompare(b[1], 'sr'))], f.mesto);
      options($('pr-vrsta'), [['', `Све врсте (${count(f.mesto, '')})`], ...Object.entries(data.vrste).map(([k, t]) => [k, `${t} (${count(f.mesto, k)})`])], f.vrsta);
      $('pr-poruka').textContent = rows.length ? `${rowsWord(rows.length)} за проверу.` : 'Нема питања за овај избор. То не значи да је све проверено.';
      $('pr-mesni').innerHTML = townHTML(f, data);
      $('pr-redovi').innerHTML = rows.slice(0, shown).map(q => rowHTML(q, data)).join('');
      $('pr-jos').hidden = rows.length <= shown;
    }
    const go = () => { shown = STEP; draw(); win.history.replaceState(null, '', win.location.pathname + writeAddress(f) + win.location.hash); };
    $('pr-forma').addEventListener('submit', e => e.preventDefault());
    $('pr-forma').addEventListener('input', () => { if (!data) return; for (const k in ids) f[k] = $(ids[k]).value; go(); });
    $('pr-ponisti').addEventListener('click', () => { if (!data) return; f = { mesto: '', vrsta: '', q: '' }; for (const k in ids) $(ids[k]).value = ''; go(); });
    $('pr-jos').addEventListener('click', () => { const n = shown; shown += STEP; draw(); const next = $('pr-redovi').children[n]; if (next) { next.tabIndex = -1; next.focus(); } });
    win.fetch('provera-data/osnova.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
      data = d; f = readAddress(win.location.search, d); $('pr-q').value = f.q;
      $('pr-zbir').innerHTML = totalsHTML(d); $('pr-pravila').innerHTML = rulesHTML(d); draw();
    }).catch(() => { $('pr-poruka').textContent = 'Подаци се нису учитали. Провери везу и освежи страну.'; });
  }
  return { start, fold, matches, rowHTML, townHTML, totalsHTML, rulesHTML, readAddress, writeAddress, KIND, NONE };
});
