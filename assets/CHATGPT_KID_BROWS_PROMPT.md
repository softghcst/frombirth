# Kid eyebrows: template and prompt

For children aged 7 to 13, who all have the same head in the game: `assets/heads/kid.svg`. Kid brows are drawn on the
kid face, in the same frame as the kid eyes and hair, and placed exactly as drawn, so every pair sits in the same place.

**Template images** (1254 x 1254, the same size and framing as the kid eyes and hair):

- `assets/clothes_templates/kid_brows_template.png`: the bald kid head with eyes, nose and mouth but no eyebrows, on a
  transparent background. Upload this one to the image generator.
- `assets/clothes_templates/kid_brows_guide.png`: the same, with the brow boxes marked. For you to check the result
  against; don't upload this one.

**Measurements** on the 1254 template (x from the left, y from the top):

| | where |
|---|---|
| each brow | x 420 to 590 and x 664 to 834, y 630 to 690 |
| brow centres | x 505 and x 749 (just inside the eye centres, 507 and 747) |
| most room a brow may take | x 410 to 600 and x 654 to 844, from y 605 down to y 690 |
| gap between the brows | x 600 to 654 stays empty |
| eyes start | y 720 (keep y 690 to 720 clear skin) |
| hair fringes end | y 590 (so a brow never hides under bangs) |

**Color.** Draw each pair in one dark brown (#4a250d): the game recolors brows to each kid's own brow color, keeping
any shading.

## Prompt

Upload `kid_brows_template.png` with this, and replace `[DESCRIBE THE EYEBROWS]`:

````text
This image is a cartoon child's face with no eyebrows, on a transparent background, from a 2D life-simulation game.
The child is about 7 to 13 years old. Draw ONE pair of eyebrows for this child: [DESCRIBE THE EYEBROWS].

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white
  background or a gray and white checkerboard; everything that is not eyebrow must be fully transparent. Draw the
  brows in exactly this spot, so they line up when laid on top of my image. Do not move, scale or recenter them.
- The left brow spans x = 420 to 590 and the right brow x = 664 to 834, both between y = 630 and y = 690, centered
  over the eyes (the brow centers are at x = 505 and x = 749).
- MOST IMPORTANT: every part of each brow is ABOVE y = 690. The eyes start at y = 720; keep a clear strip of skin
  between the brows and the eyes. No brow part goes above y = 605, left of x = 410, right of x = 844, or into the gap
  between the brows (x = 600 to 654).
- The two brows are SYMMETRICAL: exact mirror images of each other, at the same height.

STYLE:
- Draw ONLY the two eyebrows. No eyes, face, skin, hair or anything else; leave all of that transparent.
- Each brow is ONE solid dark brown (#4a250d) shape, with soft tapered ends. No outline in another color, no
  gradients, no texture, no individual hair strokes unless asked for, no background, no shadow.
- Clean, crisp vector shapes, matching the cute rounded cartoon style of the face: a child's brows, soft and
  friendly, never angry.
````

If it draws the brows too low (touching the eyes) or too big, reply in the same chat: "move the eyebrows up so their
bottom edge is at y = 690, and keep each one inside x = 420 to 590 and 664 to 834."

Send the PNG it makes and say which design it is. It is traced into the game's format (named `brows_kid_girl_NN_...`
or `brows_kid_boy_NN_...`) and placed exactly as drawn.

## Girls (6)

1. **Soft arch:** medium thickness (about 20 px at the thickest), a gentle, rounded arch peaking two-thirds of the
   way out, tapering to a fine tail.
2. **Straight soft:** a nearly straight brow with only a slight lift at the outer third, medium-thin, rounded inner
   end, tapered tail.
3. **High round arch:** thin to medium, a smooth, rounded arch (a gentle half-moon), the peak in the middle of the
   brow. Sweet and open.
4. **Full natural:** fuller (about 26 px), soft and slightly fluffy at the inner end (a few short upward hair strokes
   at the inner end only), a soft arch, tapered tail.
5. **Thin delicate:** thin (about 12 px), a soft arch, fine tapered ends.
6. **Soft angled:** medium thickness, rising in a straight line from the inner end to a soft (rounded, not sharp)
   peak at the outer third, then gently down to the tail.

## Boys (6)

1. **Straight thick:** thick (about 28 px), almost straight and level, a rounded inner end, a short blunt taper at
   the tail.
2. **Soft straight:** medium thickness (about 22 px), nearly straight with a very slight downward curve at the tail.
3. **Low arch:** medium thickness, a low, gentle arch peaking in the middle, both ends tapering.
4. **Bushy:** thick and full (about 30 px), slightly uneven top edge with a few short hair strokes along the top,
   level, rounded ends. Friendly, not angry.
5. **Flat thin:** thin (about 14 px), flat and straight, softly tapered ends.
6. **Slight angle:** medium thickness, rising gently from the inner end to a soft peak at the outer third, then a
   short downward tail.
