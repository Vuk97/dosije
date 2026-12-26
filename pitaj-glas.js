/* Питај Досије: voice. A microphone for the question and a reader for the answer, both from the reader's own browser.
   The site gets nothing: there is no request here, no recording and no storage. What was said lands in the field and waits for the reader. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_GLAS = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const WARN = 'Глас у текст претвара ваш прегледач. Произвођач прегледача, на пример Google или Apple, при томе може да обради ваш глас. Наш сајт не добија ни глас ни текст.';
  const ERRORS = {'not-allowed': 'Микрофон није дозвољен у прегледачу. Питање можете да упишете.', 'service-not-allowed': 'Прегледач не дозвољава претварање гласа у текст. Питање можете да упишете.', 'no-speech': 'Ништа се није чуло. Покушајте поново.', 'audio-capture': 'Микрофон није нађен.', network: 'Прегледач нема везу са својом услугом за глас. Питање можете да упишете.', 'language-not-supported': 'Прегледач не разуме српски говор. Питање можете да упишете.'};
  const MONTHS = ['јануара', 'фебруара', 'марта', 'априла', 'маја', 'јуна', 'јула', 'августа', 'септембра', 'октобра', 'новембра', 'децембра'];
  const LATIN = {а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š'};
  const latin = (text) => String(text).replace(/[Ѐ-ӿ]/g, (c) => { const l = LATIN[c.toLowerCase()]; return l == null ? c : c === c.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1); });

  /* The voice: Serbian, else Croatian or Bosnian; null when the browser has none of them. */
  function voiceOf(voices) {
    for (const tag of ['sr', 'hr', 'bs']) { const v = (voices || []).filter((x) => new RegExp(`^${tag}([-_]|$)`, 'i').test(x.lang || '')); if (v.length) return v.find((x) => x.localService) || v[0]; }
    return null;
  }
  const spoken = (text) => String(text || '').replace(/(\d{1,2})\. (\d{1,2})\. (\d{4})\.?/g, (m, d, mo, y) => (MONTHS[mo - 1] ? `${+d}. ${MONTHS[mo - 1]} ${y}. године` : m)).replace(/[„“”"»«]/g, '').replace(/\s+/g, ' ').trim();
  /* What is read: whether it is an answer at all, the answer, then what must be said beside it. Under the election silence every part
     that would pair a candidate with the vote is left out, and that is said aloud. */
  function script(a, kind, T) {
    const parts = [kind, a.lead || a.sentence, a.context, a.note, ...(a.options.length && a.status === 'izbor' ? [`Избори су: ${a.options.map((o) => o.text).join('; ')}.`] : []), a.gaps.length ? `Шта подаци не покривају: ${a.gaps[0]}` : '', a.records.length ? 'Извори и датуми су на страници.' : ''].filter(Boolean);
    if (!T || !T.quiet()) return parts.map(spoken);
    const about = T.question(a.q), kept = []; let cut = false;
    for (const p of parts) { const s = T.strip(p); if (T.hits(s, about) || T.hits(p, about)) cut = true; else kept.push(s); }
    // a name in one sentence and the vote in the next are still the two of them together
    if (T.hits(kept.join(' '), about)) return [kept[0] === kind ? kind : '', 'Одговор се током изборне тишине не чита наглас, јер помиње кандидата и гласање.'].filter(Boolean).map(spoken);
    if (cut) kept.push('Део одговора је изостављен због изборне тишине.');
    return kept.map(spoken);
  }
  /* Short pieces: some browsers stop by themselves in the middle of a long one. */
  function pieces(parts) {
    const out = [];
    for (const p of parts) for (const s of p.match(/[^.;:!?]+(?:[.;:!?]+(?!\s*[a-zа-я0-9])|[.;:!?](?=\s*[a-zа-я0-9])|$)/g) || [p]) {
      const t = s.trim(); if (!/[\p{L}\d]/u.test(t)) continue;
      const last = out[out.length - 1]; if (last && last.p === p && last.t.length + t.length < 180) last.t += ` ${t}`; else out.push({p, t});
    }
    return out.map((v) => v.t);
  }

  /* The button beside „Питај". `h` builds nodes, `write` puts text into the field. */
  function microphone(win, h, {row, form, write}) {
    const Speech = win.SpeechRecognition || win.webkitSpeechRecognition; if (!Speech || !row || !form) return null;
    let warned = false, live = null;
    const said = h('p', {cls: 'pitaj-muted pitaj-glas-red', role: 'status'}), ask = h('div', {cls: 'pitaj-glas-pitanje'}); ask.hidden = true;
    const button = h('button', {type: 'button', cls: 'pitaj-glas', 'aria-pressed': 'false', text: 'Изговори', on: {click: () => (live ? stop() : warned ? listen() : warn())}});
    const label = (on) => { button.textContent = on ? 'Заустави' : 'Изговори'; button.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    const shut = () => { while (ask.firstChild) ask.removeChild(ask.firstChild); ask.hidden = true; };
    function warn() {
      shut(); ask.hidden = false;
      ask.appendChild(h('p', {text: WARN}));
      const yes = h('button', {type: 'button', text: 'У реду, слушај', on: {click: () => { warned = true; shut(); listen(); }}});
      ask.appendChild(h('p', {cls: 'pitaj-actions'}, yes, h('button', {type: 'button', text: 'Одустани', on: {click: () => { shut(); if (button.focus) button.focus(); }}})));
      if (yes.focus) yes.focus();
    }
    function stop() { const r = live; live = null; label(false); if (r) { try { r.stop(); } catch (_) { /* already stopped */ } } }
    function listen() {
      const r = new Speech(); let heard = '', failed = '';
      r.lang = 'sr-RS'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      r.onresult = (e) => { heard = [...e.results].map((x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim().slice(0, 300); if (heard) write(heard); };
      r.onerror = (e) => { failed = ERRORS[e.error] || 'Глас није претворен у текст. Питање можете да упишете.'; };
      r.onend = () => { if (live === r) { live = null; } label(Boolean(live)); said.textContent = heard ? 'Проверите текст у пољу, па притисните „Питај".' : failed || 'Ништа се није чуло. Покушајте поново.'; };
      try { r.start(); live = r; label(true); said.textContent = 'Слушам. Изговорите питање.'; } catch (_) { said.textContent = 'Микрофон није покренут. Покушајте поново.'; }
    }
    row.appendChild(button); form.appendChild(ask); form.appendChild(said);
    return {button, stop};
  }

  /* The button under an answer; hidden while the browser has no voice that can read this language. */
  function reader(win, h) {
    const S = win.speechSynthesis, Say = win.SpeechSynthesisUtterance; if (!S || !Say) return null;
    let voice = null, turn = 0, button = null;
    const look = () => { try { voice = voiceOf(S.getVoices()); } catch (_) { voice = null; } if (button) button.hidden = !voice; };
    look(); if (S.addEventListener) S.addEventListener('voiceschanged', look); else S.onvoiceschanged = look;
    const idle = () => { if (button) { button.textContent = 'Прочитај наглас'; button.setAttribute('aria-pressed', 'false'); } };
    const stop = () => { turn += 1; try { S.cancel(); } catch (_) { /* nothing was read */ } idle(); };
    if (win.addEventListener) win.addEventListener('pagehide', stop);
    function read(a, kind) {
      const T = win.DOSIJE_TISINA, list = pieces(script(a, kind, T)), about = T ? T.question(a.q) : false; stop(); const mine = turn;
      const next = (i) => {
        if (mine !== turn) return; if (i >= list.length || !voice) { idle(); return; }
        if (T && T.quiet() && T.hits(list[i], about)) { next(i + 1); return; }      // the silence may begin while it is read
        const u = new Say(/^sr/i.test(voice.lang) ? list[i] : latin(list[i]));
        u.voice = voice; u.lang = voice.lang; u.onend = () => next(i + 1); u.onerror = () => { if (mine === turn) idle(); };
        S.speak(u);
      };
      button.textContent = 'Заустави читање'; button.setAttribute('aria-pressed', 'true'); next(0);
    }
    return {stop, make(a, kind) { stop(); button = h('button', {type: 'button', 'aria-pressed': 'false', text: 'Прочитај наглас', on: {click: () => (button.getAttribute && button.getAttribute('aria-pressed') === 'true' ? stop() : read(a, kind))}}); button.hidden = !voice; return button; }};
  }
  return {WARN, voiceOf, script, pieces, spoken, latin, microphone, reader};
});
