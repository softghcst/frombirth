# Measures each eye on the lash templates (scripts/lashes/templates.cjs): the eye is what differs between the template
# and the same face drawn without eyes. Writes each eye's box, its corners and the top of its upper lid, in the picture's
# pixels, into measurements.json, and draws woman_lashes_<shape>_guide.png with them marked. Usage: python measure.py
import os, json
from PIL import Image, ImageChops, ImageDraw
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'clothes_templates', 'lashes')
frames = json.load(open(os.path.join(D, 'frames.json'))); out = {}
for shape, fr in frames.items():
    t = Image.open(os.path.join(D, f'woman_lashes_{shape}.png')).convert('RGBA')
    n = Image.open(os.path.join(D, f'.noeyes_{shape}.png')).convert('RGBA')
    diff = ImageChops.difference(t, n).convert('L').point(lambda v: 255 if v > 24 else 0)
    # only the eye's dark lines and iris count (not the pale lid crease above it; the eye's whites and lines are what is measured)
    dark = t.convert('L').point(lambda v: 255 if v < 70 else 0)
    diff = ImageChops.multiply(diff, dark)
    W = t.width; eyes = {}
    for side, (x0, x1) in (('left', (0, W // 2)), ('right', (W // 2, W))):
        m = diff.crop((x0, 0, x1, W)); bb = m.getbbox(); px = m.load()
        tops = {}
        for x in range(bb[0], bb[2]):
            for y in range(bb[1], bb[3]):
                if px[x, y]: tops[x + x0] = y; break
        xs = sorted(tops); top = min(tops.values())
        peak = [x for x in xs if tops[x] == top]; peak = peak[len(peak) // 2]
        # the eye's outer and inner corners: its ends, at the height where the drawing is
        def corner(x):
            col = [y for y in range(bb[1], bb[3]) if px[x - x0, y]]
            return [x, round(sum(col) / len(col))]
        a, b = corner(xs[0]), corner(xs[-1])
        outer, inner = (a, b) if side == 'left' else (b, a)
        lid = [[x, tops[x]] for x in xs[::max(1, len(xs) // 8)]]
        eyes[side] = {'box': [bb[0] + x0, bb[1], bb[2] + x0, bb[3]], 'outer': outer, 'inner': inner, 'top': [peak, top], 'lid': lid}
    out[shape] = {**fr, 'place': {'left': fr['left'], 'right': fr['right']}, **eyes}  # place: each eye's transform
    g = t.copy(); d = ImageDraw.Draw(g)
    for side in ('left', 'right'):
        e = eyes[side]; d.rectangle(e['box'], outline=(0, 150, 255, 255), width=3)
        d.line([tuple(p) for p in e['lid']], fill=(255, 0, 200, 255), width=3)
        for k, c in (('outer', (255, 60, 60, 255)), ('inner', (60, 200, 60, 255)), ('top', (255, 200, 0, 255))):
            x, y = e[k]; d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=c)
    g.save(os.path.join(D, f'woman_lashes_{shape}_guide.png'))
    print(shape, {s: (eyes[s]['box'], eyes[s]['outer'], eyes[s]['inner'], eyes[s]['top']) for s in eyes})
json.dump(out, open(os.path.join(D, 'measurements.json'), 'w'), indent=1)
