// Where faces come from: a random face for someone with no known parents,
// and a child's face mixed from two parents.
//
// These are stylised game rules for visible family resemblance, not
// genetics. Only the `inherited` half of a parent is ever read, so a dyed
// or restyled parent passes on what they were born with.
import { rng } from '../rng.js';
import { CATALOG, INHERITED_KEYS, part, stylesFor, normalize, SKIN_TONES, DEPTH, HAIR_STYLES, TWEAKS, hairSuitsGender, fittedFor, hairSuits, hairTextureOf, hash } from './catalog.js';
import { RESTING, OUTFITS, HAIR_COVERS_FACE, TEXTURES, EYE_SHAPE_TAGS } from './curation.js';
import { cleanHeritage, blendHeritage, blendRoots, featureWeights, NATURAL_HAIR, heritageDice } from './heritage.js';

const clampDepth = (d) => Math.max(0, Math.min(SKIN_TONES.length - 1, Math.round(d)));
const toneAt = (depth) => SKIN_TONES.find((t) => t.depth === clampDepth(depth)).id;
const weighted = (table) => rng.weighted(Object.keys(table), (k) => table[k]);
const FOLDER = { eyes: 'eyes', brows: 'eyebrows', nose: 'noses', lips: 'lips' };
/** The options a random face is drawn from: resting faces only, never expressions. */
/** Vitiligo: how often anyone has it, how often a child of a parent who has it does, and how many patterns there are. */
const VITILIGO = { anyone: 0.01, family: 0.07, patterns: 6 };
/** How often someone with skin deeper than golden is born with freckles (on lighter skin it is 0.14). */
const DEEP_FRECKLES = 0.02;
/** The marks other than freckles, with how often someone is born with each. */
const OTHER_MARKS = [['mole_lip_left', 0.02], ['mole_lip_right', 0.02], ['mole_cheek', 0.025], ['mole_eye', 0.015], ['mole_chin', 0.015],
  ['birthmark_cheek', 0.012], ['birthmark_forehead', 0.012], ['dimples', 0.1]];
/** A roll in [0, 1) for one mark, from one random draw shared by all of them. */
const rollFrom = (u, id) => hash(`${u}:${id}`) / 4294967296;
const pool = (key) => (FOLDER[key] ? CATALOG[key].filter((x) => RESTING[FOLDER[key]].includes(x.id)) : CATALOG[key]);

/**
 * A face with no parents to take after. With a heritage (js/avatar/heritage.js), skin, hair and eye color are drawn from
 * its leanings, near `skinDepthHint` (a relative's skin depth) when there is one; without, hair and eye color lean with
 * skin depth, as before heritage.
 */
export function randomInherited(skinDepthHint, heritage) {
  const her = cleanHeritage(heritage);
  if (her) return heritageInherited(skinDepthHint, her);
  const depth = skinDepthHint == null ? rng.int(0, SKIN_TONES.length - 1) : clampDepth(skinDepthHint + rng.int(-1, 1));
  const g = {};
  for (const key of INHERITED_KEYS) g[key] = rng.pick(pool(key)).id;
  g.skin = toneAt(depth);
  g.hairColor = depth >= DEPTH.bronze ? weighted({ black: 70, dark_brown: 26, brown: 4 })
    : depth >= DEPTH.golden ? weighted({ black: 38, dark_brown: 34, brown: 20, light_brown: 8 })
      : weighted({ black: 8, dark_brown: 20, brown: 24, light_brown: 16, auburn: 6, ginger: 5, dark_blonde: 11, blonde: 10 });
  g.hairTexture = depth >= DEPTH.chestnut ? weighted({ coily: 62, curly: 30, wavy: 8 })
    : depth >= DEPTH.olive ? weighted({ straight: 30, wavy: 30, curly: 28, coily: 12 })
      : weighted({ straight: 46, wavy: 34, curly: 18, coily: 2 });
  g.eyeColor = depth >= DEPTH.tan ? weighted({ dark_brown: 70, brown: 26, hazel: 3, amber: 1 })
    : depth >= DEPTH.sand ? weighted({ dark_brown: 34, brown: 38, hazel: 14, amber: 6, green: 5, gray: 3 })
      : weighted({ dark_brown: 8, brown: 26, hazel: 16, amber: 4, green: 14, blue: 24, gray: 8 });
  // Most faces are as drawn; some have eyes a little wider set, a bigger nose, and so on.
  g.tweaks = Object.fromEntries(TWEAKS.map((k) => [k.id, rng.chance(0.3) ? rng.pick([-1, 1]) : 0]));
  g.marks = [];
  if (depth <= DEPTH.golden && rng.chance(0.14)) g.marks.push(rng.chance(0.3) ? 'dense_freckles' : 'freckles');
  // A mole, a birthmark or dimples, now and then: each from the one draw the beauty mark once took (rollFrom), so the
  // rest of the game's random draws come out as they always did.
  const u = rng.next();
  for (const [id, p] of OTHER_MARKS) if (rollFrom(u, id) < p) g.marks.push(id);
  // Vitiligo, now and then (VITILIGO), in one of its patterns.
  if (rollFrom(u, 'vitiligo') < VITILIGO.anyone) g.marks.push(`vitiligo_${1 + Math.floor(rollFrom(u, 'pattern') * VITILIGO.patterns)}`);
  // Freckles on deeper skin, rarely (DEEP_FRECKLES), from the same draw.
  if (depth > DEPTH.golden && rollFrom(u, 'freckles') < DEEP_FRECKLES) g.marks.unshift(rollFrom(u, 'dense') < 0.3 ? 'dense_freckles' : 'freckles');
  // The skin's surface, picked from the face already drawn rather than the game's dice (so no other roll moves).
  const t = textureHash(`${g.head}|${g.eyes}|${g.nose}|${g.lips}|${g.skin}`) % 20;
  g.skinTexture = t < 12 ? 'smooth' : t < 17 ? 'pores' : 'textured';
  return g;
}

/**
 * randomInherited for someone of a known heritage: drawn exactly as anyone else (the same rolls of the game's dice), then
 * given the skin, hair and eye colors and hair texture of their heritage, drawn with heritage's own dice.
 */
function heritageInherited(skinDepthHint, her) {
  const g = randomInherited(skinDepthHint);
  const dice = heritageDice(`face:${Object.keys(her).join(',')}`);
  const draw = (key, values, near) => {
    const w = featureWeights(her, key, values);
    return dice.weighted(values, (v) => w[v] * (near ? near(values.indexOf(v)) : 1));
  };
  // A relative's skin pulls a new family member's toward it (a shade or two either way), within their own heritage.
  const near = skinDepthHint == null ? null : (i) => Math.exp(-((i - skinDepthHint) ** 2) / 2);
  g.skin = draw('skin', SKIN_TONES.map((t) => t.id), near);
  g.hairColor = draw('hairColor', NATURAL_HAIR);
  g.hairTexture = draw('hairTexture', TEXTURES);
  g.eyeColor = draw('eyeColor', ['dark_brown', 'brown', 'hazel', 'amber', 'green', 'blue', 'gray']);
  // The eye shape: each weighs 1, plus 3 for each share of the heritage among those it is common in (curation.EYE_SHAPE_TAGS).
  const shapes = Object.entries(EYE_SHAPE_TAGS);
  const eyeW = Object.fromEntries(shapes.map(([shape, tags], i) => [RESTING.eyes[i], 1 + 3 * tags.reduce((t, h) => t + (her[h] ?? 0), 0)]));
  g.eyes = dice.weighted(RESTING.eyes, (id) => eyeW[id]);
  g.heritage = her;
  // Freckles were rolled for the skin first drawn: on deeper skin they are rare (DEEP_FRECKLES), so they are rolled again.
  if (part('skin', g.skin).depth > DEPTH.golden) {
    g.marks = g.marks.filter((m) => !/freckles/.test(m));
    const roll = (k) => hash(`${g.skin}:${g.eyes}:${g.nose}:${g.lips}:${k}`) / 4294967296;
    if (roll('freckles') < DEEP_FRECKLES) g.marks.unshift(roll('dense') < 0.3 ? 'dense_freckles' : 'freckles');
  }
  return g;
}

/** How often a generated person is given one of the fitted hairstyles rather than an older one. */
const FITTED_SHARE = 0.7;

/** A first haircut that suits the texture and the gender, and something to wear. */
export function defaultStyle(inherited, gender) {
  const longOk = rng.chance(0.25);
  // Only styles for their own gender (or unisex ones): men's cuts go to men, women's to women; mostly long hair on women
  // is fine, on men only now and then. The fitted styles (assets/hair_fitted/) are given most of the time; the elder ones
  // only come with old age (elderHair), and a 13+ style is drawn as a child's (childHair) until then.
  const pool = (list) => {
    const own = list.filter((s) => !HAIR_COVERS_FACE.includes(s.id) && hairSuitsGender(s, gender));
    const leaning = gender === 'male' ? own.filter((s) => longOk || s.tags.length !== 'long') : own;
    return leaning.length ? leaning : own;
  };
  const fitted = pool(fittedFor(inherited.hairTexture).filter((s) => !s.elder));
  const older = pool(stylesFor(inherited.hairTexture));
  const hairPool = fitted.length && (!older.length || rng.chance(FITTED_SHARE)) ? fitted : older.length ? older : stylesFor(inherited.hairTexture);
  const wardrobe = [...OUTFITS.any, ...(gender === 'female' ? OUTFITS.female : gender === 'male' ? OUTFITS.male : [])];
  return { hair: rng.pick(hairPool.length ? hairPool : HAIR_STYLES).id, hairDye: null, glasses: null, makeup: null, lipColor: null,
    jewelry: [], outfit: rng.pick(wardrobe), outfitColor: null, hat: null };
}

/** A complete appearance for someone with no known parents (of a heritage, when one is given). */
export function randomAppearance(skinDepthHint, gender, heritage) {
  const inherited = randomInherited(skinDepthHint, heritage);
  // Mouths are anyone's; the roll a man's mouth once took is still made, so the rest comes out the same.
  if (gender === 'male') inherited.lips = rng.pick(CATALOG.lips.filter((x) => RESTING.lips.includes(x.id))).id;
  const style = defaultStyle(inherited, gender);
  // Glasses, while there are any (they are being redrawn): the roll is made either way, so the rest comes out the same.
  const frames = CATALOG.glasses.filter((g) => !/star|visor/.test(g.id));
  if (rng.chance(0.14)) style.glasses = rng.pick(frames.length ? frames : [null])?.id ?? null;
  // Facial hair has been taken out of the game. The roll that used to choose a man's beard is still made, and its result
  // ignored, so everyone else generated from the same random numbers turns out as before.
  if (gender === 'male' && rng.chance(0.3)) rng.pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  if (gender === 'female' && rng.chance(0.35)) style.jewelry = [rng.pick(CATALOG.jewelry.filter((j) => j.tags.kind === 'ears')).id];
  return { v: 3, inherited, style };
}

/** A small string hash (FNV-1a), for choices that must not use the game's dice. */
function textureHash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

/**
 * A child's appearance from up to two parents' appearances (any saved
 * version, or missing). Each feature comes from one parent or the other,
 * with a small chance of something neither has. Skin lands between the
 * parents' tones. The result is generated once and saved on the child.
 * `style.hair` is left null: call ensureStyled once the child's gender is known.
 */
export function inheritAppearance(a, b) {
  const one = a ? normalize(a, 'parent-a').inherited : null;
  const two = b ? normalize(b, 'parent-b').inherited : null;
  const depthOf = (g) => part('skin', g.skin).depth;
  const pa = one ?? randomInherited(two ? depthOf(two) : undefined, two?.heritage);
  const pb = two ?? randomInherited(depthOf(pa), pa.heritage);

  const g = {};
  for (const key of INHERITED_KEYS) {
    g[key] = rng.chance(0.06) ? rng.pick(pool(key)).id : rng.pick([pa[key], pb[key]]);
  }
  // Skin: between the parents, a shade either way now and then.
  const [lo, hi] = [Math.min(depthOf(pa), depthOf(pb)), Math.max(depthOf(pa), depthOf(pb))];
  const between = (depthOf(pa) + depthOf(pb)) / 2 + (rng.chance(0.35) ? rng.pick([-1, 1]) : rng.chance(0.5) ? 0.5 : -0.5) * (lo === hi ? 0.6 : 1);
  g.skin = toneAt(Math.max(lo - 1, Math.min(hi + 1, between)));
  // Hair and eye color and texture never appear from nowhere as often as shapes do.
  for (const key of ['hairColor', 'eyeColor']) if (!rng.chance(0.04)) g[key] = rng.pick([pa[key], pb[key]]);
  g.hairTexture = childTexture(pa.hairTexture, pb.hairTexture);
  // Proportions run in families too.
  g.tweaks = Object.fromEntries(TWEAKS.map((k) => [k.id, rng.pick([pa.tweaks?.[k.id] ?? 0, pb.tweaks?.[k.id] ?? 0])]));
  // The skin's surface, like one parent's or the other's (picked from the child's own face, not the game's dice).
  g.skinTexture = [pa.skinTexture ?? 'smooth', pb.skinTexture ?? 'smooth'][textureHash(`${g.head}|${g.nose}|${g.skin}`) % 2];
  // Freckles have a draw each; the other marks share one (rollFrom), so there are as many draws as there always were.
  const odds = (id) => { const n = (pa.marks?.includes(id) ? 1 : 0) + (pb.marks?.includes(id) ? 1 : 0); return n === 2 ? 0.8 : n === 1 ? 0.5 : 0.03; };
  g.marks = ['freckles', 'dense_freckles'].filter((id) => rng.chance(odds(id)));
  const u = rng.next();
  for (const { id } of CATALOG.marks) if (!/freckles|vitiligo/.test(id) && rollFrom(u, id) < odds(id)) g.marks.push(id);
  // Vitiligo runs in families, but not as a pattern: more often with a parent who has it, and in a pattern of its own.
  const vit = [pa, pb].some((p) => p.marks?.some((m) => /^vitiligo_/.test(m)));
  if (rollFrom(u, 'vitiligo') < (vit ? VITILIGO.family : VITILIGO.anyone)) g.marks.push(`vitiligo_${1 + Math.floor(rollFrom(u, 'pattern') * VITILIGO.patterns)}`);
  // Half of each parent's heritage (none is recorded where neither parent's is known).
  const her = blendHeritage(pa.heritage, pb.heritage);
  if (her) g.heritage = her;
  // And both parents' roots (the places the family comes from).
  const roots = blendRoots(pa.roots, pb.roots);
  if (roots.length) g.roots = roots;
  return { v: 3, inherited: g, style: { hair: null, hairDye: null, glasses: null, makeup: null, lipColor: null, jewelry: [], outfit: null, outfitColor: null, hat: null } };
}

/** Gives a newly made character a haircut and clothes if they have none yet. Changes and returns the appearance. */
/**
 * A child's hair texture, from the textures their parents were born with. Textures lie on a line, straight, wavy, curly,
 * coily: a child's can be like either parent or fall between them (straight and curly parents can have a wavy-haired
 * child), and now and then a step beyond either.
 *   same texture:      that texture about 6 times in 7, otherwise the one next to it
 *   straight + curly:  straight ~30%, wavy ~33%, curly ~28%, coily ~10%
 *   straight + coily:  about a quarter each
 */
export function childTexture(a, b) {
  const i = TEXTURES.indexOf(a); const j = TEXTURES.indexOf(b);
  if (i < 0 || j < 0) return TEXTURES[Math.max(i, j, 0)];
  const mid = (i + j) / 2;
  const spread = 0.55 + Math.abs(i - j) * 0.35;
  const weights = TEXTURES.map((_, t) => Math.exp(-((t - mid) ** 2) / (2 * spread * spread)) + (t === i || t === j ? 0.15 : 0));
  return rng.weighted(TEXTURES, (t) => weights[TEXTURES.indexOf(t)]);
}

/**
 * Keeps someone's hairstyle in the texture their hair shows (hairTextureOf: their own, or a salon treatment's). A style
 * of another texture (a treatment grown out, a child grown up, an older save) is changed for one of theirs: the same
 * length if there is one, for their gender, the same one each time for the same person and style. Changes `appearance`.
 * @returns {boolean} whether the hairstyle changed
 */
export function fitHairToTexture(appearance, gender, seed = 'x') {
  const st = appearance?.style;
  if (!st?.hair || !appearance.inherited) return false;
  const texture = hairTextureOf(appearance);
  if (hairSuits(st.hair, texture)) return false;
  const was = part('hair', st.hair);
  const theirs = [...stylesFor(texture), ...fittedFor(texture).filter((h) => !h.elder)].filter((h) => hairSuitsGender(h, gender) && !HAIR_COVERS_FACE.includes(h.id));
  const sameLength = theirs.filter((h) => h.tags?.length === was?.tags?.length);
  const list = sameLength.length ? sameLength : theirs;
  if (!list.length) return false;
  st.hair = list[hash(`${seed}:${st.hair}:${texture}`) % list.length].id;
  return true;
}

export function ensureStyled(appearance, gender) {
  if (appearance?.inherited && !appearance.style?.hair) {
    const kept = Object.fromEntries(Object.entries(appearance.style ?? {}).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)));
    appearance.style = { ...defaultStyle(appearance.inherited, gender), ...kept };
  }
  return appearance;
}

/** A copy that shares nothing with the original. */
export const cloneAppearance = (a) => JSON.parse(JSON.stringify(a));
