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
// The Scrapbook, measured: every picture loaded and at its own proportions (never stretched), the page whole, every
// piece on the page, the faces inside their Polaroids, the words inside their cards, and no decoration in the way of a tap.
const scrapbookLayout = (page) => page.evaluate(async () => {
  // (Measured once the pictures are in: on a busy machine some can still be loading.)
  await Promise.all([...document.querySelectorAll('.title-screen img')].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = r; i.onerror = r; setTimeout(r, 5000); })));
  const bad = [];
  const R = (e) => e.getBoundingClientRect();
  const inside = (a, b, slack = 1) => a.left >= b.left - slack && a.right <= b.right + slack && a.top >= b.top - slack && a.bottom <= b.bottom + slack;
  const hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  for (const i of document.querySelectorAll('.title-screen img')) {
    if (!(i.complete && i.naturalWidth > 0)) { bad.push(`picture not loaded: ${i.getAttribute('src')}`); continue; }
    const r = R(i); if (Math.abs(r.width / r.height - i.naturalWidth / i.naturalHeight) > 0.02 * (i.naturalWidth / i.naturalHeight)) bad.push(`picture stretched: ${i.getAttribute('src')}`);
  }
  const sheet = R(document.querySelector('.sb-sheet'));
  if (Math.abs(sheet.width / sheet.height - 852 / 1846) > 0.002) bad.push(`the page is not at its own proportions (${(sheet.width / sheet.height).toFixed(4)})`);
  for (const e of document.querySelectorAll('.sb-piece')) if (!inside(R(e), sheet)) bad.push(`off the page: ${e.className}`);
  // The two big buttons: the same visible width, lined up on both sides.
  const [a, b] = ['[data-random]', '[data-design]'].map((q) => R(document.querySelector(q)));
  if (Math.abs(a.left - b.left) > 1 || Math.abs(a.right - b.right) > 1) bad.push('the two big buttons are not lined up');
  const [w, g] = ['[data-world]', '[data-settings]'].map((q) => R(document.querySelector(q)));
  if (Math.abs(w.height - g.height) > 1 || Math.abs(w.top - g.top) > 1 || g.left - w.right < 2) bad.push('The World and Settings are not a matched pair');
  const cards = [...document.querySelectorAll('.sb-lives .sb-card')];
  cards.forEach((c, i) => {
    const cr = R(c);
    if (i && (Math.abs(cr.left - R(cards[0]).left) > 1 || Math.abs(cr.width - R(cards[0]).width) > 1)) bad.push('the cards are not the same width');
    if (i && (cr.top - R(cards[i - 1]).bottom < 4 || cr.top - R(cards[i - 1]).bottom > Math.max(8.2, cr.height * .1))) bad.push(`the cards are not one tight stack (${(cr.top - R(cards[i - 1]).bottom).toFixed(1)}px between cream edges; 6 to 8 at 390px)`);
    if (!inside(R(c.querySelector('.lp-face')), cr)) bad.push('a face is outside its card');
    const snap = c.querySelector('.sb-snap svg'); if (snap && !inside(R(snap), cr, 3)) bad.push('a portrait spills out of its card');
    const parts = [...c.querySelectorAll('strong, .sb-line, .sb-continue, .lp-more')];
    for (const e of parts) if (!inside(R(e), cr)) bad.push(`outside its card: ${e.className || e.tagName}`);
    if (hit(R(c.querySelector('.sb-continue')), R(c.querySelector('.lp-more')))) bad.push('Continue covers the menu');
    for (const t of c.querySelectorAll('strong, .sb-line')) if (hit(R(t), R(c.querySelector('.sb-continue'))) || hit(R(t), R(c.querySelector('.lp-face')))) bad.push(`words under a picture: ${t.textContent}`);
    for (const st of c.querySelectorAll('.sb-deco:not(.sb-doodle)')) for (const e of c.querySelectorAll('strong, .sb-line, .lp-more')) if (hit(R(st), R(e))) bad.push(`a sticker covers ${e.className || e.tagName}`);
  });
  for (const d of document.querySelectorAll('.sb-deco, .sb-art')) {
    if (getComputedStyle(d).pointerEvents !== 'none') bad.push(`a picture takes taps: ${d.className}`);
    if (d.getAttribute('aria-hidden') !== 'true') bad.push(`a decoration is read aloud: ${d.className}`);
  }
  // The pictures carry the words; each control still says them.
  for (const [q, name] of [['[data-random]', 'Begin a Random Life'], ['[data-design]', 'Design a Life'], ['[data-world]', 'The World'], ['[data-settings]', 'Settings'], ['#lp-lives', 'Your Lives']]) {
    if (document.querySelector(q).textContent.trim() !== name) bad.push(`${q} is not named "${name}"`);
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
  check(await page.evaluate(() => [...document.querySelectorAll('.lpk-thumb')].every((t) => /hero_|scrapbook\/page/.test(getComputedStyle(t).backgroundImage) || t.classList.contains('lpk-auto'))), 'each shows a picture of its scene');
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
  await page.click('[data-album="past"]'); await page.waitForTimeout(200);
  check(/Your next life is waiting/.test(await page.locator('#lp-lives').locator('..').innerText()) && /Your stories will live on here/.test(await page.locator('#modal-root .sb-album').innerText()), 'with nothing saved, the welcoming empty states show');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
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
  await page.click('[data-album="past"]'); await page.waitForTimeout(200);
  check(await page.locator('.lp-card [data-load]').count() === 2 && await page.locator('[data-grave]').count() === 1, 'two lives and one past life are listed');
  check(/Ada Old/.test(await page.locator('[data-grave]').innerText()) && /1900–1988/.test(await page.locator('[data-grave]').innerText()), 'the past life is the real record');
  check(await page.evaluate(() => !!document.querySelector('[data-grave] .lp-face svg')), 'with the face it had');
  await page.locator('#modal-root [data-close]').click(); await page.waitForTimeout(200);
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
    // (The Scrapbook is one page, scaled whole to the phone's width, so everything on it is a little smaller on the narrowest phones.)
    check(h >= 48, `${width}px: the main button is a comfortable size (${h})`);
    const bad = await scrapbookLayout(page);
    check(!bad.length, `${width}px: the Scrapbook's artwork, words, faces and stickers are in place (${bad.join('; ')})`);
    const small = await page.evaluate(() => [...document.querySelectorAll('[data-world], [data-settings], .lp-card-main, .lp-more')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 28 || r.width < 28; }).length);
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
  const out = (await page.locator('[data-sync-line]').innerText()).trim();
  check(['Sign in to save your progress', 'Progress saved on this device'].includes(out) && !/@|synced/i.test(await page.locator('.title-screen').innerText()), `signed out: the note offers to sign in, and claims no sync (${out})`);
  if (out === 'Sign in to save your progress') {
    await page.click('[data-sync-line]'); await page.waitForTimeout(200);
    check(await page.locator('#modal-root input[type="email"]').count() === 1, 'signed out: tapping the note opens the sign-in form');
    await page.locator('#modal-root [data-cancel]').last().click(); await page.waitForTimeout(200);
  }
  check(await page.evaluate(() => /scrapbook\/page\.webp/.test(getComputedStyle(document.querySelector('.sb-sheet')).backgroundImage) && !document.querySelector('.sb-header-art, .sb-binder, .sb-torn, .sb-leaves, .sb-crayons')), 'one complete page picture, with no separate header, binding or decorations over it');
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
  const cards = await page.evaluate(() => [...document.querySelectorAll('.sb-lives .sb-card')].map((c) => ({
    id: c.querySelector('[data-load]')?.dataset.load, text: c.innerText, face: !!c.querySelector('.sb-snap svg'), paper: c.dataset.paper,
    more: c.querySelector('[data-more]')?.getAttribute('aria-label') ?? '', go: `${c.querySelector('[data-load]')?.getAttribute('aria-label')} ${c.querySelector('.sb-continue img')?.getAttribute('src')}` })));
  check(cards.length === saved.length, `one memory card per saved life, and no others (${cards.length})`);
  for (const s of saved) {
    const c = cards.find((x) => x.id === s.id);
    check(c && c.text.includes(s.name) && c.text.includes(`Age ${s.age}`) && c.face && /^Continue .*button-continue/.test(c.go), `${s.name}: the real name, age and face, with Continue`);
    check(c && c.more.length > 0, `${s.name}: a separate, labeled menu button`);
  }
  check(cards.map((c) => c.paper).join() === 'top,middle,bottom', `the cards are on the page's three papers, in order (${cards.map((c) => c.paper)})`);
  check(!(await page.locator('[data-album="lives"]').count()), 'three lives: no More Lives button');
  check(!(await scrapbookLayout(page)).length, `three lives: everything in place (${(await scrapbookLayout(page)).join('; ')})`);
  // The menu, from the scrapbook card: delete asks first, and then removes only that life.
  await page.locator(`[data-more="${saved[2].id}"]`).click();
  await page.locator('#modal-root .choice-btn', { hasText: 'Delete this life' }).click();
  await page.waitForTimeout(150);
  await page.locator('#modal-root button', { hasText: /^Delete$/ }).last().click();
  await page.waitForTimeout(200);
  check(await page.locator(`[data-load="${saved[2].id}"]`).count() === 0 && await page.locator('.sb-card [data-load]').count() === 2, 'deleting from the menu removes that life, and only that one');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/landing-scrapbook.png`, fullPage: true });
  // Past lives: the grave opens its obituary; the epitaphs open their collection.
  await page.click('[data-album="past"]'); await page.waitForTimeout(200);
  check(/Past Lives/.test(await page.locator('#modal-root .sb-album').innerText()) && /Rosa Lind/.test(await page.locator('[data-grave]').innerText()), 'Past Lives opens the album, with the real grave');
  await page.click('[data-epitaphs]');
  await page.waitForTimeout(200);
  check(await page.locator('#modal-root .scrim').count() >= 2, 'the epitaphs open');
  await page.evaluate(() => document.querySelector('#modal-root .scrim:last-child').remove());
  await page.click('[data-grave]');
  await page.waitForTimeout(400);
  check(!(await page.locator('[data-random]').count()) && /Rosa Lind/.test(await page.locator('#app').innerText()), 'a past life opens its story');
  // More Lives: the page shows three; the rest are in the album, with the same faces, details and buttons.
  await page.goto(`http://localhost:${port}/index.html`); await toTitle(page);
  const extra = await page.evaluate(async () => {
    const { createLife } = await import('/js/engine/characterGen.js');
    const { saveGame, listSlots } = await import('/js/save.js');
    for (const [i, c] of ['jp', 'in', 'mx'].entries()) { const l = createLife({ countryId: c }); l.slotId = `slot_more_${i}`; l.player.age = 30 + i; saveGame(l); }
    return listSlots().map((x) => ({ id: x.slotId, name: x.name }));
  });
  await page.reload(); await toTitle(page);
  check(extra.length === 5 && await page.locator('.sb-lives .sb-card').count() === 3, `five lives: three on the page (${extra.length})`);
  check(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.sb-lives [data-load]')].map((x) => x.dataset.load))) === JSON.stringify(extra.slice(0, 3).map((x) => x.id)), 'the first three, in the saves\' own order');
  check(!(await scrapbookLayout(page)).length, `five lives: everything in place (${(await scrapbookLayout(page)).join('; ')})`);
  const before = await stored(page);
  await page.locator('[data-album="lives"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const album = await page.evaluate(() => { const m = document.querySelector('#modal-root .sb-album'); return m && { role: m.getAttribute('role'), modal: m.getAttribute('aria-modal'), name: document.getElementById(m.getAttribute('aria-labelledby'))?.textContent.trim(),
    ids: [...m.querySelectorAll('[data-load]')].map((x) => x.dataset.load), text: m.innerText, faces: m.querySelectorAll('.sb-snap svg').length, menus: m.querySelectorAll('[data-more]').length,
    scrolls: getComputedStyle(m).overflowY, focus: m.contains(document.activeElement), close: !!m.querySelector('[data-close][aria-label="Close"]') }; });
  check(album && album.role === 'dialog' && album.modal === 'true' && album.name === 'Your Lives' && album.close && album.focus, `More Lives opens a named dialog with a Close button, and takes the focus (${JSON.stringify(album && { n: album.name, f: album.focus })})`);
  check(album && JSON.stringify(album.ids) === JSON.stringify(extra.slice(3).map((x) => x.id)) && extra.slice(3).every((x) => album.text.includes(x.name)) && album.faces === 2 && album.menus === 2 && /auto|scroll/.test(album.scrolls), 'the album lists the remaining lives, each with its face, details and menu, in a list that scrolls');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  check(!(await page.locator('#modal-root .scrim').count()) && await page.evaluate(() => document.activeElement?.dataset.album === 'lives'), 'Escape closes the album and puts the focus back on More Lives');
  check(JSON.stringify(await stored(page)) === JSON.stringify(before), 'opening the album changes no save');
  await page.click('[data-album="lives"]'); await page.waitForTimeout(200);
  await page.locator('#modal-root [data-close]').click(); await page.waitForTimeout(200);
  check(!(await page.locator('#modal-root .scrim').count()), 'Close closes the album');
  await page.click('[data-album="lives"]'); await page.waitForTimeout(200);
  await page.locator(`#modal-root [data-load="${extra[4].id}"]`).click(); await page.waitForTimeout(500);
  check(await page.evaluate(async () => (await import('/js/state.js')).store.state.slotId) === extra[4].id && !(await page.locator('#modal-root .sb-album').count()), 'Continue in the album loads that life');
  // Signed in: the note shows the real status line, with the account's own email.
  await page.evaluate(() => { sessionStorage.clear(); localStorage.removeItem('frombirth.session.playing'); });
  await page.evaluate(() => localStorage.setItem('frombirth.session', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() / 1000 + 3600, user: { id: 'u', email: 'reader@example.test' } })));
  await page.goto(`http://localhost:${port}/index.html`); await toTitle(page);
  const line = await page.evaluate(async () => { const { cloudBanner } = await import('/js/ui/settings.js'); const cloud = await import('/js/sync/cloud.js'); const el = document.querySelector('[data-sync-line]');
    const s = cloud.status(); const say = (o) => cloudBanner({ ...s, busy: false, error: '', pending: false, ...o }).text;
    return { text: el?.innerText.trim(), title: el?.title, want: cloudBanner().text, art: !!el?.querySelector('img.sb-art[src*="cloud-sync"]'), fits: el.querySelector('span').getBoundingClientRect().right <= el.getBoundingClientRect().right,
      states: [say({ syncedAt: Date.now() }), say({ busy: true }), say({ error: 'x' }), say({ signedIn: false }), say({ syncedAt: 0 })] }; });
  check(line.text && line.text === line.want && line.title === line.text && line.art && line.fits, `signed in: the supplied note shows this account's real state, in full for a screen reader (${line.text})`);
  check(JSON.stringify(line.states) === JSON.stringify(['reader@example.test · Synced just now', 'Saving your progress…', 'Sync paused · Tap to retry', 'Sign in to save your progress', 'reader@example.test · Not synced yet']), `the note's words for each state (${line.states.join(' | ')})`);
  check(!/Synced/.test(line.text) || await page.evaluate(async () => (await import('/js/sync/cloud.js')).status().syncedAt > 0), 'the note never says "synced" without a sync that worked');
  // Dark mode: the album is the same paper (its artwork is never darkened or filtered), so its plum writing stays readable.
  await page.evaluate(async () => (await import('/js/theme.js')).setTheme('dark'));
  await page.reload(); await toTitle(page);
  const dark = await page.evaluate(() => ({ ink: getComputedStyle(document.querySelector('.sb-card strong')).color,
    filtered: [...document.querySelectorAll('.sb-sheet, .sb-art, .sb-art-btn, .sb-card, .sb-banner')].filter((e) => !['none', ''].includes(getComputedStyle(e).filter) || +getComputedStyle(e).opacity < 1).length }));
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
