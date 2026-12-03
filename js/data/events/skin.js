// Skin scenes. Every one is queued by engine/health/skin.js only when it is true of the life (breakouts that have
// actually begun, acne that has really been persistent, a treatment that has really started to help): nothing here is
// drawn by chance. No scene calls anyone unattractive, and none takes anything from charm, popularity or romance: how
// someone feels about their skin is theirs. Undiagnosed symptoms are never given a name.
import { any } from './helpers.js';

const k = (value) => ({ type: 'skin', value });
const scene = (id, ages, text, choices, o = {}) => ({ id, category: 'health', ageRange: ages, queuedOnly: true, text, ...o,
  choices: choices.map(([label, value, line, tone = 'neutral']) => ({ label, outcomes: [any(line, tone, k(value))] })) });

/** @type {import('../../types.js').GameEvent[]} */
export default [
  scene('skin_first_breakouts', [9, 22], 'A Few New Breakouts. You have started noticing small pimples appearing on your forehead and cheeks. It seems your skin is changing as you get older.', [
    ['Learn about skincare', 'skincare', 'You read up, and keep it simple: gentle, not harsh, and patience.'],
    ['Talk to a parent or trusted adult', 'talk', 'They have been there too. It helps to hear it.', 'good'],
    ['Ask a healthcare professional', 'consult:primary', 'You get an appointment.'],
    ['Leave it for now', 'note', 'You decide not to worry about it. Plenty of people have a few spots.'],
  ]),
  scene('skin_adult_breakouts', [20, 70], 'Breakouts Again. Spots along your jaw and chin, the kind you thought you had left behind. Plenty of adults get them.', [
    ['Find a simple skincare routine', 'skincare', 'Something gentle you can keep up without thinking about it.'],
    ['Ask a healthcare professional', 'consult:primary', 'You book a visit.'],
    ['Leave it for now', 'note', 'You let it be for the moment.'],
  ]),
  scene('skin_persistent', [12, 70], 'Your Acne Has Been Persistent. You have been dealing with breakouts for a while. Some have become more inflamed, and you might want to talk about treatment.', [
    ['Book a healthcare visit', 'consult:primary', 'You book a visit.'],
    ['See a dermatologist', 'consult:derm', 'You book a dermatology appointment.'],
    ['Review your current care', 'review', 'You go back to talk it over.'],
    ['Keep an eye on it', 'note', 'You will see how it goes. My Health has the options whenever you want them.'],
  ]),
  scene('skin_flushing', [25, 90], 'Your Skin Has Been Flushing More Often. You have noticed recurring redness around your cheeks and nose. A healthcare professional could help work out what is causing it.', [
    ['Book a healthcare visit', 'consult:primary', 'You book a visit.'],
    ['See a dermatologist', 'consult:derm', 'You book a dermatology appointment.'],
    ['Notice what sets it off', 'note', 'Heat, sun, a hot drink, a hard week: you start to notice the pattern.'],
  ]),
  scene('skin_improving', [10, 90], 'Starting to Help. It has been a few months, and {treatment} is clearly making a difference. Small thing, but it is nice.', [
    ['Keep going', 'easy', 'You keep it up. It has become part of the routine.', 'good'],
  ]),
  scene('skin_review', [10, 90], 'Not Much Change. A few months on {treatment}, your skin is not much different. Treatments do not work the same for everyone, and there are other options.', [
    ['Book a follow-up', 'review', 'You go back to talk it over.'],
    ['See a dermatologist', 'consult:derm', 'You book a dermatology appointment.'],
    ['Give it a little longer', 'note', 'You give it more time.'],
  ]),
  scene('skin_recurrence', [12, 70], 'Back Again. After a quiet stretch, the breakouts have come back. It happens, and it is not something you did.', [
    ['Go back to what helped', 'skincare', 'You pick the routine up again.'],
    ['Ask a healthcare professional', 'consult:primary', 'You book a visit.'],
    ['Leave it for now', 'note', 'You let it be for the moment.'],
  ]),
  scene('skin_photo', [12, 18], 'Picture Day. School photos are tomorrow, and there is a spot right where everyone will see it.', [
    ['Smile anyway', 'easy', 'The photographer says "big smile", and you give one. It is a good picture.', 'good'],
    ['Talk to a friend about it', 'talk', 'Your friend points out their own. You both laugh about it.', 'good'],
    ['Feel self-conscious, and that is all right', 'note', 'You feel awkward about it for a day. Then it is just a photo.'],
  ]),
];
