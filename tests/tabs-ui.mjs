// The five tabs as scrapbook pages (css/tabs.css) in a browser: Work & School, Holdings, People, Pursuits and Self keep
// every row, heading, lock and button, and each still opens what it opened; the page is parchment in light and deep plum
// in dark; locked rows stay readable with their reason; the No Career Yet note shows in Work only without a job, in words
// for the player's age (an infant, a schoolchild, a teenager, an adult out of work) and never with a job or a pension;
// People shows the real relations; Holdings the real money; End This Life still asks first; nothing spills sideways at
// phone and desktop sizes. Needs Playwright. Run with: node tests/tabs-ui.mjs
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
const TABS = ['work', 'holdings', 'people', 'pursuits', 'self'];

async function newLife(viewport, colorScheme = 'light') {
  const page = await browser.newPage({ viewport, colorScheme, reducedMotion: 'reduce' });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('frombirth.birthGlobe', 'off'); });
  await page.reload();
  await page.click('[data-random]');
  await page.waitForSelector('[data-year]');
  await settle(page);
  return page;
}
async function settle(page) {
  for (let k = 0; k < 12; k++) {
    await page.waitForTimeout(120);
    const b = page.locator('#modal-root .choice-btn, #modal-root [data-ok]').first();
    if (!(await b.count())) break;
    await b.click().catch(() => {});
  }
  await page.evaluate(() => document.querySelectorAll('#modal-root > *').forEach((s) => s.remove()));
}
/** Opens a tab afresh (it draws from the save each time). */
async function open(page, tab) {
  if (await page.locator('[data-panel]:not([hidden])').count()) { await page.click('[data-panel-close]'); await page.waitForTimeout(80); }
  await page.click(`.tab-btn[data-tab="${tab}"]`);
  await page.waitForSelector(`[data-panel][data-tab-page="${tab}"]:not([hidden])`);
  await page.waitForTimeout(80);
}
/** Changes the life from the code (age, a job, retirement), as the game itself would leave it. */
const tweak = (page, src) => page.evaluate(async (s) => {
  const { store } = await import('/js/state.js'); const p = store.state.player;
  await (new Function('p', 'store', `return (async () => { ${s} })()`))(p, store);
}, src);
const noteText = (page) => page.evaluate(() => document.querySelector('[data-panel-body] .no-career')?.innerText.replace(/\s+/g, ' ').trim() ?? null);
const contrastOf = (page, sel, bgSel = '[data-panel]') => page.evaluate(([s, b]) => {
  const rgb = (x) => x.match(/[\d.]+/g).map(Number);
  const lum = (c) => { const [r, g, bl] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const el = document.querySelector(s); if (!el) return null;
  const bg = rgb(getComputedStyle(document.querySelector(b)).backgroundColor);
  let fg = rgb(getComputedStyle(el).color);
  // The color as drawn: its own alpha and the opacity of it and its parents, over the page.
  let a = fg[3] ?? 1; for (let n = el; n && n !== document.body; n = n.parentElement) a *= Number(getComputedStyle(n).opacity);
  fg = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
  const [x, y] = [lum(fg), lum(bg)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05);
}, [sel, bgSel]);

// 1. A newborn: every tab is a scrapbook page with its own heading; Work has the No Career Yet note before Find Work.
{
  const page = await newLife({ width: 390, height: 844 });
  for (const t of TABS) {
    await open(page, t);
    const look = await page.evaluate(() => {
      const panel = document.querySelector('[data-panel]');
      const labels = [...panel.querySelectorAll('.section-label')].filter((l) => l.offsetParent);
      const after = getComputedStyle(panel.querySelector('.panel-head'), '::after');
      return { root: panel.classList.contains('tab-root'), bg: getComputedStyle(panel).backgroundColor, tones: labels.map((l) => l.dataset.tone), doodle: after.backgroundImage.startsWith('url'), doodleClicks: after.pointerEvents,
        title: panel.querySelector('[data-panel-title]').textContent };
    });
    check(look.root, `${t}: the tab's own list is marked`);
    check(look.bg === 'rgb(251, 240, 223)', `${t}: parchment page in light (${look.bg})`);
    check(look.tones.length && look.tones.every(Boolean), `${t}: each section heading is a paper strip (${look.tones})`);
    check(look.doodle && look.doodleClicks === 'none', `${t}: a doodle by the heading that never takes a tap`);
  }
  await open(page, 'work');
  const order = await page.evaluate(() => [...document.querySelector('[data-panel-body]').children].filter((e) => e.offsetParent).map((e) => (e.classList.contains('no-career') ? 'note' : e.classList.contains('section-label') ? e.textContent.trim().toLowerCase() : '')).filter(Boolean));
  check(order[0] === 'note' && order[1] === 'find work', `work: the note comes just before Find work (${order})`);
  check((await noteText(page)) === "No Career Yet You're just beginning your story. Your career journey will come later!", `work: an infant's note (${await noteText(page)})`);
  check(!(await page.locator('.no-career button, .no-career a').count()), 'work: the note has nothing to tap');

  // Locked rows: still there, readable, with why and a padlock; open rows still open their screen.
  const locked = await page.evaluate(() => [...document.querySelectorAll('[data-panel-body] .nav-row.locked')].map((r) => ({ text: `${r.querySelector('.nr-label').textContent.trim()} ${r.querySelector('.nr-main small')?.textContent.trim()}`, op: getComputedStyle(r).opacity, lock: getComputedStyle(r.querySelector('.nr-lock')).backgroundImage.startsWith('url') })));
  check(locked.some((r) => r.text === 'Jobs From age 15') && locked.some((r) => r.text === 'Military From age 18'), `work: Jobs and Military locked with their ages (${locked.map((r) => r.text)})`);
  check(locked.every((r) => r.op === '1' && r.lock), 'work: locked rows are not faded away, and show a padlock');
  const lr = await contrastOf(page, '[data-panel-body] .nav-row.locked .nr-label');
  const ls = await contrastOf(page, '[data-panel-body] .nav-row.locked .nr-main small');
  check(lr >= 4.5 && ls >= 4.5, `work: a locked row's name and reason are readable (${lr?.toFixed(1)}, ${ls?.toFixed(1)})`);
  const name = await contrastOf(page, '[data-panel-body] .nav-row:not(.locked) .nr-label');
  check(name >= 4.5, `work: row names are readable (${name?.toFixed(1)})`);

  // People: the real relations, each still opening its person.
  await open(page, 'people');
  const people = await page.evaluate(async () => {
    const { store } = await import('/js/state.js');
    return [...document.querySelectorAll('[data-panel-body] .rel-card[data-npc]')].map((r) => { const n = store.state.npcs[r.dataset.npc]; return { ok: !!n && r.innerText.includes(n.firstName) && r.innerText.includes(`${Math.round(n.meters.relationship)}%`), avatar: !!r.querySelector('.avatar svg, .avatar.glyph') }; });
  });
  check(people.length >= 1 && people.every((x) => x.ok && x.avatar), `people: each row is a real relation with their portrait and relationship (${JSON.stringify(people)})`);
  await page.locator('[data-panel-body] .rel-card[data-npc]').first().click();
  await page.waitForSelector('#modal-root .modal, #modal-root .sheet, #modal-root .scrim', { timeout: 5000 }).catch(() => {});
  check(await page.locator('#modal-root > *').count(), 'people: tapping a person still opens them');
  await page.evaluate(() => document.querySelectorAll('#modal-root > *').forEach((s) => s.remove()));

  // Holdings: the same money as the header.
  await open(page, 'holdings');
  const money = await page.evaluate(() => ({ cash: document.querySelector('.worth-hero > div:last-child span').textContent.trim(), head: document.querySelector('[data-cash]').textContent.trim() }));
  check(money.cash === money.head, `holdings: cash is the real cash (${money.cash} / ${money.head})`);

  // Self: End This Life is a clear outline button that still asks first; saying no keeps the life.
  await open(page, 'self');
  const end = await page.evaluate(() => { const b = document.querySelector('[data-end]'); const cs = getComputedStyle(b); return { text: b.textContent.trim(), border: cs.borderTopWidth, color: cs.color, borderColor: cs.borderTopColor }; });
  check(/end this life/i.test(end.text) && end.border === '2px' && end.color === end.borderColor, `self: End This Life is a danger outline (${JSON.stringify(end)})`);
  check((await contrastOf(page, '[data-end]')) >= 4.5, 'self: End This Life is readable');
  await page.click('[data-end]');
  await page.waitForSelector('#modal-root .scrim');
  check(/End this life\?/i.test(await page.locator('#modal-root').innerText()), 'self: End This Life asks first');
  await page.locator('#modal-root [data-cancel], #modal-root .btn:not(.danger)').first().click();
  await page.waitForTimeout(200);
  check(await page.locator('[data-year]').count(), 'self: saying no keeps the life going');

  // A section inside a tab keeps the skin; the doodle is for the tab's list only; Back returns to the list.
  await open(page, 'self');
  await page.locator('[data-panel-body] .sec-row[data-sec]').first().click();
  check(!(await page.evaluate(() => document.querySelector('[data-panel]').classList.contains('tab-root'))), 'self: inside a section, the doodle steps aside');
  await page.click('[data-panel-close]');
  check(await page.evaluate(() => document.querySelector('[data-panel]').classList.contains('tab-root')), 'self: Back returns to the list');

  // 2. The note by age and by work: a schoolchild, a teenager, an adult out of work, with a job, retired.
  await tweak(page, 'p.age = 8;');
  await open(page, 'work');
  check(/^No Career Yet (For now, school is your work\.|For now, your days are for growing up\.)$/.test(await noteText(page)), `work: a child's note (${await noteText(page)})`);
  await tweak(page, 'p.age = 16;');
  await open(page, 'work');
  check(/^No Job Yet You're (at school and )?not working right now\.$/.test(await noteText(page)), `work: a teenager's note (${await noteText(page)})`);
  await tweak(page, 'p.age = 34; p.education.enrolled = false;');
  await open(page, 'work');
  check((await noteText(page)) === "Not Working Right Now You don't have a job at the moment.", `work: an adult out of work (${await noteText(page)})`);
  await tweak(page, "const { CAREERS } = await import('/js/data/careers.js'); (await import('/js/engine/career.js')).hire(CAREERS[0], 0, 50, 'test');");
  await open(page, 'work');
  check((await noteText(page)) === null, 'work: no note with a job');
  await tweak(page, "p.age = 70; const r = (await import('/js/engine/career.js')).retire(); if (!r.ok && !r.success) throw new Error('could not retire: ' + JSON.stringify(r));");
  await open(page, 'work');
  check((await noteText(page)) === null, 'work: no note when retired');
  check(/Retired/.test(await page.locator('[data-panel-body]').innerText()), 'work: the retirement is still shown');
  check(!page.errors.length, `no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 3. Every tab at phone and desktop sizes, light and dark: nothing sideways, the heading in view, readable rows.
for (const scheme of ['light', 'dark']) {
  const page = await newLife({ width: 390, height: 844 }, scheme);
  for (const w of [320, 375, 390, 430, 1280]) {
    await page.setViewportSize({ width: w, height: w > 1000 ? 900 : 760 });
    for (const t of TABS) {
      await open(page, t);
      const fit = await page.evaluate(() => {
        const body = document.querySelector('[data-panel-body]');
        const panel = document.querySelector('[data-panel]').getBoundingClientRect();
        const h2 = document.querySelector('[data-panel-title]').getBoundingClientRect();
        const wide = [...body.querySelectorAll('*')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > panel.right + 1).map((e) => e.className || e.tagName).slice(0, 4);
        return { page: document.documentElement.scrollWidth > innerWidth + 1, body: body.scrollWidth > body.clientWidth + 1, wide, title: h2.right <= panel.right && h2.left >= panel.left };
      });
      check(!fit.page && !fit.body && !fit.wide.length, `${scheme} ${w}px ${t}: nothing spills sideways (${fit.wide})`);
      check(fit.title, `${scheme} ${w}px ${t}: the heading fits`);
      const rowName = await contrastOf(page, '[data-panel-body] .nav-row:not(.locked) .nr-label, [data-panel-body] .row .main strong');
      const rowLine = await contrastOf(page, '[data-panel-body] .nav-row .nr-main small');
      const label = await contrastOf(page, '[data-panel-body] .section-label', '[data-panel-body] .section-label');
      check(rowName >= 4.5 && rowLine >= 4.5 && label >= 4.5, `${scheme} ${w}px ${t}: readable rows and headings (${rowName?.toFixed(1)}, ${rowLine?.toFixed(1)}, ${label?.toFixed(1)})`);
    }
  }
  await open(page, 'work');
  if (await page.locator('.no-career').count()) {
    const note = await contrastOf(page, '.no-career p', '.no-career');
    check(note >= 4.5, `${scheme}: the note is readable (${note?.toFixed(1)})`);
  }
  const bg = await page.evaluate(() => getComputedStyle(document.querySelector('[data-panel]')).backgroundColor);
  check(scheme === 'light' ? bg === 'rgb(251, 240, 223)' : bg === 'rgb(42, 29, 42)', `${scheme}: the page follows the theme (${bg})`);
  check(!page.errors.length, `${scheme}: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

await browser.close();
server.close();
if (problems.length) { console.log(`Tabs: ${problems.length} problem(s):\n - ${problems.join('\n - ')}`); process.exit(1); }
console.log('Tabs: the five scrapbook tabs keep every row and work, in light and dark, at every size.');
