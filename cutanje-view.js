/* „Исти дан у насловима": one case, one day, the headlines side by side. The address keeps the choice (#predmet=…&dan=…), nothing is sent. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const link = (u) => (/^https?:\/\//.test(u) ? esc(u) : '#');
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const date = (d) => { const [y, m, x] = d.split('-').map(Number); return `${x}. ${m}. ${y}.`; };
  const longDate = (d) => { const [y, m, x] = d.split('-').map(Number); return `${x}. ${MONTHS[m - 1]} ${y}.`; };
  const shift = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
  // 1 наслов, 2 наслова, 5 наслова
  const plural = (n, one, few, many) => `${num(n)} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`;
  const FIRST = 9, PAIRS = 6;
  let base, part, day;
  const name = (o) => base.mediji[o][0];
  const load = (f) => fetch(`cutanje-data/${f}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  // Headlines stay in the script in which the outlet wrote them.
  const title = (t, u) => `<a class="cu-n" translate="no" lang="${/[\u0400-\u04ff]/.test(t) ? 'sr-Cyrl' : 'sr-Latn'}" href="${link(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;

  function outletCard(outlet, step) {
    const own = step.h.filter((h) => h[0] === outlet), more = step.n[outlet] - own.length;
    const days = new Set(own.map((h) => h[1]));
    const one = (h) => `${title(h[2], h[3])}${days.size > 1 ? `<p class="cu-jos">${date(h[1])}</p>` : ''}`;
    return `<li><p class="cu-ko">${esc(name(outlet))}<span>${days.size === 1 ? date(own[0][1]) : ''}</span></p>`
      + own.slice(0, 2).map(one).join('')
      + (own.length > 2 ? `<details><summary>Још наслова</summary>${own.slice(2).map(one).join('')}</details>` : '')
      + (more > 0 ? `<p class="cu-jos">и још ${plural(more, 'наслов', 'наслова', 'наслова')} у нашој архиви</p>` : '') + '</li>';
  }

  function showDay(focus) {
    const step = part.koraci.find((s) => s.d === day);
    // by name: no order of worth
    const order = Object.keys(step.n).sort((a, b) => name(a).localeCompare(name(b), 'sr'));
    const cards = order.map((o) => outletCard(o, step));
    const told = step.t.length
      ? `<ul class="cu-sta">${step.t.map(([t, src]) => `<li>${esc(t)}${src.length ? `<small>Извор: ${src.map(([p, u]) => `<a href="${link(u)}" target="_blank" rel="noopener noreferrer">${esc(p)}</a>`).join(', ')}</small>` : ''}</li>`).join('')}</ul>`
      : '<p class="sd-muted">За овај дан наш предмет нема посебан запис. Издвојен је јер је више медија тада писало о предмету.</p>';
    $('cu-dan').innerHTML = `<h2>${longDate(day)}</h2>${told}
      <p class="sd-message">${plural(order.length, 'медиј', 'медија', 'медија')} у нашој архиви, поређано по азбуци</p>
      <ul class="cu-mreza">${cards.slice(0, FIRST).join('')}</ul>
      ${cards.length > FIRST ? `<details><summary>Прикажи још ${plural(cards.length - FIRST, 'медиј', 'медија', 'медија')}</summary><ul class="cu-mreza">${cards.slice(FIRST).join('')}</ul></details>` : ''}
      <p class="sd-muted">За медиј којег овде нема не тврдимо ништа: можда је писао, а ми тај наслов немамо. <a href="index.html#/slucaj/${esc(part.id)}">Цео предмет у Досијеу</a></p>`;
    for (const b of $('cu-dani').children) b.setAttribute('aria-pressed', String(b.dataset.d === day));
    history.replaceState(null, '', `#predmet=${part.id}&dan=${day}`);
    if (focus) $('cu-dan').focus({ preventScroll: true });
  }

  async function showCase(id, wanted) {
    $('cu-poruka').hidden = false; $('cu-poruka').textContent = 'Учитавање…';
    try { part = await load(id); } catch { $('cu-poruka').textContent = 'Подаци нису учитани. Провери везу и покушај поново.'; return; }
    $('cu-poruka').hidden = true;
    $('cu-predmet').value = id;
    const size = (s) => Object.keys(s.n).length;
    const best = part.koraci.reduce((a, b) => (size(b) > size(a) ? b : a));
    day = part.koraci.some((s) => s.d === wanted) ? wanted : best.d;
    $('cu-dani').innerHTML = part.koraci.map((s) => `<button type="button" data-d="${s.d}" aria-pressed="false">${date(s.d)}<small>${plural(size(s), 'медиј', 'медија', 'медија')}</small></button>`).join('');
    showDay();
    const on = $('cu-dani').querySelector('[aria-pressed="true"]');
    $('cu-dani').scrollLeft = on.offsetLeft - $('cu-dani').offsetLeft - 20;
  }

  function pairs() {
    const names = Object.fromEntries(base.predmeti.map((p) => [p[0], p[1]]));
    const row = ([c, d, a, b]) => `<li><h3><time datetime="${d}">${date(d)}</time> ${esc(names[c])}</h3><div class="cu-par">${[a, b].map((x) => `<div><p class="cu-ko">${esc(name(x[0]))}</p>${title(x[1], x[2])}</div>`).join('')}</div></li>`;
    const all = [...base.parovi].reverse().map(row);
    $('cu-parovi').innerHTML = `<h2>Исти дан, два наслова</h2><p class="sd-muted">Сами смо изабрали по два различита наслова из истог дана о истом предмету. То није узорак и није оцена медија. Сваки медиј је тог дана могао да има и друге наслове.</p>
      <ul class="cu-parovi">${all.slice(0, PAIRS).join('')}</ul><details><summary>Прикажи још ${plural(all.length - PAIRS, 'пар', 'пара', 'парова')}</summary><ul class="cu-parovi">${all.slice(PAIRS).join('')}</ul></details>`;
  }

  function rest() {
    $('cu-pravila').innerHTML = `<h2>Како је рађено</h2>
      <p class="sd-muted">Прегледали смо ${plural(base.naslova, 'наслов', 'наслова', 'наслова')} од октобра 2024. до ${date(shift(base.doDana, 1))} За сваки предмет смо написали правило од више речи. Само име особе није довољно. Прочитали смо 808 различитих нађених наслова и још 150 насумично изабраних. Погрешних је било између један и два на сто, па понеки погрешан наслов може да се нађе и овде.</p>
      <p class="sd-muted">Наслов рачунамо уз дан ако је објављен од једног дана пре до три дана после. Наслове о деци, члановима породице, болести и настрадалима по имену не преносимо.</p>
      <p class="sd-muted">Архива није иста за све дане. За неке дане и медије имамо скоро све наслове, а за друге само понеки. Зато број наслова није оцена медија, а то што неко овде недостаје не значи да није писао. Наслове је писао медиј наведен изнад њих. Преносимо их како су објављени и не потврђујемо шта у њима пише.</p>`;
  }

  async function start() {
    try { base = await load('osnova'); } catch { $('cu-poruka').textContent = 'Подаци нису учитани. Провери везу и покушај поново.'; return; }
    const list = [...base.predmeti].sort((a, b) => a[1].localeCompare(b[1], 'sr'));
    $('cu-predmet').innerHTML = list.map(([id, n, k]) => `<option value="${esc(id)}">${esc(n)} (${plural(k, 'дан', 'дана', 'дана')})</option>`).join('');
    $('cu-predmet').addEventListener('change', (e) => showCase(e.target.value));
    $('cu-dani').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { day = b.dataset.d; showDay(true); } });
    pairs(); rest();
    const open = () => {
      const q = new URLSearchParams(location.hash.slice(1)), id = q.get('predmet');
      const known = list.some((p) => p[0] === id);
      if (!known && location.hash && part) return;             // the skip link, not a case
      showCase(known ? id : 'vucevic-novi-sad-expropriation-arrests-2026', q.get('dan'));
    };
    window.addEventListener('hashchange', open);
    open();
  }
  start();
})();
