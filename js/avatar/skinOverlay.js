// What a portrait shows of a person's skin health: breakouts, the flat marks they leave, acne scars, and rosacea's
// redness, bumps and small vessels. Drawn from what the Health Engine says (engine/health/skin.js skinLook), never
// from the appearance settings: a medical condition cannot be unticked in the editor, and ordinary pores, texture
// and freckles are appearance, not illness.
//
// Everything is drawn in the template face's coordinates (the frame every part was fitted to), and CharacterAvatar
// moves it onto each head with the same fit as make-up and clips it to that head's skin, so it follows every face
// shape and age. Spots are placed by the record's own seed: the same record always draws the same face, opening a
// screen changes nothing, and the game's dice are never touched. Colors are worked out from the person's own skin
// tone: on deeper skin, inflammation reads as darker, browner spots and marks rather than bright red ones.
import { mixHex } from './color.js';

/** A small generator of its own, from a seed (mulberry32). */
function prng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Where on the template face things may go, as boxes [x0, y0, x1, y1]. They keep clear of the eyes (about y 270–310),
 * brows (240–262), nose (300–350 near the middle) and lips (370–402), so nothing sits on a feature.
 */
export const ZONES = {
  forehead: [[208, 192, 304, 232]],
  cheeks: [[170, 318, 212, 360], [300, 318, 342, 360]],
  chin: [[238, 404, 274, 418]],
  jaw: [[182, 366, 210, 394], [302, 366, 330, 394]],
  // Rosacea is central: the cheeks beside the nose, between the brows, the chin.
  centralCheeks: [[196, 312, 232, 352], [280, 312, 316, 352]],
};
const inZone = (list, rnd) => { const z = list[Math.floor(rnd() * list.length)]; return [z[0] + rnd() * (z[2] - z[0]), z[1] + rnd() * (z[3] - z[1])]; };

/** How bright a color is, 0–1. */
function lum(hex) {
  const h = String(hex ?? '#c8a080').replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => { const v = (parseInt(h.slice(i, i + 2), 16) || 0) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The colors for this skin tone (deep: 0 for the lightest tones, 1 for the deepest). */
export function skinPalette(skin) {
  const deep = Math.max(0, Math.min(1, (0.45 - lum(skin)) / 0.4));
  return {
    deep,
    // An inflamed spot: red on light skin, a deeper red-brown on deep skin.
    papule: mixHex(skin, mixHex('#d2493f', '#2a0f0a', deep), 0.55 + 0.05 * deep),
    // A raised spot catches the light: a small highlight, as the art's cel shading does.
    shine: mixHex(skin, '#ffffff', 0.32 - 0.08 * deep),
    papuleEdge: mixHex(skin, mixHex('#b23a33', '#2a0f0a', deep), 0.4),
    // A blocked pore: a small dark point.
    comedo: mixHex(skin, '#1e140f', 0.55 + 0.1 * deep),
    // The pale center of a pustule.
    head: mixHex(skin, '#fff3d6', 0.55),
    // Marks: brown (hyperpigmentation), pink-red (erythema), each flat and soft.
    pih: mixHex(skin, '#2a170e', 0.3 + 0.15 * deep),
    pie: mixHex(skin, mixHex('#d9646a', '#7a3a3a', deep), 0.32),
    // Scars: a shallow dip, a shade darker on its lower edge.
    scar: mixHex(skin, '#000000', 0.07),
    scarEdge: mixHex(skin, '#000000', 0.2),
    // Rosacea: a flush of redness (darker and duskier on deep skin), its bumps, and fine vessels.
    flush: mixHex(skin, mixHex('#e0505a', '#5a1a20', deep), 0.5 + 0.1 * deep),
    bump: mixHex(skin, mixHex('#c9424a', '#2e0e10', deep), 0.55),
    vessel: mixHex(skin, mixHex('#c2303a', '#3a1016', deep), 0.6),
  };
}

const f1 = (x) => Math.round(x * 10) / 10;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}"${extra}/>`;

/** Breakouts: how many of each kind, by severity (1 mild, 2 moderate, 3 severe). */
const ACNE_MIX = { 1: { comedo: 5, papule: 4, pustule: 0, large: 0 }, 2: { comedo: 6, papule: 8, pustule: 3, large: 1 }, 3: { comedo: 6, papule: 11, pustule: 5, large: 4 } };

function acneMarkup(a, pal) {
  const out = [];
  const rnd = prng(a.seed);
  // Teenage acne: forehead, cheeks and chin. Adult acne: more along the jaw and chin.
  const zones = a.adult ? [ZONES.jaw, ZONES.jaw, ZONES.chin, ZONES.cheeks] : [ZONES.forehead, ZONES.cheeks, ZONES.cheeks, ZONES.chin];
  const where = () => inZone(zones[Math.floor(rnd() * zones.length)], rnd);
  // Marks first (under any active spots), then scars, then breakouts.
  const mrk = prng(a.seed ^ 0x5bd1e995);
  for (const [kind, n] of [['pie', a.pie], ['pih', a.pih]]) {
    for (let i = 0; i < Math.round(n * 3); i++) {
      const [x, y] = inZone([ZONES.cheeks, ZONES.chin, ZONES.forehead, ZONES.jaw][Math.floor(mrk() * 4)], mrk);
      out.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(3.4 + mrk() * 1.8)}" ry="${f1(2.8 + mrk() * 1.4)}" fill="${pal[kind]}" opacity=".75" data-skin="${kind}"/>`);
    }
  }
  if (a.scars) {
    const sc = prng(a.scarSeed);
    for (let i = 0; i < a.scars * 4; i++) {
      const [x, y] = inZone(ZONES.cheeks, sc);
      const r = 2.2 + sc() * 1.4;
      out.push(`<g data-skin="scar" opacity="${a.softened ? 0.55 : 0.85}">${dot(x, y, r, pal.scar)}<path d="M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r * 0.8)} 0 0 0 ${f1(2 * r)} 0" fill="none" stroke="${pal.scarEdge}" stroke-width=".9" stroke-linecap="round"/></g>`);
    }
  }
  const mix = ACNE_MIX[a.sev];
  if (mix) {
    for (let i = 0; i < mix.comedo; i++) { const [x, y] = where(); out.push(dot(x, y, 1.6 + rnd() * 0.5, pal.comedo, ' data-skin="comedo"')); }
    for (let i = 0; i < mix.papule; i++) { const [x, y] = where(); const r = 3 + rnd() * 1.2; out.push(`<g data-skin="papule">${dot(x, y, r, pal.papule)}${dot(x - r * 0.35, y - r * 0.35, r * 0.3, pal.shine)}</g>`); }
    for (let i = 0; i < mix.pustule; i++) { const [x, y] = where(); const r = 3.6 + rnd() * 1; out.push(`<g data-skin="pustule">${dot(x, y, r, pal.papule)}${dot(x - 0.3, y - 0.4, r * 0.45, pal.head)}</g>`); }
    for (let i = 0; i < mix.large; i++) { const [x, y] = inZone(a.adult ? ZONES.jaw : ZONES.cheeks, rnd); const r = 5.2 + rnd() * 1.6; out.push(`<g data-skin="large">${dot(x, y, r + 1.8, pal.papuleEdge, ' opacity=".55"')}${dot(x, y, r, pal.papule)}${dot(x - r * 0.35, y - r * 0.35, r * 0.25, pal.shine)}</g>`); }
  }
  return out.join('');
}

function rosaceaMarkup(r, pal) {
  const out = [];
  const rnd = prng(r.seed);
  const level = r.sev + (r.flare ? 1 : 0);
  // Central redness: soft flat patches on the cheeks beside the nose, and over the chin; stronger in a flare.
  if (level >= 1) {
    const op = Math.min(0.6, 0.2 + 0.1 * level + 0.12 * pal.deep);
    out.push(`<g data-skin="flush" opacity="${f1(op * 100) / 100}" fill="${pal.flush}">`
      + `<ellipse cx="216" cy="332" rx="${18 + 2 * level}" ry="${13 + level}"/><ellipse cx="296" cy="332" rx="${18 + 2 * level}" ry="${13 + level}"/>`
      + `${level >= 2 ? '<ellipse cx="256" cy="410" rx="13" ry="6"/><ellipse cx="256" cy="246" rx="9" ry="5"/>' : ''}</g>`);
  }
  if (r.sev >= 2) for (let i = 0; i < 3 * r.sev; i++) { const [x, y] = inZone(ZONES.centralCheeks, rnd); out.push(dot(x, y, 2.2 + rnd() * 0.8, pal.bump, ' data-skin="bump"')); }
  for (let i = 0; i < r.vessels * 3; i++) {
    const [x, y] = inZone(ZONES.centralCheeks, rnd);
    const d = `M${f1(x)} ${f1(y)}q${f1(3 + rnd() * 2)} ${f1(-2 + rnd() * 4)} ${f1(6 + rnd() * 3)} ${f1(-1 + rnd() * 2)}t${f1(5 + rnd() * 2)} ${f1(-1 + rnd() * 2)}`;
    out.push(`<path d="${d}" fill="none" stroke="${pal.vessel}" stroke-width=".8" stroke-linecap="round" opacity=".85" data-skin="vessel"/>`);
  }
  return out.join('');
}

/**
 * The overlay's markup, in template coordinates, or '' when there is nothing to show.
 * @param {object|null} skin  skinLook's result
 * @param {string} skinColor  the face's skin color
 */
export function skinOverlayMarkup(skin, skinColor) {
  if (!skin) return '';
  const pal = skinPalette(skinColor);
  return `${skin.rosacea ? rosaceaMarkup(skin.rosacea, pal) : ''}${skin.acne ? acneMarkup(skin.acne, pal) : ''}`;
}
