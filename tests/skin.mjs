// Skin health (engine/health/skin.js): acne from puberty, adult and adult-onset acne, rosacea as its own condition,
// flares, natural improvement, treatment over time (eligibility, response, side effects, courses), marks that fade,
// scars that stay, no attractiveness penalty, no duplicate diagnoses, prescriptions or payments, the avatar overlay
// (layer order, transparency, skin tones, face shapes, ages, stability, no dice used), saves, eras and countries,
// the 3/6/12-month equivalence, the dermatologist's own patients, and the required vertical slice.
// Run with: node tests/skin.mjs
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const { store } = await import('../js/state.js');
const { rng } = await import('../js/rng.js');
const { createLife } = await import('../js/engine/characterGen.js');
const { advanceTurn } = await import('../js/engine/turns.js');
const { saveGame, loadGame } = await import('../js/save.js');
const { makeNpc } = await import('../js/engine/npcFactory.js');
const R = await import('../js/engine/health/record.js');
const K = await import('../js/engine/health/skin.js');
const D = await import('../js/data/health/skin.js');
const C = await import('../js/engine/health/contraception.js');
const { skinLook, skinLookOf } = await import('../js/engine/health/skinLook.js');
const { avatarSvg, dressOfPlayer } = await import('../js/avatar/render.js');
const { characterAvatarSvg } = await import('../js/CharacterAvatar.js');
const { skinOverlayMarkup, skinPalette } = await import('../js/avatar/skinOverlay.js');
const { resolveLook } = await import('../js/avatar/catalog.js');
const { EVENT_BY_ID } = await import('../js/data/events/index.js');
const { applyEffects } = await import('../js/engine/effects.js').catch(() => ({}));
const { ILLNESS_BY_ID } = await import('../js/data/health/ailments.js');

rng.seed(5151);
const problems = [];
const passed = [];
const check = (cond, msg) => { if (!cond) problems.push(msg); };
const section = (msg) => passed.push(`${problems.length ? '(after failures) ' : ''}${msg}`);

/** A person of a given age in a country and year, with a clean health record. */
function life({ age = 12, countryId = 'us', gender = 'female', year = null, cash = 50000, parents = false } = {}) {
  do { store.state = createLife({ countryId, gender }); } while (store.state.player.royal);
  const s = store.state; const p = s.player;
  if (year) s.year = year;
  p.age = age; p.birthYear = s.year - age; p.gender = gender; p.flags.bornAs = gender; p.flags.identity = null;
  p.flags.livesWithParents = parents; p.legal.incarceration = null; p.finance.cash = cash;
  p.health = R.blankHealth();
  s.month = 0; s.settings ??= {}; s.settings.step = 12; s.pendingEvents = [];
  return p;
}
const turn = () => { store.state.pendingEvents = []; return advanceTurn(store.state); };
const turnKeep = () => advanceTurn(store.state);
/** Lives the months up to (not including) `months` from now through the skin engine alone. */
function live(months, p = store.state.player) {
  for (let i = 0; i < months; i++) {
    const s = store.state;
    K.processThrough(K.absNow() , p);
    s.month = (s.month ?? 0) + 1;
    if (s.month >= 12) { s.month = 0; s.year += 1; p.age += 1; }
  }
}
/** Starts acne now, with a given activity (for scenarios that need it): the record exactly as the engine makes one. */
function giveAcne(level, p = store.state.player) {
  const s = K.skinOf(p);
  K.processThrough(K.absNow() - 1, p);
  let rec = K.acneOf(p);
  if (!rec) {
    rec = { id: `skin_acne_${(++s.seq).toString(36)}`, kind: 'acne', status: 'active', onsetAbs: K.absNow(), onsetAge: p.age, level, severity: K.sevOf(level), episode: 1, flareUntil: null,
      quietMonths: 0, calmMonths: 0, marks: { pih: 0, pie: 0 }, scars: 0, scarsSoftened: false, vessels: 0, dx: null, lastVisit: null, told: {}, events: [{ abs: K.absNow(), kind: 'onset', text: 'Began.' }] };
    s.conds.push(rec);
  }
  rec.level = level; rec.severity = K.sevOf(level); rec.status = 'active';
  return rec;
}

// ---------- 1. Registry ----------
{
  const ids = D.SKIN_TREATMENTS.map((t) => t.id);
  check(new Set(ids).size === ids.length, 'every treatment has its own id');
  for (const t of D.SKIN_TREATMENTS) {
    check(['acne', 'rosacea', 'scars'].includes(t.for) && t.from && t.about && Array.isArray(t.by), `${t.id}: for, from, about, prescribers`);
    check(!/\b\d+\s?(mg|mcg|%|milligram)/i.test(t.about + t.name), `${t.id}: no doses`);
  }
  check(D.SKIN_TREATMENTS.filter((t) => t.for === 'rosacea').every((t) => !['bpo', 'topical_retinoid', 'isotretinoin'].includes(t.id)), 'rosacea has its own treatments, not acne\'s');
  check(D.SKIN_TREATMENT_BY_ID.isotretinoin.by.join() === 'dermatologist' && D.SKIN_TREATMENT_BY_ID.isotretinoin.program && D.SKIN_TREATMENT_BY_ID.isotretinoin.notPregnant, 'isotretinoin: dermatologist only, pregnancy program, never in pregnancy');
  check(ILLNESS_BY_ID.acne.chance === 0 && !('charm' in ILLNESS_BY_ID.acne.yearly), 'the old yearly acne ailment no longer rolls and costs no charm');
  section('registry: two distinct conditions, high-level treatments with no doses, safeguards on isotretinoin');
}

// ---------- 2. Puberty onset, no-acne outcomes, severities, adult and adult-onset acne, rosacea ----------
{
  const tally = { any: 0, never: 0, mild: 0, mod: 0, sev: 0, adult30: 0, adultOnset: 0, ros: 0, rosAsAcne: 0, scars: 0, scarsAll: 0, n: 0, earliest: 99, quietBy25: 0 };
  for (let i = 0; i < 260; i++) {
    const p = life({ age: 0, gender: i % 2 ? 'female' : 'male' });
    let max = 0; let teenAcne = false;
    for (let age = 0; age < 55; age++) {
      p.age = age; store.state.year += 1;
      K.processThrough(store.state.year * 12 + 11, p);
      const a = K.acneOf(p);
      if (a) { max = Math.max(max, a.severity); if (age < 23) teenAcne = true; tally.earliest = Math.min(tally.earliest, a.onsetAge); }
      if (age === 30 && a?.status === 'active' && a.severity >= 1) tally.adult30++;
      if (age === 25 && a && a.status !== 'active') tally.quietBy25++;
    }
    const a = K.acneOf(p);
    tally.n++;
    if (a) tally.any++; else tally.never++;
    if (max >= 1) tally.mild++; if (max >= 2) tally.mod++; if (max >= 3) tally.sev++;
    if (a && !teenAcne) tally.adultOnset++;
    if (a?.scars) tally.scars++;
    if (a && a.scars && a.status !== 'active') tally.scarsAll++;
    const r = K.rosaceaOf(p);
    if (r) { tally.ros++; if (r.kind !== 'rosacea' || K.skinOf(p).conds.filter((c) => c.kind === 'acne').length > 1) tally.rosAsAcne++; }
    check(K.skinOf(p).conds.filter((c) => c.kind === 'acne').length <= 1 && K.skinOf(p).conds.filter((c) => c.kind === 'rosacea').length <= 1, 'one acne and one rosacea record at most, whatever happens in a life');
  }
  const pc = (k) => tally[k] / tally.n;
  check(pc('any') > 0.5 && pc('never') > 0.12, `most get some acne, and plenty never do (${(pc('any') * 100).toFixed(0)}% / ${(pc('never') * 100).toFixed(0)}%)`);
  check(pc('mod') > 0.12 && pc('mod') < 0.5, `moderate acne in a minority (${(pc('mod') * 100).toFixed(0)}%)`);
  check(pc('sev') > 0 && pc('sev') < 0.08, `severe acne is uncommon, not inevitable (${(pc('sev') * 100).toFixed(1)}%)`);
  check(tally.earliest >= 9, `nobody has puberty acne before nine (earliest ${tally.earliest})`);
  check(pc('adult30') > 0.05 && pc('adult30') < 0.45, `acne carries on (or starts) in adulthood for some (${(pc('adult30') * 100).toFixed(0)}% at 30), not stopping at 18`);
  check(tally.adultOnset > 0, 'some acne begins in adulthood');
  check(tally.quietBy25 > 0, 'acne settles by itself for some');
  check(pc('scars') < 0.15, `scars are not the rule (${(pc('scars') * 100).toFixed(0)}%)`);
  check(pc('ros') > 0 && pc('ros') < 0.1 && tally.rosAsAcne === 0, `rosacea in a few adults, recorded as its own condition (${(pc('ros') * 100).toFixed(1)}%)`);
  section('onset: puberty acne for most, none for many, a few severe, adult and adult-onset acne, rosacea separately');
}

// ---------- 3. Flares, improvement, recurrence, marks and scars ----------
{
  const p = life({ age: 15 });
  const rec = giveAcne(45);
  const eps = rec.episode;
  live(36, p);
  check(rec.events.some((e) => e.kind === 'flare') || rec.events.some((e) => e.kind === 'worse' || e.kind === 'better'), 'acne changes over the months (flares, better, worse)');
  check(K.skinOf(p).conds.filter((c) => c.kind === 'acne').length === 1, 'a flare is a change in the record, never a new condition');
  check(rec.episode >= eps, 'episodes are counted inside the one record');
  // Marks fade; scars stay.
  K.skinOf(p).pred = -3;
  rec.marks = { pih: 2, pie: 2 }; rec.scars = 1; rec.status = 'quiet'; rec.level = 5; rec.severity = 0; rec.quietMonths = 0;
  const before = rec.marks.pih + rec.marks.pie;
  live(24, p);
  check(rec.marks.pih + rec.marks.pie < before - 1, 'post-inflammatory marks fade once breakouts settle');
  check(rec.scars === 1, 'scars stay after the acne settles');
  // Resolved after a long quiet stretch; scars still there, and drawn.
  rec.status = 'quiet'; rec.quietMonths = 35; p.age = 30;
  const s = K.skinOf(p); s.pred = -3;
  live(2, p);
  check(rec.status === 'resolved' && rec.scars === 1, 'three quiet years: resolved, scars kept');
  const look = skinLook(p);
  check(look?.acne && look.acne.sev === 0 && look.acne.scars === 1, 'the portrait still shows the scars, and no active spots');
  p.age += 10; live(12, p);
  check(rec.scars === 1, 'scars do not vanish with birthdays');
  section('flares and episodes in one record, marks that fade, scars that stay through resolution and age');
}

// ---------- 4. Care: visits, diagnosis, eligibility, treatment over time, response, no duplicates ----------
{
  const p = life({ age: 17, year: 2024, cash: 100000 });
  const rec = giveAcne(50);
  check(K.labelOf(rec) === 'Breakouts', 'undiagnosed acne is not named');
  const opts0 = K.treatmentOptions(rec.id, p);
  check(opts0.find((o) => o.id === 'bpo')?.ok && !opts0.find((o) => o.id === 'topical_retinoid').ok, 'without a visit: over-the-counter options only; prescriptions need a doctor');
  check(!opts0.find((o) => o.id === 'isotretinoin').ok, 'isotretinoin is not offered off the shelf');
  const cash0 = p.finance.cash;
  const v = K.consult('primary', p);
  const appts = p.health.appointments.filter((a) => a.kind === 'skin');
  check(v.ok && appts.length === 1 && appts[0].status === 'attended', 'a skin visit is a real, attended appointment in the health record');
  check(rec.dx && /acne/.test(rec.dx.name) && K.labelOf(rec) !== 'Breakouts', 'a clinician names it');
  check(p.health.ledger.filter((l) => l.ref === `appt:${appts[0].id}`).length === 1 && p.finance.cash < cash0, 'the visit is charged once');
  const opts = K.treatmentOptions(rec.id, p);
  check(opts.find((o) => o.id === 'topical_combo')?.ok, 'after the visit, a prescription topical can be started');
  check(!opts.find((o) => o.id === 'isotretinoin').ok, 'isotretinoin still needs a dermatologist (and severe or scarring acne)');
  check(opts.find((o) => o.id === 'hormonal')?.viaRepro, 'the hormonal option points to Reproductive health instead of making a second record');
  const r1 = K.startTreatment(rec.id, 'topical_combo', p);
  const r2 = K.startTreatment(rec.id, 'topical_combo', p);
  check(r1.ok && !r2.ok, 'the same treatment cannot be started twice');
  const t = K.activeTreatments(p)[0];
  const ledgerRefs = () => p.health.ledger.map((l) => l.ref);
  check(ledgerRefs().filter((x) => x.startsWith(`skin:rx:${t.id}:`)).length === 1, 'the first month is paid once');
  const lvl = rec.level;
  live(4, p);
  check(t.response && ['good', 'partial', 'none'].includes(t.response), `three months in, a response is recorded (${t.response})`);
  check(ledgerRefs().filter((x) => x.startsWith(`skin:rx:${t.id}:`)).length === 4, 'each month of the prescription is paid once');
  K.processThrough(K.absNow() - 1, p); K.processThrough(K.absNow() - 1, p);
  check(ledgerRefs().filter((x) => x.startsWith(`skin:rx:${t.id}:`)).length === 4, 'running the same months again charges nothing more');
  check(new Set(ledgerRefs()).size === ledgerRefs().length, 'no reference is ever charged twice');
  check(rec.level <= lvl + 20, 'treatment does not make it much worse');
  // Response varies between people, by fit, not by the menu opened.
  const fits = new Set();
  for (let i = 0; i < 30; i++) { const q = life({ age: 17, year: 2024 }); const rr = giveAcne(50, q); K.consult('primary', q); K.startTreatment(rr.id, 'topical_combo', q); fits.add(K.activeTreatments(q)[0].fit); }
  check(fits.size > 10, 'how well a treatment suits someone differs from person to person');
  section('care: a real appointment, a name only once a clinician gives it, eligibility, treatment over months, paid once a month');
}

// ---------- 5. Response varies and is not purely random ----------
{
  const outcomes = { good: 0, partial: 0, none: 0 };
  let otcOnSevere = 0; let otcN = 0;
  for (let i = 0; i < 60; i++) {
    const p = life({ age: 17, year: 2024 });
    K.skinOf(p).pred = 1.6;
    const rec = giveAcne(60);
    K.consult('primary', p);
    K.startTreatment(rec.id, i % 2 ? 'topical_combo' : 'oral_antibiotic', p);
    live(4, p);
    outcomes[K.skinOf(p).treatments[0].response]++;
  }
  for (let i = 0; i < 40; i++) {
    const p = life({ age: 17, year: 2024 });
    K.skinOf(p).pred = 1.6;
    const rec = giveAcne(60);
    K.startTreatment(rec.id, 'gentle_care', p);
    live(4, p);
    otcN++; if (K.skinOf(p).treatments[0].response === 'good') otcOnSevere++;
  }
  check(outcomes.good > 0 && outcomes.good < 60, `treatment works for many, not all (${JSON.stringify(outcomes)})`);
  check(otcOnSevere / otcN < outcomes.good / 60, 'a gentle routine alone rarely clears severe acne; the right treatment does better');
  // Courses end.
  const p = life({ age: 18, year: 2024 }); const rec = giveAcne(60);
  K.consult('primary', p); K.startTreatment(rec.id, 'oral_antibiotic', p);
  live(6, p);
  const oral = K.skinOf(p).treatments.find((t) => t.treatmentId === 'oral_antibiotic');
  check(oral.status === 'completed', 'an oral antibiotic course ends by itself after its months');
  section('response: varies between people, depends on the treatment suiting the acne; courses end');
}

// ---------- 6. Isotretinoin: dermatologist, severe or scarring, pregnancy program, country ----------
{
  const p = life({ age: 19, year: 2024, gender: 'female' });
  const rec = giveAcne(80);
  K.consult('derm', p);
  let iso = K.treatmentOptions(rec.id, p).find((o) => o.id === 'isotretinoin');
  check(!iso.ok && /pregnancy prevention/i.test(iso.why), 'for someone who can become pregnant, isotretinoin needs reliable contraception first');
  C.cx(p).methods.push({ id: 'bc_test', methodId: 'implant', status: 'active', startAbs: K.absNow() - 1, endAbs: null, events: [] });
  iso = K.treatmentOptions(rec.id, p).find((o) => o.id === 'isotretinoin');
  check(iso.ok, 'with a reliable method in place, a dermatologist can start it');
  K.startTreatment(rec.id, 'isotretinoin', p);
  const t = K.activeTreatments(p).find((x) => x.treatmentId === 'isotretinoin');
  live(7, p);
  const mon = p.health.ledger.filter((l) => l.ref.startsWith(`skin:mon:${t.id}:`)).length;
  check(mon === 6, `monthly monitoring visits, each paid once (${mon})`);
  check(t.status === 'completed' && rec.afterIso && rec.level <= 30, 'after the course, acne is much less active and less likely to come back');
  // Not alongside another oral treatment; not in Japan; not for mild acne.
  const q = life({ age: 20, year: 2024, gender: 'male' }); const rq = giveAcne(30);
  K.consult('derm', q);
  check(!K.treatmentOptions(rq.id, q).find((o) => o.id === 'isotretinoin').ok, 'not for mild acne');
  const j = life({ age: 20, year: 2024, gender: 'male', countryId: 'jp' }); const rj = giveAcne(85);
  K.consult('derm', j);
  const jo = K.treatmentOptions(rj.id, j).find((o) => o.id === 'isotretinoin');
  check(!jo || (!jo.ok && /country/i.test(jo.why)), 'not available in Japan');
  // Pregnancy stops what is not used in pregnancy.
  const w = life({ age: 24, year: 2024, gender: 'female' }); const rw = giveAcne(45);
  K.consult('primary', w); K.startTreatment(rw.id, 'topical_retinoid', w);
  w.flags.pregnancy = { months: 1 };
  live(1, w);
  check(K.skinOf(w).treatments[0].status === 'stopped', 'a retinoid stops in pregnancy');
  section('isotretinoin: specialist-only, severe or scarring, pregnancy program, monitored monthly, country rules');
}

// ---------- 7. Rosacea: its own condition, flares, management, never cured by one visit ----------
{
  const p = life({ age: 40, year: 2024 });
  const s = K.skinOf(p);
  K.processThrough(K.absNow() - 1, p);
  s.conds.push({ id: 'skin_rosacea_t', kind: 'rosacea', status: 'active', onsetAbs: K.absNow(), onsetAge: 40, level: 35, severity: 1, episode: 1, flareUntil: null, quietMonths: 0, calmMonths: 0, marks: { pih: 0, pie: 0 }, scars: 0, vessels: 0, dx: null, lastVisit: null, told: { onset: false }, events: [] });
  const rec = K.rosaceaOf(p);
  check(K.labelOf(rec) === 'Flushing and redness', 'undiagnosed rosacea is described, not named');
  K.consult('primary', p);
  check(/rosacea/.test(rec.dx.name), 'a clinician names it rosacea');
  const opts = K.treatmentOptions(rec.id, p).map((o) => o.id);
  check(opts.includes('rosacea_topical') && !opts.includes('bpo') && !opts.includes('isotretinoin'), 'rosacea is offered rosacea treatments, not acne ones');
  K.startTreatment(rec.id, 'rosacea_topical', p);
  live(48, p);
  check(rec.flares > 0, 'rosacea flares');
  check(rec.status !== 'resolved', 'rosacea is managed, never cured outright');
  check(rec.events.some((e) => e.kind === 'improved') || rec.level < 35, 'it can be controlled');
  section('rosacea: distinct, flares, managed with its own treatments, not cured by one appointment');
}

// ---------- 8. No attractiveness penalty, no stat changes from having acne ----------
{
  const p = life({ age: 15 });
  giveAcne(85);
  const charm = p.stats.charm; const looks = p.stats.looks;
  live(24, p);
  check(p.stats.charm === charm && p.stats.looks === looks, 'acne takes nothing from charm or looks');
  const all = JSON.stringify(Object.values(EVENT_BY_ID).filter((e) => e.id.startsWith('skin_')));
  check(!/ugly|unattractive|gross|disgusting|dirty|hygiene is poor/i.test(all), 'no scene calls anyone unattractive or blames hygiene');
  check(!/"charm"|"looks"|romance/i.test(all), 'no skin scene changes charm, looks or romance');
  section('no automatic penalty to charm, looks or romance; no stigmatizing words');
}

// ---------- 9. Avatar overlay ----------
{
  const p = life({ age: 16, year: 2024 });
  const rec = giveAcne(55);
  const look = resolveLook(p.appearance, p.id, p.gender);
  const svg = (extra = {}) => avatarSvg({ age: p.age, gender: p.gender, appearance: p.appearance, seed: p.id, ...dressOfPlayer(p), ...extra });
  const a = svg();
  const order = (s) => ({ head: s.indexOf('heads/'), skin: s.indexOf('pw-skin'), eyes: s.search(/avatars\/eyes/), lips: s.search(/avatars\/lips/) });
  const o = order(a);
  check(o.skin > o.head && o.skin < o.eyes && o.skin < o.lips, 'skin details are drawn over the head and under the eyes and mouth');
  check(/<g class="pw-skin" clip-path="url\(#pw-face-\d+\)">/.test(a), 'clipped to the face');
  check(!/<rect/.test(a.match(/<g class="pw-skin"[\s\S]*?<\/g><\/g>/)[0]), 'no opaque patch over the face: spots only');
  const strip = (s) => s.match(/<g class="pw-skin"[\s\S]*?<\/g><\/g>/)?.[0].replace(/pw-face-\d+/, '');
  const dice = rng.state?.() ?? JSON.stringify(rng);
  const b = svg();
  check(strip(a) === strip(b), 'the same record draws the same face every time');
  check((rng.state?.() ?? JSON.stringify(rng)) === dice, 'drawing a portrait uses none of the game\'s dice');
  // Severity changes the picture; severities differ in spot count.
  const count = (sev) => (skinOverlayMarkup({ acne: { sev, seed: 7, pih: 0, pie: 0, scars: 0 } }, '#e8b68c').match(/data-skin="(papule|pustule|large|comedo)"/g) ?? []).length;
  check(count(1) < count(2) && count(2) < count(3), 'mild, moderate and severe look different');
  const ros = skinOverlayMarkup({ rosacea: { sev: 2, flare: true, vessels: 1, seed: 3 } }, '#e8b68c');
  check(/data-skin="flush"/.test(ros) && /data-skin="vessel"/.test(ros) && !/data-skin="papule"/.test(ros), 'rosacea is drawn differently from acne');
  const mk = skinOverlayMarkup({ acne: { sev: 0, seed: 7, pih: 2, pie: 0, scars: 1, scarSeed: 2 } }, '#e8b68c');
  check(/data-skin="pih"/.test(mk) && /data-skin="scar"/.test(mk) && !/data-skin="papule"/.test(mk), 'marks and scars are distinct from active breakouts');
  // Skin tones: colors follow the tone; deeper skin gets darker marks rather than bright red.
  const light = skinPalette('#fbe3d3'); const deep = skinPalette('#391f17');
  check(light.papule !== deep.papule && deep.deep > 0.8 && light.deep < 0.1, 'skin-tone-aware colors');
  const lum = (h) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16);
  check(lum(deep.pih) < lum('#391f17'), 'marks on deep skin are darker than the skin');
  // Face shapes and ages: every head, child and adult, gets the overlay, fitted with its own transform.
  const heads = ['head_00_kid', ...Object.keys((await import('../js/avatarManifest.js')).PART_BY_ID).filter((id) => id.startsWith('head_') && !/toddler|kid/.test(id)).slice(0, 6)];
  const fits = new Set();
  for (const head of heads) {
    const m = characterAvatarSvg({ ...look, head }, { age: head === 'head_00_kid' ? 11 : 30, skin: { acne: { sev: 2, seed: 4, pih: 0, pie: 0, scars: 0 } } });
    const g = m.match(/<g class="pw-skin"[^>]*><g( transform="[^"]*")?>/);
    check(!!g, `${head}: the overlay is drawn`);
    fits.add(g?.[1]);
  }
  check(fits.size > 2, 'the overlay is fitted to each face shape');
  // Thumbnails: the markup is the same at any size (vector art, no raster blur).
  check(!/feGaussianBlur|<image/.test(svg({ size: 32 })), 'no blur or raster images, at thumbnail size or any other');  // a flat-color filter (the hair's shadow) is vector
  // Health, not appearance: changing the look leaves the condition; no skin record, no overlay.
  p.appearance = JSON.parse(JSON.stringify(p.appearance)); p.appearance.inherited.skin = 'umber';
  check(/pw-skin/.test(svg()) && K.acneOf(p) === rec, 'changing appearance does not remove the condition');
  const q = life({ age: 16 });
  check(!/pw-skin/.test(avatarSvg({ age: q.age, gender: q.gender, appearance: q.appearance, seed: q.id, ...dressOfPlayer(q) })), 'clear skin: no overlay at all');
  section('avatar: layer order, clipped spots only, stable, no dice, severities, rosacea, marks and scars, skin tones, heads, ages');
}

// ---------- 10. Saves, old saves, migration ----------
{
  const p = life({ age: 17, year: 2024 });
  const rec = giveAcne(50);
  K.consult('primary', p); K.startTreatment(rec.id, 'topical_combo', p);
  live(2, p);
  const before = JSON.stringify(p.health.skin);
  const look = JSON.stringify(skinLook(p));
  saveGame(store.state); store.state = loadGame(store.state.slotId);
  const q = store.state.player;
  check(JSON.stringify(q.health.skin) === before && JSON.stringify(skinLook(q)) === look, 'the skin record and portrait come back the same after a reload');
  // An older save: no skin record, nothing invented on load.
  const o = life({ age: 20, year: 2024 });
  delete o.health.skin;
  saveGame(store.state); store.state = loadGame(store.state.slotId);
  const op = store.state.player;
  check(!op.health.skin || !op.health.skin.conds.length, 'an older save is not given acne on loading');
  // An older save's "stubborn acne" ailment carries over once, as one record.
  const m = life({ age: 16, year: 2024 });
  delete m.health.skin;
  (m.health.ailments ??= []).push({ id: 'acne', name: 'stubborn acne', severity: 5, chronic: false, sinceAge: 15, treated: false });
  K.skinOf(m); K.skinOf(m);
  check(K.skinOf(m).conds.length === 1 && K.acneOf(m).source === 'migrated' && !m.health.ailments.some((a) => a.id === 'acne'), 'the older acne ailment carries over once, with no invented history');
  check(K.acneOf(m).events.length === 1, 'and no invented history');
  section('saves: kept exactly; older saves gain nothing invented; the older acne ailment carried over once');
}

// ---------- 11. Eras and countries ----------
{
  const p = life({ age: 17, year: 1850 });
  const rec = giveAcne(55);
  const opts = K.treatmentOptions(rec.id, p).map((o) => o.id);
  check(opts.includes('gentle_care') && !opts.includes('bpo') && !opts.includes('topical_retinoid') && !opts.includes('isotretinoin'), `1850: only what existed then (${opts.join(', ')})`);
  check(!K.skinProviders(p).some((o) => o.kind === 'derm'), '1850: no dermatology clinic; a family doctor sees skin');
  const q = life({ age: 17, year: 1965 }); const rq = giveAcne(55);
  K.consult('primary', q);
  const o2 = K.treatmentOptions(rq.id, q).map((o) => o.id);
  check(o2.includes('bpo') && o2.includes('oral_antibiotic') && !o2.includes('topical_retinoid') && !o2.includes('topical_combo'), `1965: benzoyl peroxide and antibiotics, no retinoids yet (${o2.join(', ')})`);
  check(/acne/.test(rq.dx.name), 'named in the words of the time');
  const r = life({ age: 50, year: 1900 });
  K.skinOf(r).conds.push({ id: 'skin_rosacea_h', kind: 'rosacea', status: 'active', onsetAbs: K.absNow(), onsetAge: 50, level: 40, severity: 2, episode: 1, flareUntil: null, quietMonths: 0, calmMonths: 0, marks: { pih: 0, pie: 0 }, scars: 0, vessels: 0, dx: null, lastVisit: null, told: {}, events: [] });
  K.consult('primary', r);
  check(K.rosaceaOf(r).dx.name === 'acne rosacea', 'in 1900 rosacea was called "acne rosacea"');
  section('eras and countries: only historically eligible care, period names, no dermatologist before there were clinics');
}

// ---------- 12. 3-, 6- and 12-month equivalence ----------
{
  const runs = {};
  const base = life({ age: 13, year: 2024, cash: 1e6 });
  K.skinOf(base).pred = 1.4;
  const snap = JSON.stringify(store.state);
  for (const step of [12, 6, 3]) {
    store.state = JSON.parse(snap);
    store.state.settings.step = step;
    const turns = 6 * (12 / step);
    for (let i = 0; i < turns && store.state.player.alive; i++) turn();
    const p = store.state.player;
    const sk = p.health.skin;
    runs[step] = { conds: JSON.stringify(sk.conds.map((c) => ({ ...c, told: undefined }))), tx: JSON.stringify(sk.treatments), pay: JSON.stringify(sk.payments),
      ledger: p.health.ledger.filter((l) => l.ref.startsWith('skin:')).map((l) => `${l.ref}=${l.amount}`).join(), look: JSON.stringify(skinLook(p)) };
  }
  check(runs[12].conds === runs[6].conds && runs[6].conds === runs[3].conds, 'the same onset, flares, severity and history with 3-, 6- and 12-month turns');
  check(runs[12].look === runs[3].look, 'the same face');
  check(runs[12].pay === runs[3].pay && runs[12].ledger === runs[3].ledger, 'the same bills');
  check(K.skinOf(store.state.player).conds.filter((c) => c.kind === 'acne').length <= 1, 'one diagnosis, not four, with quarterly turns');
  // Treatment too: starting at the turn of a year, the same months and bills in every mode.
  const runs2 = {};
  const b2 = life({ age: 16, year: 2024, cash: 1e6 }); const r2 = giveAcne(50, b2); K.consult('primary', b2); K.startTreatment(r2.id, 'topical_combo', b2);
  const snap2 = JSON.stringify(store.state);
  for (const step of [12, 3]) {
    store.state = JSON.parse(snap2); store.state.settings.step = step;
    for (let i = 0; i < 2 * (12 / step); i++) turn();
    const p = store.state.player;
    runs2[step] = JSON.stringify([p.health.skin.treatments, p.health.skin.payments, p.health.skin.conds[0].level]);
  }
  check(runs2[12] === runs2[3], 'treatment progress and its bills are the same with yearly or quarterly turns');
  section('3-, 6- and 12-month turns: the same skin, history, face and bills');
}

// ---------- 13. Scenes ----------
{
  const p = life({ age: 13, year: 2024 });
  const s = K.skinOf(p); s.pred = 2.5;
  let seen = null;
  for (let i = 0; i < 8 && !seen; i++) { turnKeep(); seen = store.state.pendingEvents.find((e) => e.id === 'skin_first_breakouts'); if (!seen) store.state.pendingEvents = []; }
  check(seen && EVENT_BY_ID.skin_first_breakouts && K.acneOf(p), 'the first breakouts bring their scene, once there really are breakouts');
  check(/forehead and cheeks/.test(EVENT_BY_ID.skin_first_breakouts.text) && EVENT_BY_ID.skin_first_breakouts.choices.length === 4, 'the scene as written, with four choices');
  store.state.pendingEvents = [];
  for (let i = 0; i < 3; i++) turn();
  let again = 0;
  for (let i = 0; i < 3; i++) { turnKeep(); again += store.state.pendingEvents.filter((e) => e.id === 'skin_first_breakouts').length; store.state.pendingEvents = []; }
  check(again === 0, 'the onset scene is told once');
  check(!/rosacea/i.test(EVENT_BY_ID.skin_flushing.text), 'the flushing scene does not name a diagnosis');
  // A choice books a real visit.
  const r = K.sceneChoice('consult:primary', p);
  check(p.health.appointments.some((a) => a.kind === 'skin' && a.status === 'attended') && typeof r === 'string', 'choosing to ask a professional books and attends a real visit');
  section('scenes: queued only when true, told once, never naming the undiagnosed, choices that do what they say');
}

// ---------- 14. The dermatologist's own patients ----------
{
  const p = life({ age: 40, year: 2024 });
  const n = makeNpc({ role: 'friend', countryId: 'us', age: 19, relationship: 50 });
  store.state.npcs[n.id] = n;
  const rec = K.patientSkin(n, 'acne', 2, false, true);
  const again = K.patientSkin(n, 'acne', 2, true, true);
  check(rec === again && n.health.skin.conds.length === 1, 'a returning patient keeps one record');
  check(skinLookOf(n)?.acne?.sev >= 1, 'the patient\'s own portrait shows their acne');
  check(!('ledger' in n.health.skin) && !n.health.skin.payments?.length, 'the doctor sees the skin record, not the patient\'s other records or bills');
  const ros = K.patientSkin(n, 'rosacea', 1, true, false);
  check(!ros.dx, 'a missed diagnosis is not recorded as one');
  const cases = (await import('../js/data/medicineCases.js'));
  const all = Object.values(cases).flat().filter((c) => c && typeof c === 'object' && c.id);
  check(all.some((c) => c.id === 'derm_acne' && c.diagnosis === 'acne_vulgaris') && all.some((c) => c.id === 'derm_rosacea' && c.diagnosis === 'rosacea'), 'dermatology has acne and rosacea cases');
  section('dermatologist: the same patient record and portrait, nothing else of theirs');
}

// ---------- 15. The vertical slice ----------
{
  const p = life({ age: 12, year: 2024, cash: 20000, parents: true });
  const s = K.skinOf(p); s.pred = 2.2;
  // 1–5: into the teens; mild acne begins; it is in the health record; its scene.
  let scene = null;
  for (let i = 0; i < 10 && !(scene && K.acneOf(p)); i++) { store.state.settings.step = 12; turnKeep(); scene ??= store.state.pendingEvents.find((e) => e.id === 'skin_first_breakouts'); store.state.pendingEvents = []; }
  const rec = K.acneOf(p);
  check(rec && p.health.skin.conds.includes(rec) && scene, `acne begins in the teens (at ${rec?.onsetAge}), in the health record, with its scene`);
  if (rec.severity === 0) { rec.level = 30; rec.severity = 1; rec.status = 'active'; }
  // 6–9: visible on the actual avatar, identical after leaving and coming back.
  const face = () => avatarSvg({ age: p.age, gender: p.gender, appearance: p.appearance, seed: p.id, ...dressOfPlayer(p) }).match(/<g class="pw-skin"[\s\S]*?<\/g><\/g>/)?.[0].replace(/pw-face-\d+/, '');
  const f1 = face();
  check(f1 && /data-skin/.test(f1), 'pimples are visible on the avatar');
  check(face() === f1, 'the same placement when the avatar is opened again');
  // 10–15: care, a real appointment, options, a treatment, its cost once.
  const v = K.consult('primary', p);
  check(v.ok && p.health.appointments.filter((a) => a.kind === 'skin').length === 1, 'a real appointment');
  const opts = K.treatmentOptions(rec.id, p);
  check(opts.some((o) => o.ok && !o.otc), 'prescription options after the visit');
  check(K.startTreatment(rec.id, 'topical_combo', p).ok, 'a treatment begins');
  const t = K.activeTreatments(p)[0];
  // 16–18: three months on, quarterly.
  store.state.settings.step = 3;
  // The year ends first (a 12-month turn length takes effect at the turn of the year).
  if (store.state.month) { while (store.state.month) turn(); }
  turn();
  const m3 = K.absNow() - t.startAbs;
  check(m3 >= 3 && t.response, `three months on, a response is recorded (${t.response})`);
  // 19–21: six more months: improvement, persistence or recurrence, all kept.
  turn(); turn();
  check(rec.events.length >= 3 && rec.events.some((e) => e.kind === 'treatment') && rec.events.some((e) => e.kind === 'response'), 'the history is kept');
  // 22–25: save, reload, everything the same, nothing doubled.
  const before = JSON.stringify(p.health.skin);
  const lookBefore = face();
  saveGame(store.state); store.state = loadGame(store.state.slotId);
  const q = store.state.player;
  check(JSON.stringify(q.health.skin) === before, 'condition, treatment and history the same after reload');
  check(avatarSvg({ age: q.age, gender: q.gender, appearance: q.appearance, seed: q.id, ...dressOfPlayer(q) }).match(/<g class="pw-skin"[\s\S]*?<\/g><\/g>/)?.[0].replace(/pw-face-\d+/, '') === lookBefore, 'the avatar the same after reload');
  check(q.health.skin.conds.filter((c) => c.kind === 'acne').length === 1, 'one acne condition');
  check(q.health.skin.treatments.filter((x) => x.treatmentId === 'topical_combo').length === 1, 'one prescription');
  check(q.health.appointments.filter((a) => a.kind === 'skin').length === 1, 'one visit');
  const refs = q.health.ledger.map((l) => l.ref);
  check(new Set(refs).size === refs.length, 'no charge twice');
  section('the vertical slice: onset, scene, visible pimples, stable on reopening, visit, treatment paid once, months later, saved and reloaded');
}

for (const s of passed) console.log(`ok  ${s}`);
if (problems.length) { console.log(`\n${problems.length} problem(s):`); for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
console.log('\nSkin health checks out.');
