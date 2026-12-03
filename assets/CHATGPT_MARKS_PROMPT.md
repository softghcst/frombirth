# Face marks (freckles, moles, birthmarks, dimples, blush): template and prompt

Marks are things a person is born with and keeps for life. Each one is drawn ONCE on the kid face. The game places it as
drawn on children aged 7 to 13, and fits the same drawing to babies, toddlers, teens and every adult head, the same way
the kid eyes, brows, noses and mouths are grown up. A person can have several (freckles, a mole and dimples, say), so
every mark is its own drawing.

**Template images** (1254 x 1254, the same size and framing as the other kid templates):

- `assets/clothes_templates/kid_marks_template.png`: the bald kid face with the current eyes, brows, nose and mouth,
  on a transparent background. Upload this one to the image generator.
- `assets/clothes_templates/kid_marks_guide.png`: the same, with the areas marked. For you to check the result
  against; don't upload this one.

**Measurements** on the 1254 template (x from the left, y from the top):

| | where |
|---|---|
| left cheek | x 420 to 560, y 820 to 950 |
| right cheek | x 694 to 834, y 820 to 950 |
| nose bridge | x 588 to 666, y 800 to 866 |
| forehead | x 450 to 804, y 440 to 640 |
| chin | x 560 to 694, y 1012 to 1062 |
| keep clear: brows | x 432 to 820, y 660 to 692 |
| keep clear: eyes | x 443 to 581 and x 671 to 809, y 729 to 801 |
| keep clear: nose | x 579 to 674, y 866 to 898 |
| keep clear: mouth | x 565 to 688, y 953 to 998 (mouth corners at about x 565 and 688, y 975) |
| the face's skin | inside the outline: about x 400 to 855 at the cheeks; the chin outline is at y 1075 |

**Color.** Each mark is drawn in ONE flat color, with no gradient, no shading and no outline. The game recolors each
mark to suit the person's skin tone, so the exact shade does not matter. Use the color given for the design.

## Prompt

Upload `kid_marks_template.png` with this, and replace `[DESCRIBE THE MARK]` and `[COLOR]`:

````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one
mark on the face: [DESCRIBE THE MARK].

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white
  background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the mark itself, and everything that
  is not the mark must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or
  recenter anything.
- Keep the mark on the skin, inside the face outline. Never draw over the eyes (x 443 to 581 and x 671 to 809,
  y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688,
  y 953 to 998).

STYLE:
- ONE flat color, [COLOR], with crisp clean edges. NO gradient, NO shading, NO outline, NO highlight, NO texture,
  NO glow. Nothing else in the image.
- Cute, simple shapes matching the rounded cartoon style of the face: a mark is small and tidy, not realistic skin.
````

If it redraws the whole face, reply in the same chat: "output ONLY the mark on a transparent background, without the
face." If a mark lands on an eye, the nose or the mouth, reply: "move it off the [eye / nose / mouth] and keep it on the
cheek."

Send the PNG it makes and say which design it is. It is traced into the game's format (named `mark_NN_...`) and placed
exactly as drawn on the kid face, then fitted to the baby and grown-up heads.

## Designs (10)

**Freckles** (color #8a5033). On lighter skin, mostly; the game shows them on any skin it suits.

1. **Freckles:** a light sprinkle of about 20 to 25 small round dots (each about 6 to 9 px across, a few slightly
   bigger or smaller) across the nose bridge and the upper cheeks, as a loose band from about x 450 to 804 and y 805 to
   880, thickest over the nose bridge and thinning out towards the sides. Irregular spacing, not a grid; roughly the
   same on both sides but not mirrored exactly. None on the nose's own lines.
2. **Lots of freckles:** about 60 to 80 small dots (5 to 10 px), covering the nose bridge and both cheeks fully (the
   cheek boxes and the nose bridge), plus a few scattered on the forehead and the chin. Denser in the middle of the face,
   sparser at the edges. Irregular, natural spacing.

**Moles / beauty marks** (color #4a2a1c). A single, small, round dot each.

3. **Lip mole:** one round dot, about 12 px across, just above the corner of the mouth on the image's left, at about
   x 560, y 945.
4. **Cheek mole:** one round dot, about 12 px across, on the right cheek (the image's right), at about x 770, y 880.
5. **Under-eye mole:** one small round dot, about 10 px across, just below the outer corner of the left eye (the
   image's left), at about x 470, y 820.
6. **Chin mole:** one round dot, about 11 px across, on the chin just off center, at about x 650, y 1035.

**Birthmarks** (color #b06a45).

7. **Cheek birthmark:** one soft, irregular patch, like a small rounded cloud or splash shape with gently wavy edges,
   about 70 x 55 px, on the left cheek (the image's left), centered at about x 470, y 900.
8. **Forehead birthmark:** one irregular rounded patch, about 60 x 45 px, on the forehead off to the right side (the
   image's right), centered at about x 735, y 520, with gently wavy edges.

**Dimples and blush.**

9. **Dimples** (color #7a4128): two short curved lines, like small parentheses ( and ), each about 18 px tall and
   4 px thick with rounded ends, just outside each corner of the mouth: one at about x 548, y 975, curving towards the
   mouth, and one mirrored at about x 706, y 975.
10. **Rosy cheeks** (color #e2785f): two flat, soft ovals, one on each cheek, each about 100 x 60 px, centered at
   about x 490, y 885 and x 764, y 885. (The game makes them see-through and softens their edges; draw them as solid
   flat ovals.)
