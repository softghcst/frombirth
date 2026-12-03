// The second round of skin work: dermatology patients who come back on their own (the same person, record and
// portrait, their skin moving on between visits); the appearance editor's skin texture (cosmetic only, never a
// condition); rosacea drawn as a soft, uneven flush rather than shapes; and acne that shows on the deepest skin tones.
// Run with: node tests/skin-extras.mjs
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const { store } = await import('../js/state.js');
const { rng } = await import('../js/rng.js');
const { createLife } = await import('../js/engine/characterGen.js');
const { makeNpc } = await import('../js/engine/npcFactory.js');
const { saveGame, loadGame } = await import('../js/save.js');
const { CASE_BY_ID } = await import('../js/data/medicineCases.js');
const core = await import('../js/engine/medicine/core.js');
const train = await import('../js/engine/medicine/training.js');
const cases = await import('../js/engine/medicine/cases.js');
const { facilitiesHere } = await import('../js/engine/health/care.js');
const K = await import('../js/engine/health/skin.js');
const { skinLookOf } = await import('../js/engine/health/skinLook.js');
const { avatarSvg } = await import('../js/avatar/render.js');
const { skinOverlayMarkup, skinPalette, textureMarkup } = await import('../js/avatar/skinOverlay.js');
const { normalize, CATALOG, resolveLook } = await import('../js/avatar/catalog.js');
const { inheritAppearance, randomAppearance } = await import('../js/avatar/inherit.js');
const { mixHex } = await import('../js/avatar/color.js');

rng.seed(4242);
const problems = [];
const passed = [];
const check = (c, m) => { if (!c) problems.push(m); };
const section = (m) => passed.push(`${problems.length ? '(after failures) ' : ''}${m}`);

// ---------- 1. Patients who come back on their own ----------
{
  store.state = createLife({ countryId: 'us' });
  const p = store.state.player;
  store.state.year = 2015;
  p.age = 40; p.finance.cash = 1e6;
  p.education.degrees.push({ type: 'university', majorId: 'biology', gpa: 3.8, age: 22 }, { type: 'medical', gpa: 3.6, age: 26 });
  const m = core.M(p);
  for (const k of Object.keys(m.skills)) m.skills[k] = 80;
  m.completed.push({ specialtyId: 'family', kind: 'residency', from: 2000, to: 2003 });
  m.license = { status: 'full', countryId: 'us' };
  const hosp = facilitiesHere(p).find((f) => f.defId === 'hospital');
  train.startPost('family', hosp.employerId, 'attending');
  check(CASE_BY_ID.derm_acne.followUp === 'derm_acne_review' && CASE_BY_ID.derm_acne_review.followUpOnly && CASE_BY_ID.derm_rosacea_review.followUpOnly, 'acne and rosacea have their own reviews, seen only as follow-ups');

  const pt = makeNpc({ role: 'patient', countryId: 'us', age: 19 }); store.state.npcs[pt.id] = pt;
  core.W().patients[pt.id] = { id: pt.id, caseIds: ['c_acne'], bornYear: store.state.year - 19, firstYear: store.state.year, lastYear: store.state.year };
  core.W().cases.c_acne = { id: 'c_acne', fixtureId: 'derm_acne', patientId: pt.id, specialtyId: 'family', role: 'physician', year: store.state.year, status: 'open', tests: [], dx: null, plan: null, triage: null, decision: null, outcome: null, notes: [] };
  m.caseIds.push('c_acne');
  cases.orderTest('c_acne', 'exam_focused');
  cases.setDiagnosis('c_acne', 'acne_vulgaris');
  cases.choosePlan('c_acne', 'plan');
  const rec = pt.health?.skin?.conds.find((c) => c.kind === 'acne');
  check(rec && rec.dx, 'the first visit gives the patient a diagnosed acne record');
  // Force their skin to still need care, then let the year close without the physician arranging anything.
  rec.severity = 2; rec.status = 'active';
  const look1 = JSON.stringify(skinLookOf(pt));
  store.state.year += 1; pt.age += 1;
  cases.closeYear(m);
  const due = (m.followUps ?? []).find((f) => f.patientId === pt.id);
  check(due && due.own && due.fixtureId === 'derm_acne_review', 'a patient whose skin still needs care books the review themselves');
  check(core.W().cases.c_acne.followUpArranged, 'and the first case shows the follow-up as booked');
  // Next year's caseload opens the review: the same person, the same record, their skin moved on.
  m.yearCases = { year: 0, n: 0, done: 0 };
  const load = cases.caseload(m, p);
  const review = load.find((c) => c.fixtureId === 'derm_acne_review');
  check(review && review.patientId === pt.id && review.followOf === 'c_acne', 'the review is the same patient');
  check(pt.health.skin.conds.filter((c) => c.kind === 'acne').length === 1 && pt.health.skin.conds[0] === rec, 'with the same single record');
  const v = cases.caseView(review.id);
  check(/booked this visit on their own/.test(review.notes.join(' ')), 'the chart says they booked it themselves');
  check(!/\{skin\}/.test(v.intro + v.exam) && new RegExp(K.patientSkinWords(pt, 'acne')).test(v.intro), `the case describes their skin as it is now (${K.patientSkinWords(pt, 'acne')})`);
  const look2 = JSON.stringify(skinLookOf(pt));
  check(rec.severity === 2 ? look1 === look2 : look1 !== look2, 'the portrait changes only if their skin did');
  // Their skin moves on by their own luck, never the game's dice, and the same way however it is asked.
  const a = makeNpc({ role: 'patient', countryId: 'us', age: 20 }); const b = JSON.parse(JSON.stringify(a));
  K.patientSkin(a, 'acne', 2, false, true); K.patientSkin(b, 'acne', 2, false, true);
  a.health.skin.conds[0].events.at(-1).abs -= 36; b.health.skin.conds[0].events.at(-1).abs -= 36;
  const st = rng.state();
  K.progressPatientSkin(a, 'acne'); K.progressPatientSkin(b, 'acne');
  check(rng.state() === st && a.health.skin.conds[0].severity === b.health.skin.conds[0].severity, 'between visits, their skin follows their own luck');
  // Treated skin usually settles over a few years.
  let better = 0;
  for (let i = 0; i < 60; i++) {
    const n = makeNpc({ role: 'patient', countryId: 'us', age: 18 });
    K.patientSkin(n, 'acne', 3, true, true);
    n.health.skin.conds[0].events.at(-1).abs -= 36;
    if (K.progressPatientSkin(n, 'acne').severity < 2) better += 1;
  }
  check(better > 30, `treated acne usually settles (${better}/60)`);
  // Clear skin: nobody comes back. And after a few reviews, care goes back to the family doctor.
  const pt2 = makeNpc({ role: 'patient', countryId: 'us', age: 25 }); store.state.npcs[pt2.id] = pt2;
  core.W().patients[pt2.id] = { id: pt2.id, caseIds: ['c_clear'], bornYear: store.state.year - 25 };
  core.W().cases.c_clear = { id: 'c_clear', fixtureId: 'derm_acne', patientId: pt2.id, specialtyId: 'family', role: 'physician', year: store.state.year, status: 'open', tests: [], dx: null, plan: null, triage: null, decision: null, outcome: null, notes: [] };
  m.caseIds.push('c_clear');
  cases.setDiagnosis('c_clear', 'acne_vulgaris'); cases.choosePlan('c_clear', 'plan');
  const r2 = pt2.health.skin.conds[0]; r2.severity = 0; r2.status = 'quiet';
  store.state.year += 1;
  cases.closeYear(m);
  check(!(m.followUps ?? []).some((f) => f.patientId === pt2.id && f.own), 'a patient whose skin has cleared does not come back');
  core.W().patients[pt.id].caseIds.push('x1', 'x2', 'x3');
  for (const id of ['x1', 'x2', 'x3']) core.W().cases[id] = { id, fixtureId: 'derm_acne_review', patientId: pt.id, year: 2000, status: 'closed' };
  core.W().cases.c_last = { id: 'c_last', fixtureId: 'derm_acne_review', patientId: pt.id, specialtyId: 'family', role: 'physician', year: store.state.year - 1, status: 'closed', notes: [], tests: [] };
  m.caseIds.push('c_last'); core.W().patients[pt.id].caseIds.push('c_last');
  rec.severity = 2;
  cases.closeYear(m);
  check(!(m.followUps ?? []).some((f) => f.caseId === 'c_last'), 'after a few reviews, their family doctor carries on');
  saveGame(store.state); store.state = loadGame(store.state.slotId);
  check(store.state.npcs[pt.id]?.health?.skin?.conds?.[0]?.id === rec.id, 'the patient\'s skin record survives a save');
  section('dermatology patients come back on their own: the same person, record and portrait, their skin moved on');
}

// ---------- 2. Skin texture in the editor: appearance only ----------
{
  check(CATALOG.skinTexture.map((t) => t.id).join() === 'smooth,pores,textured', 'three textures: smooth, visible pores, natural texture');
  const old = { v: 3, inherited: { skin: 'sand' }, style: {} };
  check(normalize(old, 'x').inherited.skinTexture === 'smooth', 'an older save is smooth, as it was drawn');
  const a = normalize({ v: 3, inherited: { skin: 'umber', skinTexture: 'pores' }, style: {} }, 'x');
  check(a.inherited.skinTexture === 'pores' && resolveLook(a, 'x', 'female').skinTexture === 'pores', 'the choice is kept and drawn');
  const svg = (ap, age) => avatarSvg({ age, gender: 'female', appearance: ap, seed: 'tex' });
  check(/class="pw-texture"/.test(svg(a, 25)) && !/class="pw-skin"/.test(svg(a, 25)), 'texture is its own layer, never the skin-health layer');
  check(!/pw-texture/.test(svg(a, 8)), 'a child is drawn smooth');
  const t = textureMarkup('textured', '#6b4230');
  check(!/data-skin=/.test(t) && !/#[cd][0-9a-f]4[0-9a-f]{3}/i.test(t), 'no spots, marks or redness in it');
  check(textureMarkup('pores', '#e8b68c') === textureMarkup('pores', '#e8b68c') && textureMarkup('smooth', '#e8b68c') === '', 'the same pattern every time, and nothing for smooth skin');
  const st = rng.state();
  const kids = Array.from({ length: 40 }, () => randomAppearance()).map((x) => x.inherited.skinTexture);
  check(kids.every((k) => CATALOG.skinTexture.some((t) => t.id === k)) && new Set(kids).size >= 2, 'new people have a variety of textures');
  const child = inheritAppearance({ v: 3, inherited: { ...a.inherited }, style: {} }, { v: 3, inherited: { ...a.inherited }, style: {} });
  check(child.inherited.skinTexture === 'pores', 'children take after a parent');
  section('skin texture: smooth, visible pores or natural texture, cosmetic only, its own layer');
}

// ---------- 3. Rosacea is a flush, not shapes; acne shows on deep skin ----------
{
  const ros = skinOverlayMarkup({ rosacea: { sev: 2, flare: true, vessels: 1, seed: 9 } }, '#e8b68c', 7);
  check(/<filter id="pw-ros-7"[^>]*><feGaussianBlur/.test(ros) && /filter="url\(#pw-ros-7\)"/.test(ros), 'rosacea redness is softened, with this portrait\'s own filter');
  check(!/<ellipse/.test(ros) && (ros.match(/<circle/g) ?? []).length >= 20, 'built from many uneven blotches, not two ovals');
  check(/data-skin="mottle"/.test(ros) && /data-skin="bump"/.test(ros) && /data-skin="vessel"/.test(ros), 'with mottling, bumps and fine vessels');
  check(ros !== skinOverlayMarkup({ rosacea: { sev: 2, flare: true, vessels: 1, seed: 10 } }, '#e8b68c', 7), 'and a shape of its own for each person');
  const lum = (hex) => { const h = hex.replace('#', ''); const [r, g, b] = [0, 2, 4].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const skin of ['#3b2219', '#5a3524', '#2c1912']) {
    const pal = skinPalette(skin);
    check(contrast(pal.papule, skin) >= 1.5 || lum(pal.papule) < lum(skin) * 0.55, `on deep skin (${skin}) a spot is clearly darker`);
    check(contrast(pal.shine, skin) >= 1.8, `and its highlight stands out (${skin})`);
    const m = skinOverlayMarkup({ acne: { sev: 2, seed: 3, pih: 0, pie: 0, scars: 0 } }, skin);
    check(/opacity="0\.[5-9]"/.test(m) || /opacity="\.[5-9]"/.test(m) || /data-skin="papule"><circle[^>]*r="[\d.]+" fill="#[0-9a-f]{6}" opacity/.test(m), `each spot has a dark halo on deep skin (${skin})`);
  }
  const light = skinOverlayMarkup({ acne: { sev: 2, seed: 3, pih: 0, pie: 0, scars: 0 } }, '#f1d0b5');
  check(!/data-skin="papule"><circle[^>]*opacity/.test(light), 'no halo on light skin, where redness already shows');
  // No spot, mark, scar or halo reaches the eyes or brows (template y 236–320), on any skin, at any severity.
  let into = 0;
  for (let seed = 1; seed <= 300; seed++) for (const skin of ['#f1d0b5', '#3b2219']) {
    const mk = skinOverlayMarkup({ acne: { sev: 1 + (seed % 3), seed, adult: seed % 5 === 0, pih: 1, pie: 1, scars: 2, scarSeed: seed } }, skin);
    for (const m of mk.matchAll(/<(circle|ellipse) cx="[\d.]+" cy="([\d.]+)" (?:r="([\d.]+)"|rx="[\d.]+" ry="([\d.]+)")/g)) {
      const y = +m[2], r = +(m[3] ?? m[4]);
      if (y + r > 236.2 && y - r < 319.8) into += 1;
    }
  }
  check(into === 0, `acne keeps clear of the eyes and brows (${into} spots in the way)`);
  const lowEyes = skinOverlayMarkup({ acne: { sev: 3, seed: 13, pih: 0, pie: 0, scars: 0 } }, '#3b2219', 0, 12);
  check([...lowEyes.matchAll(/cy="([\d.]+)" r="([\d.]+)"/g)].every((m) => +m[1] + +m[2] <= 236.2 || +m[1] - +m[2] >= 331.8), 'and further down for lower-set or larger eyes');
  section('rosacea: a soft, uneven central flush with bumps and vessels; acne: darker spots, highlights and halos on deep skin');
}

if (problems.length) { console.log(passed.map((x) => `ok  ${x}`).join('\n')); console.log(`\n${problems.length} problem(s):\n  ✗ ${problems.join('\n  ✗ ')}`); process.exit(1); }
console.log(passed.map((x) => `ok  ${x}`).join('\n'));
console.log('\nThe skin extras check out.');
