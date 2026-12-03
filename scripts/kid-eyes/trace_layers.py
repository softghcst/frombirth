# Traces a snapped kid eye (few exact colors) one color at a time and stacks the layers in a fixed order: whites, iris
# shades (lightest first), ink, catchlights. The lower layers are grown a little so they reach under the next, leaving no
# gaps and nothing under the pupil but iris. Usage: trace_layers.py <snapped.png> <out.svg> <work dir>
import sys, os, re
from collections import Counter
from PIL import Image, ImageFilter, ImageDraw
import vtracer
src, out, work = sys.argv[1:4]
K = 2
im = Image.open(src).convert('RGBA'); W, H = im.size; px = im.load()
cols = Counter(px[x, y][:3] for x in range(W) for y in range(H) if px[x, y][3] > 127)
pal = [c for c, n in cols.items() if n > 30]
lum = lambda c: sum(c)
warm = lambda c: c[0] - c[2] >= 35
white = [c for c in pal if lum(c) > 720 and not warm(c)]
shine = [c for c in pal if lum(c) > 520 and c not in white]
ink = [c for c in pal if lum(c) < 150 and not warm(c)]
iris = sorted([c for c in pal if c not in white + shine + ink], key=lum, reverse=True)
order = [(c, True) for c in white] + [(c, True) for c in iris] + [(c, False) for c in ink] + [(c, False) for c in shine]
paths = []

def fill_holes(m, max_area, keep=None):
    """Fills the holes of a mask (background not reachable from its border); with max_area, only holes up to that size.
    A hole for which keep(its pixels) is true is left open."""
    W, H = m.size
    inv = m.point(lambda v: 0 if v else 255)
    ImageDraw.floodfill(inv, (0, 0), 128)
    p = inv.load(); mp = m.copy(); q = mp.load()
    seen = set()
    for y in range(H):
        for x in range(W):
            if p[x, y] != 255 or (x, y) in seen: continue
            comp = []; stack = [(x, y)]; seen.add((x, y))
            while stack:
                a, b = stack.pop(); comp.append((a, b))
                for c, d in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                    if 0 <= c < W and 0 <= d < H and p[c, d] == 255 and (c, d) not in seen:
                        seen.add((c, d)); stack.append((c, d))
            if (max_area is None or len(comp) <= max_area) and not (keep and keep(comp)):
                for a, b in comp: q[a, b] = 255
    return mp
def hull(points):
    """The convex hull of a set of points (monotone chain)."""
    pts = sorted(set(points))
    if len(pts) < 3: return pts
    cross = lambda o, a, b: (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, hi = [], []
    for q in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], q) <= 0: hi.pop()
        hi.append(q)
    return lo[:-1] + hi[:-1]

def iris_underlay():
    """A solid iris under each eye's iris shades: the convex hull of its iris (a circle clipped by the lids is convex),
    so the iris shades never leave a gap under the pupil where the background would show as a pale ring."""
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for a, b in ((0, W // 2), (W // 2, W)):
        # Only the iris itself: thin strays of its color (a snapped line edge at a lid's corner) are opened away first,
        # or the hull would reach out to them as a wedge.
        im_ = Image.new('L', (W, H), 0); ip = im_.load()
        for y in range(H):
            for x in range(a, b):
                if px[x, y][3] > 127 and px[x, y][:3] in iris: ip[x, y] = 255
        op = im_.filter(ImageFilter.MinFilter(7)).load()
        pts = [(x, y) for y in range(H) for x in range(a, b) if op[x, y]]
        if len(pts) > 2: d.polygon(hull(pts), fill=255)
    return m

# The underlay goes in just before the iris shades, in the main (most used) iris shade.
main_iris = max(iris, key=lambda c: cols[c]) if iris else None
if main_iris: order.insert(len(white), (main_iris, 'under'))

for i, (c, grow) in enumerate(order):
    m = Image.new('L', (W, H), 0); mp = m.load()
    if grow == 'under':
        m = iris_underlay()
    else:
      for y in range(H):
        for x in range(W):
            p = px[x, y]
            if p[3] > 127 and p[:3] == c: mp[x, y] = 255
    # Solid underneath: fill the holes left where the layers above sit (the iris in the whites, the pupil in the
    # iris), so where two layers' edges do not quite meet, the one below shows, never the background or a pale ring.
    # Every layer is traced without holes (the manifest build paints a hole as a white shape, which showed as a pale ring
    # in a pupil); a hole's colour is drawn by the layer above it anyway.
    # Lower layers: every hole. The ink layer: only small ones (its lid and lower lid lines enclose the whole eye).
    # A small white of the eye shut in by the lid lines (a narrow eye's) is a hole in the ink that must stay open.
    whites = lambda comp: sum(1 for a, b in comp if px[a, b][3] > 127 and px[a, b][:3] in white) * 2 > len(comp)
    m = fill_holes(m, None if grow else 600, None if grow else whites)
    if grow:
        m = m.filter(ImageFilter.MaxFilter(5))
    big = m.resize((W * K, H * K), Image.BICUBIC).filter(ImageFilter.GaussianBlur(K * 0.8)).point(lambda v: 0 if v > 127 else 255)
    f = os.path.join(work, f'layer{i}.png'); g = os.path.join(work, f'layer{i}.svg')
    big.convert('RGB').save(f)
    vtracer.convert_image_to_svg_py(f, g, colormode='binary', mode='spline', filter_speckle=6, corner_threshold=90,
                                    length_threshold=6.0, max_iterations=10, splice_threshold=60, path_precision=1)
    hexc = '#%02x%02x%02x' % c
    for d, tr in re.findall(r'<path d="([^"]+)"[^>]*?transform="([^"]+)"', open(g).read()):
        paths.append(f'<path d="{d}" fill="{hexc}" transform="{tr}"/>')
    print('layer', i, hexc, 'grown' if grow else '', len(paths))
open(out, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*K}" height="{H*K}" viewBox="0 0 {W*K} {H*K}">' + ''.join(paths) + '</svg>\n')
