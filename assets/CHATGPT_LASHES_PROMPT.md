# Lashes for grown-up women: templates and prompts

Every grown-up woman's eye shape gets its own lashes, drawn along that shape's upper lid. The lashes are their own layer
on top of the eyes (the eyes themselves are not changed), so a woman can have them or not. Each is drawn ONCE, on that
eye shape's template, and fitted to every grown-up head and face shape with the eyes.

**Template images** (`assets/clothes_templates/lashes/`, 1254 x 1254, the face zoomed in on the eyes; made by
`node scripts/lashes/templates.cjs` and `python scripts/lashes/measure.py`):

- `woman_lashes_<shape>.png`: the face with that eye shape, brows and nose. Upload this one.
- `woman_lashes_<shape>_guide.png`: the same with each eye's box (blue), upper lid line (pink), outer corner (red), inner
  corner (green) and the top of the lid (yellow) marked. For you to check the result against; don't upload it.

Each prompt below is complete: use one per new chat, with its template. Send the PNG back and say which shape it is.
Nothing goes into the game until it has been previewed on every face.

If a result comes out wrong, reply in the same chat: "output ONLY the lashes on a transparent background, without the
face", "make the lashes shorter so they stay well below the eyebrows", or "start the lashes exactly on the lid line, not
above it".

## Round: upload `woman_lashes_01_round.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 120, y 690, its inner corner at x 510, y 762, and the top of its upper lid at x 319, y 586.
- The eye on the image's right: its outer corner is at x 1133, y 687, its inner corner at x 744, y 762, and the top of its upper lid at x 929, y 586.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 501.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````

## Almond: upload `woman_lashes_02_almond.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 101, y 674, its inner corner at x 522, y 700, and the top of its upper lid at x 328, y 620.
- The eye on the image's right: its outer corner is at x 1151, y 673, its inner corner at x 728, y 700, and the top of its upper lid at x 925, y 620.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 535.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````

## Upturned: upload `woman_lashes_03_upturned.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 83, y 623, its inner corner at x 546, y 777, and the top of its upper lid at x 264, y 587.
- The eye on the image's right: its outer corner is at x 1170, y 626, its inner corner at x 708, y 774, and the top of its upper lid at x 982, y 586.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 501.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````

## Downturned: upload `woman_lashes_04_downturned.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 98, y 699, its inner corner at x 528, y 642, and the top of its upper lid at x 402, y 606.
- The eye on the image's right: its outer corner is at x 1153, y 702, its inner corner at x 723, y 642, and the top of its upper lid at x 849, y 606.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 521.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````

## Hooded: upload `woman_lashes_05_hooded.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 85, y 612, its inner corner at x 539, y 626, and the top of its upper lid at x 290, y 591.
- The eye on the image's right: its outer corner is at x 1165, y 611, its inner corner at x 715, y 628, and the top of its upper lid at x 974, y 591.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 506.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````

## Monolid: upload `woman_lashes_06_monolid.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 134, y 699, its inner corner at x 507, y 756, and the top of its upper lid at x 325, y 638.
- The eye on the image's right: its outer corner is at x 1116, y 699, its inner corner at x 746, y 756, and the top of its upper lid at x 929, y 638.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 553.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````

## Deep set: upload `woman_lashes_07_deep_set.png`

````text
This image is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Draw ONLY a set of EYELASHES for her two eyes, along the top edge of each UPPER EYELID: soft, pretty, natural cartoon lashes. About 5 to 7 lashes per eye, each a smooth tapered stroke that starts thick on the lid line and ends in a fine point, curving up and outward. Short near the inner corner of the eye, longer toward the outer corner, with the last one or two at the outer corner the longest and sweeping out like a small wing. The two eyes are mirror images of each other. No lashes on the lower lids.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 103, y 678, its inner corner at x 526, y 730, and the top of its upper lid at x 327, y 597.
- The eye on the image's right: its outer corner is at x 1151, y 678, its inner corner at x 723, y 727, and the top of its upper lid at x 925, y 597.
- Every lash grows out of the thick dark upper lid line, starting ON it (overlapping it by a few pixels, so there is no gap) and following its curve from near the inner corner to just past the outer corner. Never draw inside the eye (on the white or the iris).
- Lashes are 25 to 45 pixels long near the inner corner and up to 70 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 512.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: soft and natural, not spiky, not heavy false lashes.
````
