// What a portrait shows of someone's skin health, read from their health record alone (health.skin, kept by
// engine/health/skin.js). Kept apart from the engine, with no imports, so portraits can use it anywhere without
// pulling the Health Engine in. Nothing random: the same record always gives the same face.

/** The same stable hash as the Health Engine's (engine/health/util.js hashOf). */
function hashOf(...parts) {
  let h = 2166136261;
  for (const ch of parts.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * What a portrait shows of this person's skin, from the record alone: nothing random, nothing that changes on
 * opening the screen. Null when there is nothing to show. (js/avatar/skinOverlay.js draws it.)
 */
export function skinLook(p) {
  const s = p?.health?.skin;
  if (!s) return null;
  const out = {};
  for (const rec of s.conds) {
    if (rec.kind === 'acne') {
      const marks = { pih: Math.round(rec.marks.pih * 2) / 2, pie: Math.round(rec.marks.pie * 2) / 2 };
      const sev = rec.status === 'active' ? rec.severity : 0;
      if (!sev && !rec.scars && marks.pih < 0.5 && marks.pie < 0.5) continue;
      out.acne = { sev, seed: hashOf(p.id, rec.id, rec.episode, rec.patternAbs ?? rec.onsetAbs), adult: !!rec.adult || (p.age ?? 0) >= 25, pih: marks.pih, pie: marks.pie,
        scars: rec.scars, softened: !!rec.scarsSoftened, scarSeed: hashOf(p.id, rec.id, 'scars') };
    } else if (rec.kind === 'rosacea' && rec.status !== 'resolved') {
      out.rosacea = { sev: rec.severity, flare: rec.flareUntil != null, vessels: rec.vessels, seed: hashOf(p.id, rec.id) };
    }
  }
  return Object.keys(out).length ? out : null;
}

/** A patient's (or anyone's) portrait skin, from their record. */
export const skinLookOf = (person) => (person?.health?.skin ? skinLook(person) : null);
