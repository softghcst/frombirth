#!/usr/bin/env node
/**
 * Redraws every adult head's outline from the ears down as two clean shapes: the face (cheeks, jaw, chin) in front of
 * the neck and shoulders, each smooth and outlined in one even line, the width of the skull's. The joins left by
 * earlier passes (the shared neck, the shared skull) stair-stepped there, thickened the line where the jaw meets the
 * neck, and notched it where the neck meets the shoulders.
 *
 *     node scripts/smooth_adult_jaws.mjs
 *
 * Above y FROM each head is kept exactly as it is (the skull and ears every hairstyle is fitted to); below y TO it is
 * the redrawn shapes; smoothly between. Then: python3 scripts/build-avatar-manifest.py, node scripts/fit-clothes.mjs.
 *
 * How. At 4x, the skin is split into the face (the part of it holding the middle of the face) and the neck and
 * shoulders (the part holding the middle of the neck). Each becomes a signed distance field, smoothed (a Gaussian), and
 * outlined W units wide: ink = the face or the neck within W of its skin; skin = the face, or the neck where the face's
 * ink is not. The result is blended with the head's own fields above the ears and traced back into paths (marching
 * squares), as scripts/share_adult_skull.mjs does.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../', import.meta.url);
const HEADS = ['athletic', 'dimple_oval', 'almond', 'cherubic', 'angular', 'sculpted', 'pixie'];
const FROM = 352, TO = 372; // the head as it is above FROM, the redrawn shapes below TO
const K = 4;
const FACE_SIGMA = 1.2, NECK_SIGMA = 2.5; // smoothing, in units: a little for the face, more to round the neck's joins
const file = (n) => new URL(`assets/heads/${n}.svg`, ROOT);
const plain = (s) => s.replace(/var\(--skin-color,([^)]*)\)/g, '$1');
const heads = Object.fromEntries(HEADS.map((n) => [n, readFileSync(file(n), 'utf8')]));

const browser = await chromium.launch();
const page = await browser.newPage();
const traced = await page.evaluate(async ({ heads, FROM, TO, K, FACE_SIGMA, NECK_SIGMA }) => {
  const S = 512 * K;
  const load = async (svg) => { const im = new Image(); im.src = 'data:image/svg+xml;base64,' + btoa(svg.replace(/width="512" height="512"/, `width="${S}" height="${S}"`)); await im.decode(); return im; };
  const masks = async (svg) => {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.drawImage(await load(svg), 0, 0);
    const d = g.getImageData(0, 0, S, S).data, sil = new Uint8Array(S * S), skin = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) { sil[i] = d[i * 4 + 3] > 127 ? 1 : 0; skin[i] = sil[i] && d[i * 4] > 150 ? 1 : 0; }
    return { sil, skin };
  };
  const edt = (inside) => {
    const INF = 1e12, f = new Float64Array(S * S);
    for (let i = 0; i < S * S; i++) f[i] = inside[i] ? 0 : INF;
    const pass = (src, n) => {
      const v = new Int32Array(n), z = new Float64Array(n + 1), o = new Float64Array(n); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < n; q++) {
        let s;
        do { const r = v[k]; s = ((src[q] + q * q) - (src[r] + r * r)) / (2 * q - 2 * r); if (s <= z[k]) k--; else break; } while (k >= 0);
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) ** 2 + src[v[k]]; } return o;
    };
    const col = new Float64Array(S);
    for (let x = 0; x < S; x++) { for (let y = 0; y < S; y++) col[y] = f[y * S + x]; const r = pass(col, S); for (let y = 0; y < S; y++) f[y * S + x] = r[y]; }
    const row = new Float64Array(S);
    for (let y = 0; y < S; y++) { for (let x = 0; x < S; x++) row[x] = f[y * S + x]; const r = pass(row, S); for (let x = 0; x < S; x++) f[y * S + x] = Math.sqrt(r[x]); }
    return f;
  };
  const signed = (m) => { const out = edt(m), inv = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) inv[i] = 1 - m[i]; const inn = edt(inv); const r = new Float32Array(S * S); for (let i = 0; i < S * S; i++) r[i] = (out[i] - inn[i]) / K; return r; };
  const blur = (f, sigma) => {
    const r = Math.ceil(sigma * K * 3), w = []; let sum = 0;
    for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * (sigma * K) ** 2)); w.push(v); sum += v; }
    for (let i = 0; i < w.length; i++) w[i] /= sum;
    const a = new Float32Array(S * S), b = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0; for (let i = -r; i <= r; i++) s += f[y * S + Math.min(S - 1, Math.max(0, x + i))] * w[i + r]; a[y * S + x] = s; }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0; for (let i = -r; i <= r; i++) s += a[Math.min(S - 1, Math.max(0, y + i)) * S + x] * w[i + r]; b[y * S + x] = s; }
    return b;
  };
  // The connected part of a mask holding the point (x, y), in units.
  const part = (m, x, y) => {
    const out = new Uint8Array(S * S), st = [Math.round(y * K) * S + Math.round(x * K)];
    if (!m[st[0]]) throw new Error(`no skin at ${x},${y}`);
    out[st[0]] = 1;
    while (st.length) { const i = st.pop(), px = i % S; for (const j of [i - 1, i + 1, i - S, i + S]) { if (j < 0 || j >= S * S || out[j] || !m[j]) continue; if ((j === i - 1 && px === 0) || (j === i + 1 && px === S - 1)) continue; out[j] = 1; st.push(j); } }
    return out;
  };
  const result = {};
  for (const [name, svg] of Object.entries(heads)) {
    const m = await masks(svg), hs = signed(m.sil), hk = signed(m.skin);
    // The outline's width: how far the skin sits inside the silhouette along the skull's sides (y 240 to 300).
    const ws = [];
    for (let y = 240 * K; y < 300 * K; y += K) { let x = 0; while (x < S / 2 && !m.sil[y * S + x]) x++; let e = x; while (e < S / 2 && !m.skin[y * S + e]) e++; ws.push((e - x) / K); }
    ws.sort((a, b) => a - b); const W = ws[ws.length >> 1];
    const face = blur(signed(part(m.skin, 256, 330)), FACE_SIGMA);
    const neck = blur(signed(part(m.skin, 256, 470)), NECK_SIGMA);
    const sil = new Float32Array(S * S), skin = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      const u = Math.min(1, Math.max(0, (y / K - FROM) / (TO - FROM))), t = u * u * (3 - 2 * u);
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const nsil = Math.min(face[i] - W, neck[i] - W);
        const nskin = Math.min(face[i], Math.max(neck[i], W - face[i]));
        sil[i] = hs[i] * (1 - t) + nsil * t; skin[i] = hk[i] * (1 - t) + nskin * t;
      }
    }
    result[name] = { sil: trace(sil), skin: trace(skin), W };
  }
  return result;

  function trace(f) {
    const v = (i, j) => (i < 0 || j < 0 || i >= S || j >= S ? 1 : f[j * S + i]);
    const P = (i, j) => [(i + 0.5) / K, (j + 0.5) / K];
    const lerp = (p, q, vp, vq) => { const t = vp / (vp - vq); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    const pts = new Map(), segs = [], at = new Map();
    const point = (key, p, q, vp, vq) => { if (!pts.has(key)) pts.set(key, lerp(p, q, vp, vq)); return key; };
    const link = (k1, k2) => { const s = segs.length; segs.push([k1, k2]); for (const k of [k1, k2]) { if (!at.has(k)) at.set(k, []); at.get(k).push(s); } };
    for (let j = -1; j < S; j++) for (let i = -1; i < S; i++) {
      const tl = v(i, j), tr = v(i + 1, j), br = v(i + 1, j + 1), bl = v(i, j + 1);
      const c = (tl < 0 ? 8 : 0) | (tr < 0 ? 4 : 0) | (br < 0 ? 2 : 0) | (bl < 0 ? 1 : 0);
      if (c === 0 || c === 15) continue;
      const T = () => point(`h${i},${j}`, P(i, j), P(i + 1, j), tl, tr);
      const R = () => point(`v${i + 1},${j}`, P(i + 1, j), P(i + 1, j + 1), tr, br);
      const B = () => point(`h${i},${j + 1}`, P(i, j + 1), P(i + 1, j + 1), bl, br);
      const L = () => point(`v${i},${j}`, P(i, j), P(i, j + 1), tl, bl);
      const mid = (tl + tr + br + bl) / 4 < 0;
      switch (c) {
        case 1: case 14: link(L(), B()); break; case 2: case 13: link(B(), R()); break;
        case 3: case 12: link(L(), R()); break; case 4: case 11: link(T(), R()); break;
        case 6: case 9: link(T(), B()); break; case 7: case 8: link(L(), T()); break;
        case 5: if (mid) { link(L(), T()); link(B(), R()); } else { link(L(), B()); link(T(), R()); } break;
        case 10: if (mid) { link(L(), B()); link(T(), R()); } else { link(L(), T()); link(B(), R()); } break;
      }
    }
    const used = new Uint8Array(segs.length), loops = [];
    for (let s0 = 0; s0 < segs.length; s0++) {
      if (used[s0]) continue;
      const loop = []; let s = s0, from = segs[s0][0];
      while (!used[s]) { used[s] = 1; const to = segs[s][0] === from ? segs[s][1] : segs[s][0]; loop.push(pts.get(to)); from = to; s = at.get(to).find((x) => !used[x]) ?? s; }
      if (loop.length > 8) loops.push(loop);
    }
    return loops.map((l) => 'M' + simplify(l, 0.05).map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('L') + 'Z').join('');
  }
  function simplify(loop, eps) {
    const rdp = (p) => {
      if (p.length < 3) return p;
      const [a, b2] = [p[0], p[p.length - 1]]; let idx = 0, dmax = 0; const len = Math.hypot(b2[0] - a[0], b2[1] - a[1]) || 1e-9;
      for (let i = 1; i < p.length - 1; i++) { const dd = Math.abs((b2[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b2[1] - a[1])) / len; if (dd > dmax) { dmax = dd; idx = i; } }
      return dmax > eps ? rdp(p.slice(0, idx + 1)).slice(0, -1).concat(rdp(p.slice(idx))) : [a, b2];
    };
    const h = loop.length >> 1;
    return rdp(loop.slice(0, h + 1)).slice(0, -1).concat(rdp(loop.slice(h).concat([loop[0]])).slice(0, -1));
  }
}, { heads: Object.fromEntries(Object.entries(heads).map(([n, s]) => [n, plain(s)])), FROM, TO, K, FACE_SIGMA, NECK_SIGMA });
await browser.close();

for (const [name, r] of Object.entries(traced)) {
  const old = heads[name];
  const open = old.match(/<svg[^>]*>/)[0];
  const svg = `${open}<g id="art"><path style="fill:#23140f" fill-rule="evenodd" d="${r.sil}"/>`
    + `<path id="skin" style="fill:var(--skin-color,#da965e)" fill-rule="evenodd" d="${r.skin}"/></g></svg>`;
  writeFileSync(file(name), svg);
  console.log(`${name}: redrawn below the ears, outline ${r.W.toFixed(2)} units, ${(svg.length / 1024).toFixed(1)} KB`);
}
