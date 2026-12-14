// Writes the grown-up women's eyes as pictures to edit by hand: assets/eyes_png/edit/<shape>.png (2048 wide,
// transparent), zoomed in on the eyes, each part of the eye in one flat colour of its own (EDIT_COLOURS). An edited
// picture goes back into the game eye with scripts/eye_edit_trace.py, which reads each colour back as that part.
// The pale crease above the eye is not drawn (it is kept from the eye as it is), nor the lashes (their own layer).
//
//     node scripts/eye_edit.mjs [eyes_woman_01_round ...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PART_BY_ID } from '../js/avatarManifest.js';

export const EDIT_COLOURS = { white: '#ffffff', iris: '#9a6a42', shade: '#5c3a22', ink: '#23140f', shine: '#ffe9c8' };
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = new URL('../', import.meta.url);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PART_BY_ID).filter((id) => /^eyes_woman_/.test(id));
const W = 2048, PAD = 12;
const recolour = (art) => art
  .replace(/<path[^>]*var\(--skin-color[^>]*\/>/g, '')
  .replace(/style="fill:var\(--eye-white[^"]*"/g, `fill="${EDIT_COLOURS.white}"`)
  .replace(/style="fill:color-mix\(in srgb,var\(--eye-color[^"]*"/g, `fill="${EDIT_COLOURS.shade}"`)
  .replace(/style="fill:var\(--eye-color[^"]*"/g, `fill="${EDIT_COLOURS.iris}"`)
  .replace(/style="fill:#f5e3ce"/g, `fill="${EDIT_COLOURS.shine}"`)
  .replace(/style="fill:#2[0-9a-f]{5};stroke[^"]*"/g, `fill="${EDIT_COLOURS.ink}"`);
mkdirSync(new URL('assets/eyes_png/edit/', root), { recursive: true });
const frames = {};
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: W, height: W } });
for (const id of ids) {
  const art = recolour(readFileSync(new URL(`assets/${PART_BY_ID[id].file}`, root), 'utf8').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, ''));
  if (/style="/.test(art)) throw new Error(`${id}: a part with a colour this script does not know`);
  await pg.setContent(`<body style="margin:0"><svg id="s" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${art}</svg></body>`);
  const bb = await pg.evaluate(() => { const r = document.querySelector('#s > g').getBBox(); return [r.x, r.y, r.width, r.height]; });
  const vb = [bb[0] - PAD, bb[1] - PAD, bb[2] + 2 * PAD, bb[3] + 2 * PAD]; const H = Math.round(W * vb[3] / vb[2]);
  await pg.setViewportSize({ width: W, height: H });
  await pg.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${W}" height="${H}">${art}</svg></body>`);
  const name = id.replace(/^eyes_woman_/, '');
  await pg.locator('svg').screenshot({ path: new URL(`assets/eyes_png/edit/${name}.png`, root).pathname, omitBackground: true });
  frames[name] = { id, viewBox: vb, width: W, height: H };
  console.log('wrote', `assets/eyes_png/edit/${name}.png`, `${W}x${H}`);
}
await b.close();
writeFileSync(new URL('assets/eyes_png/edit/frames.json', root), JSON.stringify({ colours: EDIT_COLOURS, eyes: frames }, null, 1) + '\n');
