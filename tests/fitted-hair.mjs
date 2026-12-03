// Checks the fitted-hair pipeline's output and how the game draws it. Run with: node tests/fitted-hair.mjs
//  - assets/hair_manifest.json lists exactly the styles in assets/hair_raw/, with names and clipToHead set by the rules
//  - every style has a fitted file for every head it lists, with its four layers
//  - a portrait draws hair_back behind the head and the other layers in front, from that head's own file;
//    a clipToHead style (buzz cut, fade) is clipped to the head's skin
//  - a style is for grown-ups unless marked for children: only then is it fitted to the kid head and worn by a child;
//    a child whose style is a grown-up's wears another of the older styles until 14 (the kid head lasts to 13); a head not fitted gets the base head's
//  - a fitted style can be chosen and saved, and the hairstyles given out at random are unchanged
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { FITTED_HAIR, FITTED_BASE_HEAD, FITTED_LOADED, kidsMayWear } from '../js/avatar/fittedHair.js';
import { CATALOG, HAIR_STYLES, FITTED_STYLES, GONE_FITTED, fittedFor, normalize } from '../js/avatar/catalog.js';
import { avatarSvg } from '../js/avatar/render.js';
import { fittedHairFile, filesFor, characterAvatarSvg, dressFor } from '../js/CharacterAvatar.js';
import { AVATAR_MANIFEST } from '../js/avatarManifest.js';

const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };
const root = new URL('../', import.meta.url);
const LAYERS = ['hair_back', 'hair_base', 'hair_bangs', 'hair_lines'];
// The pipeline's own styles; older styles it anchors to the adult heads (legacy) are checked in section 4.
const styles = Object.keys(FITTED_HAIR).filter((id) => !FITTED_HAIR[id].legacy);
const legacy = Object.keys(FITTED_HAIR).filter((id) => FITTED_HAIR[id].legacy && !FITTED_HAIR[id].redrawn);
// Older styles redrawn as a picture under their own id (assets/hair_raw/, with an older drawing still for children).
const redrawn = Object.keys(FITTED_HAIR).filter((id) => FITTED_HAIR[id].redrawn);
const landmarks = JSON.parse(readFileSync(new URL('assets/landmarks.json', root), 'utf8'));

check(FITTED_LOADED, 'assets/hair_manifest.json did not load');
check(styles.length > 0, 'no fitted hairstyles: run npm run fit-hair');
check(landmarks.base_head === FITTED_BASE_HEAD, `the hair manifest was made from base head ${FITTED_BASE_HEAD}, but landmarks.json says ${landmarks.base_head}: run npm run fit-hair`);

// 1. The files.
const raw = readdirSync(new URL('assets/hair_raw/', root)).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4).toLowerCase().replace(/[^a-z0-9]+/g, '_'));
check(raw.sort().join() === [...styles, ...redrawn].sort().join(), `assets/hair_raw/ (${raw}) and assets/hair_manifest.json (${styles}) differ: run npm run fit-hair`);
for (const f of readdirSync(new URL('assets/hair_raw/', root)).filter((x) => x.endsWith('.svg'))) {
  const head = readFileSync(new URL(`assets/hair_raw/${f}`, root), 'utf8').match(/<svg\b[^>]*>/)?.[0] ?? '';
  check(/viewBox="0 0 512 512"/.test(head), `assets/hair_raw/${f} is not on the 512x512 head canvas: run npm run soften-hair`);
}
for (const [id, s] of Object.entries(FITTED_HAIR).filter(([id]) => !FITTED_HAIR[id].legacy)) {
  check(s.id === id && typeof s.name === 'string' && s.name.length > 0 && typeof s.clipToHead === 'boolean', `${id}: the manifest entry needs an id, a name and clipToHead`);
  const rawSvg = readFileSync(new URL(`assets/hair_raw/${id}.svg`, root), 'utf8');
  const flag = rawSvg.match(/<svg[^>]*\sdata-clip-to-head="(true|false)"/)?.[1];
  check(s.clipToHead === (flag ? flag === 'true' : /fade|buzz/.test(id)), `${id}: clipToHead should be ${flag ?? /fade|buzz/.test(id)}`);
  check(s.heads.includes(FITTED_BASE_HEAD), `${id} is not fitted to the base head`);
  check(typeof s.kids === 'boolean' && s.kids === /<svg[^>]*\sdata-kids="true"/.test(rawSvg) && s.heads.includes('kid') === s.kids, `${id}: fitted to the kid head only if it is marked data-kids="true"`);
  for (const head of s.heads) {
    const file = new URL(`assets/hair_fitted/${id}_${head}.svg`, root);
    if (!existsSync(file)) { check(false, `missing assets/hair_fitted/${id}_${head}.svg`); continue; }
    const svg = readFileSync(file, 'utf8');
    check(svg.includes('viewBox="0 0 512 512"') && !/transform=/.test(svg), `${id}_${head}.svg is not in the plain 512 frame`);
    for (const layer of LAYERS) check(svg.includes(`id="${layer}"`), `${id}_${head}.svg has no ${layer} layer`);
    check(svg.includes('var(--hair-color,'), `${id}_${head}.svg cannot be dyed`);
  }
}

// 2. Drawing it.
const heads = AVATAR_MANIFEST.heads.filter((h) => h.tags?.age === 'adult');
for (const id of styles) {
  for (const h of heads) {
    const name = h.file.replace(/^.*\/|\.svg$/g, '');
    const want = `hair_fitted/${id}_${FITTED_HAIR[id].heads.includes(name) ? name : FITTED_BASE_HEAD}.svg`;
    check(fittedHairFile(id, h.id) === want, `${id} on ${h.id} uses ${fittedHairFile(id, h.id)}, not ${want}`);
    const svg = characterAvatarSvg(dressFor({ head: h.id, hair: id, eyes: 'eyes_woman_02_almond', eyebrows: 'brows_woman_02_straight_soft', nose: 'nose_adult_12_tall_bridge', lips: 'lips_adult_03_full_lips', clothes: 'outfit_57_polo_shirt', makeup: [], jewelry: [], colors: { skin: '#c68642', hair: '#2b1b14' } }, { age: 30 }), { age: 30 });
    const at = (s) => svg.indexOf(s);
    const last = (s) => svg.lastIndexOf(s);  // the front hair is also drawn, flat, as its shadow on the forehead
    check(at(`${want}#hair_back`) > 0 && at(`${want}#hair_back`) < at(`${h.file}#art`), `${id} on ${h.id}: hair_back is not drawn behind the head`);
    for (const layer of LAYERS.slice(1)) check(last(`${want}#${layer}`) > at('outfit_57_polo_shirt'), `${id} on ${h.id}: ${layer} is not drawn in front`);
    check(!svg.includes(`${id}.svg`) && !/scale\(/.test(svg.slice(at(`${want}#hair_back`) - 120, at(`${want}#hair_back`))), `${id} on ${h.id} is moved again at run time`);
  }
  // A style marked clipToHead is drawn inside the head's skin, back and front; one that is not, is not clipped to it.
  const meta = FITTED_HAIR[id];
  const was = meta.clipToHead;
  for (const clip of [false, true]) {
    meta.clipToHead = clip;
    const svg = characterAvatarSvg(dressFor({ head: 'head_12_sculpted', hair: id, makeup: [], jewelry: [], colors: { skin: '#c68642', hair: '#2b1b14' } }, { age: 30 }), { age: 30 });
    const face = svg.match(/<clipPath id="(pw-face-\d+)"><use href="[^"]*heads\/sculpted\.svg#skin"\/><\/clipPath>/)?.[1];
    const wrapped = (layer) => new RegExp(`<g clip-path="url\\(#${face}\\)"><g clip-path="url\\(#pw-back-\\d+\\)"><use href="[^"]*${id}_sculpted\\.svg#${layer}"`).test(svg);
    check(!!face && wrapped('hair_back') === clip && wrapped('hair_base') === clip, `${id} with clipToHead ${clip} is ${clip ? 'not ' : ''}clipped to the head's skin`);
  }
  meta.clipToHead = was;
  // A children's style is worn on the kid head; a grown-up's style waits, and the child wears one of the older styles.
  const kid = avatarSvg({ appearance: { v: 3, inherited: { head: 'head_17_dimple_oval', skin: 'tan' }, style: { hair: id } }, seed: 'kid', age: 9 });
  if (meta.kids) check(kid.includes(`hair_fitted/${id}_kid.svg#hair_back`), `a child is not drawn with ${id}_kid.svg`);
  else check(!kid.includes('hair_fitted/') && /avatars\/hair\/hair_[a-z0-9_]+\.svg/.test(kid), `a child is drawn with the grown-up style ${id}, or with no hair`);
  const grown = avatarSvg({ appearance: { v: 3, inherited: { head: 'head_17_dimple_oval', skin: 'tan' }, style: { hair: id } }, seed: 'kid', age: 14 });
  check(grown.includes(`hair_fitted/${id}_dimple_oval.svg#hair_back`), `at 14 the person does not wear their own style ${id}`);
  check(filesFor({ head: 'head_11_pixie', hair: id, makeup: [], jewelry: [] }, { age: 30 }).includes(`./assets/hair_fitted/${id}_pixie.svg`), `the fitted file of ${id} is not preloaded`);
}

// 3. Choosing it.
for (const id of styles) {
  check(CATALOG.hair.some((h) => h.id === id), `${id} is not offered in the creator`);
  check(normalize({ v: 3, inherited: { head: 'head_12_sculpted' }, style: { hair: id } }, 'saved').style.hair === id, `a saved ${id} does not load`);
}
check(!HAIR_STYLES.some((h) => FITTED_HAIR[h.id] && !FITTED_HAIR[h.id].legacy), 'fitted styles are among the styles given out at random');
check(HAIR_STYLES.every((h) => kidsMayWear(h.id)) && styles.every((id) => kidsMayWear(id) === !!FITTED_HAIR[id].kids), 'which styles a child may wear is wrong');
// A withdrawn style is gone from the game, and a save that used it is given its replacement.
for (const [gone, kept] of Object.entries(GONE_FITTED)) {
  check(!FITTED_HAIR[gone] && !existsSync(new URL(`assets/hair_raw/${gone}.svg`, root)), `${gone} is withdrawn but still in the game`);
  check(!!FITTED_HAIR[kept], `${gone} is replaced by ${kept}, which is not a fitted style`);
  check(normalize({ v: 3, inherited: { head: 'head_12_sculpted' }, style: { hair: gone } }, 'saved').style.hair === kept, `a save with ${gone} is not given ${kept}`);
}
// One shade: no hair shape is a darker mix of the main color (lighter highlight shapes are allowed).
for (const id of styles) {
  const svg = readFileSync(new URL(`assets/hair_fitted/${id}_${FITTED_BASE_HEAD}.svg`, root), 'utf8');
  check(!/fill:color-mix\([^)]*#000\)/.test(svg), `${id} has hair shapes in a darker shade`);
}
check(FITTED_STYLES.every((s) => s.type !== 'any' || ['straight', 'wavy', 'curly', 'coily'].every((t) => fittedFor(t).includes(s))), 'a style for any texture is not offered to every texture');

// Grown-up styles (data-min-age on the raw SVG) carry their minimum age into the game, which does not offer them younger.
for (const [id, st] of Object.entries(FITTED_HAIR).filter(([, x]) => !x.legacy)) {
  const head = readFileSync(new URL(`assets/hair_raw/${id}.svg`, root), 'utf8').match(/<svg\b[^>]*>/)?.[0] ?? '';
  const want = Number(head.match(/data-min-age="(\d+)"/)?.[1] ?? 0);
  check((st.minAge ?? 0) === want && FITTED_STYLES.find((x) => x.id === id)?.minAge === want, `${id}: minimum age ${want} not carried into the game`);
}
check(FITTED_HAIR.storybook_waves?.minAge === 13, 'Storybook Waves is offered to children');
// Each style is fitted from the head it was drawn on (data-drawn-on; the base head if not given), so changing the
// base head keeps every style fitting.
for (const id of Object.keys(FITTED_HAIR).filter((x) => !FITTED_HAIR[x].legacy)) {
  const on = readFileSync(new URL(`assets/hair_raw/${id}.svg`, root), 'utf8').match(/<svg\b[^>]*>/)?.[0].match(/data-drawn-on="([a-z0-9_]+)"/)?.[1] ?? landmarks.base_head;
  check(!!landmarks[on], `${id}: drawn on ${on}, which has no landmarks`);
  const fitted = readFileSync(new URL(`assets/hair_fitted/${id}_${FITTED_BASE_HEAD}.svg`, root), 'utf8');
  check(fitted.includes(`data-fitted-from="${on}"`), `${id}: not fitted from the head it was drawn on (${on})`);
}


// Older women: from ELDER_HAIR_AGE drawn with an elder style, unless they chose their hair at the salon since.
{
  const { elderHairStyles } = await import('../js/CharacterAvatar.js');
  const { ELDER_HAIR_AGE } = await import('../js/avatar/curation.js');
  const elders = elderHairStyles('female');
  check(elders.includes('elder_low_bun'), 'Elder Low Bun is not an elder style');
  check(elders.every((id) => !!FITTED_HAIR[id] || !!CATALOG.hair.find((h) => h.id === id)), 'an elder style does not exist');
  const look = (extra = {}) => ({ v: 3, inherited: { head: 'head_13_athletic', skin: 'tan' }, style: { hair: 'layered_feathered_midi', ...extra } });
  const drawn = (age, gender, extra) => avatarSvg({ appearance: look(extra), seed: 'elder', age, gender });
  const elderly = (svg) => elders.some((id) => svg.includes(`hair_fitted/${id}_`));
  check(!elderly(drawn(ELDER_HAIR_AGE - 1, 'female')), 'a woman is drawn with an elder style before old age');
  check(elderly(drawn(ELDER_HAIR_AGE, 'female')) && elderly(drawn(90, 'female')), 'an older woman keeps a young style');
  check(!elderly(drawn(90, 'female', { keepHair: true })) && drawn(90, 'female', { keepHair: true }).includes('layered_feathered_midi'), 'an older woman who chose her hair at the salon is not drawn with it');
  // Coily hair or locs: the elder styles made for them (type 'coily'); everyone else: the general ones.
  const dressed = (texture, hair) => avatarSvg({ appearance: { v: 3, inherited: { head: 'head_13_athletic', skin: 'umber', hairTexture: texture }, style: { hair } }, seed: 'elder', age: 80, gender: 'female' });
  check(dressed('coily', 'layered_feathered_midi').includes('hair_fitted/elder_braided_bun_') && dressed('straight', 'side_part_locs').includes('hair_fitted/elder_braided_bun_'), 'an older woman with coily hair or locs is not given the coily elder style');
  for (const [tex, hair] of [['straight', 'layered_feathered_midi'], ['wavy', 'storybook_waves'], ['curly', 'center_part_waves']]) check(!dressed(tex, hair).includes('elder_braided_bun') && elders.some((id) => dressed(tex, hair).includes(`hair_fitted/${id}_`)), `an older woman with ${tex} hair is given the coily elder style, or none`);
  const menElders = elderHairStyles('male');
  check(['elder_balding_sides', 'classic_side_part', 'swept_back_waves'].every((id) => menElders.includes(id)), 'an older men\'s cut is missing from the elder men\'s styles');
  check(FITTED_STYLES.find((x) => x.id === 'classic_side_part')?.elder == null, 'Classic Side Part is kept from young men');
  check(menElders.includes('elder_twists') && !menElders.some((id) => elders.includes(id)), 'Elder Twists is not an elder men\'s style, or the lists overlap');
  check(!elderly(drawn(90, 'male')), 'an older man is drawn with an elder woman\'s style');
  check(menElders.some((id) => drawn(90, 'male').includes(`hair_fitted/${id}_`)), 'an older man keeps a young style');
  check(!menElders.some((id) => drawn(ELDER_HAIR_AGE - 1, 'male').includes(`hair_fitted/${id}_`)), 'a man is drawn with an elder style before old age');
  check(drawn(90, 'male', { keepHair: true }).includes('layered_feathered_midi'), 'an older man who chose his hair at the salon is not drawn with it');
  check(normalize(look({ keepHair: true }), 'k').style.keepHair === true, 'a salon choice in old age is not kept in the save');
}

// Men's and women's hair: every fitted style says whose it is, and generated people only get their own gender's (or unisex).
{
  const { randomAppearance, ensureStyled } = await import('../js/avatar/inherit.js');
  const { hairSuitsGender } = await import('../js/avatar/catalog.js');
  for (const [id, st] of Object.entries(FITTED_HAIR).filter(([, x]) => !x.legacy)) check(['male', 'female', 'any'].includes(st.gender), `${id}: no gender (data-gender on its raw SVG)`);
  check(FITTED_HAIR.swept_back_waves?.gender === 'male' && FITTED_HAIR.curtain_bangs_90s?.gender === 'male' && FITTED_HAIR.storybook_waves?.gender === 'female', 'a men\'s or women\'s style is tagged wrong');
  const byId = Object.fromEntries(CATALOG.hair.map((h) => [h.id, h]));
  for (let i = 0; i < 400; i++) {
    const gender = i % 2 ? 'female' : 'male';
    const hair = ensureStyled(randomAppearance(undefined, gender), gender).style.hair;
    check(hairSuitsGender(byId[hair], gender), `a generated ${gender === 'male' ? 'man' : 'woman'} was given ${hair}, a ${byId[hair]?.tags?.gender} style`);
    check(!FITTED_HAIR[hair]?.elder, `a generated person was given an elder style, ${hair}`);
  }
  // Generated people mostly get the fitted styles; a child with a 13+ style is drawn with a child's until 13.
  let fitted = 0;
  for (let i = 0; i < 400; i++) { const g = i % 2 ? 'female' : 'male'; if (FITTED_HAIR[ensureStyled(randomAppearance(undefined, g), g).style.hair]) fitted++; }
  check(fitted > 200, `only ${fitted} of 400 generated people got a fitted style`);
  const kid = (age) => avatarSvg({ appearance: { v: 3, inherited: { head: 'head_13_athletic', skin: 'tan', hairTexture: 'wavy' }, style: { hair: 'storybook_waves' } }, seed: 'kid', age, gender: 'female' });
  check(!kid(9).includes('storybook_waves') && /hair/.test(kid(9)), 'a child is drawn with a 13+ style');
  check(kid(14).includes('hair_fitted/storybook_waves_'), 'at fourteen, with the grown-up head, she is drawn with her own style');
}

// 4. Older styles anchored to every adult head (assets/hair_legacy_fit.json): drawn from their fitted file on an adult
// head, as one layer behind the head and again in front; from the older file, fitted at run time, on a child's.
const legacyConfig = JSON.parse(readFileSync(new URL('assets/hair_legacy_fit.json', root), 'utf8')).styles;
check(Object.keys(legacyConfig).sort().join() === [...legacy].sort().join(), 'assets/hair_legacy_fit.json and the hair manifest differ: run npm run fit-hair');
for (const id of legacy) {
  const s = FITTED_HAIR[id];
  check(HAIR_STYLES.some((h) => h.id === id) && !FITTED_STYLES.some((h) => h.id === id), `${id} is not kept among the older styles`);
  check(kidsMayWear(id) && !s.heads.includes('kid') && s.heads.length === heads.length, `${id}: should be fitted to every adult head and no child's`);
  for (const h of heads) {
    const name = h.file.replace(/^.*\/|\.svg$/g, '');
    const file = `hair_fitted/${id}_${name}.svg`;
    check(fittedHairFile(id, h.id) === file && existsSync(new URL(`assets/${file}`, root)), `${id} on ${h.id} is not drawn from ${file}`);
    const svg = characterAvatarSvg(dressFor({ head: h.id, hair: id, makeup: [], jewelry: [], colors: { skin: '#c68642', hair: '#2b1b14' } }, { age: 30 }), { age: 30 });
    const uses = svg.split(`${file}#hair_base`).length - 1;  // behind the head, in front, and as its shadow on the forehead
    check(uses === 3 && svg.indexOf(`${file}#hair_base`) < svg.indexOf(`${h.file}#art`), `${id} on ${h.id}: not drawn behind the head and again in front`);
  }
  // A young child (3 to 6) wears the older file itself; from 7 to 13 a child wears the hair drawn for the kid head
  // (curation.KID_HAIR) when there is one for them, and never the grown-up fitted file.
  const look = { appearance: { v: 3, inherited: { head: 'head_17_dimple_oval', skin: 'tan' }, style: { hair: id } }, seed: 'kid' };
  const young = avatarSvg({ ...look, age: 5 });
  check(!young.includes('hair_fitted/') && young.includes(`avatars/hair/${id}.svg`), `a young child with ${id} is not drawn with the older file`);
  const kid = avatarSvg({ ...look, age: 9 });
  check(!kid.includes('hair_fitted/') && (kid.includes(`avatars/hair/${id}.svg`) || /avatars\/hair\/hair_kid_/.test(kid)), `a child of 9 with ${id} wears neither it nor a kid's drawn style`);
}

if (problems.length) {
  console.log([...new Set(problems)].slice(0, 30).join('\n'));
  console.log(`${problems.length} problem(s).`);
  process.exit(1);
}
console.log(`Fitted hair is sound: ${styles.length} style(s), each drawn from its own file on ${heads.length} adult heads (${styles.filter((id) => FITTED_HAIR[id].kids).length} also for children), back layer behind the head, the rest in front.`);
