// Hand-made notes on the avatar artwork that the filenames cannot carry.
// The manifest (js/avatarManifest.js) is generated; this file is edited by
// hand when artwork is added. Anything not listed here still works: it is
// simply never picked at random, and is always available in the creator.

/**
 * Hair texture of each hairstyle, judged by eye. Textures decide which
 * styles a character is given at random, and are inherited, so a family
 * keeps its hair. 'braids' and 'locs' are styles worn mostly on curly and
 * coily hair.
 */
const T = (ids, type) => Object.fromEntries(ids.map((id) => [id, type]));
export const HAIR_TYPE = {
  ...T(['hair_boy_short_06', 'hair_boy_short_07',
    'hair_boy_updo_02_samurai', 'hair_boy_updo_11_high_ponytail'], 'straight'),
  ...T(['hair_girl_long_06', 'hair_girl_short_04', 'hair_girl_short_12',
    'hair_boy_short_01', 'hair_boy_short_03', 'hair_boy_short_08', 'hair_boy_short_12', 'hair_boy_updo_01_manbun', 'hair_boy_updo_10_surfer_bun', 'hair_updo_02'], 'wavy'),
  ...T(['hair_girl_long_07', 'hair_girl_short_05', 'hair_boy_short_05', 'hair_boy_updo_03_curly_puff'], 'curly'),
  ...T(['hair_girl_medium_11', 'hair_girl_short_11', 'hair_boy_medium_12', 'hair_boy_short_09', 'hair_boy_short_10', 'hair_boy_short_11', 'hair_boy_short_15', 'hair_boy_updo_15_headband_puff'], 'coily'),
  ...T(['hair_girl_long_09', 'hair_girl_long_16', 'hair_girl_medium_12', 'hair_girl_short_10', 'hair_boy_long_10', 'hair_boy_updo_06_braid_bun'], 'braids'),
  ...T(['hair_girl_medium_09', 'hair_boy_updo_05_loc_bun', 'hair_boy_updo_07_fountain_pony'], 'locs'),
};
/** Which hair types suit each natural texture. */
/**
 * The hairstyles each hair texture is worn in: a style of that texture, and for curly and coily hair the braids and locs
 * it holds. Hair texture is genetic (js/avatar/inherit.js); worn differently only through a salon treatment, for a time
 * (js/engine/salon.js TREATMENTS), after which the natural texture grows back.
 */
export const SUITS = {
  straight: ['straight'], wavy: ['wavy'], curly: ['curly', 'braids'], coily: ['coily', 'braids', 'locs'],
};
/**
 * The texture each fitted hairstyle is drawn in (assets/hair_manifest.json marks most of them 'any'). Very short cuts,
 * buns and the elder styles stay 'any': they read the same on every texture.
 */
export const FITTED_TEXTURE = {
  classic_side_part: 'straight', curtain_bangs_90s: 'straight', side_swept_bob: 'straight',
  slicked_back: 'straight', swept_back_pompadour: 'straight', side_part_quiff: 'straight', side_ponytail: 'straight', textured_french_crop: 'straight',
  spiky_crop: 'straight', textured_faux_hawk: 'straight', textured_pixie_cut: 'straight', flipped_half_up: 'straight', layered_feathered_midi: 'straight', wolf_cut: 'wavy',
  feathered_flow: 'wavy', center_part_waves: 'wavy', half_up_half_down_waves: 'wavy', messy_wavy_fringe: 'wavy', rocker_waves: 'wavy', storybook_waves: 'wavy',
  swept_back_waves: 'wavy', twisted_crown_waves: 'wavy', wavy_side_part: 'wavy',
  curly_puff: 'curly', elder_short_curls: 'curly', elder_twists: 'coily',
};
export const TEXTURES = ['straight', 'wavy', 'curly', 'coily'];

/**
 * The eye shapes everyone is born with, each with the heritages (js/data/heritage.js ids) it is more common in: a person of
 * those heritages is born with it more often, but anyone can have any. One shape for life, drawn for each age and gender:
 * eyes_kid_girl_2N_<shape> and eyes_kid_boy_2N_<shape> on the kid head (7 to 13), eyes_woman_0N_<shape> and
 * eyes_man_0N_<shape> on the grown-up heads (the same drawings, fitted to the grown-up template by
 * scripts/kid-eyes/adultize.py). Babies and toddlers have their own round eyes (BABY_EYES).
 */
export const EYE_SHAPE_TAGS = {
  round: ['european', 'latino', 'mena', 'african', 'south_asian', 'pacific_islander', 'indigenous_australian'],
  almond: ['south_asian', 'mena', 'latino', 'southeast_asian', 'european', 'east_asian'],
  upturned: ['east_asian', 'southeast_asian', 'latino', 'mena', 'european', 'pacific_islander'],
  downturned: ['european', 'south_asian', 'african', 'latino', 'indigenous_australian'],
  hooded: ['european', 'east_asian', 'mena', 'indigenous_americas', 'central_asian'],
  monolid: ['east_asian', 'central_asian', 'southeast_asian', 'indigenous_americas'],
  deep_set: ['european', 'mena', 'indigenous_australian', 'central_asian'],
};
export const EYE_SHAPES = Object.keys(EYE_SHAPE_TAGS);
/**
 * The brow shapes everyone is born with, kept for life like the eye shapes: each is a girl's kid brow and the boy's kid
 * brow nearest it (worn from 7 to 13, assets/CHATGPT_KID_BROWS_PROMPT.md), and the grown-up drawings of those two (the
 * same drawings, fitted to the grown-up template by scripts/kid-eyes/adultize.py, over the eyes as on the kid head).
 * [woman's, man's, girl's, boy's]
 */
export const BROW_SHAPES = [
  ['brows_woman_01_soft_arch', 'brows_man_01_low_arch', 'brows_kid_girl_01_soft_arch', 'brows_kid_boy_03_low_arch'],
  ['brows_woman_02_straight_soft', 'brows_man_02_soft_straight', 'brows_kid_girl_02_straight_soft', 'brows_kid_boy_02_soft_straight'],
  ['brows_woman_03_high_round_arch', 'brows_man_03_straight_thick', 'brows_kid_girl_03_high_round_arch', 'brows_kid_boy_01_straight_thick'],
  ['brows_woman_04_full_natural', 'brows_man_04_bushy', 'brows_kid_girl_04_full_natural', 'brows_kid_boy_04_bushy'],
  ['brows_woman_05_thin_delicate', 'brows_man_05_flat_thin', 'brows_kid_girl_05_thin_delicate', 'brows_kid_boy_05_flat_thin'],
  ['brows_woman_06_soft_angled', 'brows_man_06_slight_angle', 'brows_kid_girl_06_soft_angled', 'brows_kid_boy_06_slight_angle'],
];

/**
 * Noses drawn for the kid head (assets/CHATGPT_KID_NOSE_PROMPT.md), for boys and girls alike, placed exactly as drawn.
 * A person is born with one and keeps it for life: from 7 to 13 it is drawn as here, and on everyone else as its
 * grown-up drawing (nose_adult_*, scripts/kid-eyes/adultize.py), which is what is saved.
 */
export const KID_NOSES = ['nose_kid_01_classic', 'nose_kid_02_button', 'nose_kid_03_snub', 'nose_kid_05_narrow_straight', 'nose_kid_07_rounded_triangle', 'nose_kid_08_low_flat_bridge', 'nose_kid_09_gentle_curve', 'nose_kid_10_heart_tip', 'nose_kid_11_petite_pointed', 'nose_kid_12_tall_bridge', 'nose_kid_13_short_diamond', 'nose_kid_14_slim_diamond', 'nose_kid_15_hooked', 'nose_kid_16_wide_round'];
/**
 * Mouths drawn for the kid head (assets/CHATGPT_KID_LIPS_PROMPT.md): closed lip shapes, for boys and girls alike, placed
 * exactly as drawn. Like the noses, one for life: drawn as here from 7 to 13, and as its grown-up drawing (lips_adult_*)
 * on everyone else, which is what is saved and passed on.
 */
export const KID_LIPS = ['lips_kid_01_soft_smile', 'lips_kid_02_small_round', 'lips_kid_03_full_lips', 'lips_kid_04_thin_smile', 'lips_kid_05_cupids_bow', 'lips_kid_06_neutral_straight', 'lips_kid_07_heart', 'lips_kid_08_wide_soft', 'lips_kid_09_rosebud', 'lips_kid_10_pout', 'lips_kid_11_upturned', 'lips_kid_12_soft_downturn'];

/** Eyes, mouths and noses that are a resting face (others are expressions, or gags, and are never picked at random). */
export const RESTING = {
  // the eye shapes (EYE_SHAPES), saved as the women's drawing of each; a man is drawn with the men's (eyesFor)
  eyes: Object.keys(EYE_SHAPE_TAGS).map((shape, i) => `eyes_woman_0${i + 1}_${shape}`),
  // neutral or pleasant mouths only
  // the grown-up drawings of the kid mouths and noses (KID_LIPS, KID_NOSES), for women and men alike
  lips: KID_LIPS.map((id) => id.replace('lips_kid_', 'lips_adult_')),
  noses: KID_NOSES.map((id) => id.replace('nose_kid_', 'nose_adult_')),
  // the brow shapes (BROW_SHAPES), saved as the women's drawing of each; a man is drawn with the men's (browsFor)
  eyebrows: BROW_SHAPES.map(([woman]) => woman),
};
/** The soft, thin brows every baby and toddler has, whatever they grow into. */
export const BABY_BROWS = 'brows_baby_8';
/**
 * A baby's, toddler's and child's eyes are round and open: eyes they were born with that are one of these are kept; any other
 * shape (heavy-lidded, almond, winged) is drawn as the round one it always maps to, until they are thirteen.
 */
// Round and open, with nothing above the eye that would read as a second pair of brows: the earlier grown-up round eyes
// (assets/avatars/baby_eyes/baby_eyes_22.svg), and the ones with lashes without their fold lines (baby_eyes_6.svg).
export const BABY_EYES = ['baby_eyes_22', 'baby_eyes_6'];
/** Girls have the round eyes with lashes, boys the plain round ones; with no gender given, the one the eyes map to. */
export const BABY_EYES_BY_GENDER = { female: 'baby_eyes_6', male: 'baby_eyes_22' };
export const babyEyes = (id, gender) => (BABY_EYES_BY_GENDER[gender] ?? (!id || BABY_EYES.includes(id) ? id : BABY_EYES[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % BABY_EYES.length]));
/** Expressions the renderer can borrow for a mood. */
export const EXPRESSION = { crying: 'eyes_14', sadBrows: 'brows_11' };
/**
 * How unhappy someone must be (their mood, 0 to 100) for their face to show it: sad brows (EXPRESSION.sadBrows) from
 * `sad` down, as happiness falls or after sad news, and crying eyes from `crying` down. Neither is ever a resting face.
 */
export const LOW_MOOD = { sad: 30, crying: 15 };

/**
 * Eyes, mouths and noses that have been withdrawn because they did not match the style of the rest
 * (cartoon outlines, mouths drawn as a single line). Anyone saved with one is drawn with the nearest
 * one kept, the same one every time, so a face changes as little as it can and families still match.
 * The random pools these were in, before they were withdrawn, are kept in OLD_RESTING (js/avatar/catalog.js)
 * so faces converted from older saves land where they always did.
 */
export const WITHDRAWN = {
  // The beauty mark from the make-up artwork became the redrawn mole by the lip on the same side.
  marks: { beauty_mark: 'mole_lip_right' },
  // The earlier eyes, all taken out when the eye shapes (EYE_SHAPES) came in: each becomes the shape nearest it.
  eyes: { eyes_6: 'eyes_woman_01_round', eyes_22: 'eyes_woman_01_round', eyes_11: 'eyes_woman_01_round', eyes_8: 'eyes_woman_02_almond',
    eyes_7: 'eyes_woman_02_almond', eyes_24: 'eyes_woman_02_almond', eyes_10: 'eyes_woman_03_upturned', eyes_19: 'eyes_woman_03_upturned',
    eyes_18: 'eyes_woman_04_downturned', eyes_9: 'eyes_woman_05_hooded', eyes_20: 'eyes_woman_06_monolid', eyes_26: 'eyes_woman_06_monolid',
    eyes_12: 'eyes_woman_06_monolid', eyes_16: 'eyes_woman_01_round', eyes_25: 'eyes_woman_07_deep_set',
    // Doe eyes, taken out after the shapes came in, become round ones; deep set moved up into their number.
    eyes_woman_07_doe: 'eyes_woman_01_round', eyes_woman_08_deep_set: 'eyes_woman_07_deep_set' },
  // The earlier mouths and noses, all taken out when the kid ones were drawn for grown-ups: each becomes the one nearest it.
  lips: { lips_4: 'lips_adult_10_pout', lips_5: 'lips_adult_02_small_round', lips_6: 'lips_adult_03_full_lips', lips_7: 'lips_adult_09_rosebud', lips_8:
    'lips_adult_06_neutral_straight', lips_9: 'lips_adult_01_soft_smile', lips_10: 'lips_adult_08_wide_soft', lips_11: 'lips_adult_07_heart', lips_14:
    'lips_adult_05_cupids_bow', lips_17: 'lips_adult_02_small_round', lips_18: 'lips_adult_01_soft_smile', lips_20: 'lips_adult_01_soft_smile', lips_21:
    'lips_adult_11_upturned', lips_masc_01: 'lips_adult_11_upturned', lips_masc_02: 'lips_adult_06_neutral_straight', lips_masc_03:
    'lips_adult_08_wide_soft', lips_masc_04: 'lips_adult_03_full_lips', lips_masc_05: 'lips_adult_01_soft_smile', lips_masc_06: 'lips_adult_08_wide_soft',
    lips_masc_07: 'lips_adult_04_thin_smile', lips_masc_08: 'lips_adult_02_small_round', lips_masc_09: 'lips_adult_12_soft_downturn', lips_masc_10:
    'lips_adult_06_neutral_straight', lips_masc_11: 'lips_adult_10_pout', lips_masc_12: 'lips_adult_04_thin_smile', lips_masc_13:
    'lips_adult_12_soft_downturn', lips_masc_14: 'lips_adult_04_thin_smile', lips_1: 'lips_adult_01_soft_smile', lips_12: 'lips_adult_01_soft_smile',
    lips_2: 'lips_adult_01_soft_smile', lips_3: 'lips_adult_11_upturned', lips_13: 'lips_adult_11_upturned', lips_15: 'lips_adult_06_neutral_straight',
    lips_16: 'lips_adult_06_neutral_straight', lips_19: 'lips_adult_06_neutral_straight' },
  // The earlier brows, all taken out when the brow shapes (BROW_SHAPES) came in: each becomes the shape nearest it.
  brows: { brows_02: 'brows_woman_01_soft_arch', brows_03: 'brows_woman_03_high_round_arch', brows_7: 'brows_woman_02_straight_soft', brows_13: 'brows_woman_02_straight_soft',
    brows_17_puppy: 'brows_woman_02_straight_soft', brows_18_unibrow: 'brows_woman_04_full_natural', brows_19_glam_arch: 'brows_woman_01_soft_arch',
    brows_22_skeptical: 'brows_woman_03_high_round_arch', brows_11: 'brows_woman_01_soft_arch', brows_04: 'brows_woman_02_straight_soft',
    brows_05: 'brows_woman_06_soft_angled', brows_6: 'brows_woman_04_full_natural', brows_8: 'brows_woman_05_thin_delicate', brows_9: 'brows_woman_01_soft_arch',
    brows_10: 'brows_woman_01_soft_arch', brows_12: 'brows_woman_03_high_round_arch', brows_14: 'brows_woman_02_straight_soft', brows_15: 'brows_woman_06_soft_angled',
    brows_16_feathered: 'brows_woman_04_full_natural', brows_20_doubleslit: 'brows_woman_02_straight_soft', brows_21_mini_comma: 'brows_woman_05_thin_delicate',
    brows_23_elder_bushy: 'brows_woman_04_full_natural' },
  nose: { nose_6: 'nose_adult_01_classic', nose_7: 'nose_adult_02_button', nose_9: 'nose_adult_16_wide_round', nose_10: 'nose_adult_12_tall_bridge', nose_11:
    'nose_adult_07_rounded_triangle', nose_12: 'nose_adult_08_low_flat_bridge', nose_13: 'nose_adult_05_narrow_straight', nose_14: 'nose_adult_03_snub',
    nose_16: 'nose_adult_13_short_diamond', nose_17: 'nose_adult_09_gentle_curve', nose_19: 'nose_adult_14_slim_diamond', nose_20:
    'nose_adult_10_heart_tip', nose_21: 'nose_adult_11_petite_pointed', nose_23: 'nose_adult_15_hooked', nose_1: 'nose_adult_01_classic', nose_2:
    'nose_adult_01_classic', nose_4: 'nose_adult_01_classic', nose_3: 'nose_adult_02_button', nose_5: 'nose_adult_16_wide_round', nose_8:
    'nose_adult_12_tall_bridge', nose_18: 'nose_adult_14_slim_diamond', nose_22: 'nose_adult_09_gentle_curve', nose_15: 'nose_adult_07_rounded_triangle',
    nose_24: 'nose_adult_02_button' },
  // Hairstyles taken out of the game: each becomes the nearest of the styles kept, by texture and length.
  hair: {
    hair_boy_long_06: 'hair_boy_updo_10_surfer_bun',
    hair_boy_long_08: 'hair_boy_updo_10_surfer_bun',
    hair_girl_long_02: 'hair_girl_long_06',
    hair_girl_long_05: 'hair_girl_long_06',
    hair_boy_medium_07: 'hair_boy_short_08',
    hair_boy_medium_06: 'hair_boy_short_08',
    hair_boy_medium_08: 'hair_boy_short_08',
    hair_boy_medium_05: 'hair_boy_short_01',
    hair_boy_medium_14: 'hair_boy_updo_07_fountain_pony',
    hair_girl_long_14: 'hair_boy_long_10',
    hair_boy_long_14: 'hair_boy_updo_06_braid_bun',
    hair_girl_medium_02: 'hair_girl_short_12',
    hair_girl_medium_06: 'hair_girl_short_12',
    hair_girl_short_06: 'hair_girl_short_12',
    hair_girl_medium_07: 'hair_girl_short_12',
    hair_girl_medium_05: 'hair_girl_long_07',
    hair_boy_long_01: 'hair_boy_updo_01_manbun',
    hair_boy_long_02: 'hair_boy_updo_01_manbun',
    hair_boy_long_03: 'hair_boy_updo_01_manbun',
    hair_boy_long_04: 'hair_boy_updo_03_curly_puff',
    hair_boy_long_05: 'hair_boy_updo_02_samurai',
    hair_boy_long_07: 'hair_boy_updo_01_manbun',
    hair_boy_long_09: 'hair_boy_updo_05_loc_bun',
    hair_boy_long_11: 'hair_boy_updo_06_braid_bun',
    hair_boy_long_12: 'hair_boy_updo_06_braid_bun',
    hair_boy_long_13: 'hair_boy_updo_05_loc_bun',
    hair_boy_long_15: 'hair_boy_updo_06_braid_bun',
    hair_boy_long_16: 'hair_boy_updo_03_curly_puff',
    hair_boy_medium_01: 'hair_boy_short_01',
    hair_boy_medium_02: 'hair_boy_short_01',
    hair_boy_medium_03: 'hair_boy_short_01',
    hair_boy_medium_04: 'hair_boy_short_05',
    hair_boy_medium_09: 'hair_boy_updo_05_loc_bun',
    hair_boy_medium_10: 'hair_boy_updo_06_braid_bun',
    hair_boy_medium_11: 'hair_boy_updo_06_braid_bun',
    hair_boy_medium_13: 'hair_boy_updo_05_loc_bun',
    hair_boy_medium_15: 'hair_boy_short_05',
    hair_boy_medium_16: 'hair_boy_updo_06_braid_bun',
    hair_boy_short_02: 'hair_boy_short_06',
    hair_boy_short_04: 'hair_boy_short_06',
    hair_boy_short_13: 'hair_boy_short_05',
    hair_boy_short_14: 'hair_boy_updo_06_braid_bun',
    hair_boy_short_16: 'hair_boy_short_09',
    hair_boy_updo_04_curtain_bun: 'hair_boy_updo_02_samurai',
    hair_boy_updo_08_royal_lowpony: 'hair_boy_updo_01_manbun',
    hair_boy_updo_09_spacebuns: 'hair_boy_updo_15_headband_puff',
    hair_boy_updo_12_twist_pineapple: 'hair_boy_updo_06_braid_bun',
    hair_boy_updo_13_braid_mohawk: 'hair_boy_updo_06_braid_bun',
    hair_boy_updo_14_double_lowbuns: 'hair_boy_updo_01_manbun',
    hair_boy_updo_16_halfup_braids: 'hair_boy_updo_06_braid_bun',
    hair_girl_long_01: 'hair_girl_long_06',
    hair_girl_long_03: 'hair_girl_long_06',
    hair_girl_long_04: 'hair_girl_long_06',
    hair_girl_long_08: 'hair_girl_long_06',
    hair_girl_long_10: 'hair_girl_long_07',
    hair_girl_long_11: 'hair_boy_long_10',
    hair_girl_long_12: 'hair_girl_long_07',
    hair_girl_long_13: 'hair_girl_medium_09',
    hair_girl_long_15: 'hair_boy_long_10',
    hair_girl_medium_01: 'hair_girl_long_06',
    hair_girl_medium_03: 'hair_girl_long_06',
    hair_girl_medium_04: 'hair_girl_long_06',
    hair_girl_medium_08: 'hair_girl_medium_09',
    hair_girl_medium_10: 'hair_girl_medium_12',
    hair_girl_medium_13: 'hair_girl_medium_09',
    hair_girl_medium_14: 'hair_girl_long_07',
    hair_girl_medium_15: 'hair_girl_long_07',
    hair_girl_medium_16: 'hair_girl_medium_12',
    hair_girl_short_01: 'hair_girl_short_04',
    hair_girl_short_02: 'hair_girl_short_04',
    hair_girl_short_03: 'hair_girl_short_04',
    hair_girl_short_07: 'hair_girl_short_04',
    hair_girl_short_08: 'hair_girl_short_04',
    hair_girl_short_09: 'hair_girl_short_05',
    hair_girl_short_13: 'hair_girl_short_11',
    hair_girl_short_14: 'hair_girl_short_11',
    hair_girl_short_15: 'hair_girl_short_11',
    hair_girl_short_16: 'hair_girl_short_11',
    hair_updo_01: 'hair_updo_02',
    hair_updo_03: 'hair_updo_02',
    hair_updo_04: 'hair_boy_long_10',
    hair_updo_05: 'hair_updo_02',
    hair_updo_06: 'hair_girl_long_07',
    hair_updo_07: 'hair_updo_02',
    hair_updo_08: 'hair_boy_long_10',
    hair_updo_09: 'hair_girl_medium_11',
    hair_updo_10: 'hair_girl_long_07',
    hair_updo_11: 'hair_girl_medium_09',
    hair_updo_12: 'hair_boy_long_10',
    hair_updo_13: 'hair_girl_medium_09',
    hair_updo_14: 'hair_girl_long_07',
    hair_updo_15: 'hair_boy_long_10',
    hair_updo_16: 'hair_boy_long_10',
  },
};
/** Brows that come with age, to men: from 84 an old man's brows grow bushy (a woman's keep their shape and gray). */
export const ELDER_BROWS = 'brows_man_04_bushy';
/**
 * Hair in old age: from ELDER_HAIR_AGE (when graying has turned hair mostly white) a woman or man is drawn with one of
 * the elder styles for their gender, unless their own style is one, or they have chosen their hair at the salon since (style.keepHair).
 * The styles: the ids listed here, chosen by hand from the existing ones, and every fitted style whose raw SVG is marked
 * data-elder="female" or "male" (elderHairStyles in js/CharacterAvatar.js).
 */
export const ELDER_HAIR_AGE = 70;
export const ELDER_HAIR = { female: [], male: [] };

// Clothes. The old outfits have been withdrawn while new ones are made: every list below is empty, so for now
// nobody wears clothes (portraits show bare shoulders) and the creator hides its Clothes tab. To add clothes, put
// the SVGs in assets/avatars/clothes/ (named outfit_<...>.svg), run python3 scripts/build-avatar-manifest.py, and
// list their ids here. Saves keep no outfit until there is one to give: then everyone is dressed again.

/** Everyday outfits, by who is likelier to wear them at random. Any can be chosen by anyone. */
/**
 * What a child of 7 to 13 (the kid head) wears: children's clothes, never a grown-up's (from 14, their own style). Empty for now:
 * the children's clothes are being redrawn, and until they are added here a child is drawn with no outfit.
 */
/**
 * A baby's hair (under 3), by hair texture: drawn on the baby template (assets/clothes_templates/baby_head_template.png)
 * and placed as drawn. Being redrawn: until styles are added here, a baby has no hair drawn.
 */
export const BABY_HAIR_BY_TEXTURE = { straight: ['hair_baby_straight_01_soft_fringe', 'hair_baby_straight_02_side_swoop', 'hair_baby_straight_03_fuzzy_crop'], wavy: ['hair_baby_wavy_01_wave_on_top', 'hair_baby_wavy_02_tousled', 'hair_baby_wavy_03_side_ripple'], curly: ['hair_baby_curly_01_curl_fringe', 'hair_baby_curly_02_soft_curls', 'hair_baby_curly_03_curl_tuft'], coily: ['hair_baby_coily_01_afro', 'hair_baby_coily_02_tiny_coils', 'hair_baby_coily_03_little_puff'] };
/**
 * Hair drawn for the kid head (7 to 13), on assets/clothes_templates/kid_hair_template.png: by gender, then by hair
 * texture. A kid wears one that suits their texture (seeded, so it stays the same through childhood); while a list is
 * empty they wear the older styles, as before.
 */
/**
 * Eyes drawn for the kid head (7 to 13), on assets/clothes_templates/kid_eyes_template.png, placed as drawn: by gender,
 * one per eye shape (EYE_SHAPES), each with the heritages that shape is more common in. A child wears the kid drawing of
 * the eye shape they were born with.
 */
export const KID_EYES = {
  female: Object.fromEntries(Object.entries(EYE_SHAPE_TAGS).map(([shape, tags], i) => [`eyes_kid_girl_2${i + 1}_${shape}`, tags])),
  male: Object.fromEntries(Object.entries(EYE_SHAPE_TAGS).map(([shape, tags], i) => [`eyes_kid_boy_2${i + 1}_${shape}`, tags])),
};

/**
 * Eyebrows drawn for the kid head (assets/CHATGPT_KID_BROWS_PROMPT.md), placed exactly as drawn: from 7 to 13 a child
 * wears the one for their gender of the brow shape they were born with (BROW_SHAPES).
 */
export const KID_BROWS = {
  female: BROW_SHAPES.map((b) => b[2]),
  male: BROW_SHAPES.map((b) => b[3]),
};



export const KID_HAIR = {
  female: { straight: ['hair_kid_girl_straight_01_blunt_bangs', 'hair_kid_girl_straight_02_ponytail', 'hair_kid_girl_straight_03_bob_headband', 'hair_kid_girl_straight_04_space_buns'], wavy: ['hair_kid_girl_wavy_05_side_braid', 'hair_kid_girl_wavy_06_half_up_bow', 'hair_kid_girl_wavy_07_dutch_braids', 'hair_kid_girl_wavy_08_pigtails'], curly: ['hair_kid_girl_curly_09_pineapple', 'hair_kid_girl_curly_10_ringlets', 'hair_kid_girl_curly_11_puff_pigtails'], coily: ['hair_kid_girl_coily_12_afro_puffs', 'hair_kid_girl_coily_13_box_braids_bun', 'hair_kid_girl_coily_14_afro_headband', 'hair_kid_girl_coily_15_bantu_knots'] },
  male: { straight: ['hair_kid_boy_straight_01_quiff', 'hair_kid_boy_straight_02_swept', 'hair_kid_boy_straight_03_side_fringe', 'hair_kid_boy_straight_04_buzz'], wavy: ['hair_kid_boy_wavy_05_surfer', 'hair_kid_boy_wavy_06_curtain_bangs', 'hair_kid_boy_wavy_07_textured_crop', 'hair_kid_boy_wavy_08_side_part'], curly: ['hair_kid_boy_curly_09_curly_top', 'hair_kid_boy_curly_10_curly_mop', 'hair_kid_boy_curly_11_frohawk'], coily: ['hair_kid_boy_coily_12_short_afro', 'hair_kid_boy_coily_13_high_top', 'hair_kid_boy_coily_14_sponge_twists', 'hair_kid_boy_coily_15_starter_locs'] },
};

export const KID_OUTFITS = { any: [],
  female: ['outfit_kid_16_girl_rainbow_tee', 'outfit_kid_17_girl_striped_top', 'outfit_kid_18_girl_denim_jacket', 'outfit_kid_19_girl_cat_hoodie', 'outfit_kid_20_girl_strawberry_sweatshirt', 'outfit_kid_21_girl_gingham_dress', 'outfit_kid_22_girl_cardigan_dress', 'outfit_kid_23_girl_daisy_top', 'outfit_kid_24_girl_overall_dress', 'outfit_kid_25_girl_party_dress',
    'outfit_kid_26_girl_hearts_sweater', 'outfit_kid_27_girl_butterfly_tee', 'outfit_kid_28_girl_ballet_wrap', 'outfit_kid_29_girl_bunny_hoodie', 'outfit_kid_30_girl_peasant_top'],
  male: ['outfit_kid_31_boy_track_jacket', 'outfit_kid_32_boy_puffer_jacket', 'outfit_kid_33_boy_rocket_sweatshirt', 'outfit_kid_34_boy_shark_hoodie', 'outfit_kid_35_boy_soccer_jersey', 'outfit_kid_36_boy_school_uniform', 'outfit_kid_37_boy_lightning_tee', 'outfit_kid_38_boy_raincoat', 'outfit_kid_39_boy_sweater_vest', 'outfit_kid_40_boy_basketball_tank', 'outfit_kid_41_boy_denim_hoodie', 'outfit_kid_42_boy_dino_tee', 'outfit_kid_43_boy_plaid_flannel', 'outfit_kid_44_boy_striped_longsleeve', 'outfit_kid_45_boy_polo'] };

export const OUTFITS = {
  any: ['outfit_54_denim_jacket_tee', 'outfit_55_zip_hoodie', 'outfit_56_vneck_sweater', 'outfit_57_polo_shirt', 'outfit_58_tank_top'],
  female: ['outfit_59_lightning_sweatshirt', 'outfit_61_high_neck_top', 'outfit_62_cropped_moto_jacket'],
  male: ['outfit_64_flannel_shirt', 'outfit_66_denim_shirt', 'outfit_67_varsity_jacket'],
  // What a baby or toddler wears (0 to 6, one head): drawn on its template, assets/clothes_templates/baby_head_template.png.
  baby: ['outfit_baby_01_cream_onesie', 'outfit_baby_02_overalls', 'outfit_baby_03_dot_bib', 'outfit_baby_04_bowtie_vest', 'outfit_baby_05_star_pajamas', 'outfit_baby_07_cable_sweater', 'outfit_baby_09_yellow_collar',
    'outfit_baby_10_suspenders_bowtie'],
};

/** Royal dress, by sex where the art suggests it. */
export const ROYAL = {
  outfits: { female: ['outfit_45_princess_sweetheart', 'outfit_52_princess_starlight'],
    male: ['outfit_46_prince_epaulettes'], baby: ['outfit_baby_06_royal_cape', 'outfit_baby_08_royal_christening_gown'],
    // A royal child of 7 to 13 (the kid head), drawn on its template: princes and princesses; an empty list is plain children's clothes.
    // The heir to the throne, at that age, wears their own (kidHeir), whichever of the others they were given.
    // A noble child of 7 to 13: the plainer of the royal kids' outfits, with no crown, royal sash, epaulettes or ermine.
    nobleKid: { male: ['outfit_kid_01_royal_tunic', 'outfit_kid_03_royal_blazer', 'outfit_kid_15_noble_riding_jacket'],
      female: ['outfit_kid_08_princess_sailor', 'outfit_kid_13_noble_velvet_dress', 'outfit_kid_14_noble_ribbon_waistcoat'] },
    kidHeir: { male: 'outfit_kid_06_heir_jacket', female: 'outfit_kid_12_heir_princess_starry' },
    kid: { male: ['outfit_kid_01_royal_tunic', 'outfit_kid_02_royal_sailor', 'outfit_kid_03_royal_blazer', 'outfit_kid_04_royal_ceremonial', 'outfit_kid_05_royal_velvet_cape'],
      female: ['outfit_kid_07_princess_dress', 'outfit_kid_08_princess_sailor', 'outfit_kid_09_princess_pinafore', 'outfit_kid_10_princess_ceremonial', 'outfit_kid_11_princess_capelet'] }, monarch: { male: ['outfit_47_sovereign_ermine'], female: ['outfit_47_sovereign_ermine', 'outfit_51_imperial_fan_collar', 'outfit_53_imperial_ruby'] },
    // What a titled noble wears, grown up, with the coronet: a marquess, an earl or a duke alike.
    noble: { female: ['outfit_48_noble_cameo'], male: ['outfit_49_noble_cravat'] },
    // Some titles have their own dress: a duke or a duchess wears this instead.
    nobleByTitle: { duke: { male: ['outfit_50_duke_mantle'], female: ['outfit_50_duke_mantle'] } } },
  // Grown-up dress: worn from 18. A younger royal wears one of the others on their list.
  grownOnly: ['outfit_45_princess_sweetheart', 'outfit_46_prince_epaulettes', 'outfit_47_sovereign_ermine', 'outfit_48_noble_cameo', 'outfit_49_noble_cravat', 'outfit_50_duke_mantle', 'outfit_51_imperial_fan_collar', 'outfit_52_princess_starlight', 'outfit_53_imperial_ruby'],
  crowns: { sovereign: 'crown_09_sovereign', obsidian: 'crown_13_obsidian_sovereign', empress: 'crown_12_empress', emperor: 'crown_14_imperial_laurel', monarch: { male: 'crown_01_king', female: 'crown_15_queen' }, queen: 'crown_15_queen', heir: { male: 'crown_17_crown_prince', female: 'crown_16_crown_princess' },
    royal: { male: 'crown_11_prince_band', female: 'crown_10_princess_tiara' }, child: 'crown_11_prince_band', princess: 'crown_10_princess_tiara', crownPrincess: 'crown_16_crown_princess', crownPrince: 'crown_17_crown_prince', noble: 'crown_06_noble_coronet' },
};

/** Where each crown drawing meets the head: the middle of its lower edge (seat) and its highest point (top), in its 512 frame. */
export const CROWN_SEATS = { crown_09_sovereign: { seat: 167.6, top: 45.9 }, crown_10_princess_tiara: { seat: 154, top: 68.5 },
  crown_11_prince_band: { seat: 173.2, top: 111.4 }, crown_12_empress: { seat: 169, top: 73 }, crown_13_obsidian_sovereign: { seat: 164.2, top: 50.9 },
  crown_14_imperial_laurel: { seat: 161, top: 84 }, crown_15_queen: { seat: 169.6, top: 42.6 }, crown_16_crown_princess: { seat: 161.8, top: 86.8 },
  crown_17_crown_prince: { seat: 172.5, top: 78.8 } };

/** Work clothes the portrait wears, by career id (engine/career.js). */
export const CAREER_DRESS = {
  // The work uniforms (police, firefighter, military, doctor, suit) are being redrawn: until then, people wear their own clothes at work.
};

/** A baby (under 3) has a binky in place of a mouth: blue for a boy, pink for a girl (the portrait sets --binkie-color). */
export const PACIFIER = { id: 'pacifier_01', boy: '#5aa7f0', girl: '#f48cc4' };
/** What a prisoner wears: being redrawn; until then, their own clothes. */
export const PRISON = null;
export const GRADUATION = { outfit: null }; // the gown is being redrawn

/**
 * Hairstyles that hide an eye or much of the face (measured: see README). Nobody is given one
 * at random; they can still be chosen in the creator or the salon.
 */
export const HAIR_COVERS_FACE = [
  'hair_updo_02', 'hair_girl_medium_12', 'hair_boy_updo_01_manbun', ];
