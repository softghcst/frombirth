# Writes assets/CHATGPT_LASHES_PROMPT.md: one full prompt per grown-up woman's eye shape, with that shape's measurements
# (assets/clothes_templates/lashes/measurements.json, from measure.py). Usage: python prompts.py
import os, json
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
M = json.load(open(os.path.join(ROOT, 'assets', 'clothes_templates', 'lashes', 'measurements.json')))
NAME = {'01_round': 'Round', '02_almond': 'Almond', '03_upturned': 'Upturned', '04_downturned': 'Downturned',
        '05_hooded': 'Hooded', '06_monolid': 'Monolid', '07_deep_set': 'Deep set'}
P = lambda p: f'x {p[0]}, y {p[1]}'
out = ['''# Lashes for grown-up women: templates and prompts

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
''']
for shape, m in M.items():
    L, R = m['left'], m['right']
    brow_gap = min(L['top'][1], R['top'][1]) - 85
    out.append(f'''
## {NAME[shape]}: upload `woman_lashes_{shape}.png` and `lash_style_reference.png`

````text
I'm attaching two images. Image 1 is a close-up of a cartoon woman's face (eyes, eyebrows and nose) on a transparent background, from a 2D life-simulation game. Image 2 shows three example faces with the eyelashes I want: the STYLE REFERENCE. Draw ONLY eyelashes for the two eyes in image 1, in the same style as image 2: about 6 to 7 lashes per eye along the outer two-thirds of the upper lid, each a smooth stroke that grows out of the lid line, curves up and out, and ends with a small curl at the tip. Short near the middle of the eye, getting longer toward the outer corner, where the last lashes sweep out past the corner like a soft wing. Even spacing, a natural fan, flowing curves. Medium thickness: thicker where they meet the lid, tapering to fine curled tips. The two eyes are mirror images of each other. No lashes on the lower lids, none on the inner third of the lid. NOT straight spikes, NOT blobs or comma shapes, NOT tiny dots.

EXACT SIZE AND POSITION (the image is 1254 x 1254 pixels; x is from the left, y is from the top):
- Output a PNG exactly 1254 x 1254 pixels with a REAL transparent background (an alpha channel). Do NOT draw a white background or a gray and white checkerboard. Do NOT redraw the face or the eyes: output ONLY the lashes, and everything else must be fully transparent, so it lines up when laid on top of image 1. Do not move, scale or recenter anything.
- The eye on the image's left: its outer corner is at {P(L['outer'])}, its inner corner at {P(L['inner'])}, and the top of its upper lid at {P(L['top'])}.
- The eye on the image's right: its outer corner is at {P(R['outer'])}, its inner corner at {P(R['inner'])}, and the top of its upper lid at {P(R['top'])}.
- Every lash grows out of the OUTER (upper) edge of the dark upper lid line, starting on it and going UP and OUT, away from the eye, with no gap. Never draw on or below the lid line, and never inside the eye (on the white or the iris).
- The lashes are 25 to 40 pixels long near the middle of the eye and 50 to 75 pixels long at the outer corner. They must stay well below the eyebrows: nothing above y = {brow_gap}.

STYLE:
- ONE flat color, near-black #23140f (the same as the eye's outline), with crisp, smooth edges. NO gradient, NO shading, NO outline, NO highlight, NO texture, NO glow. Nothing else in the image.
- Cute and simple, matching the rounded cartoon style of the face: pretty, curled and feminine like image 2, not spiky, not heavy false lashes.
````
''')
open(os.path.join(ROOT, 'assets', 'CHATGPT_LASHES_PROMPT.md'), 'w').write(''.join(out))
