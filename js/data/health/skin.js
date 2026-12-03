// Skin health: acne and rosacea, the marks and scars acne can leave, and the care there is for them. The Health
// Engine keeps each person's skin in their own health record (health.skin, engine/health/skin.js); this file only
// describes kinds of thing, never a person.
//
// Numbers are game tuning, not clinical data, set so that many simulated lives land roughly where published figures
// do: most teenagers have some acne, a minority moderate and a few severe; it usually settles in the twenties but
// carries on, or starts, in a fair share of adults (more often women); rosacea begins in adulthood in a small share
// of people. Treatments are described at a high level, never with doses or instructions. A game, not medical advice.
//
// Sources consulted for the shape of things (not for any number a real person should rely on):
//   AAD guidelines of care for the management of acne vulgaris (2024); NICE NG198 Acne vulgaris (2021);
//   AAD/National Rosacea Society classification and management of rosacea (2019, 2020);
//   US FDA iPLEDGE program for isotretinoin; NHS: Acne, Rosacea.

/** The two skin conditions. `named`: what clinicians called it, from when (as in data/health/conditions.js). */
export const SKIN_CONDITIONS = {
  acne: {
    id: 'acne', name: 'Acne vulgaris', short: 'acne',
    named: [[1800, 'acne'], [1900, 'acne vulgaris']],
    severities: ['Clear', 'Mild acne', 'Moderate acne', 'Severe acne'],
  },
  rosacea: {
    id: 'rosacea', name: 'Rosacea', short: 'rosacea',
    // Long called "acne rosacea", though it is a different condition from acne.
    named: [[1800, 'acne rosacea'], [1960, 'rosacea']],
    severities: ['Calm', 'Mild rosacea', 'Moderate rosacea', 'Marked rosacea'],
  },
};

/** What a person notices before anyone has named it (an undiagnosed condition is never named in the game). */
export const SKIN_UNNAMED = { acne: 'Breakouts', rosacea: 'Flushing and redness' };

/** Activity (0–100) to a severity step: 0 clear or calm, 1 mild, 2 moderate, 3 severe. */
export const SEVERITY_AT = [15, 40, 70];

/**
 * How active acne tends to be at each age, for someone of average predisposition (0–100). Puberty brings it on; it
 * usually eases through the twenties, but does not stop at any particular birthday.
 */
export const ACNE_AGE = [[10, 10], [12, 22], [14, 31], [16, 34], [18, 29], [20, 21], [23, 14], [26, 10.5], [30, 8.5], [40, 7], [50, 4], [60, 1]];

/** Onset, per month. Puberty acne inside the teenage window; adult-onset acne later, more often in women. */
export const ONSET = {
  teen: { ages: [10, 22], monthly: 0.011 },
  adult: { ages: [23, 45], monthly: { female: 0.0009, male: 0.0004 } },
  rosacea: { ages: [28, 65], monthly: 0.00012 },
};

/**
 * Treatments. for: which condition; fits: the severities it is meant for (it helps much less outside them);
 * otc: bought off the shelf; by: who can start it ('self' for anyone); from: the year it is in use;
 * onset: months before it starts to help; effect: how much it can help at best (it is combined, never added);
 * course: months it runs before it ends (null: ongoing); cost: per month (base amount), visit: per monitoring visit;
 * effects: the common side effects, with how often each comes; notPregnant: not used in pregnancy.
 */
export const SKIN_TREATMENTS = [
  { id: 'gentle_care', for: 'acne', name: 'A gentle skincare routine', otc: true, by: ['self'], from: 1800, fits: [1], onset: 2, effect: 0.12, cost: 6,
    about: 'Mild cleanser, non-greasy moisturizer, no scrubbing. Helps a little with mild breakouts; it is not a cure, and harder scrubbing makes skin worse, not cleaner.', effects: [] },
  { id: 'sulfur', for: 'acne', name: 'A sulfur or resorcinol preparation', otc: true, by: ['self'], from: 1880, until: 2005, fits: [1], onset: 2, effect: 0.18, cost: 5,
    about: 'An old remedy for mild acne. It helps some people a little.', effects: [['dryness', 0.2]] },
  { id: 'bpo', for: 'acne', name: 'Benzoyl peroxide', otc: true, by: ['self', 'gp', 'dermatologist'], from: 1960, fits: [1, 2], onset: 2, effect: 0.35, cost: 9,
    about: 'A wash or gel available without a prescription in most places. Works on mild to moderate acne over weeks, not days. Can dry the skin and bleach towels.', effects: [['dryness', 0.25]] },
  { id: 'topical_retinoid', for: 'acne', name: 'A prescription topical retinoid', by: ['gp', 'dermatologist'], from: 1971, fits: [1, 2], onset: 3, effect: 0.42, cost: 30, notPregnant: true,
    about: 'A prescription cream or gel that keeps pores from blocking. Takes two to three months to show; skin is often a little irritated at first.', effects: [['irritation', 0.3]] },
  { id: 'topical_combo', for: 'acne', name: 'A prescription combination gel', by: ['gp', 'dermatologist'], from: 2000, fits: [1, 2], onset: 3, effect: 0.5, cost: 45, notPregnant: true,
    about: 'Two treatments in one prescription gel, the usual first choice for mild to moderate acne in current guidelines.', effects: [['irritation', 0.25]] },
  { id: 'oral_antibiotic', for: 'acne', name: 'A course of oral antibiotics, with a topical', by: ['gp', 'dermatologist'], from: 1955, fits: [2, 3], onset: 2, effect: 0.52, course: 4, cost: 25, oral: true, notPregnant: true,
    about: 'For moderate to severe inflamed acne. Courses are kept short, with a topical treatment alongside, to limit antibiotic resistance.', effects: [['stomach upset', 0.12], ['sun sensitivity', 0.08]] },
  { id: 'isotretinoin', for: 'acne', name: 'Isotretinoin (specialist-managed)', by: ['dermatologist'], from: 1982, fits: [3], scarring: true, resistant: true, onset: 2, effect: 0.88, course: 6, cost: 90, visit: 120, oral: true, notPregnant: true, program: true,
    about: 'For severe acne, acne that is scarring, or acne that has not responded to other treatment. Prescribed and monitored by a dermatologist, with regular checks. It must never be taken in pregnancy: anyone who could become pregnant takes part in a pregnancy prevention program, with reliable contraception and regular tests.', effects: [['very dry lips and skin', 0.9], ['low mood (reported to the dermatologist at once)', 0.04]] },
  { id: 'hormonal', for: 'acne', name: 'Hormonal treatment (the combined pill)', by: ['gp', 'dermatologist'], from: 1960, fits: [1, 2, 3], onset: 3, effect: 0.38, hormonal: true,
    about: 'For some people who can become pregnant, a combined pill can help acne. It is a contraceptive method with its own eligibility, so it is started and kept in My Health → Reproductive health, not here.', effects: [] },
  { id: 'rosacea_care', for: 'rosacea', name: 'Gentle skincare and sun protection', otc: true, by: ['self'], from: 1800, fits: [1, 2, 3], onset: 1, effect: 0.15, cost: 7,
    about: 'Mild products, sun protection, and noticing what sets off your own flushing. It does not cure rosacea; it helps it stay calmer.', effects: [] },
  { id: 'rosacea_topical', for: 'rosacea', name: 'A prescription rosacea cream or gel', by: ['gp', 'dermatologist'], from: 1988, fits: [1, 2, 3], onset: 2, effect: 0.42, cost: 35,
    about: 'A prescription treatment for the bumps and redness of rosacea. Takes weeks; flares can still happen.', effects: [['stinging', 0.15]] },
  { id: 'rosacea_oral', for: 'rosacea', name: 'A low-strength oral anti-inflammatory', by: ['gp', 'dermatologist'], from: 2006, fits: [2, 3], onset: 2, effect: 0.45, course: 4, cost: 40, oral: true, notPregnant: true,
    about: 'For more inflamed rosacea, as a course alongside a topical treatment.', effects: [['stomach upset', 0.1]] },
  { id: 'vessel_light', for: 'rosacea', name: 'Light treatment for visible vessels', by: ['dermatologist'], from: 1990, fits: [1, 2, 3], vessels: true, onset: 0, effect: 0, sessions: 3, cost: 0, visit: 350,
    about: 'A specialist treatment that fades small visible blood vessels. It does not stop flushing or flares.', effects: [['temporary redness', 0.6]] },
  { id: 'scar_care', for: 'scars', name: 'Treatment for acne scars', by: ['dermatologist'], from: 1995, scarTreatment: true, onset: 0, effect: 0, sessions: 3, cost: 0, visit: 400,
    about: 'Specialist treatments that can soften acne scars. They improve how scars look; they rarely remove them. Usually offered once acne itself is under control.', effects: [['temporary redness', 0.5]] },
];
export const SKIN_TREATMENT_BY_ID = Object.fromEntries(SKIN_TREATMENTS.map((t) => [t.id, t]));

/**
 * Where a treatment is not available, or only in a narrower way. Isotretinoin has never been approved in Japan, and in
 * the UK it is prescribed only by hospital dermatologists; elsewhere the game follows the general picture.
 */
export const SKIN_COUNTRY_RULES = {
  jp: { unavailable: ['isotretinoin'] },
  uk: { note: { isotretinoin: 'In the UK it is prescribed by a consultant dermatologist.' } },
};

/** The visits: a primary care visit, a dermatology consultation, and a follow-up. Base amounts, priced by country and cover. */
export const SKIN_VISITS = { primary: 90, derm: 190, review: 70 };

/** Dermatology as a specialty: a clinic in every city from this year (before it, a family doctor sees skin). */
export const DERM_CLINIC_FROM = 1900;
