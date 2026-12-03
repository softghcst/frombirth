// The life journal (the in-game screen as a scrapbook) in a browser: a saved life comes back with its whole story in
// order; ages and dates; the airmail "A Turning Point" postcard for each turning-point milestone and for nothing else;
// choices under their "You chose" tag; the header with the real portrait, age, place, flag, stage and money (long names,
// big sums); the Life Snapshot's four stats; Age up by a year, six months and three months, and back again; the five
// sections; a long life that scrolls with the last line clear of the dock; at phone and desktop sizes, light and dark.
// Needs Playwright. Run with: node tests/journal-ui.mjs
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

/** A new random life, its first scenes answered. */
async function newLife(viewport, colorScheme = 'light') {
  const page = await browser.newPage({ viewport, colorScheme });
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
/** Answers whatever scenes and notices are open. */
async function settle(page) {
  for (let k = 0; k < 12; k++) {
    await page.waitForTimeout(120);
    const b = page.locator('#modal-root .choice-btn, #modal-root [data-ok]').first();
    if (!(await b.count())) return;
    await b.click().catch(() => {});
  }
  await page.evaluate(() => document.querySelectorAll('#modal-root .scrim').forEach((s) => s.remove()));
}
/** Redraws the life the way the game does when Settings closes. */
async function redraw(page) {
  await page.click('[data-menu]'); await page.locator('#modal-root .choice-btn', { hasText: 'Settings' }).click();
  await page.locator('#modal-root [data-cancel]').click(); await page.waitForTimeout(200);
}
const ageUp = async (page) => { await page.click('[data-year]'); await page.waitForTimeout(450); await settle(page); };
const state = (page, fn) => page.evaluate(async (src) => { const { store } = await import('/js/state.js'); return new Function('s', `return (${src})(s)`)(store.state); }, fn.toString());

// 1. A life lived a few years, then reloaded: the same story, in the same order; ages, dates; turning points; choices.
{
  const page = await newLife({ width: 390, height: 844 });
  for (let i = 0; i < 4; i++) await ageUp(page);
  // Make sure there is a choice in the story (answer one scene from the code if none came up).
  if (!(await state(page, (s) => s.journal.some((e) => e.kind === 'choice')))) {
    await page.evaluate(async () => {
      const { resolveChoice } = await import('/js/engine/eventEngine.js'); const list = (await import('/js/data/events/babyhood.js')).default;
      const ev = list.find((e) => e.choices?.length >= 2 && !/[{}]/.test(e.text + e.choices.map((c) => c.label).join('')));
      resolveChoice(ev, 0, {});
    });
  }
  const before = await state(page, (s) => ({ journal: s.journal.filter((e) => e.kind !== 'season').map((e) => e.text), slot: s.slotId, age: s.player.age }));
  // A fresh visit: past the opening notice (if shown) to the title, and Continue on the saved life.
  await page.reload();
  await page.waitForSelector('.lp-card [data-load], [data-notice]');
  const notice = page.locator('[data-notice]').first();
  if (await notice.count()) { await notice.click(); await page.waitForSelector('.lp-card [data-load]'); }
  await page.click('.lp-card [data-load]');
  await page.waitForSelector('[data-journal] .age-block');
  await settle(page);
  const after = await state(page, (s) => ({ slot: s.slotId, age: s.player.age }));
  check(after.slot === before.slot && after.age === before.age, `the saved life comes back after a reload (${JSON.stringify(after)})`);
  const shown = await page.locator('[data-journal]').innerText();
  const flat = shown.replace(/\s+/g, ' ');
  let at = 0; const missing = [];
  for (const t of before.journal) {
    const i = flat.indexOf(t.replace(/\s+/g, ' '), at);
    if (i < 0) missing.push(t.slice(0, 50)); else at = i;
  }
  check(!missing.length, `every line of the story is shown, in order (${missing.length} missing: ${missing.slice(0, 2)})`);
  // Ages and dates.
  const heads = await page.locator('.age-head').allInnerTexts();
  const birth = await state(page, (s) => s.player.birthYear);
  check(heads.length >= 5 && /Age 0/.test(heads[0]) && heads[0].includes(String(birth)) && /Age 1/.test(heads[1]) && heads[1].includes(String(birth + 1)), `Age 0 and Age 1, with their dates (${heads.slice(0, 2)})`);
  check(await page.locator('.age-head .age-tag').count() === heads.length, 'each age has its painted label');
  // Turning points: one postcard per turning-point milestone, with its words; nothing else becomes one.
  const tp = await state(page, (s) => s.player.milestones.filter((m) => m.kind === 'life' && (!m.private || m.shared)).map((m) => m.text));
  const cards = await page.locator('.tp-card .tp-text').allInnerTexts();
  check(tp.length >= 1 && JSON.stringify(cards) === JSON.stringify(tp), `a postcard for each turning point, with its words (${cards} / ${tp})`);
  check(/^Born in /.test(cards[0] ?? '') && /A Turning Point/i.test(await page.locator('.tp-card .tp-kicker').first().innerText()), 'the birth is the first turning point, under "A Turning Point"');
  check(await page.locator('.tp-card .tp-stamp svg').count() === cards.length && await page.locator('.tp-card .tp-seal').count() === cards.length && await page.locator('.tp-card .tp-tape').count() === cards.length, 'each postcard has its stamp, tape and wax seal');
  // A milestone of another kind, and an ordinary line, stay what they are.
  await page.evaluate(async () => {
    const S = await import('/js/state.js');
    S.milestone('Won a spelling bee.', 'education');
    S.log('An ordinary afternoon.', 'system');
    S.store.notify?.();
  });
  await redraw(page);
  const cards2 = await page.locator('.tp-card .tp-text').allInnerTexts();
  check(cards2.length === cards.length && !cards2.includes('Won a spelling bee.') && !cards2.includes('An ordinary afternoon.'), 'other milestones and ordinary lines are not made into turning points');
  // Choices.
  const choices = await page.locator('.entry.choice').evaluateAll((els) => els.map((e) => ({ tag: e.querySelector('.chose-tag')?.textContent, text: e.textContent })));
  const chosen = await state(page, (s) => s.journal.filter((e) => e.kind === 'choice').map((e) => e.text));
  check(choices.length === chosen.length && choices.every((c, i) => /You chose/i.test(c.tag) && c.text.includes(chosen[i])), `each choice is shown under "You chose" (${choices.length}/${chosen.length})`);
  check(!page.errors.length, `story: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 2. The header and the Life Snapshot: real portrait, age, place, flag, stage, money and stats; long names and big sums fit.
{
  const page = await newLife({ width: 375, height: 812 });
  await page.evaluate(async () => {
    const { store } = await import('/js/state.js'); const p = store.state.player;
    p.firstName = 'Maximiliana-Josephine'; p.lastName = 'Vandenberghe-Ruiz'; p.finance.cash = 123456789012;
    store.notify?.();
  });
  await redraw(page);
  const head = await page.evaluate(async () => {
    const { store, country } = await import('/js/state.js'); const { fmtMoney } = await import('/js/util.js');
    const p = store.state.player; const c = country();
    const card = document.querySelector('.idcard');
    const over = [...card.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length;
    return { cash: document.querySelector('[data-cash]').textContent === fmtMoney(p.finance.cash, c), place: document.querySelector('[data-line1]').textContent.includes(p.city) && document.querySelector('[data-line1]').textContent.includes(c.flag),
      age: document.querySelector('[data-line1]').textContent.includes(`Age ${p.age}`), stage: !!document.querySelector('.who-tag').textContent.trim(), avatar: !!document.querySelector('[data-avatar] svg'), over,
      name: document.querySelector('[data-name]').textContent.includes('Maximiliana') };
  });
  check(Object.values(head).every((v) => v === true || v === 0), `the header shows the real portrait, name, age, place, flag, stage and money, and nothing runs off (${JSON.stringify(head)})`);
  const stats = await page.evaluate(async () => {
    const p = (await import('/js/state.js')).store.state.player;
    return [...document.querySelectorAll('.dock .meter')].map((m) => { const k = m.getAttribute('aria-label').toLowerCase(); const v = Math.round(p.stats[k]);
      return m.querySelector('.val').textContent === `${v}%` && m.querySelector('.fill').style.width === `${v}%`; });
  });
  check(stats.length === 4 && stats.every(Boolean), `Mood, Health, Intellect and Charm show their real values (${stats})`);
  check(/Life Snapshot/.test(await page.locator('.dock-info').innerText()), 'the Life Snapshot is labeled');
  check(!page.errors.length, `header: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 3. Age up by a year, six months and three months, and Age down; the five sections.
{
  const page = await newLife({ width: 390, height: 844 });
  await ageUp(page);
  const t0 = await state(page, (s) => ({ age: s.player.age, month: s.month ?? 0 }));
  check(await page.locator('[data-year] .yb-badge').innerText() === String(t0.age + 1) && /Age up/.test(await page.locator('[data-year] .yb-label').innerText()), 'Age up names the next age');
  for (const step of [6, 3]) {
    await page.evaluate(async (n) => { const T = await import('/js/engine/turns.js'); T.setStep(n); (await import('/js/state.js')).store.notify?.(); }, step);
    await redraw(page);
    const was = await state(page, (s) => ({ age: s.player.age, month: s.month ?? 0, year: s.year }));
    check(new RegExp(`${step} months`).test(await page.locator('[data-year] .yb-label').innerText()), `the button says ${step} months`);
    await ageUp(page);
    const now = await state(page, (s) => ({ age: s.player.age, month: s.month ?? 0 }));
    check(now.age === was.age && now.month === was.month + step, `${step} months moves on ${step} months, once (${JSON.stringify(was)} → ${JSON.stringify(now)})`);
    // Back, and forward again.
    await page.click('[data-undo]'); await page.waitForTimeout(200);
    const ok = page.locator('#modal-root [data-ok], #modal-root .btn.primary').first(); if (await ok.count()) { await ok.click(); await page.waitForTimeout(300); }
    await settle(page);
    const back = await state(page, (s) => ({ age: s.player.age, month: s.month ?? 0 }));
    check(back.age === was.age && back.month === was.month, `Go back takes the ${step} months back (${JSON.stringify(back)})`);
    // Finish this year in whole turns, so the next step takes effect at the turn of the year.
    for (let k = 0; k < 4 && (await state(page, (s) => s.month ?? 0)); k++) await ageUp(page);
  }
  // A year at a time again.
  await page.evaluate(async () => { (await import('/js/engine/turns.js')).setStep(12); });
  for (let k = 0; k < 4 && (await state(page, (s) => s.month ?? 0)); k++) await ageUp(page);
  const y0 = await state(page, (s) => s.player.age);
  await ageUp(page);
  check(await state(page, (s) => s.player.age) === y0 + 1 && await state(page, (s) => s.month ?? 0) === 0, 'a year is a year again');
  // The five sections open and close as before.
  for (const [id, title] of [['work', /Work|School/], ['holdings', /Holdings/], ['people', /People/], ['pursuits', /Pursuits/], ['self', /Self/]]) {
    await page.click(`.tab-btn[data-tab="${id}"]`); await page.waitForTimeout(180);
    check(!(await page.locator('[data-panel]').isHidden()) && title.test(await page.locator('[data-panel-title]').innerText()) && await page.locator(`.tab-btn[data-tab="${id}"].active`).count() === 1, `${id} opens its section`);
    await page.click('[data-panel-close]'); await page.waitForTimeout(150);
  }
  check(await page.locator('[data-panel]').isHidden(), 'and the journal comes back');
  check(!page.errors.length, `turns: no page errors (${page.errors.join('; ')})`);
  await page.close();
}

// 4. A long life, at every size and in dark: it scrolls, the end is clear of the dock, nothing runs off the side.
for (const [w, h] of [[320, 640], [375, 812], [390, 844], [430, 932], [1280, 900]]) {
  for (const scheme of ['light', 'dark']) {
    if (scheme === 'dark' && ![390, 1280].includes(w)) continue;
    const page = await newLife({ width: w, height: h }, scheme);
    // Sixty years of story, written as the game writes it, to scroll through.
    const ms = await page.evaluate(async () => {
      const S = await import('/js/state.js'); const st = S.store.state;
      for (let age = 1; age <= 60; age++) for (let k = 0; k < 8; k++) st.journal.push({ age, text: `Line ${k} of the year you turned ${age}: a long sentence that wraps over more than one line on a phone, the way real lines do.`, kind: k === 3 ? 'event' : k === 4 ? 'choice' : 'system', tone: 'neutral' });
      const t = performance.now(); S.store.notify?.();
      return performance.now() - t;
    });
    const t0 = Date.now(); await redraw(page);
    const drawn = Date.now() - t0;
    const fit = await page.evaluate(() => {
      const j = document.querySelector('[data-journal]'); j.scrollTop = j.scrollHeight;
      const last = [...j.querySelectorAll('.entry')].at(-1).getBoundingClientRect(); const jr = j.getBoundingClientRect(); const dock = document.querySelector('.dock').getBoundingClientRect();
      return { clear: last.bottom <= jr.bottom + 1 && jr.bottom <= dock.top + 1, wide: document.documentElement.scrollWidth > innerWidth + 1,
        over: [...document.querySelectorAll('.idcard *, .dock *, .tp-card')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className?.baseVal ?? e.className).slice(0, 3),
        dockFits: dock.bottom <= innerHeight + 1, scrolls: j.scrollHeight > j.clientHeight };
    });
    check(fit.clear && fit.scrolls, `${w}px ${scheme}: a long life scrolls, and its last line is clear of the dock (${JSON.stringify(fit)})`);
    check(!fit.wide && !fit.over.length && fit.dockFits, `${w}px ${scheme}: nothing runs off the screen (${fit.over})`);
    check(drawn < 3000, `${w}px ${scheme}: a long journal is drawn quickly (${drawn} ms, ${Math.round(ms)} ms)`);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/journal-${w}-${scheme}.png` });
    const contrast = await page.evaluate(() => {
      const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const color = (sel) => rgb(getComputedStyle(document.querySelector(sel)).color);
      const paper = rgb(getComputedStyle(document.querySelector('.journal')).backgroundColor);
      const plum = rgb(getComputedStyle(document.querySelector('.idcard')).backgroundColor);
      const terra = rgb(getComputedStyle(document.querySelector('.year-btn')).backgroundColor);
      return { story: ratio(color('.journal .entry'), paper), name: ratio(color('[data-name]'), plum), ageUp: ratio(color('.year-btn'), terra), nav: ratio(color('.tab-btn'), plum) };
    });
    check(Object.values(contrast).every((r) => r >= 4.5), `${w}px ${scheme}: text is readable (${JSON.stringify(Object.fromEntries(Object.entries(contrast).map(([k, v]) => [k, v.toFixed(1)])))})`);
    check(!page.errors.length, `${w}px ${scheme}: no page errors (${page.errors.join('; ')})`);
    await page.close();
  }
}

await browser.close();
server.close();
if (problems.length) { console.log(`PROBLEMS:\n${problems.map((p) => ` - ${p}`).join('\n')}`); process.exit(1); }
console.log('The life journal: the whole story in order, real turning points as postcards, choices, header, stats, Age up by any step, the sections, long lives, every size.');
