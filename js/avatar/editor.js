// The character creator: a live appearance editor built on the
// CharacterAvatar artwork. The same editor is used by the character
// creator (every feature), the in-game salon (styling only) and the avatar
// lab page. Each feature has its own row of options, the portrait updates on
// every tap, and nothing is saved until the caller's confirm handler runs.
import { CATALOG, normalize, part, stylesFor, fittedFor, TWEAKS, shownTweaks, lipsFor, eyesFor, hairSuitsGender, resolveLook, hairTextureOf } from './catalog.js';
import { avatarSvg } from './render.js';
import { randomAppearance, defaultStyle, cloneAppearance, fitHairToTexture } from './inherit.js';
import { rng } from '../rng.js';
import { ELDER_BROWS, ELDER_HAIR_AGE, BABY_HAIR_BY_TEXTURE, KID_EYES, KID_BROWS, KID_NOSES } from './curation.js';
import { elderHair, ageStage, outfitPhoto } from '../CharacterAvatar.js';
import { kidsMayWear } from './fittedHair.js';
import { MAKEUP_AGE } from '../CharacterAvatar.js';
import { icon } from '../ui/kit.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// Zoomed views for option thumbnails, in the 512 frame.
const ZOOM = { eyes: '146 214 220 160', brows: '146 196 220 140', nose: '196 290 120 110', lips: '186 336 140 100', glasses: '126 214 260 170',
  makeup: '126 206 260 230', marks: '126 206 260 230', jewelry: '70 220 372 330', outfit: '20 360 472 220', hat: '40 -10 432 380', browStyle: '146 196 220 140', beard: '136 316 240 190' };
// The same on the kid head (the child's eyes, brows, nose and mouth are drawn on its template).
const KID_ZOOM = { kidEyes: '164 222 184 184', kidBrows: '170 196 172 172', kidNose: '213 300 86 86', lips: '206 352 100 100' };
/** An option's name as shown: a child's ones without the "Kid" in front, in title case ("Kid dino tee" is "Dino Tee"). */
const shownName = (name) => (/^Kid /.test(name ?? '') ? name.slice(4).replace(/\b\w/g, (ch) => ch.toUpperCase()) : name);

// kind: 'thumb' draws a small portrait for each option; 'swatch' a color dot; 'chip' a word.
// half: which half of the appearance the key lives in. none: the control has a "none" option.
// multi: several can be on at once. minAge: hidden for younger characters.
const CONTROLS = {
  head: { label: 'Face shape', half: 'inherited', kind: 'thumb' },
  skin: { label: 'Skin tone', half: 'inherited', kind: 'swatch' },
  marks: { label: 'Freckles and marks', half: 'inherited', kind: 'thumb', multi: true },
  eyes: { label: 'Eyes', half: 'inherited', kind: 'thumb' },
  eyeColor: { label: 'Eye color', half: 'inherited', kind: 'swatch' },
  brows: { label: 'Eyebrows', half: 'inherited', kind: 'thumb' },
  nose: { label: 'Nose', half: 'inherited', kind: 'thumb' },
  lips: { label: 'Mouth', half: 'inherited', kind: 'thumb' },
  lipColor: { label: 'Lip color', half: 'style', kind: 'swatch', none: 'Natural', minAge: MAKEUP_AGE },
  hair: { label: 'Hairstyle', half: 'style', kind: 'thumb', none: 'Shaved', noneId: 'bald', filter: true },
  hairColor: { label: 'Natural hair color', half: 'inherited', kind: 'swatch' },
  hairTexture: { label: 'Natural hair texture', half: 'inherited', kind: 'chip' },
  hairDye: { label: 'Hair dye', half: 'style', kind: 'swatch', none: 'Natural' },
  outfit: { label: 'Outfit', half: 'style', kind: 'thumb' },
  outfitColor: { label: 'Outfit color', half: 'style', kind: 'swatch', none: 'As made' },
  hat: { label: 'Hat', half: 'style', kind: 'thumb', none: 'None' },
  glasses: { label: 'Glasses', half: 'style', kind: 'thumb', none: 'None' },
  jewelry: { label: 'Jewelry', half: 'style', kind: 'thumb', multi: true, minAge: 8 },
  makeup: { label: 'Make-up', half: 'style', kind: 'thumb', none: 'None', minAge: MAKEUP_AGE },
  // At the salon or barber's: brows shaped (worn over the ones born with), and a beard.
  browStyle: { label: 'Eyebrow shape', half: 'style', kind: 'thumb', none: 'Natural', minAge: 12 },
  beard: { label: 'Beard', half: 'style', kind: 'thumb', none: 'Clean shaven', minAge: 16 },
  // Seen in the Baby and Child views: what they wear then (resolveLook picks one from the seed until it is chosen).
  babyHair: { label: 'Baby hair', half: 'style', kind: 'thumb', young: true },
  babyOutfit: { label: 'Baby outfit', half: 'style', kind: 'thumb', young: true },
  kidHair: { label: 'Hairstyle as a child', half: 'style', kind: 'thumb', filter: true, young: true },
  kidOutfit: { label: 'Outfit as a child', half: 'style', kind: 'thumb', young: true },
  kidEyes: { label: 'Eyes', half: 'style', kind: 'thumb', young: true },
  kidBrows: { label: 'Eyebrows', half: 'style', kind: 'thumb', young: true },
  kidNose: { label: 'Nose', half: 'style', kind: 'thumb', young: true },
};

/**
 * What the editor offers for each stage of life it can show. A baby and a child have their own head and eyes (the
 * face shape and eyes chosen are a grown-up's), a baby a binky for a mouth and no glasses, jewelry or make-up; so in
 * the Baby and Child views those are not offered, and the hair and outfit rows are the baby's or the child's own.
 */
const STAGES = {
  // Children's clothes are drawn in their own colors, so they take no outfit color. A child's eyes, brows and nose are
  // the ones drawn for the kid head (when there are some), and its nose is worn as drawn, so it has no size to set.
  baby: { swap: { hair: 'babyHair', outfit: 'babyOutfit' }, drop: ['head', 'eyes', 'brows', 'lips', 'lipColor', 'hairDye', 'glasses', 'jewelry', 'makeup', 'outfitColor'], tweaks: ['noseSize'] },
  kid: { swap: { hair: 'kidHair', outfit: 'kidOutfit', eyes: 'kidEyes', brows: 'kidBrows', nose: 'kidNose' }, drop: ['head', 'lipColor', 'makeup', 'outfitColor'], tweaks: ['lipSize'] },
};
const stageOf = (years) => { const s = ageStage(years); return s === 'baby' || s === 'toddler' ? 'baby' : s === 'kid' ? 'kid' : 'adult'; };

const TABS = [
  { id: 'face', name: 'Face', keys: ['head', 'skin', 'marks'] },
  { id: 'eyes', name: 'Eyes', keys: ['eyes', 'eyeColor', 'brows'], tweaks: ['eyeGap', 'eyeSize', 'eyeY'] },
  { id: 'nose', name: 'Nose', keys: ['nose'], tweaks: ['noseSize'] },
  { id: 'mouth', name: 'Mouth', keys: ['lips', 'lipColor'], tweaks: ['lipSize'] },
  { id: 'hair', name: 'Hair', keys: ['hair', 'hairDye', 'hairColor', 'hairTexture'] },
  { id: 'style', name: 'Clothes', keys: ['outfit', 'outfitColor'] },
  { id: 'extras', name: 'Extras', keys: ['glasses', 'jewelry', 'makeup'] },
];
// Hairstyles are always those of the texture the hair shows (its own, or a salon treatment's); these narrow them by length.
const HAIR_FILTERS = [['all', 'All'], ['short', 'Short'], ['medium', 'Medium'], ['long', 'Long'], ['updo', 'Up']];
const PREVIEWS = [['now', 'Now'], [1, 'Baby'], [9, 'Child'], [72, 'At 72']];

/**
 * Builds the editor inside `el`.
 * @param {HTMLElement} el
 * @param {{appearance?:object, age?:number, gender?:string, seed?:string, scope?:'all'|'style',
 *          onChange?:(appearance:object)=>void}} o
 *   scope 'style' shows only what a salon can change and leaves inherited features alone.
 * @returns {{get:()=>object, set:(a:object)=>void, randomize:()=>void}}
 */
export function mountAppearanceEditor(el, o = {}) {
  const age = o.age ?? 25;
  const seed = o.seed ?? 'editor';
  const scope = o.scope ?? 'all';
  let a = cloneAppearance(normalize(o.appearance, seed));
  let preview = 'now';
  let hairFilter = 'all';
  const shownAge = () => (preview === 'now' ? age : preview);
  const outfitsFor = (key) => (CATALOG[key] ?? []).length;
  const kidSex = o.gender === 'female' ? 'female' : 'male';
  const kidDrawn = (key) => (key === 'kidEyes' ? Object.keys(KID_EYES[kidSex] ?? {}) : key === 'kidBrows' ? KID_BROWS[kidSex] ?? [] : KID_NOSES).length;
  const usable = (key, stage) => (scope === 'all' || CONTROLS[key].half === 'style') && (CONTROLS[key].young || age >= (CONTROLS[key].minAge ?? 0))
    && (stage === 'adult' || !STAGES[stage].drop.includes(key))
    && (!['outfit', 'babyOutfit', 'kidOutfit'].includes(key) || outfitsFor(key))  // no outfit row while there are none for that age
    && (key !== 'outfitColor' || outfitsFor(stage === 'adult' ? 'outfit' : STAGES[stage].swap.outfit))
    && (!['kidEyes', 'kidBrows', 'kidNose'].includes(key) || kidDrawn(key));  // a child's own row, once some are drawn
  // scope 'tweaks' is the surgeon's: only proportions, and they are worn rather than born with.
  const tabsFor = (stage) => {
    if (scope === 'tweaks') return [{ id: 'shape', name: 'Proportions', keys: [], tweaks: TWEAKS.map((k) => k.id) }];
    const list = TABS.map((t) => ({ ...t, keys: t.keys.map((k) => (stage === 'adult' ? k : STAGES[stage].swap[k] ?? k)).filter((k) => usable(k, stage)),
      tweaks: stage === 'adult' ? t.tweaks : (t.tweaks ?? []).filter((k) => STAGES[stage].tweaks.includes(k)) }))
      .filter((t) => t.keys.length || t.tweaks?.length);
    if (scope === 'style') list.sort((x, y) => (y.id === 'hair') - (x.id === 'hair')); // a salon starts with the hair
    return list;
  };
  const tw = () => a.inherited.tweaks;
  let tab = tabsFor(stageOf(age))[0]?.id;

  const draw = (appearance, opts = {}) => avatarSvg({ appearance, age: opts.age ?? age, gender: o.gender, face: o.face ?? o.gender, seed, mood: 66, viewBox: opts.viewBox, label: opts.label });
  const withValue = (key, value) => {
    const next = cloneAppearance(a);
    const c = CONTROLS[key];
    if (c.multi) next[c.half][key] = value == null ? [] : [value];
    else next[c.half][key] = value;
    // A thumbnail for a hat shows the hat; for glasses, make-up or jewelry, nothing hides it.
    if (key !== 'hat') next.style.hat = null;
    // Hair chosen in old age is kept as chosen, rather than drawn as an elder's style (elderHair).
    if (key === 'hair' && o.gender && age >= ELDER_HAIR_AGE) next.style.keepHair = true;
    return next;
  };
  const optionsFor = (key) => {
    let list = CATALOG[key];
    // A baby's hair suits the hair they were born with.
    if (key === 'babyHair') return (BABY_HAIR_BY_TEXTURE[a.inherited.hairTexture] ?? BABY_HAIR_BY_TEXTURE.straight).map((id) => part('babyHair', id)).filter(Boolean);
    // A child's styles: the children's ones among the hairstyles, filtered as for grown-ups.
    if (key === 'kidHair') return optionsFor('hair').filter((h) => CATALOG.kidHair.some((k) => k.id === h.id));
    // A child's eyes and brows: the ones drawn for their gender; a nose: any of the kid noses.
    const sex = o.gender === 'female' ? 'female' : 'male';
    if (key === 'kidEyes') return Object.keys(KID_EYES[sex] ?? {}).map((id) => part('kidEyes', id)).filter(Boolean);
    if (key === 'kidBrows') return (KID_BROWS[sex] ?? []).map((id) => part('kidBrows', id)).filter(Boolean);
    if (key === 'kidNose') return KID_NOSES.map((id) => part('kidNose', id)).filter(Boolean);
    if (key === 'hair') {
      const texture = hairTextureOf(a);
      list = [...stylesFor(texture), ...fittedFor(texture)];
      if (hairFilter !== 'all') list = list.filter((h) => h.tags.length === hairFilter);
      // A child is not offered the grown-ups' styles.
      if (age < 14) list = list.filter((h) => kidsMayWear(h.id));
      list = list.filter((h) => age >= (h.minAge ?? 0));
      list = list.filter((h) => hairSuitsGender(h, o.gender));  // men's styles to men, women's to women, unisex to both
    }
    // Mouths are drawn to suit the person's gender (lipsFor), so only the ones that can be drawn for them are offered.
    if (key === 'lips') list = list.filter((x) => lipsFor(x.id, o.gender) === x.id);
    if (key === 'eyes') list = list.filter((x) => eyesFor(x.id, o.gender) === x.id);  // a man's eyes have no lashes
    // The bushy brows of old age are an old man's.
    if (key === 'brows' && o.gender === 'female') list = list.filter((x) => x.id !== ELDER_BROWS);
    if (key === 'browStyle') list = list.filter((x) => x.id !== ELDER_BROWS);  // nobody asks for an old man's brows
    return list;
  };

  function control(key) {
    const c = CONTROLS[key];
    const current = a[c.half][key];
    const look = c.young ? resolveLook(a, seed, o.gender) : null;
    const shown = key === 'babyHair' ? look.babyHair : key === 'babyOutfit' ? look.babyClothes : key === 'kidOutfit' ? look.kidClothes
      : key === 'kidEyes' ? look.kidDrawnEyes : key === 'kidBrows' ? look.kidDrawnBrows : key === 'kidNose' ? look.kidDrawnNose
      : key === 'kidHair' ? (look.kidHairChosen || look.kidHair ? look.kidHair : a.style.hair)
      : key === 'lips' ? lipsFor(current, o.gender) : key === 'eyes' ? eyesFor(current, o.gender) : key === 'hair' ? elderHair(current, { age, gender: o.gender, keepHair: a.style.keepHair, texture: a.inherited.hairTexture }) : current;
    const isOn = (id) => (c.multi ? current.includes(id) : shown === id);
    // Thumbnails show the person at the age being looked at; a baby's or child's face is drawn whole.
    const thumbBox = (k) => (stageOf(shownAge()) === 'adult' ? ZOOM[k] : stageOf(shownAge()) === 'kid' ? KID_ZOOM[k] : undefined);
    const options = optionsFor(key).map((x) => {
      const on = isOn(x.id) ? 'on' : '';
      if (c.kind === 'swatch') return `<button type="button" class="av-opt av-swatch ${on}" data-key="${key}" data-id="${x.id}" style="background:${key === 'lipColor' ? lipShade(x.id, part('skin', a.inherited.skin)?.depth) : x.hex}" aria-label="${esc(x.name)}" title="${esc(x.name)}" aria-pressed="${!!on}"></button>`;
      if (c.kind === 'chip') return `<button type="button" class="av-opt av-chip ${on}" data-key="${key}" data-id="${x.id}" aria-pressed="${!!on}">${esc(x.name)}</button>`;
      // A grown-up's outfits are shown on their own, like a photo in a shop, in the color chosen.
      const pic = key === 'outfit' ? outfitPhoto(x.id, a.style.outfitColor ? part('outfitColor', a.style.outfitColor)?.hex : null, x.name)
        : draw(withValue(key, x.id), { viewBox: thumbBox(key), age: shownAge() });
      const nm = shownName(x.name);
      return `<button type="button" class="av-opt av-thumb ${on}${key === 'outfit' ? ' av-photo' : ''}" data-key="${key}" data-id="${x.id}" aria-label="${esc(nm)}" title="${esc(nm)}" aria-pressed="${!!on}">${pic}<span>${esc(nm)}</span></button>`;
    });
    if (c.none) {
      const on = current == null || current === c.noneId ? 'on' : '';
      const id = c.noneId ?? '';
      options.unshift(c.kind === 'thumb'
        ? `<button type="button" class="av-opt av-thumb ${on}" data-key="${key}" data-id="${id}" aria-pressed="${!!on}">${draw(withValue(key, c.noneId ?? null), { viewBox: thumbBox(key), age: shownAge() })}<span>${esc(c.none)}</span></button>`
        : `<button type="button" class="av-opt av-chip ${on}" data-key="${key}" data-id="${id}" aria-pressed="${!!on}">${esc(c.none)}</button>`);
    }
    const chosen = shownName(c.multi ? current.map((id) => part(key, id)?.name).filter(Boolean).join(', ') : part(key, shown)?.name ?? part('hair', shown)?.name ?? c.none ?? '');
    // A row whose designs are being redrawn (glasses, make-up): only None for now, and it says so.
    const soon = !c.swatch && c.kind === 'thumb' && c.none && options.length <= 1 ? '<p class="muted av-soon">New designs are on the way.</p>' : '';
    const filters = c.filter ? `<div class="av-filters">${HAIR_FILTERS.map(([id, label]) => `<button type="button" class="av-chip av-filter ${hairFilter === id ? 'on' : ''}" data-filter="${id}">${esc(label)}</button>`).join('')}</div>` : '';
    return `<div class="av-control"><div class="av-label"><strong>${esc(c.label)}</strong><span>${esc(chosen)}</span></div>${filters}
      <div class="av-options ${c.kind}">${options.join('')}</div>${soon}</div>`;
  }

  /**
   * The salon's hair texture treatments (o.treatments, from js/engine/salon.js): the hair's natural texture, or another
   * for the years paid for. Only at the salon, and for grown-ups.
   */
  const treatments = scope === 'style' && o.treatments && age >= o.treatments.minAge ? o.treatments : null;
  function treatmentControl() {
    const natural = a.inherited.hairTexture;
    const tr = a.style.treatment;
    const name = (x) => x[0].toUpperCase() + x.slice(1);
    const chips = ['straight', 'wavy', 'curly', 'coily'].map((t) => {
      const on = (tr?.texture ?? natural) === t;
      const label = t === natural ? `${name(t)} (natural)` : `${name(t)}: ${treatments.treatmentFor(natural, t).short}`;
      return `<button type="button" class="av-chip av-filter ${on ? 'on' : ''}" data-treat="${t}" aria-pressed="${on}">${esc(label)}</button>`;
    }).join('');
    const years = tr ? `<div class="av-label" style="margin-top:8px"><strong>How long it holds</strong><span>${tr.years} years</span></div>
      <div class="av-filters">${treatments.years.map((y) => `<button type="button" class="av-chip av-filter ${tr.years === y ? 'on' : ''}" data-treat-years="${y}" aria-pressed="${tr.years === y}">${y} years</button>`).join('')}</div>
      <p class="muted" style="margin:6px 0 0">Touch-ups are included; when the years are up it grows out and your natural ${esc(natural)} hair comes back. Stopping early is free, but the years left are not refunded.</p>` : '';
    return `<div class="av-control"><div class="av-label"><strong>Hair texture</strong><span>${esc(name(tr?.texture ?? natural))}${tr ? ' (treated)' : ''}</span></div>
      <p class="muted" style="margin:0 0 6px">Your natural texture is ${esc(natural)}. A treatment changes how it shows, not what you were born with.</p>
      <div class="av-filters">${chips}</div>${years}</div>`;
  }

  /**
   * A small picture of one step: for a size, a dot that grows; for eye spacing, two dots set closer or wider; for eye
   * height, a dot set lower or higher against a line.
   */
  function stepPicture(id, v) {
    const svg = (body) => `<svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true" focusable="false">${body}</svg>`;
    if (id === 'eyeGap') { const d = 10 + v * 2.4; return svg(`<circle cx="${20 - d}" cy="12" r="3" fill="currentColor"/><circle cx="${20 + d}" cy="12" r="3" fill="currentColor"/>`); }
    if (id === 'eyeY') return svg(`<line x1="8" y1="19" x2="32" y2="19" stroke="currentColor" stroke-opacity=".35" stroke-width="1.5" stroke-linecap="round"/><circle cx="20" cy="${12 - v * 2.6}" r="3.6" fill="currentColor"/>`);
    return svg(`<circle cx="20" cy="12" r="${(5.5 + v * 1.7).toFixed(1)}" fill="currentColor"/>`);
  }

  /** A five-step adjuster for one proportion: two steps either side of "as drawn". */
  function tweakControl(id) {
    const k = TWEAKS.find((x) => x.id === id);
    const now = tw()[id];
    const labels = [`${k.low} still`, k.low, 'Normal', k.high, `${k.high} still`];
    return `<div class="av-control"><div class="av-label"><strong>${esc(k.name)}</strong><span>${esc(labels[now + 2])}</span></div>
      <div class="av-steps" role="group" aria-label="${esc(k.name)}">${[-2, -1, 0, 1, 2].map((v) => `<button type="button" class="av-chip av-step ${v === now ? 'on' : ''}" data-tweak="${id}" data-val="${v}" aria-pressed="${v === now}" aria-label="${esc(labels[v + 2])}" title="${esc(labels[v + 2])}">${stepPicture(id, v)}</button>`).join('')}</div>
      <div class="av-step-ends muted"><span>${esc(k.low)}</span><span>${esc(k.high)}</span></div></div>`;
  }

  function render() {
    // Embedded (o.keys): only those rows, no portrait or tabs. The salon visit (js/ui/salonVisit.js) shows one at a time.
    if (o.keys) {
      const stage = stageOf(age);
      const keys = o.keys.map((k) => (stage === 'adult' || !STAGES[stage] ? k : STAGES[stage].swap[k] ?? k)).filter((k) => k === 'treatment' || (CONTROLS[k] && usable(k, stage)));
      el.innerHTML = `<div class="av-panel av-embedded">${keys.map((k) => (k === 'treatment' ? (treatments && stage === 'adult' ? treatmentControl() : '') : control(k))).join('') || '<p class="muted">Nothing here for you today.</p>'}</div>`;
      return;
    }
    const tabs = tabsFor(stageOf(shownAge()));
    // A tab that has nothing for this age (Eyes for a baby, say): the first one that has.
    let t = tabs.find((x) => x.id === tab);
    if (!t) { t = tabs[0]; tab = t.id; }
    el.innerHTML = `
      <div class="av-editor">
        <div class="av-stage">
          <div class="av-portrait" data-portrait>${draw(a, { age: shownAge(), label: 'Your portrait' })}</div>
          <div class="av-previews" role="group" aria-label="See the face at another age">${PREVIEWS.map(([v, label]) => `<button type="button" class="av-chip av-preview ${preview === v ? 'on' : ''}" data-preview="${v}">${esc(label)}</button>`).join('')}</div>
          <button type="button" class="btn small av-random" data-random>${icon('sparkle')}Randomize</button>
        </div>
        <div class="av-tabs" role="tablist">${tabs.map((x) => `<button type="button" role="tab" aria-selected="${x.id === tab}" class="av-tab ${x.id === tab ? 'on' : ''}" data-tab="${x.id}">${esc(x.name)}</button>`).join('')}</div>
        <div class="av-panel">${stageOf(shownAge()) !== 'adult' ? `<p class="av-stage-note muted">${stageOf(shownAge()) === 'baby' ? 'As a baby: a baby\'s face and eyes. Choose their hair and outfit.' : 'As a child: a child\'s face. Choose their eyes, eyebrows, nose, hairstyle and outfit as a child.'}</p>` : ''}${t.id === 'hair' && treatments && stageOf(shownAge()) === 'adult' ? treatmentControl() : ''}${t.keys.map(control).join('')}${scope !== 'style' ? (t.tweaks ?? []).map(tweakControl).join('') : ''}</div>
      </div>`;
  }
  const keepScroll = (fn) => {
    const scroll = el.querySelector('.av-panel')?.scrollTop ?? 0;
    fn();
    const panel = el.querySelector('.av-panel');
    if (panel) panel.scrollTop = scroll;
  };

  el.onclick = (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { tab = tabBtn.dataset.tab; render(); return; }
    if (e.target.closest('[data-random]')) { api.randomize(); return; }
    const pv = e.target.closest('[data-preview]');
    if (pv) { preview = pv.dataset.preview === 'now' ? 'now' : Number(pv.dataset.preview); keepScroll(render); return; }
    const f = e.target.closest('[data-filter]');
    if (f) { hairFilter = f.dataset.filter; keepScroll(render); return; }
    const treat = e.target.closest('[data-treat]');
    if (treat) {
      const t = treat.dataset.treat;
      const keep = a.style.treatment;
      a.style.treatment = t === a.inherited.hairTexture ? null
        : { texture: t, kind: treatments.treatmentFor(a.inherited.hairTexture, t).kind, years: keep?.texture === t ? keep.years : treatments.years[0] };
      fitHairToTexture(a, o.gender, seed);  // a hairstyle of the texture the hair now shows
      keepScroll(render); o.onChange?.(cloneAppearance(a)); return;
    }
    const ty = e.target.closest('[data-treat-years]');
    if (ty && a.style.treatment) { a.style.treatment = { ...a.style.treatment, years: Number(ty.dataset.treatYears) }; keepScroll(render); o.onChange?.(cloneAppearance(a)); return; }
    const twBtn = e.target.closest('[data-tweak]');
    if (twBtn) { a.inherited.tweaks[twBtn.dataset.tweak] = Number(twBtn.dataset.val); keepScroll(render); o.onChange?.(cloneAppearance(a)); return; }
    const opt = e.target.closest('.av-opt');
    if (!opt) return;
    const key = opt.dataset.key;
    const c = CONTROLS[key];
    const id = opt.dataset.id || null;
    if (c.multi) {
      const list = a[c.half][key];
      a[c.half][key] = id == null ? [] : list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    } else a[c.half][key] = id;
    // Hair chosen in old age is kept as chosen, rather than drawn as an elder's style (elderHair).
    if (key === 'hair' && o.gender && age >= ELDER_HAIR_AGE) a.style.keepHair = true;
    // A different natural texture: the hairstyle becomes one of that texture (and a treatment to the same texture ends).
    if (key === 'hairTexture') {
      if (a.style.treatment?.texture === id) a.style.treatment = null;
      fitHairToTexture(a, o.gender, seed);
    }
    keepScroll(render);
    o.onChange?.(cloneAppearance(a));
  };

  const api = {
    get: () => cloneAppearance(a),
    set: (next) => { a = cloneAppearance(normalize(next, seed)); render(); },
    randomize() {
      if (scope === 'tweaks') a.inherited.tweaks = Object.fromEntries(TWEAKS.map((k) => [k.id, rng.pick([-1, 0, 0, 1])]));
      else if (scope === 'all') a = normalize(randomAppearance(undefined, o.gender), seed);
      else {
        a.style = { ...defaultStyle(a.inherited, o.gender), jewelry: a.style.jewelry };
        if (rng.chance(0.3)) a.style.hairDye = rng.pick(CATALOG.hairDye).id;
        if (rng.chance(0.25) && CATALOG.glasses.length) a.style.glasses = rng.pick(CATALOG.glasses).id;
        if (rng.chance(0.3)) a.style.outfitColor = rng.pick(CATALOG.outfitColor).id;
      }
      render();
      o.onChange?.(cloneAppearance(a));
    },
  };
  render();
  return api;
}

/**
 * Opens the editor over the whole screen and resolves with the confirmed
 * appearance, or null if the player backs out.
 * @param {{title?:string, appearance?:object, age?:number, gender?:string, seed?:string, scope?:'all'|'style',
 *          note?:(appearance:object)=>string, confirm?:string}} o
 *   note: a line shown above the buttons, recomputed on every change (the salon uses it for the bill).
 */
export function openAppearanceEditor(o = {}) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'av-screen';
    root.innerHTML = `
      <div class="av-sheet" role="dialog" aria-modal="true" aria-label="${esc(o.title ?? 'Appearance')}">
        <h2>${esc(o.title ?? 'Appearance')}</h2>
        <div data-editor></div>
        <p class="av-note muted" data-note></p>
        <div class="btn-row">
          <button type="button" class="btn" data-cancel>Cancel</button>
          <button type="button" class="btn primary" data-confirm>${esc(o.confirm ?? 'Confirm appearance')}</button>
        </div>
      </div>`;
    document.body.appendChild(root);
    const note = root.querySelector('[data-note]');
    const showNote = (a) => { note.textContent = o.note ? o.note(a) : ''; note.hidden = !note.textContent; };
    const editor = mountAppearanceEditor(root.querySelector('[data-editor]'), { ...o, onChange: showNote });
    showNote(editor.get());
    const done = (value) => { root.remove(); resolve(value); };
    root.querySelector('[data-cancel]').addEventListener('click', () => done(null));
    root.querySelector('[data-confirm]').addEventListener('click', () => done(editor.get()));
  });
}
