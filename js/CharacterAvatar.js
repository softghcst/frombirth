// CharacterAvatar: a portrait stacked from the SVG parts in assets/avatars/ and the head shapes in assets/heads/.
//
// Every part file has been normalized onto one 512x512 frame by
// scripts/build-avatar-manifest.py, so parts are stacked without any
// positioning here. Each layer is an SVG <use> pointing at the part's file
// (`file.svg#art`): the browser fetches each file once and caches it, and
// the color variables set on the portrait (--skin-color, --hair-color, ...)
// reach into the referenced artwork.
//
// Layers, back to front:
//   back hair, head, make-up (clipped to the head), aging, eyes, eyebrows,
//   nose, lips, clothes, necklaces, front hair, earrings and
//   piercings, glasses, hat or crown, emotions.
// Hair is drawn twice: the whole style behind the head, and the part above
// the jaw again in front, so a fringe falls over the forehead while long
// lengths fall behind the shoulders and the outfit. A style from the fitting
// pipeline (assets/hair_fitted/, see fittedHairFile) is already split: its
// hair_back layer is drawn behind the head and its other layers in front.
//
// Three ways to use it:
//   characterAvatarSvg(look, ctx)        -> markup string (what the game's screens use)
//   createCharacterAvatar(look, ctx)     -> an <svg> element
//   new CharacterAvatar(el, look, ctx)   -> mounted in `el`; .update(look, ctx) redraws
//
// `look` is a resolved look (see resolveLook in js/avatar/catalog.js):
//   { head, eyes, eyebrows, nose, lips, hair, makeup: [], jewelry: [], glasses, clothes, hat, crown, emotion,
//     colors: { skin, hair, brow, eye, lip, blush, outfit } }
// `ctx` describes the moment: { age, gender, mood, jailed, royal: { rank }, career: { id, level }, label }.
import { BABY_HAIR_FIT } from './avatar/babyHairFit.js';
import { KID_HAIR_FIT } from './avatar/kidHairFit.js';
import { CHILD_CLOTHES_FIT, CHILD_NECKLINE } from './avatar/childClothesFit.js';
import { CLOTHES_SNAP } from './avatar/clothesSnap.js';
import { PART_BY_ID, AVATAR_TEMPLATE as T } from './avatarManifest.js';
import { mixHex } from './avatar/color.js';
import { skinOverlayMarkup, textureMarkup } from './avatar/skinOverlay.js';
import { hairFit, frameFor } from './avatar/hairFit.js';
import { HAIR_TOPS } from './data/hairTops.js';
import { FITTED_HAIR, FITTED_BASE_HEAD, kidsMayWear } from './avatar/fittedHair.js';
import { FITTED_CLOTHES } from './avatar/fittedClothes.js';
import { noseFit, mouthFit } from './avatar/featureFit.js';
import { babyEyes, PACIFIER, ROYAL, CROWN_SEATS, CAREER_DRESS, PRISON, EXPRESSION, ELDER_BROWS, ELDER_HAIR, ELDER_HAIR_AGE, HAIR_TYPE, BABY_BROWS, RESTING, LOW_MOOD } from './avatar/curation.js';

/** Where the part files are, relative to the page (works from the site root on GitHub Pages). */
export const AVATAR_BASE = './assets/'; // manifest paths are relative to assets/ (heads/, avatars/<part>/)
const href = (id) => (PART_BY_ID[id] ? `${AVATAR_BASE}${PART_BY_ID[id].file}#art` : null);

/** A head's plain name, as the hair pipeline knows it: 'head_17_dimple_oval' -> 'dimple_oval' (from assets/heads/dimple_oval.svg). */
const headName = (headId) => PART_BY_ID[headId]?.file.replace(/^.*\/|\.svg$/g, '') ?? null;

/**
 * A hairstyle from the fitting pipeline (scripts/fit_hair.py) comes ready-made for each head, as
 * assets/hair_fitted/<style>_<head>.svg, drawn in that head's own coordinates: no fitting is done here.
 * -> its file, relative to AVATAR_BASE, or null for any other hairstyle. A head the style was not fitted
 * to is given the base head's version.
 */
export function fittedHairFile(hairId, headId) {
  const style = FITTED_HAIR[hairId];
  if (!style) return null;
  // An older style anchored to the adult heads is drawn from its older file anywhere else (a child's head).
  if (style.legacy && !style.heads.includes(headName(headId))) return null;
  const head = style.heads.includes(headName(headId)) ? headName(headId) : FITTED_BASE_HEAD;
  return `hair_fitted/${hairId}_${head}.svg`;
}
/**
 * A fitted file's layers: hair_back goes behind the head, the rest in front of the face. A style marked
 * clipToHead (a buzz cut or fade) is clipped to this head's skin, the same shape make-up is clipped to,
 * so it hugs the skull exactly on every head and nothing stands off it.
 */
const FITTED_BACK = ['hair_back'];
const FITTED_FRONT = ['hair_base', 'hair_bangs', 'hair_lines'];

/** Where the jaw is on the template face: hair above this line is drawn again in front of the face. */
const FRONT_HAIR_CUT = 404;
/**
 * Kid hairstyles drawn in front of the face only above a higher line (512 frame): their sides hang down beside the jaw,
 * where their inner outline would lie on the face's and show as stray lines. Below it they are drawn behind the head.
 */
const KID_HAIR_FRONT = { hair_kid_girl_wavy_06_half_up_bow: 352 };
/** Under a hat, hair above this line is hidden; bulky styles lose everything above the ears. */
const HAT_LINE = 262;
const BULKY_HAT_LINE = 316;

/** A hairstyle's texture type ('any', 'straight', 'wavy', 'curly', 'coily', 'locs', 'braids'). */
const styleType = (id) => FITTED_HAIR[id]?.type ?? HAIR_TYPE[id] ?? 'any';
/**
 * The hairstyles older women or men are drawn with (curation.ELDER_HAIR, and fitted styles marked data-elder="female" or
 * "male", or data-elder-ok for styles worn young or old). With a texture, only those for it: someone with coily hair, or wearing locs, gets the elder styles made for
 * coily hair and locs (type 'coily') when there are any for their gender; everyone else gets the general ones (type 'any').
 */
export function elderHairStyles(gender = 'female', texture) {
  const all = [...new Set([...(ELDER_HAIR[gender] ?? []), ...Object.values(FITTED_HAIR).filter((s) => s.elder === gender || s.elderOk === gender).map((s) => s.id)])];
  if (!texture) return all;
  const own = all.filter((id) => styleType(id) === texture);
  return own.length ? own : all.filter((id) => styleType(id) === 'any');
}
/** The elder group a person's hair falls in: 'coily' for coily hair or locs, otherwise 'any'. */
const elderGroup = (hair, texture) => (texture === 'coily' || ['coily', 'locs'].includes(styleType(hair)) ? 'coily' : 'any');
/**
 * The hair a person is drawn with in old age: from ELDER_HAIR_AGE a woman's or man's style becomes an elder one for their
 * gender and hair (always the same one for the same style), unless it already is one, they are bald, there is none for
 * them yet, or they chose their hair at the salon since (keepHair).
 */
export function elderHair(hair, { age = 25, gender, keepHair = false, texture } = {}) {
  if (!['female', 'male'].includes(gender) || age < ELDER_HAIR_AGE || keepHair || !hair) return hair;
  if (elderHairStyles(gender).includes(hair)) return hair;
  const list = elderHairStyles(gender, elderGroup(hair, texture));
  if (!list.length) return hair;
  return list[[...hair].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 13) % list.length];
}

/** The stage of life a portrait shows. */
/**
 * The stages of a face. Babies (0-2) and toddlers (3-6) share one head; a baby has a binky for a mouth and a baby's
 * hair, a toddler a mouth and a child's hairstyle. Kids (7-13) have the kid head; the grown-up heads come at 14.
 */
export function ageStage(age = 25) {
  if (age < 3) return 'baby';
  if (age < 7) return 'toddler';
  if (age < 14) return 'kid';
  if (age < 50) return 'adult';
  return 'older';
}
/**
 * How a crown is worn (crownAt). The middle of its lower edge (its seat: CROWN_SEATS, in the crown art's 512 frame)
 * goes a little below the top of the hair (`dip`), so the band wraps the head the way a worn crown does, rather than
 * balancing on the top of it. On very tall hair it rides no more than `lift` above the skull, in front of the hair,
 * and it never leaves the picture. `scale`: its size against the width of the head, by age.
 */
const CROWN = { seat: 176, height: 132, dip: 36, lift: 34, scale: { baby: 0.9, toddler: 1, kid: 1.15, adult: 1.3, older: 1.3 } };
/** Make-up and lipstick are worn from this age (the editor offers them from it too). */
export const MAKEUP_AGE = 16;
const STAGE_HEAD = { baby: 'head_00_toddler', toddler: 'head_00_toddler', kid: 'head_00_kid' };

/** A born-with mark (catalog.MARKS) as drawn for a baby's, toddler's or child's face: each has its own file for each. */
const markFor = (file, stage) => file.replace(/^mark_adult_/, `mark_${stage}_`);

/** Lines that come with age, from fifty on. */
const AGING = [[55, 'aging_01_smile_lines'], [66, 'aging_02_crows_feet'], [78, 'aging_03_forehead_lines']];

/**
 * What the portrait actually wears at this moment: work clothes, royal dress,
 * prison orange, or the person's own outfit; and what hair, make-up and
 * jewelry suit their age.
 */
export function dressFor(look, ctx = {}) {
  const age = ctx.age ?? 25;
  const stage = ageStage(age);
  const gender = ctx.gender === 'female' ? 'female' : 'male';
  const out = { ...look, makeup: [...(look.makeup ?? [])], jewelry: [...(look.jewelry ?? [])], aging: [] };
  out.head = STAGE_HEAD[stage] ?? look.head;
  const young = stage === 'baby' || stage === 'toddler';
  if (young) {
    // A baby has a baby's hair; from 3, a child's hairstyle (a grown-up's waits until 14, as for a kid).
    out.hair = stage === 'baby' ? look.babyHair ?? null : look.kidHairChosen || (out.hair && !kidsMayWear(out.hair)) ? look.kidHair ?? null : out.hair;
    out.makeup = (look.marks ?? []).map((m) => markFor(m, stage));
    out.jewelry = []; out.glasses = null; out.hat = null; out.beard = null;
    out.eyebrows = BABY_BROWS;
    // A baby (under 3): a binky in place of the mouth, blue for a boy and pink for a girl (--binkie-color).
    if (stage === 'baby') { out.pacifier = PACIFIER.id; out.lips = null; }
    out.eyes = babyEyes(out.eyes, gender);  // and round, open eyes: a girl's with lashes, a boy's without (curation.BABY_EYES_BY_GENDER)
  } else if (stage === 'kid') {
    out.eyes = babyEyes(out.eyes, gender);  // children keep the round toddler eyes (curation.BABY_EYES) until the grown-up head at 14
    if (look.kidDrawnEyes) out.eyes = look.kidDrawnEyes;  // or eyes drawn for the kid head (curation.KID_EYES), when there are some
    if (look.kidDrawnBrows) out.eyebrows = look.kidDrawnBrows;  // and brows drawn for it (curation.KID_BROWS)
    if (look.kidDrawnNose) out.nose = look.kidDrawnNose;  // and the kid drawings of their nose
    if (look.kidDrawnLips) out.lips = look.kidDrawnLips;  // and mouth
    // A grown-up's hairstyle waits until 14 (the kid head lasts to 13): until then the child wears the one picked for them (resolveLook's kidHair).
    if (look.kidHairChosen || (out.hair && !kidsMayWear(out.hair))) out.hair = look.kidHair ?? null;  // or the one chosen for their childhood
    // Hair drawn for the kid head (curation.KID_HAIR), once there is some for this child's gender and hair: worn in place of
    // any other style, unless they are bald, already wear one of them, or a style was chosen for their childhood.
    if (out.hair && look.kidDrawnHair && !look.kidHairChosen && !/^hair_kid_/.test(out.hair)) out.hair = look.kidDrawnHair;
    out.makeup = (look.marks ?? []).map((m) => markFor(m, stage));
    out.jewelry = out.jewelry.filter((j) => /stud/.test(j));
    // Children's clothes until 14, when the kid head ends: never a grown-up's outfit (resolveLook's kidClothes).
    out.clothes = look.kidClothes ?? null;
    out.beard = null;
  } else if (age < MAKEUP_AGE) {
    // A teenager has a grown-up's face but wears no make-up until MAKEUP_AGE: only their own marks show.
    out.makeup = [...(look.marks ?? [])];
  } else {
    out.makeup = [...new Set([...(look.marks ?? []), ...out.makeup])];
  }
  if (stage === 'older') {
    out.aging = AGING.filter(([from]) => age >= from).map(([, id]) => id);
    if (age >= 84 && (ctx.face ?? gender) === 'male' && out.eyebrows && !look.keepBrows) out.eyebrows = ELDER_BROWS;
    out.hair = elderHair(out.hair, { age, gender: ctx.face ?? gender, keepHair: look.keepHair, texture: look.hairTexture });  // an older person's hair (curation.ELDER_HAIR)
  }
  // Clothes: prison, then crown, then work, then the person's own.
  if (young) out.clothes = look.babyClothes ?? null;
  const rank = ctx.royal?.rank;
  if (ctx.jailed) { if (PRISON) out.clothes = PRISON; out.hat = null; out.crown = null; }
  else if (rank && ['monarch', 'heir', 'royal'].includes(rank)) {
    // Under 18, nothing from the grown-up wardrobe (ROYAL.grownOnly).
    const minor = age < 18;
    const pick = (grown, child, list) => { const x = minor ? child ?? list.find((o) => !ROYAL.grownOnly.includes(o)) : grown ?? list[0]; return minor && ROYAL.grownOnly.includes(x) ? list.find((o) => !ROYAL.grownOnly.includes(o)) : x; };
    // A royal child (under 14, the kid head) wears children's clothes too (none drawn yet); royal dress begins at 14.
    const dress = young ? look.royalBabyClothes ?? ROYAL.outfits.baby[0] ?? null : stage === 'kid' ? ((rank === 'heir' && ROYAL.outfits.kidHeir?.[gender]) || ((ROYAL.outfits.kid[gender]?.includes(look.royalKidClothes) ? look.royalKidClothes : ROYAL.outfits.kid[gender]?.[0]) ?? look.kidClothes ?? null)) : rank === 'monarch' ? pick(look.monarchOutfit, look.monarchOutfitYoung, ROYAL.outfits.monarch[gender] ?? ROYAL.outfits.monarch.male)
      : pick(look.royalOutfit, look.royalOutfitYoung, ROYAL.outfits[gender]);
    // No royal dress drawn for their age (a royal teen, while all of it is grown-up dress): their own clothes.
    out.clothes = dress === undefined ? out.clothes : dress;
    out.crown = stage === 'adult' || stage === 'older' ? (rank === 'monarch' && gender === 'female' && ctx.royal.imperial ? ROYAL.crowns.empress : rank === 'monarch' && ctx.royal.imperial && gender !== 'female' && ctx.royal.sovereign ? ROYAL.crowns.emperor : rank === 'monarch' && ctx.royal.sovereign ? (ctx.royal.powerful ? ROYAL.crowns.obsidian : gender === 'female' ? ROYAL.crowns.queen : ROYAL.crowns.sovereign) : ROYAL.crowns[rank]?.[gender] ?? ROYAL.crowns.child) : rank === 'heir' ? (gender === 'female' ? ROYAL.crowns.crownPrincess : ROYAL.crowns.crownPrince) : rank !== 'monarch' && gender === 'female' ? ROYAL.crowns.princess : ROYAL.crowns.child;
    out.hat = null;
  } else if (rank === 'noble' && stage === 'kid') {
    // A noble child: smart, but nothing that reads as a prince's or princess's (ROYAL.outfits.nobleKid).
    const list = ROYAL.outfits.nobleKid[gender] ?? [];
    out.clothes = (list.includes(look.nobleKidClothes) ? look.nobleKidClothes : list[0]) ?? out.clothes;
  } else if (rank === 'noble' && (stage === 'adult' || stage === 'older')) {
    out.crown = ROYAL.crowns.noble;
    const titled = ROYAL.outfits.nobleByTitle[ctx.royal?.title]?.[gender];
    if (age >= 18 && titled) out.clothes = titled[0];
    else if (age >= 18 && ROYAL.outfits.noble[gender]) out.clothes = look.nobleOutfit && ROYAL.outfits.noble[gender].includes(look.nobleOutfit) ? look.nobleOutfit : ROYAL.outfits.noble[gender][0];
  } else if (ctx.career?.id && CAREER_DRESS[ctx.career.id] && !young && stage !== 'kid') {
    const d = CAREER_DRESS[ctx.career.id];
    const pick = d.senior && (ctx.career.level ?? 0) >= d.senior.level ? d.senior : d;
    if (pick.outfit) out.clothes = pick.outfit;
    if (pick.hat) out.hat = pick.hat;
  }
  // Mood shows in the face.
  const mood = ctx.mood ?? 60;
  if (ctx.emotion) out.emotion = ctx.emotion;
  // Sad brows and crying eyes are never a resting face: they appear only while something sad is weighing on the person.
  if (mood <= LOW_MOOD.sad && !young && out.eyebrows) out.eyebrows = EXPRESSION.sadBrows;
  if (mood <= LOW_MOOD.crying && stage !== 'baby') out.eyes = EXPRESSION.crying;
  return out;
}

/** The part of an outfit's 512 x 512 drawing the clothes fill. */
const OUTFIT_PHOTO_BOX = '40 420 432 152';
let serial = 0;
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const use = (id, extra = '') => { const h = href(id); return h ? `<use href="${h}"${extra}/>` : ''; };
/** An outfit, from the copy fitted to this head's neck where there is one (scripts/fit-clothes.mjs). */
const clothesLayer = (id, headId, extra = '') => {
  const head = headName(headId);
  return id && FITTED_CLOTHES[id]?.includes(head) ? `<use href="${AVATAR_BASE}clothes_fit/${id}__${head}.svg#art"${extra}/>` : use(id, extra);
};
/**
 * A picture of an outfit on its own, as in a shop: the clothes without anyone in them, in the color given (a hex, or
 * null for the outfit's own). For the outfit choices in the appearance editor and at the salon.
 */
export function outfitPhoto(id, hex = null, label = '') {
  const h = href(id);
  if (!h) return '';
  const color = hex ? ` style="--outfit-color:${esc(hex)}"` : '';
  return `<svg class="outfit-photo" viewBox="${OUTFIT_PHOTO_BOX}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(label || PART_BY_ID[id]?.label || id)}"${color}><use href="${h}"/></svg>`;
}
/**
 * An outfit fitted to the body (scripts/snap-clothes.mjs): shrunk about the middle of its top edge, where it meets the
 * neck, and moved down, on top of the usual placement under the chin.
 */
/** Children's clothes, drawn on a template of the child's own head (assets/clothes_templates/): already in place, drawn as they are. */
const ASDRAWN = /^outfit_(baby|kid)_/;
/** A baby's or a kid's hair, drawn on the baby or kid template: placed as drawn. */
const BABY_HAIR_DRAWN = /^hair_(baby|kid)_/;
/** A child's outfit worn a little wider or taller than drawn, to cover the shoulders (scripts/fit-child-clothes.mjs). */
const childFit = (id) => {
  const k = CHILD_CLOTHES_FIT[id];
  const n = CHILD_NECKLINE[/^outfit_kid_/.test(id) ? 'kid' : 'baby'];
  return k && n ? ` transform="translate(${n.x} ${n.y}) scale(${k.sx} ${k.sy}) translate(${-n.x} ${-n.y})"` : '';
};
const snapped = (id, tf = '', headId = null) => {
  const k = CLOTHES_SNAP[id];
  // Measured against the grown-up bodies only: a child's shoulders are shaped differently, so a child wears it as drawn.
  if (!k || !tf || PART_BY_ID[headId]?.tags?.age !== 'adult') return tf;
  const top = T.clothesTop;
  return `${tf.slice(0, -1)} translate(256 ${top}) scale(${k.s}) translate(-256 ${-top}) translate(0 ${n1(k.dy / k.s)})"`;
};

/** What one step of each personal adjustment changes. Steps run from -2 to 2. */
export const TWEAK_STEP = { size: 0.09, gap: 4, height: 5 };
/** Every face's eyes are set this far further apart than the artwork draws them (template units, each side). */
const EYE_APART = 3;

// Younger faces: features a little smaller for the size of the head, and set a little lower.
/**
 * Faces at each stage of childhood, as sizes against a grown-up's face on the same head. k is the face as a whole
 * (and anything not listed); a baby's and toddler's are big-eyed and cute: big eyes set wide and low, soft brows, a
 * button nose, and a binkie (mouth) that reads. drop moves the features down the face; apart (template units)
 * sets each eye further out; browUp (template units) lifts the brows clear of the big eyes.
 */
const STAGE_FEATURES = {
  baby: { k: 0.74, eye: 1.2, brow: 0.9, nose: 0.75, mouth: 1.25, drop: 0.07, apart: 9, browUp: 11 },
  toddler: { k: 0.82, eye: 1.12, brow: 0.92, nose: 0.8, mouth: 1.15, drop: 0.05, apart: 7, browUp: 8 },
  kid: { k: 0.94, eye: 1.08, brow: 0.9, nose: 0.82, mouth: 0.9, drop: 0.03, apart: 2, browUp: 5 },
  // Thirteen to seventeen: their own face, still a little young (fitTransforms is given 'teen' for these years).
  teen: { k: 1, eye: 1.04, brow: 0.96, nose: 0.93, drop: 0.01 },
};
const n1 = (v) => Math.round(v * 100) / 100;

/**
 * Every part file is drawn on one template face. Each head has been measured
 * (its `fit` in the manifest: top, chin, width, ears, neck, shoulders), and
 * this works out, for one head, the transform that moves each kind of part
 * from the template onto it: features keep their place between forehead and
 * chin, hair and hats follow the top and width of the head, earrings hang
 * from this head's ears, clothes sit under this head's chin. Given the eyes and
 * nose a face has (`parts`), the nose is also kept clear of those eyes, and the mouth is fitted to the
 * nose above it (js/avatar/featureFit.js).
 * @param {{eyes?:string, nose?:string, lips?:string}} [parts]
 * @returns {Record<string, string>} an SVG transform attribute (with a leading space) per layer
 */
export function fitTransforms(headId, stage, tweaks = {}, parts = {}) {
  const fit = PART_BY_ID[headId]?.fit;
  if (!fit) return {};
  const wr = fit.w / T.face.w;
  const faceH = fit.chin - fit.top;
  const hr = faceH / (T.face.chin - T.face.top);
  const young = STAGE_FEATURES[stage] ?? { k: 1, drop: 0 };
  const move = (ax, ay, x, y, s) => ` transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)}) translate(${-ax} ${-ay})"`;
  const base = Math.sqrt(wr * hr);
  const s = base * young.k;
  const browS = base * (young.brow ?? young.k);
  const at = (ay) => fit.top + (ay - T.face.top) * hr + young.drop * faceH;
  const feature = (ay, scale = s) => move(256, ay, fit.cx, at(ay), scale);
  // A person's own proportions: each step is a small, fixed change (see TWEAKS).
  const step = (k) => Math.max(-2, Math.min(2, Number(tweaks[k]) || 0));
  const eyeS = base * (young.eye ?? young.k) * (1 + step('eyeSize') * TWEAK_STEP.size);
  const eyeUp = step('eyeY') * TWEAK_STEP.height * hr;
  const noseS = base * (young.nose ?? young.k) * (1 + step('noseSize') * TWEAK_STEP.size);
  // This nose with these eyes on this head: a little smaller, lower, or the eyes a touch wider, where they would crowd.
  const nf = parts.eyes && parts.nose ? noseFit(parts.eyes, parts.nose, { s, eyeS, noseS, eyeY: at(T.anchor.eyes) - eyeUp, noseY: at(T.anchor.nose), apart: EYE_APART + step('eyeGap') * TWEAK_STEP.gap })
    : { k: 1, drop: 0, apart: 0 };
  // The mouth, a little wider or moved where this nose (as fitted) would leave it looking pinched or far away.
  const mouthS = s * (young.mouth ?? 1) * (1 + step('lipSize') * TWEAK_STEP.size);
  const mf = parts.nose && parts.lips ? mouthFit(parts.lips, parts.nose, { s, mouthS, noseS: noseS * nf.k, noseY: at(T.anchor.nose) + nf.drop, mouthY: at(T.anchor.lips), chin: fit.chin },
    RESTING.lips.includes(parts.lips)) : { k: 1, dy: 0 };
  const apart = EYE_APART + (young.apart ?? 0) + step('eyeGap') * TWEAK_STEP.gap + nf.apart; // template units, each eye moves this far outwards
  const eyeAt = (ay, scale, side, lift = 0) => `${move(256, ay, fit.cx, at(ay) - eyeUp - lift, scale).slice(0, -1)} translate(${side * apart} 0)"`;
  const browLift = (young.browUp ?? 0) * hr;
  const earS = (fit.earR - fit.earL - 20) / (T.ear.right - T.ear.left);
  const body = Math.max(0.8, Math.min(1.06, fit.shoulderW / T.shoulderW));
  const crown = move(256, T.face.top, fit.cx, fit.top, wr);
  return {
    eyesL: eyeAt(T.anchor.eyes, eyeS, -1), eyesR: eyeAt(T.anchor.eyes, eyeS, 1),
    browsL: eyeAt(T.anchor.eyebrows, browS, -1, browLift), browsR: eyeAt(T.anchor.eyebrows, browS, 1, browLift),
    eyes: feature(T.anchor.eyes, eyeS), eyebrows: move(256, T.anchor.eyebrows, fit.cx, at(T.anchor.eyebrows) - browLift - eyeUp, browS),  // the brows rise and fall with the eyes
    nose: move(256, T.anchor.nose, fit.cx, at(T.anchor.nose) + nf.drop, noseS * nf.k), lips: move(256, T.anchor.lips, fit.cx, at(T.anchor.lips) + mf.dy, mouthS * mf.k),
    makeup: feature(T.anchor.cheek), aging: feature(T.anchor.cheek), emotion: feature(T.anchor.eyes, eyeS),
    glasses: feature(T.anchor.eyes, wr * young.k), beard: feature(T.anchor.lips, wr),
    hair: crown, hat: crown,
    ears: move(256, T.ear.lobe, (fit.earL + fit.earR) / 2, fit.lobe, earS),
    // On the adult heads, which share one neck and shoulders, clothes sit on that body (collar, bodyX); otherwise under the chin.
    clothes: move(256, T.clothesTop, fit.bodyX ?? fit.cx, fit.collar ?? fit.chin + 8, body),
    necklace: move(256, T.clothesTop, fit.bodyX ?? fit.cx, fit.collar ?? fit.chin + 8, body),
  };
}

/**
 * The colors, as CSS custom properties. Hair grays with age unless dyed;
 * brows gray more slowly.
 */
/** How bright a color is, 0 (black) to 1 (white). */
function luminance(hex) {
  const h = String(hex ?? '#888888').replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => { const v = (parseInt(h.slice(i, i + 2), 16) || 0) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * How far a face needs help to stay readable, 0 (none) to 1: the linework of every face is one dark
 * ink, which has less and less contrast as the skin deepens, while the white of the eye has more and more.
 */
export const DEEP = { from: 0.2, full: 0.05 };
export const deepness = (skin) => Math.max(0, Math.min(1, (DEEP.from - luminance(skin)) / (DEEP.from - DEEP.full)));

/**
 * What is done about it, at full strength (each is scaled by deepness, so lighter faces are untouched):
 *   white   how far the white of the eye is toned toward the skin
 *   line    extra weight on the dark lines of the eyes and mouth (frame units)
 *   nose    how much heavier the nose's dark lines get (frame units), in noseInk; its skin is never touched
 * The shapes of the features are not changed, and nobody's own colors are. The nose's skin is never
 * adjusted: it is drawn in exactly the face's skin color on every tone; only its lines get heavier.
 * The brows are left as they are: a light edge round them read as a white outline on the deepest skin.
 */
/** How big a kid's drawn nose is worn, about the middle of the template's nose box (256, 346 in the 512 frame). */
export const KID_NOSE = { scale: 1.15 };
/**
 * Shadows on a child's face: under the chin, on the neck, under the hair and inside the ears, to go with their shaded nose and mouth: a flat shape laid over the skin in
 * multiply, so it takes every skin tone's own color.
 */
export const KID_SHADE = { on: true, neck: '#cfa491',
  // And the hair's shadow on the forehead and temples: the front hair's silhouette, moved down a little.
  hair: true, shade: '#d2ab97',
  // And the hollow of each ear, under its inner fold and inside its rim.
  ears: true, earShade: '#dfbcaa' };
/**
 * The same shadows on a grown-up's face (14 and up), fitted to each adult head: the chin's shadow on the neck and the
 * ear hollows are kept in the head's own file (#shade_neck, #shade_ears: scripts/adult_head_shades.mjs), and the hair's
 * shadow on the forehead is the front hair's silhouette, moved down a little, as a child's is.
 */
export const ADULT_SHADE = { on: true, neck: '#cfa491', hair: true, shade: '#d2ab97', ears: true, earShade: '#dfbcaa' };
/** How big a kid's drawn mouth is worn, about the middle of the template's mouth box (256, 400 in the 512 frame). */
// sizes: a design's own size, by id (1 as drawn). Soft smile, small round and rosebud are worn as drawn (the first two
// were scaled down to fit, and a rosebud is meant to be tiny); the rest are a little small beside the kid eyes.
export const KID_LIP = { scale: 1, sizes: { lips_kid_03_full_lips: 1.15, lips_kid_04_thin_smile: 1.15, lips_kid_05_cupids_bow: 1.15, lips_kid_06_neutral_straight: 1.15, lips_kid_07_heart: 1.15, lips_kid_08_wide_soft: 1.15, lips_kid_10_pout: 1.15, lips_kid_11_upturned: 1.15, lips_kid_12_soft_downturn: 1.15 } };

export const READABLE = { white: 0.2, line: 1.4, nose: 1.2, ink: '#170b06', noseInk: '#1a0c06' };

/** The outline of hairstyles drawn with color variables (var(--hair-stroke)): the heads' own outline color. */
const HAIR_STROKE = '#23140f';

/** A shaded kid nose's highlight on this skin: each channel brightened by a share of itself, so it stays the skin's own hue. */
function noseHighlight(skin) {
  const h = String(skin).replace('#', '');
  const ch = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
  // On light skin a share of itself would be white: there, a step toward a warm cream instead, whichever is softer.
  const cream = [255, 243, 234];
  return '#' + ch.map((v, i) => Math.min(Math.round(v * 1.16 + 10), Math.round(v + (cream[i] - v) * 0.45), 255).toString(16).padStart(2, '0')).join('');
}

/** How much darker a born-with mark is drawn on deeper skin: none from tan up, up to MARK_DEEP.most on the deepest. */
export const MARK_DEEP = { from: 0.3, full: 0.05, most: 55 };
export const markDeep = (skin) => {
  if (!skin) return null;
  const k = Math.max(0, Math.min(1, (MARK_DEEP.from - luminance(skin)) / (MARK_DEEP.from - MARK_DEEP.full)));
  return k ? `${Math.round(k * MARK_DEEP.most)}%` : null;
};

function colorVars(look, ctx) {
  const c = look.colors ?? {};
  const age = ctx.age ?? 25;
  const gray = c.dyed ? 0 : age >= 80 ? 0.9 : age >= 70 ? 0.72 : age >= 60 ? 0.45 : age >= 52 ? 0.18 : 0;
  const hair = gray ? mixHex(c.hair, '#dcd8d0', gray) : c.hair;
  const brow = c.brow ? mixHex(c.brow, '#d8d3c8', gray * 0.6) : mixHex(hair, '#1c1210', 0.25);
  const deep = deepness(c.skin);
  // --hair-stroke: the outline of hairstyles drawn with color variables, the same dark line as the heads.
  const vars = { 'skin-color': c.skin, 'hair-color': hair, 'hair-stroke': HAIR_STROKE, 'brow-color': brow, 'eye-color': c.eye, 'lip-color': c.lip, 'lip-upper': c.lipUpper, 'blush-color': c.blush,
    'eye-white': deep ? mixHex('#ffffff', c.skin, READABLE.white * deep) : null,
    // The bridge shadow of a shaded kid nose (nose_kid_01_classic): lighter on the fairest skin, where the usual
    // shade reads as a gray stripe.
    'nose-bridge': luminance(c.skin) >= 0.65 ? 'color-mix(in srgb,var(--skin-color) 92%,#000)' : null,
    // A shaded kid nose's shadows on light skin: darkened toward a warm brown, not black, which reads as gray there.
    'nose-shade': luminance(c.skin) >= 0.35 ? '#5a2a14' : null,
    // Its highlight: the child's own skin, brighter in proportion (a deep warm glow on dark skin, a pale one on light).
    'nose-hi': c.skin ? noseHighlight(c.skin) : null,
    // A kid mouth's highlight: the child's own lip color, brightened the same way.
    'lip-hi': c.lip ? noseHighlight(c.lip) : null,
    // Born-with marks (moles, birthmarks, freckles, dimples) are shades of the skin; on deeper skin they are taken this
    // much further toward black, so they still show (MARK_DEEP).
    'mark-deep': markDeep(c.skin) };
  if (c.outfit) vars['outfit-color'] = c.outfit;
  // Babies and toddlers: no lid crease line (on their big eyes it reads as a second pair of brows).
  if (['baby', 'toddler', 'kid'].includes(ageStage(age))) vars['crease-color'] = 'transparent';
  if (ageStage(age) === 'baby') vars['binkie-color'] = ctx.gender === 'female' ? PACIFIER.girl : PACIFIER.boy;
  return Object.entries(vars).filter(([, v]) => v).map(([k, v]) => `--${k}:${v}`).join(';');
}

/**
 * Where a crown goes on this person: on the top of their hair as it is drawn on their head (see CROWN).
 * @returns {string} an SVG transform attribute, with a leading space
 */
function crownAt(d, stage, fitted, hf, frame) {
  const fit = PART_BY_ID[d.head]?.fit;
  if (!fit) return '';
  const wr = fit.w / T.face.w;
  // The top of the hair: measured from the fitted drawing. An older style (a child's, mostly) sits close to the skull.
  let top = fit.top;
  if (fitted && HAIR_TOPS[fitted] != null) top = Math.min(top, HAIR_TOPS[fitted]);
  const k = wr * (CROWN.scale[stage] ?? CROWN.scale.adult);
  const seat = CROWN_SEATS[d.crown]?.seat ?? CROWN.seat;
  const crownTop = CROWN_SEATS[d.crown]?.top ?? seat - CROWN.height;
  let y = Math.max(top, fit.top - CROWN.lift * wr) + CROWN.dip * wr;
  const over = frame.y + 3 - (y - (seat - crownTop) * k);
  if (over > 0) y += over;
  return ` transform="translate(${n1(fit.cx)} ${n1(y)}) scale(${n1(k)}) translate(-256 ${-seat})"`;
}

/**
 * The portrait as SVG markup.
 * @param {object} look  a resolved look
 * @param {object} [ctx]
 * @param {{size?:number|string, className?:string, viewBox?:string}} [opts]  viewBox zooms in on part of the 512 frame
 */
export function characterAvatarSvg(look, ctx = {}, opts = {}) {
  const d = dressFor(look, ctx);
  const n = ++serial;
  const hatOn = !!d.hat;
  const fitted = d.hair ? fittedHairFile(d.hair, d.head) : null;
  // An older style, even one anchored by the pipeline, keeps its own measure of bulk.
  const legacy = !!FITTED_HAIR[d.hair]?.legacy && !FITTED_HAIR[d.hair]?.redrawn;  // a redrawn one is drawn like any picture style
  const bulky = fitted && !legacy ? ['long', 'medium', 'updo'].includes(FITTED_HAIR[d.hair]?.length) : !!PART_BY_ID[d.hair]?.tags?.bulky;
  const hairTop = hatOn ? (bulky ? BULKY_HAT_LINE : HAT_LINE) : 0;
  // Under a hat, hair is hidden above the brim, and tucks in at the sides rather than ending in a flat shelf.
  const under = (bottom) => `<path d="M-400 ${bottom}V${hairTop + 64}H112V${hairTop}H400V${hairTop + 64}H912V${bottom}Z"/>`;
  // Hair in front of the face ends at this head's own chin (in the hair's coordinates), so a lock that
  // falls across the face stops at the jawline, not in a straight edge part-way down the cheek.
  const hf = d.hair && !fitted && !BABY_HAIR_DRAWN.test(d.hair) ? hairFit(d.hair, d.head) : null;
  const chin = PART_BY_ID[d.head]?.fit?.chin;
  // An anchored older style is already in the head's own coordinates: it is cut at the chin as it is.
  const frontCut = KID_HAIR_FRONT[d.hair] ?? (hf && chin ? Math.round(T.face.top + (chin - 2 - hf.ty) / hf.sy) : fitted && legacy && chin ? Math.round(chin - 2) : FRONT_HAIR_CUT);
  // Some are kept off the face (frontCut, per head: where the window's top is): in front of the face they are drawn only
  // outside a wide oval over the face, from that line down to the chin, so locks that would hang over the eyes and
  // cheeks sit behind it and the hair's edge across the skin curves down to the ears like a hairline, not a straight cut.
  const legacyCut = legacy ? FITTED_HAIR[d.hair].frontCut?.[headName(d.head)] : null;
  const fitHead = PART_BY_ID[d.head]?.fit;
  const faceWindow = legacyCut != null && fitHead ? (() => {
    const rx = n1(fitHead.w / 2 * 1.22);
    const ry = n1(frontCut - legacyCut);
    return `M${n1(fitHead.cx - rx)} ${frontCut}a${rx} ${ry} 0 1 1 ${n1(2 * rx)} 0a${rx} ${ry} 0 1 1 ${n1(-2 * rx)} 0Z`;
  })() : '';
  const defs = [
    `<clipPath id="pw-l-${n}"><rect x="-400" y="-400" width="656" height="1400"/></clipPath><clipPath id="pw-r-${n}"><rect x="256" y="-400" width="656" height="1400"/></clipPath>`,
    `<clipPath id="pw-face-${n}"><use href="${href(d.head)?.replace('#art', '#skin')}"/></clipPath>`,
    `<clipPath id="pw-back-${n}">${hatOn ? under(1400) : '<rect x="-400" y="-2000" width="1312" height="3400"/>'}</clipPath>`,
    `<clipPath id="pw-front-${n}">${hatOn ? under(frontCut) : faceWindow ? `<path clip-rule="evenodd" d="M-400 -2000H912V${frontCut}H-400Z${faceWindow}"/>` : `<rect x="-400" y="-2000" width="1312" height="${frontCut + 2000}"/>`}</clipPath>`,
  ];
  const faceStage = ageStage(ctx.age ?? 25) === 'adult' && (ctx.age ?? 25) < 18 ? 'teen' : ageStage(ctx.age ?? 25);
  const f = fitTransforms(d.head, faceStage, look.tweaks, { eyes: d.eyes, nose: d.nose, lips: d.lips });
  // Hair is fitted to this head from the measurements of both (js/avatar/hairFit.js).
  // A baby's or kid's hair is drawn on that child's template, where it belongs: as it is (BABY_HAIR_DRAWN), snapped onto the skull.
  const bf = BABY_HAIR_FIT[d.hair] ?? KID_HAIR_FIT[d.hair];
  const hairAt = BABY_HAIR_DRAWN.test(d.hair ?? '') ? (bf ? ` transform="translate(${bf.cx + (bf.dx ?? 0)} ${bf.ay + (bf.dy ?? 0)}) scale(${bf.sx} ${bf.sy}) translate(${-bf.cx} ${-bf.ay})"` : '') : hf ? ` transform="translate(${hf.tx} ${hf.ty}) scale(${hf.sx} ${hf.sy}) translate(-256 ${-T.face.top})"` : f.hair ?? '';
  // A style too tall for the picture is flattened above the crown: the part above the line is drawn
  // again, squeezed toward it, so the two halves still meet along it.
  const hairLayer = (clip) => {
    // A fitted style is drawn as it is: its back layer behind the head, the others in front of the face. Only a hat clips it.
    // An anchored older style is one layer, drawn as the older styles are: behind the head, and again in front down to the chin.
    // Its hair_back (a cap filling gaps beside the skull, where it has one) goes behind the head only.
    if (fitted && legacy) return `<g clip-path="url(#${clip})">${clip === `pw-back-${n}` ? `<use href="${AVATAR_BASE}${fitted}#hair_back"/>` : ''}<use href="${AVATAR_BASE}${fitted}#hair_base"/></g>`;
    if (fitted) {
      const ids = clip === `pw-back-${n}` ? FITTED_BACK : FITTED_FRONT;
      const drawn = `<g clip-path="url(#pw-back-${n})">${ids.map((id) => `<use href="${AVATAR_BASE}${fitted}#${id}"/>`).join('')}</g>`;
      return FITTED_HAIR[d.hair]?.clipToHead ? `<g clip-path="url(#pw-face-${n})">${drawn}</g>` : drawn;
    }
    const g = `<g${hairAt} clip-path="url(#${clip})">${use(d.hair)}</g>`;
    if (!hf || hf.squash >= 1) return g;
    return `<g clip-path="url(#pw-low-${n})">${g}</g><g transform="translate(0 ${hf.line}) scale(1 ${hf.squash}) translate(0 ${-hf.line})" clip-path="url(#pw-high-${n})">${g}</g>`;
  };
  const kidShade = KID_SHADE.on && ageStage(ctx.age ?? 25) === 'kid';
  // A grown-up's head with its shadows worked out (the adult heads; not the kid, toddler or baby head).
  const headFile = PART_BY_ID[d.head]?.file;
  const adultShade = ADULT_SHADE.on && (ctx.age ?? 25) >= 14 && !kidShade && PART_BY_ID[d.head]?.tags?.age === 'adult';
  const shadeOf = (id, color) => `<g clip-path="url(#pw-face-${n})" style="mix-blend-mode:multiply"><use href="${AVATAR_BASE}${headFile}#${id}" fill="${color}"/></g>`;
  if ((kidShade && KID_SHADE.hair) || (adultShade && ADULT_SHADE.hair)) defs.push(`<filter id="pw-sil-${n}" x="-0.2" y="-0.2" width="1.4" height="1.4" color-interpolation-filters="sRGB"><feFlood flood-color="${kidShade ? KID_SHADE.shade : ADULT_SHADE.shade}"/><feComposite in2="SourceAlpha" operator="in"/></filter>`);
  if (hf && hf.squash < 1) defs.push(`<clipPath id="pw-low-${n}"><rect x="-400" y="${hf.line}" width="1312" height="1400"/></clipPath><clipPath id="pw-high-${n}"><rect x="-400" y="-2000" width="1312" height="${2000 + hf.line}"/></clipPath>`);
  // Eyes and brows are drawn as a pair in one file: each half is shown separately so they can sit closer or further apart.
  const pair = (id, l, r, extra = '') => (href(id) ? `<g${l} clip-path="url(#pw-l-${n})">${use(id, extra)}</g><g${r} clip-path="url(#pw-r-${n})">${use(id, extra)}</g>` : '');
  // On deep skin the features are given a little more weight, so the face reads as clearly as a lighter one
  // (see READABLE). Stroke is inherited by the artwork a <use> draws.
  const deep = deepness(look.colors?.skin);
  const youngFace = ['baby', 'toddler', 'kid'].includes(ageStage(ctx.age ?? 25));
  // Dark lines gain weight; the brows are drawn as they are, with no edge. Only the line shapes
  // take the stroke (weigh_lines in the build script: an eye's or mouth's outline, a nose's lines), so whites,
  // irises, highlights and teeth stay clean. A nose's lines are also made a little darker.
  const weigh = (w) => (deep ? ` style="--line-ink:${READABLE.ink};--line-width:${n1(w * deep)}"` : '');
  // A child's drawn eyes, brows and nose (kid template) show the proportions they were born with, as a grown-up's do:
  // eye size, spacing and height about each eye's center (the brows move with the eyes), and the nose's and mouth's size.
  const kid = (() => {
    const st = (k) => Math.max(-2, Math.min(2, Number(look.tweaks?.[k]) || 0));
    const es = 1 + st('eyeSize') * TWEAK_STEP.size, gap = st('eyeGap') * TWEAK_STEP.gap, up = st('eyeY') * TWEAK_STEP.height;
    const ns = KID_NOSE.scale * (1 + st('noseSize') * TWEAK_STEP.size);
    const at = (x, y, dx, k) => (dx || up || k !== 1 ? ` transform="translate(${n1(x + dx)} ${n1(y - up)}) scale(${n1(k)}) translate(${-x} ${-y})"` : '');
    const ms = KID_LIP.scale * (KID_LIP.sizes[d.lips] ?? 1) * (1 + st('lipSize') * TWEAK_STEP.size);
    return { eyeL: at(207, 312, -gap, es), eyeR: at(305, 312, gap, es), browL: at(207, 270, -gap, 1), browR: at(305, 270, gap, 1),
      nose: ns !== 1 ? ` transform="translate(256 346) scale(${n1(ns)}) translate(-256 -346)"` : '',
      lips: ms !== 1 ? ` transform="translate(256 400) scale(${n1(ms)}) translate(-256 -400)"` : '' };
  })();
  const kind = (j) => PART_BY_ID[j]?.tags?.kind;
  const necklaces = d.jewelry.filter((j) => kind(j) === 'necklace');
  const earrings = d.jewelry.filter((j) => kind(j) === 'ears');
  const piercings = d.jewelry.filter((j) => kind(j) === 'face');
  // The clips are in the template's coordinates, on the same element as the fit, so they move with the hair.
  const layers = [
    d.hair ? hairLayer(`pw-back-${n}`) : '',
    use(d.head),
    // Skin health (breakouts, marks, scars, rosacea): what the Health Engine says, on this face's skin, under make-up
    // and freckles and every feature (js/avatar/skinOverlay.js). Not part of the look: it comes with ctx.skin.
    // The skin's surface (pores, texture): appearance, from the editor, from the teenage years on. Under any
    // skin-health layer, and never part of it.
    (ctx.age ?? 25) >= 13 ? textureLayer(look.skinTexture, look.colors?.skin, f.makeup, n) : '',
    skinLayer(ctx.skin, look.colors?.skin, f.makeup, n, eyesReachLower(look.tweaks)),
    d.makeup.length ? `<g clip-path="url(#pw-face-${n})">${d.makeup.map((m) => use(m, f.makeup)).join('')}</g>` : '',
    // Lines of age stay on the face: on a narrow head they would otherwise run out over the hair.
    d.aging.length ? `<g clip-path="url(#pw-face-${n})">${d.aging.map((a) => use(a, `${f.aging ?? ''} opacity=".38"`)).join('')}</g>` : '',
    kidShade ? `<g clip-path="url(#pw-face-${n})" style="mix-blend-mode:multiply"><path d="M219 433Q256 452 295 433L295 447Q256 467 219 447Z" fill="${KID_SHADE.neck}"/></g>` : '',
    kidShade && KID_SHADE.ears ? `<g clip-path="url(#pw-face-${n})" style="mix-blend-mode:multiply" fill="${KID_SHADE.earShade}"><path d="M131.5 318.9C132.6 318.7 135.4 319.4 137.2 320.1C139.0 320.9 140.6 322.1 142.1 323.4C143.6 324.7 145.1 326.3 146.2 327.9C147.3 329.4 147.9 330.9 148.6 332.8C149.3 334.6 150.1 336.6 150.3 338.9C150.4 341.1 150.7 344.7 149.4 346.2C148.2 347.7 144.9 348.0 142.9 347.9C140.9 347.7 139.1 346.6 137.2 345.4C135.3 344.2 133.0 342.4 131.5 340.5C130.0 338.6 128.7 336.3 128.2 334.0C127.7 331.7 127.8 328.8 128.2 326.6C128.6 324.5 130.1 322.2 130.7 320.9C131.2 319.6 130.4 319.0 131.5 318.9Z"/><path d="M380.5 318.9C379.4 318.7 376.6 319.4 374.8 320.1C373.0 320.9 371.4 322.1 369.9 323.4C368.4 324.7 366.9 326.3 365.8 327.9C364.7 329.4 364.1 330.9 363.4 332.8C362.7 334.6 361.9 336.6 361.7 338.9C361.6 341.1 361.3 344.7 362.6 346.2C363.8 347.7 367.1 348.0 369.1 347.9C371.1 347.7 372.9 346.6 374.8 345.4C376.7 344.2 379.0 342.4 380.5 340.5C382.0 338.6 383.3 336.3 383.8 334.0C384.3 331.7 384.2 328.8 383.8 326.6C383.4 324.5 381.9 322.2 381.3 320.9C380.8 319.6 381.6 319.0 380.5 318.9Z"/></g>` : '',
    kidShade && KID_SHADE.hair && d.hair ? `<g clip-path="url(#pw-face-${n})" style="mix-blend-mode:multiply"><g transform="translate(-2 5)" filter="url(#pw-sil-${n})">${hairLayer(`pw-front-${n}`)}</g></g>` : '',
    adultShade ? shadeOf('shade_neck', ADULT_SHADE.neck) : '',
    adultShade && ADULT_SHADE.ears ? shadeOf('shade_ears', ADULT_SHADE.earShade) : '',
    adultShade && ADULT_SHADE.hair && d.hair ? `<g clip-path="url(#pw-face-${n})" style="mix-blend-mode:multiply"><g transform="translate(-2 5)" filter="url(#pw-sil-${n})">${hairLayer(`pw-front-${n}`)}</g></g>` : '',
    // Eyes drawn on the kid template are placed as drawn; any others are fitted to this face.
    /^eyes_kid_/.test(d.eyes ?? '') ? pair(d.eyes, kid.eyeL, kid.eyeR, weigh(READABLE.line)) : pair(d.eyes, f.eyesL, f.eyesR, weigh(READABLE.line)),
    // Brows, as a pair over the eyes: a child's drawn on the kid head as drawn; anyone else's set as wide as their eyes,
    // and as high (a baby's and toddler's lifted clear of their big eyes).
    /^brows_kid_/.test(d.eyebrows ?? '') ? pair(d.eyebrows, kid.browL, kid.browR) : pair(d.eyebrows, f.browsL, f.browsR),
    use(d.nose, `${/^nose_kid_/.test(d.nose ?? '') ? kid.nose : f.nose ?? ''}${deep ? ` style="--line-ink:${READABLE.noseInk};--line-width:${n1(READABLE.nose * deep)}"` : ''}`),
    // A beard sits under the mouth, so a full one does not swallow it.
    d.beard && (ctx.age ?? 25) >= 16 ? use(d.beard, f.beard) : '',
    d.pacifier ? use(d.pacifier, f.lips) : use(d.lips, `${/^lips_kid_/.test(d.lips ?? '') ? kid.lips : f.lips ?? ''}${weigh(READABLE.line * 0.6)}`),  // a baby's binky, blue or pink, in place of the mouth
    clothesLayer(d.clothes, d.head, ASDRAWN.test(d.clothes ?? '') ? childFit(d.clothes) : snapped(d.clothes, f.clothes, d.head)),
    necklaces.map((j) => use(j, f.necklace)).join(''),
    d.hair ? hairLayer(`pw-front-${n}`) : '',
    earrings.map((j) => use(j, f.ears)).join(''),
    piercings.map((j) => use(j, f.lips)).join(''),
    d.glasses ? use(d.glasses, f.glasses) : '',
    d.hat ? use(d.hat, f.hat) : d.crown ? use(d.crown, crownAt(d, ageStage(ctx.age ?? 25), fitted, hf, frameFor(d.head))) : '',
    d.emotion ? use(d.emotion, f.emotion) : '',
  ];
  const size = opts.size != null ? ` width="${opts.size}" height="${opts.size}"` : '';
  const label = ctx.label ? `<title>${esc(ctx.label)}</title>` : '';
  // A little headroom, so tall hair and crowns are not cut off at the top; and each adult head is
  // brought to much the same size in the picture (frameFor). A screen may still ask for its own view.
  const fr = frameFor(d.head);
  const box = opts.viewBox ?? `${fr.x} ${fr.y} ${fr.size} ${fr.size}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${size} class="character-avatar${opts.className ? ` ${esc(opts.className)}` : ''}" `
    + `role="img" aria-label="${esc(ctx.label ?? 'Portrait')}" style="${colorVars(look, ctx)}">${label}<defs>${defs.join('')}</defs>${layers.join('')}</svg>`;
}

/** The skin's surface (an appearance choice), fitted like make-up and clipped to the skin. */
function textureLayer(kind, color, at, n) {
  const markup = textureMarkup(kind, color);
  return markup ? `<g class="pw-texture" clip-path="url(#pw-face-${n})"><g${at ?? ''}>${markup}</g></g>` : '';
}

/** The skin-health overlay, fitted to the head like make-up and clipped to its skin. */
/** How much lower than drawn a person's eyes reach (lower-set or larger eyes), so skin spots keep clear of them. */
function eyesReachLower(tweaks) {
  const st = (k) => Math.max(-2, Math.min(2, Number(tweaks?.[k]) || 0));
  return Math.max(0, -st('eyeY')) * TWEAK_STEP.height + Math.max(0, st('eyeSize')) * TWEAK_STEP.size * 30;
}
function skinLayer(skin, color, at, n, low = 0) {
  const markup = skinOverlayMarkup(skin, color, n, low);
  return markup ? `<g class="pw-skin" clip-path="url(#pw-face-${n})"><g${at ?? ''}>${markup}</g></g>` : '';
}

/** The portrait as an element, ready to insert. */
export function createCharacterAvatar(look, ctx = {}, opts = {}) {
  const t = document.createElement('template');
  t.innerHTML = characterAvatarSvg(look, ctx, opts).trim();
  return t.content.firstElementChild;
}

/** A portrait mounted in an element, redrawn with update(). */
export class CharacterAvatar {
  constructor(el, look, ctx = {}, opts = {}) {
    this.el = el;
    this.opts = opts;
    this.update(look, ctx);
  }

  update(look = this.look, ctx = this.ctx) {
    this.look = look;
    this.ctx = ctx;
    this.el.replaceChildren(createCharacterAvatar(look, ctx, this.opts));
    return this;
  }
}

/** Every file a portrait uses, for preloading or caching offline. */
export function filesFor(look, ctx = {}) {
  const d = dressFor(look, ctx);
  const fitted = d.hair ? fittedHairFile(d.hair, d.head) : null;
  const neckFit = d.clothes && FITTED_CLOTHES[d.clothes]?.includes(headName(d.head)) ? `${AVATAR_BASE}clothes_fit/${d.clothes}__${headName(d.head)}.svg` : null;
  return [...(fitted ? [`${AVATAR_BASE}${fitted}`] : []), ...(neckFit ? [neckFit] : []),
    ...[d.hair, d.head, ...d.makeup, ...d.aging, d.eyes, d.eyebrows, d.nose, d.beard, d.lips, d.pacifier, neckFit ? null : d.clothes, ...d.jewelry, d.glasses, d.hat, d.crown, d.emotion]
      .filter((id) => id && PART_BY_ID[id]).map((id) => `${AVATAR_BASE}${PART_BY_ID[id].file}`)];
}
