/* „Сеф за доказе": everything that is not drawing. Pure functions over bytes: what a file hides, how a clean copy is made
   and checked, the log, the passphrase and the locked package. Nothing here touches the page, the network or any storage.
   Method and limits: docs/metod/sef.md. */
((root, factory) => {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DOSIJE_SEF = api;
})(typeof self !== 'undefined' ? self : globalThis, (root) => {
  'use strict';
  const MAX_FILE = 100 * 1024 * 1024, MAX_PACK = 100 * 1024 * 1024, MAX_UNZIPPED = 300 * 1024 * 1024;
  const ascii = (b, a, z) => { let s = ''; for (let i = a; i < z; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, Math.min(z, i + 8192))); return s; };
  const utf8 = (b) => new TextDecoder().decode(b);
  const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const clean = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  const join = (parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };

  // ---------- what kind of file ----------
  function kindOf(b) {
    const head = ascii(b, 0, Math.min(b.length, 16));
    if (head.startsWith('\xff\xd8\xff')) return 'jpeg';
    if (head.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
    if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return 'webp';
    if (ascii(b, 0, Math.min(b.length, 1024)).includes('%PDF-')) return 'pdf';
    if (head.startsWith('PK\x03\x04')) return 'zip';
    return 'drugo';
  }

  /* Findings are plain rows [group, label, value]; the page only draws them. */
  const GROUPS = [['mesto', 'Место'], ['vreme', 'Време'], ['uredjaj', 'Телефон или апарат'], ['ljudi', 'Имена'], ['program', 'Програм'], ['opis', 'Натписи'], ['ostalo', 'Остало']];
  function book() {
    const rows = [], seen = new Set();
    return {rows, add(group, label, value) {
      const text = clean(value).slice(0, 400), key = `${group}|${label}|${text}`;
      if (text && !seen.has(key)) { seen.add(key); rows.push([group, label, text]); }
    }};
  }

  // ---------- EXIF ----------
  const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
  const TAGS = {
    0x010e: ['opis', 'Опис'], 0x010f: ['uredjaj', 'Произвођач'], 0x0110: ['uredjaj', 'Модел'], 0x0131: ['program', 'Програм'], 0x0132: ['vreme', 'Последња измена'],
    0x013b: ['ljudi', 'Аутор'], 0x013c: ['uredjaj', 'Рачунар или уређај'], 0x8298: ['ljudi', 'Права припадају'], 0x9003: ['vreme', 'Снимљено'], 0x9004: ['vreme', 'Направљено'],
    0x9010: ['vreme', 'Временска зона'], 0x9011: ['vreme', 'Временска зона'], 0x9012: ['vreme', 'Временска зона'], 0xa420: ['ostalo', 'Јединствена ознака слике'],
    0xa430: ['ljudi', 'Власник апарата'], 0xa431: ['uredjaj', 'Серијски број апарата'], 0xa433: ['uredjaj', 'Произвођач објектива'], 0xa434: ['uredjaj', 'Објектив'], 0xa435: ['uredjaj', 'Серијски број објектива'],
    0xc614: ['uredjaj', 'Модел'], 0xc62f: ['uredjaj', 'Серијски број апарата'],
  };
  const WIDE = {0x9c9b: ['opis', 'Наслов'], 0x9c9c: ['opis', 'Коментар'], 0x9c9d: ['ljudi', 'Аутор'], 0x9c9e: ['opis', 'Кључне речи'], 0x9c9f: ['opis', 'Тема']};
  function exif(bytes, out) {
    let b = bytes;
    if (ascii(b, 0, 6) === 'Exif\0\0') b = b.subarray(6);
    if (b.length < 8) return;
    const order = ascii(b, 0, 2), little = order === 'II', v = view(b);
    if (!little && order !== 'MM') return;
    const u16 = (at) => v.getUint16(at, little), u32 = (at) => v.getUint32(at, little);
    function ifd(at) {
      const map = new Map();
      if (!at || at + 2 > b.length) return {map, next: 0};
      const n = u16(at);
      for (let i = 0; i < n && at + 14 + i * 12 <= b.length; i += 1) {
        const e = at + 2 + i * 12, type = u16(e + 2), count = u32(e + 4), size = (SIZE[type] || 0) * count;
        if (!size) continue;
        const from = size <= 4 ? e + 8 : u32(e + 8);
        if (from + size <= b.length) map.set(u16(e), {type, count, from, size});
      }
      const end = at + 2 + n * 12;
      return {map, next: end + 4 <= b.length ? u32(end) : 0};
    }
    const text = (x) => { const raw = b.subarray(x.from, x.from + x.size), cut = raw.indexOf(0); return utf8(cut < 0 ? raw : raw.subarray(0, cut)); };
    const number = (x, i = 0) => {
      const p = x.from + i * SIZE[x.type];
      if (x.type === 3) return u16(p); if (x.type === 4) return u32(p);
      if (x.type === 5) return u32(p) / (u32(p + 4) || 1); if (x.type === 10) return v.getInt32(p, little) / (v.getInt32(p + 4, little) || 1);
      return b[p];
    };
    const main = ifd(u32(4)), sub = (tag) => (main.map.has(tag) ? ifd(number(main.map.get(tag))).map : new Map());
    const photo = sub(0x8769), gps = sub(0x8825);
    for (const map of [main.map, photo]) for (const [tag, x] of map) {
      if (TAGS[tag]) out.add(...TAGS[tag], x.type === 2 ? text(x) : ascii(b, x.from, x.from + Math.min(x.size, 80)));
      else if (WIDE[tag]) out.add(...WIDE[tag], new TextDecoder('utf-16le').decode(b.subarray(x.from, x.from + x.size)));
      else if (tag === 0x9286 && x.size > 8) out.add('opis', 'Коментар', ascii(b, x.from, x.from + 7) === 'UNICODE' ? new TextDecoder(little ? 'utf-16le' : 'utf-16be').decode(b.subarray(x.from + 8, x.from + x.size)) : utf8(b.subarray(x.from + 8, x.from + x.size)));
      else if (tag === 0x927c) out.add('ostalo', 'Белешка произвођача', 'Затворен запис који прави сам апарат. У њему често стоји и серијски број.');
      else if (tag === 0x02bc) xmp(utf8(b.subarray(x.from, x.from + x.size)), out);
    }
    const angle = (tag, ref, neg) => {
      const x = gps.get(tag);
      if (!x || x.count < 3) return null;
      const value = number(x) + number(x, 1) / 60 + number(x, 2) / 3600;
      return (gps.has(ref) && text(gps.get(ref)).toUpperCase() === neg ? -value : value).toFixed(6);
    };
    const lat = angle(2, 1, 'S'), lon = angle(4, 3, 'W');
    if (lat !== null && lon !== null && Number.isFinite(+lat)) out.add('mesto', 'Тачне координате', `${lat}, ${lon}`);
    if (gps.has(6)) out.add('mesto', 'Надморска висина', `${Math.round(number(gps.get(6)))} m`);
    if (gps.has(0x11)) out.add('mesto', 'Смер снимања', `${Math.round(number(gps.get(0x11)))}°`);
    if (gps.has(0x1c)) out.add('mesto', 'Назив места', ascii(b, gps.get(0x1c).from + 8, gps.get(0x1c).from + gps.get(0x1c).size));
    if (gps.has(0x1d)) out.add('vreme', 'Дан према сателитима', text(gps.get(0x1d)));
    if (gps.size && !gps.has(2)) out.add('mesto', 'Запис о положају', 'постоји, али без читљивих координата');
    if (main.next && ifd(main.next).map.has(0x0201)) out.add('ostalo', 'Умањена слика', 'Мала копија у самој датотеци. Може да покаже и оно што је после исечено.');
  }

  // ---------- XMP ----------
  const XMP = {
    GPSLatitude: ['mesto', 'Географска ширина'], GPSLongitude: ['mesto', 'Географска дужина'], City: ['mesto', 'Град'], State: ['mesto', 'Област'], Country: ['mesto', 'Држава'], Location: ['mesto', 'Место'], Sublocation: ['mesto', 'Место'],
    CreateDate: ['vreme', 'Направљено'], DateCreated: ['vreme', 'Направљено'], DateTimeOriginal: ['vreme', 'Снимљено'], ModifyDate: ['vreme', 'Последња измена'], MetadataDate: ['vreme', 'Последња измена'], when: ['vreme', 'Корак обраде'],
    Make: ['uredjaj', 'Произвођач'], Model: ['uredjaj', 'Модел'], Lens: ['uredjaj', 'Објектив'], LensModel: ['uredjaj', 'Објектив'], SerialNumber: ['uredjaj', 'Серијски број апарата'], BodySerialNumber: ['uredjaj', 'Серијски број апарата'], LensSerialNumber: ['uredjaj', 'Серијски број објектива'],
    creator: ['ljudi', 'Аутор'], Author: ['ljudi', 'Аутор'], Artist: ['ljudi', 'Аутор'], OwnerName: ['ljudi', 'Власник'], CameraOwnerName: ['ljudi', 'Власник апарата'], CaptionWriter: ['ljudi', 'Аутор описа'], Credit: ['ljudi', 'Потпис'], PersonInImage: ['ljudi', 'Особа на слици'], rights: ['ljudi', 'Права припадају'],
    CreatorTool: ['program', 'Програм'], softwareAgent: ['program', 'Програм'], Software: ['program', 'Програм'], Producer: ['program', 'Програм'],
    title: ['opis', 'Наслов'], description: ['opis', 'Опис'], Headline: ['opis', 'Наслов'], subject: ['opis', 'Кључне речи'],
    DocumentID: ['ostalo', 'Ознака датотеке'], InstanceID: ['ostalo', 'Ознака датотеке'], OriginalDocumentID: ['ostalo', 'Ознака изворне датотеке'],
  };
  const unescape = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(lt|gt|amp|quot|apos));/gi, (_, d, h, n) => { try { return n ? {lt: '<', gt: '>', amp: '&', quot: '"', apos: "'"}[n.toLowerCase()] : String.fromCodePoint(d ? +d : parseInt(h, 16)); } catch (e) { return ''; } });
  function xmp(whole, out) {
    const text = whole.slice(0, 500000);
    let any = false;
    const put = (name, value) => { const v = clean(unescape(value.replace(/<[^>]*>/g, ' '))).replace(/\s+/g, ' '); if (v && XMP[name]) { any = true; out.add(...XMP[name], v); } };
    for (const m of text.matchAll(/[\w-]+:(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) put(m[1], m[2] ?? m[3]);
    for (const m of text.matchAll(/<([\w-]+):(\w+)(?:\s[^>]*)?>([\s\S]*?)<\/\1:\2>/g)) for (const [name, value] of [[m[2], m[3]], ...nested(m[3])]) put(name, value);
    for (const m of text.matchAll(/<mwg-rs:Name>([^<]+)<|mwg-rs:Name="([^"]+)"/g)) { any = true; out.add('ljudi', 'Обележено лице', unescape(m[1] || m[2])); }
    if (/MotionPhoto|MicroVideo/.test(text)) { any = true; out.add('ostalo', 'Покретна слика', 'Уз слику може да стоји и кратак видео са звуком.'); }
    if (!any && text.trim()) out.add('ostalo', 'Опис обраде', 'Запис програма без познатих поља.');
  }
  function nested(text) { return text.includes('</') ? [...text.matchAll(/<([\w-]+):(\w+)(?:\s[^>]*)?>([^<]*(?:<(?!\/\1:\2>)[^<]*)*)<\/\1:\2>/g)].flatMap((m) => [[m[2], m[3]], ...nested(m[3])]) : []; }

  function iptc(b, out) {
    const NAMES = {5: ['opis', 'Наслов'], 25: ['opis', 'Кључне речи'], 55: ['vreme', 'Направљено'], 80: ['ljudi', 'Аутор'], 90: ['mesto', 'Град'], 92: ['mesto', 'Место'], 95: ['mesto', 'Област'], 101: ['mesto', 'Држава'], 110: ['ljudi', 'Потпис'], 116: ['ljudi', 'Права припадају'], 120: ['opis', 'Опис'], 122: ['ljudi', 'Аутор описа']};
    for (let i = 0; i + 5 <= b.length; i += 1) if (b[i] === 0x1c && b[i + 1] === 2) {
      const size = (b[i + 3] << 8) | b[i + 4];
      if (NAMES[b[i + 2]] && i + 5 + size <= b.length) out.add(...NAMES[b[i + 2]], utf8(b.subarray(i + 5, i + 5 + size)));
    }
  }

  // ---------- the parts of a picture ----------
  /* Every marker of a JPEG in order: {m, from, to, body}. The compressed picture belongs to its SOS part. */
  function jpegParts(b) {
    const parts = [];
    let i = 2;
    while (i + 1 < b.length) {
      if (b[i] !== 0xff) return {parts, end: i, whole: false};
      const from = i;
      while (b[i + 1] === 0xff) i += 1;
      const m = b[i + 1];
      if (m === 0xd9) return {parts, end: i + 2, whole: true};
      if (i + 4 > b.length) break;
      const size = (b[i + 2] << 8) | b[i + 3];
      let to = i + 2 + size;
      if (m === 0xda) while (to < b.length && !(b[to] === 0xff && b[to + 1] !== 0 && b[to + 1] !== 0xff && !(b[to + 1] >= 0xd0 && b[to + 1] <= 0xd7))) to += 1;
      if (size < 2 || to > b.length) break;
      parts.push({m, from, to, body: b.subarray(i + 4, i + 2 + size)});
      i = to;
    }
    return {parts, end: b.length, whole: false};
  }
  function pngParts(b) {
    const parts = [], v = view(b);
    let i = 8;
    while (i + 12 <= b.length) {
      const size = v.getUint32(i), name = ascii(b, i + 4, i + 8), to = i + 12 + size;
      if (to > b.length) return {parts, end: i, whole: false};
      parts.push({name, from: i, to, body: b.subarray(i + 8, i + 8 + size)});
      i = to;
      if (name === 'IEND') return {parts, end: i, whole: true};
    }
    return {parts, end: i, whole: false};
  }
  function webpParts(b) {
    const parts = [], v = view(b);
    let i = 12;
    while (i + 8 <= b.length) {
      const size = v.getUint32(i + 4, true), name = ascii(b, i, i + 4), to = i + 8 + size + (size & 1);
      if (i + 8 + size > b.length) break;
      parts.push({name, from: i, to, body: b.subarray(i + 8, i + 8 + size)});
      i = to;
    }
    return {parts, end: Math.min(i, b.length), whole: true};
  }
  async function inflate(bytes, kind, limit = MAX_UNZIPPED) {
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(kind)).getReader(), parts = [];
    let total = 0;
    try { for (;;) { const {done, value} = await reader.read(); if (done) break; total += value.length; if (total > limit) throw new Error('preveliko'); parts.push(value); } }
    catch (e) { if (e.message === 'preveliko') throw e; if (!parts.length || kind === 'deflate-raw') throw new Error('osteceno'); }
    return join(parts);
  }
  async function pngText(p, out) {
    const cut = p.body.indexOf(0), key = ascii(p.body, 0, Math.max(0, cut));
    let raw = p.body.subarray(cut + 1);
    try {
      if (p.name === 'zTXt') raw = await inflate(raw.subarray(1), 'deflate', 2e7);
      if (p.name === 'iTXt') {
        const packed = raw[0]; raw = raw.subarray(2);
        raw = raw.subarray(raw.indexOf(0) + 1); raw = raw.subarray(raw.indexOf(0) + 1);
        if (packed) raw = await inflate(raw, 'deflate', 2e7);
      }
    } catch (e) { out.add('ostalo', key || 'Текст', 'запис који страна не уме да прочита'); return; }
    const text = p.name === 'iTXt' ? utf8(raw) : ascii(raw, 0, raw.length);
    const known = {Author: ['ljudi', 'Аутор'], Copyright: ['ljudi', 'Права припадају'], Software: ['program', 'Програм'], 'Creation Time': ['vreme', 'Направљено'], 'date:create': ['vreme', 'Направљено'], 'date:modify': ['vreme', 'Последња измена'], Title: ['opis', 'Наслов'], Description: ['opis', 'Опис'], Comment: ['opis', 'Коментар'], Source: ['uredjaj', 'Уређај']}[key];
    if (/xmp/i.test(key)) xmp(text, out);
    else if (/^Raw profile type (?:exif|APP1)/i.test(key)) {
      const hex = text.replace(/^\s*\w+\s+\d+\s*/, '').replace(/[^\da-f]/gi, '');
      exif(Uint8Array.from(hex.match(/../g) || [], (x) => parseInt(x, 16)), out);
    } else if (known) out.add(...known, text); else out.add('ostalo', key || 'Текст', text);
  }

  const NOTE_C2PA = ['ostalo', 'Запис о пореклу', 'Потписан запис о томе чиме је слика направљена и мењана.'];
  /* What a picture hides, in plain words, and how many bytes of it are not the picture. */
  async function readImage(b, kind = kindOf(b)) {
    const out = book();
    let hidden = 0, all;
    if (kind === 'jpeg') {
      all = jpegParts(b);
      for (const p of all.parts) {
        if (!((p.m >= 0xe0 && p.m <= 0xef) || p.m === 0xfe)) continue;
        const head = ascii(p.body, 0, Math.min(40, p.body.length));
        if (p.m !== 0xe0 && p.m !== 0xee) hidden += p.to - p.from;
        if (p.m === 0xe1 && head.startsWith('Exif\0')) exif(p.body, out);
        else if (p.m === 0xe1 && /^http:\/\/ns\.adobe\.com\/(xap|xmp)/.test(head)) xmp(utf8(p.body.subarray(p.body.indexOf(0) + (head.includes('extension') ? 41 : 1))), out);
        else if (p.m === 0xed) iptc(p.body, out);
        else if (p.m === 0xfe) out.add('opis', 'Коментар', utf8(p.body));
        else if (p.m === 0xeb) out.add(...NOTE_C2PA);
        else if (p.m === 0xe2 && head.startsWith('MPF')) out.add('ostalo', 'Још једна слика', 'Датотека носи и додатну слику.');
        else if (p.m === 0xe2 && head.startsWith('ICC_PROFILE')) out.add('ostalo', 'Профил боја', 'Може да одаје врсту екрана или скенера.');
        else if (p.m >= 0xe1 && p.m !== 0xee) out.add('ostalo', 'Запис програма или апарата', head.split('\0')[0].replace(/[^\x20-\x7e]/g, '') || 'без назива');
      }
    } else if (kind === 'png') {
      all = pngParts(b);
      for (const p of all.parts) {
        if (/^(?:IHDR|PLTE|IDAT|IEND|tRNS|sRGB|gAMA|cHRM|sBIT|bKGD|pHYs|hIST|cICP)$/.test(p.name)) continue;
        hidden += p.to - p.from;
        if (/^(?:tEXt|zTXt|iTXt)$/.test(p.name)) await pngText(p, out);
        else if (p.name === 'eXIf') exif(p.body, out);
        else if (p.name === 'tIME' && p.body.length >= 7) out.add('vreme', 'Последња измена', `${view(p.body).getUint16(0)}-${[2, 3].map((i) => String(p.body[i]).padStart(2, '0')).join('-')} ${[4, 5, 6].map((i) => String(p.body[i]).padStart(2, '0')).join(':')}`);
        else if (p.name === 'caBX') out.add(...NOTE_C2PA);
        else if (p.name === 'iCCP') out.add('ostalo', 'Профил боја', 'Може да одаје врсту екрана или скенера.');
        else if (!/^(?:acTL|fcTL|fdAT)$/.test(p.name)) out.add('ostalo', 'Запис програма', p.name);
        else out.add('ostalo', 'Покретна слика', 'Чиста копија чува само прву сличицу.');
      }
    } else {
      all = webpParts(b);
      for (const p of all.parts) {
        if (/^(?:VP8 |VP8L|VP8X|ALPH)$/.test(p.name)) continue;
        hidden += p.to - p.from;
        if (p.name === 'EXIF') exif(p.body, out); else if (p.name === 'XMP ') xmp(utf8(p.body), out);
        else if (p.name === 'C2PA') out.add(...NOTE_C2PA); else if (/^ANI|^ANM/.test(p.name)) out.add('ostalo', 'Покретна слика', 'Чиста копија чува само прву сличицу.');
        else out.add('ostalo', 'Запис програма', p.name);
      }
    }
    const tail = b.length - all.end;
    if (tail > 0) { hidden += tail; out.add('ostalo', 'Додатак иза слике', `${tail} бајтова. Код неких телефона је то кратак видео са звуком.`); }
    return {rows: out.rows, hidden, whole: all.whole, lossy: kind === 'jpeg' || (kind === 'webp' && all.parts.some((p) => p.name === 'VP8 ') && !all.parts.some((p) => p.name === 'ALPH' || p.name.startsWith('ANI')))};
  }

  /* Only the parts a picture needs to be drawn. Browsers add their own EXIF or colour record to what a canvas gives; that goes too.
     Used on every clean copy, and on pictures inside a Word document, where the picture itself is not changed. */
  function stripImage(b, kind = kindOf(b)) {
    if (kind === 'jpeg') {
      const {parts, whole} = jpegParts(b);
      if (!whole) throw new Error('osteceno');
      const JFIF = Uint8Array.from([0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
      const keep = parts.filter((p) => (p.m < 0xe0 || p.m === 0xee) && p.m !== 0xfe).map((p) => (p.m === 0xee && ascii(p.body, 0, 5) !== 'Adobe' ? new Uint8Array(0) : p.m === 0xee ? b.subarray(p.from, Math.min(p.to, p.from + 16)) : b.subarray(p.from, p.to)));
      const jfif = parts.some((p) => p.m === 0xe0);
      return join([b.subarray(0, 2), ...(jfif ? [JFIF] : []), ...keep, Uint8Array.from([0xff, 0xd9])]);
    }
    if (kind === 'png') {
      const {parts, whole} = pngParts(b);
      if (!whole) throw new Error('osteceno');
      return join([b.subarray(0, 8), ...parts.filter((p) => /^(?:IHDR|PLTE|IDAT|IEND|tRNS|sRGB|gAMA|cHRM)$/.test(p.name)).map((p) => b.subarray(p.from, p.to))]);
    }
    throw new Error('vrsta');
  }
  /* The last word on a clean picture: read again, it may hold nothing but the picture. */
  async function isBare(b) {
    const kind = kindOf(b);
    if (kind !== 'jpeg' && kind !== 'png') return false;
    const all = kind === 'jpeg' ? jpegParts(b) : pngParts(b), seen = await readImage(b, kind);
    const only = kind === 'jpeg' ? all.parts.every((p) => p.m < 0xe0 || (p.m === 0xe0 && p.to - p.from === 18) || (p.m === 0xee && p.to - p.from === 16)) : all.parts.every((p) => /^(?:IHDR|PLTE|IDAT|IEND|tRNS|sRGB|gAMA|cHRM)$/.test(p.name));
    return all.whole && all.end === b.length && only && !seen.rows.length && !seen.hidden;
  }

  // ---------- covered parts ----------
  /* Boxes are fractions of the picture; in pixels they grow outwards, never inwards. */
  function toPixels(box, w, h) {
    const x = Math.max(0, Math.floor(box.x * w) - 1), y = Math.max(0, Math.floor(box.y * h) - 1);
    return {x, y, w: Math.min(w, Math.ceil((box.x + box.w) * w) + 1) - x, h: Math.min(h, Math.ceil((box.y + box.h) * h) + 1) - y};
  }
  /* Is one read-back box one flat black? JPEG is allowed a small ripple, larger only beside the edge. */
  function isFlat(rgba, w, h, exact) {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, edge = Math.min(x, y, w - 1 - x, h - 1 - y), limit = exact ? 0 : edge < 16 ? 96 : 12;
      if (rgba[i] > limit || rgba[i + 1] > limit || rgba[i + 2] > limit || rgba[i + 3] !== 255) return false;
    }
    return true;
  }

  // ---------- PDF: read only ----------
  function pdfString(s) {
    let raw = '';
    if (s[0] === '<') raw = (s.slice(1, -1).replace(/\s/g, '').match(/..?/g) || []).map((x) => String.fromCharCode(parseInt(x.padEnd(2, '0'), 16))).join('');
    else raw = s.slice(1, -1).replace(/\\(?:([0-7]{1,3})|(\r\n|[\s\S]))/g, (_, o, c) => (o ? String.fromCharCode(parseInt(o, 8) & 255) : ({n: '\n', r: '\r', t: '\t', b: '', f: ''}[c] ?? (/[\r\n]/.test(c) ? '' : c))));
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0) & 255);
    if (raw.startsWith('\xfe\xff')) return new TextDecoder('utf-16be').decode(bytes.subarray(2));
    if (raw.startsWith('\xff\xfe')) return new TextDecoder('utf-16le').decode(bytes.subarray(2));
    if (raw.startsWith('\xef\xbb\xbf')) return utf8(bytes.subarray(3));
    return raw;
  }
  const PDF_STRING = String.raw`(\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<[\da-fA-F\s]*>)`;
  async function readPdf(b) {
    const out = book(), s = ascii(b, 0, b.length), texts = [];
    const locked = /\/Encrypt\s*(?:\d+\s+\d+\s+R|<<)/.test(s);
    const START = />>\s*stream\r?\n/g;
    let at = 0, plain = '', spent = 0;
    for (;;) {                                                                       // the page contents are skipped, lists of objects are opened
      START.lastIndex = at;
      const start = START.exec(s), found = start ? start.index + start[0].indexOf('stream') : -1;
      if (found < 0) { plain += s.slice(at); break; }
      const head = s.slice(at, found), dict = head.slice(Math.max(0, head.lastIndexOf('obj')));
      let end = s.indexOf('endstream', found + 6);
      if (end < 0) end = s.length;
      plain += `${head}\n`;
      const from = found + 6 + (s.startsWith('\r\n', found + 6) ? 2 : 1), packed = /\/FlateDecode/.test(dict);
      if (/\/Type\s*\/(?:ObjStm|Metadata)/.test(dict) && spent < 6e7) {
        try { const got = packed ? await inflate(b.subarray(from, end), 'deflate', 4e7) : b.subarray(from, end); spent += got.length; if (/ObjStm/.test(dict)) texts.push(ascii(got, 0, got.length)); else if (!locked) xmp(utf8(got), out); }
        catch (e) { /* one unreadable part does not hide the others */ }
      }
      at = end + 9;
    }
    const names = {Author: ['ljudi', 'Аутор'], Creator: ['program', 'Направљено у програму'], Producer: ['program', 'Претворено у PDF'], CreationDate: ['vreme', 'Направљено'], ModDate: ['vreme', 'Последња измена'], Title: ['opis', 'Наслов'], Subject: ['opis', 'Тема'], Keywords: ['opis', 'Кључне речи'], Company: ['ljudi', 'Фирма']};
    if (!locked) for (const t of [plain, ...texts]) {
      for (const m of t.matchAll(new RegExp(`/(${Object.keys(names).join('|')})\\s*${PDF_STRING}`, 'g'))) {
        const value = pdfString(m[2]), d = /^D:(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?/.exec(value);
        out.add(...names[m[1]], d ? `${[d[1], d[2], d[3]].filter(Boolean).join('-')}${d[4] ? ` ${d[4]}:${d[5] || '00'}` : ''}${(/[+-]\d\d'?\d?\d?/.exec(value.slice(12)) || [''])[0].replace(/'/g, '')}` : value);
      }
      for (const m of t.matchAll(/\/Subtype\s*\/(?:Text|Highlight|FreeText|Underline|StrikeOut|Ink|Stamp|Popup)\b/g)) {
        const near = t.slice(Math.max(0, t.lastIndexOf('<<', m.index)), m.index + 1500).split(/endobj/)[0], who = new RegExp(`/T\\s*${PDF_STRING}`).exec(near);
        if (who) out.add('ljudi', 'Аутор белешке на страни', pdfString(who[1]));
      }
      if (/\/EmbeddedFile/.test(t)) out.add('ostalo', 'Прилог', 'У PDF-у је и друга датотека.');
    }
    const saves = (s.match(/%%EOF/g) || []).length;
    if (saves > 1 && !/\/Linearized/.test(s.slice(0, 2048))) out.add('ostalo', 'Раније верзије', 'Датотека је допуњавана. Ранији садржај може још да буде у њој.');
    return {rows: out.rows, locked};
  }

  // ---------- ZIP and Word ----------
  async function unzip(b) {
    const v = view(b);
    let end = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65558); i -= 1) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) throw new Error('osteceno');
    const files = [];
    let at = v.getUint32(end + 16, true), room = MAX_UNZIPPED;
    for (let n = v.getUint16(end + 10, true); n > 0; n -= 1) {
      if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) throw new Error('osteceno');
      const flags = v.getUint16(at + 8, true), method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), long = v.getUint16(at + 28, true), local = v.getUint32(at + 42, true);
      const name = utf8(b.subarray(at + 46, at + 46 + long));
      if (flags & 1 || (method !== 0 && method !== 8) || local + 30 > b.length) throw new Error('osteceno');
      const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), raw = b.subarray(from, from + size);
      const data = method ? (raw.length ? await inflate(raw, 'deflate-raw', room) : raw) : raw;
      room -= data.length;
      if (room < 0) throw new Error('preveliko');
      if (!name.endsWith('/')) files.push({name, data});
      at += 46 + long + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return files;
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i += 1) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  /* A plain zip: no times (1 January 1980), no owner, no extra fields. */
  async function zip(files) {
    const parts = [], list = [];
    let at = 0;
    for (const f of files) {
      const name = new TextEncoder().encode(f.name);
      const packed = new Uint8Array(await new Response(new Blob([f.data]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
      const small = packed.length < f.data.length, body = small ? packed : f.data;
      const tail = new Uint8Array(26), v = view(tail);
      v.setUint16(0, 20, true); v.setUint16(2, 0x0800, true); v.setUint16(4, small ? 8 : 0, true); v.setUint16(8, 0x21, true);
      v.setUint32(10, crc32(f.data), true); v.setUint32(14, body.length, true); v.setUint32(18, f.data.length, true); v.setUint16(22, name.length, true);
      parts.push(Uint8Array.from([0x50, 0x4b, 3, 4]), tail, name, body);
      const entry = new Uint8Array(46), e = view(entry);
      e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); entry.set(tail, 6); e.setUint32(42, at, true);
      list.push(entry, name);
      at += 30 + name.length + body.length;
    }
    const index = join(list), end = new Uint8Array(22), v = view(end);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, index.length, true); v.setUint32(16, at, true);
    return join([...parts, index, end]);
  }

  const attrs = (tag, name) => [...tag.matchAll(new RegExp(`(?:^|\\s)(?:[\\w-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'g'))].map((m) => unescape(m[1] ?? m[2]));
  const isXml = (name) => /\.(?:xml|rels)$/i.test(name);
  const xmlOf = (f) => { const t = utf8(f.data); if (/^\ufeff?\s*<\?xml[^>]*encoding\s*=\s*["'](?!utf-8)/i.test(t) || t.includes('\u0000') || t.includes('<!DOCTYPE')) throw new Error('kodiranje'); return t; };
  const HOME = /(?:[A-Za-z]:\\+Users\\+|file:\/\/\/(?:[A-Za-z]:\/Users|home|Users)\/|["'>]\/(?:home|Users)\/)([^\\/"'<>&;]{1,60})/g;

  /* Office files: who and when. Word files also say who commented and who changed what. */
  async function readOffice(b) {
    const files = await unzip(b), out = book(), names = new Set();
    const has = (n) => files.some((f) => f.name === n), word = has('word/document.xml');
    if (!has('[Content_Types].xml')) return {rows: [], word: false, office: false, names: []};
    const person = (label, value) => { out.add('ljudi', label, value); if (clean(value).length > 2) names.add(clean(value)); };
    for (const f of files) {
      if (!isXml(f.name)) continue;
      const t = xmlOf(f);
      if (/^docProps\//.test(f.name)) {
        const get = (n) => { const m = new RegExp(`<(?:[\\w-]+:)?${n}(?:\\s[^>]*)?>([^<]*)<`).exec(t); return m ? unescape(m[1]) : ''; };
        person('Аутор', get('creator')); person('Последњи мењао', get('lastModifiedBy')); person('Руководилац', get('Manager')); person('Фирма', get('Company'));
        out.add('vreme', 'Направљено', get('created')); out.add('vreme', 'Последња измена', get('modified')); out.add('vreme', 'Последња штампа', get('lastPrinted'));
        out.add('program', 'Програм', `${get('Application')} ${get('AppVersion')}`); out.add('opis', 'Наслов', get('title')); out.add('opis', 'Тема', get('subject')); out.add('opis', 'Опис', get('description')); out.add('opis', 'Кључне речи', get('keywords'));
        out.add('opis', 'Шаблон', get('Template')); if (get('TotalTime') > 0) out.add('vreme', 'Време рада на документу', `${get('TotalTime')} мин`);
        if (/custom\.xml$/.test(f.name)) for (const m of t.matchAll(/<property\b([^>]*)>([\s\S]*?)<\/property>/g)) out.add('ostalo', attrs(m[1], 'name')[0] || 'Поље', unescape(m[2].replace(/<[^>]*>/g, ' ')));
      }
      if (word) for (const m of t.matchAll(/<[\w-]+:(\w+)\s([^>]*)>/g)) {
        if (!/author=/i.test(m[2])) continue;
        const kind = m[1] === 'comment' ? 'Аутор коментара' : m[1] === 'person' ? 'Особа у документу' : 'Мењао текст';
        attrs(m[2], 'author').forEach((x) => person(kind, x)); attrs(m[2], 'date').slice(0, 1).forEach((x) => out.add('vreme', m[1] === 'comment' ? 'Коментар' : 'Измена текста', x));
      }
      for (const m of t.matchAll(HOME)) person('Корисник рачунара', decode(m[1]));
    }
    const media = files.filter((f) => /\/media\//.test(f.name) && /^(?:jpeg|png|webp)$/.test(kindOf(f.data)));
    for (const f of media) { const r = await readImage(f.data); r.rows.filter((x) => x[0] !== 'ostalo').forEach(([g, l, x]) => out.add(g, `${l} (слика у документу)`, x)); }
    return {rows: out.rows, word, office: true, names: [...names]};
  }
  const decode = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };

  /* A Word document without its properties, the names on comments and changes, and the hidden data of its pictures.
     Text, comments and tracked changes stay. Returns the new file and what is still in it; throws when it cannot be sure. */
  async function cleanDocx(b) {
    const before = await readOffice(b);
    if (!before.word) throw new Error('nije-docx');
    let files = await unzip(b);
    if (files.some((f) => /vbaProject|_xmlsignatures/i.test(f.name))) throw new Error('makro');
    const gone = (n) => /^docProps\//.test(n) || /^word\/(?:people|persons\/.*)\.xml$/.test(n) || /printerSettings/i.test(n);
    const removed = files.filter((f) => gone(f.name)).map((f) => f.name);
    files = files.filter((f) => !gone(f.name));
    const authors = new Map(), alias = (x) => { if (!authors.has(x)) authors.set(x, authors.size + 1); return authors.get(x); }, left = [];
    for (const f of files) {
      if (/\/media\//.test(f.name) && /^(?:jpeg|png)$/.test(kindOf(f.data))) { f.data = stripImage(f.data); continue; }
      if (!isXml(f.name)) { if (!/\.(?:odttf|ttf)$/i.test(f.name)) left.push(['deo', f.name.replace(/^.*\//, '')]); continue; }
      let t = xmlOf(f);
      if (f.name === '[Content_Types].xml') t = t.replace(/<Override\b[^>]*>/g, (tag) => (removed.includes((attrs(tag, 'PartName')[0] || '').replace(/^\//, '')) ? '' : tag));
      else if (/\.rels$/.test(f.name)) t = t.replace(/<Relationship\b[^>]*>/g, (tag) => (/\/(?:core-properties|extended-properties|custom-properties|metadata\/thumbnail|thumbnail|people|person|attachedTemplate|printerSettings)["']/.test(tag) ? '' : tag));
      else if (/^word\//.test(f.name)) {
        t = t.replace(/<(?:[\w-]+:)?(?:rsids|docVars)(?:\s[^>]*)?>[\s\S]*?<\/(?:[\w-]+:)?(?:rsids|docVars)>/g, '').replace(/<(?:[\w-]+:)?(?:attachedTemplate|docId|docVars|rsids)\b[^>]*\/>/g, '');
        t = t.replace(/<[\w-]+:\w+\s[^>]*>/g, (tag) => tag
          .replace(/\s[\w-]+:rsid\w*\s*=\s*(?:"[^"]*"|'[^']*')/g, '')
          .replace(/(\s[\w-]+:author\s*=\s*)(?:"([^"]*)"|'([^']*)')/g, (_, a, x, y) => `${a}"Autor ${alias(x ?? y)}"`)
          .replace(/(\s[\w-]+:initials\s*=\s*)(?:"[^"]*"|'[^']*')/g, '$1"A"')
          .replace(/^(<[\w-]+:(?:comment|ins|del|moveFrom|moveTo|moveFromRangeStart|moveToRangeStart|\w+PrChange|cellIns|cellDel|cellMerge|numberingChange|commentExtensible|tblGridChange|customXml\w+RangeStart)\s[^>]*?)(\s[\w-]+:date(?:Utc)?\s*=\s*(?:"[^"]*"|'[^']*'))/g, '$1')
          .replace(/\s[\w-]+:dateUtc\s*=\s*(?:"[^"]*"|'[^']*')/g, ''));
      }
      f.data = new TextEncoder().encode(t);
    }
    const parts = files.filter((f) => isXml(f.name)).map((f) => ({name: f.name, raw: unescape(xmlOf(f)), text: unescape(xmlOf(f).replace(/<\/(?:[\w-]+:)?p>/g, '\n').replace(/<[^>]*>/g, ''))}));
    for (const name of before.names) if (parts.some((p) => p.raw.includes(name) || p.text.includes(name))) left.push(['ime', name]);
    if (parts.some((p) => new RegExp(HOME.source).test(p.raw))) left.push(['putanja', '']);
    if (parts.some((p) => /^customXml\/item/.test(p.name))) left.push(['deo', 'customXml']);
    if (parts.some((p) => /<(?:[\w-]+:)?comment[\s>]/.test(p.raw))) left.push(['komentari', '']);
    if (parts.some((p) => /<[\w-]+:(?:ins|del|moveFrom|moveTo)[\s>]/.test(p.raw))) left.push(['izmene', '']);
    files.sort((x, y) => (y.name === '[Content_Types].xml') - (x.name === '[Content_Types].xml'));
    const bytes = await zip(files), after = await readOffice(bytes);
    const known = new Set([...authors.values()].map((n) => `Autor ${n}`));
    if (after.rows.some(([g, l, x]) => (g === 'ljudi' && l !== 'Корисник рачунара' && !known.has(x)) || g === 'vreme' || g === 'program' || g === 'mesto' || g === 'uredjaj')) throw new Error('provera');
    return {bytes, left: left.filter((x, i) => left.findIndex((y) => y.join() === x.join()) === i)};
  }

  // ---------- log ----------
  async function sha256(b, crypto = root.crypto) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  const utc = (ms) => `${new Date(ms).toISOString().slice(0, 19).replace('T', ' ')} UTC`;
  const bytesText = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1).replace('.', ',')} KB` : `${(n / 1048576).toFixed(1).replace('.', ',')} MB`);
  const HASH_LINE = 'Отисак (SHA-256) показује само да је датотека иста, бајт по бајт. Не показује ко ју је направио, ни да је садржај истинит.';
  function logText(items, now) {
    const lines = ['Дневник датотека', `Састављен: ${utc(now)}, по сату уређаја`, HASH_LINE, 'Белешке је писао онај ко предаје датотеке. Нико их није проверавао.', ''];
    items.forEach((x, i) => {
      lines.push(`${i + 1}. Оригинал: ${clean(x.name)}`, `   Величина: ${x.size} бајтова`, `   SHA-256: ${x.hash}`, `   Додат: ${utc(x.added)}`);
      lines.push(`   Где, када и како је настао: ${clean(x.note) ? String(x.note).trim().replace(/\s*\n\s*/g, '\n      ') : 'није наведено'}`);
      if (x.copy) lines.push(`   Чиста копија: ${clean(x.copy.name)}`, `   Величина: ${x.copy.size} бајтова`, `   SHA-256: ${x.copy.hash}`, `   Направљена: ${utc(x.copy.made)}`, `   Покривених делова: ${x.copy.covered || 0}`);
      else lines.push('   Чиста копија: не постоји');
      lines.push('');
    });
    return lines.join('\n');
  }

  // ---------- passphrase ----------
  /* Serbian words without diacritics and capitals, so that they can be typed on any keyboard. */
  const WORDS = [...new Set(`
adresa agonija ajkula akcent alat ambar ananas anketa antena april arena arhiv asfalt atlas autobus avgust avion azbuka badem bager bajka bakar bakalar balet balkon balon bambus banana bandera banja bara barka barut basta baterija bazen bedem beleg beli benzin beton bezbroj biber bicikl bife bik biljka biljar bioskop biser bistar bitka blago blato blokada bluza boca bodlja boja bokal bolnica bomba bor borba borovnica bosiljak bota brana branik brada brat brava brdo breg breskva breza brid brijest brk brod bronza broj bruka brzina bubanj bubreg budilnik budva bukva bula bumbar bunar bunda bure burek burma buva
cedar cedulja celina cement cena centar cepanica cev cicvara cifra cigla cigra cilindar cimet cipela cirkus citat crep crkva crta crtica crveni cveklja cvet cvrkut dabar dan daljina daska datum davni decembar dedica delfin delta demanta deset desni detalj detelina devet diploma disk divizma dlaka dleto dno dobit dodir dogovor dolina dom domino dorat drenjina drugi drum drvo duborez duga dugme duh dukat dunja dupin durbin duvan dvanaest dvor dvorana dvorac
ekran ekser elisa emajl epoha ergela etapa fagot fakultet farba farma fasada fascikla fazan februar fen fenjer ferija festival figura fijaker fijoka filc film filter fioka firma flauta flota fokus folija fontana forma fosil foto frula fudbal funta gajba gajde galeb galerija galija garda garnitura gavran general gimnazija gips gitara glas glava gledalac glina globus gnezdo godina golub gora gorionik gospodin govor grad grana granit grafika grba greben greda grejanje grlo grm grom grozd gruda grudva gudalo guma gumno gusar guska gusle gusti hala haljina haringa harfa harmonika hartija hektar helikopter heljda hemija hladan hlad hleb hobotnica hodnik hokej horizont hotel hrana hrabar hrast humor
igla iglica igra ikona ikra imanje imela ime indeks inat indigo insekt institut inje iskra isto istok iver izbor izlet izlog izraz izvor jabuka jablan jagoda jagnje jahta jaje jaki jakna jama januar jarac jarak jaram jarbol jasen jasika jastog jastreb jastuk javor jazavac jedan jedro jela jelen jelka jesen jetra jezero jezik jorgan jorgovan jug jul jun junak jutro kabanica kabina kacamak kada kafa kaktus kalem kalendar kalup kamen kamila kamin kamion kanal kanap kandilo kanta kanu kap kapa kapija kapetan kaput karanfil karika karton kasa katanac katedrala katran kavez kazan kecelja kedar kefa kelner kesa kesten kifla kikiriki kilometar kino kiosk kip kirija kisik kist kit kivi klackalica klada klas klavir klek klen klima klin klinac klisura klokan klub klupa klupko kljun knedla knjiga kobila kobra kocka kofer kokos koks kola kolac kolevka kolibri koliba kolo kolona komad komarac komin komoda kompas konac konj konop kontrola kopno kopriva kora koral korak koren korito korpa kos kosa kosac kosilica kosmos kost kostim kotao kotlina kotva koza krater krava krevet krilo krik kripta kristal krpa kruna krug krompir krtica kula kum kuna kupina kupola kupus kutija kutlja kvadrat kvaka kvarc kvasac
labud lagan lak lakat lala lama lampa lanac lane lasica lasta latica lava lavanda lavez lavirint lazur led ledina legenda lekar leptir lepak lepinja letva levi levak lekcija leto limun lim limar linija lipa lipanj lira lisac lisica list litar litica livada livnica logor lokva lonac lopata lopta lopov losos lov lovac lovor lubenica luk luka lula lupa lutka mahovina maj majica majmun majka majstor mak makaze maketa malina malter mama mandarina maramica marelica mart maska maslina maslo masnica mastilo mazga med medalja medved melem melodija merdevine metal metar metla metro mimoza mina minut mirta miris mladenci mlaz mleko mlin mlinar moda modar model mokar molitva moler momak more morka mornar most motika motka motor mrak mramor mrav mreza mrkva mrvica muha mula munja muzej muzika
nada nafta nakit nakovanj namera naramak narandza narod natpis naslon nauka nebo nedelja nektar nerv neven nikal nizija noga nogari nokat nota novac novembar novela novine nula obala obim oblak oblik oblutak obod obrok obrt obrva obruk ocean ocena odred odmor odelo ogrlica ograda ogrtac oganj ogledalo okean oklop oko okno okvir oktobar oluja olovo olovka olimp omot omorika opanak opera opna opravka orah orao oreol orkan orkestar ormar ormani osa osam osnova ostrvo ostrva otac otok otrov ovan ovas ovca ovratnik paket palma paluba palata pamuk panda panj panter papagaj papir paprika paprat papuk par paradajz parada park parna pasta pasulj patent patka patrola pauk paun pavlaka pecivo pedala pehar pekar pekara pelin pelena peleng pelikan penal pepeo period perika periskop perle pero pertla pesak pesma petak peteljka petao petlja pevac pianino pijaca pijesak pijuk pila pilula pingvin pinceta pion piramida pirinac pisac pismo pista pita pitanje pitom piton planeta planina plast plastika platan platforma platno plava plavi plazma pleh ples plima ploha plot plovak pluto pobeda podne podrum podloga pogled poklon poklopac pokrov polen polica polje polka polovina poluga pomfrit ponedeljak ponor ponton poplava porcelan porodica portret posuda potez potkovica potok potkrovlje povetarac povez povrtnjak pozadina pozdrav pozornica prag prah praznik predeo presa prevoj prica prijatelj prizma prolaz prolog propeler prozor prskalica prsten prut prvi psenica ptica pudar pudlica puding pumpa pupoljak pustinja put putnik putokaz
rad radar radio radnik radost rafal raft raj raketa rakun ralo rame rampa ranac rana raskrsnica raspored raspust ravnica razboj razglednica razlika razred recept red reka rekord remen rende renta repa reper repriza resa restoran reva rezanac ribar riba ribnjak riblja ris ritam roba robot rod rog rogoz rolna roman rosa roda rotkva rov rub rubin ruda rudar rudnik ruka rukav rukavica rum rumen runo ruta ruzmarin sabor sadnica saksija sala salama salata salon salveta san sanduk sandala sanke sapun sarma sastav sat satelit savana savet sazvuk scena sedam sedef sedlo sekira selo semafor seme sencilo senka senf seno serum sever sezam sezona sidro signal silos simfonija sipa sir sirena sirup sito siva skafander skala skela skelet ski skica sklad sklop skok skorpija skulptura skver slama slana slap slatko slavina slavuj slika slon slovo slova sloj sluga sljiva sluh smeh smena smokva smola snaha snaga sneg snimak snop soba soda sok sokak soko sol solist som sonata sopran sorta sova spavalica spirala splav spomenik sport sprat sreda srebro srce srna srp stabljika stablo stado staja stakla staklo stan stanica stativ statua staza stena stepen stepenica stih stisak stolar stolica sto stog stopa strelica stric strofa struja struk struna stub student stvar subota suknja suncobran sunce suncokret sunder suprotan supa susret sutra suton suvenir suza sveska svetionik svetlo svila svitac svirka svod svraka
tabela tabla tabor tacna tajga talas talenat talir tama tamburica tamnica tanjir tapet tata tava tavan tavanica tegla tegljac tekst telefon teleskop televizor telo temelj tempera tenda tenis tenor tepih teren terasa termos testenina testera testo tetka tetiva tigar tikva tiket tinta tipka tkanina tkalja tlo toalet tobogan tok tona topaz topola torba toranj torta torta traka traktor tramvaj travnjak trava treset tresnja tri tribina trka trkač trn trol trombon tron trska truba trubač tulipan tuna tundra tunel turban turnir turpija tuta tvrdi tvrda ugalj ugao uglj ugrada ukras ulaz ulica ulje umetnik unuk uranak uredan usna uspon utorak uvala uvo uzda uzor vagon vaga vaza valcer vanila varalica varjača varoš vatra vatromet vazduh veče vedro vekna velika venac veranda vepar vera veslo vesna veser vest vetar veverica vez video vidik vidra vila vilica viljuska vino violina vir visak visibaba visina vitez vitraž viziraj vlak vlakno vlaga vlat voda vodopad vodomar vojnik volan volja voz vozilo vrabac vrana vrat vrata vreme vrelo vreca vrg vrh vrlina vrpca vrt vrtlar vrtuljak vrulja vuk vulkan vuna
zabava zadruga zagonetka zakon zakrpa zalazak zalet zaliv zamak zanat zamka zapad zapis zastava zastor zatvor zavesa zavoj zebra zec zelen zelena zemlja zenit zid zidar zima zlato zmaj zmija znak zona zora zov zub zuj zumbul zupa zvezda zvono zvuk `.split(/\s+/).filter((w) => /^[a-z]{3,}$/.test(w)))].sort();
  const bits = (n) => Math.floor(n * Math.log2(WORDS.length));
  /* Every word equally likely: numbers past the last whole multiple of the list are thrown away. */
  function suggest(n = 7, crypto = root.crypto) {
    if (!(n >= 6)) throw new Error('malo-reci');
    const out = [], top = Math.floor(65536 / WORDS.length) * WORDS.length, one = new Uint16Array(1);
    while (out.length < n) { crypto.getRandomValues(one); if (one[0] < top) out.push(WORDS[one[0] % WORDS.length]); }
    return out.join(' ');
  }
  const normal = (p) => String(p).normalize('NFKC').trim().replace(/\s+/g, ' ');
  /* '' when the phrase may be used, otherwise why not. A person's own choice is never given a number. */
  function weakness(phrase) {
    const p = normal(phrase), words = new Set(p.toLowerCase().split(/[\s,.;_-]+/).filter((w) => /\p{L}{3}/u.test(w)));
    if (!p) return 'prazna';
    if (words.size >= 6) return '';
    const flat = p.toLowerCase();
    const inWords = (flat.match(/\p{L}{3,}/gu) || []).join('').length;               // a sentence is judged as words, not as characters
    if ([...p].length < 20 || new Set(flat).size < 12 || inWords > flat.length * 0.6) return 'slaba';
    let runs = 0;
    for (let i = 1; i < flat.length; i += 1) if (Math.abs(flat.charCodeAt(i) - flat.charCodeAt(i - 1)) <= 1) runs += 1;
    const half = flat.slice(0, Math.ceil(flat.length / 2)), rows = ['qwertzuiopasdfghjklyxcvbnm', 'qwertyuiopasdfghjklzxcvbnm', 'љњертзуиопшђасдфгхјклчћжѕџцвбнм'];
    if (runs > flat.length / 3 || flat.split(half.slice(0, 6)).length > 2 || rows.some((r) => { for (let i = 0; i + 6 <= r.length; i += 1) if (flat.includes(r.slice(i, i + 6))) return true; return false; })) return 'slaba';
    return '';
  }

  // ---------- the locked package ----------
  /* One block of bytes, described in docs/metod/sef.md:
       8 bytes "ZAKLJUC1", 4 bytes number of rounds, 16 bytes salt, 12 bytes nonce    (these 40 bytes are the authenticated header)
       AES-256-GCM of: 4 bytes length of the list, the list (JSON: name, type, size, sha256), the files one after another, zeros up to a whole 64 KB. */
  const ROUNDS = 1000000, HEAD = 40, STEP = 65536;
  async function seal(files, phrase, {crypto = root.crypto, rounds = ROUNDS} = {}) {
    if (weakness(phrase)) throw new Error('slaba-lozinka');
    if (rounds < 600000) throw new Error('malo-krugova');
    const total = files.reduce((n, f) => n + f.data.length, 0);
    if (!files.length) throw new Error('prazno');
    if (total > MAX_PACK) throw new Error('preveliko');
    const list = [];
    for (const f of files) list.push({name: f.name, type: f.type || '', size: f.data.length, sha256: await sha256(f.data, crypto)});
    const index = new TextEncoder().encode(JSON.stringify({v: 1, files: list})), used = 4 + index.length + total;
    const body = new Uint8Array(Math.ceil(used / STEP) * STEP);
    view(body).setUint32(0, index.length); body.set(index, 4);
    let at = 4 + index.length;
    for (const f of files) { body.set(f.data, at); at += f.data.length; }
    const head = new Uint8Array(HEAD);
    head.set(new TextEncoder().encode('ZAKLJUC1')); view(head).setUint32(8, rounds);
    crypto.getRandomValues(head.subarray(12, 40));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normal(phrase)), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: head.subarray(12, 28), iterations: rounds}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt']);
    const sealed = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv: head.subarray(28, 40), additionalData: head, tagLength: 128}, key, body));
    body.fill(0);
    return join([head, sealed]);
  }
  /* Copied word for word into the package, so it uses nothing from this file. */
  async function unseal(bytes, phrase, crypto) {
    const head = bytes.subarray(0, 40), rounds = bytes.length > 56 ? new DataView(bytes.buffer, bytes.byteOffset).getUint32(8) : 0;
    if (new TextDecoder().decode(head.subarray(0, 8)) !== 'ZAKLJUC1' || rounds < 600000 || rounds > 20000000) throw new Error('osteceno');
    const pass = new TextEncoder().encode(String(phrase).normalize('NFKC').trim().replace(/\s+/g, ' '));
    const base = await crypto.subtle.importKey('raw', pass, 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: head.subarray(12, 28), iterations: rounds}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
    let body;
    try { body = new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: head.subarray(28, 40), additionalData: head, tagLength: 128}, key, bytes.subarray(40))); } catch (e) { throw new Error('lozinka'); }
    const long = new DataView(body.buffer).getUint32(0), list = JSON.parse(new TextDecoder().decode(body.subarray(4, 4 + long)));
    let at = 4 + long;
    return list.files.map((f) => { const data = body.subarray(at, at + f.size); at += f.size; return {name: f.name, type: f.type, sha256: f.sha256, data}; });
  }

  /* The program inside the package. It is written out with String(), so it uses nothing from this file but its two arguments. */
  function reader(T, unsealIt) {
    const $ = (id) => document.getElementById(id), say = (t) => { $('stanje').textContent = t; };
    const kind = (b) => (b[0] === 255 && b[1] === 216 ? 'image/jpeg' : b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71 ? 'image/png' : '');
    const links = [];
    $('forma').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!window.crypto || !crypto.subtle) { say(T.stari); return; }
      say(T.otvaram); $('otvori').disabled = true;
      await new Promise((r) => setTimeout(r, 30));
      try {
        const text = $('paket').textContent.trim(), bytes = new Uint8Array(text.length / 4 * 3 - (text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0));
        for (let i = 0, at = 0; i < text.length; i += 65536) { const s = atob(text.slice(i, i + 65536)); for (let k = 0; k < s.length; k += 1) bytes[at + k] = s.charCodeAt(k); at += s.length; }
        const files = await unsealIt(bytes, $('lozinka').value, crypto);
        links.splice(0).forEach((u) => URL.revokeObjectURL(u));
        $('lozinka').value = ''; $('forma').hidden = true; $('spisak').replaceChildren();
        for (const f of files) {
          const li = document.createElement('li'), a = document.createElement('a'), hash = document.createElement('small'), type = kind(f.data);
          a.href = URL.createObjectURL(new Blob([f.data], {type: 'application/octet-stream'})); links.push(a.href);
          a.download = f.name; a.textContent = `${T.sacuvaj}: ${f.name}`;
          hash.textContent = `${f.data.length} B, SHA-256: ${f.sha256}`;
          li.append(a, hash);
          if (type) { const img = document.createElement('img'); img.alt = f.name; img.src = URL.createObjectURL(new Blob([f.data], {type})); links.push(img.src); li.append(img); }
          $('spisak').append(li);
        }
        say(T.otvoreno); $('otvoreno').hidden = false;
      } catch (err) { say(err && err.message === 'lozinka' ? T.lozinka : T.greska); }
      $('otvori').disabled = false;
    });
    $('vidi').addEventListener('change', () => { $('lozinka').type = $('vidi').checked ? 'text' : 'password'; });
  }
  const PACK_CSS = ':root{color-scheme:light dark}body{max-width:44rem;margin:0 auto;padding:1.5rem 1rem 3rem;font:17px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}h1{font-size:1.6rem;line-height:1.2}label{display:block;margin:.8rem 0 .3rem}'
    + '#lozinka{box-sizing:border-box;width:100%;min-height:46px;padding:.5rem .7rem;font:inherit}button{min-height:46px;margin-top:.8rem;padding:.5rem 1.4rem;font:inherit;font-weight:700}#stanje{min-height:1.5em;font-weight:700}ul{padding:0;list-style:none}li{margin:1rem 0;padding-top:1rem;border-top:1px solid #8888}small{display:block}img{display:block;max-width:100%;margin-top:.6rem}#spisak a{display:inline-block;padding:.5rem 0}[hidden]{display:none}';
  const PACK_TEXT = {
    naslov: 'Закључан пакет', uvod: 'Датотеке у овом документу су закључане. За отварање је потребна лозинка, коју је требало да добијеш другим путем. Интернет није потребан.',
    polje: 'Лозинка', prikazi: 'Прикажи лозинку', dugme: 'Отвори', sacuvaj: 'Сачувај', otvaram: 'Отварам. То може да потраје неколико секунди.', otvoreno: 'Отворено.',
    lozinka: 'Не отвара се: лозинка није тачна или је датотека измењена. Провери размаке и слова.', greska: 'Датотека је оштећена или превелика за овај уређај.', stari: 'Овај прегледач не уме да откључа пакет. Отвори датотеку у новијем прегледачу на рачунару.',
    savet: 'Сачуване датотеке више нису закључане. Чувај их на уређају коме верујеш и не отварај непознате врсте датотека.', kako: 'Како је закључано',
    opis: 'AES-256-GCM. Кључ је изведен из лозинке: PBKDF2-SHA-256, број кругова пише у заглављу. Блок у base64: 8 бајтова ознаке, 4 бајта броја кругова, 16 бајтова соли, 12 бајтова једнократног броја, па закључани садржај. Првих 40 бајтова је додатни податак који се проверава. У садржају су 4 бајта дужине списка, списак у JSON-у, па датотеке редом.',
    bez: 'Да би се отворио пакет, прегледач мора да дозволи JavaScript. Ако је датотека отворена у прегледу поште или телефона, сачувај је па је отвори у прегледачу.',
  };
  const b64 = (b) => { const parts = []; for (let i = 0; i < b.length; i += 24576) parts.push(btoa(String.fromCharCode.apply(null, b.subarray(i, i + 24576)))); return parts; };
  /* One page that opens without a network. It names neither this site nor the sender. Returns the parts of a Blob. */
  async function pack(sealed, tr = (s) => s, lang = 'sr-Cyrl', crypto = root.crypto) {
    const T = Object.fromEntries(Object.entries(PACK_TEXT).map(([k, v]) => [k, tr(v)]));
    const js = `(${String(reader)})(${JSON.stringify(T).replace(/</g, '\\u003c')},${String(unseal)});`;
    const mark = async (s) => `'sha256-${btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))))}'`;
    const csp = `default-src 'none'; script-src ${await mark(js)}; style-src ${await mark(PACK_CSS)}; img-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'`;
    return [`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><title>${T.naslov}</title><style>${PACK_CSS}</style></head>
<body><main><h1>${T.naslov}</h1><p>${T.uvod}</p><noscript><p><b>${T.bez}</b></p></noscript>
<form id="forma" autocomplete="off"><label for="lozinka">${T.polje}</label><input id="lozinka" type="password" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"><label><input id="vidi" type="checkbox"> ${T.prikazi}</label><button id="otvori" type="submit">${T.dugme}</button></form>
<p id="stanje" role="status" aria-live="polite"></p><ul id="spisak"></ul><p id="otvoreno" hidden>${T.savet}</p><details><summary>${T.kako}</summary><p>${T.opis}</p></details></main>
<script type="application/octet-stream" id="paket">`, ...b64(sealed), `</script>\n<script>${js}</script></body></html>\n`];
  }
  /* The block of bytes back out of a package: for tests and for whoever writes another reader. */
  function payload(html) { const s = atob(/id="paket">([^<]*)</.exec(html)[1]); return Uint8Array.from(s, (c) => c.charCodeAt(0)); }

  return {MAX_FILE, MAX_PACK, GROUPS, HASH_LINE, ROUNDS, WORDS, kindOf, readImage, stripImage, isBare, toPixels, isFlat, readPdf, readOffice, cleanDocx, unzip, zip, sha256, utc, bytesText, logText, bits, suggest, normal, weakness, seal, unseal, pack, payload};
});
