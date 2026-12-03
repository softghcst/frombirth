# Adult hair: templates, measurements and prompt

For everyone 14 and up, on the 7 adult face shapes. Set out like the kid hair prompt
(`CHATGPT_KID_HAIR_PROMPT.md`): a template with a face, exact measurements, then the prompt.

Every adult head has the same skull and ears (`scripts/share_adult_skull.mjs`); only the cheeks, jaw and chin differ.
So a hairstyle is drawn **once on Athletic**, with the hair beside the face kept clear of the widest jaw, and it fits
the other faces as it is. Styles with hair hanging beside the face also get a **Cherubic** version (the roundest face),
drawn right after in the same chat. A face with its own picture wears it as drawn (`assets/hair_png/heads/<style>/<face>.png`).

**Template images** (`assets/hair_templates/faces/`, 1254 x 1254, the same size and framing as every hair image; made by
`node scripts/make_adult_hair_templates.mjs`):

- `adult_face_<face>.png`: that face shape bald, with a face (eyebrows, eyes, nose, mouth), neck and shoulders, on a
  transparent background. Upload this one.
- `adult_face_<face>_guide.png`: the same with the lines below marked. For you to check the result against; don't
  upload it.

## Measurements

On the 1254 template (x from the left, y from the top; the head is centered on x = 626). From
`assets/hair_templates/faces/measurements.json`.

| | Athletic | Dimple oval | Almond | Cherubic | Angular | Sculpted | Pixie |
|---|---|---|---|---|---|---|---|
| top of the skull | y 368 | y 368 | y 368 | y 368 | y 368 | y 368 | y 368 |
| skull, widest (y 612) | x 347–898 | x 347–898 | x 347–898 | x 347–898 | x 347–898 | x 347–898 | x 347–898 |
| eyebrows | y 591–661 | y 592–660 | y 593–663 | y 592–660 | y 588–657 | y 587–655 | y 585–653 |
| eyes | y 665–769 | y 666–768 | y 668–771 | y 666–768 | y 661–763 | y 659–760 | y 656–757 |
| nose | y 745–857 | y 745–857 | y 748–860 | y 745–857 | y 739–850 | y 736–847 | y 733–843 |
| mouth | y 905–994 | y 905–994 | y 908–998 | y 905–994 | y 898–986 | y 895–982 | y 890–978 |
| chin | y 1049 | y 1072 | y 1059 | y 1050 | y 1070 | y 1072 | y 1034 |
| face edges at y 870 | x 381 / 865 | x 381 / 866 | x 380 / 858 | x 345 / 906 | x 389 / 858 | x 397 / 849 | x 338 / 906 |
| face edges at y 930 | x 386 / 862 | x 405 / 842 | x 411 / 830 | x 361 / 890 | x 420 / 824 | x 428 / 820 | x 411 / 834 |
| face edges at y 990 | x 428 / 819 | x 452 / 797 | x 457 / 786 | x 408 / 843 | x 484 / 764 | x 484 / 764 | x 481 / 765 |
| face edges at y 1030 | x 472 / 777 | x 498 / 749 | x 503 / 740 | x 470 / 781 | x 512 / 739 | x 512 / 739 | x 512 / 739 |

Every face: the ears stick out at x 282–355 and 892–965, y 675–855; the neck is x 512–740; the shoulders reach x 269–985
at the bottom edge.

**What shows in the game.** All of it: the hair is drawn in front of the head down to the shoulders, and long hair
falls over the front of the shoulders (adults' clothes don't hide it). Where hair lies over a face below the ears, the
game tucks it behind that face's cheek and jaw, so hair drawn over a cheek shows as a hard edge on rounder faces. Keep
the face clear.

**Colour.** Draw the hair in one medium warm brown (#8f4b29). The game re-colours it to each person's hair colour,
keeping the shading. **No accessories**: a clip or bow is re-coloured with the hair and becomes a dark speck.

**Texture.** Each style is for one texture (straight, wavy, curly, coily, or locs); people only get styles for theirs.

## Prompt (Athletic)

Upload `adult_face_athletic.png` with this, and replace `[DESCRIBE THE HAIRSTYLE]`:

````text
This image is a cartoon adult's bald head with a face, neck and shoulders, on a transparent background, from a 2D
life-simulation game. Draw ONE hairstyle for this person: [DESCRIBE THE HAIRSTYLE].

Before sending, check three things:
* Top and sides: the hair hugs the skull just outside its outline, with no bald outline peeking out.
* Forehead: the eyebrows are completely uncovered.
* Jaw: from the ears down, there is a clear gap between the hair and the face on both sides. No hair lies over the
  cheeks, jaw or chin, and nothing curls in under the jaw.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top; the head is centered
on x = 626):
- Output a PNG exactly 1254 x 1254 pixels, fully transparent background, with the hair in exactly this spot, so it
  lines up when laid on top of my image. Do not move, scale or recenter it.
- The hair sits ON this head. The top of the skull is at y = 368, and the skull is widest at y = 612, from x = 347 to
  x = 898. Wherever the hair covers the head, its outer edge must sit just OUTSIDE the head's dark outline (about 8 to
  20 pixels past it), so no bald outline peeks out at the top or sides. Volume (a puff, bun, curls, a top knot,
  pigtails) may rise above the skull, but not above y = 60, and nothing goes past x = 120 or x = 1134.
- MOST IMPORTANT: the EYEBROWS MUST STAY FULLY VISIBLE. Bangs and the hairline across the forehead end at y = 578 at
  the lowest, ABOVE the eyebrows (the eyebrows are at y = 585 to 663). Never cover the eyebrows, the eyes (y = 656 to
  771), the nose (y = 733 to 860) or the mouth (y = 890 to 998).
- The ears are at x = 282 to 355 and x = 892 to 965, y = 675 to 855. Hair may cover them or be tucked behind them.
- THE FACE AND JAW (very important: this head comes in 7 face shapes, from narrow and pointed to round and wide, and
  the hair must fit all of them). From the ears down, keep the inside edge of the hair beside the face OUTSIDE these
  points:
    y = 870: left of x = 330 and right of x = 914
    y = 930: left of x = 353 and right of x = 898
    y = 990: left of x = 400 and right of x = 851
    y = 1030: left of x = 462 and right of x = 789
    y = 1050 and below: only beside or behind the neck (x = 512 to 740); nothing over the chin.
  Inside those lines is face: leave it fully transparent. Never lay a lock over the cheek or curl hair in under the jaw.
- Long hair may fall past the jaw, over the front of the shoulders or behind them, down to the bottom edge (y = 1254).

STYLE:
- Draw ONLY the hair. No head, face, ears, neck or skin; leave all of that transparent, including the face showing
  through the hair.
- Colour all of the hair in ONE medium warm brown (#8f4b29), with a darker shadow tone and a lighter shine tone of that
  same brown as solid, clean-edged shapes. Flowing dark-brown strand lines inside the hair that follow its shape. A
  bold, smooth, near-black outline (#23140f), as thick as the head's outline. Flat colours, no gradients, no texture,
  no background, no shadow.
- No hair accessories (no clips, bows, flowers, beads, scrunchies or headbands).
- An adult hairstyle in the cute, rounded, Disney-like cartoon style of the head.
````

If it covers the eyebrows anyway, reply: "Same hair, but the bangs end above y = 578, above the eyebrows."
If hair lands over a cheek: "Same hair, but move the side hair out so nothing is inside the face lines I gave."

## Then the Cherubic version (same chat)

Only for styles with hair beside the face below the ears (bobs, long hair, waves, curls, pigtails). Upload
`adult_face_cherubic.png` with:

````text
Here is the same head with a different face shape: CHERUBIC (attached). Same skull, same ears, same position; only
the cheeks, jaw and chin are rounder and wider. Redraw the SAME hairstyle you just drew for it: above the ears, copy
it exactly; from the ears down, keep the same length, waves and tips, and move only the side hair OUT so it clears
this rounder face. Keep the inside edge of the hair beside the face outside these points:
    y = 870: left of x = 330 and right of x = 921
    y = 930: left of x = 346 and right of x = 905
    y = 990: left of x = 393 and right of x = 858
    y = 1030: left of x = 455 and right of x = 796
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

## Every face, one at a time (same chat, after Athletic)

Only needed if a face looks off with the Athletic picture (Cherubic usually does; the narrow faces usually don't). Each
message has that face's own measurements, with a 15-pixel gap beside the jaw.

### Dimple Oval: upload `adult_face_dimple_oval.png`, save as `heads/<style>/dimple_oval.png`

````text
Here is the same head with a different face shape: DIMPLE OVAL (attached). Same skull, same ears, same position; only the
cheeks, jaw and chin are different: a soft oval with a gently rounded chin. Its eyebrows are at y = 592 to 660, its eyes at y = 666 to
768, its mouth at y = 905 to 994 and its chin at y = 1072. Redraw the SAME hairstyle you just drew for it:
above the ears, copy it exactly; from the ears down, keep the same length, waves and tips, and move only the side
hair so it sits just outside this face with the same small gap as before. Keep the inside edge of the hair beside the
face outside these points:
    y = 870: left of x = 366 and right of x = 881
    y = 930: left of x = 390 and right of x = 857
    y = 990: left of x = 437 and right of x = 812
    y = 1030: left of x = 483 and right of x = 764
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

### Almond: upload `adult_face_almond.png`, save as `heads/<style>/almond.png`

````text
Here is the same head with a different face shape: ALMOND (attached). Same skull, same ears, same position; only the
cheeks, jaw and chin are different: a slim, tapering oval. Its eyebrows are at y = 593 to 663, its eyes at y = 668 to
771, its mouth at y = 908 to 998 and its chin at y = 1059. Redraw the SAME hairstyle you just drew for it:
above the ears, copy it exactly; from the ears down, keep the same length, waves and tips, and move only the side
hair so it sits just outside this face with the same small gap as before. Keep the inside edge of the hair beside the
face outside these points:
    y = 870: left of x = 365 and right of x = 873
    y = 930: left of x = 396 and right of x = 845
    y = 990: left of x = 442 and right of x = 801
    y = 1030: left of x = 488 and right of x = 755
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

### Cherubic: upload `adult_face_cherubic.png`, save as `heads/<style>/cherubic.png`

````text
Here is the same head with a different face shape: CHERUBIC (attached). Same skull, same ears, same position; only the
cheeks, jaw and chin are different: rounder and wider, with full cheeks. Its eyebrows are at y = 592 to 660, its eyes at y = 666 to
768, its mouth at y = 905 to 994 and its chin at y = 1050. Redraw the SAME hairstyle you just drew for it:
above the ears, copy it exactly; from the ears down, keep the same length, waves and tips, and move only the side
hair so it sits just outside this face with the same small gap as before. Keep the inside edge of the hair beside the
face outside these points:
    y = 870: left of x = 330 and right of x = 921
    y = 930: left of x = 346 and right of x = 905
    y = 990: left of x = 393 and right of x = 858
    y = 1030: left of x = 455 and right of x = 796
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

### Angular: upload `adult_face_angular.png`, save as `heads/<style>/angular.png`

````text
Here is the same head with a different face shape: ANGULAR (attached). Same skull, same ears, same position; only the
cheeks, jaw and chin are different: narrow, with a pointed chin. Its eyebrows are at y = 588 to 657, its eyes at y = 661 to
763, its mouth at y = 898 to 986 and its chin at y = 1070. Redraw the SAME hairstyle you just drew for it:
above the ears, copy it exactly; from the ears down, keep the same length, waves and tips, and move only the side
hair so it sits just outside this face with the same small gap as before. Keep the inside edge of the hair beside the
face outside these points:
    y = 870: left of x = 374 and right of x = 873
    y = 930: left of x = 405 and right of x = 839
    y = 990: left of x = 469 and right of x = 779
    y = 1030: left of x = 497 and right of x = 754
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

### Sculpted: upload `adult_face_sculpted.png`, save as `heads/<style>/sculpted.png`

````text
Here is the same head with a different face shape: SCULPTED (attached). Same skull, same ears, same position; only the
cheeks, jaw and chin are different: narrow, with a strong, pointed jaw. Its eyebrows are at y = 587 to 655, its eyes at y = 659 to
760, its mouth at y = 895 to 982 and its chin at y = 1072. Redraw the SAME hairstyle you just drew for it:
above the ears, copy it exactly; from the ears down, keep the same length, waves and tips, and move only the side
hair so it sits just outside this face with the same small gap as before. Keep the inside edge of the hair beside the
face outside these points:
    y = 870: left of x = 382 and right of x = 864
    y = 930: left of x = 413 and right of x = 835
    y = 990: left of x = 469 and right of x = 779
    y = 1030: left of x = 497 and right of x = 754
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

### Pixie: upload `adult_face_pixie.png`, save as `heads/<style>/pixie.png`

````text
Here is the same head with a different face shape: PIXIE (attached). Same skull, same ears, same position; only the
cheeks, jaw and chin are different: small and heart-shaped, wide at the cheekbones and narrow at the chin. Its eyebrows are at y = 585 to 653, its eyes at y = 656 to
757, its mouth at y = 890 to 978 and its chin at y = 1034. Redraw the SAME hairstyle you just drew for it:
above the ears, copy it exactly; from the ears down, keep the same length, waves and tips, and move only the side
hair so it sits just outside this face with the same small gap as before. Keep the inside edge of the hair beside the
face outside these points:
    y = 870: left of x = 323 and right of x = 921
    y = 930: left of x = 396 and right of x = 849
    y = 990: left of x = 466 and right of x = 780
    y = 1030: left of x = 497 and right of x = 754
    y = 1050 and below: only beside or behind the neck (x = 512 to 740), nothing over the chin.
Output the 1254 x 1254 transparent PNG, hair only.
````

Save the pictures as `assets/hair_png/<style>.png` and `assets/hair_png/heads/<style>/cherubic.png` (or send them to
Claude), then `npm run trace-hair <style>` and `npm run fit-hair`.

## Redraws

### Long, style 6 (`hair_girl_long_06`, women's, wavy)

Its old drawing has curls lying over the cheeks. Redrawn as a picture under the same name, so everyone who has it
keeps it. `[DESCRIBE THE HAIRSTYLE]`:

````text
Long, style 6 for a woman: long wavy pigtails. A deep side part on the left, with soft side-swept bangs across the top of the forehead (above the eyebrows). The hair is gathered into two high, full pigtails, one on each side of the crown just above and behind the ears, with no ties showing. From each pigtail, long loose wavy curls fall down beside the head, OUTSIDE the cheeks and jaw, over the front of the shoulders, ending in soft curled tips at about y = 1200. One loose curl hangs in front of each ear, outside the cheek. The hair texture is wavy.
````
