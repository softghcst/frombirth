// Compression for saves kept in the browser (js/save.js, js/sync/bundle.js), so a long life takes a fraction of the
// room localStorage allows. Synchronous on purpose: saves are read and written in the middle of play, and the
// browser's own CompressionStream can only answer later.
//
// LZW, written for this game: the text's UTF-16 code units in, a string of 15-bit characters out (each from U+0020 to
// U+801F, clear of the surrogate range, so any browser stores it unchanged). A character the dictionary has not met yet
// is written out in full once (code 0: 8 bits; code 1: 16 bits), code 2 ends the stream, and every other code is a
// dictionary entry. The writer keeps the same count of entries the reader will have, so both always agree on how
// many bits the next code takes.
//
//   packJSON(value)  -> 'LZ1:' + packed text, or the plain JSON when that is no longer (small values)
//   unpackJSON(raw)  -> the value, from either form (saves written before this are plain JSON)

const PREFIX = 'LZ1:';
const OFFSET = 32;
const CHUNK = 15;
/** Below this many characters compressing is not worth it. */
const MIN = 1024;

const bitsFor = (n) => Math.max(2, Math.ceil(Math.log2(n + 1)));

/** Compresses a string. */
export function compress(str) {
  const out = [];
  let acc = 0; let pos = 0;
  const put = (value, n) => {
    for (let i = 0; i < n; i++) {
      acc |= ((value >> i) & 1) << pos;
      if (++pos === CHUNK) { out.push(String.fromCharCode(acc + OFFSET)); acc = 0; pos = 0; }
    }
  };
  // The dictionary as numbers: an entry is its prefix's code and one more character, kept as code * 65536 + char.
  const single = new Map();
  const pairs = new Map();
  let next = 3; // 0, 1: a new character follows; 2: the end
  // The reader's own count, mirrored: how many entries it has, and whether it holds a previous entry (it adds one when the next code arrives).
  let seen = 3; let held = false;
  const width = () => bitsFor(seen + (held ? 1 : 0));
  const code = (k) => { put(k, width()); if (held) seen++; held = true; };
  const literal = (u) => {
    put(u < 256 ? 0 : 1, width());
    put(u, u < 256 ? 8 : 16);
    seen++; held = false;
  };
  let w = -1; // the code for the text matched so far, or -1 for none
  for (let i = 0; i < str.length; i++) {
    const u = str.charCodeAt(i);
    if (!single.has(u)) {
      if (w >= 0) code(w);
      literal(u);
      single.set(u, next++);
      w = -1;
      continue;
    }
    if (w < 0) { w = single.get(u); continue; }
    const key = w * 65536 + u;
    const hit = pairs.get(key);
    if (hit !== undefined) { w = hit; continue; }
    code(w);
    pairs.set(key, next++);
    w = single.get(u);
  }
  if (w >= 0) code(w);
  put(2, width());
  if (pos) out.push(String.fromCharCode(acc + OFFSET));
  return out.join('');
}

/** Restores a string compress() made. */
export function decompress(packed) {
  let idx = 0; let acc = 0; let left = 0;
  const take = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++) {
      if (!left) {
        if (idx >= packed.length) throw new Error('The save is cut short.');
        acc = packed.charCodeAt(idx++) - OFFSET; left = CHUNK;
      }
      v |= (acc & 1) << i;
      acc >>= 1; left--;
    }
    return v;
  };
  const dict = ['', '', ''];
  const out = [];
  let prev = null;
  for (;;) {
    const k = take(bitsFor(dict.length + (prev !== null ? 1 : 0)));
    if (k === 2) break;
    if (k === 0 || k === 1) {
      const c = String.fromCharCode(take(k === 0 ? 8 : 16));
      dict.push(c); out.push(c); prev = null;
      continue;
    }
    let entry;
    if (k < dict.length) entry = dict[k];
    else if (k === dict.length && prev !== null) entry = prev + prev[0];
    else throw new Error('The save is damaged.');
    out.push(entry);
    if (prev !== null) dict.push(prev + entry[0]);
    prev = entry;
  }
  return out.join('');
}

/** A value as text for storage: compressed when that saves room. */
export function packJSON(value) {
  const json = JSON.stringify(value);
  if (json === undefined || json.length < MIN) return json;
  const packed = PREFIX + compress(json);
  return packed.length < json.length ? packed : json;
}

/** A value back from storage, compressed or not. */
export function unpackJSON(raw) {
  if (raw == null) return raw;
  return JSON.parse(raw.startsWith(PREFIX) ? decompress(raw.slice(PREFIX.length)) : raw);
}
