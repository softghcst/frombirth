# Kid noses: template and prompt

For children aged 7 to 13, who all have the same head in the game: `assets/heads/kid.svg`. Kid noses are drawn on the
kid face, in the same frame as the kid eyes, brows and hair, and placed exactly as drawn. They are for boys and girls
alike.

**Template images** (1254 x 1254, the same size and framing as the other kid templates):

- `assets/clothes_templates/kid_nose_template.png`: the bald kid head with eyes, brows and mouth but no nose, on a
  transparent background. Upload this one to the image generator.
- `assets/clothes_templates/kid_nose_guide.png`: the same, with the nose box marked. For you to check the result
  against; don't upload this one.

**Measurements** on the 1254 template (x from the left, y from the top):

| | where |
|---|---|
| a nose | x 582 to 672, y 800 to 895, centred on x 627 |
| most room a nose may take | x 567 to 687, y 780 to 915 |
| eyes end | y 806 (the nose may start between them, from y 780) |
| mouth starts | y 945 (keep y 915 to 945 clear) |

**Color.** Draw the nose in thin dark brown lines only (#23140f), no fill and no shading: the face's own skin shows
through, and on deeper skin tones the game makes the lines a little bolder.

## Prompt

Upload `kid_nose_template.png` with this, and replace `[DESCRIBE THE NOSE]`:

````text
This image is a cartoon child's face with no nose, on a transparent background, from a 2D life-simulation game. The
child is about 7 to 13 years old. Draw ONE nose for this child: [DESCRIBE THE NOSE].

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white
  background or a gray and white checkerboard; everything that is not the nose's lines must be fully transparent.
  Draw the nose in exactly this spot, so it lines up when laid on top of my image. Do not move, scale or recenter it.
- The nose is centered on x = 627, between the eyes and the mouth: it spans about x = 582 to 672 and y = 800 to 895.
- MOST IMPORTANT: nothing goes below y = 915 (the mouth starts at y = 945; keep a clear gap), above y = 780, left of
  x = 567 or right of x = 687. The nose is SMALL: a child's nose, much smaller than the gap between the eyes.
- Symmetrical about x = 627, unless the nose is described as drawn from one side.

STYLE:
- Draw ONLY the nose, as a few thin, clean dark brown lines (#23140f), about as thick as the line under the eyes.
  NO fill, NO skin color, NO shading, NO highlight, NO blush; leave everything except the lines transparent, so the
  face's skin shows through.
- Clean, crisp vector lines with rounded ends, matching the cute rounded cartoon style of the face.
````

If it draws the nose too big or too low, reply in the same chat: "make the nose smaller and keep it between y = 800
and y = 895, centered on x = 627."

Send the PNG it makes and say which design it is. It is traced into the game's format (named `nose_kid_NN_...`) and
placed exactly as drawn.

## Designs (6, for boys and girls)

1. **Button:** a small, rounded tip: one short U-shaped curve for the bottom of the nose (about 40 px wide), with a
   tiny curved nostril mark at each end. No bridge lines.
2. **Little side line:** the classic cartoon nose seen slightly from the side: one short curved line running down
   the right side and hooking in at the bottom (like a small "J" or "L" shape), about 55 px tall, plus a tiny
   nostril tick. (Not symmetrical.)
3. **Soft round:** a soft, wider rounded tip (about 60 px wide): a gentle curve across the bottom, and two small
   rounded nostril curves, one on each side, like a little smile. No bridge lines.
4. **Snub:** a small upturned nose: a rounded tip that tilts slightly up, with two small nostril curves visible
   underneath it, about 45 px wide. Cute and perky.
5. **Wide soft:** a broader nose base (about 75 px wide): two rounded nostril wings curving out on each side, joined
   by a soft curve under the tip. Gentle, not heavy.
6. **Straight bridge:** a slightly longer nose: two very faint, short lines coming down from between the eyes (the
   bridge, starting at about y = 790), ending in a small rounded tip with two tiny nostril marks, about 95 px tall
   in all.
