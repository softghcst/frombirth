// Hormones: puberty's stages, and polycystic ovary syndrome (PCOS). Numbers are game tuning, set so many lives land
// roughly where published figures do; they are not anyone's real risk. Nothing here gives a dose or a procedure.

/**
 * Puberty, in plain stages, counted in years from when it begins for this person (engine/health/hormones.js
 * pubertyAge). `about` is what is going on, in words a young person would use, never graphic.
 */
export const PUBERTY_STAGES = [
  { id: 'before', from: -99, label: 'Not started yet', about: 'Puberty has not begun. It starts at a different age for everyone.' },
  { id: 'early', from: 0, label: 'Early puberty', about: 'The first changes: a growth spurt starting, new hair, oilier skin and sweat.' },
  { id: 'mid', from: 2, label: 'Puberty well under way', about: 'Growing fast. {change} Skin is at its oiliest, so breakouts are common.' },
  { id: 'late', from: 4, label: 'Late puberty', about: 'Growth slows down, and the body settles into its adult shape.' },
  { id: 'grown', from: 6, label: 'Grown', about: 'Puberty is finished.' },
];
/** The change in the middle of puberty, by the body someone was born with. */
export const PUBERTY_CHANGE = { female: 'Periods usually start around now, often irregular at first.', male: 'The voice breaks and deepens.' };

/**
 * PCOS: common (about 1 in 10 of those born female, by the widest criteria), often found years after it begins, and
 * different in every person. A diagnosis needs two of three things (the Rotterdam criteria, from 2003; before then,
 * clinicians went by the history and the tests of their day): irregular or absent ovulation, signs of higher androgens
 * (acne, extra facial or body hair, or a blood test), and many small follicles on an ultrasound. Acne alone is not
 * PCOS, and PCOS does not always bring acne.
 */
export const PCOS = {
  share: 0.09,
  // The names it has had. Before 1935 there is none: irregular periods are just irregular periods.
  named: [[1935, 'Stein–Leventhal syndrome'], [1980, 'polycystic ovary syndrome (PCOS)']],
  testsFrom: 1935,
  ultrasoundFrom: 1975,
  // Each feature, decided once for someone who has it.
  features: { irregular: 0.8, skin: 0.45, hair: 0.6, ovaries: 0.75 },
  // How often a clinician who hears about irregular periods (or new hair growth) looks further.
  asks: { gp: 0.6, dermatologist: 0.7, obgyn: 0.9, nurse_practitioner: 0.6, midwife: 0.6 },
  // Blood tests (and an ultrasound once there is one): a base price, as elsewhere in the Health Engine.
  tests: 140,
  // Acne a little more active while PCOS is (and not on a combined pill, which is counted on its own).
  acne: 1.35,
};
