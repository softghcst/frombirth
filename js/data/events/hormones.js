// Hormone scenes: queued by engine/health/hormones.js only when true of the life (irregular periods that have
// actually begun). Nothing is named until a clinician names it.
import { any } from './helpers.js';

const k = (value) => ({ type: 'hormones', value });

/** @type {import('../../types.js').GameEvent[]} */
export default [
  { id: 'hormones_irregular', category: 'health', ageRange: [13, 50], queuedOnly: true,
    text: 'Periods at Odd Times. For a while now your periods have come months apart, or not when you expect them. It is probably nothing to worry about, but it is worth knowing.',
    choices: [
      { label: 'Mention it to a doctor', outcomes: [any('You book a visit.', 'neutral', k('visit'))] },
      { label: 'Keep track for now', outcomes: [any('You start noting the dates. If it keeps up, you will bring it up.', 'neutral', k('note'))] },
    ] },
];
