# Traces drawn lashes (assets/lashes_src/<shape>.png, drawn on assets/clothes_templates/lashes/woman_lashes_<shape>.png)
# into assets/avatars/lashes/lashes_woman_<shape>.svg, in the eye drawing's own frame: each lash on the picture's left
# half is taken back through the left eye's placement (measurements.json), each on the right through the right eye's,
# so the game draws the lashes exactly where the eyes are, on every head. Usage: python trace.py <shape> [...]
import os, re, sys, json, tempfile
from PIL import Image
import vtracer
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
M = json.load(open(os.path.join(ROOT, 'assets', 'clothes_templates', 'lashes', 'measurements.json')))
INK = '#23140f'
# how far each shape's lashes are raised from where they were drawn (picture pixels), as agreed
RAISE = {}

def inverse(m):
    a, b, c, d, e, f = m; det = a * d - b * c
    return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det]
def times(m, n):  # m after n
    a, b, c, d, e, f = n; A, B, C, D, E, F = m
    return [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]

def trace(mask):
    S = 2; W, H = mask.size; m = mask.resize((W * S, H * S), Image.LANCZOS).point(lambda v: 0 if v > 127 else 255).convert('RGB')
    with tempfile.TemporaryDirectory() as t:
        f, g = os.path.join(t, 'm.png'), os.path.join(t, 'm.svg'); m.save(f)
        vtracer.convert_image_to_svg_py(f, g, colormode='binary', mode='spline', filter_speckle=8, corner_threshold=60,
                                        length_threshold=4.0, max_iterations=10, splice_threshold=45, path_precision=2)
        svg = open(g).read()
    out = []
    for d, tr in re.findall(r'<path d="([^"]+)"[^>]*?transform="translate\(([^)]+)\)"', svg):
        ox, oy = map(float, tr.replace(',', ' ').split())
        def mv(mt):
            nums = list(map(float, re.findall(r'-?[\d.]+', mt.group(0))))
            return ' '.join(f'{(v + (ox if i % 2 == 0 else oy)) / S:.1f}' for i, v in enumerate(nums))
        out.append(re.sub(r'-?[\d.]+(?:[ ,]-?[\d.]+)+', mv, d))
    return out

for shape in (sys.argv[1:] if __name__ == '__main__' else []):
    m = M[shape]; im = Image.open(os.environ.get('LASH_SRC') or os.path.join(ROOT, 'assets', 'lashes_src', f'{shape}.png')).convert('RGBA')
    # the generator sometimes returns a slightly different size: brought back to the template's frame
    if im.size != (1254, 1254): im = im.resize((1254, 1254), Image.LANCZOS)
    W = im.width; k = W / 1254
    # the lashes: dark and solid (a white or see-through background is dropped)
    px = im.load(); mask = Image.new('L', im.size, 0); q = mask.load()
    for y in range(im.height):
        for x in range(W):
            r, g, b, a = px[x, y]
            if a >= 128 and r + g + b < 330: q[x, y] = 255
    vx, vy, vw, _ = m['viewBox']; u = vw / W
    up = float(os.environ.get('LASH_RAISE', RAISE.get(shape, 0)))
    pic = [u, 0, 0, u, vx, vy - up * u]  # the picture's pixels -> the portrait's units
    body = []
    for side, x0, x1 in (('left', 0, W // 2), ('right', W // 2, W)):
        half = Image.new('L', im.size, 0); half.paste(mask.crop((x0, 0, x1, im.height)), (x0, 0))
        if not half.getbbox(): continue
        t = times(inverse(m['place'][side]), pic)
        body.append(f'<g transform="matrix({" ".join(f"{v:.6f}" for v in t)})" fill="{INK}">' + ''.join(f'<path d="{d}"/>' for d in trace(half)) + '</g>')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" data-frombirth="1" '
           f'data-lashes="{shape}"><g id="art">' + ''.join(body) + '</g></svg>\n')
    open(os.environ.get('LASH_OUT') or os.path.join(ROOT, 'assets', 'avatars', 'lashes', f'lashes_woman_{shape}.svg'), 'w').write(svg)
    print(shape, sum(b.count('<path') for b in body), 'lash shapes')
