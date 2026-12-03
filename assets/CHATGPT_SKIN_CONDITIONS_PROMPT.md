# Skin conditions (acne, rosacea and others): prompts

Skin conditions are not born with. They come and go in play: acne at puberty that treatment clears, rosacea, eczema and
so on (a gameplay module turns them on and off). Each is drawn ONCE on the kid face, on the same template as the marks
(`assets/clothes_templates/kid_marks_template.png`, measurements in `CHATGPT_MARKS_PROMPT.md`), and fitted to the teen
and grown-up faces like the marks. Each tone is drawn in the color given; the game turns it into a shade that suits
every skin tone (red reads as darker, more purple-brown, on deep skin, as it does in life).

Upload `kid_marks_template.png` with each prompt, in a new chat.

## Prompts

### 1. Acne, mild
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: mild acne, as a teenager going through puberty has it: about 8 to 12 small pimples, mostly on the forehead (x 470 to 784, y 470 to 630), a few on the chin (x 575 to 680, y 1015 to 1060) and one or two on the cheeks beside the nose. Each pimple is a small round bump, 8 to 14 px across, with a tiny lighter dot on top on a few of them. Scattered naturally, not in a grid, not mirrored.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the condition itself, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Keep everything on the skin, inside the face outline (the chin outline is at y 1075). Never draw over the eyes (x 443 to 581 and x 671 to 809, y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688, y 953 to 998).

STYLE:
- Cel shaded with hard edges, three flat tones only: each pimple in #c4544a, a slightly darker #9c3a33 crescent along its lower edge, and on a few of them a tiny #f3d6c4 dot on top (a whitehead). NO blur, NO glow, NO gradient, NO outline, NO texture. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face; not gross or realistic.
````

### 2. Acne, moderate
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: moderate acne, as a teenager with a bad breakout has it: about 25 to 35 pimples of different sizes (6 to 16 px across), spread over the forehead (x 460 to 794, y 460 to 640), both cheeks (x 420 to 560 and x 694 to 834, y 830 to 960), and the chin (x 570 to 685, y 1010 to 1062). A few are slightly bigger and redder; most are small. Scattered naturally in clusters, not in a grid, not mirrored. Also a few soft flat reddish spots around the pimples (each 12 to 20 px), where the skin is irritated.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the condition itself, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Keep everything on the skin, inside the face outline (the chin outline is at y 1075). Never draw over the eyes (x 443 to 581 and x 671 to 809, y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688, y 953 to 998).

STYLE:
- Cel shaded with hard edges, four flat tones only: the irritated spots in #e08a7c, each pimple in #c4544a with a slightly darker #9c3a33 crescent along its lower edge, and on some of them a tiny #f3d6c4 dot on top (a whitehead). NO blur, NO glow, NO gradient, NO outline, NO texture. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face; not gross or realistic.
````

### 3. Acne scars
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: faint acne scars, the marks left after acne clears: about 15 to 20 small flat marks on both cheeks (x 430 to 555 and x 699 to 824, y 840 to 950) and a few on the forehead (x 480 to 774, y 480 to 620). Each is a small round or slightly oval spot, 6 to 12 px across, some a little darker than others. Scattered naturally, not in a grid, not mirrored.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the condition itself, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Keep everything on the skin, inside the face outline (the chin outline is at y 1075). Never draw over the eyes (x 443 to 581 and x 671 to 809, y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688, y 953 to 998).

STYLE:
- Two flat tones only: most marks in #a86a55, some in a lighter #c48a72. Crisp edges. NO blur, NO glow, NO gradient, NO outline, NO texture. Nothing else in the image.
- Simple and subtle, matching the rounded cartoon style of the face.
````

### 4. Rosacea
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: rosacea: a flushed redness across the middle of the face. One flat red patch over each cheek (each about 130 x 90 px, centered at about x 490, y 885 and x 764, y 885, with gently uneven edges), joined by a narrower red band across the nose bridge (x 585 to 670, y 815 to 865), plus a smaller patch on the chin (about 70 x 35 px at x 627, y 1035). On top of the cheek patches, a few tiny bumps (6 to 9 px) and a few very thin short wavy red lines (small visible veins, 15 to 25 px long, 2 px thick).

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the condition itself, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Keep everything on the skin, inside the face outline (the chin outline is at y 1075). Never draw over the eyes (x 443 to 581 and x 671 to 809, y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688, y 953 to 998).

STYLE:
- Cel shaded with hard edges, three flat tones only: the redness in #e07a6e, the bumps in #c4544a, the little veins in #b8473f. NO blur, NO glow, NO airbrush, NO gradient, NO soft edges, NO outline, NO texture. Nothing else in the image.
- Simple shapes matching the rounded cartoon style of the face.
````

### 5. Eczema
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: eczema: three or four dry, irritated patches with uneven, slightly jagged edges: one on the cheek on the image's left (about 80 x 60 px, centered at about x 480, y 905), one smaller one on the forehead off to the image's right (about 60 x 45 px at x 720, y 560), one at the corner of the eye on the image's right, below and outside it (about 45 x 35 px at x 810, y 830), and one on the chin off center (about 50 x 30 px at x 655, y 1040). On each patch, a few tiny lighter flakes (short slivers 4 to 8 px long).

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the condition itself, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Keep everything on the skin, inside the face outline (the chin outline is at y 1075). Never draw over the eyes (x 443 to 581 and x 671 to 809, y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688, y 953 to 998).

STYLE:
- Cel shaded with hard edges, three flat tones only: each patch in #c8665a, a slightly darker #a84f45 inner area following its shape, and the flakes in #efc4b4. NO blur, NO glow, NO gradient, NO outline, NO texture. Nothing else in the image.
- Simple shapes matching the rounded cartoon style of the face; not gross or realistic.
````

### 6. Vitiligo
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: vitiligo: a few flat patches of lighter skin with smooth, irregular, map-like edges: one around the outer side of the eye on the image's left (about 110 x 90 px, centered at about x 440, y 790, reaching onto the temple; it may cross the face outline slightly, the game trims it), a smaller one on the forehead (about 70 x 50 px at x 700, y 500), one around the mouth corner on the image's right (about 60 x 50 px at x 720, y 990, NOT over the lips), and a small one on the chin (about 40 x 30 px at x 600, y 1045).

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the patches, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Keep the patches on the skin. Never draw over the eyes themselves (x 443 to 581 and x 671 to 809, y 729 to 801), the eyebrows (y 660 to 692), the nose (x 579 to 674, y 866 to 898) or the mouth (x 565 to 688, y 953 to 998).

STYLE:
- ONE flat color, #f6e2d3, with crisp smooth edges. NO blur, NO glow, NO gradient, NO outline, NO texture. Nothing else in the image.
- Smooth, organic shapes matching the rounded cartoon style of the face.
````

### 7. Dark circles
````text
This image is a cartoon child's face on a transparent background, from a 2D life-simulation game. Draw ONLY this one skin condition on the face: dark circles under the eyes, as someone tired or unwell has them: one soft crescent under each eye, following the curve of the lower lid, each about 120 px wide and 22 px tall at its thickest, sitting just below the eye: the one on the image's left spans x 450 to 575, y 800 to 830; the one on the image's right spans x 677 to 802, y 800 to 830. Thin at both ends, thickest in the middle.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face: output ONLY the crescents, and everything else must be fully transparent, so it lines up when laid on top of my image. Do not move, scale or recenter anything.
- Do not draw over the eyes themselves (they end at y 801).

STYLE:
- Two flat tones only: each crescent in #9a6a6e, with a thinner, darker #7e5258 crescent inside it along the top edge, right under the eye. Crisp edges. NO blur, NO glow, NO gradient, NO outline, NO texture. Nothing else in the image.
- Simple shapes matching the rounded cartoon style of the face.
````

If a result comes out wrong, reply in the same chat: "output ONLY the condition on a transparent background, without the
face", or "move it off the [eye / nose / mouth]".

Send each PNG and say which it is. Nothing replaces anything until it has been previewed on babies, kids and grown-ups.
