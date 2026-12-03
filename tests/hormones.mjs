// Hormones (engine/health/hormones.js): puberty's stages, and PCOS: decided once per person (never the game's dice),
// only in those born female, found only through irregular periods or hair growth and a clinician looking further,
// named in the words of its time, never inferred from acne, and counted with the skin engine (acne a little more
// active) without a second pill or record. Run with: node tests/hormones.mjs
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const { store } = await import('../js/state.js');
const { rng } = await import('../js/rng.js');
const { createLife } = await import('../js/engine/characterGen.js');
const { advanceTurn } = await import('../js/engine/turns.js');
const { saveGame, loadGame } = await import('../js/save.js');
const R = await import('../js/engine/health/record.js');
const H = await import('../js/engine/health/hormones.js');
const K = await import('../js/engine/health/skin.js');
const C = await import('../js/engine/health/contraception.js');
const { PCOS } = await import('../js/data/health/hormones.js');
const { EVENT_BY_ID } = await import('../js/data/events/index.js');
const { reproSection } = await import('../js/ui/health/contraception.js');

rng.seed(808);
const problems = [];
const passed = [];
const check = (c, m) => { if (!c) problems.push(m); };
const section = (m) => passed.push(`${problems.length ? '(after failures) ' : ''}${m}`);

function life({ age = 12, gender = 'female', year = null, cash = 50000 } = {}) {
  do { store.state = createLife({ countryId: 'us', gender }); } while (store.state.player.royal);
  const s = store.state; const p = s.player;
  if (year) s.year = year;
  p.age = age; p.birthYear = s.year - age; p.gender = gender; p.flags.bornAs = gender; p.flags.identity = null;
  p.flags.livesWithParents = false; p.legal.incarceration = null; p.finance.cash = cash;
  p.health = R.blankHealth();
  s.month = 0; s.settings ??= {}; s.settings.step = 12; s.pendingEvents = [];
  return p;
}
/** A life with PCOS (and, if asked, irregular periods), found by making lives until one has it. */
let nextId = 0;
function withPcos(o = {}, want = (x) => x.features.irregular) {
  const p = life(o);
  for (let i = 0; i < 4000; i++) {
    p.id = `hormones_test_${nextId++}`; p.health = R.blankHealth();
    const x = H.hormonesOf(p).pcos;
    if (x && want(x)) { p.age = Math.max(p.age, x.onsetAge); p.birthYear = store.state.year - p.age; return p; }
  }
  throw new Error('no PCOS life found');
}

// ---------- 1. Puberty ----------
{
  const p = life({ age: 9 });
  const start = H.pubertyAge(p);
  check(start >= 10 && start <= 13, 'puberty begins between 10 and 13 for those born female');
  check(H.pubertyStage(p, start - 1).id === 'before' && H.pubertyStage(p, start).id === 'early' && H.pubertyStage(p, start + 2).id === 'mid' && H.pubertyStage(p, start + 6).id === 'grown', 'stages follow from when it began');
  check(/Periods/.test(H.pubertyStage(p, start + 2).about), 'mid-puberty says periods usually start, for someone born female');
  const q = life({ age: 9, gender: 'male' });
  check(H.pubertyAge(q) >= 11 && /voice/.test(H.pubertyStage(q, H.pubertyAge(q) + 2).about), 'a little later, and a breaking voice, for someone born male');
  check(K.pubertyAge(p) === H.pubertyAge(p), 'the skin engine uses the same puberty');
  check(!/<!--|undefined/.test(reproSection(life({ age: 12 }))) && /Puberty/.test(reproSection(store.state.player)), 'Reproductive health shows where puberty is');
  section('puberty: its own age for each person, plain stages, the same puberty that brings on acne');
}

// ---------- 2. Who has PCOS ----------
{
  let n = 0, has = 0, male = 0, valid = true;
  for (let i = 0; i < 1500; i++) {
    const g = i % 3 === 2 ? 'male' : 'female';
    const p = { id: `pcos_test_${i}`, gender: g, flags: { bornAs: g }, health: {}, age: 20 };
    const x = H.hormonesOf(p).pcos;
    if (g === 'male') { if (x) male += 1; continue; }
    n += 1;
    if (x) {
      has += 1;
      const crit = [x.features.irregular, x.features.skin || x.features.hair, x.features.ovaries].filter(Boolean).length;
      if (crit < 2 || x.onsetAge < 12 || x.onsetAge > 21) valid = false;
    }
  }
  const share = has / n;
  check(share > 0.06 && share < 0.12, `about 1 in 10 of those born female (${(share * 100).toFixed(1)}%)`);
  check(male === 0, 'never in someone born male');
  check(valid, 'each meets two of the three criteria, and begins in the late teens or early twenties');
  const p = { id: 'same_person', gender: 'female', flags: { bornAs: 'female' }, health: {} };
  const q = { id: 'same_person', gender: 'female', flags: { bornAs: 'female' }, health: {} };
  check(JSON.stringify(H.hormonesOf(p)) === JSON.stringify(H.hormonesOf(q)), 'decided from the person, the same every time');
  const before = rng.state?.() ?? JSON.stringify(rng);
  H.hormonesOf({ id: 'dice_check', gender: 'female', flags: { bornAs: 'female' }, health: {} });
  check((rng.state?.() ?? JSON.stringify(rng)) === before, 'the game\'s dice are never used');
  section(`PCOS: about ${(share * 100).toFixed(0)}% of those born female, none born male, decided once`);
}

// ---------- 3. Acne is not proof ----------
{
  // Adult acne with no PCOS: a skin visit never orders hormone tests, and names nothing beyond acne.
  let p;
  p = life({ age: 26, year: 2020 }); for (let i = 0; i < 200; i++) { p.id = `hormones_none_${i}`; p.health = R.blankHealth(); if (!H.hormonesOf(p).pcos) break; }
  const rec = (() => { const s = K.skinOf(p); K.processThrough(K.absNow() - 1, p); const r = { id: 'skin_acne_t', kind: 'acne', status: 'active', onsetAbs: K.absNow(), onsetAge: 26, level: 45, severity: 2, episode: 1, flareUntil: null, quietMonths: 0, calmMonths: 0, marks: { pih: 0, pie: 0 }, scars: 0, scarsSoftened: false, vessels: 0, dx: null, lastVisit: null, told: {}, events: [], adult: true }; s.conds.push(r); return r; })();
  const r = K.consult('derm', p);
  check(r.ok && rec.dx, 'the dermatologist names the acne');
  check(!p.health.ledger.some((x) => /^hormones:/.test(x.ref)) && !H.hormonesOf(p).pcos && !/PCOS|Stein/.test(r.text), 'acne alone: no hormone tests, no PCOS');
  // PCOS without acne: acne is not made to appear.
  const q = withPcos({ age: 18, year: 2020 }, (x) => !x.features.skin);
  check(H.acneFactor(q) === 1, 'PCOS that does not show in the skin does not change acne');
  // PCOS that shows in the skin: acne a little more active, unless the combined pill (counted once) is in use.
  const w = withPcos({ age: 18, year: 2020 }, (x) => x.features.skin);
  check(H.acneFactor(w) === PCOS.acne && PCOS.acne < 1.6, 'PCOS that shows in the skin makes acne somewhat more active, not certain');
  section('acne is not proof of PCOS, and PCOS does not guarantee acne');
}

// ---------- 4. Found the way it is found ----------
{
  let found = 0, tries = 0, wrongName = false, noTestCharge = false, dup = false;
  for (let i = 0; i < 25; i++) {
    const p = withPcos({ age: 22, year: 2020, cash: 1e6 });
    tries += 1;
    for (let k = 0; k < 3 && !H.pcosNow(p).dx; k++) { H.cycleVisit(p); store.state.month += 1; }
    const x = H.pcosNow(p);
    const refs = p.health.ledger.filter((l) => /^hormones:tests:/.test(l.ref)).map((l) => l.ref);
    if (new Set(refs).size !== refs.length) dup = true;
    if (x.dx) { found += 1; if (!/polycystic ovary syndrome/.test(x.dx.name)) wrongName = true; if (!refs.length) noTestCharge = true; }
  }
  check(found >= tries * 0.6, `most people with irregular periods who see a doctor about them are diagnosed (${found}/${tries})`);
  check(!wrongName && !noTestCharge && !dup, 'named as PCOS, after tests paid for once each');
  // A visit about periods without PCOS: reassurance, no diagnosis.
  const p = life({ age: 20, year: 2020 }); for (let i = 0; i < 200; i++) { p.id = `hormones_free_${i}`; p.health = R.blankHealth(); if (!H.hormonesOf(p).pcos) break; }
  const v = H.cycleVisit(p);
  check(v.ok && !H.hormonesOf(p).pcos && /nothing needs doing/.test(v.text), 'without PCOS, a visit about periods finds nothing to name');
  // Eras: no name before 1935; "Stein–Leventhal syndrome" before 1980.
  const old = withPcos({ age: 22, year: 1920, cash: 1e6 });
  for (let k = 0; k < 4; k++) { H.cycleVisit(old); store.state.month += 1; }
  check(!H.pcosNow(old).dx, 'before 1935, irregular periods are just irregular periods');
  const mid = withPcos({ age: 22, year: 1960, cash: 1e6 });
  for (let k = 0; k < 6 && !H.pcosNow(mid).dx; k++) { H.cycleVisit(mid); store.state.month += 1; }
  check(!H.pcosNow(mid).dx || /Stein/.test(H.pcosNow(mid).dx.name), 'in 1960 it is called Stein–Leventhal syndrome');
  section(`found through periods or hair growth and tests (${found}/${tries}), named in the words of its time`);
}

// ---------- 5. Periods, the scene, the page ----------
{
  const p = withPcos({ age: 19, year: 2020 });
  check(C.bleedingNow(p)?.text.startsWith('Irregular'), 'irregular periods show in menstrual health');
  H.closeYear(p);
  check(store.state.pendingEvents.some((e) => (e.id ?? e) === 'hormones_irregular') || H.pcosNow(p).told.irregular, 'a scene about irregular periods is queued');
  check(EVENT_BY_ID.hormones_irregular?.queuedOnly && !/PCOS|polycystic/i.test(EVENT_BY_ID.hormones_irregular.text), 'the scene names nothing a clinician has not');
  H.pcosNow(p).told.irregular = true; store.state.pendingEvents = [];
  H.closeYear(p);
  check(!store.state.pendingEvents.some((e) => (e.id ?? e) === 'hormones_irregular'), 'and only once');
  p.finance.cash = 1e6;
  for (let k = 0; k < 6 && !H.pcosNow(p).dx; k++) { H.cycleVisit(p); store.state.month += 1; }
  const page = reproSection(p);
  check(!H.pcosNow(p).dx || (/Hormones/.test(page) && /polycystic/i.test(page) && /counted once/.test(page)), 'a diagnosis shows in Reproductive health, with the pill counted once');
  check(!/\b\d+\s?(mg|mcg)\b/i.test(page), 'no doses');
  section('irregular periods, a scene once, and a Hormones card in Reproductive health');
}

// ---------- 6. Saves and time steps ----------
{
  const p = withPcos({ age: 21, year: 2020, cash: 1e6 });
  for (let k = 0; k < 6 && !H.pcosNow(p).dx; k++) { H.cycleVisit(p); store.state.month += 1; }
  const before = JSON.stringify(H.hormonesOf(p));
  saveGame(store.state); store.state = loadGame(store.state.slotId);
  check(JSON.stringify(H.hormonesOf(store.state.player)) === before, 'the record survives a save and reload');
  // An older save with no hormones record: one is made, the same as it would have been.
  const id = store.state.player.id;
  delete store.state.player.health.hormones;
  check(JSON.stringify(H.hormonesOf(store.state.player).pcos.features) === JSON.stringify(JSON.parse(before).pcos.features), `an older save gains the same record (${id})`);
  // 3/6/12-month steps: the same skin, since acne's PCOS factor depends only on age.
  const out = [];
  for (const step of [3, 6, 12]) {
    const q = life({ age: 15, year: 2010 });
    q.id = 'equivalence_pcos_person';
    store.state.settings.step = step;
    for (let i = 0; i < (12 / step) * 6; i++) { store.state.pendingEvents = []; advanceTurn(store.state); }
    out.push(JSON.stringify(K.skinOf(q).conds.map((c) => [c.kind, c.severity, c.onsetAbs])) + JSON.stringify(H.hormonesOf(q)));
  }
  check(out[0] === out[1] && out[1] === out[2], '3-, 6- and 12-month turns give the same hormones and skin');
  section('saved, reloaded, migrated, and the same at every turn length');
}

if (problems.length) { console.log(passed.map((x) => `ok  ${x}`).join('\n')); console.log(`\n${problems.length} problem(s):\n  ✗ ${problems.join('\n  ✗ ')}`); process.exit(1); }
console.log(passed.map((x) => `ok  ${x}`).join('\n'));
console.log('\nHormones check out.');
