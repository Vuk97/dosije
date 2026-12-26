/* Puts already encoded pictures and sound into a file: MP4 (H.264, AAC) or WebM (VP9 or VP8, Opus). Nothing else.
   Written for the films of film.html: one picture track, at most one sound track, everything in memory, the index in
   front so that a phone can play the file while it is still arriving. Times in, as WebCodecs gives them: microseconds. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_MUX = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const bytes = (...parts) => {
    const list = parts.flat(Infinity).map((p) => (typeof p === 'number' ? Uint8Array.of(p) : typeof p === 'string' ? Uint8Array.from(p, (c) => c.charCodeAt(0)) : p));
    const out = new Uint8Array(list.reduce((n, p) => n + p.length, 0)); let at = 0;
    for (const p of list) { out.set(p, at); at += p.length; }
    return out;
  };
  const u16 = (n) => Uint8Array.of(n >>> 8 & 255, n & 255);
  const u32 = (n) => Uint8Array.of(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255);
  const zero = (n) => new Uint8Array(n);
  const box = (type, ...parts) => { const body = bytes(parts); return bytes(u32(body.length + 8), type, body); };
  const full = (type, version, flags, ...parts) => box(type, u32((version << 24 | flags) >>> 0), parts);
  const words = (list) => { const out = new Uint8Array(list.length * 4), v = new DataView(out.buffer); list.forEach((n, i) => v.setUint32(i * 4, n >>> 0)); return out; };
  const runs = (list) => { const out = []; for (const n of list) { const last = out[out.length - 1]; if (last && last[1] === n) last[0] += 1; else out.push([1, n]); } return out; };
  const MATRIX = words([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000]);

  /* video: {width, height, desc (avcC), samples: [{data, key, ts, dur}]} in decode order; sound: {rate, channels, desc (AudioSpecificConfig), samples} */
  function mp4(video, sound) {
    const MOVIE = 1000, tracks = [];
    const add = (kind, scale, samples, entry, size) => {
      const ticks = (us) => Math.round(us * scale / 1e6);
      // Decode times are the sorted display times; the difference is written only when an encoder reorders pictures.
      const shown = samples.map((s) => ticks(s.ts)), base = Math.min(...shown), decoded = [...shown].sort((a, b) => a - b).map((t) => t - base);
      const end = ticks(Math.max(...samples.map((s) => s.ts + s.dur))) - base, steps = decoded.map((t, i) => (i + 1 < decoded.length ? decoded[i + 1] : Math.max(end, t + 1)) - t);
      const shift = shown.map((t, i) => t - base - decoded[i]);
      tracks.push({ kind, scale, samples, entry, size, steps, shift, length: Math.max(end, decoded[decoded.length - 1] + 1) });
    };
    add('vide', 90000, video.samples, box('avc1', zero(6), u16(1), zero(16), u16(video.width), u16(video.height), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff),
      box('avcC', video.desc), box('colr', 'nclx', u16(1), u16(1), u16(1), 0), box('pasp', u32(1), u32(1))), [video.width, video.height]);
    if (sound && sound.samples.length) {
      const d = sound.desc, tag = (id, ...body) => { const b = bytes(body); return bytes(id, b.length, b); };
      add('soun', sound.rate, sound.samples, box('mp4a', zero(6), u16(1), zero(8), u16(sound.channels), u16(16), zero(4), u16(sound.rate), u16(0),
        full('esds', 0, 0, tag(3, u16(2), 0, tag(4, 0x40, 0x15, zero(3), u32(96000), u32(96000), tag(5, d)), tag(6, 2)))), [0, 0]);
    }
    // One chunk is half a second of a track, so that a player reads pictures and sound from places that are near.
    const chunks = [];
    tracks.forEach((t, n) => {
      t.chunks = []; let at = 0, chunk = null;
      t.samples.forEach((s, i) => {
        if (!chunk || at - chunk.at >= t.scale / 2) { chunk = { track: n, at, time: at / t.scale, from: i, n: 0, size: 0 }; t.chunks.push(chunk); chunks.push(chunk); }
        chunk.n += 1; chunk.size += s.data.length; at += t.steps[i];
      });
    });
    chunks.sort((a, b) => a.time - b.time || a.track - b.track);
    const seconds = Math.max(...tracks.map((t) => t.length / t.scale)), length = Math.round(seconds * MOVIE);
    const build = (start) => {
      let at = start; for (const c of chunks) { c.offset = at; at += c.size; }
      return box('moov', full('mvhd', 0, 0, zero(8), u32(MOVIE), u32(length), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(tracks.length + 1)),
        tracks.map((t, n) => {
          const steps = runs(t.steps), shifted = t.shift.some((x) => x), shift = runs(t.shift), perChunk = [];
          t.chunks.forEach((c, i) => { if (!i || perChunk[perChunk.length - 1][1] !== c.n) perChunk.push([i + 1, c.n, 1]); });
          const keys = t.samples.flatMap((s, i) => (s.key ? [i + 1] : []));
          return box('trak', full('tkhd', 0, 3, zero(8), u32(n + 1), zero(4), u32(Math.round(t.length / t.scale * MOVIE)), zero(8), u16(0), u16(0), u16(t.kind === 'soun' ? 0x100 : 0), u16(0), MATRIX, u32(t.size[0] * 65536), u32(t.size[1] * 65536)),
            box('mdia', full('mdhd', 0, 0, zero(8), u32(t.scale), u32(t.length), u16(0x55c4), u16(0)), full('hdlr', 0, 0, zero(4), t.kind, zero(12), 'Dosije', 0),
              box('minf', t.kind === 'vide' ? full('vmhd', 0, 1, zero(8)) : full('smhd', 0, 0, zero(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
                box('stbl', full('stsd', 0, 0, u32(1), t.entry), full('stts', 0, 0, u32(steps.length), words(steps.flat())),
                  shifted ? full('ctts', 1, 0, u32(shift.length), words(shift.flat())) : [],
                  t.kind === 'vide' && keys.length < t.samples.length ? full('stss', 0, 0, u32(keys.length), words(keys)) : [],
                  full('stsc', 0, 0, u32(perChunk.length), words(perChunk.flat())), full('stsz', 0, 0, u32(0), u32(t.samples.length), words(t.samples.map((s) => s.data.length))),
                  full('stco', 0, 0, u32(t.chunks.length), words(t.chunks.map((c) => c.offset)))))));
        }));
    };
    const head = box('ftyp', 'isom', u32(0x200), 'isom', 'iso2', 'avc1', 'mp41'), index = build(0), start = head.length + index.length + 8;
    const parts = [head, build(start), bytes(u32(chunks.reduce((n, c) => n + c.size, 8)), 'mdat')];
    for (const c of chunks) for (let i = c.from; i < c.from + c.n; i += 1) parts.push(tracks[c.track].samples[i].data);
    return parts;
  }

  /* --- WebM ---------------------------------------------------------------------------------------------------------- */
  const id = (n) => { const out = []; for (; n > 0; n = Math.floor(n / 256)) out.unshift(n & 255); return Uint8Array.from(out); };
  const vint = (n) => { for (let l = 1; l <= 7; l += 1) if (n < 2 ** (7 * l) - 1) { const out = new Uint8Array(l); for (let i = l - 1, v = n; i >= 0; i -= 1) { out[i] = v % 256; v = Math.floor(v / 256); } out[0] |= 128 >> (l - 1); return out; } throw new Error('size'); };
  const el = (code, ...parts) => { const body = bytes(parts); return bytes(id(code), vint(body.length), body); };
  const uint = (n) => { const out = []; do { out.unshift(n % 256); n = Math.floor(n / 256); } while (n); return Uint8Array.from(out); };
  const float = (n) => { const out = new Uint8Array(8); new DataView(out.buffer).setFloat64(0, n); return out; };
  /* video: {codec: 'V_VP9'|'V_VP8', width, height, samples}; sound: {rate, channels, desc (OpusHead), samples} */
  function webm(video, sound) {
    const ms = (us) => Math.round(us / 1000), end = Math.max(...video.samples.map((s) => s.ts + s.dur)) / 1000;
    const all = [...video.samples.map((s) => ({ ...s, n: 1 })), ...(sound ? sound.samples.map((s) => ({ ...s, key: true, n: 2 })) : [])].sort((a, b) => a.ts - b.ts || a.n - b.n);
    const clusters = []; let now = null;
    for (const s of all) {
      if (!now || (s.n === 1 && s.key && ms(s.ts) > now.at) || ms(s.ts) - now.at > 30000) { now = { at: ms(s.ts), list: [] }; clusters.push(now); }
      now.list.push(s);
    }
    const packed = clusters.map((c) => el(0x1F43B675, el(0xE7, uint(c.at)), c.list.map((s) => { const t = ms(s.ts) - c.at; return el(0xA3, 128 | s.n, u16(t & 0xffff), s.key ? 0x80 : 0, s.data); })));
    const info = el(0x1549A966, el(0x2AD7B1, uint(1e6)), el(0x4489, float(end)), el(0x4D80, 'Dosije'), el(0x5741, 'Dosije'));
    const tracks = el(0x1654AE6B, el(0xAE, el(0xD7, 1), el(0x73C5, 1), el(0x83, 1), el(0x9C, 0), el(0x86, video.codec), el(0xE0, el(0xB0, uint(video.width)), el(0xBA, uint(video.height)))),
      sound && sound.samples.length ? el(0xAE, el(0xD7, 2), el(0x73C5, 2), el(0x83, 2), el(0x9C, 0), el(0x86, 'A_OPUS'), el(0x56AA, uint(6500000)), el(0x56BB, uint(80000000)), el(0x63A2, sound.desc), el(0xE1, el(0xB5, float(sound.rate)), el(0x9F, sound.channels))) : []);
    let at = info.length + tracks.length;
    const cues = el(0x1C53BB6B, clusters.map((c, i) => { const here = at; at += packed[i].length; return el(0xBB, el(0xB3, uint(c.at)), el(0xB7, el(0xF7, 1), el(0xF1, uint(here)))); }));
    const size = at + cues.length;
    return [el(0x1A45DFA3, el(0x4286, 1), el(0x42F7, 1), el(0x42F2, 4), el(0x42F3, 8), el(0x4282, 'webm'), el(0x4287, 4), el(0x4285, 2)), bytes(id(0x18538067), vint(size)), info, tracks, ...packed, cues];
  }
  return { mp4, webm };
});
