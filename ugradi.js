/* Embed for a newsroom's page: ?predmet=<id> or ?s=<selection>. Same-origin data only; nothing is stored. */
((root, factory) => {
  const node = typeof module === 'object' && module.exports;
  const api = factory(node ? require('./sklopi-core.js') : root.DOSIJE_SKLOPI);
  if (node) module.exports = api;
  else api.mount(root);
})(globalThis, C => {
  'use strict';
  const DIR = 'sklopi-podaci/', LAST = 6;
  const { esc, safeUrl } = C;
  const a = (url, text) => (safeUrl(url) ? `<a href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text));

  function render(d, link) {
    const one = d.predmeti.length === 1 ? d.predmeti[0] : null;
    const status = d.predmeti.filter(x => x.k === 'p').map(x => `<p>${one ? '' : `${a(x.url, x.ime)}: `}<b>${esc(x.opis || 'Стање није наведено')}</b>${x.na ? ` <small>(стање на дан ${esc(x.na)})</small>` : ''}${x.ishod ? `<br>${esc(x.ishod)}` : ''}${x.ceka ? '<br><small>Предмет чека додатни уреднички преглед.</small>' : ''}</p>`).join('');
    const dated = d.redovi.filter(r => r.datum), last = dated.slice(-LAST).reverse();
    const row = r => `<li><small>${esc(r.oznaka)}${typeof r.napomenaDatuma === 'string' && r.napomenaDatuma.trim() ? `<span class="ug-date-note"> · ${esc(r.napomenaDatuma)}</span>` : ''} · ${esc(r.najava ? 'најављено, исход није забележен' : r.vrsta)} · ${esc(r.nivo)}${r.provera ? ` · ${esc(r.provera)}` : ''}</small><br>${esc(r.tekst)}<br><small>Извор: ${r.br.map(n => a(d.izvori[n - 1].url, d.izvori[n - 1].izdavac || d.izvori[n - 1].naslov)).join(', ')}</small></li>`;
    return `<h1>${a(one ? one.url : link, d.predmeti.map(x => x.ime).join(' · '))}</h1>${status}` +
      `${last.length ? `<h2>Последњи записи (${last.length} од ${dated.length})</h2><ol>${last.map(row).join('')}</ol>` : '<p>Нема датираних записа.</p>'}` +
      `<p class="ug-c">${esc(d.napomena)}</p><p><small>${d.nedostaje.length ? 'Део података није учитан. ' : ''}${d.sakriveno.length ? `Сакривених ставки, по избору онога ко је уградио: ${d.sakriveno.length}. ` : ''}${d.filteri.length ? `Избор: ${esc(d.filteri.join('; ').replace(/\.$/, ''))}. ` : ''}Издање ${esc(d.izdanje)} од ${esc(C.parseDate(d.datum)?.o || d.datum)}</small> ${a(link, 'Цео досије са изворима')}</p>`;
  }

  async function mount(win) {
    const box = win.document.getElementById('ugradi'), base = new URL('.', win.location.href).href;
    const state = { ...C.decode(win.location.search), notes: {} };
    const get = async (p, options) => { const r = await win.fetch(DIR + p, options); if (!r.ok) throw new Error(p); return r.json(); };
    try {
      if (!state.s.length) throw new Error('empty');
      const index = await get('indeks.json', { cache: 'no-cache' }), shards = new Map();
      for (let i = 0; i < 3; i++) {
        const want = C.needed(state, shards);
        if (!want.length) break;
        await Promise.all(want.map(async p => shards.set(p, await get(`${p}?v=${encodeURIComponent(index.izdanje)}`).catch(() => null))));
      }
      const link = `${base}sklopi.html#${C.encode(state)}`;
      const d = C.assemble(state, shards, { izdanje: index.izdanje, datum: index.datum, base, veza: link });
      if (!d.predmeti.length) throw new Error('unknown');
      win.document.title = `${d.predmeti.map(x => x.ime).join(' · ')} | Досије`;
      box.innerHTML = render(d, link);
    } catch {
      box.innerHTML = `<p>Овај избор није доступан. ${a(base + 'index.html', 'Отворите Досије')}</p>`;
    }
  }
  return { mount, render };
});
