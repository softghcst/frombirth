/**
 * What every look part is called in the game (the dressing room, the salon, the character creator): a real name, in
 * Title Case. The art files' own labels ("Long, style 6", "Kid rainbow tee", "Elder beehive") are where a name starts;
 * NAMES gives the ones that need it a proper name, and titleCase capitalizes the rest. catalog.js runs every part
 * through displayName.
 */

/** Real names by part id, for parts whose file label is only a length and a number, or reads oddly. */
export const NAMES = {
  // Hair drawn before the pipeline had names
  hair_boy_long_10: 'Long Micro Braids', hair_boy_medium_12: 'Curly Fro', hair_boy_short_01: 'Tousled Spikes',
  hair_boy_short_03: 'Messy Fringe', hair_boy_short_05: 'Curly Mop', hair_boy_short_06: 'Side Swoop',
  hair_boy_short_07: 'Smooth Crop', hair_boy_short_08: 'Swept Spikes', hair_boy_short_09: 'High Top Twists',
  hair_boy_short_10: 'Wave Cut', hair_boy_short_11: 'Curly Taper', hair_boy_short_12: 'Twist Fringe',
  hair_boy_short_15: 'Starter Locs',
  hair_boy_updo_01_manbun: 'Wavy Man Bun', hair_boy_updo_02_samurai: 'Samurai Topknot', hair_boy_updo_03_curly_puff: 'Curly High Puff',
  hair_boy_updo_05_loc_bun: 'Loc Bun', hair_boy_updo_06_braid_bun: 'Braid Bun', hair_boy_updo_07_fountain_pony: 'Fountain Ponytail',
  hair_boy_updo_10_surfer_bun: 'Surfer Bun', hair_boy_updo_11_high_ponytail: 'High Ponytail', hair_boy_updo_15_headband_puff: 'Headband Puff',
  hair_girl_long_06: 'Wavy Pigtails', hair_girl_long_07: 'Long Loose Curls', hair_girl_long_09: 'Long Box Braids',
  hair_girl_long_16: 'Braided Top Bun', hair_girl_medium_09: 'Center Part Locs', hair_girl_medium_11: 'Big Curly Bob',
  hair_girl_medium_12: 'Side Part Twists', hair_girl_short_04: 'Shaggy Bob', hair_girl_short_05: 'Curly Pixie Bob',
  hair_girl_short_10: 'Short Box Braids', hair_girl_short_11: 'Rounded Afro', hair_girl_short_12: 'Curly Side Sweep',
  hair_updo_02: 'Curly Twin Buns',
  // Picture-drawn hair whose traced names need a hyphen, an order or an elder's prefix taken off
  curtain_bangs_90s: '90s Curtain Bangs', half_up_half_down_waves: 'Half-Up Half-Down Waves', flipped_half_up: 'Flipped Half-Up',
  shoulder_length_locs: 'Shoulder-Length Locs', side_swept_bob: 'Side-Swept Bob', swept_back_pompadour: 'Swept-Back Pompadour',
  swept_back_waves: 'Swept-Back Waves', space_buns_bangs: 'Space Buns with Bangs',
  elder_balding_sides: 'Thinning Top', elder_beehive: 'Beehive', elder_braided_bun: 'Braided Chignon', elder_crown_braid: 'Crown Braid',
  elder_low_bun: 'Low Bun', elder_short_curls: 'Set Curls', elder_short_layers: 'Short Layers', elder_soft_waves: 'Soft Waves',
  elder_swirl_updo: 'Swirl Updo', elder_twists: 'Soft Twists',
  hair_baby_coily_01_afro: 'Little Afro', hair_baby_wavy_02_tousled: 'Tousled Waves',
  outfit_54_denim_jacket_tee: 'Denim Jacket and Tee',
};

/** Names fixed wherever they come from (a feature shape has a woman's and a man's drawing, each with its own id). */
const RENAME = {
  'Cupids Bow': "Cupid's Bow", 'Deep Set': 'Deep-Set', 'Full Lips': 'Full', 'High Neck Top': 'High-Neck Top',
  'Dot Bib': 'Polka Dot Bib', 'Bowtie Vest': 'Bow Tie Vest', 'Cable Sweater': 'Cable Knit Sweater',
  'Yellow Collar': 'Yellow Collared Top', 'Suspenders Bowtie': 'Suspenders and Bow Tie', 'Striped Longsleeve': 'Striped Long-Sleeve Top',
  'Ballet Wrap': 'Ballet Wrap Top', 'Polo': 'Polo Shirt', 'Clean shaven': 'Clean-Shaven',
};

/** Words kept lowercase inside a name (not at its start or after an opening bracket). */
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with', 'under']);

/** Title Case: each word capitalized, and each part of a hyphenated one, except small joining words. */
export function titleCase(name) {
  return String(name).split(' ').map((word, i, all) => {
    const start = i === 0 || /\($/.test(all[i - 1] ?? '') || word.startsWith('(');
    const bare = word.replace(/^\(/, '').toLowerCase();
    if (!start && SMALL.has(bare)) return word.toLowerCase();
    return word.split('-').map((p) => p.replace(/^(\(?)([a-z])/, (m, b, c) => b + c.toUpperCase())).join('-');
  }).join(' ');
}

/** Prefixes a file's label carries that are not part of the name: a child's or an elder's set, a baby hair's texture. */
const PREFIX = /^(?:Kid|Elder|Coily|Curly|Straight|Wavy) (?=\S)/i;
const BABY = /^hair_baby_/;

/** A part's name as shown: its real name, else its label without a set prefix, in Title Case. */
export function displayName(id, label) {
  if (NAMES[id]) return NAMES[id];
  let name = String(label ?? id);
  if (/^outfit_kid_|^hair_kid_|^elder_/.test(id) || BABY.test(id)) name = name.replace(PREFIX, '');
  const t = titleCase(name);
  return RENAME[t] ?? t;
}
