# Kept for grown-up eyes (adult women): kids' eyes have no lashes.
# Cartoon lashes: three chunky, curled, round-tipped flicks at the outer corner of the upper lid, as an overlay.
# Usage: lashes2.py <eye.png> <out.png>
import sys, math
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]
im = Image.open(src).convert('RGBA'); px = im.load(); W, H = im.size
dark = lambda p: p[3] > 128 and sum(p[:3]) < 200
INK = (35, 20, 15, 255); K = 4
big = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
def lid(x0, x1):
    pts = {}
    for x in range(x0, x1):
        y = 690
        while y < 860:
            if dark(px[x, y]):
                e = y
                while e < 880 and dark(px[x, e]): e += 1
                if e - y >= 6: pts[x] = y; break
                y = e
            y += 1
    return pts
def lash(x, y, ang, length, w0, curl):
    # a filled, tapered, curling flick with a round tip
    n = 14; left = []; right = []; tip = None
    for i in range(n + 1):
        t = i / n
        a = ang + curl * t * t
        cx = x + sum(math.cos(ang + curl * (k / n) ** 2) for k in range(i)) * length / n
        cy = y + sum(math.sin(ang + curl * (k / n) ** 2) for k in range(i)) * length / n
        w = w0 * (1 - 0.55 * t)
        nx, ny = -math.sin(a), math.cos(a)
        left.append(((cx + nx * w / 2) * K, (cy + ny * w / 2) * K)); right.append(((cx - nx * w / 2) * K, (cy - ny * w / 2) * K))
        tip = (cx, cy, w)
    d.polygon(left + right[::-1], fill=INK)
    r = tip[2] / 2 * K
    d.ellipse([tip[0] * K - r, tip[1] * K - r, tip[0] * K + r, tip[1] * K + r], fill=INK)
for side, (x0, x1) in (('L', (380, 627)), ('R', (627, 880))):
    top = lid(x0, x1)
    if not top: continue
    xs = sorted(top)
    outer = xs[0] if side == 'L' else xs[-1]; inner = xs[-1] if side == 'L' else xs[0]
    span = abs(inner - outer); sgn = -1 if side == 'L' else 1
    for k, (f, deg, ln) in enumerate(((0.13, 62, 19), (0.24, 40, 21), (0.36, 18, 18))):
        x = round(outer - sgn * span * f); x = min(max(x, xs[0]), xs[-1]); y = top.get(x, min(top.values()))
        ang = math.radians(-90 + sgn * deg)
        lash(x, y + 3, ang, ln, 6.2, sgn * 0.75)
lay = big.resize((W, H), Image.LANCZOS)
res = im.copy(); res.alpha_composite(lay); res.save(out)
