/* Препознај шему: which question comes next, how the answers are weighed, and the short address that can be shared.
   No text of the reader exists here: an answer is d (yes), n (no) or z (do not know) to a question of the page. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DOSIJE_SEMA = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  // A scheme is shown when at least two of its signs were ticked and they weigh at least NEED together.
  const NEED = 4, SIGNS = 2, MOST = 3;
  const topic = (data, id) => data.teme.find((t) => t.id === id) || null;

  function weigh(data, answers) {
    const rows = data.seme.map((s, order) => ({ id: s.id, order, w: 0, da: [] }));
    for (const [sign, a] of Object.entries(answers)) {
      if (a !== 'd') continue;
      for (const [id, w] of Object.entries(data.znaci[sign].tezine)) { const r = rows.find((x) => x.id === id); r.w += w; r.da.push(sign); }
    }
    // One clear „no" to a main sign takes one point off, once: signs are often alternatives, so more would hide real likeness.
    for (const r of rows) if (r.w && Object.entries(answers).some(([sign, a]) => a === 'n' && data.znaci[sign].tezine[r.id] >= 2)) r.w -= 1;
    return rows.filter((r) => r.w).sort((a, b) => b.w - a.w || b.da.length - a.da.length || a.order - b.order);
  }
  /* The questions of a topic: first the common ones, then those that can confirm or clear the scheme that leads so far. */
  function questions(data, id, answers) {
    const t = topic(data, id);
    if (!t) return [];
    if (!t.prvo.every((q) => answers[q])) return t.prvo;
    const first = weigh(data, Object.fromEntries(t.prvo.map((q) => [q, answers[q]])))[0];
    return t.prvo.concat(t.dalje[first ? first.id : ''] || t.dalje[''] || []);
  }
  const next = (data, id, answers) => questions(data, id, answers).find((q) => !answers[q]) || null;
  /* At most three schemes; `slabo` is the one sign that is not enough on its own. */
  function rank(data, answers) {
    const rows = weigh(data, answers);
    const top = rows.filter((r) => r.w >= NEED && r.da.length >= SIGNS).slice(0, MOST);
    return { top, slabo: top.length ? null : rows[0] || null };
  }
  /* ?tema=nabavka&odg=ddnnzd : one letter for each question in the order it was asked */
  const write = (data, id, answers) => `tema=${id}&odg=${questions(data, id, answers).map((q) => answers[q] || '').join('')}`;
  function read(data, search) {
    const p = new URLSearchParams(search), t = topic(data, p.get('tema')), letters = p.get('odg') || '', answers = {};
    if (!t) return null;
    if (!/^[dnz]{0,6}$/.test(letters)) return { tema: t.id, answers };
    for (const a of letters) { const q = next(data, t.id, answers); if (!q) break; answers[q] = a; }
    return { tema: t.id, answers };
  }
  return { questions, next, rank, weigh, write, read, NEED, SIGNS, MOST };
});
