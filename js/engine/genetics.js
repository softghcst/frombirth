// Heredity: what a child takes from its parents, and what it is born with.
import { rng } from '../rng.js';
import { randomAppearance as avatarRandom, inheritAppearance as avatarInherit } from '../avatar/inherit.js';
import { oneOf, heritageFor, heritageDice } from '../avatar/heritage.js';
import { skinDepth } from '../avatar/catalog.js';
import { clamp } from '../util.js';
import { ADDED_TALENTS, LATER_TALENTS } from '../data/talents.js';
import { TRAITS, TRAIT_BY_ID } from '../data/traits.js';
import { BIRTH_CONDITIONS } from '../data/birthConditions.js';
import { clashes } from './traits.js';

export const SKIN_TONES = 6;
export const HAIR_COLORS = 5;
export const HAIR_STYLES = 3;
export const EYE_COLORS = 4;

const stat = (mean, spread) => Math.round(clamp(rng.around(mean, spread)));

/** A face for someone with no known parents. skinHint is a skin depth (see js/avatarPalettes.js). */
export const randomAppearance = (skinHint, gender, heritage) => avatarRandom(skinHint, gender, heritage);

export const randomTraits = (n = rng.int(1, 2)) => {
  const pool = TRAITS.map((t) => t.id);
  const out = [];
  while (out.length < n && pool.length) { // as many as asked for: a clashing draw is set aside, not counted
    const id = pool.splice(rng.int(0, pool.length - 1), 1)[0];
    if (clashes(id, out)) continue; // never two opposites (an outgoing loner)
    out.push(id);
  }
  return out;
};

export const randomTalents = () => {
  const t = { music: rng.int(0, 55), sports: rng.int(0, 55), acting: rng.int(0, 55), crime: rng.int(0, 55),
    singing: rng.int(0, 55), dance: rng.int(0, 55) };
  return addedTalents(t, () => 28, 0, 55);
};

/**
 * The talents added after the first six (art, writing, technology, math and science), drawn from dice of their own,
 * seeded from the game's, so that adding them changes no other roll in a life. `mean(id)` is what to center on.
 */
export function addedTalents(t, mean, lo = 0, hi = 100, spread = 24, giftChance = 0) {
  // Seeded from the game's dice and the talents already drawn: the same life gives the same talents, however it is played.
  let x = Object.values(t).reduce((h, v) => (Math.imul(h ^ (v | 0), 0x9e3779b1) >>> 0), rng.state()) >>> 0;
  const next = () => { x = (x + 0x6D2B79F5) >>> 0; let r = x; r = Math.imul(r ^ (r >>> 15), r | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const roll = (id) => { if (t[id] == null) t[id] = Math.round(clamp(mean(id) + (next() + next() + next() - 1.5) / 1.5 * spread, lo, hi)); };
  const first = ADDED_TALENTS.filter((id) => !LATER_TALENTS.includes(id));
  first.forEach(roll);
  // Now and then a real gift for one of them, as the first six have.
  if (next() < giftChance) { const id = first[Math.floor(next() * first.length)]; t[id] = Math.max(t[id], 75 + Math.floor(next() * 26)); }
  // Talents added later still (persuasion) come last, on the same dice, so that every roll before them is unchanged.
  for (const id of LATER_TALENTS) {
    const had = t[id] != null;
    roll(id);
    if (!had && next() < giftChance / first.length) t[id] = Math.max(t[id], 75 + Math.floor(next() * 26));
  }
  return t;
}

/**
 * A heritage for someone's partner: most often one of the person's own heritages, otherwise one common where the person
 * was born. Null when the person's heritage is not known (an older save): the partner is then drawn as before heritage.
 * @param {{appearance?:object, bornIn?:string, countryId?:string}} person
 */
export function partnerHeritage(person) {
  const own = person?.appearance?.inherited?.heritage;
  if (!own) return null;
  const where = person.bornIn ?? person.countryId;
  return where && heritageDice('partner').chance(0.2) ? heritageFor(where) : oneOf(own);
}

/** Stand-in genome for a parent who is not in the picture. */
export function unknownParent(other) {
  return {
    // Most often of the other parent's heritage (one of theirs, if they are of several), sometimes of their country's.
    appearance: randomAppearance(skinDepth(other.appearance), undefined, partnerHeritage(other)),
    traits: randomTraits(1),
    talents: randomTalents(),
    meters: { intellect: stat(55, 35), charm: stat(55, 35), health: stat(80, 20), crazy: stat(30, 35) },
  };
}

/** A child's face, mixed from what each parent was born with (never from their styling). */
export const inheritAppearance = (mother, father) => avatarInherit(mother?.appearance, father?.appearance);

/**
 * Each parental trait has a 45% chance of passing on; now and then a child
 * shows a trait neither parent has.
 * @returns {{traits:string[], sources:Object<string,'mother'|'father'|'self'>}}
 */
export function inheritTraits(mother, father) {
  const sources = {};
  for (const [who, parent] of [['mother', mother], ['father', father]]) {
    for (const id of parent.traits ?? []) {
      if (TRAIT_BY_ID[id] && !sources[id] && rng.chance(0.45)) sources[id] = who;
    }
  }
  const own = Object.keys(sources).length;
  if (own === 0 || (own < 3 && rng.chance(0.2))) {
    const fresh = TRAITS.map((t) => t.id).filter((id) => !sources[id]);
    sources[rng.pick(fresh)] = 'self';
  }
  // Never two opposites: the first one wins (a child can take after one parent's temper and not the other's calm).
  const traits = Object.keys(sources).reduce((list, id) => (clashes(id, list) ? list : [...list, id]), []).slice(0, 3);
  return { traits, sources: Object.fromEntries(traits.map((id) => [id, sources[id]])) };
}

/** Talents regress toward the parents' average. `gift` forces one to be exceptional. */
export function inheritTalents(mother, father, gift) {
  const t = {};
  for (const key of ['music', 'sports', 'acting', 'crime', 'singing', 'dance']) {
    const mean = ((mother.talents?.[key] ?? 28) + (father.talents?.[key] ?? 28)) / 2;
    t[key] = Math.round(clamp(rng.around(mean, 24)));
  }
  const chosen = gift && !ADDED_TALENTS.includes(gift) ? gift : gift ? null : (rng.chance(0.25) ? rng.pick(Object.keys(t)) : null);
  if (chosen) t[chosen] = Math.max(t[chosen], rng.int(75, 100));
  addedTalents(t, (id) => ((mother.talents?.[id] ?? 28) + (father.talents?.[id] ?? 28)) / 2, 0, 100, 24, chosen || gift ? 0 : 0.15);
  if (gift && ADDED_TALENTS.includes(gift)) t[gift] = Math.max(t[gift], 75 + (rng.state() % 26));
  return t;
}

export function inheritStats(mother, father) {
  const avg = (k) => (mother.meters[k] + father.meters[k]) / 2;
  return {
    stats: {
      mood: stat(80, 20),
      health: stat(70 + avg('health') * 0.2, 16),
      intellect: stat(avg('intellect'), 22),
      charm: stat(avg('charm'), 22),
    },
    hidden: {
      karma: 50, discipline: stat(50, 30), willpower: stat(50, 30),
      fertility: stat(70, 25), fame: 0, crazy: stat(avg('crazy'), 20),
    },
  };
}

/** @returns {typeof BIRTH_CONDITIONS} at most two */
export function rollBirthConditions() {
  return BIRTH_CONDITIONS.filter((b) => rng.chance(b.chance)).slice(0, 2);
}

/** Applies a trait's or birth condition's stat, hidden and talent modifiers. */
export function applyMods(person, def) {
  for (const group of ['stats', 'hidden', 'talents']) {
    for (const [k, v] of Object.entries(def[group] ?? {})) {
      person[group][k] = clamp(person[group][k] + v);
    }
  }
  // Skills (data/skills.js): what a school or a club teaches, coding, robotics, public speaking. They grow toward 100.
  for (const [k, v] of Object.entries(def.skills ?? {})) {
    person.skills ??= {};
    person.skills[k] = Math.min(100, Math.max(0, (person.skills[k] ?? 0) + v));
  }
}
