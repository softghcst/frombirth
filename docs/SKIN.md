# Skin health and dermatology

Acne, rosacea, the marks and scars acne can leave, and the care for them. Part of the Health Engine: everything about a
person's skin is in their own health record, as `health.skin`. It is not a second record. Its visits are real
appointments in `health.appointments`, and its bills go through the same `charge()` and insurance claims as all other
care. The avatar shows what the record says.

A game, not medical advice. Numbers are tuning, set so that many lives land roughly where published figures do. They
are not risks for a real person, and no clinician has reviewed them.

## Files

| File | What it holds |
|---|---|
| `js/data/health/skin.js` | The two conditions, the age curve, onset rates, treatments (era, country, prescriber, pregnancy rules), visit prices |
| `js/engine/health/skin.js` | The record, the month-by-month course, care (visits, eligibility, starting and stopping), scenes, the dermatologist adapter |
| `js/engine/health/skinLook.js` | What a portrait shows, read from the record (no imports, nothing random) |
| `js/avatar/skinOverlay.js` | Draws it: spots, marks, scars, rosacea, in skin-tone-aware colors |
| `js/ui/health/skin.js` | My Health → Body & Mind → Skin & Dermatology |
| `js/data/events/skin.js` | The skin scenes (queued only when true) |
| `js/data/health/hormones.js`, `js/engine/health/hormones.js` | Puberty's stages, and PCOS (see Hormones below) |
| `tests/skin.mjs`, `tests/skin-ui.mjs`, `tests/skin-extras.mjs`, `tests/hormones.mjs` | The checks, including the vertical slice and the 3/6/12-month equivalence |

## The model

- **Conditions.** There is one acne record and one rosacea record per person, ever. A flare, a recurrence, or acne
  that comes back in adulthood is a change in that record: never a new condition, diagnosis or picture.
- **Activity and severity.** Activity runs from 0 to 100 and maps to clear, mild, moderate or severe. Each month,
  activity drifts toward how active acne tends to be at that age (`ACNE_AGE`). That level is scaled by the person's
  predisposition and lowered by treatment. Predisposition is part their own and part their family's, shared through
  their parents.
- **Onset.**
  - Puberty acne starts in the puberty window, and puberty starts at a different age for each person.
  - Adult-onset acne comes from 23 to 45, more often in women.
  - Rosacea comes from 28 to 65.
  - Nothing is decided by birthdays: acne does not stop at 18.
- **Course.**
  - Flares last a month or two.
  - Nine clear months make acne "quiet". Three quiet years make it "resolved", and it can still come back.
  - Rosacea is never resolved. A calm stretch is "controlled", and a flare makes it active again.
- **Marks and scars.**
  - Post-inflammatory marks build up while spots are inflamed and fade once they settle. Marks are brown on deeper
    skin and pink-red on lighter skin.
  - Scars come mostly from long, untreated, severe acne, and they stay. Specialist treatment can soften them.
- **Time.** Months are processed one at a time, in order, on the World Clock: between turns, and at the close of the
  year. Each month's luck is keyed to the person and the month, never the game's dice. So 3-, 6- and 12-month turns
  give the same onset, flares, history, face and bills.

## Care

- **Who.** A family doctor or a dermatologist sees skin. Dermatology clinics exist from 1900; before that, a family
  doctor sees skin. Each visit is a booked and attended appointment, paid once.
- **Naming.** Until a clinician names a condition, it is shown as "Breakouts" or "Flushing and redness". The name is
  the one in use that year: rosacea was "acne rosacea" before 1960.
- **Treatments.** Each one is available only from its year and only where it is allowed (`SKIN_COUNTRY_RULES`).
  - Over-the-counter options need no visit.
  - Prescriptions need a recent visit with a clinician who can prescribe them.
  - Isotretinoin needs all of the following:
    - a dermatologist;
    - severe acne, scarring, or a course that did not work;
    - for anyone who could become pregnant, a reliable contraceptive in place (the pregnancy prevention program);
    - monthly monitoring visits.

    It is not available in Japan.
  - The hormonal option is the combined pill, kept in Reproductive health. It is counted, not duplicated.
  - Nothing used in pregnancy carries on into one.
- **Response.**
  - Treatments ramp up over their first months.
  - After three months, a response is recorded: working well, helping a little, or not much change. It depends on how
    well the treatment suits this person (fit), how consistently it is used (adherence), and whether it is meant for
    acne this active. Luck does not decide it.
  - A side effect, if any, shows in the first month or two.
  - Courses end by themselves.
- **Money.** Every month of a prescription or product, every monitoring visit and every session has its own
  reference, and is paid once. A child living at home has it paid by their parents.

## Avatar

- **Layer.** The overlay is drawn in the template face's coordinates and fitted to each head with the same transform
  as make-up. It is clipped to that head's skin: above the head, below make-up, freckles and every feature.
- **Placement.** Spots keep clear of the eyes, brows, nose and lips. Teenage acne sits on the forehead, cheeks and
  chin; adult acne along the jaw and chin. Rosacea is central: cheeks beside the nose, between the brows, the chin.
- **Stability.** The pattern comes from the record (its id, its episode, and the month its severity last changed). It
  changes only when the condition does. Opening a screen changes nothing.
- **Color.** Colors are worked out from the person's own skin tone. Inflammation on deep skin is darker and browner,
  not bright red. Nothing reaches the eyes or brows: a spot (halo included) that would is moved just clear of them,
  and the band follows each person's eye height and size. On deep skin each spot is drawn a little larger, with a dark halo and a stronger highlight on the
  dome, because it is the darkness and the raised shine that show, not redness.
- **Rosacea.** A soft, uneven flush, not a shape: a chain of overlapping blotches from beside the nose out over the
  cheeks (and the nose, and in a flare the chin and between the brows), blurred with a filter of the portrait's own,
  with finer mottling, bumps and fine vessels over it. Each person's outline is their own.
- **Texture.** The appearance editor (Face) has Skin texture: smooth, visible pores, or natural texture. It is
  appearance only: its own layer (`pw-texture`), neutral in color, never a spot or redness, shown from 13. Older
  saves are smooth; new people get a variety; children take after a parent.
- **Health, not appearance.** Pores, texture and freckles are appearance. A condition cannot be removed in the editor,
  and changing someone's look does not change their record.

## What is deliberately not here

- No penalty to charm, looks, popularity, romance or work, from acne or rosacea.
- No blaming hygiene.
- No daily routine to click through.
- No doses or instructions.
- No graphic procedures.
- No acne invented for older saves. An older save's "stubborn acne" ailment is carried over once, as mild acne, with
  no history made up. The old yearly acne roll, and its charm penalty, are gone.

## Dermatologist career

Medicine has acne and rosacea cases (`derm_acne`, `derm_rosacea`). After a case, the patient's own `health.skin` takes
what the visit found and did, so their portrait shows it. They stay the same patient with one record. A missed
diagnosis is not recorded as a diagnosis. The doctor sees the case, not the patient's other records or bills.

Patients come back on their own. When a year closes, an acne or rosacea patient whose skin still needs care books a
review (`derm_acne_review`, `derm_rosacea_review`) for the next year, whether or not the physician arranged one. It is
the same person with the same single record and portrait. Between visits their skin moves on by their own luck, keyed
to them and the year: treated skin usually settles, untreated skin goes its own way. The case text says how their
skin is now (`{skin}`). After three reviews, their family doctor carries on; someone whose skin has cleared does not
come back.

## Hormones

- **Puberty.** It begins at an age fixed for each person (10–13 if born female, a year later if born male), and runs
  through plain stages: early, well under way, late, grown. Reproductive health shows the stage. Puberty acne starts
  from the same age.
- **PCOS.** About 1 in 10 of those born female, decided once from the person (never the game's dice), beginning in the
  late teens or early twenties. Each case meets two of the three criteria: irregular periods, signs of higher androgens
  (acne-prone skin or extra hair growth), and the ovaries on an ultrasound.
  - Irregular periods show in Menstrual health, and a scene (once) suggests mentioning them.
  - It is found the way it is in life: someone mentions irregular periods or hair growth at a visit (about periods,
    birth control, or adult acne), a clinician thinks to look further, and tests (paid once) show enough. Acne on its
    own never leads there, and PCOS does not always bring acne.
  - Names: none before 1935, "Stein–Leventhal syndrome" until 1980, then "polycystic ovary syndrome (PCOS)". The
    ultrasound counts from 1975.
  - PCOS that shows in the skin makes acne somewhat more active. The combined pill is the same pill as in birth
    control, counted once: while it is in use, that extra is gone and the pill's help for acne counts as before.
  - A diagnosis shows in Reproductive health → Hormones. No doses.
