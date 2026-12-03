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
  cheeks: [[170, 328, 212, 366], [300, 328, 342, 366]],
  chin: [[238, 404, 274, 418]],
  jaw: [[182, 366, 210, 394], [302, 366, 330, 394]],
  // Rosacea is central: the cheeks beside the nose, between the brows, the chin.
  centralCheeks: [[196, 312, 232, 352], [280, 312, 316, 352]],
};
/**
 * The band of the eyes and brows (y 236–320 across the face), which nothing of the skin overlay may reach into: a
 * spot whose outermost ring (halo included) would touch it is moved just above or below it, whichever is nearer.
 */
const EYE_BAND = [236, 320];
export function clearOfEyes(y, reach, low = 0) {
  const top = EYE_BAND[0];
  const bottom = EYE_BAND[1] + low;
  if (y + reach <= top || y - reach >= bottom) return y;
  return y < (top + bottom) / 2 ? top - reach : bottom + reach;
}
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
    // An inflamed spot: red on light skin; on deep skin a dark red-brown to violet-brown, well darker than the skin
    // around it (it is the darkness and the raised shine, not redness, that make it show).
    papule: mixHex(skin, mixHex('#d2493f', '#1c0807', deep), 0.55 + 0.2 * deep),
    // A raised spot catches the light: a highlight, as the art's cel shading does. On deep skin the highlight is
    // what shows the dome, so it is stronger there, not weaker.
    shine: mixHex(skin, '#ffffff', 0.3 + 0.2 * deep),
    papuleEdge: mixHex(skin, mixHex('#b23a33', '#2a0d0c', deep), 0.4 + 0.15 * deep),
    // The darker halo around an inflamed spot on deep skin (the start of a mark), barely there on light skin.
    halo: mixHex(skin, mixHex('#b4524a', '#120604', deep), 0.25 + 0.2 * deep),
    // A blocked pore: a small dark point.
    comedo: mixHex(skin, '#140c08', 0.55 + 0.25 * deep),
    // The pale center of a pustule.
    head: mixHex(skin, '#fff3d6', 0.55 + 0.1 * deep),
    // Marks: brown (hyperpigmentation), pink-red (erythema), each flat and soft.
    pih: mixHex(skin, '#1e0f08', 0.3 + 0.25 * deep),
    pie: mixHex(skin, mixHex('#d9646a', '#5a2226', deep), 0.32 + 0.1 * deep),
    // Scars: a shallow dip, a shade darker on its lower edge, with a faint light rim on deep skin.
    scar: mixHex(skin, '#000000', 0.07 + 0.08 * deep),
    scarEdge: mixHex(skin, '#000000', 0.2 + 0.15 * deep),
    // Rosacea: a flush of redness (darker, duskier and more violet on deep skin), its bumps, and fine vessels.
    flush: mixHex(skin, mixHex('#e0505a', '#5c1028', deep), 0.5 + 0.2 * deep),
    blotch: mixHex(skin, mixHex('#d8404c', '#4a0c1c', deep), 0.6 + 0.2 * deep),
    bump: mixHex(skin, mixHex('#c9424a', '#220a0c', deep), 0.6 + 0.15 * deep),
    vessel: mixHex(skin, mixHex('#c2303a', '#3a1016', deep), 0.6),
  };
}

const f1 = (x) => Math.round(x * 10) / 10;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}"${extra}/>`;

/** Breakouts: how many of each kind, by severity (1 mild, 2 moderate, 3 severe). */
const ACNE_MIX = { 1: { comedo: 5, papule: 4, pustule: 0, large: 0 }, 2: { comedo: 6, papule: 8, pustule: 3, large: 1 }, 3: { comedo: 6, papule: 11, pustule: 5, large: 4 } };

function acneMarkup(a, pal, low = 0) {
  const out = [];
  const rnd = prng(a.seed);
  // On deep skin spots are drawn a touch larger, each with a dark halo, so they read at portrait size.
  const k = 1 + 0.25 * pal.deep;
  const halo = (x, y, r) => (pal.deep > 0.2 ? dot(x, y, r * 1.55, pal.halo, ` opacity="${f1(0.35 + 0.35 * pal.deep)}"`) : '');
  // Teenage acne: forehead, cheeks and chin. Adult acne: more along the jaw and chin.
  const zones = a.adult ? [ZONES.jaw, ZONES.jaw, ZONES.chin, ZONES.cheeks] : [ZONES.forehead, ZONES.cheeks, ZONES.cheeks, ZONES.chin];
  const where = () => inZone(zones[Math.floor(rnd() * zones.length)], rnd);
  // Marks first (under any active spots), then scars, then breakouts.
  const mrk = prng(a.seed ^ 0x5bd1e995);
  for (const [kind, n] of [['pie', a.pie], ['pih', a.pih]]) {
    for (let i = 0; i < Math.round(n * 3); i++) {
      const [x, y0] = inZone([ZONES.cheeks, ZONES.chin, ZONES.forehead, ZONES.jaw][Math.floor(mrk() * 4)], mrk);
      const rx = (3.4 + mrk() * 1.8) * k, ry = (2.8 + mrk() * 1.4) * k;
      const y = clearOfEyes(y0, ry, low);
      out.push(`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${pal[kind]}" opacity=".75" data-skin="${kind}"/>`);
    }
  }
  if (a.scars) {
    const sc = prng(a.scarSeed);
    for (let i = 0; i < a.scars * 4; i++) {
      const [x, y0] = inZone(ZONES.cheeks, sc);
      const r = (2.2 + sc() * 1.4) * k;
      const y = clearOfEyes(y0, r + 1, low);
      const rim = pal.deep > 0.2 ? `<path d="M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r * 0.8)} 0 0 1 ${f1(2 * r)} 0" fill="none" stroke="${pal.shine}" stroke-width=".7" opacity=".6"/>` : '';
      out.push(`<g data-skin="scar" opacity="${a.softened ? 0.55 : 0.85}">${dot(x, y, r, pal.scar)}<path d="M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r * 0.8)} 0 0 0 ${f1(2 * r)} 0" fill="none" stroke="${pal.scarEdge}" stroke-width=".9" stroke-linecap="round"/>${rim}</g>`);
    }
  }
  const mix = ACNE_MIX[a.sev];
  if (mix) {
    for (let i = 0; i < mix.comedo; i++) { const [x, y0] = where(); const r = (1.6 + rnd() * 0.5) * k; const y = clearOfEyes(y0, r, low); out.push(dot(x, y, r, pal.comedo, ' data-skin="comedo"')); }
    for (let i = 0; i < mix.papule; i++) { const [x, y0] = where(); const r = (3 + rnd() * 1.2) * k; const y = clearOfEyes(y0, r * 1.55, low); out.push(`<g data-skin="papule">${halo(x, y, r)}${dot(x, y, r, pal.papule)}${dot(x - r * 0.35, y - r * 0.35, r * 0.32, pal.shine)}</g>`); }
    for (let i = 0; i < mix.pustule; i++) { const [x, y0] = where(); const r = (3.6 + rnd() * 1) * k; const y = clearOfEyes(y0, r * 1.55, low); out.push(`<g data-skin="pustule">${halo(x, y, r)}${dot(x, y, r, pal.papule)}${dot(x - 0.3, y - 0.4, r * 0.45, pal.head)}</g>`); }
    for (let i = 0; i < mix.large; i++) { const [x, y0] = inZone(a.adult ? ZONES.jaw : ZONES.cheeks, rnd); const r = (5.2 + rnd() * 1.6) * k; const y = clearOfEyes(y0, Math.max(r * 1.55, r + 1.8), low); out.push(`<g data-skin="large">${halo(x, y, r)}${dot(x, y, r + 1.8, pal.papuleEdge, ' opacity=".55"')}${dot(x, y, r, pal.papule)}${dot(x - r * 0.35, y - r * 0.35, r * 0.28, pal.shine)}</g>`); }
  }
  return out.join('');
}

/**
 * Rosacea's redness is not a shape: it is a soft, blotchy, uneven flush over the center of the face, strongest
 * beside the nose and fading out over the cheeks, often over the nose itself, and in a flare the chin and between the
 * brows. It is drawn as a chain of overlapping blotches, softened with a blur, with a finer mottling over it, so no
 * two faces have the same outline and none of it looks like a painted circle.
 */
function rosaceaMarkup(r, pal, uid) {
  const out = [];
  const rnd = prng(r.seed);
  const level = r.sev + (r.flare ? 1 : 0);
  if (level >= 1) {
    const blot = [];
    // Each side: from beside the nose, out and down across the cheek, in a few uneven steps.
    for (const side of [-1, 1]) {
      const steps = 5 + level;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const x = 256 + side * (24 + t * (34 + 4 * level) + (rnd() - 0.5) * 8);
        const y = 322 + t * 18 + (rnd() - 0.5) * 12;
        const rad = (8 + rnd() * 6) * (1 - 0.35 * t) * (0.85 + 0.12 * level);
        blot.push(dot(x, y, rad, pal.flush, ` opacity="${f1(0.55 + rnd() * 0.45)}"`));
      }
    }
    // The nose: its tip and sides.
    blot.push(dot(256 + (rnd() - 0.5) * 3, 340, 6 + level, pal.flush, ' opacity=".6"'));
    if (level >= 2) {
      blot.push(dot(248 + rnd() * 16, 410, 8 + rnd() * 3, pal.flush, ' opacity=".7"'));
      blot.push(dot(256, 248 + rnd() * 4, 6 + rnd() * 2, pal.flush, ' opacity=".55"'));
    }
    const op = Math.min(0.75, 0.32 + 0.12 * level + 0.12 * pal.deep);
    out.push(`<filter id="pw-ros-${uid}" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="${f1(4 + level * 0.5)}"/></filter>`
      + `<g data-skin="flush" opacity="${f1(op * 100) / 100}" filter="url(#pw-ros-${uid})">${blot.join('')}</g>`);
    // Finer mottling over the flush, so it reads as uneven skin, not a wash of color.
    const mot = [];
    for (let i = 0; i < 10 + 5 * level; i++) { const [x, y] = inZone(ZONES.centralCheeks, rnd); mot.push(dot(x + (x < 256 ? -6 : 6) * rnd(), y, 1.5 + rnd() * 2.5, pal.blotch, ` opacity="${f1(0.15 + rnd() * 0.25)}"`)); }
    out.push(`<g data-skin="mottle">${mot.join('')}</g>`);
  }
  if (r.sev >= 2) for (let i = 0; i < 3 * r.sev; i++) { const [x, y] = inZone(ZONES.centralCheeks, rnd); const rad = 2.2 + rnd() * 0.8; out.push(`<g data-skin="bump">${dot(x, y, rad, pal.bump)}${dot(x - rad * 0.35, y - rad * 0.35, rad * 0.3, pal.shine)}</g>`); }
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
 * @param {string|number} uid  this portrait's own id, for the blur filter
 * @param {number} low  how much lower than drawn this person's eyes reach (their eye height and size), in template units
 */
export function skinOverlayMarkup(skin, skinColor, uid = 0, low = 0) {
  if (!skin) return '';
  const pal = skinPalette(skinColor);
  return `${skin.rosacea ? rosaceaMarkup(skin.rosacea, pal, uid) : ''}${skin.acne ? acneMarkup(skin.acne, pal, low) : ''}`;
}

/**
 * The skin's own surface (appearance, from the editor: js/avatar/catalog.js SKIN_TEXTURES), in template coordinates.
 * Pores are fine points, a shade off the skin, most over the nose, the cheeks beside it and the forehead, as real
 * pores are; "natural texture" adds a soft unevenness over the cheeks. Neutral in color, small and faint: it never
 * looks like a spot, a mark or redness, and it is the same pattern for everyone (it is a texture, not a feature).
 * '' for smooth skin.
 */
export function textureMarkup(kind, skinColor) {
  if (kind !== 'pores' && kind !== 'textured') return '';
  const pal = skinPalette(skinColor);
  const pore = mixHex(skinColor, '#2a1a12', 0.28 + 0.12 * pal.deep);
  const light = mixHex(skinColor, '#ffffff', 0.18 + 0.1 * pal.deep);
  const rnd = prng(kind === 'pores' ? 0x9e3779b9 : 0x85ebca6b);
  const out = [];
  // The T-zone and the cheeks beside the nose, where pores show most.
  const where = [[226, 300, 286, 352], [190, 316, 236, 362], [276, 316, 322, 362], [212, 196, 300, 230]];
  const n = kind === 'pores' ? 70 : 50;
  for (let i = 0; i < n; i++) {
    const z = where[i % where.length];
    const x = z[0] + rnd() * (z[2] - z[0]);
    const y = z[1] + rnd() * (z[3] - z[1]);
    out.push(dot(x, y, 0.55 + rnd() * 0.35, pore, ` opacity="${f1(0.35 + 0.2 * pal.deep + rnd() * 0.3)}"`));
  }
  if (kind === 'textured') {
    for (let i = 0; i < 26; i++) {
      const z = where[1 + (i % 2)];
      const x = z[0] + rnd() * (z[2] - z[0]);
      const y = z[1] + rnd() * (z[3] - z[1]);
      out.push(dot(x, y, 1.4 + rnd() * 1.6, rnd() < 0.5 ? pore : light, ` opacity="${f1(0.1 + rnd() * 0.1)}"`));
    }
  }
  return `<g data-texture="${kind}">${out.join('')}</g>`;
}
