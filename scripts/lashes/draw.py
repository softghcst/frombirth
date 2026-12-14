# Draws lashes in code (no drawing needed): smooth tapered strokes that grow out of each eye's measured upper lid
# (measurements.json), so every eye shape gets the same lashes, following its own lid. They are drawn in the template's
# pixels, then taken into the eye drawing's own frame the same way trace.py does, so they sit on the lid on every head.
# Usage: python draw.py <shape> [...]   (LASH_OUT=<file> writes a test file instead of the game's one)
import os, sys, json, math
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
M = json.load(open(os.path.join(ROOT, 'assets', 'clothes_templates', 'lashes', 'measurements.json')))
INK = '#23140f'

# The look (template pixels; an eye is about 400 wide, its lid line about 30 thick).
# Each lash: where on the lid it grows (0 = outer corner, 1 = inner corner), its length, how far it leans toward the
# outer corner (degrees from straight out of the lid), and how much it curls toward the outer corner.
LASHES = [(0.07, 74, 46, 0.16), (0.17, 68, 36, 0.15), (0.28, 60, 26, 0.14), (0.40, 50, 16, 0.12), (0.52, 40, 8, 0.10)]
BASE = 17     # how wide a lash is where it meets the lid
SINK = 9      # how far its root goes into the lid line, so it grows out of it rather than sitting on it
TIP = 1.2     # how wide the tip stays

def inverse(m):
    a, b, c, d, e, f = m; det = a * d - b * c
    return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det]
def times(m, n):
    a, b, c, d, e, f = n; A, B, C, D, E, F = m
    return [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]

def lid_curve(eye):
    # the measured top of the lid line, outer corner to inner corner, as a list of points with running length
    pts = [tuple(eye['outer'])] + [tuple(p) for p in eye['lid']] + [tuple(eye['inner'])]
    pts.sort(key=lambda p: abs(p[0] - eye['outer'][0]))
    acc = [0.0]
    for a, b in zip(pts, pts[1:]): acc.append(acc[-1] + math.dist(a, b))
    return pts, acc

def at(pts, acc, t):
    s = t * acc[-1]
    for i in range(len(pts) - 1):
        if acc[i + 1] >= s:
            f = (s - acc[i]) / max(acc[i + 1] - acc[i], 1e-9)
            a, b = pts[i], pts[i + 1]
            # a smoothed tangent from the neighbours
            p0, p1 = pts[max(i - 1, 0)], pts[min(i + 2, len(pts) - 1)]
            return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f), (p1[0] - p0[0], p1[1] - p0[1])
    return pts[-1], (pts[-1][0] - pts[-2][0], pts[-1][1] - pts[-2][1])

def rot(v, deg, outward):
    # turns v by deg toward the outer corner
    r = math.radians(deg)
    for sg in (1, -1):
        c, sn = math.cos(sg * r), math.sin(sg * r)
        w = (v[0] * c - v[1] * sn, v[0] * sn + v[1] * c)
        if deg == 0 or (w[0] - v[0]) * outward > 0: return w
    return v

def lash(base, normal, outward, length, lean, curl):
    # walks out of the lid along a curve that keeps turning toward the outer corner (the curl), and gets thinner
    N = 24; step = length / N
    x, y = base[0] - normal[0] * SINK, base[1] - normal[1] * SINK
    spine = [(x, y)]
    # the root goes straight out through the lid line, then the lash follows its lean and curls
    for i in range(1, N + 1):
        s = i / N
        d = rot(normal, lean * min(1, s * 2.2) + curl * 120 * s * s, outward)
        L = (length + SINK) / N
        x, y = x + d[0] * L, y + d[1] * L; spine.append((x, y))
    left, right = [], []
    for i, p in enumerate(spine):
        q = spine[min(i + 1, N)]; r0 = spine[max(i - 1, 0)]
        tx, ty = q[0] - r0[0], q[1] - r0[1]; L = math.hypot(tx, ty) or 1
        s = i / N; w = TIP + (BASE - TIP) * (1 - s) ** 1.15
        px, py = -ty / L * w / 2, tx / L * w / 2
        left.append((p[0] + px, p[1] + py)); right.append((p[0] - px, p[1] - py))
    poly = left + right[::-1]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in poly) + 'Z'

for shape in sys.argv[1:]:
    m = M[shape]; vx, vy, vw, _ = m['viewBox']; u = vw / 1254
    pic = [u, 0, 0, u, vx, vy]
    body = []
    for side in ('left', 'right'):
        eye = m[side]; pts, acc = lid_curve(eye)
        outward = -1 if eye['outer'][0] < eye['inner'][0] else 1
        paths = []
        for t, length, lean, curl in LASHES:
            p, (tx, ty) = at(pts, acc, t)
            L = math.hypot(tx, ty) or 1; nx, ny = -ty / L, tx / L
            if ny > 0: nx, ny = -nx, -ny          # the normal that points up, away from the eye
            paths.append(lash(p, (nx, ny), outward, length, lean, curl))
        t = times(inverse(m['place'][side]), pic)
        body.append(f'<g transform="matrix({" ".join(f"{v:.6f}" for v in t)})" fill="{INK}">' + ''.join(f'<path d="{d}"/>' for d in paths) + '</g>')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" data-frombirth="1" '
           f'data-lashes="{shape}"><g id="art">' + ''.join(body) + '</g></svg>\n')
    open(os.environ.get('LASH_OUT', '').replace('{shape}', shape) or os.path.join(ROOT, 'assets', 'avatars', 'lashes', f'lashes_woman_{shape}.svg'), 'w').write(svg)
    print(shape, 'drawn')
