// Hormones (Health Engine): where someone is in puberty, and polycystic ovary syndrome (PCOS), kept in their own
// health record as health.hormones:
//
//   health.hormones = { v, pcos: { onsetAge, features: { irregular, skin, hair, ovaries }, dx, checked: [abs], told } | null }
//
// Puberty is worked out from the person (it begins at an age fixed for their life), so it needs nothing saved. PCOS
// is decided once, from the person's own id (never the game's dice), so every turn length gives the same life. It is
// found only the way it is found in life: someone mentions irregular periods or new hair growth, a clinician thinks
// to look further, and tests show enough of it. Acne on its own never leads there, and nothing here treats acne as
// proof of anything. The combined pill, often used for PCOS, is the same pill as in Reproductive health: counted,
// never duplicated (engine/health/skin.js counts its help for acne). No doses, no procedures; a game, not advice.
import { store, player, log } from '../../state.js';
import { PUBERTY_STAGES, PUBERTY_CHANGE, PCOS } from '../../data/health/hormones.js';
import { seeded, charge, priceOf } from './util.js';
import { canPayCare } from './visits.js';
import { facilitiesHere, clinicianAt, clinicianName, book as bookAppt, attendNow, facilityDef } from './care.js';
import { storyBeat } from '../storyDirector.js';

const absNow = () => store.state.year * 12 + (store.state.month ?? 0);
export const bornFemale = (p) => (p.flags?.bornAs ?? p.gender) === 'female';
const nameAt = (year) => { let n = null; for (const [y, w] of PCOS.named) if (year >= y) n = w; return n; };

// ---------- Puberty ----------

/** When this person's puberty begins (fixed for the life): a little earlier in those born female. */
export const pubertyAge = (p) => 10 + seeded('puberty', p.id).int(0, 3) + (bornFemale(p) ? 0 : 1);

/** Where they are in puberty at an age: { id, label, about }. */
export function pubertyStage(p = player(), age = p.age) {
  const d = age - pubertyAge(p);
  let st = PUBERTY_STAGES[0];
  for (const s of PUBERTY_STAGES) if (d >= s.from) st = s;
  return { id: st.id, label: st.label, about: st.about.replace('{change}', PUBERTY_CHANGE[bornFemale(p) ? 'female' : 'male']) };
}

// ---------- PCOS ----------

/** The hormones record, made on first use. */
export function hormonesOf(p = player()) {
  const h = p.health;
  if (!h.hormones) h.hormones = { v: 1, pcos: decide(p) };
  return h.hormones;
}

/** Whether this person has PCOS, and how it shows: decided once, from who they are. */
function decide(p) {
  if (!bornFemale(p)) return null;
  const r = seeded('pcos', p.id);
  if (!r.chance(PCOS.share)) return null;
  const f = PCOS.features;
  const features = { irregular: r.chance(f.irregular), skin: r.chance(f.skin), hair: r.chance(f.hair), ovaries: r.chance(f.ovaries) };
  // It is PCOS: at least two of the three criteria hold (ovulation, androgens, ovaries).
  const met = () => [features.irregular, features.skin || features.hair, features.ovaries].filter(Boolean).length;
  if (met() < 2) features.irregular = true;
  if (met() < 2) features.ovaries = true;
  return { onsetAge: pubertyAge(p) + 2 + r.int(0, 6), features, dx: null, checked: [], told: {} };
}

/** PCOS, once it has begun (null otherwise, and for anyone without it). */
export function pcosNow(p = player(), age = p.age) {
  const x = hormonesOf(p).pcos;
  return x && age >= x.onsetAge ? x : null;
}

/** How much more active acne tends to be (1: no difference). Only PCOS that shows in the skin, once it has begun. */
export const acneFactor = (p, age = p.age) => (pcosNow(p, age)?.features.skin ? PCOS.acne : 1);

/** Irregular cycles from PCOS, now. */
export const cyclesIrregular = (p = player()) => !!pcosNow(p)?.features.irregular;

/** What the person would bring up when asked about their periods and hair (none of it is acne). */
const signs = (x) => (x ? [x.features.irregular && 'irregular periods', x.features.hair && 'new hair growth on the face or body'].filter(Boolean) : []);

/**
 * At a visit, a clinician asks about periods. Called from skin and reproductive-health visits. For someone without
 * PCOS, or before it begins, nothing points further, and acne stays acne. With it, and something to tell, the
 * clinician may look further: tests, paid once, and a diagnosis only if enough of the criteria show.
 * @returns {string} a line for the visit, or ''
 */
export function askAboutCycles(p, { profession, npc, apptId } = {}) {
  if (!bornFemale(p) || p.age < 14 || !npc) return '';
  const x = pcosNow(p);
  const who = clinicianName(npc);
  if (!x) return '';
  if (x.dx) return `${who} knows about the ${x.dx.name.replace(/ \(PCOS\)/, '')} and takes it into account.`;
  const told = signs(x);
  if (!told.length) return '';
  const abs = absNow();
  const r = seeded('pcos-ask', p.id, abs);
  if (!r.chance(PCOS.asks[profession] ?? 0.5)) return `You mention ${told.join(' and ')}. ${who} notes it.`;
  const year = store.state.year;
  const name = nameAt(year);
  if (!name || year < PCOS.testsFrom) {
    x.checked.push(abs);
    return `You mention ${told.join(' and ')}. ${who} notes it down; there is nothing more to test for, in these times.`;
  }
  const scan = year >= PCOS.ultrasoundFrom;
  charge(`hormones:tests:${abs}`, PCOS.tests, { what: scan ? 'Hormone blood tests and an ultrasound' : 'Hormone blood tests', apptId });
  x.checked.push(abs);
  if (x.checked.length > 12) x.checked.shift();
  const criteria = [x.features.irregular, x.features.skin || x.features.hair, scan && x.features.ovaries].filter(Boolean).length;
  if (criteria >= 2) {
    x.dx = { abs, name, providerId: npc.id, profession };
    log(`Diagnosed with ${name}.`, 'system', 'neutral');
    return `You mention ${told.join(' and ')}. ${who} orders ${scan ? 'blood tests and an ultrasound' : 'blood tests'}. The results show ${name}: common, different for everyone, and something many people manage well. Options are in My Health → Reproductive health.`;
  }
  return `You mention ${told.join(' and ')}. ${who} orders tests. They do not show enough to say: worth checking again if things change.`;
}

/** A visit about periods with a family doctor (or a women's health practice), from a scene or the Reproductive health page. */
export function cycleVisit(p = player()) {
  const f = facilitiesHere(p).find((x) => facilityDef(x)?.id === 'womens') ?? facilitiesHere(p).find((x) => facilityDef(x)?.id === 'primary');
  if (!f) return { ok: false, text: 'There is nowhere nearby to go for this yet.', tone: 'neutral' };
  const profession = facilityDef(f).id === 'womens' ? 'obgyn' : 'gp';
  const base = 110;
  if (!canPayCare(priceOf(base, f.fee ?? 1), p)) return { ok: false, text: 'You cannot afford the visit right now.', tone: 'neutral' };
  const npc = clinicianAt(f, profession);
  if (!npc) return { ok: false, text: 'Nobody there can see you at the moment.', tone: 'neutral' };
  const a = bookAppt('repro', { facilityId: f.id, providerId: npc.id, wait: 0, note: 'Periods' }, p);
  a.base = base; a.what = `Visit about periods with ${clinicianName(npc)}`; a.fee = f.fee ?? 1;
  attendNow(a, p);
  const line = askAboutCycles(p, { profession, npc, apptId: a.id })
    || `${clinicianName(npc)} asks about your periods and your health. Cycles vary a lot, especially in the first years; nothing needs doing now.`;
  log(line, 'system', 'neutral');
  return { ok: true, text: line, tone: 'neutral' };
}

/** At the close of the year: a scene, once, when irregular periods from PCOS have begun and nobody has named it. */
export function closeYear(p = player()) {
  if (!p?.alive || !p.health) return;
  const x = pcosNow(p);
  if (x && !x.dx && x.features.irregular && !x.told.irregular && !p.flags?.pregnancy) {
    if (storyBeat('hormones_irregular', {}, { source: 'health', weight: 1 })) x.told.irregular = true;
  }
}

/** The `hormones` effect of the scene (data/events/hormones.js). */
export function sceneChoice(value, p = player()) {
  if (value === 'visit') return cycleVisit(p).text;
  return '';
}

/** What a viewer may see: the person only. */
export const visibleTo = (viewerId, p = player()) => (viewerId === p.id ? hormonesOf(p) : null);
