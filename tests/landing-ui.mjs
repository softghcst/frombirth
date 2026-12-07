// Browser check of the landing page: the Scrapbook (the default: a family album, starlight in dark mode), and three
// classic appearances (Afterglow, Midnight, Daydream) on one layout, chosen in
// Settings and kept, apart from the theme and the app icon; the official logo; real saved lives that continue the
// right life, with deleting kept behind a menu and a confirmation; Past Lives from the real graves; every button
// working; nothing scrolling sideways on narrow phones; and nothing stored changed by looking.
// Needs Playwright (preinstalled where the checks run). Run with: node tests/landing-ui.mjs   (SHOT=dir for screenshots)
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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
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
const toTitle = async (page) => {
  for (let i = 0; i < 30 && !(await page.locator('[data-random]').count()); i++) {
    // Only a notice in front of the title screen is dismissed: never a button on the title screen itself (a saved life's
    // card says "Continue", and clicking it would load that life and leave the title screen for good).
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('#modal-root button, #app button')].find((x) => !x.closest('.title-screen') && /continue|start|ok|got it|begin/i.test(x.innerText));
      b?.click();
    });
    await page.waitForTimeout(150);
  }
  // A busy machine (the whole suite at once, several browsers) can take a while to draw the title screen.
  await page.waitForSelector('[data-random]', { timeout: 60000 });
};
const look = (page) => page.evaluate(() => document.querySelector('.title-screen')?.dataset.landing);
// The Scrapbook, measured: every picture loaded, the artwork at its own proportions, the words inside their paper, the
// faces inside their cards, the stickers clear of the words and the buttons, and no decoration in the way of a tap.
const scrapbookLayout = (page) => page.evaluate(() => {
  const bad = [];
  const R = (e) => e.getBoundingClientRect();
  const inside = (a, b, slack = 1) => a.left >= b.left - slack && a.right <= b.right + slack && a.top >= b.top - slack && a.bottom <= b.bottom + slack;
  const hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  for (const i of document.querySelectorAll('.title-screen img')) if (!(i.complete && i.naturalWidth > 0)) bad.push(`picture not loaded: ${i.getAttribute('src')}`);
  for (const [sel, ratio] of [['[data-random]', 1200 / 222], ['[data-design]', 1200 / 210], ['.sb-hero', 1240 / 580], ['.sb-banner', 720 / 196]]) {
    const r = R(document.querySelector(sel)); if (Math.abs(r.width / r.height - ratio) > 0.03) bad.push(`${sel} is not at its artwork's proportions (${(r.width / r.height).toFixed(3)})`);
  }
  for (const l of document.querySelectorAll('.sb-art-btn .lp-label, .sb-banner > span, .sb-tagline')) {
    const box = l.closest('button, h2, header');
    if (!inside(R(l), R(box))) bad.push(`words outside their paper: ${l.textContent}`);
    if (l.scrollWidth > l.clientWidth + 1) bad.push(`words cut off: ${l.textContent}`);
  }
  for (const c of document.querySelectorAll('.sb-card')) {
    const cr = R(c);
    if (Math.abs(cr.width / cr.height - 1200 / 280) > 0.03) bad.push('a card is not at its artwork\'s proportions');
    if (!inside(R(c.querySelector('.lp-face')), cr)) bad.push('a face is outside its card');
    const parts = [...c.querySelectorAll('strong, .sb-line, .sb-continue, .lp-more')];
    for (const e of parts) if (!inside(R(e), cr)) bad.push(`outside its card: ${e.className || e.tagName}`);
    const st = c.querySelector('.sb-sticker');
    if (st) for (const e of parts) if (hit(R(st), R(e))) bad.push(`a sticker covers ${e.className || e.tagName}`);
  }
  for (const d of document.querySelectorAll('.sb-deco, .sb-binder, .sb-sticker')) {
    if (getComputedStyle(d).pointerEvents !== 'none') bad.push(`a decoration takes taps: ${d.className}`);
    if (d.getAttribute('aria-hidden') !== 'true') bad.push(`a decoration is read aloud: ${d.className}`);
  }
  return bad;
});
const stored = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const freshPage = async (o = {}) => {
  const page = await browser.newPage({ viewport: o.viewport ?? { width: 390, height: 844 }, deviceScaleFactor: o.shot ? 2 : 1, colorScheme: o.scheme ?? 'light' });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.evaluate(() => localStorage.clear());
  return page;
};

// 1. Each appearance, with a real saved life and a real grave; the same layout for all three.
const layouts = {};
for (const id of ['afterglow', 'midnight', 'daydream']) {
  const page = await freshPage({ shot: true, scheme: id === 'midnight' ? 'dark' : 'light' });
  await page.evaluate(async (l) => {
    localStorage.setItem('frombirth.landing', l);
    const { createLife } = await import('/js/engine/characterGen.js');
    const { saveGame } = await import('/js/save.js');
    // The same life for all three looks (a random name or city can wrap the card onto two lines, and move what is below it).
    const s = createLife({ countryId: 'kr', city: 'Seoul', firstName: 'Minji', lastName: 'Kim', gender: 'female' }); s.player.age = 7; saveGame(s);
  }, id);
  await page.reload();
  await toTitle(page);
  check(await look(page) === id, `${id}: the landing page is drawn as ${id}`);
  const hero = await page.evaluate(() => getComputedStyle(document.querySelector('.lp-hero'), '::before').backgroundImage);
  check(new RegExp(`hero_${id}\\.webp`).test(hero), `${id}: its own scenery is behind the logo`);
  const logo = await page.evaluate(() => { const i = document.querySelector('.lp-logo'); return { src: i.getAttribute('src'), alt: i.alt, ok: i.complete && i.naturalWidth > 0, w: i.getBoundingClientRect().width }; });
  check(/from_birth_logo/.test(logo.src) && logo.alt === 'From Birth' && logo.ok && logo.w >= 120 && logo.w <= 182, `${id}: the official logo, phone-sized (${logo.w})`);
  check(await page.locator('.lp-card [data-load]').count() === 1 && /Age 7/.test(await page.locator('.lp-card').first().innerText()), `${id}: the saved life is shown, with its age`);
  // Measured once the fonts and the logo are in: on a busy machine either can still be loading.
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = r; i.onerror = r; setTimeout(r, 3000); }))); });
  await page.waitForTimeout(100);
  layouts[id] = await page.evaluate(() => ['.lp-logo', '[data-random]', '[data-design]', '[data-world]', '[data-settings]', '#lp-lives', '#lp-past'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.height)]; }));
  check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${id}: nothing scrolls sideways`);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/landing-${id}.png` });
  check(!page.errors.length, `${id}: no page errors (${page.errors.join('; ')})`);
  await page.close();
}
check(JSON.stringify(layouts.afterglow) === JSON.stringify(layouts.midnight) && JSON.stringify(layouts.midnight) === JSON.stringify(layouts.daydream), `all three appearances share exactly the same layout (${JSON.stringify(layouts)})`);

// 2. Following the theme by default; the choice is kept, and is apart from the theme and the app icon.
{
  const page = await freshPage({ scheme: 'dark' });
  await page.reload(); await toTitle(page);
  check(await look(page) === 'scrapbook', 'by default, the landing page is the Scrapbook');
  await page.evaluate(() => localStorage.setItem('frombirth.landing', 'auto'));
  await page.reload(); await toTitle(page);
  check(await look(page) === 'midnight', 'Follow your theme: a dark device shows Midnight');
  await page.evaluate(async () => (await import('/js/theme.js')).setTheme('light'));
  await page.reload(); await toTitle(page);
  check(await look(page) === 'afterglow', 'and a light theme shows Afterglow');
  // Settings → Appearance → Landing Page: Daydream.
  await page.click('[data-settings]');
  await page.locator('#modal-root .choice-btn', { hasText: 'Appearance' }).click();
  await page.locator('#modal-root .choice-btn', { hasText: 'Landing Page' }).click();
  await page.waitForSelector('.lpk-grid');
  check(await page.locator('.lpk-opt[role="radio"]').count() === 6 && await page.locator('.lpk-opt[aria-checked="true"]').getAttribute('data-landing-opt') === 'auto', 'six choices, with the one picked checked');
  check(/default/i.test(await page.locator('[data-landing-opt="scrapbook"]').innerText()), 'the Scrapbook is marked as the default');
  check(/light mode/.test(await page.locator('[data-landing-opt="auto"]').innerText()) && /8pm/.test(await page.locator('[data-landing-opt="clock"]').innerText()), 'each says plainly what it follows');
  check(await page.evaluate(() => [...document.querySelectorAll('.lpk-thumb')].every((t) => /hero_|scrapbook\/header/.test(getComputedStyle(t).backgroundImage) || t.classList.contains('lpk-auto'))), 'each shows a picture of its scene');
  await page.locator('[data-landing-opt="daydream"]').click();
  check(await page.locator('.lpk-opt[aria-checked="true"]').getAttribute('data-landing-opt') === 'daydream', 'Daydream is chosen');
  await page.locator('[data-landing-opt="daydream"]').focus();
  await page.keyboard.press('ArrowLeft');
  check(await page.evaluate(() => localStorage.getItem('frombirth.landing')) === 'midnight', 'the arrow keys choose too');
  await page.keyboard.press('ArrowRight');
  const icon = await page.evaluate(() => localStorage.getItem('frombirth.appIcon'));
  const theme = await page.evaluate(() => localStorage.getItem('frombirth.theme'));
  await page.locator('#modal-root [data-done]').click();
  await page.reload(); await toTitle(page);
  check(await look(page) === 'daydream', 'the choice is kept after a reload');
  check(icon === null && theme === 'light', 'choosing a landing page leaves the app icon and the theme alone');
  await page.evaluate(async () => (await import('/js/theme.js')).setTheme('dark'));
  await page.evaluate(async () => (await import('/js/appIcon.js')).setAppIcon('midnight'));
  await page.reload(); await toTitle(page);
  check(await look(page) === 'daydream', 'changing the theme or the app icon leaves the landing page alone');
  check(!page.errors.length, `settings: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 2b. The scene keeps up: the device turning dark switches Follow your theme at once; Day and night goes by the clock.
{
  const page = await freshPage({ scheme: 'light' });
  await page.evaluate(() => localStorage.setItem('frombirth.landing', 'auto'));
  await page.reload(); await toTitle(page);
  check(await look(page) === 'afterglow', 'a light device shows Afterglow');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(200);
  check(await look(page) === 'midnight', 'when the device turns dark, the open landing page turns to Midnight');
  await page.close();
  for (const [hour, want] of [[8, 'afterglow'], [19, 'afterglow'], [20, 'midnight'], [7, 'midnight']]) {
    const p2 = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    await p2.clock.install({ time: new Date(2026, 5, 1, hour, 0, 0) });
    await p2.goto(`http://localhost:${port}/index.html`);
    await p2.evaluate(() => { localStorage.clear(); localStorage.setItem('frombirth.landing', 'clock'); });
    await p2.reload(); await toTitle(p2);
    check(await look(p2) === want, `Day and night at ${hour}:00 shows ${want} (${await look(p2)})`);
    await p2.close();
  }
}

// 3. The buttons, the lives, the graves, and nothing changed by looking (on the default Scrapbook).
{
  const page = await freshPage();
  await page.reload(); await toTitle(page);
  check(/Your next life is waiting/.test(await page.locator('#lp-lives').locator('..').innerText()) && /Your stories will live on here/.test(await page.locator('#lp-past').locator('..').innerText()), 'with nothing saved, the welcoming empty states show');
  check(await look(page) === 'scrapbook' && await page.locator('.lp-card').count() === 0 && await page.locator('[data-grave]').count() === 0, 'and no made-up lives or graves');
  // Two real lives and a real grave.
  const ids = await page.evaluate(async () => {
    const { createLife } = await import('/js/engine/characterGen.js');
    const { saveGame, addToGraveyard } = await import('/js/save.js');
    const a = createLife({ countryId: 'us' }); a.player.age = 31; saveGame(a);
    const b = createLife({ countryId: 'jp' }); b.player.age = 12; saveGame(b);
    addToGraveyard({ id: 'grave_t', fullName: 'Ada Old', gender: 'female', ageAtDeath: 88, birthYear: 1900, deathYear: 1988, causeOfDeath: 'old age', netWorth: 0, countryId: 'uk', city: 'London', epitaphIds: [], milestones: [], counters: {}, generation: 1,
      portrait: { gender: 'female', appearance: a.player.appearance, seed: 'ada' } });
    return { a: a.slotId, b: b.slotId, an: a.player.firstName, bn: b.player.firstName };
  });
  await page.reload(); await toTitle(page);
  const before = await stored(page);
  check(await page.locator('.lp-card [data-load]').count() === 2 && await page.locator('[data-grave]').count() === 1, 'two lives and one past life are listed');
  check(/Ada Old/.test(await page.locator('[data-grave]').innerText()) && /1900–1988/.test(await page.locator('[data-grave]').innerText()), 'the past life is the real record');
  check(await page.evaluate(() => !!document.querySelector('[data-grave] .lp-face svg')), 'with the face it had');
  // The menu: Back keeps everything; Delete asks, and Cancel keeps the save.
  await page.locator(`[data-more="${ids.b}"]`).click();
  check(/Delete this life/.test(await page.locator('#modal-root').innerText()), 'the menu offers deleting, apart from the card');
  await page.locator('#modal-root .choice-btn', { hasText: 'Delete this life' }).click();
  await page.waitForTimeout(150);
  await page.locator('#modal-root button', { hasText: /cancel|keep|no/i }).last().click();
  await page.waitForTimeout(150);
  check(await page.locator(`[data-load="${ids.b}"]`).count() === 1 && JSON.stringify(await stored(page)) === JSON.stringify(before), 'canceling a delete keeps the life, and nothing stored has changed');
  // Continue loads the right life.
  await page.locator(`[data-load="${ids.b}"]`).click();
  await page.waitForSelector('[data-year]');
  check(await page.evaluate(async () => (await import('/js/state.js')).store.state.slotId) === ids.b, 'Continue loads the life that was tapped');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('frombirth.session.playing'); }); await page.goto(`http://localhost:${port}/index.html`); await toTitle(page);
  // The other buttons open what they always opened.
  await page.click('[data-world]');
  check(await page.locator('#modal-root .scrim').count() >= 1, 'The World opens');
  await page.evaluate(() => document.querySelectorAll('#modal-root .scrim').forEach((s) => s.remove()));
  await page.click('[data-settings]');
  check(/Appearance/.test(await page.locator('#modal-root').innerText()), 'Settings opens');
  await page.evaluate(() => document.querySelectorAll('#modal-root .scrim').forEach((s) => s.remove()));
  await page.click('[data-design]');
  await page.waitForTimeout(300);
  check(!(await page.locator('[data-random]').count()), 'Design a Life opens the creator');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('frombirth.session.playing'); }); await page.goto(`http://localhost:${port}/index.html`); await toTitle(page);
  await page.evaluate(() => localStorage.setItem('frombirth.birthGlobe', 'off')); await page.click('[data-random]');
  await page.waitForSelector('[data-year]', { timeout: 8000 }).catch(() => {});
  check(await page.locator('[data-year]').count() > 0, 'Begin a Random Life starts a life');
  check(!page.errors.length, `lives: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 4. Narrow phones: nothing clipped or scrolling sideways.
for (const [width, landing] of [[320, null], [360, null], [375, null], [390, null], [430, null], [320, 'afterglow'], [430, 'daydream']]) {
  const page = await freshPage({ viewport: { width, height: 700 } });
  if (landing) await page.evaluate((l) => localStorage.setItem('frombirth.landing', l), landing);
  await page.evaluate(async () => { const { createLife } = await import('/js/engine/characterGen.js'); const { saveGame } = await import('/js/save.js'); const s = createLife(); s.player.firstName = 'Maximiliana-Josephine'; saveGame(s); });
  await page.reload(); await toTitle(page);
  check(await look(page) === (landing ?? 'scrapbook'), `${width}px: drawn as ${landing ?? 'the Scrapbook'}`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && [...document.querySelectorAll('.lp-btn, .lp-util, .lp-card')].every((e) => e.getBoundingClientRect().right <= window.innerWidth + 1)), `${width}px: nothing scrolls sideways or is clipped`);
  const h = await page.evaluate(() => document.querySelector('[data-random]').getBoundingClientRect().height);
  if (landing) check(h >= 56 && h <= 68, `${width}px (${landing}): the main button is a comfortable size (${h})`);
  else {
    // (The Scrapbook's button keeps its artwork's proportions, so it is a little shorter on the narrowest phones: still well over 44px.)
    check(h >= 48, `${width}px: the main button is a comfortable size (${h})`);
    const bad = await scrapbookLayout(page);
    check(!bad.length, `${width}px: the Scrapbook's artwork, words, faces and stickers are in place (${bad.join('; ')})`);
    const small = await page.evaluate(() => [...document.querySelectorAll('[data-world], [data-settings], .lp-card-main, .lp-more')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 40 || r.width < 40; }).length);
    check(!small, `${width}px: every button is big enough to tap (${small} too small)`);
  }
  await page.close();
}

// 5. The Scrapbook itself: real lives as memory cards, stickers that stay put, the sync note only when signed in, the
// same artwork in dark mode, the past lives and epitaphs, and a page that stays a page on a desktop.
{
  const page = await freshPage({ shot: true });
  // The cloud is never reached: a signed-in session is made up below, and nothing should go out for it.
  await page.route(/supabase\.co/, (r) => r.abort());
  await page.reload(); await toTitle(page);
  check(!(await page.locator('[data-sync-line]').count()) && !/@/.test(await page.locator('.title-screen').innerText()), 'signed out: no sync note, and no email anywhere');
  check(await page.evaluate(() => /scrapbook\/page\.webp/.test(getComputedStyle(document.querySelector('.sb-sheet')).backgroundImage) && document.querySelector('.sb-header-art').getAttribute('aria-hidden') === 'true'), 'the supplied paper and header, kept out of the reading order');
  // Design a Life's Polaroid: a new face each time the page is drawn, nobody saved, and the game's dice left as they were.
  const designFaces = [];
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(async () => (await import('/js/rng.js')).rng.state());
    await page.click('[data-settings]'); await page.locator('#modal-root [data-cancel]').last().click(); await page.waitForTimeout(200);
    const after = await page.evaluate(async () => ({ dice: (await import('/js/rng.js')).rng.state(), face: document.querySelector('.sb-design-photo svg')?.outerHTML ?? '', saves: localStorage.length }));
    check(after.dice === before, 'drawing the Design a Life face leaves the game\'s dice as they were');
    designFaces.push(after.face);
  }
  check(designFaces.every(Boolean) && new Set(designFaces).size > 1, 'Design a Life shows a new face each time the page is drawn');
  check(await page.locator('.lp-card').count() === 0, 'and that face is never saved as a life');
  const saved = await page.evaluate(async () => {
    const { createLife } = await import('/js/engine/characterGen.js');
    const { saveGame, addToGraveyard } = await import('/js/save.js');
    const out = [];
    for (const [i, c] of ['br', 'ng', 'fr'].entries()) { const l = createLife({ countryId: c }); l.slotId = `slot_sb_${i}`; l.player.age = 20 + i; saveGame(l); out.push({ id: l.slotId, name: `${l.player.firstName} ${l.player.lastName}`, age: l.player.age }); }
    addToGraveyard({ id: 'grave_sb', fullName: 'Rosa Lind', gender: 'female', ageAtDeath: 79, birthYear: 1910, deathYear: 1989, causeOfDeath: 'old age', netWorth: 0, countryId: 'se', city: 'Stockholm', epitaphIds: [], milestones: [], counters: {}, generation: 1,
      portrait: { gender: 'female', appearance: createLife({ countryId: 'se' }).player.appearance, seed: 'rosa' } });
    return out;
  });
  await page.reload(); await toTitle(page);
  const cards = await page.evaluate(() => [...document.querySelectorAll('#lp-lives ~ .sb-stack .sb-card')].map((c) => ({
    id: c.querySelector('[data-load]')?.dataset.load, text: c.innerText, face: !!c.querySelector('.sb-snap svg'), sticker: c.querySelector('[data-sticker]')?.dataset.sticker,
    more: c.querySelector('[data-more]')?.getAttribute('aria-label') ?? '', go: c.querySelector('.sb-continue')?.innerText.trim() })));
  check(cards.length === saved.length, `one memory card per saved life, and no others (${cards.length})`);
  for (const s of saved) {
    const c = cards.find((x) => x.id === s.id);
    check(c && c.text.includes(s.name) && c.text.includes(`Age ${s.age}`) && c.face && /Continue/.test(c.go), `${s.name}: the real name, age and face, with Continue`);
    check(c && c.more.length > 0, `${s.name}: a separate, labeled menu button`);
  }
  const want = await page.evaluate(async (ids) => { const A = await import('/js/ui/scrapbookArt.js'); return ids.map((id) => A.stickerFor(id).id); }, cards.map((c) => c.id));
  check(JSON.stringify(cards.map((c) => c.sticker)) === JSON.stringify(want), `each card's sticker comes from its own save (${cards.map((c) => c.sticker)} / ${want})`);
  await page.reload(); await toTitle(page);
  check(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#lp-lives ~ .sb-stack [data-sticker]')].map((x) => x.dataset.sticker))) === JSON.stringify(want), 'and the stickers stay the same after a reload');
  // The menu, from the scrapbook card: delete asks first, and then removes only that life.
  await page.locator(`[data-more="${saved[2].id}"]`).click();
  await page.locator('#modal-root .choice-btn', { hasText: 'Delete this life' }).click();
  await page.waitForTimeout(150);
  await page.locator('#modal-root button', { hasText: /^Delete$/ }).last().click();
  await page.waitForTimeout(200);
  check(await page.locator(`[data-load="${saved[2].id}"]`).count() === 0 && await page.locator('.sb-card [data-load]').count() === 2, 'deleting from the menu removes that life, and only that one');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/landing-scrapbook.png`, fullPage: true });
  // Past lives: the grave opens its obituary; the epitaphs open their collection.
  check(/Rosa Lind/.test(await page.locator('[data-grave]').innerText()), 'the past life is the real grave');
  await page.click('[data-epitaphs]');
  await page.waitForTimeout(200);
  check(await page.locator('#modal-root .scrim').count() >= 1, 'the epitaphs open');
  await page.evaluate(() => document.querySelectorAll('#modal-root .scrim').forEach((x) => x.remove()));
  await page.click('[data-grave]');
  await page.waitForTimeout(400);
  check(!(await page.locator('[data-random]').count()) && /Rosa Lind/.test(await page.locator('#app').innerText()), 'a past life opens its story');
  // Signed in: the note shows the real status line, with the account's own email.
  await page.evaluate(() => localStorage.setItem('frombirth.session', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() / 1000 + 3600, user: { id: 'u', email: 'reader@example.test' } })));
  await page.goto(`http://localhost:${port}/index.html`); await toTitle(page);
  const line = await page.evaluate(async () => { const { cloudLine } = await import('/js/ui/settings.js'); const el = document.querySelector('[data-sync-line]'); return { text: el?.innerText.trim(), want: cloudLine(), art: /cloud-sync/.test(el ? getComputedStyle(el).backgroundImage : '') }; });
  check(line.text && line.text === line.want && line.text.startsWith('reader@example.test') && line.art, `signed in: the supplied sync note shows this account's real status (${line.text})`);
  // Dark mode: the album is the same paper (its artwork is never darkened or filtered), so its plum writing stays readable.
  await page.evaluate(async () => (await import('/js/theme.js')).setTheme('dark'));
  await page.reload(); await toTitle(page);
  const dark = await page.evaluate(() => ({ ink: getComputedStyle(document.querySelector('.sb-card strong')).color,
    filtered: [...document.querySelectorAll('.sb-sheet, .sb-header-art, .sb-art-btn, .sb-card, .sb-banner')].filter((e) => !['none', ''].includes(getComputedStyle(e).filter) || +getComputedStyle(e).opacity < 1).length }));
  check(dark.ink === 'rgb(74, 26, 79)' && !dark.filtered, `dark mode: the same artwork, unfiltered, with plum writing (${dark.ink}, ${dark.filtered} filtered)`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'dark: nothing scrolls sideways');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/landing-scrapbook-dark.png` });
  check(!page.errors.length, `scrapbook: no page errors (${page.errors.join('; ')})`);
  await page.close();
}
{
  // A desktop: the album stays page-sized and centered, not stretched.
  const page = await freshPage({ viewport: { width: 1280, height: 900 } });
  await page.reload(); await toTitle(page);
  const r = await page.evaluate(() => { const b = document.querySelector('.title-screen').getBoundingClientRect(); return { w: b.width, l: b.left, r: window.innerWidth - b.right }; });
  check(r.w <= 600 && Math.abs(r.l - r.r) < 2, `desktop: the album is page-sized and centered (${JSON.stringify(r)})`);
  await page.close();
  // Offline before the fonts are kept, or on a slow connection: the stand-in fonts are wider, and still nothing spills out.
  for (const scheme of ['light', 'dark']) {
    const bare = await browser.newPage({ viewport: { width: 320, height: 640 }, colorScheme: scheme });
    await bare.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await bare.goto(`http://localhost:${port}/index.html`); await bare.evaluate(() => localStorage.clear()); await bare.reload(); await toTitle(bare);
    check(await bare.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('.lp-btn, .lp-util, .sb-tagline, .sb-card')].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)), `320px ${scheme}, without the web fonts: nothing scrolls sideways`);
    await bare.close();
  }
  // Reduced motion: the buttons do not move when pressed.
  const still = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await still.goto(`http://localhost:${port}/index.html`); await still.evaluate(() => localStorage.clear()); await still.reload(); await toTitle(still);
  const moving = await still.evaluate(() => [...document.querySelectorAll('.sb-art-btn')].map((t) => getComputedStyle(t).transitionDuration).filter((d) => d.split(',').some((x) => parseFloat(x) > 0.01)));
  check(!moving.length, `with reduced motion, the buttons do not move (${moving})`);
  await still.close();
}

await browser.close();
server.close();
if (problems.length) { console.log(`${problems.length} problem(s):\n${problems.map((x) => ` - ${x}`).join('\n')}`); process.exit(1); }
console.log('Every life starts here.');
