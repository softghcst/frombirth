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

## Round: upload `woman_lashes_01_round.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 120, y 690, its inner corner at x 510, y 762, and the top of its upper lid at x 319, y 586.
- The eye on the image's right: its outer corner is at x 1133, y 687, its inner corner at x 744, y 762, and the top of its upper lid at x 929, y 586.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 501.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````

## Almond: upload `woman_lashes_02_almond.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 101, y 674, its inner corner at x 522, y 700, and the top of its upper lid at x 328, y 620.
- The eye on the image's right: its outer corner is at x 1151, y 673, its inner corner at x 728, y 700, and the top of its upper lid at x 925, y 620.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 535.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````

## Upturned: upload `woman_lashes_03_upturned.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 83, y 623, its inner corner at x 546, y 777, and the top of its upper lid at x 264, y 587.
- The eye on the image's right: its outer corner is at x 1170, y 626, its inner corner at x 708, y 774, and the top of its upper lid at x 982, y 586.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 501.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````

## Downturned: upload `woman_lashes_04_downturned.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 98, y 699, its inner corner at x 528, y 642, and the top of its upper lid at x 402, y 606.
- The eye on the image's right: its outer corner is at x 1153, y 702, its inner corner at x 723, y 642, and the top of its upper lid at x 849, y 606.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 521.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````

## Hooded: upload `woman_lashes_05_hooded.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 85, y 612, its inner corner at x 539, y 626, and the top of its upper lid at x 290, y 591.
- The eye on the image's right: its outer corner is at x 1165, y 611, its inner corner at x 715, y 628, and the top of its upper lid at x 974, y 591.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 506.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````

## Monolid: upload `woman_lashes_06_monolid.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 134, y 699, its inner corner at x 507, y 756, and the top of its upper lid at x 325, y 638.
- The eye on the image's right: its outer corner is at x 1116, y 699, its inner corner at x 746, y 756, and the top of its upper lid at x 929, y 638.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 553.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````

## Deep set: upload `woman_lashes_07_deep_set.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at x 103, y 678, its inner corner at x 526, y 730, and the top of its upper lid at x 327, y 597.
- The eye on the image's right: its outer corner is at x 1151, y 678, its inner corner at x 723, y 727, and the top of its upper lid at x 925, y 597.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = 512.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````
