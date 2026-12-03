// Browser check of My Health → Skin & Dermatology at phone and desktop widths: a teenager with breakouts sees their
// own portrait with the spots on it (the same spots after closing and reopening), talks to a doctor (a real visit),
// starts a prescription treatment from the options, sees it in the plan, and it is kept on reload; nothing scrolls
// sideways; small portraits elsewhere still draw. Needs Playwright. Run with: node tests/skin-ui.mjs
// Set SHOT=/some/dir for screenshots.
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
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
for (const [label, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 900 }]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.evaluate(() => localStorage.setItem('frombirth.birthGlobe', 'off')); await page.click('[data-random]');
  await page.waitForSelector('[data-year]');
  await page.evaluate(() => document.querySelectorAll('#modal-root .scrim').forEach((s) => s.remove()));
  // A sixteen-year-old in the US in 2024, with moderate breakouts nobody has looked at yet.
  await page.evaluate(async () => {
    const { store } = await import('/js/state.js');
    const K = await import('/js/engine/health/skin.js');
    const p = store.state.player;
    store.state.year = 2024; store.state.month = 0;
    p.countryId = 'us'; p.city = (await import('/js/data/countries.js')).COUNTRIES.us.cities[0];
    p.age = 16; p.birthYear = 2008; p.legal.incarceration = null; p.finance.cash = 5000; p.flags.livesWithParents = false;
    const s = K.skinOf(p);
    K.processThrough(K.absNow() - 1, p);
    s.conds = [{ id: 'skin_acne_ui', kind: 'acne', status: 'active', onsetAbs: K.absNow() - 8, onsetAge: 15, level: 48, severity: 2, episode: 1, flareUntil: null,
      quietMonths: 0, calmMonths: 0, marks: { pih: 0.5, pie: 1 }, scars: 0, scarsSoftened: false, vessels: 0, dx: null, lastVisit: null, told: {}, events: [{ abs: K.absNow() - 8, kind: 'onset', text: 'Breakouts began, at 15.' }] }];
    const { openHealth } = await import('/js/ui/health/hub.js');
    window.__api = { changed() {}, rerender() {} };
    openHealth(window.__api, { section: 'skin' });
  });
  const modal = '#modal-root .scrim:last-child .modal';
  await page.waitForSelector(`${modal} [data-skin-face]`);
  await page.waitForTimeout(200);
  const overflow = () => page.evaluate(() => { const m = [...document.querySelectorAll('#modal-root .modal')].pop(); return m.scrollWidth > m.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth; });
  const text = () => page.evaluate(() => [...document.querySelectorAll('#modal-root .modal')].pop().innerText);
  const spots = () => page.evaluate(() => { const g = document.querySelector('#modal-root [data-skin-face] .pw-skin'); return g ? g.innerHTML.replace(/pw-face-\d+/g, '') : ''; });
  const t0 = await text();
  check(/Skin & Dermatology/i.test(t0) && /Breakouts/.test(t0) && !/acne vulgaris/i.test(t0), `${label}: the section shows breakouts, not yet named (${t0.slice(0, 120)})`);
  const s0 = await spots();
  check(/data-skin="(papule|pustule|comedo)"/.test(s0), `${label}: the portrait shows the spots`);
  check(!(await overflow()), `${label}: the section does not scroll sideways`);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/skin-${label}-1.png` });
  // Close and open again: the same spots.
  await page.evaluate(async () => { document.querySelectorAll('#modal-root .scrim').forEach((s) => s.remove()); const { openHealth } = await import('/js/ui/health/hub.js'); openHealth(window.__api, { section: 'skin' }); });
  await page.waitForSelector(`${modal} [data-skin-face]`);
  check((await spots()) === s0, `${label}: reopened, the same spots in the same places`);
  // Discuss a skin concern: a real visit; the clinician names it.
  await page.click(`${modal} [data-act="skinConsult"][data-arg="primary"]`);
  await page.waitForTimeout(200);
  const msg = await text();
  check(/acne/i.test(msg) && /not about washing/i.test(msg), `${label}: the doctor names it, kindly (${msg.slice(0, 140)})`);
  await page.locator('#modal-root .scrim:last-child .btn').first().click();
  await page.waitForTimeout(150);
  // Ask about treatment: the options, with the ones that need a dermatologist greyed out; start a prescription topical.
  await page.click(`${modal} [data-act="skinTreat"]`);
  await page.waitForSelector('#modal-root .scrim:last-child .choice-btn');
  const options = await page.locator('#modal-root .scrim:last-child .choice-btn').evaluateAll((els) => els.map((e) => ({ t: e.innerText, off: e.disabled })));
  check(options.some((o) => /Isotretinoin/.test(o.t) && o.off) && options.some((o) => /combination gel/i.test(o.t) && !o.off), `${label}: options with eligibility (${options.map((o) => `${o.t.split('\n')[0]}${o.off ? ' [off]' : ''}`).join(' | ')})`);
  check(!(await overflow()), `${label}: the options do not scroll sideways`);
  await page.locator('#modal-root .scrim:last-child .choice-btn:not([disabled])', { hasText: /combination gel/i }).first().click();
  await page.waitForTimeout(150);
  await page.locator('#modal-root .scrim:last-child .btn').first().click();
  await page.waitForTimeout(150);
  const t1 = await text();
  check(/Treatment plan/i.test(t1) && /combination gel/i.test(t1) && /Early days/i.test(t1) && /Acne vulgaris/i.test(t1), `${label}: the plan shows the treatment, early days, and the diagnosis`);
  check(/Timeline/i.test(t1) && /Started a prescription combination gel/i.test(t1), `${label}: the timeline has it`);
  check(!(await overflow()), `${label}: after starting, nothing scrolls sideways`);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/skin-${label}-2.png`, fullPage: true });
  const saved = await page.evaluate(async () => {
    const { store } = await import('/js/state.js');
    const { saveGame, loadGame } = await import('/js/save.js');
    saveGame(store.state);
    const back = loadGame(store.state.slotId);
    const sk = back.player.health.skin;
    return { conds: sk.conds.length, tx: sk.treatments.map((t) => `${t.treatmentId}:${t.status}`), visits: back.player.health.appointments.filter((a) => a.kind === 'skin').length };
  });
  check(saved.conds === 1 && saved.tx.join() === 'topical_combo:active' && saved.visits === 1, `${label}: saved and reloaded: one condition, one treatment, one visit (${JSON.stringify(saved)})`);
  // Small portraits elsewhere (the top bar) still draw, with the spots.
  const small = await page.evaluate(async () => {
    const { avatarSvg, dressOfPlayer } = await import('/js/ui/avatar.js');
    const { store } = await import('/js/state.js');
    const p = store.state.player;
    const d = document.createElement('div'); d.style.width = '40px'; d.innerHTML = avatarSvg({ age: p.age, gender: p.gender, appearance: p.appearance, seed: p.id, size: 40, ...dressOfPlayer(p) });
    document.body.append(d);
    const r = d.querySelector('svg').getBoundingClientRect();
    return { w: r.width, skin: !!d.querySelector('.pw-skin') };
  });
  check(small.w === 40 && small.skin, `${label}: a 40px thumbnail still draws, with the overlay`);
  check(!errors.length, `${label}: no page errors (${errors.join('; ')})`);
  await page.close();
}
await browser.close();
server.close();
if (problems.length) { console.log(`${problems.length} problem(s):`); for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
console.log('Skin & Dermatology screens check out at phone and desktop widths.');
