/* Рентген установе: претрага, једна установа, једно место и почетни спискови. Све ради у прегледачу.
   У адреси стоји само ознака установе (u), место (mesto) или реч претраге (q). Ништа се не чува.
   Подаци: scripts/build_ustanova.py. Свака ставка: [особа, функција, од, до, (последња пријава), ("x" = члан кога бројимо)]. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_USTANOVA = api; api.start(root); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MIRROR = 'https://imovina-funkcionera.online/';
  const DIR = 'ustanova-data/', FEW = 12, OPEN = 99991231;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = (n) => (n > 1 ? `${n % 100}. ${Math.floor(n / 100) % 100}. ${Math.floor(n / 10000)}.` : '');
  const num = (iso) => +iso.replace(/-/g, '');
  const ms = (n) => Date.UTC(Math.floor(n / 10000), (Math.floor(n / 100) % 100) - 1, n % 100);
  const days = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many; };
  const count = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;
  /* „13 година и 2 месеца", rounded down */
  function span(a, b) {
    const m = Math.max(0, (Math.floor(b / 10000) - Math.floor(a / 10000)) * 12 + (Math.floor(b / 100) % 100) - (Math.floor(a / 100) % 100) - (b % 100 < a % 100 ? 1 : 0));
    const y = Math.floor(m / 12), r = m % 12, parts = [];
    if (y) parts.push(count(y, 'годину', 'године', 'година'));
    if (r) parts.push(count(r, 'месец', 'месеца', 'месеци'));
    return parts.join(' и ') || count(days(a, b), 'дан', 'дана', 'дана');
  }

  /* ---- search: Cyrillic, Latin, no diacritics, one or two slips in longer words ---- */
  const CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
  const fold = (text) => String(text || '').toLowerCase().replace(/đ/g, 'dj').replace(/[а-џ]/g, (c) => CYR[c] ?? c).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const SHORT = { bia: 'bezbednosno informativna agencija', eps: 'elektroprivreda srbije', rfzo: 'republicki fond zdravstveno osiguranje', rgz: 'republicki geodetski zavod', jp: 'javno preduzece', jkp: 'javno komunalno preduzece', os: 'osnovna skola', dz: 'dom zdravlja', csr: 'centar za socijalni rad', mup: 'ministarstvo unutrasnjih poslova', bg: 'beograd', ns: 'novi sad', kc: 'klinicki centar', ukc: 'univerzitetski klinicki centar', vma: 'vojnomedicinska akademija', ojt: 'osnovno javno tuzilastvo', vjt: 'vise javno tuzilastvo' };
  const LONG = { jp: 'javno preduzece', jkp: 'javno komunalno preduzece' };
  const EMPTY = new Set(['u', 'i', 'za', 'na', 'sa', 'od', 'the', 'grada', 'opstine']);
  const slug = (name) => fold(name).replace(/ /g, '-');

  /* Slips between two words, counted no further than max. A swap of two neighbours is one slip. */
  function slips(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let before = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
      const row = [i];
      for (let j = 1; j <= b.length; j += 1) {
        row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
      }
      if (Math.min(...row) > max) return max + 1;
      before = last; last = row;
    }
    return last[b.length];
  }
  function prepare(list) {
    const makers = list.osnivaci;
    const bodies = list.tela.map(([i, n, k, m, f, c, part]) => {
      const places = m.map((x) => list.mesta[x][1]), maker = f >= 0 ? makers[f] : '';
      const own = fold(n).split(' ').flatMap((w) => (LONG[w] ? [w, ...LONG[w].split(' ')] : [w]));
      return { i, n, k, m: m.map((x) => list.mesta[x][0]), places, f: maker, c, part, words: [...own, ...fold(places.join(' ')).split(' '), ...fold(maker).split(' ')].filter(Boolean), own: own.length };
    });
    return { bodies, byId: new Map(bodies.map((b) => [b.i, b])), vocab: null };
  }
  /* Every word of the question must be in the name, the town or the founder. Better: a whole word, then a beginning, then a slip. */
  function find(book, q, limit = 40) {
    const raw = fold(q).split(' ').filter(Boolean);
    const asked = raw.flatMap((w) => (SHORT[w] ? SHORT[w].split(' ') : [w])).filter((w, _, all) => !EMPTY.has(w) || all.length === 1);
    if (!asked.length || (asked.length === 1 && asked[0].length < 2)) return [];
    const memo = new Map();
    const score = (w, word) => {
      const key = `${w} ${word}`;
      if (memo.has(key)) return memo.get(key);
      let s = 0;
      if (w === word) s = 10;
      else if (word.startsWith(w)) s = 8;
      else if (w.length >= 4) {
        const max = w.length >= 8 ? 2 : 1, near = Math.min(slips(w, word, max), word.length > w.length ? slips(w, word.slice(0, w.length), max) : 9);
        if (near <= max && w[0] === word[0]) s = 6 - near;
      }
      memo.set(key, s);
      return s;
    };
    const out = [];
    for (const b of book.bodies) {
      let total = 0;
      for (const w of asked) {
        let best = 0;
        for (let j = 0; j < b.words.length && best < 10; j += 1) best = Math.max(best, score(w, b.words[j]) - (j >= b.own ? 0.5 : 0));
        if (best <= 0) { total = 0; break; }
        total += best;
      }
      if (total) out.push([total / asked.length - b.own * 0.05 + Math.min(b.c, 60) / 400, b]);
    }
    const top = Math.max(0, ...out.map((x) => x[0]));
    return out.filter((x) => x[0] > top - 4).sort((x, y) => y[0] - x[0] || x[1].n.localeCompare(y[1].n, 'sr')).slice(0, limit).map((x) => x[1]);
  }

  /* ---- one institution in words ---- */
  const isActing = (role) => /^(в\.? ?д|в\.? ?ф|вршилац|привремени|председник привременог)/i.test(role);
  const roleText = (role) => { if (!/[а-џ]/i.test(role)) return 'функција није наведена'; const t = String(role).replace(/^В\.\s?Д\.?\s?/i, 'в.д. ').replace(/^ВД\s/i, 'в.д. ').replace(/^В\.\s?Ф\.?\s?/i, 'в.ф. '); return /^в\.[дф]\. /.test(t) ? t.slice(0, 5) + t.slice(5, 6).toLowerCase() + t.slice(6) : t.charAt(0).toLowerCase() + t.slice(1); };
  /* When a head's row ends: its own end, else the next person's start (then the end is not written down), else the last declaration, else the copy. */
  function ends(rows, copied) {
    return rows.map((r, i) => {
      if (r[3]) return { to: r[3], how: 'zna' };
      const next = rows.slice(i + 1).find((x) => x[2] > r[2] && x[0] !== r[0]);
      if (r[4]) return { to: Math.max(r[4], r[2]), how: 'prijava' };
      return next ? { to: next[2], how: 'otvoren' } : { to: copied, how: 'traje' };
    });
  }
  /* The day from which the present head has held the post without a break, renewals included. */
  function heldSince(p, roles) {
    const now = p.h[p.s.now], act = isActing(roles[now[1]]);
    let from = now[2];
    p.h.slice(0, p.s.now).reverse().forEach((r) => { if (r[0] === now[0] && isActing(roles[r[1]]) === act && (r[3] || r[4]) && days(r[3] || r[4], from) <= 31 && r[2] < from) from = r[2]; });
    return from;
  }
  function sentence(p, roles, copied) {
    const s = p.s;
    if (!s) {
      const n = p.o.filter((r) => !r[3] && !r[4] && r[5] !== 'x').length + (p.br ? p.br[0] + p.br[2] : 0);
      return `У копији регистра нисмо нашли руководиоца ове установе, па се види само ко је у одборима и на другим функцијама${n ? '' : ', и то само раније'}.`;
    }
    const first = `Од ${Math.floor(s.since / 10000)}. године на челу ${plural(s.people, 'је забележена', 'су забележене', 'је забележено')} ${count(s.people, 'особа', 'особе', 'особа')}`;
    const open = (s.gaps || []).find((g) => g[2]);
    if (s.several) return `${first}. Регистар овде истовремено води више људи на истој функцији, па се редослед не може поуздано прочитати.`;
    if (open) return `${first}, а од ${day(open[0])} до копије регистра (${day(copied)}) нема новог уписа руководиоца: ${span(open[0], copied)}.${s.stale ? ' У регистру је без краја остао и старији упис, али је после њега уписан новији.' : ''}`;
    if (s.now === undefined) {
      const last = Math.max(...p.h.map((r) => r[3] || r[4] || r[2]));
      return `${first}. Последњи податак о томе је из ${Math.floor(last / 10000)}. године, па се не види ко је на челу данас.`;
    }
    const now = p.h[s.now], name = p.p[now[0]][1], role = roles[now[1]], since = heldSince(p, roles);
    if (s.old) return `${first}. Као последњи је уписан ${name}, ${roleText(role)} од ${day(now[2])} Тај упис годинама ништа не потврђује, па је могуће да само није затворен.`.replace('је уписан', 'стоји');
    const past = (s.gaps || []).filter((g) => !g[2]).sort((a, b) => days(b[0], b[1]) - days(a[0], a[1]))[0];
    const hole = past && days(past[0], past[1]) >= 90 ? ` Између ${day(past[0])} и ${day(past[1])} нико није био уписан.` : '';
    if (s.acting) {
      const long = s.acting < since ? `Стални руководилац није уписан бар ${span(s.acting, copied)}, од ${day(s.acting)}` : `То траје ${span(since, copied)}.`;
      const says = s.says ? ` У пријави од ${day(s.says)} иста особа ову функцију пише без ознаке вршиоца дужности, па се два уписа не слажу.` : '';
      return `${first}. На дан копије то је ${name}, ${roleText(role)} од ${day(since)} ${long}${says}${hole}`;
    }
    return `${first}. На дан копије то је ${name}, ${roleText(role)} од ${day(since)}${hole}`;
  }

  /* What to ask for: at most three documents, chosen by what is seen. The texts of the letters are in trazi-view.js. */
  function requests(p, copied) {
    const s = p.s || {}, out = [], year = (n) => Math.floor(n / 10000);
    const gap = (s.gaps || []).slice().sort((a, b) => days(b[0], b[1]) - days(a[0], a[1]))[0];
    const add = (kind, title, why, from) => { if (out.length < 3 && !out.some((x) => x.kind === kind)) out.push({ kind, title, why, from }); };
    const appointed = !['sud', 'tuzilastvo', 'opstina', 'skupstina'].includes(p.k);
    if (gap && days(gap[0], gap[1]) >= 90) add('ovlascenje', 'Одлука о томе ко је потписивао и заступао установу', `У регистру нико није уписан од ${day(gap[0])}${gap[2] ? '' : ` до ${day(gap[1])}`}. Неко је и тада морао да потписује.`, year(gap[0]));
    if (s.acting && appointed) add('konkurs', 'Одлука о конкурсу за директора и акт којим је завршен', 'Вршилац дужности је привремено решење. Конкурс показује да ли је тражен стални руководилац.', year(s.acting));
    if (s.people) add('resenja', 'Решења о именовању и разрешењу руководилаца', 'Из решења се види ко је предложио, на колико и зашто је неко разрешен.', Math.max(year(s.since), year(copied) - 6));
    if (p.o.length || p.br) add('odbor', p.k === 'skola' ? 'Решења о именовању школског одбора' : 'Одлуке о именовању одбора и накнаде члановима', 'Регистар показује ко је именован, а не ко га је предложио и колико је плаћен.', year(copied) - 3);
    add('izvestaj', 'Последњи извештај о раду и финансијски извештај', 'Показује како је установа радила у времену ових промена.', year(copied) - 1);
    return out.slice(0, 3);
  }
  const requestHref = (kind, name, from) => `trazi.html?dokument=${kind}&telo=${encodeURIComponent(name.slice(0, 160))}&od=${from}`;

  function readAddress(search) {
    const s = new URLSearchParams(search || ''), u = s.get('u') || '', m = s.get('mesto') || '';
    return { u: /^[a-z0-9-]{1,40}$/.test(u) ? u : '', mesto: /^\d{5}$/.test(m) ? m : '', q: (s.get('q') || '').slice(0, 100) };
  }

  /* „2022., и" is written „2022, и" */
  const clean = (text) => text.replace(/(\d{4})\.,/g, '$1,').replace(/(\d{4})\.\.(?=[\s<])/g, '$1.');

  /* ---- drawing ---- */
  const out = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const go = (id, text) => `<a href="ustanova.html?u=${encodeURIComponent(id)}" data-u="${esc(id)}">${esc(text)}</a>`;
  const person = (x) => out(`${MIRROR}funkcioner/${typeof x[0] === 'number' ? `${x[0]}-${slug(x[1])}` : x[0]}`, esc(x[1]));
  const when = (r) => (r[3] ? `${day(r[2])} до ${day(r[3])}` : r[4] > 1 ? `од ${day(r[2])} (тако пише у пријави од ${day(r[4])})` : `од ${day(r[2])}`);

  function strip(p, roles, copied, all) {
    const rows = p.h, stop = ends(rows, copied), gaps = (p.s.gaps || []).map((g) => ({ gap: g, a: g[0] }));
    // Unbroken terms of one person become one row with several bars.
    const people = [];
    rows.forEach((r, i) => {
      const mine = people.find((x) => x.who === r[0]);
      const bar = { a: r[2], b: stop[i].to, how: stop[i].how, act: isActing(roles[r[1]]), role: roles[r[1]], src: r[4] ? 'p' : 'r', r };
      const last = mine && mine.bars.at(-1);
      if (last && last.act === bar.act && last.how === 'zna' && bar.a >= last.a && days(last.b, bar.a) <= 31) {      // a renewal, not a new head
        if (bar.b > last.b) { last.b = bar.b; last.how = bar.how; }
        last.n = (last.n || 1) + 1;
      } else if (mine) mine.bars.push(bar); else people.push({ who: r[0], a: r[2], bars: [bar] });
    });
    const items = [...people, ...gaps].sort((x, y) => (y.bars ? y.bars.at(-1).a : y.a) - (x.bars ? x.bars.at(-1).a : x.a));
    const shown = all ? items : items.slice(0, FEW);
    const from = Math.min(...shown.map((x) => x.a)), t0 = ms(Math.floor(from / 10000) * 10000 + 101), t1 = ms(copied), at = (n) => Math.max(0, Math.min(100, ((ms(n) - t0) / (t1 - t0 || 1)) * 100));
    const y0 = Math.floor(from / 10000), y1 = Math.floor(copied / 10000), step = Math.max(1, Math.ceil((y1 - y0) / 5)), years = [];
    for (let y = y0; y <= y1; y += step) if (at(y * 10000 + 101) <= 95) years.push(y);
    const bar = (b) => `<i class="${b.act ? 'vd' : ''}${b.how === 'otvoren' || b.src === 'p' && b.how === 'prijava' ? ' nz' : ''}" style="left:${at(b.a).toFixed(2)}%;width:${Math.max(0.4, at(b.b) - at(b.a)).toFixed(2)}%"></i>`;
    const text = (b) => `${roleText(b.role)} ${b.how === 'zna' ? `${day(b.a)} до ${day(b.b)}` : b.how === 'traje' ? `од ${day(b.a)}, и на дан копије` : b.how === 'prijava' ? `од ${day(b.a)}, последњи помен у пријави од ${day(b.b)}` : `од ${day(b.a)}, крај није уписан`}${b.n ? ` (${count(b.n, 'упис', 'уписа', 'уписа')})` : ''}`;
    const row = (x) => (x.gap
      ? `<li class="rupa"><p><b>Нико није уписан</b><span>${day(x.gap[0])} до ${x.gap[2] ? 'копије регистра' : day(x.gap[1])} (${span(x.gap[0], x.gap[1])})</span></p><div class="us-track" aria-hidden="true"><i class="rupa" style="left:${at(x.gap[0]).toFixed(2)}%;width:${(at(x.gap[1]) - at(x.gap[0])).toFixed(2)}%"></i></div></li>`
      : `<li><p><b>${person(p.p[x.who])}</b><span>${x.bars.map((b) => esc(text(b))).join('<br>')}</span></p><div class="us-track" aria-hidden="true">${x.bars.map(bar).join('')}</div></li>`);
    return `<div class="us-axis" aria-hidden="true">${years.map((y) => `<span style="left:${Math.min(95, Math.max(4, at(y * 10000 + 101))).toFixed(2)}%">${y}</span>`).join('')}</div>
      <ol class="us-strip">${shown.map(row).join('')}</ol>
      ${items.length > shown.length ? `<p><button type="button" data-svi="h">Прикажи и ранијих ${items.length - shown.length}</button></p>` : ''}
      <p class="us-key"><span><span class="us-track"><i></i></span> стални</span><span><span class="us-track"><i class="vd"></i></span> вршилац дужности</span><span><span class="us-track"><i class="nz"></i></span> крај није уписан</span><span><span class="us-track"><i class="rupa"></i></span> нико није уписан</span></p>`;
  }

  function boards(p, dict) {
    const now = [], past = [];
    p.o.forEach((r) => { if (r[5] !== 'x') (r[3] || r[4] ? past : now).push(r); });
    const list = (rows) => dict.grupe.map((g, i) => [g, rows.filter((r) => dict.uGrupi[r[1]] === i)]).filter((x) => x[1].length).map(([g, mine], i) =>
      `<details${rows === now && i === 0 && mine.length <= 6 ? ' open' : ''}><summary>${esc(g)}: ${mine.length}</summary><ul class="us-people dva">${mine.map((r) => `<li>${person(p.p[r[0]])}<small>${esc(roleText(dict.uloge[r[1]]))}, ${when(r)}</small></li>`).join('')}</ul></details>`).join('');
    const b = p.br, counted = [];
    if (b && (b[0] || b[1])) counted.push(`Чланови школског одбора: ${b[0]} на дан копије, ${b[1]} раније.`);
    if (b && (b[2] || b[3])) counted.push(`Чланови изборне комисије: ${b[2]} на дан копије, ${b[3]} раније.`);
    return `<section><h2>Одбори и други функционери</h2>
      ${now.length ? `<h3>На дан копије</h3>${list(now)}` : '<p class="sd-muted">Ниједан други функционер није уписан као активан.</p>'}
      ${past.length ? `<h3>Раније</h3>${list(past)}` : ''}
      ${counted.length ? `<p class="sd-muted">${counted.join(' ')} То су грађани, родитељи и запослени, па их овде бројимо, а не именујемо.</p>` : ''}</section>`;
  }

  /* Who moved between this body and others. One register profile is one person; a shared name is never enough. */
  function moved(p, id, book, dict, all) {
    if (!p.l) return '';
    const own = [...p.h, ...p.o];
    const card = ([, who, posts]) => {
      const here = own.filter((r) => r[0] === who).map((r) => ({ a: r[2], here: 1, t: `${roleText(dict.uloge[r[1]])}, ${when(r)}` }));
      const there = posts.map((r) => ({ a: r[2], u: r[0], t: `${roleText(dict.uloge[r[1]])}, ${when([0, 0, r[2], r[3], r[4]])}` }));
      return `<li><b>${person(p.p[who])}</b><ol class="us-posts">${[...here, ...there].sort((x, y) => x.a - y.a).map((x) => `<li${x.here ? ' class="ovde"' : ''}>${x.here ? 'овде' : go(x.u, (book.byId.get(x.u) || { n: 'друга установа' }).n)}: ${esc(x.t)}</li>`).join('')}</ol></li>`;
    };
    const near = p.l.filter((x) => x[0] < 2), far = p.l.filter((x) => x[0] === 2), shown = all ? near : near.slice(0, FEW);
    const shared = new Map();
    near.forEach(([, , posts]) => new Set(posts.map((r) => r[0])).forEach((u) => shared.set(u, (shared.get(u) || 0) + 1)));
    const most = [...shared].filter((x) => x[1] >= 3).sort((x, y) => y[1] - x[1]).slice(0, 5);
    return `<section id="us-ljudi"><h2>Исти људи</h2>
      <p class="sd-muted">Ко је, поред ове, имао функцију и у другој установи у истом месту или код истог оснивача. Веза је направљена само преко истог броја у регистру, никад преко имена. Одборници често седе и у одборима установа које општина оснива. То је уобичајено и дозвољено, а овде се види ко и када.</p>
      ${most.length ? `<p>Највише истих људи има са: ${most.map(([u, n]) => `${go(u, (book.byId.get(u) || { n: '' }).n)} (${n})`).join(', ')}.</p>` : ''}
      ${near.length ? `<ul class="us-people">${shown.map(card).join('')}</ul>${near.length > shown.length ? `<p><button type="button" data-svi="l">Прикажи још ${near.length - shown.length}</button></p>` : ''}` : '<p>У истом месту и код истог оснивача нема таквих прелазака.</p>'}
      ${far.length ? `<details><summary>У другим местима и код других оснивача: ${far.length}</summary><ul class="us-people">${far.slice(0, 60).map(card).join('')}</ul></details>` : ''}</section>`;
  }

  function recorded(p) {
    const li = [];
    (p.c || []).forEach(([id, title, role]) => li.push(`<li><a href="index.html#/slucaj/${encodeURIComponent(id)}">${esc(title)}</a> <small>Предмет у коме се ово тело помиње${role ? `: ${esc(role)}` : ''}</small></li>`));
    const tools = new Map();
    (p.t || []).forEach((t) => tools.set(t[0], [...(tools.get(t[0]) || []), t]));
    tools.forEach((list) => li.push(`<li>Лупа, ${esc(list[0][3])}: ${list.slice(0, 8).map(([tool, id], i) => `<a href="lupa.html#alat=${encodeURIComponent(tool)}&amp;trag=${encodeURIComponent(id)}">траг ${i + 1}</a>`).join(', ')}${list.length > 8 ? ` и још ${list.length - 8}` : ''} <small>Сигнал за проверу, највиши ниво: ${{ висока: 'висок', средња: 'средњи', ниска: 'низак' }[list[0][2]] || ''}</small></li>`));
    if (p.q) li.push(`<li><a href="provera.html?q=${encodeURIComponent(p.p[p.q[0]][1])}">Шта вреди проверити</a> <small>${count(p.q.length, 'особа која је', 'особе које су', 'особа које су')} сада овде има питање о својој пријави имовине: ${p.q.map((i) => esc(p.p[i][1])).join(', ')}. То је питање о пријави, а не о овој установи.</small></li>`);
    if (p.g) li.push(`<li><a href="prati-novac.html?ko=${encodeURIComponent(p.g[0])}">Прати новац</a> <small>Доделе на медијским конкурсима од ${p.g[3]}. до ${p.g[4]}: ${p.g[1]}, укупно ${Math.round(p.g[2] / 1e5) / 10 >= 1 ? `${String(Math.round(p.g[2] / 1e5) / 10).replace('.', ',')} милиона` : p.g[2]} динара</small></li>`);
    return `<section><h2>Шта је већ забележено</h2>${li.length ? `<ul class="us-people us-rec">${li.join('')}</ul>` : '<p>На другим страницама Досијеа још нема ничега о овој установи.</p>'}</section>`;
  }

  function why(p, book) {
    const s = p.s || {}, li = [];
    if ((s.gaps || []).length) li.push('Рупа у регистру не значи да нико није радио тај посао. Најчешће је нови упис закаснио, установу је водио заменик, или је установа спојена или преименована.' + (p.k === 'opstina' || p.k === 'skupstina' ? ' Кад је скупштина распуштена, општину до избора води привремени орган.' : ''));
    if (s.acting) li.push('Вршилац дужности је дозвољен, али као привремено решење. Понекад траје дуго јер конкурс није успео, јер се чека сагласност или јер је у току спајање установа.');
    if (s.stale) li.push('Неки уписи немају крај иако је после њих уписан нови руководилац. Вероватно их нико није затворио.');
    if (s.people >= 5) li.push('Више руководилаца може да буде и последица законских рокова: вршилац дужности се често именује на годину дана, а председник суда на одређено време.');
    if (p.sl) li.push(`Сличан назив имају: ${p.sl.map((u) => go(u, (book.byId.get(u) || { n: '' }).n)).join(', ')}. То може да буде иста установа под старим именом, али може и друга. Нисмо их спајали.`);
    if (p.imena) li.push(`У регистру је уписана и овако: ${p.imena.map(esc).join('; ')}.`);
    return li.length ? `<section><h2>Обична објашњења</h2><ul>${li.map((x) => `<li>${x}</li>`).join('')}</ul></section>` : '';
  }

  function page(p, id, book, dict, base, all) {
    const copied = num(base.kopija), b = book.byId.get(id), ask = requests(p, copied);
    const places = p.m.map((c, i) => `<a href="ustanova.html?mesto=${c}" data-mesto="${c}">${esc(b.places[i] || c)}: све установе</a>`);
    return `<h2 class="us-name" id="us-ime">${esc(p.n)}</h2>
      <ul class="us-meta"><li class="sd-tag">${esc(base.vrste[b.k])}</li><li class="sd-tag">${count(p.svi, 'функционер', 'функционера', 'функционера')} у запису</li><li class="sd-tag">стање на ${day(copied)}</li></ul>
      <p class="us-one">${esc(sentence(p, dict.uloge, copied))}</p>
      <p class="sd-muted">${p.by.length ? `Функционере именује или бира: ${p.by.map(esc).join('; ')}. ` : ''}${places.join(' · ')}${p.org.length ? `${places.length ? ' · ' : ''}${out(`${MIRROR}organ/${p.org[0]}`, 'Страна у регистру')}` : ''}</p>
      ${p.h.length ? `<section><h2>Ко је био на челу</h2><p class="sd-muted">Функција: ${esc(p.cel)}. Од ${day(num(base.odKada))} регистар чува и завршене функције. За раније године види се само оно што су људи сами уписали у пријаве, па списак може да буде непотпун.</p>${strip(p, dict.uloge, copied, all.h)}</section>` : ''}
      ${why(p, book)}
      ${boards(p, dict)}
      ${moved(p, id, book, dict, all.l)}
      ${recorded(p)}
      <section><h2>Шта да затражиш</h2><p class="sd-muted">Свако може да тражи ове документе. Захтев је већ написан, ти додајеш своје име и шаљеш га.</p>
      ${ask.map((x) => `<div class="us-ask"><p><strong>${esc(x.title)}</strong></p><p>${esc(x.why)}</p><a href="${esc(requestHref(x.kind, p.n, x.from))}">Отвори готов захтев</a></div>`).join('')}</section>`;
  }

  function front(base) {
    const copied = num(base.kopija), item = (id, name, text) => `<li>${go(id, name)}<small>${text}</small></li>`;
    const fold3 = (rows) => rows.join('');
    return `<div class="us-fronts">
      <section><h2>Најдуже без сталног руководиоца</h2><p class="sd-muted">Вршиоци дужности се смењују или остају, а стални није уписан. Обично објашњење: конкурс није успео, чека се сагласност или спајање.</p><ul class="us-list">${fold3(base.vd.map(([i, n, a, k]) => item(i, n, `бар од ${day(num(a))}, ${span(num(a), copied)}, ${count(k, 'вршилац дужности', 'вршиоца дужности', 'вршилаца дужности')}`)))}</ul></section>
      <section><h2>Нема новог уписа руководиоца</h2><p class="sd-muted">Регистар је за то време бележио друге промене у истој установи, али не и руководиоца. Обично објашњење: упис касни, води је заменик или је установа преименована.</p><ul class="us-list">${fold3(base.rupe.map(([i, n, a, b, open, , other, stale]) => item(i, n, `од ${day(num(a))} до ${open ? 'копије регистра' : day(num(b))}, ${span(num(a), num(b))}; у том времену ${count(other, 'друга промена', 'друге промене', 'других промена')}${stale ? '. У регистру стоји и старији упис без краја' : ''}`)))}</ul></section>
      <section><h2>Највише промена на челу</h2><p class="sd-muted">Број различитих људи од ${day(num(base.odKada))}, откад регистар чува и завршене функције. Обично објашњење: вршиоци дужности се именују на кратке рокове, а изборна места се мењају после избора.</p><ul class="us-list">${fold3(base.smene.map(([i, n, k]) => item(i, n, `${count(k, 'особа', 'особе', 'особа')} на челу за три године`)))}</ul></section>
      <section><h2>Највећи круг истих људи</h2><p class="sd-muted">Места у којима је највећи део функционера прошао кроз три или више установа. Општина и скупштина се рачунају као једна. У малом месту има мање људи за исте послове, па је део преклапања очекиван.</p><ul class="us-list">${fold3(base.krug.filter((k) => k[2] >= 5).slice(0, 12).map(([c, n, many, two, all, bodies]) => `<li><a href="ustanova.html?mesto=${c}" data-mesto="${c}">${esc(n)}</a><small>${count(many, 'особа', 'особе', 'особа')} у три или више установа (${count(bodies, 'установа', 'установе', 'установа')} укупно), ${two} у две или више, од ${all} уписаних</small></li>`))}</ul></section></div>`;
  }

  function town(code, book, base, circle) {
    const here = book.bodies.filter((b) => b.m.includes(code)), name = here.length ? here[0].places[here[0].m.indexOf(code)] : '';
    if (!name) return '<p>За ово место нема установа у списку.</p>';
    const many = circle[code] || [], total = (base.krug.find((k) => k[0] === code) || [])[2] || many.length;
    return `<h2 class="us-name" id="us-ime">${esc(name)}: установе и људи</h2>
      ${many.length ? `<section><h2>Људи у три или више установа</h2><p class="sd-muted">Исти број у регистру, поређано од највише установа. Општина и скупштина се рачунају као једна. Више функција у низу је дозвољено. Питање је само како су ти људи изабрани.${total > many.length ? ` Приказано је првих ${many.length} од ${total}.` : ''}</p>
        <ul class="us-people">${many.map(([s, n, trail]) => `<li><b>${person([s, n])}</b><ol class="us-posts">${trail.map(([u, a]) => `<li>${go(u, (book.byId.get(u) || { n: '' }).n)}, од ${day(a)}</li>`).join('')}</ol></li>`).join('')}</ul></section>` : ''}
      <section><h2>Све установе у овом месту: ${here.length}</h2>${base.vrste.map((v, k) => [v, here.filter((b) => b.k === k)]).filter((x) => x[1].length).map(([v, list]) => `<details><summary>${esc(v)}: ${list.length}</summary><ul class="us-list">${list.map((b) => `<li>${go(b.i, b.n)}</li>`).join('')}</ul></details>`).join('')}
      <p class="sd-muted">Место је прочитано само из званичног назива. Установа без места у називу се не види овде, али је претрага налази.</p></section>`;
  }

  const rules = (base) => {
    const z = base.zbir, n = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, '.');
    return `<h2>Како је рађено</h2><ul>
      <li>Извор је копија регистра Агенције за спречавање корупције од ${day(num(base.kopija))}, прочитана у ${out(MIRROR, 'јавном огледалу регистра')}. Шта се догодило после тог дана, овде се не види.</li>
      <li>Обухваћено је ${n(z.tela)} установа и тела са најмање два функционера и ${n(z.zapisa)} уписаних функција, од тога ${n(z.izPrijava)} из самих пријава функционера.</li>
      <li>Функција без краја можда само није затворена у регистру. Кад после ње постоји новији руководилац, сматрамо да је завршена и пишемо да крај није уписан.</li>
      <li>Једна особа је један број у регистру. Исто име није довољно да се два записа споје.</li>
      <li>Исти назив са другим правописом је једна установа. Кад нисмо сигурни, две установе остају одвојене. Пријаве у којима назив не каже о ком месту је реч нису приказане.</li>
      <li>Ништа овде не значи да је неко погрешио. То су датуми из регистра и питања која следе из њих.</li></ul>`;
  };

  /* ---- the page ---- */
  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), tr = (s) => (win.DOSIJE_PISMO ? win.DOSIJE_PISMO.text(s) : s);
    const host = $('us-glavno'), list = $('us-nadjeno'), input = $('us-q');
    if (!host) return;
    const load = (name) => win.fetch(`${DIR}${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const say = (text) => { $('us-poruka').textContent = tr(text); };
    const parts = new Map(), part = (n) => { if (!parts.has(n)) parts.set(n, load(`deo-${n}`).catch((e) => { parts.delete(n); throw e; })); return parts.get(n); };
    let base = null, book = null, dict = null, circle = null, turn = 0, all = {}, timer = 0;
    const needBook = () => (book ? Promise.resolve(book) : Promise.all([load('spisak'), load('uloge')]).then(([l, u]) => { dict = u; book = prepare(l); return book; }));

    function results(q, quiet) {
      const found = q.trim() ? find(book, q) : [];
      list.innerHTML = tr(found.slice(0, 20).map((b) => `<li>${go(b.i, b.n)}</li>`.replace('</a></li>', `<small>${esc([base.vrste[b.k], b.places.join(', ') || b.f, count(b.c, 'функционер', 'функционера', 'функционера')].filter(Boolean).join(' · '))}</small></a></li>`)).join(''));
      if (!q.trim()) say(quiet ? 'Или погледај шта се одмах истиче.' : 'Упиши назив установе.');
      else say(found.length ? `Нађено: ${found.length >= 40 ? 'више од 40, прецизирај место' : count(found.length, 'установа', 'установе', 'установа')}.` : 'Нема такве установе у списку. Пробај само део назива и место. Установа може да буде уписана под другим званичним називом, а она са само једним уписаним функционером није у списку.');
    }
    async function show(focus) {
      const mine = turn += 1, a = readAddress(win.location.search);
      try {
        if (!base) base = await load('osnova');
        if (mine !== turn) return;
        $('us-pravila').innerHTML = tr(clean(rules(base)));
        if (!a.u && !a.mesto) {
          host.innerHTML = a.q ? '' : tr(clean(front(base)));
          if (!a.q) say('Упиши назив или погледај шта се одмах истиче.');
          list.innerHTML = '';
          doc.title = tr('Рентген установе | Досије');
          await needBook();
          if (mine !== turn) return;
          if (a.q) { if (input.value !== a.q) input.value = a.q; results(a.q); }
          return;
        }
        say('Учитавање…'); list.innerHTML = '';
        await needBook();
        if (a.u) {
          const b = book.byId.get(a.u);
          if (!b) { if (mine === turn) { host.innerHTML = tr(clean(front(base))); say('Те установе више нема у списку. Потражи је по називу.'); } return; }
          const p = (await part(b.part))[a.u];
          if (mine !== turn) return;
          host.innerHTML = tr(clean(page(p, a.u, book, dict, base, all)));
          doc.title = tr(`${p.n} | Рентген установе`);
          say(`Стање у регистру на ${day(num(base.kopija))}`);
        } else {
          circle = circle || await load('krug');
          if (mine !== turn) return;
          host.innerHTML = tr(clean(town(a.mesto, book, base, circle)));
          say('Установе и људи у једном месту.');
          doc.title = tr('Установе у месту | Рентген установе');
        }
        if (focus) { host.focus({ preventScroll: true }); $('us-poruka').scrollIntoView({ block: 'start' }); }
      } catch (_) { if (mine === turn) say('Подаци нису учитани. Провери везу и освежи страницу.'); }
    }
    const open = (query) => { all = {}; win.history.pushState(null, '', `ustanova.html${query}`); show(true); };
    doc.addEventListener('click', (e) => {
      const more = e.target.closest('[data-svi]'), a = e.target.closest('a[data-u], a[data-mesto]');
      if (more) { all[more.dataset.svi] = true; show(false).then(() => host.focus({ preventScroll: true })); return; }
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      open(a.dataset.u ? `?u=${encodeURIComponent(a.dataset.u)}` : `?mesto=${a.dataset.mesto}`);
    });
    input.addEventListener('input', () => { win.clearTimeout(timer); timer = win.setTimeout(() => { if (base) needBook().then(() => results(input.value, true)).catch(() => say('Списак није учитан. Освежи страницу.')); }, 160); });
    $('us-forma').addEventListener('submit', (e) => { e.preventDefault(); win.clearTimeout(timer); const q = input.value.trim(); if (q) { open(`?q=${encodeURIComponent(q)}`); } });
    win.addEventListener('popstate', () => { all = {}; show(false); });
    show(false);
  }

  return { start, fold, slug, find, prepare, sentence, requests, requestHref, ends, strip, page, front, town, rules, readAddress, span, day, days, isActing, roleText };
});
