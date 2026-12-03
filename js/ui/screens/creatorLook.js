// The Appearance side of Create Your Life (js/ui/screens/creator.js): an Adult look and a Baby look, edited side by side
// on the CharacterAvatar artwork. Both live in one appearance: what a person is born with (skin, eye color, natural hair
// color and texture...) is shared, so the baby and the grown-up are always the same person; the baby's own hair and
// clothes are style.babyHair and style.babyOutfit, the grown-up's style.hair, style.outfit and the rest. Nothing is saved
// here: the creator reads get() when the life begins.
import { CATALOG, normalize, part, stylesFor, fittedFor, TWEAKS, eyesFor, browsFor, hairSuitsGender, hairTextureOf, lipShade, resolveLook } from '../../avatar/catalog.js';
import { avatarSvg } from '../../avatar/render.js';
import { randomAppearance, cloneAppearance, fitHairToTexture } from '../../avatar/inherit.js';
import { BABY_HAIR_BY_TEXTURE } from '../../avatar/curation.js';
import { outfitPhoto, MAKEUP_AGE } from '../../CharacterAvatar.js';
import { esc } from '../../util.js';

/** The ages the two portraits are drawn at. */
export const ADULT_AGE = 24;
export const BABY_AGE = 1;
const SEED = 'creator';

// Zoomed views for option thumbnails, in the 512 frame (as in the avatar editor, js/avatar/editor.js).
const ZOOM = { eyes: '146 214 220 160', brows: '146 196 220 140', nose: '196 290 120 110', lips: '186 336 140 100', glasses: '126 214 260 170',
  makeup: '126 206 260 230', marks: '126 206 260 230', skinTexture: '176 270 160 120', jewelry: '70 220 372 330', head: undefined };

// kind: 'thumb' a small portrait for each option; 'swatch' a color dot. half: the part of the appearance the key lives
// in. none: the control has a "none" option. multi: several can be on at once.
const CONTROLS = {
  skin: { label: 'Skin tone', half: 'inherited', kind: 'swatch' },
  head: { label: 'Face shape', half: 'inherited', kind: 'thumb' },
  eyes: { label: 'Eyes', half: 'inherited', kind: 'thumb' },
  eyeColor: { label: 'Eye color', half: 'inherited', kind: 'swatch' },
  brows: { label: 'Eyebrows', half: 'inherited', kind: 'thumb' },
  nose: { label: 'Nose', half: 'inherited', kind: 'thumb' },
  lips: { label: 'Mouth', half: 'inherited', kind: 'thumb' },
  hair: { label: 'Hairstyle', half: 'style', kind: 'thumb', none: 'Shaved', noneId: 'bald' },
  babyHair: { label: 'Baby hair', half: 'style', kind: 'thumb' },
  hairColor: { label: 'Natural hair color', half: 'inherited', kind: 'swatch' },
  hairDye: { label: 'Hair dye', half: 'style', kind: 'swatch', none: 'Natural' },
  outfit: { label: 'Outfit', half: 'style', kind: 'thumb' },
  outfitColor: { label: 'Outfit color', half: 'style', kind: 'swatch', none: 'As made' },
  babyOutfit: { label: 'Baby outfit', half: 'style', kind: 'thumb' },
  glasses: { label: 'Glasses', half: 'style', kind: 'thumb', none: 'None' },
  jewelry: { label: 'Jewelry', half: 'style', kind: 'thumb', multi: true },
  makeup: { label: 'Make-up', half: 'style', kind: 'thumb', none: 'None', minAge: MAKEUP_AGE },
  lipColor: { label: 'Lip color', half: 'style', kind: 'swatch', none: 'Natural', minAge: MAKEUP_AGE },
  // Appearance only: pores and texture are skin, not a condition (acne and rosacea come from the health record).
  skinTexture: { label: 'Skin texture', half: 'inherited', kind: 'thumb' },
  marks: { label: 'Freckles and marks', half: 'inherited', kind: 'thumb', multi: true },
};

/**
 * The five feature tabs, for each look. A baby has their own head and eyes and a binky for a mouth, wears no glasses,
 * jewelry or make-up, and has hair and clothes of their own; the features they share with the grown-up (skin, eye color,
 * natural hair color and texture, nose, freckles) are the same ones, edited from either side.
 */
const FEATURES = [
  { id: 'face', name: 'Face', adult: ['skin', 'head', 'eyes', 'eyeColor', 'brows', 'nose', 'lips'], baby: ['skin', 'eyeColor', 'nose'] },
  { id: 'hair', name: 'Hair', adult: ['texture', 'hair', 'hairColor', 'hairDye'], baby: ['texture', 'babyHair', 'hairColor'] },
  { id: 'outfits', name: 'Outfits', adult: ['outfit', 'outfitColor'], baby: ['babyOutfit'] },
  { id: 'accessories', name: 'Accessories', adult: ['glasses', 'jewelry', 'makeup', 'lipColor'], baby: [] },
  { id: 'details', name: 'Details', adult: ['skinTexture', 'marks', ...TWEAKS.map((t) => `tweak:${t.id}`)], baby: ['skinTexture', 'marks', 'tweak:noseSize'] },
];
const TEXTURES = [['straight', 'Straight'], ['wavy', 'Wavy'], ['curly', 'Curly'], ['coily', 'Coily']];
const LENGTHS = [['all', 'All'], ['short', 'Short'], ['medium', 'Medium'], ['long', 'Long'], ['updo', 'Updo']];

// Small line drawings for the feature tabs and the texture chips.
const svg = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const FEATURE_ICON = {
  face: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10.5" r=".6" fill="currentColor"/><circle cx="15" cy="10.5" r=".6" fill="currentColor"/><path d="M8.8 14.5c1.7 1.9 4.7 1.9 6.4 0"/>'),
  hair: svg('<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="m8 8 12 10M8 16 20 6"/>'),
  outfits: svg('<path d="M8.5 3.5 4 6l-1.5 4.5 3 1.2V20.5h13V11.7l3-1.2L20 6l-4.5-2.5c-.6 1.5-1.9 2.5-3.5 2.5s-2.9-1-3.5-2.5z"/>'),
  accessories: svg('<circle cx="6.5" cy="13" r="3.8"/><circle cx="17.5" cy="13" r="3.8"/><path d="M10.3 12.4c1.1-.8 2.3-.8 3.4 0M2.7 12.2 2 9.5M21.3 12.2l.7-2.7"/>'),
  details: svg('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
};
const TEXTURE_ICON = {
  straight: svg('<path d="M3 9h18M3 15h18"/>', '0 0 24 24'),
  wavy: svg('<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
  curly: svg('<path d="M2.5 10c1.5-3 4-3 4.5 0s-2 3-1.5 1 3.5-3.5 5-1 0 3-.5 1 3.5-3.5 5-1-.5 3-.5 1 3-3 4.5-1M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
  coily: svg('<path d="M3 9.5c0-2.5 3-2.5 3 0s-2.5 2-1.5 0 4-2.5 4.5 0-2 2.5-1.3.4 4-2.9 4.3-.4-2 2.5-1.3.4 4-2.9 4.3-.4M3 16c0-2.5 3-2.5 3 0s-2.5 2-1.5 0 4-2.5 4.5 0-2 2.5-1.3.4 4-2.9 4.3-.4-2 2.5-1.3.4 4-2.9 4.3-.4"/>'),
};
export const ICONS = {
  undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
  reset: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
  dice: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/>'),
  swap: svg('<path d="M4 8h15l-4-4M20 16H5l4 4"/>'),
  person: svg('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/>'),
  baby: svg('<circle cx="12" cy="12.5" r="7.5"/><path d="M12 5c-1.2-1.6-.2-3 1.3-2.5"/><circle cx="9.4" cy="12" r=".6" fill="currentColor"/><circle cx="14.6" cy="12" r=".6" fill="currentColor"/><path d="M10.2 15.5c1 .8 2.6.8 3.6 0"/>'),
  info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".5" fill="currentColor"/>'),
};

/** An option's name as shown: a child's ones without the "Kid" in front, in title case. */
const shownName = (name) => (/^Kid /.test(name ?? '') ? name.slice(4).replace(/\b\w/g, (ch) => ch.toUpperCase()) : name);

/**
 * Mounts the Appearance panel inside `el`.
 * @param {HTMLElement} el
 * @param {{gender:()=>string|undefined, face:()=>string|undefined, heritage:()=>object|undefined, onChange?:()=>void}} o
 *   gender: who they grow up to be (for the grown-up's hair and drawing); face: the sex they are born (for the baby).
 */
export function mountCreatorLook(el, o) {
  const gender = () => o.gender();
  const drawGender = () => gender() || 'female';
  const babyGender = () => o.face() || gender() || 'female';
  const fresh = () => {
    const a = normalize(randomAppearance(undefined, gender(), o.heritage()), SEED);
    // The baby's hair and clothes are chosen outright, so the baby in the game is the baby shown here.
    const look = resolveLook(a, SEED, babyGender());
    a.style.babyHair = look.babyHair; a.style.babyOutfit = look.babyClothes;
    return a;
  };
  let a = fresh();
  let base = cloneAppearance(a); // what Reset Feature goes back to
  let designed = false; // left alone, the face is inherited from the parents
  let mode = 'adult';
  let feature = 'hair';
  let length = 'all';
  const undo = []; const redo = [];
  const snap = () => JSON.stringify({ a, designed });
  const restore = (s) => { const x = JSON.parse(s); a = x.a; designed = x.designed; };

  /** Every change goes through here, so it can be undone. */
  const change = (fn) => {
    undo.push(snap()); if (undo.length > 80) undo.shift();
    redo.length = 0;
    fn();
    designed = true;
    render(); o.onChange?.();
  };

  const draw = (appearance, { age, viewBox, label, baby = age === BABY_AGE } = {}) => avatarSvg({ appearance, age, gender: baby ? babyGender() : drawGender(),
    face: baby ? babyGender() : (o.face() || drawGender()), seed: SEED, mood: 70, viewBox, label });

  /** A copy with one value changed, for a thumbnail. */
  const withValue = (key, value) => {
    const next = cloneAppearance(a);
    const c = CONTROLS[key];
    if (c.multi) next[c.half][key] = value == null ? [] : [value];
    else next[c.half][key] = value;
    next.style.hat = key === 'hat' ? value : null;
    return next;
  };

  /** The hairstyles the grown-up may have: their hair's texture, their gender, then the length chosen. */
  const hairOptions = (len = length) => {
    const texture = hairTextureOf(a);
    let list = [...stylesFor(texture), ...fittedFor(texture)].filter((h) => !h.elder && ADULT_AGE >= (h.minAge ?? 0) && hairSuitsGender(h, gender()));
    if (len !== 'all') list = list.filter((h) => h.tags.length === len);
    return list;
  };
  const babyHairOptions = () => (BABY_HAIR_BY_TEXTURE[a.inherited.hairTexture] ?? BABY_HAIR_BY_TEXTURE.straight).map((id) => part('babyHair', id)).filter(Boolean);
  const optionsFor = (key) => {
    if (key === 'hair') return hairOptions();
    if (key === 'babyHair') return babyHairOptions();
    if (key === 'babyOutfit') return CATALOG.babyOutfit;
    let list = CATALOG[key] ?? [];
    if (key === 'eyes') list = list.filter((x) => eyesFor(x.id, gender()) === x.id);
    if (key === 'brows') list = list.filter((x) => browsFor(x.id, gender()) === x.id);
    return list;
  };

  /** Keeps the baby's hair one of their texture's (the same place in the list), when the texture changes. */
  const fitBabyHair = (from) => {
    const was = BABY_HAIR_BY_TEXTURE[from] ?? [];
    const now = BABY_HAIR_BY_TEXTURE[a.inherited.hairTexture] ?? [];
    if (!now.length || now.includes(a.style.babyHair)) return;
    a.style.babyHair = now[Math.max(0, was.indexOf(a.style.babyHair))] ?? now[0];
  };
  const setTexture = (t) => {
    const from = a.inherited.hairTexture;
    a.inherited.hairTexture = t;
    fitHairToTexture(a, gender(), SEED);  // a hairstyle of the new texture, the same length where there is one
    fitBabyHair(from);
  };

  function textureControl() {
    const now = a.inherited.hairTexture;
    const name = TEXTURES.find(([id]) => id === now)?.[1] ?? now;
    return `<div class="cy-control"><div class="cy-label"><strong>Hair texture</strong>
        <span class="cy-tip" tabindex="0" role="note" aria-label="The hair you are born with. It decides which hairstyles you can have, and your baby hair.">${ICONS.info}</span></div>
      <div class="cy-texture" role="group" aria-label="Hair texture">${TEXTURES.map(([id, label]) => `<button type="button" class="cy-tex ${id === now ? 'on' : ''}" data-texture="${id}" aria-pressed="${id === now}">${TEXTURE_ICON[id]}<span>${label}</span></button>`).join('')}</div>
      <p class="cy-hint" aria-live="polite">Showing ${mode === 'baby' ? 'baby hair' : 'hairstyles'} for ${esc(name)} texture.</p></div>`;
  }

  function tweakControl(id) {
    const k = TWEAKS.find((x) => x.id === id);
    const now = a.inherited.tweaks[id];
    const labels = [`${k.low} still`, k.low, 'Normal', k.high, `${k.high} still`];
    return `<div class="cy-control"><div class="cy-label"><strong>${esc(k.name)}</strong><span>${esc(labels[now + 2])}</span></div>
      <div class="cy-steps" role="group" aria-label="${esc(k.name)}">${[-2, -1, 0, 1, 2].map((v) => `<button type="button" class="cy-chip ${v === now ? 'on' : ''}" data-tweak="${id}" data-val="${v}" aria-pressed="${v === now}" aria-label="${esc(labels[v + 2])}">${v === 0 ? 'Normal' : v < 0 ? '−'.repeat(-v) : '+'.repeat(v)}</button>`).join('')}</div></div>`;
  }

  function control(key) {
    if (key === 'texture') return textureControl();
    if (key.startsWith('tweak:')) return tweakControl(key.slice(6));
    const c = CONTROLS[key];
    const options = optionsFor(key);
    if (c.kind === 'thumb' && !options.length && !c.none) return '';
    const current = a[c.half][key];
    const shown = key === 'eyes' ? eyesFor(current, gender()) : key === 'brows' ? browsFor(current, gender()) : current;
    const isOn = (id) => (c.multi ? current.includes(id) : shown === id);
    const baby = mode === 'baby';
    const age = baby ? BABY_AGE : ADULT_AGE;
    const box = baby ? undefined : ZOOM[key];
    const tiles = options.map((x) => {
      const on = isOn(x.id);
      const nm = shownName(x.name);
      if (c.kind === 'swatch') {
        const bg = key === 'lipColor' ? lipShade(x.id, part('skin', a.inherited.skin)?.depth) : x.hex;
        return `<button type="button" class="cy-opt cy-swatch ${on ? 'on' : ''}" data-key="${key}" data-id="${x.id}" style="--sw:${bg}" aria-label="${esc(nm)}" title="${esc(nm)}" aria-pressed="${on}"></button>`;
      }
      const pic = key === 'outfit' ? outfitPhoto(x.id, a.style.outfitColor ? part('outfitColor', a.style.outfitColor)?.hex : null, x.name)
        : draw(withValue(key, x.id), { age, viewBox: box });
      return `<button type="button" class="cy-opt cy-thumb ${on ? 'on' : ''}" data-key="${key}" data-id="${x.id}" aria-label="${esc(nm)}" title="${esc(nm)}" aria-pressed="${on}">${pic}<span>${esc(nm)}</span></button>`;
    });
    if (c.none) {
      const on = current == null || current === c.noneId || (c.multi && !current.length);
      const id = c.noneId ?? '';
      tiles.unshift(c.kind === 'thumb'
        ? `<button type="button" class="cy-opt cy-thumb ${on ? 'on' : ''}" data-key="${key}" data-id="${id}" aria-pressed="${on}" aria-label="${esc(c.none)}">${draw(withValue(key, c.noneId ?? null), { age, viewBox: box })}<span>${esc(c.none)}</span></button>`
        : `<button type="button" class="cy-opt cy-swatch cy-none ${on ? 'on' : ''}" data-key="${key}" data-id="${id}" aria-pressed="${on}" aria-label="${esc(c.none)}" title="${esc(c.none)}"></button>`);
    }
    const chosen = c.multi ? current.map((id) => part(key, id)?.name).filter(Boolean).join(', ') || c.none || 'None'
      : shownName(part(key, shown)?.name ?? c.none ?? '');
    // Rows whose designs are being redrawn (glasses, make-up): only None for now, and they say so.
    const soon = c.kind === 'thumb' && c.none && !options.length ? '<p class="cy-hint">New designs are on the way.</p>' : '';
    const lengths = key === 'hair' ? `<div class="cy-lengths" role="group" aria-label="Hair length">${LENGTHS.map(([id, label]) => {
      const n = hairOptions(id).length;
      return `<button type="button" class="cy-chip ${length === id ? 'on' : ''}" data-length="${id}" aria-pressed="${length === id}" ${n || id === 'all' ? '' : 'disabled'}>${label}</button>`;
    }).join('')}</div>` : '';
    const empty = key === 'hair' && !options.length ? '<p class="cy-hint">No hairstyles of this length for this texture.</p>' : '';
    return `<div class="cy-control" data-control="${key}"><div class="cy-label"><strong>${esc(c.label)}</strong><span>${esc(chosen)}</span></div>${lengths}
      <div class="cy-options ${c.kind}">${tiles.join('')}</div>${empty}${soon}</div>`;
  }

  const portrait = (which) => {
    const baby = which === 'baby';
    const on = mode === which;
    return `<button type="button" class="cy-polaroid ${baby ? 'baby' : 'adult'} ${on ? 'big' : 'small'}" data-pol="${which}" aria-pressed="${on}" aria-label="${baby ? 'Baby look' : 'Adult look'}${on ? ', editing' : ', tap to edit'}">
      <span class="cy-photo">${draw(a, { age: baby ? BABY_AGE : ADULT_AGE, label: baby ? 'You as a baby' : 'You as an adult' })}</span>
      <span class="cy-cap">${baby ? 'Baby' : 'Adult'}</span></button>`;
  };

  function render() {
    const keys = FEATURES.find((f) => f.id === feature)[mode];
    const panelScroll = el.querySelector('.cy-features')?.scrollLeft ?? 0;
    el.innerHTML = `
      <div class="cy-left">
      <div class="cy-stage">
        <div class="cy-pols">${portrait('adult')}<button type="button" class="cy-swap" data-swap aria-label="Switch to the ${mode === 'adult' ? 'baby' : 'adult'} look">${ICONS.swap}</button>${portrait('baby')}</div>
        <div class="cy-mode" role="group" aria-label="Which look to edit">
          <button type="button" data-mode="adult" class="${mode === 'adult' ? 'on' : ''}" aria-pressed="${mode === 'adult'}">${ICONS.person}<span>Adult</span></button>
          <button type="button" data-mode="baby" class="${mode === 'baby' ? 'on' : ''}" aria-pressed="${mode === 'baby'}">${ICONS.baby}<span>Baby</span></button>
        </div>
        <span class="cy-doodle heart" aria-hidden="true"></span><span class="cy-doodle star" aria-hidden="true"></span><span class="cy-doodle sprig" aria-hidden="true"></span>
      </div>
      <p class="cy-look-note" data-look-note>${designed ? 'Designed by you. Your family will take after you.' : 'A first sketch. Change anything to make it yours, or leave it and you will take after your parents.'}
        ${designed ? '<button type="button" class="cy-link" data-clear-look>Let my parents decide</button>' : ''}</p>
      </div>
      <div class="cy-right">
      <div class="cy-features" role="tablist" aria-label="Features">${FEATURES.map((f) => `<button type="button" role="tab" id="cy-tab-${f.id}" aria-controls="cy-feature-panel" aria-selected="${f.id === feature}" tabindex="${f.id === feature ? 0 : -1}" class="cy-feature ${f.id === feature ? 'on' : ''}" data-feature="${f.id}">${FEATURE_ICON[f.id]}<span>${f.name}</span></button>`).join('')}</div>
      <div class="cy-panel" id="cy-feature-panel" role="tabpanel" aria-labelledby="cy-tab-${feature}" data-mode-shown="${mode}">
        ${keys.map(control).join('') || '<p class="cy-hint cy-empty">Babies keep it simple: no accessories until they are older.</p>'}
      </div>
      <div class="cy-tools">
        <button type="button" class="cy-icon" data-undo aria-label="Undo" title="Undo" ${undo.length ? '' : 'disabled'}>${ICONS.undo}</button>
        <button type="button" class="cy-icon" data-redo aria-label="Redo" title="Redo" ${redo.length ? '' : 'disabled'}>${ICONS.redo}</button>
        <button type="button" class="cy-tool" data-look-random>${ICONS.dice}<span>Randomize</span></button>
        <button type="button" class="cy-tool" data-reset-feature>${ICONS.reset}<span>Reset Feature</span></button>
      </div>
      </div>`;
    const strip = el.querySelector('.cy-features'); if (strip) strip.scrollLeft = panelScroll;
  }

  el.addEventListener('click', (e) => {
    const t = e.target;
    const pol = t.closest('[data-pol]');
    if (pol) { if (mode !== pol.dataset.pol) { mode = pol.dataset.pol; render(); } return; }
    if (t.closest('[data-swap]')) { mode = mode === 'adult' ? 'baby' : 'adult'; render(); return; }
    const m = t.closest('[data-mode]');
    if (m) { mode = m.dataset.mode; render(); return; }
    const f = t.closest('[data-feature]');
    if (f) { feature = f.dataset.feature; render(); el.querySelector(`[data-feature="${feature}"]`)?.focus(); return; }
    const len = t.closest('[data-length]');
    if (len) { length = len.dataset.length; render(); return; }
    const tex = t.closest('[data-texture]');
    if (tex) { if (tex.dataset.texture !== a.inherited.hairTexture) change(() => setTexture(tex.dataset.texture)); return; }
    const tw = t.closest('[data-tweak]');
    if (tw) { change(() => { a.inherited.tweaks[tw.dataset.tweak] = Number(tw.dataset.val); }); return; }
    if (t.closest('[data-undo]')) { if (undo.length) { redo.push(snap()); restore(undo.pop()); render(); o.onChange?.(); } return; }
    if (t.closest('[data-redo]')) { if (redo.length) { undo.push(snap()); restore(redo.pop()); render(); o.onChange?.(); } return; }
    if (t.closest('[data-look-random]')) { change(() => { a = fresh(); }); return; }
    if (t.closest('[data-clear-look]')) {
      undo.push(snap()); redo.length = 0;
      a = cloneAppearance(base); designed = false; render(); o.onChange?.(); return;
    }
    if (t.closest('[data-reset-feature]')) {
      const keys = FEATURES.find((x) => x.id === feature)[mode];
      change(() => {
        for (const k of keys) {
          if (k === 'texture') { const from = a.inherited.hairTexture; a.inherited.hairTexture = base.inherited.hairTexture; fitBabyHair(from); continue; }
          if (k.startsWith('tweak:')) { const id = k.slice(6); a.inherited.tweaks[id] = base.inherited.tweaks[id]; continue; }
          const c = CONTROLS[k]; a[c.half][k] = cloneAppearance({ v: base[c.half][k] ?? null }).v;
        }
        if (keys.includes('texture')) fitHairToTexture(a, gender(), SEED);
      });
      return;
    }
    const opt = t.closest('.cy-opt');
    if (opt) {
      const key = opt.dataset.key; const c = CONTROLS[key]; const id = opt.dataset.id || null;
      change(() => {
        if (c.multi) { const list = a[c.half][key]; a[c.half][key] = id == null ? [] : list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; }
        else a[c.half][key] = id;
      });
    }
  });
  // Arrow keys move along the feature tabs (and Home/End to either end).
  el.addEventListener('keydown', (e) => {
    const tab = e.target.closest?.('[data-feature]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const ids = FEATURES.map((x) => x.id); const i = ids.indexOf(feature);
    feature = e.key === 'Home' ? ids[0] : e.key === 'End' ? ids.at(-1) : ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length];
    render(); el.querySelector(`[data-feature="${feature}"]`)?.focus();
  });

  render();
  return {
    /** The look designed, or null to inherit one from the parents. The baby's hair and clothes are pinned. */
    get() {
      if (!designed) return null;
      const out = cloneAppearance(a);
      const look = resolveLook(out, SEED, babyGender());
      out.style.babyHair ??= look.babyHair; out.style.babyOutfit ??= look.babyClothes;
      return out;
    },
    appearance: () => cloneAppearance(a),
    designed: () => designed,
    mode: () => mode,
    /** Draws the grown-up (for the Life Info polaroid). */
    adultSvg: (label = 'You as an adult') => draw(a, { age: ADULT_AGE, label, baby: false }),
    /** Replaces the look outright (Randomize everything): one step that can be undone. */
    set(next) { change(() => { a = normalize(next, SEED); const look = resolveLook(a, SEED, babyGender()); a.style.babyHair ??= look.babyHair; a.style.babyOutfit ??= look.babyClothes; }); },
    /** The sex or country changed while the look is still a sketch: a new sketch to suit them (not a step to undo). */
    resketch() { if (designed) { render(); return; } a = fresh(); base = cloneAppearance(a); render(); },
    refresh: render,
  };
}
