/* Предмет као филм: the page. Draws the scenes of film-engine.js on a canvas, plays them, and makes a video file in this
   browser. Nothing is sent anywhere: the file exists only here until the reader saves or shares it. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.DOSIJE_FILM_VIEW = api; api.page = api.start(root); }
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const FPS = 30, RATE = 48000;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, both = (x) => { const c = clamp(x); return c < .5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2; };

  /* --- picture: one moment of the film. The same function draws the preview and the file. ---------------------------- */
  function paint(ctx, reel, plans, n, t, words, calm) {
    const s = reel.scenes[n], P = plans[n], { F, C } = P, local = t - s.start, next = reel.scenes[n + 1];
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    const before = n && !calm ? plans[n - 1].C : null, turn = before && before.bg !== C.bg ? out(local / .55) : 1;
    if (turn < 1) { ctx.fillStyle = before.bg; ctx.fillRect(0, 0, F.W, F.H); }
    ctx.save();
    if (turn < 1) { ctx.beginPath(); ctx.rect(0, F.H * (1 - turn), F.W, F.H); ctx.clip(); }
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, F.W, F.H);
    if (turn < 1) { ctx.fillStyle = C.accent; ctx.fillRect(0, F.H * (1 - turn), F.W, 10); }

    const same = next && next.k === 'datum' && s.k === 'datum', gone = calm || !next ? 0 : clamp((local - s.dur + .28) / .28);
    const baseline = (i, line) => i.y + line * i.step + i.step / 2 + i.size * .34;
    const appear = (o, extra = 0, d = .55) => (calm ? 1 : out((local - .2 - o * .13 - extra) / d));
    const line = (text, x, y, step, size, p) => {
      if (p >= 1) { ctx.fillText(text, x, y); return; }
      if (p <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y - size * 1.05, F.W, size * 1.45); ctx.clip(); ctx.fillText(text, x, y + (1 - p) * size * 1.2); ctx.restore();
    };
    for (const i of P.items) {
      const stay = i.still || (same && i.k === 'axis');
      ctx.globalAlpha = stay ? 1 : 1 - gone;
      if (i.k === 'text') {
        ctx.font = i.face; ctx.fillStyle = i.fill;
        i.lines.forEach((l, k) => { const p = i.still ? 1 : appear(i.o, Math.min(k, 8) * .07); line(l, i.x, baseline(i, k), i.step, i.size, p); });
      } else if (i.k === 'rule') { ctx.fillStyle = i.fill; ctx.fillRect(i.x, i.y, i.w * appear(i.o), i.h); }
      else if (i.k === 'box') { ctx.fillStyle = i.fill; ctx.fillRect(i.x, i.y, i.w, i.h); ctx.fillStyle = i.edge; ctx.fillRect(i.x, i.y, 10, i.h); }
      else if (i.k === 'edge') {
        const h = i.h * appear(i.o); ctx.fillStyle = i.fill;
        if (i.dash) for (let y = 0; y < h; y += 26) ctx.fillRect(i.x, i.y + y, i.w, Math.min(14, h - y)); else ctx.fillRect(i.x, i.y, i.w, h);
      } else if (i.k === 'year') {
        ctx.font = i.face; ctx.fillStyle = i.fill;
        const y = i.y + i.size * .68, roll = calm || i.from === i.to ? i.to : i.from + (i.to - i.from) * both(local / 1.1), a = Math.floor(roll), f = roll - a;
        if (i.from === i.to) line(String(i.to), i.x, y, i.size, i.size, s.line.first ? appear(i.o) : 1);
        else { ctx.save(); ctx.beginPath(); ctx.rect(i.x - 20, i.y - i.size * .06, F.W, i.size * .8); ctx.clip(); ctx.fillText(String(a), i.x, y - f * i.size); if (f) ctx.fillText(String(a + 1), i.x, y + (1 - f) * i.size); ctx.restore(); }
      } else if (i.k === 'axis') axis(ctx, i, calm ? 1 : both(local / 1.1), C);
      else if (i.k === 'grid') {
        const size = i.cell - 10, filled = calm ? i.count : i.count * both((local - .5) / 1.5);
        for (let k = 0; k < i.n; k += 1) {
          const x = i.x + (k % i.cols) * i.cell, y = i.y + Math.floor(k / i.cols) * i.cell, part = clamp(filled - k), whole = clamp(i.count - k);
          ctx.strokeStyle = i.line; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
          ctx.fillStyle = i.fill; if (part > 0) ctx.fillRect(x, y, size * Math.min(part, whole), size);
        }
      } else if (i.k === 'ladder') ladder(ctx, i, calm ? 1 : both((local - .35) / 1.5), calm ? 1 : clamp((local - .1) / .4));
    }
    ctx.globalAlpha = 1;
    // name of the site, address and the place in the film
    const big = F.H === 1920;
    ctx.font = `800 ${big ? 60 : 50}px "Source Serif 4", Georgia, serif`; ctx.fillStyle = C.strong; ctx.fillText(words.site, F.x, F.bar + (big ? 48 : 40));
    ctx.fillStyle = C.bg === '#f4efdf' ? '#b2461c' : '#e58d62'; ctx.fillText('.', F.x + ctx.measureText(words.site).width, F.bar + (big ? 48 : 40));
    const gap = 8, w = (F.w - gap * (reel.scenes.length - 1)) / reel.scenes.length;
    reel.scenes.forEach((x, k) => { ctx.fillStyle = C.line; ctx.fillRect(F.x + k * (w + gap), F.web - 6, w, 6); ctx.fillStyle = C.accent; ctx.fillRect(F.x + k * (w + gap), F.web - 6, w * clamp((t - x.start) / x.dur), 6); });
    ctx.font = `600 ${big ? 30 : 26}px Manrope, system-ui, sans-serif`; ctx.fillStyle = C.soft; ctx.fillText(words.web, F.x, F.web + (big ? 44 : 38));
    ctx.restore();
  }
  function axis(ctx, i, p, C) {
    const at = (v) => i.x + 12 + (v - i.low) / (i.high - i.low) * (i.w - 24), here = i.prev + (i.at - i.prev) * p, years = i.high - i.low;
    ctx.fillStyle = i.line; ctx.fillRect(i.x, i.y - 3, i.w, 6);
    for (let y = i.low; y <= i.high; y += 1) ctx.fillRect(at(y) - 1.5, i.y - 12, 3, 24);
    ctx.fillStyle = i.fill; ctx.fillRect(i.x, i.y - 4, at(here) - i.x, 8);
    for (const d of i.dots) { ctx.beginPath(); ctx.arc(at(d), i.y, 10, 0, 7); ctx.fillStyle = d <= here + 1e-6 ? i.fill : C.bg; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = d <= here + 1e-6 ? i.fill : i.soft; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(at(here), i.y, 19, 0, 7); ctx.fillStyle = i.fill; ctx.fill(); ctx.beginPath(); ctx.arc(at(here), i.y, 8, 0, 7); ctx.fillStyle = C.bg; ctx.fill();
    ctx.font = i.face; ctx.fillStyle = i.soft;
    const every = [1, 2, 5, 10, 20].find((k) => years / k <= i.w / 130) || 50; let last = -1e9;
    for (let y = i.low; y < i.high; y += 1) if ((y - i.low) % every === 0) { const w = ctx.measureText(String(y)).width, x = Math.min(i.x + i.w - w, Math.max(i.x, at(y) - w / 2)); if (x > last + 14) { ctx.fillText(String(y), x, i.y + 58); last = x + w; } }
  }
  function ladder(ctx, i, p, seen) {
    const y = (k) => i.y + i.gap * (k + .5), cx = i.x + 20, end = Math.max(...i.marks.map((m) => m.at)), reach = end * p;
    ctx.save(); ctx.globalAlpha *= seen;
    ctx.fillStyle = i.line; ctx.fillRect(cx - 3, y(0), 6, y(i.names.length - 1) - y(0));
    ctx.fillStyle = i.accent; ctx.fillRect(cx - 4, y(0), 8, y(reach) - y(0));
    i.names.forEach((name, k) => {
      const mine = i.marks.filter((m) => m.at === k), on = mine.length && reach >= k - .15;
      ctx.beginPath(); ctx.arc(cx, y(k), on ? 20 : 11, 0, 7); ctx.fillStyle = on ? i.accent : i.bg; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = on ? i.accent : i.line; ctx.stroke();      // only the stage in the record is marked; the others are the scale
      if (on) { ctx.beginPath(); ctx.arc(cx, y(k), 8, 0, 7); ctx.fillStyle = i.bg; ctx.fill(); }
      ctx.font = on ? i.face : i.plain; ctx.fillStyle = on ? i.accent : i.soft; ctx.fillText(name, i.x + 66, y(k) + i.size * .35);
      const who = mine.map((m) => m.name).filter(Boolean).join(', ');
      if (on && who) { const x = i.x + 66 + ctx.measureText(name).width + 22; ctx.font = i.plain; ctx.fillStyle = i.strong; if (x + ctx.measureText(who).width <= i.x + i.w) ctx.fillText(who, x, y(k) + i.size * .35); }
    });
    ctx.restore();
  }

  /* --- soft sound, made here: slow chords and one low tone where a scene begins ---------------------------------------- */
  async function bed(win, reel) {
    const Off = win.OfflineAudioContext || win.webkitOfflineAudioContext, total = reel.total, c = new Off(1, Math.ceil(total * RATE), RATE);
    const all = c.createGain(), soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 850; soft.connect(all); all.connect(c.destination);
    all.gain.setValueAtTime(0, 0); all.gain.linearRampToValueAtTime(.5, 2); all.gain.setValueAtTime(.5, Math.max(2, total - 3)); all.gain.linearRampToValueAtTime(0, total);
    const tone = (hz, at, d, level, rise) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + rise); g.gain.linearRampToValueAtTime(0, at + d); o.connect(g); g.connect(soft); o.start(at); o.stop(at + d); };
    const CHORDS = [[110, 164.81, 220, 246.94], [87.31, 130.81, 174.61, 261.63], [98, 146.83, 196, 246.94], [82.41, 123.47, 164.81, 196]];
    for (let at = 0, n = 0; at < total; at += 7, n += 1) CHORDS[n % 4].forEach((hz) => tone(hz, at, Math.min(9.5, total - at + .01), .09, 3));
    reel.scenes.forEach((s) => tone(73.42, s.start, Math.min(1.8, total - s.start), .16, .03));
    return c.startRendering();
  }

  /* --- file ------------------------------------------------------------------------------------------------------------- */
  const H264 = (big) => (big ? ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'] : ['avc1.64001f', 'avc1.4d001f', 'avc1.42e01f', 'avc1.42e028']);
  const evenly = (n) => Math.round(n / 2) * 2;
  /* Every picture is drawn and encoded in turn, so a slow phone makes the file slower, never jerky. */
  async function encode(win, job, kind) {
    const { reel, F, scale, sound } = job, width = evenly(F.W * scale), height = evenly(F.H * scale), frames = Math.ceil(reel.total * FPS), bitrate = Math.round(width * height * 1.7);
    const codecs = kind === 'mp4' ? H264(width * height > 1280 * 720) : ['vp09.00.40.08', 'vp8']; let config = null;
    for (const codec of codecs) {
      const c = { codec, width, height, bitrate, framerate: FPS, ...(kind === 'mp4' ? { avc: { format: 'avc' } } : {}) };
      try { if ((await win.VideoEncoder.isConfigSupported(c)).supported) { config = c; break; } } catch { /* next */ }
    }
    if (!config) return null;
    const samples = []; let desc = null, failed = null;
    const encoder = new win.VideoEncoder({ error: (e) => { failed = e; }, output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: chunk.type === 'key', ts: chunk.timestamp, dur: 1e6 / FPS });
      const d = meta && meta.decoderConfig && meta.decoderConfig.description; if (d) desc = new Uint8Array(d instanceof ArrayBuffer ? d.slice(0) : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
    } });
    try {
      encoder.configure(config);
      const canvas = win.document.createElement('canvas'); canvas.width = width; canvas.height = height; const ctx = canvas.getContext('2d', { alpha: false });
      for (let n = 0; n < frames; n += 1) {
        if (failed) throw failed;
        if (n % 5 === 0) job.check();
        ctx.setTransform(width / F.W, 0, 0, height / F.H, 0, 0); job.draw(ctx, n / FPS);
        const frame = new win.VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        encoder.encode(frame, { keyFrame: n % (FPS * 2) === 0 }); frame.close();
        if (n % 5 === 0) { job.progress(n / frames); await new Promise((done) => { const ch = new win.MessageChannel(); ch.port1.onmessage = done; ch.port2.postMessage(0); }); }
        for (let wait = 0; encoder.encodeQueueSize > 6 && !failed; wait += 1) { if (wait > 3000) throw new Error('stuck'); await new Promise((done) => win.setTimeout(done, 5)); }
      }
      await encoder.flush(); if (failed) throw failed;
    } finally { if (encoder.state !== 'closed') encoder.close(); }
    if (samples.length !== frames || (kind === 'mp4' && !desc)) throw new Error('incomplete');
    const audio = sound ? await encodeSound(win, sound, kind).catch(() => null) : null, M = win.DOSIJE_MUX;
    job.check();
    const parts = kind === 'mp4' ? M.mp4({ width, height, desc, samples }, audio) : M.webm({ width, height, codec: config.codec === 'vp8' ? 'V_VP8' : 'V_VP9', samples }, audio);
    return { blob: new win.Blob(parts, { type: `video/${kind}` }), kind, silent: !!sound && !audio };
  }
  async function encodeSound(win, buffer, kind) {
    const config = { codec: kind === 'mp4' ? 'mp4a.40.2' : 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 96000 };
    if (!win.AudioEncoder || !(await win.AudioEncoder.isConfigSupported(config)).supported) return null;
    const samples = []; let desc = null, failed = null;
    const encoder = new win.AudioEncoder({ error: (e) => { failed = e; }, output: (chunk, meta) => {
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: true, ts: chunk.timestamp, dur: chunk.duration || (kind === 'mp4' ? 1024 / RATE : .02) * 1e6 });
      const d = meta && meta.decoderConfig && meta.decoderConfig.description; if (d) desc = new Uint8Array(d instanceof ArrayBuffer ? d.slice(0) : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
    } });
    encoder.configure(config); const pcm = buffer.getChannelData(0), step = 4800;
    for (let at = 0; at < pcm.length; at += step) { const data = pcm.slice(at, at + step), a = new win.AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: data.length, numberOfChannels: 1, timestamp: Math.round(at * 1e6 / RATE), data }); encoder.encode(a); a.close(); }
    await encoder.flush(); encoder.close(); if (failed) throw failed;
    if (kind === 'webm' && !desc) desc = Uint8Array.of(...[...'OpusHead'].map((x) => x.charCodeAt(0)), 1, 1, 56, 1, 128, 187, 0, 0, 0, 0, 0);
    // samples that an encoder puts before zero are its run-up; players drop a moment of silence at the start instead
    if (samples.length && samples[0].ts < 0) { const by = -samples[0].ts; samples.forEach((s) => { s.ts += by; }); }
    return desc && samples.length ? { rate: RATE, channels: 1, desc, samples } : null;
  }
  /* Older browsers: the film is played once and recorded as it plays. */
  async function record(win, job) {
    const { reel, F, scale, sound } = job, types = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const type = win.MediaRecorder && types.find((t) => win.MediaRecorder.isTypeSupported(t)); if (!type) return null;
    const canvas = win.document.createElement('canvas'); canvas.width = evenly(F.W * scale); canvas.height = evenly(F.H * scale); if (!canvas.captureStream) return null;
    const ctx = canvas.getContext('2d', { alpha: false }), draw = (t) => { ctx.setTransform(canvas.width / F.W, 0, 0, canvas.height / F.H, 0, 0); job.draw(ctx, t); };
    draw(0); const stream = canvas.captureStream(FPS); let audio = null, source = null;
    if (sound) { audio = new (win.AudioContext || win.webkitAudioContext)(); source = audio.createBufferSource(); source.buffer = sound; const to = audio.createMediaStreamDestination(); source.connect(to); to.stream.getAudioTracks().forEach((a) => stream.addTrack(a)); }
    const parts = [], rec = new win.MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(canvas.width * canvas.height * 2.4) });
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    const ended = new Promise((done, fail) => { rec.onstop = done; rec.onerror = (e) => fail(e.error || new Error('record')); });
    try {
      rec.start(1000); if (source) { await audio.resume(); source.start(); }
      const from = win.performance.now(); let last = from;
      await new Promise((done, fail) => { const tick = (now) => { try { job.check(); const t = (now - from) / 1000; if (win.document.hidden || now - last > 4000) throw new Error('hidden'); last = now; draw(Math.min(t, reel.total - .001)); job.progress(t / reel.total); if (t >= reel.total) done(); else win.requestAnimationFrame(tick); } catch (e) { fail(e); } }; win.requestAnimationFrame(tick); });
      rec.stop(); await ended;
    } finally { if (rec.state !== 'inactive') rec.stop(); stream.getTracks().forEach((t) => t.stop()); if (audio) audio.close(); }
    const kind = /mp4/.test(type) ? 'mp4' : 'webm';
    return { blob: new win.Blob(parts, { type: `video/${kind}` }), kind, silent: false, live: true };
  }
  /* The browser opens its own file once before it is offered. */
  function plays(win, blob, total) {
    return new Promise((done) => {
      const v = win.document.createElement('video'), url = win.URL.createObjectURL(blob), end = (ok) => { win.clearTimeout(timer); v.removeAttribute('src'); win.URL.revokeObjectURL(url); done(ok); }, timer = win.setTimeout(() => end(true), 6000);
      v.muted = true; v.preload = 'metadata'; v.onerror = () => end(false); v.onloadedmetadata = () => end(v.videoWidth > 0 && (!Number.isFinite(v.duration) || Math.abs(v.duration - total) < 1.5)); v.src = url;
    });
  }
  async function make(win, job, only) {
    const ways = [...(win.VideoEncoder && win.VideoFrame ? [['mp4', () => encode(win, job, 'mp4')]] : []), ['record-mp4', () => (win.MediaRecorder && win.MediaRecorder.isTypeSupported('video/mp4') ? record(win, job) : null)],
      ...(win.VideoEncoder && win.VideoFrame ? [['webm', () => encode(win, job, 'webm')]] : []), ['record', () => record(win, job)]];
    for (const [name, run] of ways) {
      if (only && only !== name) continue;
      try { const got = await run(); if (got && got.blob.size > 1000 && await plays(win, got.blob, job.reel.total)) return { ...got, way: name }; }
      catch (e) { if (e.stop) throw e; }
      job.progress(0);
    }
    return null;
  }

  /* --- page ------------------------------------------------------------------------------------------------------------- */
  function start(win) {
    const doc = win.document, $ = (id) => doc.getElementById(id), E = win.DOSIJE_FILM, message = $('fi-poruka');
    if (!$('fi-ulaz')) return null;
    const T = win.DOSIJE_TISINA, hits = T ? T.hits : () => false, quiet = () => !T || T.quiet(), ready = async () => { if (T && T.ready) await T.ready(); };
    const P = win.DOSIJE_PISMO, tr = (x) => (P ? P.text(x) : x), latin = (x) => (P ? P.latin(x) : x);
    const get = (url) => win.fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    const id = new win.URLSearchParams(win.location.search).get('predmet'), calmQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
    const HELD = 'Овај предмет се не приказује током изборне тишине, до недеље 27. децембра 2026. у 20.00. <a href="film.html">Други предмети</a>.';
    const state = {}; let index;
    open();
    return state;

    async function open() {
      try { index = await get('prica-data/index.json'); } catch { message.textContent = 'Подаци нису учитани. Провери везу и освежи страну.'; return; }
      if (id === null) { await ready(); entry(); return; }
      let story, meta;
      const matches = Array.isArray(index?.cases) ? index.cases.filter((c) => c?.i === id) : [];
      const row = matches[0];
      if (!row) { message.innerHTML = 'Нема предмета на овој адреси. <a href="film.html">Нађи предмет</a>.'; return; }
      try {
        [story, meta] = await Promise.all([get(`prica-data/${id}.json`), get('film-data/osnova.json')]);
        // Story, directory and procedure/source metadata are separate cached files.
        // Do not assemble a film from different case or edition identities.
        const map = meta?.cases, record = map && Object.hasOwn(map, id) ? map[id] : null;
        if (index?.v !== 1 || story?.v !== 1 || meta?.v !== 1 || typeof index.edition !== 'string' || !index.edition
          || matches.length !== 1 || story.i !== id || story.e !== index.edition || meta.edition !== index.edition
          || typeof story.t !== 'string' || !story.t || story.t !== row.t || !Array.isArray(story.c) || story.c.length + 1 !== row.k
          || !map || typeof map !== 'object' || Array.isArray(map) || !record || typeof record !== 'object' || Array.isArray(record)
          || !meta.stages || typeof meta.stages !== 'object' || Array.isArray(meta.stages)) throw new Error('identity');
      } catch (e) { message.textContent = e.message === 'identity' ? 'Прича, списак и подаци о филму се не поклапају. Освежи страну.' : 'Подаци нису учитани. Провери везу и освежи страну.'; return; }
      const held = E.held(row, story, hits);
      if (held) await ready();
      if (held && quiet()) { message.innerHTML = HELD; return; }
      try { await win.Promise.all(E.FONTS.map((f) => doc.fonts.load(f, 'ЖђшŠđ09'))); await doc.fonts.ready; } catch { /* the page's own letters stay */ }
      film(row, story, meta, held);
    }

    function entry() {
      const list = $('fi-nadjeno'), input = $('fi-q'), count = $('fi-broj'), show = () => index.cases.filter((c) => !(quiet() && (c.x || hits([c.t, c.u, ...c.w].join(' ')))));
      const row = (c) => `<li><a href="film.html?predmet=${encodeURIComponent(c.i)}"><b>${esc(c.t)}</b><span>${esc([c.m.join(', '), c.y].filter(Boolean).join(' · '))}</span></a></li>`;
      const draw = () => {
        const found = E.find(show(), input.value, latin), rows = found || show().filter((c) => Number.isInteger(c.n) && !c.x).sort((a, b) => a.n - b.n || (a.i < b.i ? -1 : 1)).slice(0, 8);
        count.textContent = found === null ? 'Најновији записи:' : found.length ? `Нађено: ${found.length}${found.length > 20 ? ', приказано 20' : ''}` : 'Нема предмета са тим речима. Пробај краћу реч.';
        list.innerHTML = rows.slice(0, 20).map(row).join('');
      };
      input.addEventListener('input', draw); $('fi-trazi').addEventListener('submit', (e) => { e.preventDefault(); draw(); });
      message.hidden = true; $('fi-ulaz').hidden = false; draw();
    }

    function film(row, story, meta, held) {
      const base = /^(?:localhost|127\.|\[)|^$/.test(win.location.hostname) ? E.HOME : `${win.location.host}${win.location.pathname.replace(/[^/]*$/, '')}`;
      const plan = E.script(story, index.own, meta, { address: `${base}prica.html?predmet=${story.i}`, hits: quiet() ? hits : null });
      const canvas = $('fi-platno'), ctx = canvas.getContext('2d', { alpha: false }), range = $('fi-vreme'), button = $('fi-pusti'), box = $('fi-tekst');
      const ruler = doc.createElement('canvas').getContext('2d'), measure = (text, face) => { ruler.font = face; return ruler.measureText(text).width; };
      const words = () => ({ site: tr('Досије'), web: base.replace(/\/$/, '') });
      const off = new Set(); let reel, plans, F, t = 0, playing = false, from = 0, raf = 0, file = null, busy = null, sound = null, player = null, shown = -1;
      const calm = () => $('fi-mirno').checked, barred = () => held && quiet();
      const setup = () => ({ format: doc.querySelector('[name="fi-oblik"]:checked').value, speed: +$('fi-brzina').value });
      doc.title = `${tr(story.t)} | ${tr('Предмет као филм')}`;
      $('fi-naslov').textContent = story.t; $('fi-prica').href = `prica.html?predmet=${encodeURIComponent(story.i)}`; $('fi-ceo').href = `index.html#/slucaj/${encodeURIComponent(story.i)}`;
      $('fi-mirno').checked = calmQuery.matches;
      const labelOf = (s) => (s.k === 'datum' ? s.head : s.name);
      $('fi-scene').innerHTML = plan.scenes.map((s) => `<label><input type="checkbox" value="${esc(s.id)}" checked${s.lock ? ' disabled' : ''}> <span>${esc(labelOf(s))}${s.lock ? ' <small>увек</small>' : ''}</span></label>`).join('');
      const time = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;

      function rebuild(keep) {
        const o = setup(), was = reel && reel.scenes[E.sceneAt(reel, t)];
        // The transcript is rebuilt for timing, format and script changes.
        // Keep disclosures and keyboard focus by the stable scene ID, not by
        // the scene's ordinal (which changes when a scene is switched off).
        const expanded = new Set(); let focused = null;
        if (reel) [...box.children].forEach((item, n) => {
          const id = reel.scenes[n]?.id; if (!id) return;
          if (item.querySelector('details')?.open) expanded.add(id);
          const active = doc.activeElement; if (!active || !item.contains(active)) return;
          if (active === item.querySelector('.fi-at')) focused = { id, kind: '.fi-at' };
          else if (active === item.querySelector('summary')) focused = { id, kind: 'summary' };
          else {
            const links = [...item.querySelectorAll('details a')], at = links.indexOf(active);
            if (at >= 0) focused = { id, kind: 'source', at, href: active.getAttribute('href') };
          }
        });
        reel = E.arrange(plan, { off: [...off], speed: o.speed, tr }); F = E.FORMATS[o.format]; plans = reel.scenes.map((s) => E.layout(s, o.format, measure));
        const same = keep && was && reel.scenes.find((s) => s.id === was.id); t = same ? same.start + Math.min(same.dur - .3, 2) : 0;
        canvas.style.aspectRatio = `${F.W} / ${F.H}`; canvas.dataset.oblik = o.format; size();
        range.max = reel.total.toFixed(2); shown = -1; sound = null; forget();
        $('fi-trajanje').textContent = `Филм траје ${Math.round(reel.total)} ${E.many(Math.round(reel.total), 'секунду', 'секунде', 'секунди')}.`;
        const shownScenes = E.arrange(plan, { off: [...off], speed: o.speed }).scenes;          // Cyrillic: the page's own switch changes it
        box.innerHTML = shownScenes.map((s) => `<li id="fi-s-${s.n}"><button type="button" class="fi-at" data-at="${s.start.toFixed(2)}" aria-label="Пусти од ${time(s.start)}">${time(s.start)}</button><div>${E.said(s).filter((x) => x !== s.source).map((x, n) => (n ? `<p${x === s.stage || x === s.note ? ' class="fi-muted"' : ''}>${esc(x)}</p>` : `<h3>${esc(x)}</h3>`)).join('')}
          <details><summary>${s.src.length === 1 ? 'Извор' : 'Извори'} (${s.src.length})</summary><ul>${s.src.map(([who, at, title, url]) => `<li><a href="${esc(url)}" rel="noopener noreferrer">${esc(title || who)}</a> <span>${esc([who, at].filter(Boolean).join(', '))}</span></li>`).join('')}</ul></details></div></li>`).join('');
        still();
        if (!$('fi-film').hidden) [...box.children].forEach((item, n) => {
          const id = reel.scenes[n]?.id, details = item.querySelector('details');
          if (details && expanded.has(id)) details.open = true;
          if (!focused || focused.id !== id) return;
          const target = focused.kind === 'source' ? item.querySelectorAll('details a')[focused.at] : item.querySelector(focused.kind);
          if (target && (focused.kind !== 'source' || target.getAttribute('href') === focused.href)) target.focus({ preventScroll: true });
        });
      }
      function size() {
        const wide = Math.min(F.W, Math.max(360, Math.round((canvas.clientWidth || 360) * Math.min(2, win.devicePixelRatio || 1))));
        if (canvas.width !== wide) { canvas.width = wide; canvas.height = Math.round(wide * F.H / F.W); }
      }
      function drawAt(target, at, quietly) { const n = E.sceneAt(reel, at); paint(target, reel, plans, n, at, words(), quietly); return n; }
      function still() {
        if (barred()) { stop(); $('fi-film').hidden = true; message.hidden = false; message.innerHTML = HELD; return; }
        ctx.setTransform(canvas.width / F.W, 0, 0, canvas.height / F.H, 0, 0); const n = drawAt(ctx, t, calm());
        range.value = t; range.setAttribute('aria-valuetext', `${time(t)} од ${time(reel.total)}`); $('fi-sat').textContent = `${time(t)} / ${time(reel.total)}`;
        if (n !== shown) { shown = n; canvas.setAttribute('aria-label', E.said(reel.scenes[n]).join('. ')); box.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current')); $(`fi-s-${n}`).setAttribute('aria-current', 'true'); }
      }
      function tick(now) {
        if (!playing) return;
        t = (now - from) / 1000;
        if (t >= reel.total) { t = reel.total - .001; still(); stop(); return; }
        still(); raf = win.requestAnimationFrame(tick);
      }
      const hush = () => { if (player) { try { player.source.stop(); } catch { /* ended */ } player = null; } };
      function stop() { playing = false; win.cancelAnimationFrame(raf); hush(); button.textContent = tr('Пусти'); }
      async function play() {
        if (barred()) { still(); return; }
        if (t >= reel.total - .05) t = 0;
        playing = true; button.textContent = tr('Пауза'); hush();
        if ($('fi-zvuk').checked) {
          try { state.audio ||= new (win.AudioContext || win.webkitAudioContext)(); await state.audio.resume(); sound ||= await bed(win, reel); if (!playing) return; const source = state.audio.createBufferSource(); source.buffer = sound; source.connect(state.audio.destination); source.start(0, t); player = { source }; } catch { /* plays without sound */ }
        }
        from = win.performance.now() - t * 1000; win.cancelAnimationFrame(raf); raf = win.requestAnimationFrame(tick);
      }
      const seek = (at) => { const was = playing; if (was) stop(); t = Math.min(reel.total - .001, Math.max(0, at)); still(); if (was) play(); };
      button.addEventListener('click', () => (playing ? stop() : play()));
      canvas.addEventListener('click', () => (playing ? stop() : play()));
      range.addEventListener('input', () => seek(+range.value));
      box.addEventListener('click', (e) => { const b = e.target.closest('.fi-at'); if (b) { seek(+b.dataset.at + .01); canvas.scrollIntoView({ block: 'nearest' }); if (!playing) play(); } });
      $('fi-scene').addEventListener('change', (e) => { if (e.target.checked) off.delete(e.target.value); else off.add(e.target.value); stop(); rebuild(true); });
      doc.querySelectorAll('[name="fi-oblik"],#fi-brzina').forEach((x) => x.addEventListener('change', () => { stop(); rebuild(true); }));
      $('fi-mirno').addEventListener('change', () => { forget(); still(); });
      $('fi-zvuk').addEventListener('change', () => { forget(); if (playing) { stop(); play(); } });
      $('fi-velicina').addEventListener('change', forget);
      win.addEventListener('dosije-pismo', () => { stop(); rebuild(true); doc.title = `${tr(story.t)} | ${tr('Предмет као филм')}`; });
      win.addEventListener('resize', () => { size(); if (!playing) still(); });
      doc.addEventListener('visibilitychange', () => { if (doc.hidden && playing) stop(); });

      /* making the file */
      const note = $('fi-stanje'), bar = $('fi-napredak'), result = $('fi-gotovo');
      function forget() { if (busy) busy.stop = true; if (file) win.URL.revokeObjectURL(file.url); file = null; result.hidden = true; const v = $('fi-video'); v.removeAttribute('src'); note.textContent = ''; }
      async function build(only) {
        if (busy || barred()) { if (!busy) still(); return null; }
        stop(); forget(); const mine = busy = { stop: false }, o = setup(), scale = +$('fi-velicina').value; let lock = null, percent = -1;
        $('fi-napravi').disabled = true; $('fi-odustani').hidden = false; bar.hidden = false; bar.value = 0; note.textContent = 'Правим видео. Остави ову страну отворену.';
        try { lock = await win.navigator.wakeLock.request('screen'); } catch { /* not needed */ }
        const check = () => { if (mine.stop || barred()) { const e = new Error('stop'); e.stop = true; throw e; } }, still2 = calm();
        let got = null, halted = false;
        try {
          const track = $('fi-zvuk').checked ? (sound ||= await bed(win, reel).catch(() => null)) : null;
          got = await make(win, { reel, F, scale, sound: track, check, draw: (c, at) => drawAt(c, at, still2), progress: (p) => { const now = Math.round(p * 100); if (now !== percent) { percent = now; bar.value = now; $('fi-posto').textContent = `${now}%`; } } }, only);
        } catch (e) { halted = !!e.stop; }
        if (lock) lock.release().catch(() => {});
        busy = null; $('fi-napravi').disabled = false; $('fi-odustani').hidden = true; bar.hidden = true; $('fi-posto').textContent = '';
        if (halted) { note.textContent = 'Прекинуто. Ништа није сачувано.'; if (barred()) still(); return null; }
        if (!got) { note.textContent = 'Овај прегледач не уме да направи видео. Пробај у новијем прегледачу Chrome, Edge, Firefox или Safari. Текст и титлове можеш да преузмеш и овде.'; return null; }
        const name = `dosije-${story.i}-${o.format}.${got.kind}`; file = { ...got, name, url: win.URL.createObjectURL(got.blob), file: new win.File([got.blob], name, { type: got.blob.type }) };
        note.textContent = `Видео је готов: ${got.kind === 'mp4' ? 'MP4' : 'WebM'}, ${(got.blob.size / 1048576).toFixed(1).replace('.', ',')} MB.${got.kind === 'webm' ? ' WebM неће примити свака апликација: за Инстаграм и Вотсап отвори ову страну у прегледачу који прави MP4.' : ''}${got.silent ? ' Прегледач није умео да упише звук, па је видео без звука.' : ''}`;
        $('fi-video').src = file.url; $('fi-video').style.aspectRatio = `${F.W} / ${F.H}`; result.hidden = false;
        let can = false; try { can = !!win.navigator.canShare && win.navigator.canShare({ files: [file.file] }); } catch { /* saving stays */ } $('fi-podeli').hidden = !can;
        return file;
      }
      const save = (url, name) => { const a = doc.createElement('a'); a.href = url; a.download = name; a.click(); };
      const saveText = (text, name, type) => { if (barred()) { still(); return; } const url = win.URL.createObjectURL(new win.Blob(['\ufeff', text], { type: `${type};charset=utf-8` })); save(url, name); win.setTimeout(() => win.URL.revokeObjectURL(url), 5000); };
      $('fi-napravi').addEventListener('click', () => build());
      $('fi-odustani').addEventListener('click', () => { if (busy) busy.stop = true; });
      $('fi-preuzmi').addEventListener('click', () => { if (barred()) { forget(); still(); } else if (file) save(file.url, file.name); });
      $('fi-podeli').addEventListener('click', async () => {
        if (barred()) { forget(); still(); return; }
        if (!file) return;
        try { await win.navigator.share({ files: [file.file], title: tr(story.t), text: `${tr(story.t)} https://${base}prica.html?predmet=${story.i}` }); } catch (e) { if (e.name !== 'AbortError') note.textContent = 'Дељење није успело. Преузми видео, па га пошаљи из галерије.'; }
      });
      $('fi-srt').addEventListener('click', () => saveText(E.srt(reel), `dosije-${story.i}.srt`, 'application/x-subrip'));
      $('fi-txt').addEventListener('click', () => saveText(E.plainText(reel), `dosije-${story.i}.txt`, 'text/plain'));

      message.hidden = true; $('fi-film').hidden = false; rebuild(false);
      Object.defineProperties(state, Object.getOwnPropertyDescriptors({ build, seek: (x) => { stop(); seek(x); }, get reel() { return reel; }, get plans() { return plans; }, get playing() { return playing; }, barred }));
      if (!calmQuery.matches) play();
    }
  }
  return { paint, bed, encode, record, make, start };
});
