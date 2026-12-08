// From Birth: the brand assets are the supplied artwork, the default icon is Afterglow, the app-icon choice is kept
// apart from the theme, and data kept under the old Pathways name is carried over, never lost.
//   node tests/branding.mjs
import { readFileSync, existsSync } from 'node:fs';
const mem = new Map();
const store = (m = new Map()) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; }, _m: m });
globalThis.localStorage = store(mem);
globalThis.sessionStorage = store();

const problems = [];
const ok = [];
const check = (c, m) => { if (!c) problems.push(m); };
const section = (m) => { if (!problems.length) ok.push(m); };
const root = new URL('..', import.meta.url).pathname;
// A PNG's size and color type from its header (2: RGB, opaque; 6: RGBA, with transparency).
const png = (f) => { const b = readFileSync(root + f.replace(/\?.*$/, '')); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), sig: b.slice(1, 4).toString(), type: b[25] }; };

// 1. The assets: the supplied files, and the sizes made from them.
for (const f of ['from_birth_logo.png', 'icon_afterglow.png', 'icon_midnight.png', 'icon_daydream.png']) check(existsSync(`${root}assets/branding/${f}`) && png(`assets/branding/${f}`).sig === 'PNG', `assets/branding/${f} is there`);
check(png('assets/branding/from_birth_logo-640.png').w === 640, 'the landing logo has a sharp sized copy');
// The hourglass artwork: the logo keeps its transparency and its own proportions; the icons are opaque squares.
const logo = png('assets/branding/from_birth_logo.png'); const logo640 = png('assets/branding/from_birth_logo-640.png');
check(logo.type === 6 && logo640.type === 6, 'the landing logo keeps its transparency');
check(Math.abs(logo640.h / logo640.w - logo.h / logo.w) < 0.005, `the sized logo keeps the logo's proportions (${logo.w}x${logo.h}, ${logo640.w}x${logo640.h})`);
const css = readFileSync(`${root}css/layout.css`, 'utf8'); const titleJs = readFileSync(`${root}js/ui/screens/title.js`, 'utf8');
check(css.includes(`aspect-ratio: ${logo.w} / ${logo.h}`) && titleJs.includes(`width="${logo.w}" height="${logo.h}"`), 'the page reserves the logo\'s own shape, so nothing jumps as it loads');
for (const id of ['afterglow', 'midnight', 'daydream']) { const m = png(`assets/branding/icon_${id}.png`); check(m.w === m.h && m.type === 2 && png(`icons/icon-${id}-1024.png`).type === 2, `the ${id} icon is an opaque square, for installing`); }
for (const id of ['afterglow', 'midnight', 'daydream']) for (const s of [32, 180, 192, 256, 512, 1024]) { const i = png(`icons/icon-${id}-${s}.png`); check(i.w === s && i.h === s, `icons/icon-${id}-${s}.png is ${s}x${s}`); }
const mf = JSON.parse(readFileSync(`${root}manifest.json`, 'utf8'));
check(mf.name === 'From Birth' && mf.short_name === 'From Birth', 'the manifest is From Birth');
const file = (src) => src.replace('./', '').replace(/\?.*$/, ''); // the file behind a URL, without its version
check(mf.icons.every((i) => existsSync(root + file(i.src)) && png(file(i.src)).w === Number(i.sizes.split('x')[0])), 'every manifest icon exists at its stated size');
const html = readFileSync(`${root}index.html`, 'utf8');
check(/<title>From Birth<\/title>/.test(html) && /apple-mobile-web-app-title" content="From Birth"/.test(html) && /og:title" content="From Birth"/.test(html), 'the page, the home-screen title and sharing say From Birth');
check(/apple-touch-icon" sizes="180x180" href="\.\/icons\/apple-touch-icon\.png\?v=hourglass"/.test(html) && /favicon-32\.png\?v=hourglass/.test(html), 'the install and tab icons are Afterglow');
// New artwork under the same file names: every icon and logo URL carries the branding version, and the offline cache is renamed.
const { BRAND_VERSION, iconSrc } = await import('../js/appIcon.js');
const { unpackJSON } = await import('../js/lz.js'); // saves are compressed in storage
check(BRAND_VERSION === 'hourglass' && iconSrc('midnight', 256) === 'icons/icon-midnight-256.png?v=hourglass', 'the icons the app shows carry the branding version');
check(mf.icons.every((i) => i.src.endsWith('?v=hourglass')) && titleJs.includes('from_birth_logo-640.png?v=hourglass') && !/(favicon-\d+|apple-touch-icon|icon-\d+)\.png"/.test(html), 'the manifest, the page and the landing logo ask for the new artwork');
check(/const CACHE = 'frombirth-v2'/.test(readFileSync(`${root}sw.js`, 'utf8')), 'the offline cache is renamed, so cached signpost art is dropped');
// Afterglow is the default install icon: the files the manifest and the page use are Afterglow's.
check(readFileSync(`${root}icons/icon-192.png`).equals(readFileSync(`${root}icons/icon-afterglow-192.png`)) && readFileSync(`${root}icons/apple-touch-icon.png`).equals(readFileSync(`${root}icons/icon-afterglow-180.png`)), 'the default installed icon is Afterglow');
check(/og:image" content="https:\/\/softghcst\.github\.io\/frombirth\/icons\/icon-afterglow-1024\.png"/.test(html) && /og:url" content="https:\/\/softghcst\.github\.io\/frombirth\/"/.test(html), 'link previews use the site\'s full address');
section('the supplied artwork, sized copies, and Afterglow as the installed icon');

// 2. The choice: Afterglow by default, kept apart from the theme, restorable.
globalThis.document = { documentElement: { setAttribute() {}, removeAttribute() {} }, querySelector: () => null };
const ic = await import('../js/appIcon.js');
const theme = await import('../js/theme.js');
check(ic.getAppIcon() === 'afterglow', 'Afterglow is chosen by default');
check(ic.setAppIcon('midnight') && ic.getAppIcon() === 'midnight' && mem.get('frombirth.appIcon') === 'midnight', 'Midnight can be chosen, and is kept');
check(!ic.setAppIcon('neon') && ic.getAppIcon() === 'midnight', 'an unknown icon is refused');
theme.setTheme('dark'); theme.setTheme('light');
check(ic.getAppIcon() === 'midnight', 'changing the theme does not change the icon');
check(ic.setAppIcon('daydream') && ic.getAppIcon() === 'daydream', 'Daydream can be chosen');
ic.restoreDefaultIcon();
check(ic.getAppIcon() === 'afterglow' && !mem.has('frombirth.appIcon'), 'restoring the default goes back to Afterglow');
const pf = await import('../js/platform/appIcon.js');
check(pf.iconSupport() === 'web' && !pf.applyAppIcon('midnight').changedInstalled && /home screen/.test(pf.applyAppIcon('midnight').note), 'on the web, it says plainly that an installed icon cannot change');
globalThis.window = { FromBirthNative: { setAlternateIcon: (x) => { globalThis.nativeIcon = x; } } };
check(pf.iconSupport() === 'native' && pf.applyAppIcon('daydream').changedInstalled && globalThis.nativeIcon === 'daydream' && (pf.applyAppIcon('afterglow'), globalThis.nativeIcon === null), 'a native build changes the installed icon through its own call');
delete globalThis.window;
section('the app icon: Afterglow by default, apart from the theme, restorable, honest about the platform');

// 3. Old Pathways data is carried over, never lost; running it again changes nothing.
const save = await import('../js/save.js');
mem.clear();
mem.set('pathways.index', JSON.stringify([{ slotId: 'a', updatedAt: 1 }]));
mem.set('pathways.slot.a', '{"slot":"a"}');
mem.set('pathways.graveyard', JSON.stringify([{ id: 'g1' }]));
mem.set('pathways.theme', 'dark');
mem.set('frombirth.index', JSON.stringify([{ slotId: 'b', updatedAt: 2 }]));
mem.set('frombirth.graveyard', JSON.stringify([{ id: 'g2' }]));
const n = save.carryOldName([localStorage]);
check(n === 4 && ![...mem.keys()].some((k) => k.startsWith('pathways.')), `old keys carried over and then cleared (${n})`);
check(mem.get('frombirth.slot.a') === '{"slot":"a"}' && mem.get('frombirth.theme') === 'dark', 'a saved life and a setting keep their data');
check(unpackJSON(mem.get('frombirth.index')).map((x) => x.slotId).sort().join() === 'a,b' && unpackJSON(mem.get('frombirth.graveyard')).length === 2, 'lists of lives and graves are merged, not overwritten');
const snap = JSON.stringify([...mem]);
check(save.carryOldName([localStorage]) === 0 && JSON.stringify([...mem]) === snap, 'running it again changes nothing');
const lives = save.listSlots().map((x) => x.slotId).sort().join();
check(lives === 'a,b', `both lives are listed (${lives})`);
// A full storage keeps the old key, to try again later.
const full = store(new Map([['pathways.slot.z', 'x']]));
full.setItem = () => { throw new Error('full'); };
save.carryOldName([full]);
check(full.getItem('pathways.slot.z') === 'x', 'if the new key cannot be written, the old data stays');
section('old Pathways data is carried over, merged, and never lost');

for (const m of ok) console.log(`ok   ${m}`);
if (problems.length) { console.log(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`); process.exit(1); }
console.log('From Birth, from the first screen.');
