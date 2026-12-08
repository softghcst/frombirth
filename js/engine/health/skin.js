// Skin health (Health Engine): acne and rosacea, the marks and scars acne can leave, skincare and treatment, and the
// visits that go with them. Everything is kept in the person's own health record, as health.skin:
//
//   health.skin = { v, processed, seq, pred, conds: [SkinRecord], treatments: [SkinTreatment], payments: {}, scenes: {} }
//   SkinRecord  = { id, kind: 'acne'|'rosacea', status: 'active'|'quiet'|'resolved', onsetAbs, onsetAge, level 0–100,
//                   severity 0–3, episode, flareUntil, quietMonths, marks: { pih, pie }, scars, scarsSoftened,
//                   vessels, dx: { abs, name, providerId, profession } | null, lastVisit, events: [{ abs, kind, text }] }
//
// One record per condition per person, ever: a flare, a recurrence or acne that comes back in adulthood is a change
// in that record, never a new condition. Its events are the timeline (onset, treatment, improvement, recurrence).
//
// Time is the World Clock's months (engine/turns.js): the months just lived are processed one at a time, each with
// its own luck keyed to the person and the month (never the game's dice), so a year of 3-, 6- or 12-month turns comes
// out the same: the same onset, the same flares, the same bills. Nothing here makes anyone less attractive, popular
// or employable; skin is something people live with, not a verdict on them.
import { store, player, country, log } from '../../state.js';
import { clamp, localCost } from '../../util.js';
import { SKIN_CONDITIONS, SKIN_UNNAMED, SEVERITY_AT, ACNE_AGE, ONSET, SKIN_TREATMENTS, SKIN_TREATMENT_BY_ID, SKIN_COUNTRY_RULES, SKIN_VISITS, DERM_CLINIC_FROM } from '../../data/health/skin.js';
import { nameIn } from '../../data/health/conditions.js';
import { healthOf } from './record.js';
import { charge, priceOf, seeded, hashOf } from './util.js';
import { canPayCare, parentsPayCare } from './visits.js';
import { parentsSpend } from '../conditions.js';
import { facilitiesHere, clinicianAt, clinicianName, book as bookAppt, attendNow, facilityDef } from './care.js';
import { storyBeat } from '../storyDirector.js';
import { active as bcActive, def as bcDef, canBePregnant } from './contraception.js';
import { resolveLook } from '../../avatar/catalog.js';
import { pubertyAge, acneFactor, askAboutCycles } from './hormones.js';

const result = (ok, text, tone = ok ? 'good' : 'bad', extra = {}) => ({ ok, text, tone, ...extra });

// ---------- Time and the record ----------

/** The current absolute month on the World Clock. */
export const absNow = (state = store.state) => state.year * 12 + (state.month ?? 0);
const ageAt = (abs, p) => p.age + (Math.floor(abs / 12) - store.state.year);
const yearAt = (abs) => Math.floor(abs / 12);

/**
 * The skin record, made on first use. Nothing is invented for a life that began before it: an older save starts
 * with clear skin from now on (except stubborn acne it already had, which is carried over as it was).
 */
export function skinOf(p = player()) {
  const h = healthOf(p);
  if (!h.skin) {
    h.skin = { v: 1, processed: store.state.year * 12 - 1, seq: 0, pred: predisposition(p), conds: [], treatments: [], payments: {}, scenes: {} };
    absorbOldAcne(p, h.skin);
  }
  const s = h.skin;
  s.conds ??= []; s.treatments ??= []; s.payments ??= {}; s.scenes ??= {};
  s.depth ??= skinDepth(p); // skin tone does not change in a life: worked out once
  if (s.processed == null) s.processed = store.state.year * 12 - 1;
  return s;
}
const nextId = (s, kind) => `skin_${kind}_${(++s.seq).toString(36)}`;
const event = (rec, abs, kind, text) => { rec.events.push({ abs, kind, text }); if (rec.events.length > 50) rec.events.splice(1, rec.events.length - 50); };

/**
 * How prone someone is to acne (a z-score, about -2 to 2): partly their own, partly their family's (shared with
 * brothers and sisters, through the same parents). Fixed for the life.
 */
function predisposition(p) {
  const parents = (p.npcIds ?? []).map((id) => store.state.npcs?.[id]).filter((n) => n?.role === 'parent').map((n) => n.id).sort();
  const fam = parents.length ? parents.reduce((a, id) => a + seeded('skinFamily', id).normal(), 0) / parents.length : seeded('skinFamily', p.id, 'x').normal();
  return Math.round((0.55 * fam + 0.8 * seeded('skinOwn', p.id).normal()) * 100) / 100;
}

/** The older yearly illness list's "stubborn acne": it is real, so it carries over as mild acne, with no history invented. */
function absorbOldAcne(p, s) {
  const list = healthOf(p).ailments ?? [];
  const old = list.find((a) => a.id === 'acne');
  if (!old) return;
  const abs = absNow();
  const rec = newRecord(s, 'acne', abs, p, 30);
  rec.source = 'migrated';
  rec.events = [{ abs, kind: 'onset', text: 'Carried over from before skin was kept in the health record.' }];
  healthOf(p).ailments = list.filter((a) => a !== old);
}

function newRecord(s, kind, abs, p, level) {
  const rec = { id: nextId(s, kind), kind, status: 'active', onsetAbs: abs, onsetAge: ageAt(abs, p), level, severity: sevOf(level), episode: 1, flareUntil: null,
    quietMonths: 0, calmMonths: 0, marks: { pih: 0, pie: 0 }, scars: 0, scarsSoftened: false, vessels: 0, dx: null, lastVisit: null, told: {}, events: [] };
  s.conds.push(rec);
  return rec;
}

export const sevOf = (level) => (level < SEVERITY_AT[0] ? 0 : level < SEVERITY_AT[1] ? 1 : level < SEVERITY_AT[2] ? 2 : 3);
export const acneOf = (p = player()) => skinOf(p).conds.find((c) => c.kind === 'acne') ?? null;
export const rosaceaOf = (p = player()) => skinOf(p).conds.find((c) => c.kind === 'rosacea') ?? null;
export const activeTreatments = (p = player(), recId = null) => skinOf(p).treatments.filter((t) => t.status === 'active' && (!recId || t.recId === recId));

/** How deep the person's skin tone is, 0–1 (marks after acne tend to be brown on deeper skin, pink-red on lighter). */
export function skinDepth(p) {
  const hex = resolveLook(p.appearance, p.id, p.gender)?.colors?.skin ?? '#c8a080';
  const h = String(hex).replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => { const v = (parseInt(h.slice(i, i + 2), 16) || 0) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return clamp(Math.round((0.45 - lum) / 0.4 * 100), 0, 100) / 100;
}

// ---------- The months ----------

/** Between turns (engine/turns.js): the months just lived. */
export function between(state = store.state) {
  const p = state.player;
  if (!p?.alive) return;
  processThrough(absNow(state) - 1, p);
}
/** At the turn of the year (engine/yearProcessor.js), before the year changes: the rest of the year, then its scene. */
export function closeYear(p = player()) {
  if (!p?.alive) return;
  processThrough(store.state.year * 12 + 11, p);
  yearScene(p);
}
/** Runs each month not yet lived, in order. Running it twice for the same months does nothing. */
export function processThrough(target, p = player()) {
  if (!p?.alive) return;
  const s = skinOf(p);
  for (let m = s.processed + 1; m <= target; m++) month(m, p, s);
  if (target > s.processed) s.processed = target;
}

/** How active acne tends to be at this age (ACNE_AGE, read between its points). */
export function ageCurve(age) {
  const t = ACNE_AGE;
  if (age <= t[0][0]) return age < t[0][0] - 1 ? 0 : t[0][1];
  for (let i = 1; i < t.length; i++) if (age <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (age - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
  return t[t.length - 1][1];
}
/** When this person's puberty begins (engine/health/hormones.js). */
export { pubertyAge };
const bornFemale = (p) => (p.flags?.bornAs ?? p.gender) === 'female';

function month(abs, p, s) {
  const r = seeded('skin', p.id, abs);
  const age = ageAt(abs, p);
  onset(abs, age, p, s, r);
  for (const rec of s.conds) {
    if (rec.kind === 'acne') acneMonth(rec, abs, age, p, s, r);
    else rosaceaMonth(rec, abs, age, p, s, r);
  }
  treatmentsMonth(abs, p, s);
}

/** Does anything begin this month? A teenager's acne in the puberty window; acne in adulthood; rosacea later. */
function onset(abs, age, p, s, r) {
  const acne = s.conds.find((c) => c.kind === 'acne');
  const roll = r.next(); const roll2 = r.next(); // always drawn, so what comes after is the same either way
  const k = Math.exp(0.75 * s.pred);
  if (!acne && age >= pubertyAge(p) && age <= ONSET.teen.ages[1] && roll < ONSET.teen.monthly * k) {
    const rec = newRecord(s, 'acne', abs, p, Math.round(clamp(18 + 9 * s.pred + r.int(0, 14), 16, 60)));
    event(rec, abs, 'onset', `Breakouts began, at ${age}.`);
    rec.told.onset = false;
    return;
  }
  const adult = ONSET.adult;
  const adultRate = adult.monthly[bornFemale(p) ? 'female' : 'male'] * Math.exp(0.5 * s.pred);
  if (age >= adult.ages[0] && age <= adult.ages[1] && roll < adultRate && (!acne || acne.status === 'resolved')) {
    if (acne) {
      acne.status = 'active'; acne.level = 26 + r.int(0, 12); acne.severity = sevOf(acne.level); acne.episode += 1; acne.quietMonths = 0; acne.calmMonths = 0;
      acne.adult = true;
      event(acne, abs, 'recurrence', `Breakouts came back in adulthood, at ${age}.`);
      acne.told.adult = false;
    } else {
      const rec = newRecord(s, 'acne', abs, p, 24 + r.int(0, 12));
      rec.adult = true;
      event(rec, abs, 'onset', `Breakouts began in adulthood, at ${age}.`);
      rec.told.onset = false;
    }
  }
  if (!s.conds.some((c) => c.kind === 'rosacea') && age >= ONSET.rosacea.ages[0] && age <= ONSET.rosacea.ages[1]) {
    const light = 1.6 - (s.depth ?? skinDepth(p)) * 1.1; // diagnosed more often in lighter skin (and under-recognized in deeper skin)
    if (roll2 < ONSET.rosacea.monthly * light * (bornFemale(p) ? 1.3 : 1)) {
      const rec = newRecord(s, 'rosacea', abs, p, 22 + r.int(0, 10));
      event(rec, abs, 'onset', `Flushing and redness began, at ${age}.`);
      rec.told.onset = false;
    }
  }
}

/** One month of acne: it drifts toward how active it tends to be now, eased by treatment, with flares now and then. */
function acneMonth(rec, abs, age, p, s, r) {
  const flareRoll = r.next(); const lenRoll = r.next(); const scarRoll = r.next(); const comeBack = r.next();
  if (rec.status === 'resolved') return;
  const eff = treatmentEffect(rec, abs, p, s);
  // Isotretinoin, once finished, often leaves acne much less likely to come back (rec.afterIso).
  const prone = Math.exp(0.56 * s.pred) * (rec.afterIso ? 0.35 : 1) * (rec.adult && age >= 25 ? 1.6 : 1) * (hormonalFlare(p) ? 1.25 : 1)
    // PCOS that shows in the skin makes acne a little more active (engine/health/hormones.js); the combined pill's help is counted in treatment.
    * (hormonalHelp(p, abs) ? 1 : acneFactor(p, age));
  const target = clamp(ageCurve(age) * prone * (1 - eff));
  if (rec.status === 'quiet') {
    rec.quietMonths += 1;
    // It can come back: more likely while it still tends to be active at this age.
    if (comeBack < target / 900) {
      rec.status = 'active'; rec.level = 22 + Math.round(target / 3); rec.episode += 1; rec.quietMonths = 0; rec.calmMonths = 0;
      event(rec, abs, 'recurrence', 'Breakouts came back after a quiet stretch.');
      rec.told.recur = false;
    } else if (rec.quietMonths >= 36) {
      rec.status = 'resolved';
      event(rec, abs, 'resolved', 'Three years without breakouts.');
    }
    fadeMarks(rec);
    return;
  }
  // A flare: a month or two worse than usual. It is a change in this acne, not a new condition.
  if (rec.flareUntil == null && flareRoll < 0.035 + (healthOf(p).wellbeing?.stress > 70 ? 0.02 : 0)) {
    rec.flareUntil = abs + 1 + (lenRoll < 0.5 ? 0 : 1);
    if (rec.severity >= 1) event(rec, abs, 'flare', 'A flare: worse for a while.');
  }
  const flaring = rec.flareUntil != null && abs <= rec.flareUntil;
  if (rec.flareUntil != null && abs > rec.flareUntil) rec.flareUntil = null;
  rec.level = clamp(Math.round(rec.level + (target + (flaring ? 12 * (1 - eff) : 0) - rec.level) * 0.22));
  setSeverity(rec, abs);
  // Marks after inflamed spots: brown (post-inflammatory hyperpigmentation) more often on deeper skin, pink-red
  // (post-inflammatory erythema) more often on lighter skin. They fade over months; they are not scars.
  if (rec.severity >= 1) {
    const d = s.depth ?? skinDepth(p);
    const add = 0.03 * rec.severity;
    rec.marks.pih = Math.min(3, rec.marks.pih + add * (0.3 + d));
    rec.marks.pie = Math.min(3, rec.marks.pie + add * (1.2 - d));
  } else fadeMarks(rec);
  // Scars: only some acne, mostly severe acne left untreated for long. Once there, they stay.
  const scarChance = rec.severity === 3 ? 0.02 : rec.severity === 2 ? 0.0012 : 0;
  if (rec.scars < 2 && scarRoll < scarChance * (1 - eff) * Math.exp(0.3 * s.pred)) {
    rec.scars += 1;
    event(rec, abs, 'scars', rec.scars === 1 ? 'Some breakouts have left small scars.' : 'More scarring from the inflamed spots.');
  }
  rec.calmMonths = rec.severity === 0 ? rec.calmMonths + 1 : 0;
  if (rec.calmMonths >= 9) {
    rec.status = 'quiet'; rec.quietMonths = 0; rec.calmMonths = 0; rec.level = Math.min(rec.level, 8); rec.severity = 0;
    event(rec, abs, 'improved', eff > 0.2 ? 'Under control: clear for months with treatment.' : 'Clear for months: it has settled down by itself.');
  }
}

function fadeMarks(rec) {
  rec.marks.pih = Math.max(0, rec.marks.pih - 0.05);
  rec.marks.pie = Math.max(0, rec.marks.pie - 0.08);
}

/** A severity step changes: written in the timeline, and the visible pattern changes with it (a new episode). */
function setSeverity(rec, abs) {
  const sev = sevOf(rec.level);
  if (sev === rec.severity) return;
  const def = SKIN_CONDITIONS[rec.kind];
  const up = sev > rec.severity;
  if (up && rec.severity === 0) rec.episode += 1;
  rec.severity = sev;
  rec.patternAbs = abs;
  event(rec, abs, up ? 'worse' : 'better', `${up ? 'Worse' : 'Better'}: ${sev ? def.severities[sev].toLowerCase() : rec.kind === 'acne' ? 'clear for now' : 'calm for now'}.`);
  if (up && sev >= 2) rec.told.persistent ??= false;
}

/** One month of rosacea: flushing and redness that come and go, flares, and small visible vessels over the years. */
function rosaceaMonth(rec, abs, age, p, s, r) {
  const flareRoll = r.next(); const vesselRoll = r.next();
  const eff = treatmentEffect(rec, abs, p, s);
  const base = 26 + 4 * Math.max(0, s.pred);
  if (rec.flareUntil == null && flareRoll < 0.1 * (1 - eff * 0.7)) {
    rec.flareUntil = abs + 1;
    rec.flares = (rec.flares ?? 0) + 1;
    if (rec.status === 'active' || rec.flares % 3 === 1) event(rec, abs, 'flare', 'A flare: more flushing and redness for a while.');
    if (rec.status === 'controlled') { rec.status = 'active'; event(rec, abs, 'recurrence', 'Flaring again after a calmer stretch.'); }
  }
  const flaring = rec.flareUntil != null && abs <= rec.flareUntil;
  if (rec.flareUntil != null && abs > rec.flareUntil) rec.flareUntil = null;
  rec.level = clamp(Math.round(rec.level + (base * (1 - eff) + (flaring ? 30 * (1 - eff * 0.6) : 0) - rec.level) * 0.3));
  setSeverity(rec, abs);
  if (rec.vessels < 2 && vesselRoll < 0.006 * (1 - eff * 0.5)) { rec.vessels += 1; event(rec, abs, 'vessels', 'Small visible blood vessels on the cheeks.'); }
  rec.calmMonths = rec.severity === 0 ? rec.calmMonths + 1 : 0;
  // Rosacea is managed, not cured: a long calm stretch is "controlled", and a flare can bring it back.
  if (rec.status === 'active' && rec.calmMonths >= 6) { rec.status = 'controlled'; event(rec, abs, 'improved', eff > 0.2 ? 'Well controlled with treatment.' : 'A long, calm stretch.'); }
}

/** A contraceptive whose noticed side effect is acne makes breakouts a little likelier (engine/health/contraception.js). */
function hormonalFlare(p) {
  try { return bcActive(p).some((r) => (r.effects ?? []).some((e) => e.id === 'acne' && e.noticed)); } catch { return false; }
}
/** An estrogen-containing contraceptive in use for three months or more: the hormonal option for acne, with no second record of it. */
function hormonalHelp(p, abs) {
  try {
    return bcActive(p).some((r) => String(bcDef(r)?.hormone ?? '').includes('estrogen') && abs - (r.startAbs ?? abs) >= 3);
  } catch { return false; }
}

// ---------- Treatment ----------

/** How much one treatment helps this month (0–0.95): ramping up over its first months, by how well it suits this person and this acne. */
export function treatmentEffect(rec, abs, p = player(), s = skinOf(p)) {
  let keep = 1;
  for (const t of s.treatments) {
    if (t.recId !== rec.id || t.startAbs > abs || (t.endAbs != null && t.endAbs <= abs)) continue;
    const def = SKIN_TREATMENT_BY_ID[t.treatmentId];
    if (!def?.effect) continue;
    const ramp = def.onset ? clamp((abs - t.startAbs + 1) / def.onset, 0, 1) : 1;
    const suits = def.fits.includes(Math.max(1, rec.severity)) ? 1 : 0.4;
    keep *= 1 - def.effect * t.fit * t.adherence * ramp * suits;
  }
  if (rec.kind === 'acne' && hormonalHelp(p, abs)) keep *= 1 - SKIN_TREATMENT_BY_ID.hormonal.effect * 0.9;
  return clamp(1 - keep, 0, 0.95);
}

/** The months of every treatment going on: paid once a month, side effects, a check on how it is going, courses ending. */
function treatmentsMonth(abs, p, s) {
  for (const t of s.treatments) {
    if (t.status !== 'active' || t.startAbs > abs) continue;
    const def = SKIN_TREATMENT_BY_ID[t.treatmentId];
    const rec = s.conds.find((c) => c.id === t.recId);
    if (!def || !rec) continue;
    const n = abs - t.startAbs; // months in
    // Not in pregnancy: stopped at once, and the prescriber told.
    if (def.notPregnant && p.flags?.pregnancy) { endTreatment(t, abs, 'stopped', 'Stopped because of the pregnancy.', s); continue; }
    if (def.cost) payMonth(t, def, abs, p, s);
    if (def.visit && !def.sessions) visitPay(`skin:mon:${t.id}:${abs}`, def.visit, `${def.name}: monitoring visit`, t.providerId, p, s);
    if (def.sessions) {
      if (n < def.sessions) visitPay(`skin:session:${t.id}:${n}`, def.visit, `${def.name}: session ${n + 1}`, t.providerId, p, s);
      if (n === def.sessions - 1) finishProcedure(t, def, rec, abs, p, s);
      continue;
    }
    // A side effect, if this person gets one, shows in the first month or two; a harsh one makes it harder to keep using.
    if (n === 1 && !t.sideChecked) {
      t.sideChecked = true;
      const r = seeded('skinSide', p.id, t.id);
      const fx = def.effects.find(([, chance]) => r.chance(chance));
      if (fx) { t.side = fx[0]; t.adherence = Math.max(0.55, t.adherence - 0.12); event(rec, abs, 'side', `${def.name}: ${fx[0]}.`); }
    }
    // After three months of it: is it helping? Decided from how the acne or rosacea has actually changed.
    if (n === 2 && !t.response) {
      // Not luck: how well it suits this person (fit), how consistently it is used (adherence), and whether it is meant
      // for acne or rosacea this active (suits). The skin then shows it month by month.
      const suits = def.fits.includes(Math.max(1, rec.severity)) ? 1 : 0.4;
      const own = def.effect * t.fit * t.adherence * suits;
      t.response = own >= 0.3 ? 'good' : own >= 0.15 ? 'partial' : 'none';
      event(rec, abs, 'response', { good: `${def.name} is clearly helping.`, partial: `${def.name} is helping a little.`, none: `${def.name} has not made much difference yet.` }[t.response]);
      if (t.response === 'good') rec.told[`better:${t.id}`] = false;
      else if (!def.otc) rec.told[`review:${t.id}`] = false;
    }
    if (def.course && n + 1 >= def.course) {
      if (def.id === 'isotretinoin') { rec.afterIso = true; rec.level = Math.min(rec.level, 10); }
      endTreatment(t, abs + 1, 'completed', def.id === 'isotretinoin' ? 'The course is finished. Many people stay clear for years afterward; some need more treatment later.' : 'The course is finished; the topical treatment carries on where there is one.', s);
    }
  }
}

function payMonth(t, def, abs, p, s) {
  const ref = `skin:${def.otc ? 'otc' : 'rx'}:${t.id}:${abs}`;
  if (s.payments[ref] != null) return;
  let amount;
  if (def.otc) {
    amount = localCost(def.cost, country());
    if (parentsPayCare(p)) parentsSpend(amount, p); else p.finance.cash -= amount;
  } else amount = charge(ref, def.cost, { what: `${def.name} (a month's prescription)` });
  s.payments[ref] = amount;
  trimPayments(s);
}
function visitPay(ref, base, what, providerId, p, s) {
  if (s.payments[ref] != null) return;
  s.payments[ref] = charge(ref, base, { what });
  trimPayments(s);
}
function trimPayments(s) {
  const keys = Object.keys(s.payments);
  if (keys.length > 600) for (const k of keys.slice(0, keys.length - 600)) delete s.payments[k];
}

/** A course of sessions (light treatment for vessels, scar treatment) ends: what it did is decided once, for this person. */
function finishProcedure(t, def, rec, abs, p, s) {
  const r = seeded('skinProc', p.id, t.id);
  if (def.scarTreatment) {
    const better = r.chance(0.65);
    if (better) { rec.scarsSoftened = true; if (rec.scars === 2 && r.chance(0.5)) rec.scars = 1; }
    endTreatment(t, abs + 1, 'completed', better ? 'The scars look softer than they did. They have not gone, and nobody expected them to.' : 'Little visible change. That happens; there are other approaches to discuss.', s);
  } else {
    const better = r.chance(0.75);
    if (better) rec.vessels = Math.max(0, rec.vessels - 1);
    endTreatment(t, abs + 1, 'completed', better ? 'The small vessels have faded. Flushing can still happen.' : 'Only a small change in the visible vessels.', s);
  }
}

function endTreatment(t, abs, status, text, s) {
  t.status = status; t.endAbs = abs; t.endNote = text;
  const rec = s.conds.find((c) => c.id === t.recId);
  if (rec) event(rec, abs, 'treatment_end', `${SKIN_TREATMENT_BY_ID[t.treatmentId].name}: ${text}`);
}

// ---------- Care: what is available, who can provide it, starting and stopping ----------

/** Whether a treatment exists here and now (era, country). */
export function availableHere(def, p = player()) {
  const y = store.state.year;
  if (y < def.from || (def.until && y > def.until)) return false;
  return !(SKIN_COUNTRY_RULES[p.countryId]?.unavailable ?? []).includes(def.id);
}
/** A clinician who can see skin here: the family doctor, or (where there is one) a dermatologist. */
export function skinProviders(p = player()) {
  const out = [];
  for (const f of facilitiesHere(p)) {
    const def = facilityDef(f);
    if (def?.id === 'primary' && store.state.year >= 1800) out.push({ kind: 'primary', facilityId: f.id, facility: f.name, profession: 'gp', base: SKIN_VISITS.primary, fee: f.fee ?? 1 });
    if (def?.id === 'skin' && store.state.year >= DERM_CLINIC_FROM) out.push({ kind: 'derm', facilityId: f.id, facility: f.name, profession: 'dermatologist', base: SKIN_VISITS.derm, fee: f.fee ?? 1 });
  }
  return out.map((o) => ({ ...o, cost: priceOf(o.base, o.fee) }));
}

/**
 * A skin visit: a real appointment in the health record, attended now and paid once. A clinician names what is going
 * on (in the words of the time), or says that ordinary skin is ordinary. @returns {{ok, text, tone}}
 */
export function consult(kind = 'primary', p = player()) {
  const s = skinOf(p);
  const opt = skinProviders(p).find((o) => o.kind === kind);
  if (!opt) return result(false, kind === 'derm' ? 'There is no dermatologist nearby yet. A family doctor can see skin.' : 'There is nowhere nearby to go for this yet.', 'neutral');
  if (!canPayCare(opt.cost, p)) return result(false, 'You cannot afford the visit right now.', 'neutral');
  const f = facilitiesHere(p).find((x) => x.id === opt.facilityId);
  const npc = clinicianAt(f, opt.profession);
  if (!npc) return result(false, 'Nobody there can see you at the moment.', 'neutral');
  const a = bookAppt('skin', { facilityId: f.id, providerId: npc.id, wait: 0, note: 'Skin' }, p);
  a.base = opt.base; a.what = `Skin visit with ${clinicianName(npc)}`; a.fee = opt.fee;
  attendNow(a, p);
  const abs = absNow();
  const who = clinicianName(npc);
  const lines = [];
  const present = s.conds.filter((c) => c.status !== 'resolved');
  for (const rec of present) {
    rec.lastVisit = { abs, profession: opt.profession, providerId: npc.id, apptId: a.id };
    const name = nameIn({ named: SKIN_CONDITIONS[rec.kind].named }, store.state.year);
    if (!rec.dx) {
      rec.dx = { abs, name, providerId: npc.id, profession: opt.profession };
      event(rec, abs, 'diagnosed', `${who} recognized ${name}.`);
      lines.push(rec.kind === 'rosacea'
        ? `${who} looks at the redness and asks about flushing. It is ${name}: a long-term condition of its own, not acne, that tends to come and go. It can be managed well.`
        : `${who} takes a look. It is ${name}, ${SKIN_CONDITIONS.acne.severities[rec.severity].toLowerCase().replace(' acne', '')} at the moment${rec.severity ? '' : ''}. Very common, nobody's fault, and not about washing.`);
    } else lines.push(`${who} reviews your ${rec.kind}: ${rec.severity ? SKIN_CONDITIONS[rec.kind].severities[rec.severity].toLowerCase() : 'quiet at the moment'}.`);
    if (rec.kind === 'acne' && rec.scars) lines.push(opt.profession === 'dermatologist' ? 'You talk about the scars too: what can soften them, once the acne is under control.' : 'For the scarring, a dermatologist is the person to see.');
    if (rec.kind === 'acne' && rec.marks.pih + rec.marks.pie >= 1 && !rec.scars) lines.push('The flat marks left behind are not scars: they fade over months.');
    if (opt.profession === 'gp' && rec.kind === 'acne' && (rec.severity === 3 || rec.scars || failedOral(rec, s))) { rec.referred = true; lines.push('Given how it is going, a referral to a dermatologist makes sense.'); }
  }
  // Adult acne in someone with periods: a clinician may ask about them. Acne alone never points anywhere further.
  if (present.some((r) => r.kind === 'acne') && p.age >= 18) { const c = askAboutCycles(p, { profession: opt.profession, npc, apptId: a.id }); if (c) lines.push(c); }
  if (!present.length) lines.push(`${who} has a look. Nothing needs treating: pores, texture and the odd spot are just skin.`);
  log(lines.join(' '), 'system', 'neutral');
  return result(true, `${lines.join(' ')} The options are in My Health → Skin & Dermatology.`, 'neutral', { apptId: a.id });
}
const failedOral = (rec, s) => s.treatments.some((t) => t.recId === rec.id && t.treatmentId === 'oral_antibiotic' && t.status !== 'active' && t.response !== 'good');

/**
 * The treatments for a condition, each with whether it can be started now and, if not, why.
 * @returns {{id, name, about, ok, why, otc, cost}[]}
 */
export function treatmentOptions(recId, p = player()) {
  const s = skinOf(p);
  const rec = s.conds.find((c) => c.id === recId);
  if (!rec) return [];
  const abs = absNow();
  const recent = rec.lastVisit && abs - rec.lastVisit.abs <= 12 ? rec.lastVisit.profession : null;
  const out = [];
  for (const def of SKIN_TREATMENTS) {
    if (!(def.for === rec.kind || (def.for === 'scars' && rec.kind === 'acne' && rec.scars))) continue;
    if (!availableHere(def, p)) {
      if (store.state.year >= def.from && SKIN_COUNTRY_RULES[p.countryId]?.unavailable?.includes(def.id)) out.push({ ...pick(def), ok: false, why: 'Not available in this country.' });
      continue;
    }
    out.push({ ...pick(def), ...eligible(def, rec, recent, p, s), cost: def.otc ? localCost(def.cost, country()) : priceOf(def.cost || def.visit || 0) });
  }
  return out;
}
const pick = (d) => ({ id: d.id, name: d.name, about: d.about, otc: !!d.otc, hormonal: !!d.hormonal });

function eligible(def, rec, recent, p, s) {
  const no = (why) => ({ ok: false, why });
  if (s.treatments.some((t) => t.status === 'active' && t.treatmentId === def.id && t.recId === rec.id)) return no('Already part of your care.');
  if (def.hormonal) {
    if (!canBePregnant(p) || p.age < 15) return no('Not an option for you.');
    return { ok: false, why: 'Started in My Health → Reproductive health, as a contraceptive method with its own eligibility.', viaRepro: true };
  }
  if (!def.otc && !def.by.includes(recent ?? '')) {
    return no(def.by.includes('gp') ? 'Needs a prescription: talk to a doctor about your skin first.' : 'Prescribed by a dermatologist: see one first.');
  }
  if (def.otc && p.age < 12 && rec.kind === 'acne') return no('Ask a parent first.');
  if (def.notPregnant && p.flags?.pregnancy) return no('Not used in pregnancy.');
  if (def.oral && s.treatments.some((t) => t.status === 'active' && SKIN_TREATMENT_BY_ID[t.treatmentId]?.oral && t.treatmentId !== def.id)) return no('Not alongside the oral treatment you are already taking.');
  if (def.scarTreatment) {
    const acne = s.conds.find((c) => c.kind === 'acne');
    if (acne.severity >= 2) return no('Usually offered once the acne itself is under control.');
    if (s.treatments.some((t) => t.treatmentId === def.id && t.status === 'active')) return no('Already under way.');
  }
  if (def.vessels && !rec.vessels) return no('There are no visible vessels to treat.');
  if (def.id === 'isotretinoin') {
    if (p.age < 12) return no('Not for children this young.');
    const fits = rec.severity === 3 || rec.scars > 0 || failedOral(rec, s);
    if (!fits) return no('For severe acne, acne that is scarring, or acne other treatments have not helped.');
    if (canBePregnant(p) && p.age >= 12) {
      const reliable = (() => { try { return bcActive(p).some((r) => !bcDef(r)?.barrier && r.methodId !== 'unspecified'); } catch { return false; } })();
      if (!reliable) return no('Needs the pregnancy prevention program: a reliable contraceptive method in place first (My Health → Reproductive health), and regular pregnancy tests.');
    }
  }
  if (def.fits && def.effect && !def.fits.includes(Math.max(1, rec.severity))) return { ok: true, why: rec.severity > Math.max(...def.fits) ? 'May not be enough on its own for acne this active.' : 'Stronger than this usually needs.' };
  return { ok: true, why: '' };
}

/** Starts a treatment (the record of it, and its first month's cost when it comes round). */
export function startTreatment(recId, treatmentId, p = player()) {
  const s = skinOf(p);
  const rec = s.conds.find((c) => c.id === recId);
  const def = SKIN_TREATMENT_BY_ID[treatmentId];
  if (!rec || !def) return result(false, 'That is not something to start.', 'neutral');
  const opt = treatmentOptions(recId, p).find((o) => o.id === treatmentId);
  if (!opt?.ok) return result(false, opt?.why || 'That is not available.', 'neutral');
  if (!canPayCare(opt.cost, p)) return result(false, 'You cannot afford it right now.', 'neutral');
  const abs = absNow();
  const r = seeded('skinFit', p.id, treatmentId, rec.id);
  const t = { id: nextId(s, 'tx'), recId: rec.id, treatmentId, startAbs: abs, endAbs: null, status: 'active', providerId: def.otc ? null : rec.lastVisit?.providerId ?? null,
    fit: Math.round(r.range(0.55, 1.15) * 100) / 100, adherence: Math.round(r.range(0.75, 1) * 100) / 100, response: null, levelAtStart: rec.level, side: null };
  s.treatments.push(t);
  event(rec, abs, 'treatment', `Started ${def.name.toLowerCase()}.`);
  // Paid for this month now; later months as they are lived.
  if (def.cost) payMonth(t, def, abs, p, s);
  if (def.sessions) visitPay(`skin:session:${t.id}:0`, def.visit, `${def.name}: session 1`, t.providerId, p, s);
  else if (def.visit) visitPay(`skin:mon:${t.id}:${abs}`, def.visit, `${def.name}: monitoring visit`, t.providerId, p, s);
  const when = def.onset ? `Most people notice a difference after ${def.onset === 1 ? 'a month or so' : `${def.onset} months or so`}, if it is going to help.` : '';
  return result(true, `${def.name}: started. ${when}`.trim(), 'good');
}

/** Stops a treatment the player no longer wants. The record stays. */
export function stopTreatment(txId, p = player()) {
  const s = skinOf(p);
  const t = s.treatments.find((x) => x.id === txId && x.status === 'active');
  if (!t) return result(false, 'Nothing to stop.', 'neutral');
  endTreatment(t, absNow(), 'stopped', 'Stopped by choice.', s);
  return result(true, 'Stopped. You can talk about other options whenever you like.', 'neutral');
}

/** A follow-up with whoever prescribed: a real appointment, and an honest read of how it is going. */
export function followUp(p = player()) {
  const s = skinOf(p);
  const tx = activeTreatments(p).find((t) => !SKIN_TREATMENT_BY_ID[t.treatmentId].otc);
  const rec = s.conds.find((c) => c.status !== 'resolved');
  if (!rec) return result(false, 'There is nothing to follow up.', 'neutral');
  const kind = rec.lastVisit?.profession === 'dermatologist' ? 'derm' : 'primary';
  const opt = skinProviders(p).find((o) => o.kind === kind) ?? skinProviders(p)[0];
  if (!opt) return result(false, 'There is nowhere nearby to go for this yet.', 'neutral');
  const f = facilitiesHere(p).find((x) => x.id === opt.facilityId);
  const npc = (tx?.providerId && store.state.npcs[tx.providerId]?.alive ? store.state.npcs[tx.providerId] : null) ?? clinicianAt(f, opt.profession);
  if (!npc) return result(false, 'Nobody there can see you at the moment.', 'neutral');
  const cost = priceOf(SKIN_VISITS.review, opt.fee);
  if (!canPayCare(cost, p)) return result(false, 'You cannot afford the visit right now.', 'neutral');
  const a = bookAppt('skin', { facilityId: f.id, providerId: npc.id, wait: 0, note: 'Skin follow-up' }, p);
  a.base = SKIN_VISITS.review; a.what = `Skin follow-up with ${clinicianName(npc)}`; a.fee = opt.fee;
  attendNow(a, p);
  const abs = absNow();
  rec.lastVisit = { abs, profession: opt.profession, providerId: npc.id, apptId: a.id };
  event(rec, abs, 'review', `Follow-up with ${clinicianName(npc)}.`);
  const def = tx ? SKIN_TREATMENT_BY_ID[tx.treatmentId] : null;
  const text = !tx ? `${clinicianName(npc)} looks again: ${statusWords(rec)}. You talk about whether treatment would help.`
    : !tx.response ? `${clinicianName(npc)} says it is early days for ${def.name.toLowerCase()}: give it until about three months before judging it.`
      : tx.response === 'good' ? `${clinicianName(npc)} is pleased: ${def.name.toLowerCase()} is working. Keep going.`
        : `${clinicianName(npc)} agrees ${def.name.toLowerCase()} is not doing enough. There are other options to look at in My Health.`;
  return result(true, text, 'neutral');
}

// ---------- What the game says about it ----------

/** A condition's name as the player sees it: its name once a clinician has given it, otherwise what they notice. */
export const labelOf = (rec) => (rec.dx ? cap(rec.dx.name) : SKIN_UNNAMED[rec.kind]);
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export function statusWords(rec) {
  if (rec.status === 'resolved') return rec.kind === 'acne' ? 'cleared up' : 'calm';
  if (rec.status === 'quiet') return 'quiet at the moment';
  if (rec.status === 'controlled') return 'under control';
  const sev = SKIN_CONDITIONS[rec.kind].severities[rec.severity];
  return rec.dx ? sev.toLowerCase() : ['barely noticeable', 'a few', 'quite a lot of', 'a great deal of'][rec.severity] + (rec.kind === 'acne' ? ' breakouts' : ' redness');
}

export { skinLook, skinLookOf } from './skinLook.js';

// ---------- Scenes (Story Director) ----------

/** At most one skin scene a year, each only when it is true of the life, and never the same one twice too soon. */
function yearScene(p) {
  const s = skinOf(p);
  const y = store.state.year;
  const abs = absNow();
  const ok = (id, gap) => s.scenes[id] == null || y - s.scenes[id] >= gap;
  const mark = (id, cast = {}) => { if (storyBeat(id, cast, { source: 'health', weight: 1 })) { s.scenes[id] = y; return true; } return false; };
  for (const rec of s.conds) {
    if (rec.kind === 'acne' && rec.told.onset === false) { rec.told.onset = true; if (rec.status === 'active' && mark(p.age < 20 ? 'skin_first_breakouts' : 'skin_adult_breakouts')) return; }
    if (rec.kind === 'acne' && rec.told.adult === false) { rec.told.adult = true; if (rec.status === 'active' && mark('skin_adult_breakouts')) return; }
    if (rec.kind === 'rosacea' && rec.told.onset === false && abs - rec.onsetAbs >= 3) { rec.told.onset = true; if (!rec.dx && mark('skin_flushing')) return; }
    for (const k of Object.keys(rec.told)) {
      if (k.startsWith('better:') && rec.told[k] === false) { rec.told[k] = true; if (mark('skin_improving', { words: { treatment: SKIN_TREATMENT_BY_ID[s.treatments.find((t) => t.id === k.slice(7))?.treatmentId]?.name.toLowerCase() ?? 'the treatment' } })) return; }
      if (k.startsWith('review:') && rec.told[k] === false) { rec.told[k] = true; if (ok('skin_review', 1) && mark('skin_review', { words: { treatment: SKIN_TREATMENT_BY_ID[s.treatments.find((t) => t.id === k.slice(7))?.treatmentId]?.name.toLowerCase() ?? 'the treatment' } })) return; }
    }
    // Persistent: moderate or worse for half a year, with nothing prescribed for it, at most every other year.
    const sixMonths = rec.events.filter((e) => e.kind === 'worse' && abs - e.abs >= 6).length > 0;
    if (rec.kind === 'acne' && rec.status === 'active' && rec.severity >= 2 && sixMonths && !activeTreatments(p, rec.id).some((t) => !SKIN_TREATMENT_BY_ID[t.treatmentId].otc) && ok('skin_persistent', 2)) {
      rec.told.persistent = true;
      if (mark('skin_persistent')) return;
    }
    if (rec.kind === 'acne' && rec.told.recur === false) { rec.told.recur = true; if (ok('skin_recurrence', 2) && mark('skin_recurrence')) return; }
  }
  // An optional moment: a school photo with breakouts. Once in a life, and how it goes is up to the player.
  const acne = s.conds.find((c) => c.kind === 'acne' && c.status === 'active' && c.severity >= 1);
  if (acne && p.age >= 12 && p.age <= 18 && s.scenes.skin_photo == null && seeded('skinPhoto', p.id, y).chance(0.35)) mark('skin_photo');
}

/** The `skin` effect of the skin scenes (data/events/skin.js). Returns a line for the scene's outcome, or ''. */
export function sceneChoice(value, p = player()) {
  const s = skinOf(p);
  const acne = s.conds.find((c) => c.kind === 'acne');
  const [what, arg] = String(value).split(':');
  if (what === 'skincare' && acne) {
    const id = availableHere(SKIN_TREATMENT_BY_ID.bpo, p) && acne.severity >= 1 ? 'bpo' : 'gentle_care';
    const r = startTreatment(acne.id, id, p);
    return r.ok ? `You settle on ${SKIN_TREATMENT_BY_ID[id].name.toLowerCase()}. Nothing dramatic, and it takes a while.` : '';
  }
  if (what === 'consult') { const r = consult(arg === 'derm' ? 'derm' : 'primary', p); return r.ok ? '' : r.text; }
  if (what === 'review') { const r = followUp(p); return r.ok ? r.text : r.text; }
  if (what === 'talk') { p.stats.mood = clamp(p.stats.mood + 2); return ''; }
  if (what === 'easy') { p.stats.mood = clamp(p.stats.mood + 1); return ''; }
  return '';
}

/** For the dermatologist's own patients (engine/medicine): the same skin record on a patient, from what the case found. */
export function patientSkin(npc, kind, severity, treated, named = true) {
  if (!npc || !SKIN_CONDITIONS[kind]) return null;
  npc.health ??= {};
  const s = (npc.health.skin ??= { v: 1, processed: absNow(), seq: 0, pred: 0, conds: [], treatments: [], payments: {}, scenes: {} });
  let rec = s.conds.find((c) => c.kind === kind);
  const abs = absNow();
  if (!rec) {
    rec = { id: `skin_${kind}_${(++s.seq).toString(36)}`, kind, status: 'active', onsetAbs: abs, onsetAge: npc.age, level: [10, 30, 55, 80][severity], severity, episode: 1, flareUntil: null,
      quietMonths: 0, calmMonths: 0, marks: { pih: 0, pie: 0 }, scars: 0, scarsSoftened: false, vessels: 0, dx: null, lastVisit: null, told: {}, events: [] };
    s.conds.push(rec);
  }
  npcSeverity(rec, treated ? Math.max(0, severity - 1) : severity, abs);
  rec.npcTreated = !!treated;
  if (named && !rec.dx) rec.dx = { abs, name: nameIn({ named: SKIN_CONDITIONS[kind].named }, store.state.year), providerId: store.state.player?.id ?? null, profession: 'dermatologist' };
  event(rec, abs, named ? 'diagnosed' : 'review', named ? 'Seen in a dermatology clinic.' : 'Seen in a clinic; the cause was not pinned down.');
  return rec;
}
/** A patient's skin at a new severity: the portrait's pattern changes only when the severity does. */
function npcSeverity(rec, sev, abs) {
  if (sev !== rec.severity) rec.patternAbs = abs;
  rec.severity = sev;
  rec.level = [8, 30, 55, 80][sev];
  rec.status = sev ? 'active' : rec.kind === 'rosacea' ? 'controlled' : 'quiet';
}

/**
 * A dermatology patient's skin, between visits: the years since they were last seen, lived. Treated skin tends to
 * settle; untreated skin goes its own way. Keyed to the patient and the year (never the game's dice), so it is the
 * same however the time passed. @returns {object|null} the record
 */
export function progressPatientSkin(npc, kind) {
  const rec = npc?.health?.skin?.conds.find((c) => c.kind === kind);
  if (!rec) return null;
  const abs = absNow();
  const last = rec.events.at(-1)?.abs ?? rec.onsetAbs;
  const years = Math.max(0, Math.floor((abs - last) / 12));
  let sev = rec.severity;
  for (let y = 0; y < Math.min(years, 5); y++) {
    const r = seeded('npcskin', npc.id, kind, yearAt(last) + y + 1).next();
    const settle = rec.npcTreated ? 0.6 : kind === 'acne' && npc.age >= 25 ? 0.35 : 0.2;
    if (r < settle) sev = Math.max(0, sev - 1);
    else if (r > (rec.npcTreated ? 0.92 : 0.75)) sev = Math.min(3, sev + 1);
  }
  if (sev !== rec.severity) {
    event(rec, abs, sev < rec.severity ? 'improved' : 'worse', sev < rec.severity ? 'Better than at the last visit.' : 'Worse than at the last visit.');
    npcSeverity(rec, sev, abs);
  }
  if (kind === 'acne') { rec.marks.pih = Math.max(0, rec.marks.pih - 0.3 * years); rec.marks.pie = Math.max(0, rec.marks.pie - 0.4 * years); }
  return rec;
}

/** How a patient's skin is now, in words, for the case notes ('' if there is no record). */
export function patientSkinWords(npc, kind) {
  const rec = npc?.health?.skin?.conds.find((c) => c.kind === kind);
  if (!rec) return '';
  return rec.severity ? SKIN_CONDITIONS[kind].severities[rec.severity].toLowerCase() : kind === 'rosacea' ? 'calm at the moment' : 'clear at the moment';
}
