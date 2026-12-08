#!/usr/bin/env node
/**
 * Adult hair templates for ChatGPT, made the way the kid one is: each adult face shape bald, with a face (eyebrows,
 * eyes, nose, mouth), at the image tool's size (1254 x 1254, the game's 512 frame x 2.45), no clothes, plus a guide
 * with every measurement marked, and the measurements themselves.
 *
 *     node scripts/make_adult_hair_templates.mjs
 *
 * Writes assets/hair_templates/faces/adult_face_<face>.png (upload these), adult_face_<face>_guide.png (to check
 * against; don't upload) and assets/hair_templates/faces/measurements.json, which
 * assets/CHATGPT_ADULT_HAIR_PROMPT.md quotes.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const OUT = path.join(ROOT, 'assets/hair_templates/faces');
const S = 1254, K = S / 512;
const FACES = { athletic: 'head_13_athletic', dimple_oval: 'head_17_dimple_oval', almond: 'head_14_almond', cherubic: 'head_15_cherubic',
  angular: 'head_16_angular', sculpted: 'head_12_sculpted', pixie: 'head_11_pixie' };
const ROWS = [870, 930, 990, 1030]; // where the jaw is measured, in template pixels
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.html': 'text/html', '.css': 'text/css' };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: S, height: S } });
await page.route('http://repo.local/**', (r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
  if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
  r.fulfill({ status: 200, body: readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' });
});
await page.route('http://repo.local/', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><body style="margin:0;background:transparent"></body></html>' }));
await page.goto('http://repo.local/');

const svgFor = (head) => page.evaluate(async (head) => {
  const { avatarSvg } = await import('/js/avatar/render.js');
  const a = { v: 3, inherited: { head, skin: 'tan', eyes: 'eyes_10', brows: 'brows_10', nose: 'nose_10', lips: 'lips_10', hairColor: 'dark_brown' },
    style: { hair: 'bald', jewelry: [], makeup: [], keepHair: true } };
  return avatarSvg({ appearance: a, age: 30, gender: 'female', seed: 'template', viewBox: '0 0 512 512' });
}, head);

// Screenshot of the SVG with only the <use> elements whose file matches `keep` (all but clothes when null).
const shot = async (svg, keep) => {
  await page.evaluate(({ svg, keep }) => {
    document.body.innerHTML = svg;
    const el = document.body.querySelector('svg');
    el.setAttribute('width', 1254); el.setAttribute('height', 1254);
    for (const u of el.querySelectorAll('use')) {
      const h = u.getAttribute('href') || '';
      if (/clothes|outfit/.test(h) || (keep && !new RegExp(keep).test(h))) u.remove();
    }
  }, { svg, keep });
  await page.waitForTimeout(300);
  return page.locator('svg').first().screenshot({ omitBackground: true });
};

// Alpha measurements of a PNG, in the page.
const measure = (png, rows) => page.evaluate(async ({ b64, rows }) => {
  const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width;
  let x0 = W, x1 = -1, y0 = c.height, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const at = {};
  for (const y of rows || []) { let l = -1, r = -1; for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (l < 0) l = x; r = x; } at[y] = [l, r]; }
  return { x0, x1, y0, y1, rows: at };
}, { b64: png.toString('base64'), rows });

const out = {};
for (const [face, head] of Object.entries(FACES)) {
  const svg = await svgFor(head);
  const full = await shot(svg, null);
  writeFileSync(path.join(OUT, `adult_face_${face}.png`), full);
  const headOnly = await measure(await shot(svg, '/heads/'), [...ROWS, 612]);
  const m = { head: headOnly };
  for (const [k, re] of Object.entries({ brows: '/eyebrows/', eyes: '/eyes/', nose: '/noses/', mouth: '/lips/' })) m[k] = await measure(await shot(svg, re));
  // The chin: the face's outline straight down the middle, below the mouth (the dark line before the neck).
  m.chin = await page.evaluate(async ({ b64, from }) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const x = 627, d = g.getImageData(x, 0, 1, c.height).data;
    for (let y = from; y < c.height; y++) { const i = y * 4; if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] < 200) return y; }
    return null;
  }, { b64: (await shot(svg, '/heads/')).toString('base64'), from: m.mouth.y1 + 1 });
  out[face] = m;
  // The guide: the template with the lines marked.
  const guide = await page.evaluate(async ({ b64, m, ROWS }) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = 1254; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1254, 1254); g.drawImage(im, 0, 0);
    g.lineWidth = 3; g.font = 'bold 22px sans-serif';
    const hline = (y, col, label) => { g.strokeStyle = col; g.beginPath(); g.moveTo(0, y); g.lineTo(1254, y); g.stroke(); g.fillStyle = col; g.fillText(label, 8, y - 6); };
    const box = (b, col, label) => { g.strokeStyle = col; g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); g.fillStyle = col; g.fillText(label, b.x1 + 8, b.y0 + 20); };
    hline(m.head.y0, '#0a7', `top of skull y ${m.head.y0}`);
    hline(578, '#c0f', 'bangs end above y 578');
    box(m.brows, '#e33', 'brows'); box(m.eyes, '#36f', 'eyes'); box(m.nose, '#f80', 'nose'); box(m.mouth, '#c06', 'mouth');
    if (m.chin) hline(m.chin, '#0a7', `chin y ${m.chin}`);
    g.fillStyle = 'rgba(0,160,120,0.9)';
    for (const y of ROWS) { const [l, r] = m.head.rows[y]; g.beginPath(); g.arc(l, y, 7, 0, 7); g.arc(r, y, 7, 0, 7); g.fill(); g.fillText(`${l} | ${r}`, r + 12, y + 8); }
    return c.toDataURL('image/png').split(',')[1];
  }, { b64: full.toString('base64'), m, ROWS });
  writeFileSync(path.join(OUT, `adult_face_${face}_guide.png`), Buffer.from(guide, 'base64'));
  console.log(face, JSON.stringify({ skullTop: m.head.y0, brows: [m.brows.y0, m.brows.y1], eyes: [m.eyes.y0, m.eyes.y1], nose: [m.nose.y0, m.nose.y1], mouth: [m.mouth.y0, m.mouth.y1], chin: m.chin, jaw: m.head.rows }));
}
writeFileSync(path.join(OUT, 'measurements.json'), JSON.stringify(out, null, 1) + '\n');
await browser.close();
