# Kid mouths: template and prompt

For children aged 7 to 13, who all have the same head in the game: `assets/heads/kid.svg`. Kid mouths are drawn on the
kid face, in the same frame as the kid eyes, brows, nose and hair, and placed exactly as drawn. They are for boys and
girls alike, in the same cel-shaded style as the kid noses.

**Template images** (1254 x 1254, the same size and framing as the other kid templates):

- `assets/clothes_templates/kid_lips_template.png`: the bald kid head with eyes, brows and nose but no mouth, on a
  transparent background. Upload this one to the image generator.
- `assets/clothes_templates/kid_lips_guide.png`: the same, with the mouth box marked. For you to check the result
  against; don't upload this one.

**Measurements** on the 1254 template (x from the left, y from the top):

| | where |
|---|---|
| a mouth | x 562 to 692, y 940 to 1010, centred on x 627 |
| most room a mouth may take | x 540 to 714, y 920 to 1040 |
| nose ends | y 890 (keep y 890 to 920 clear) |
| chin | y 1080 |

**Color.** Draw the lips in two close shades: the lower lip in #c4705f and the upper lip a little darker, #a95a4b,
with a dark brown outline (#23140f) and at most one small highlight (#e3998a). The game recolors the lips to each
child's natural lip color for their skin tone, keeping the two shades and the highlight.

## Prompt

Upload `kid_lips_template.png` with this, and replace `[DESCRIBE THE MOUTH]`:

````text
This image is a cartoon child's face with no mouth, on a transparent background, from a 2D life-simulation game. The
child is about 7 to 13 years old. Draw ONE cute but realistic mouth for this child, in CEL-SHADED style:
[DESCRIBE THE MOUTH].

CEL SHADING (MOST IMPORTANT):
- NO soft gradients, NO airbrushed or blurred shading, NO fading edges. Every color area is a SOLID, FLAT shape with
  a clean, crisp edge, like 2D mobile game avatar art.
- The LOWER lip is one solid color (#c4705f). The UPPER lip is one solid, slightly darker color (#a95a4b).
- At most ONE small, solid highlight on the lower lip in a lighter shade (#e3998a), an oval about 12 px wide.
- A thin dark brown outline (#23140f) around the lips and along the line between them, about as thick as the line
  under the eyes. - No pink, no lipstick, no gloss, no blush, no other colors.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white
  background or a gray and white checkerboard; everything that is not the mouth must be fully transparent. Draw the
  mouth in exactly this spot, so it lines up when laid on top of my image. Do not move, scale or recenter it.
- The mouth is centered on x = 627, below the nose. The WHOLE mouth fits inside a box from x = 562 to 692 and
  y = 940 to 1010 (130 px wide, 70 px tall).
- MOST IMPORTANT: it is a child's mouth, SMALL. Nothing goes above y = 920 (the nose ends at y = 890), below
  y = 1040, left of x = 540 or right of x = 714. If your mouth is bigger than this box, shrink it to fit.
- Symmetrical about x = 627, unless the mouth is described as lopsided.

STYLE:
- Draw ONLY the mouth. No nose, chin, cheeks, face, or background.
- Clean, crisp vector shapes matching the cute rounded cartoon style of the face.
````

If it comes out too big or too low, reply in the same chat: "make the mouth smaller and keep it inside x = 562 to 692
and y = 940 to 1010."

Send the PNG it makes and say which design it is. It is traced into the game's format (named `lips_kid_NN_...`) and
placed exactly as drawn.

## Designs (12, for boys and girls)

These are the lip shapes a child is born with and passes on, so they are all closed, resting mouths. Grins and open
smiles come later, as an expression a child shows when happy, not as a shape they inherit.

In every design the upper and lower lip are TWO SEPARATE filled shapes, each at least 10 px thick at its middle, with
the outline running between them. A design that leaves either lip as a single line cannot be two-toned in the game.

1. **Soft smile** (in the game): closed lips in a gentle smile; a medium upper lip with a soft cupid's bow, a fuller
   lower lip.
2. **Small round** (in the game): small, closed, rounded lips, a little pouty.
3. **Full lips:** closed, full lips, the lower lip a rounded half-moon about 26 px thick, the upper lip about 20 px
   thick with a soft, rounded cupid's bow; 115 px wide, at most 60 px tall in all.
4. **Thin smile:** slim, closed lips in a friendly smile, the corners lifted; the upper lip about 10 px thick, the
   lower lip about 14 px; 120 px wide.
5. **Cupid's bow:** a clearly defined, pointed cupid's bow on the upper lip and a soft, rounded lower lip.
6. **Neutral straight:** closed lips in a calm, straight line, the corners level.
7. **Heart:** a full upper lip with two high, rounded peaks and a small, rounded lower lip, like the top of a heart.
8. **Wide soft:** wide, medium lips, 130 px across, soft and gently curved; the corners level.
9. **Rosebud:** a tiny, round mouth, 75 px wide; a small rounded bow on top and a small round lower lip.
10. **Pout:** a fuller, rounded lower lip pushed slightly forward and a slimmer upper lip; a gentle pout.
11. **Upturned corners:** medium lips with corners that tip up at the ends (a quiet, cat-like smile), no teeth.
12. **Soft downturn:** medium lips with corners that curve down very slightly; calm and thoughtful, not sad.
