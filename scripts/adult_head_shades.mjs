#!/usr/bin/env node
/**
 * The shadows on a grown-up's face, worked out for each adult head and kept in its file (in <defs>, so the head draws
 * as before): what the kid head's shadows are (js/CharacterAvatar.js KID_SHADE), fitted to each face shape.
 *
 *   #shade_neck  the chin's shadow on the neck: the face's own shape moved down, where it lies over the neck
 *   #shade_ears  the hollow of each ear, inside its rim
 *
 *     node scripts/adult_head_shades.mjs       (after any change to the heads, e.g. scripts/smooth_adult_jaws.mjs)
 *
 * The game lays them over the skin in multiply (ADULT_SHADE), so they take every skin tone's own color. The hair's
 * shadow on the forehead needs nothing here: it is the front hair's own silhouette, moved down a little.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('../', import.meta.url);
const HEADS = ['athletic', 'dimple_oval', 'almond', 'cherubic', 'angular', 'sculpted', 'pixie'];
const EAR_TILT = 24; // how far each ear's hollow leans from upright, its bottom in toward the face (degrees)
const DROP = 11;   // how far below the jaw its shadow falls on the neck (units)
const K = 4;
const file = (n) => new URL(`assets/heads/${n}.svg`, ROOT);
const plain = (s) => s.replace(/var\(--skin-color,([^)]*)\)/g, '$1').replace(/<defs>[\s\S]*?<\/defs>/, '');
const heads = Object.fromEntries(HEADS.map((n) => [n, readFileSync(file(n), 'utf8')]));

const browser = await chromium.launch();
const page = await browser.newPage();
const out = await page.evaluate(async ({ heads, DROP, K, EAR_TILT }) => {
  const S = 512 * K;
  const load = async (svg) => { const im = new Image(); im.src = 'data:image/svg+xml;base64,' + btoa(svg.replace(/width="512" height="512"/, `width="${S}" height="${S}"`)); await im.decode(); return im; };
  const part = (m, x, y) => {
    const o = new Uint8Array(S * S), st = [Math.round(y * K) * S + Math.round(x * K)]; o[st[0]] = 1;
    while (st.length) { const i = st.pop(), px = i % S; for (const j of [i - 1, i + 1, i - S, i + S]) { if (j < 0 || j >= S * S || o[j] || !m[j]) continue; if ((j === i - 1 && px === 0) || (j === i + 1 && px === S - 1)) continue; o[j] = 1; st.push(j); } }
    return o;
  };
  const erode = (m, r) => { // a square-ish erosion by r pixels, twice separable passes
    let a = m;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const b = new Uint8Array(S * S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let ok = 1; for (let k = -r; k <= r && ok; k++) { const xx = x + dx * k, yy = y + dy * k; if (xx < 0 || yy < 0 || xx >= S || yy >= S || !a[yy * S + xx]) ok = 0; }
        b[y * S + x] = ok;
      }
      a = b;
    }
    return a;
  };
  const result = {};
  for (const [name, svg] of Object.entries(heads)) {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.drawImage(await load(svg), 0, 0);
    const d = g.getImageData(0, 0, S, S).data, skin = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) skin[i] = d[i * 4 + 3] > 127 && d[i * 4] > 150 ? 1 : 0;
    const face = part(skin, 256, 330), neck = part(skin, 256, 470);
    // The neck's shadow: the face moved down, over the neck.
    const neckShade = new Uint8Array(S * S), dy = DROP * K;
    for (let y = dy; y < S; y++) for (let x = 0; x < S; x++) neckShade[y * S + x] = face[(y - dy) * S + x] && neck[y * S + x] ? 1 : 0;
    // The ears: skin beside the skull, from the top of the ears to the lobes, pulled in from the rim.
    const ears = new Uint8Array(S * S);
    for (let y = 272 * K; y < 352 * K; y++) for (let x = 0; x < S; x++) if (skin[y * S + x] && (x < 146 * K || x > 365 * K)) ears[y * S + x] = 1;
    // ... as a soft rounded patch in each ear's hollow, under its inner fold, as on the kid head: the oval inside the
    // part of the ear well in from its rim, below the fold.
    const earShade = new Uint8Array(S * S), tilts = [];
    for (const side of [0, 1]) {
      let x0 = S, x1 = -1, y0 = S, y1 = -1;
      for (let y = 292 * K; y < 346 * K; y++) for (let x = 0; x < S; x++) {
        if (!ears[y * S + x] || (side ? x < S / 2 : x >= S / 2)) continue;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      if (x1 < 0) continue;
      const w = x1 - x0, h = y1 - y0, cx = side ? x0 + w * 0.25 : x1 - w * 0.25, cy = y0 + h * 0.55, rx = w * 0.26, ry = h * 0.31;
      // Tilted the way the ear leans: the long axis of the ear's own shape (its pixels' principal direction).
      let n = 0, mx = 0, my = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ears[y * S + x]) { n++; mx += x; my += y; }
      mx /= n; my /= n;
      let sxx = 0, syy = 0, sxy = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ears[y * S + x]) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
      // The long axis's angle from straight down (+: its bottom toward +x). The ear's pixels beside the skull lean about
      // half as much as its rim does (the skull hides the rest), so the rim's lean is twice theirs.
      // Every adult head has the same ears (scripts/share_adult_skull.mjs), so the same lean on all of them: the rim's,
      // about EAR_TILT degrees (the measured one, kept for the log, picks up each face's cheek below the lobe).
      const measured = 2 * 0.5 * Math.atan2(2 * sxy, syy - sxx);
      const t = (side ? -1 : 1) * EAR_TILT * Math.PI / 180;
      tilts.push(`${Math.round(t * 180 / Math.PI)} (measured ${Math.round(measured * 180 / Math.PI)})`);
      const sn = Math.sin(t), cs = Math.cos(t), R = Math.max(rx, ry) + 2;
      for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = x - cx, dy = y - cy, along = dx * sn + dy * cs, across = dx * cs - dy * sn;
        if ((across / rx) ** 2 + (along / ry) ** 2 <= 1) earShade[y * S + x] = 1;
      }
    }
    // Back to paths: the pixel outlines, as rows of rectangles merged into runs (small, and exact at 4x).
    const paths = (m) => {
      let p = '';
      for (let y = 0; y < S; y += 2) {
        let x = 0;
        while (x < S) {
          if (!m[y * S + x]) { x++; continue; }
          const x0 = x; while (x < S && m[y * S + x]) x++;
          const [a, b, t, u] = [x0 / K, x / K, y / K, (y + 2) / K].map((v) => +v.toFixed(2)); p += `M${a} ${t}H${b}V${u}H${a}Z`;
        }
      }
      return p;
    };
    result[name] = { neck: paths(neckShade), ears: paths(earShade), tilts };
  }
  return result;
}, { heads: Object.fromEntries(Object.entries(heads).map(([n, s]) => [n, plain(s)])), DROP, K, EAR_TILT });
await browser.close();

for (const [name, r] of Object.entries(out)) {
  const svg = heads[name].replace(/<defs>[\s\S]*?<\/defs>/, '');
  const defs = `<defs><path id="shade_neck" d="${r.neck}"/><path id="shade_ears" d="${r.ears}"/></defs>`;
  writeFileSync(file(name), svg.replace(/<g id="art">/, `${defs}<g id="art">`));
  console.log(`${name}: neck and ear shadows (ears tilted ${r.tilts.join(' and ')} degrees), ${((r.neck.length + r.ears.length) / 1024).toFixed(1)} KB`);
}
