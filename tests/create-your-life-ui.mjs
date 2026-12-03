// Create Your Life in a browser: Appearance opens first; the Adult and Baby looks are edited on their own and both kept
// while switching between them and between the two tabs; the hair texture narrows the hairstyles without touching
// anything else; undo, redo, Reset Feature and Randomize; Life Info is kept across tab switches; Begin My Life makes one
// life, whose baby wears the baby look chosen; and the screen fits phones from 320px to desktop with the button clear of
// the content. Needs Playwright. Run with: node tests/create-your-life-ui.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  try { ({ chromium } = require(join(process.execPath, '../../lib/node_modules/playwright'))); } catch { console.log('Playwright is not available here: browser check skipped.'); process.exit(0); }
}
const root = new URL('..', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  const path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!path.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(path.endsWith('/') ? join(path, 'index.html') : path); res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;
const problems = [];
const check = (c, m) => { if (!c) problems.push(m); };
const browser = await chromium.launch();

async function open(viewport, colorScheme = 'light') {
  const page = await browser.newPage({ viewport, colorScheme });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('frombirth.birthGlobe', 'off'); });
  await page.reload();
  await page.click('[data-design]');
  await page.waitForSelector('[data-cyl-panel="look"] .cy-polaroid');
  return page;
}
const pressed = (page, sel) => page.locator(sel).getAttribute('aria-pressed');
const chosen = (page, key) => page.locator(`.cy-opt.on[data-key="${key}"]`).first().getAttribute('data-id');

// 1. The whole flow, on a phone.
{
  const page = await open({ width: 390, height: 844 });
  check(await page.locator('#cyl-tab-look').getAttribute('aria-selected') === 'true' && await page.locator('[data-cyl-panel="life"]').isHidden(), 'Appearance opens first');
  check(await pressed(page, '[data-mode="adult"]') === 'true', 'the Adult look is the one being edited');
  check(await page.locator('.cy-mode button').count() === 2 && !(await page.locator('.av-preview').count()), 'only Adult and Baby are offered (no Now, Child or At 72)');
  const features = await page.locator('.cy-feature').allInnerTexts();
  check(features.join('|') === 'Face|Hair|Outfits|Accessories|Details', `the five feature tabs (${features})`);
  check(await page.locator('.cy-feature.on').innerText() === 'Hair', 'Hair is open, as in the reference');
  check(await page.locator('.cy-tex').count() === 4 && (await page.locator('.cy-lengths .cy-chip').allInnerTexts()).join('|') === 'All|Short|Medium|Long|Updo', 'texture and length filters');

  // The adult: a hairstyle, an outfit.
  const textureNow = await page.locator('.cy-tex.on').getAttribute('data-texture');
  const adultHair = await page.locator('.cy-opt[data-key="hair"]:not(.on)').nth(2).getAttribute('data-id');
  await page.click(`.cy-opt[data-key="hair"][data-id="${adultHair}"]`);
  check(await chosen(page, 'hair') === adultHair, 'an adult hairstyle is chosen');
  await page.click('.cy-feature[data-feature="outfits"]');
  const adultOutfit = await page.locator('.cy-opt[data-key="outfit"]:not(.on)').first().getAttribute('data-id');
  await page.click(`.cy-opt[data-key="outfit"][data-id="${adultOutfit}"]`);
  // The baby: their own outfit and hair.
  await page.click('[data-mode="baby"]');
  check(await pressed(page, '[data-mode="baby"]') === 'true' && await page.locator('.cy-polaroid.baby.big').count() === 1, 'Baby mode shows the baby large');
  check(!(await page.locator('.cy-opt[data-key="outfit"]').count()) && await page.locator('.cy-opt[data-key="babyOutfit"]').count() > 0, 'in Baby mode only baby clothes are offered');
  const babyOutfit = await page.locator('.cy-opt[data-key="babyOutfit"]:not(.on)').first().getAttribute('data-id');
  await page.click(`.cy-opt[data-key="babyOutfit"][data-id="${babyOutfit}"]`);
  await page.click('.cy-feature[data-feature="hair"]');
  const babyHairs = await page.locator('.cy-opt[data-key="babyHair"]').evaluateAll((els) => els.map((e) => e.dataset.id));
  check(babyHairs.length && babyHairs.every((id) => id.includes(`_${textureNow}_`)), `baby hair is of the hair's texture (${babyHairs})`);
  check(!(await page.locator('.cy-opt[data-key="hair"]').count()), 'and no grown-up hairstyles in Baby mode');
  const babyHair = await page.locator('.cy-opt[data-key="babyHair"]:not(.on)').first().getAttribute('data-id');
  await page.click(`.cy-opt[data-key="babyHair"][data-id="${babyHair}"]`);
  await page.click('.cy-feature[data-feature="accessories"]');
  check(/no accessories/i.test(await page.locator('.cy-panel').innerText()), 'a baby wears no accessories');
  // Back and forth: both looks kept.
  await page.click('[data-mode="adult"]');
  await page.click('.cy-feature[data-feature="hair"]');
  check(await chosen(page, 'hair') === adultHair, 'the adult hairstyle is kept after editing the baby');
  await page.click('[data-pol="baby"]');
  check(await chosen(page, 'babyHair') === babyHair, 'the baby hair is kept after switching back');

  // Hair texture: the hairstyles follow it, nothing else changes, and nothing of another texture can be chosen.
  await page.click('[data-mode="adult"]');
  const before = await page.evaluate(() => [...document.querySelectorAll('.cy-opt.on')].map((e) => e.dataset.key + ':' + e.dataset.id).filter((x) => !/^(hair|babyHair):/.test(x)));
  const other = ['straight', 'wavy', 'curly', 'coily'].find((t) => t !== textureNow);
  await page.click(`.cy-tex[data-texture="${other}"]`);
  check(/Showing hairstyles for/i.test(await page.locator('.cy-hint').first().innerText()) && new RegExp(other, 'i').test(await page.locator('.cy-hint').first().innerText()), 'the texture line names the texture');
  const suits = await page.evaluate(async (t) => {
    const C = await import('/js/avatar/catalog.js');
    const ids = [...document.querySelectorAll('.cy-opt[data-key="hair"]')].map((e) => e.dataset.id).filter((id) => id !== 'bald');
    return { n: ids.length, bad: ids.filter((id) => !C.hairSuits(id, t)) };
  }, other);
  check(suits.n > 0 && !suits.bad.length, `every hairstyle offered suits ${other} hair (${suits.bad})`);
  const sel = await chosen(page, 'hair');
  check(sel === 'bald' || await page.evaluate(async ([id, t]) => (await import('/js/avatar/catalog.js')).hairSuits(id, t), [sel, other]), 'the hairstyle worn now suits the new texture');
  const after = await page.evaluate(() => [...document.querySelectorAll('.cy-opt.on')].map((e) => e.dataset.key + ':' + e.dataset.id).filter((x) => !/^(hair|babyHair):/.test(x)));
  check(JSON.stringify(before.filter((x) => !x.startsWith('hairTexture'))) === JSON.stringify(after.filter((x) => !x.startsWith('hairTexture'))), `the texture changes nothing else (${before} → ${after})`);
  // Lengths: Short shows only short styles.
  await page.click('.cy-lengths [data-length="short"]');
  const lens = await page.evaluate(async () => { const C = await import('/js/avatar/catalog.js'); return [...document.querySelectorAll('.cy-opt[data-key="hair"]')].map((e) => e.dataset.id).filter((id) => id !== 'bald').map((id) => C.part('hair', id)?.tags?.length); });
  check(lens.length && lens.every((l) => l === 'short'), `Short shows short styles (${[...new Set(lens)]})`);
  await page.click('.cy-lengths [data-length="all"]');

  // Undo and redo the texture; Reset Feature puts the hair back as it started.
  await page.click('[data-undo]');
  check(await page.locator('.cy-tex.on').getAttribute('data-texture') === textureNow && await chosen(page, 'hair') === adultHair, 'Undo takes the texture back, with the hairstyle');
  await page.click('[data-redo]');
  check(await page.locator('.cy-tex.on').getAttribute('data-texture') === other, 'Redo does it again');
  await page.click('[data-undo]');
  await page.click('[data-reset-feature]');
  check(await chosen(page, 'hair') !== adultHair, 'Reset Feature puts the hair back as it was');
  await page.click('[data-undo]');
  check(await chosen(page, 'hair') === adultHair, 'and that can be undone');
  // Randomize: undoable too.
  const onNow = () => page.evaluate(() => [...document.querySelectorAll('.cy-opt.on, .cy-tex.on')].map((e) => `${e.dataset.key ?? 'tex'}:${e.dataset.id ?? e.dataset.texture}`).join());
  const was = await onNow();
  await page.click('[data-look-random]');
  const rolled = await onNow();
  await page.click('[data-undo]');
  check(rolled !== was && await onNow() === was, `Randomize changes the look, and can be undone (${was} / ${rolled})`);

  // Life Info: filled in, kept across tab switches; the look too.
  await page.click('[data-cyl-tab="life"]');
  check(await page.locator('[data-cyl-panel="look"]').isHidden() && await page.locator('#cyl-tab-life').getAttribute('aria-selected') === 'true', 'Life Info is shown');
  for (const h of ['Identity', 'Where Your Story Begins', 'Your Beginning']) check(await page.locator('.cy-card-head', { hasText: h }).count() === 1, `Life Info has ${h}`);
  for (const id of ['f-first', 'f-last', 'f-sex', 'f-trans', 'f-orientation', 'f-country', 'f-roots', 'f-year', 'f-talent', 'f-background', 'f-origin', 'f-health']) check(await page.locator(`#${id}`).count() === 1, `the ${id.slice(2)} field is there`);
  check(await page.locator('[data-browse-world]').isVisible() && await page.locator('[data-dice="first"]').isVisible(), 'Explore the World and the name dice');
  await page.fill('#f-first', 'Robin'); await page.fill('#f-last', 'Okafor');
  await page.selectOption('#f-country', 'us'); await page.selectOption('#f-region', 'Oregon'); await page.selectOption('#f-city', 'Portland');
  await page.fill('#f-year', '2001');
  await page.selectOption('#f-talent', { index: 2 });
  await page.click('[data-cyl-tab="look"]');
  check(await chosen(page, 'hair') === adultHair, 'the look is kept after visiting Life Info');
  await page.click('[data-cyl-tab="life"]');
  check(await page.inputValue('#f-first') === 'Robin' && await page.inputValue('#f-city') === 'Portland' && await page.inputValue('#f-year') === '2001', 'Life Info is kept after visiting Appearance');
  // Keyboard: arrows move between the two tabs.
  await page.focus('#cyl-tab-life'); await page.keyboard.press('ArrowLeft');
  check(await page.evaluate(() => document.activeElement?.id) === 'cyl-tab-look' && await page.locator('[data-cyl-panel="life"]').isHidden(), 'arrow keys move between the tabs');
  await page.keyboard.press('ArrowRight');

  // Begin My Life, pressed twice: one life, whose baby wears the baby look.
  await page.evaluate(() => { const b = document.querySelector('.cyl-begin'); b.click(); b.click(); });
  await page.waitForSelector('[data-year]');
  const life = await page.evaluate(async () => {
    const { store } = await import('/js/state.js'); const p = store.state.player;
    const { listSlots } = await import('/js/save.js');
    return { first: p.firstName, last: p.lastName, year: p.birthYear, city: p.city, age: p.age, babyHair: p.appearance.style.babyHair, babyOutfit: p.appearance.style.babyOutfit, hair: p.appearance.style.hair, outfit: p.appearance.style.outfit,
      saves: listSlots().length, svg: document.querySelector('.dock svg, .avatar svg')?.outerHTML.length ?? 0 };
  });
  check(life.first === 'Robin' && life.last === 'Okafor' && life.year === 2001 && life.city === 'Portland', `the life is the one designed (${JSON.stringify(life)})`);
  check(life.babyHair === babyHair && life.babyOutfit === babyOutfit, `the baby wears the baby look chosen (${life.babyHair}, ${life.babyOutfit})`);
  check(life.hair === adultHair && life.outfit === adultOutfit, `and grows into the adult look (${life.hair}, ${life.outfit})`);
  check(life.saves == null || life.saves === 1, `one life, not two (${life.saves})`);
  check(!page.errors.length, `flow: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 2. A look left alone is inherited from the parents, as before; Back returns to the title.
{
  const page = await open({ width: 375, height: 812 });
  check(/take after your parents/i.test(await page.locator('[data-look-note]').innerText()), 'an untouched look says it will be inherited');
  await page.click('[data-cyl-tab="life"]');
  await page.click('form [type="submit"]');
  await page.waitForSelector('[data-year]');
  check(await page.evaluate(async () => !!(await import('/js/state.js')).store.state.player.appearance?.inherited), 'a life with an untouched look still has a face');
  check(!page.errors.length, `inherit: no page errors (${page.errors.join('; ')})`);
  await page.close();
  const back = await open({ width: 375, height: 812 });
  await back.click('[data-cancel]');
  await back.waitForSelector('[data-design]');
  check(true, 'Back returns to the title');
  await back.close();
}

// 3. Every size, light and dark: nothing runs off the side, nothing is clipped, and at the end of the page the button sits
// below the last thing on it.
for (const [w, h] of [[320, 640], [375, 812], [390, 844], [430, 932], [1280, 900]]) {
  for (const scheme of ['light', 'dark']) {
    if (scheme === 'dark' && w !== 390 && w !== 1280) continue;
    const page = await open({ width: w, height: h }, scheme);
    for (const tab of ['look', 'life']) {
      await page.click(`[data-cyl-tab="${tab}"]`);
      if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/cyl-${tab}-${w}-${scheme}.png` });
      const fit = await page.evaluate((t) => {
        const panel = document.querySelector(`[data-cyl-panel="${t}"]`);
        const over = [...panel.querySelectorAll('button, select, input, .cy-card, .cy-polaroid')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.id);
        const scroller = document.querySelector('.cyl'); scroller.scrollTop = scroller.scrollHeight;
        return { over, wide: document.documentElement.scrollWidth > innerWidth + 1 };
      }, tab);
      await page.waitForTimeout(80);
      const clear = await page.evaluate((t) => {
        const panel = document.querySelector(`[data-cyl-panel="${t}"]`);
        const last = [...panel.querySelectorAll('button, select, input, p')].filter((e) => e.offsetParent).at(-1).getBoundingClientRect();
        const foot = document.querySelector('.cyl-begin').getBoundingClientRect();
        return { ok: last.bottom <= foot.top + 1 && foot.bottom <= innerHeight + 1, last: last.bottom, foot: foot.top };
      }, tab);
      check(!fit.wide && !fit.over.length, `${w}px ${scheme} ${tab}: nothing runs off the side (${fit.over.slice(0, 3)})`);
      check(clear.ok, `${w}px ${scheme} ${tab}: Begin My Life sits clear of the content (${JSON.stringify(clear)})`);
    }
    await page.waitForTimeout(350); // the tab's color eases in
    const contrast = await page.evaluate(() => {
      const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const b = document.querySelector('.cyl-begin'); const cs = getComputedStyle(b);
      const tab = document.querySelector('.cyl-tabs .on'); const ts = getComputedStyle(tab);
      return [ratio(rgb(cs.color), rgb(cs.backgroundColor)), ratio(rgb(ts.color), rgb(ts.backgroundColor))];
    });
    check(contrast.every((r) => r >= 4.5), `${w}px ${scheme}: the button and the selected tab are readable (${contrast.map((r) => r.toFixed(1))})`);
    check(!page.errors.length, `${w}px ${scheme}: no page errors (${page.errors.join('; ')})`);
    await page.close();
  }
}

await browser.close();
server.close();
if (problems.length) { console.log(`PROBLEMS:\n${problems.map((p) => ` - ${p}`).join('\n')}`); process.exit(1); }
console.log('Create Your Life works: both looks kept, texture-led hairstyles, undo and redo, one life begun, at every size.');
