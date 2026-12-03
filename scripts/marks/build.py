# Traces each drawn mark (assets/marks_src/<id>.png, drawn on kid_marks_template.png) and writes one file per stage,
# assets/avatars/makeup/mark_<stage>_<id>.svg (stage: baby, toddler, kid, adult). The kid file is the mark as drawn; for
# the other faces each spot, patch or line keeps its shape and is moved by the features nearest it (eyes, brows, nose,
# mouth, chin, forehead, the sides of the face) from where they are on the kid face to where they are on that face, and
# sized with the face (landmarks.cjs measures them). Each tone is drawn in a shade of the person's own skin, so a mark
# suits every skin tone. Usage: build.py <landmarks.json>
import sys, os, re, json, tempfile
from PIL import Image
import vtracer
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
LM = json.load(open(sys.argv[1]))
SKIN = 'var(--skin-color,#e8b68c)'
# a shade of the skin, taken further toward black on deeper skin (--mark-deep, CharacterAvatar.markDeep)
mix = lambda p, dark: f'fill:color-mix(in srgb,color-mix(in srgb,{SKIN} {p}%,{dark}),#000 var(--mark-deep,0%))'
# Each mark's tones as drawn (nearest wins) and the skin shade it is drawn in.
TONES = {
    'mole': [((0x4a, 0x2a, 0x1c), mix(22, '#2e140a'))],
    'birthmark': [((0xb0, 0x6a, 0x45), mix(60, '#5a1e05')), ((0x96, 0x56, 0x3a), mix(46, '#5a1e05'))],
    'dimples': [((0x7a, 0x41, 0x28), mix(42, '#3a1206'))],
    # freckles: each spot its own shade, as dark as it was drawn (shade below)
    'freckles': 'shade',
    # vitiligo: skin that has lost its color (--vit-color, CharacterAvatar.vitiligoColor: pinkish white on fair skin,
    # milky white on deep), fully in the middle of a patch and partly at its edges
    'vitiligo': [((0xf6, 0xe2, 0xd3), f'fill:color-mix(in srgb,{SKIN} 50%,var(--vit-color,#f8e6da))'),
                 ((0xff, 0xff, 0xff), f'fill:color-mix(in srgb,{SKIN} 12%,var(--vit-color,#f8e6da))')],
}
SOFT = {'dense_freckles', 'freckles'}
MARKS = {'mole_lip_left': 'mole', 'mole_lip_right': 'mole', 'mole_cheek': 'mole', 'mole_eye': 'mole', 'mole_chin': 'mole',
         'birthmark_cheek': 'birthmark', 'birthmark_forehead': 'birthmark', 'dimples': 'dimples',
         'freckles': 'freckles', 'dense_freckles': 'freckles', **{f'vitiligo_{i}': 'vitiligo' for i in range(1, 7)}}

def frame(vb, px=1254):
    x, y, w, h = map(float, vb.split()); return lambda p: (x + p[0] * w / px, y + p[1] * h / px), w / px
TEMPLATE, UNIT = frame(LM['kid']['viewBox'])  # kid_marks_template.png is the kid face drawn in this frame

def points(st):
    """Landmarks of a stage's face (avatar units) and the face's width."""
    L = LM[st]; f = L['fit']; e, b, n, m = L['eyes'], L['brows'], L['nose']['all'], L['mouth']['all']
    c = lambda bx: ((bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2)
    pts = []
    for side in ('left', 'right'):
        x0, y0, x1, y1 = e[side]; cy = (y0 + y1) / 2
        pts += [(x0, cy), (x1, cy), ((x0 + x1) / 2, y1), c(b[side])]
    pts += [((n[0] + n[2]) / 2, n[3]), (n[0], (n[1] + n[3]) / 2), (n[2], (n[1] + n[3]) / 2)]
    my = (m[1] + m[3]) / 2
    pts += [(m[0], my), (m[2], my), ((m[0] + m[2]) / 2, m[1]), ((m[0] + m[2]) / 2, m[3])]
    browY = (b['all'][1] + b['all'][3]) / 2
    pts += [(f['cx'], f['chin']), (f['cx'], f['top'] + 0.45 * (browY - f['top'])),
            (f['cx'] - f['w'] * 0.47, (e['left'][1] + e['left'][3]) / 2), (f['cx'] + f['w'] * 0.47, (e['left'][1] + e['left'][3]) / 2),
            (f['cx'] - f['w'] * 0.42, my), (f['cx'] + f['w'] * 0.42, my)]
    return pts, f['w']
KID, KID_W = points('kid')

def place(p, st):
    """Where a point of the kid face goes on a stage's face, and how much bigger things are there."""
    if st == 'kid': return p, 1.0
    T, W = points(st)
    ws = [1 / ((p[0] - k[0]) ** 2 + (p[1] - k[1]) ** 2 + 16) ** 1.5 for k in KID]
    s = sum(ws)
    dx = sum(w * (t[0] - k[0]) for w, t, k in zip(ws, T, KID)) / s
    dy = sum(w * (t[1] - k[1]) for w, t, k in zip(ws, T, KID)) / s
    return (p[0] + dx, p[1] + dy), W / KID_W

def unmakeup(st):
    """The inverse of a stage's make-up transform (translate(tx ty) scale(k) translate(-ax -ay))."""
    tx, ty, k, ax, ay = map(float, re.search(r'translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)\) translate\(([-\d.]+) ([-\d.]+)\)', LM[st]['makeup']).groups())
    ax, ay = -ax, -ay
    return (lambda q: ((q[0] - tx) / k + ax, (q[1] - ty) / k + ay)), k

def components(im):
    """Connected spots of a drawing (8-connected), as lists of pixels."""
    W, H = im.size; px = im.load(); seen = set(); out = []
    for y in range(H):
        for x in range(W):
            if px[x, y][3] < 128 or (x, y) in seen: continue
            comp, stack = [], [(x, y)]; seen.add((x, y))
            while stack:
                a, b = stack.pop(); comp.append((a, b))
                for c in ((a+1, b), (a-1, b), (a, b+1), (a, b-1), (a+1, b+1), (a-1, b-1), (a+1, b-1), (a-1, b+1)):
                    if 0 <= c[0] < W and 0 <= c[1] < H and c not in seen and px[c][3] >= 128: seen.add(c); stack.append(c)
            out.append(comp)
    return out

def trace(mask_pixels, box):
    """Paths (in the drawing's pixels) around a set of pixels."""
    x0, y0, x1, y1 = box; pad = 4; W, H = x1 - x0 + 1 + 2 * pad, y1 - y0 + 1 + 2 * pad
    # traced at 4x, so a spot a few pixels wide keeps its shape
    S = 4; m = Image.new('RGB', (W, H), 'white'); q = m.load()
    for a, b in mask_pixels: q[a - x0 + pad, b - y0 + pad] = (0, 0, 0)
    m = m.resize((W * S, H * S), Image.NEAREST)
    with tempfile.TemporaryDirectory() as t:
        f, g = os.path.join(t, 'm.png'), os.path.join(t, 'm.svg'); m.save(f)
        vtracer.convert_image_to_svg_py(f, g, colormode='binary', mode='spline', filter_speckle=2, corner_threshold=120,
                                        length_threshold=3.0, max_iterations=10, splice_threshold=60, path_precision=2)
        svg = open(g).read()
    out = []
    for d, tr in re.findall(r'<path d="([^"]+)"[^>]*?transform="translate\(([^)]+)\)"', svg):
        ox, oy = map(float, tr.replace(',', ' ').split())
        # back into the drawing's pixels
        def mv(mt):
            nums = list(map(float, re.findall(r'-?[\d.]+', mt.group(0))))
            return ' '.join(f'{(v + (ox if i % 2 == 0 else oy)) / S + (x0 if i % 2 == 0 else y0) - pad:.2f}' for i, v in enumerate(nums))
        out.append(re.sub(r'-?[\d.]+(?:[ ,]-?[\d.]+)+', mv, d))
    return out

def build(mid):
    im = Image.open(os.path.join(ROOT, 'assets', 'marks_src', f'{mid}.png')).convert('RGBA'); px = im.load()
    tones = TONES[MARKS[mid]]
    if tones == 'shade':
        # A freckle drawn darker is a darker shade of the skin: from 62% skin (the palest drawn) to 30% (the darkest).
        lum = lambda comp: sum(sum(px[p][:3]) for p in comp) / len(comp)
        drawn = [lum(c) for c in components(im) if len(c) >= 6]; lo, hi = min(drawn), max(drawn)
        tones = None
    near = lambda c: min(range(len(tones)), key=lambda i: sum((c[j] - tones[i][0][j]) ** 2 for j in range(3)))
    spots = []
    for comp in components(im):
        if len(comp) < 6: continue
        xs = [p[0] for p in comp]; ys = [p[1] for p in comp]; box = (min(xs), min(ys), max(xs), max(ys))
        c = (sum(xs) / len(xs), sum(ys) / len(ys))
        # a spot past the chin is off the face (the portrait would cut it off), so it is left out
        if TEMPLATE(c)[1] > LM['kid']['fit']['chin'] - 6: continue
        layers = []
        if tones is None:
            p = round(30 + 32 * (lum(comp) - lo) / max(hi - lo, 1))
            style = mix(p, '#3a1206')
            if mid in SOFT:
                # freckles: a lighter shade, and a little see-through, so they are softer
                style = mix(min(p + 14, 80), '#3a1206') + ';opacity:.8'
            spots.append((c, [(style, trace(comp, box))])); continue
        for i, (_, style) in enumerate(tones):
            sel = [p for p in comp if near(px[p][:3]) == i]
            if len(sel) < 4 and i: continue
            # the base tone covers the whole spot, the others sit on it
            layers.append((style, trace(comp if i == 0 else sel, box)))
        spots.append((c, layers))
    for st in ('baby', 'toddler', 'kid', 'adult'):
        inv, k = unmakeup(st); body = []
        for c, layers in spots:
            here = TEMPLATE(c); there, grow = place(here, st); q = inv(there)
            s = UNIT * grow / k
            tr = f'translate({q[0]:.2f} {q[1]:.2f}) scale({s:.5f}) translate({-c[0]:.2f} {-c[1]:.2f})'
            body.append(f'<g transform="{tr}">' + ''.join(f'<path style="{style}" d="{d}"/>' for style, ds in layers for d in ds) + '</g>')
        svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" data-frombirth="1" '
               f'data-mark="{mid}"><g id="art">' + ''.join(body) + '</g></svg>\n')
        open(os.path.join(ROOT, 'assets', 'avatars', 'makeup', f'mark_{st}_{mid}.svg'), 'w').write(svg)
    print(mid, len(spots), 'spot(s)')

for mid in MARKS: build(mid)
