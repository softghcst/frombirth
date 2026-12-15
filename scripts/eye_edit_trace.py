# Turns an edited eye picture (assets/eyes_png/edit/<shape>.png, written by scripts/eye_edit.mjs) back into the game
# eye assets/avatars/eyes/eyes_woman_<shape>.svg. Each pixel is read as the part whose edit colour it is closest to
# (frames.json: white, iris, iris shade, outline, shine); each part is traced into smooth shapes and stacked in the
# eye's order (white, iris, shade, outline, shine), in the eye's own frame, with the eye's own crease kept as it is.
# Each part keeps its live colour (the person's eye colour, the whites, the outline that thickens on deep skin).
#
#     python scripts/eye_edit_trace.py <shape> [...]     (EYE_SRC=<png> EYE_OUT=<svg> trace a test picture instead)
import os, re, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
F = json.load(open(os.path.join(ROOT, 'assets', 'eyes_png', 'edit', 'frames.json')))
ORDER = ['white', 'iris', 'shade', 'ink', 'shine']

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def trace_mask(mask):
    # the lash tracer's smooth outline tracing, on a 0/255 mask
    import importlib.util
    spec = importlib.util.spec_from_file_location('lash_trace', os.path.join(ROOT, 'scripts', 'lashes', 'trace.py'))
    T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)  # scripts/lashes/trace.py
    return T.trace(Image.fromarray((mask * 255).astype(np.uint8), 'L'))

for name in sys.argv[1:]:
    fr = F['eyes'][name]; eye_id = fr['id']
    src = os.path.join(ROOT, 'assets', 'avatars', 'eyes', f'{eye_id}.svg'); old = open(src).read()
    styles = {}
    for st in re.findall(r'style="([^"]*)"', old):
        if 'skin-color' in st: continue
        if 'eye-white' in st: styles['white'] = st
        elif 'color-mix(in srgb,var(--eye-color' in st: styles['shade'] = st
        elif 'var(--eye-color' in st: styles['iris'] = st
        elif st == 'fill:#f5e3ce': styles['shine'] = st
        elif 'line-ink' in st: styles['ink'] = st
    crease = re.findall(r'<path[^>]*var\(--skin-color[^>]*/>', old)
    im = np.asarray(Image.open(os.environ.get('EYE_SRC') or os.path.join(ROOT, 'assets', 'eyes_png', 'edit', f'{name}.png')).convert('RGBA').resize((fr['width'], fr['height'])), float)
    rgb, a = im[..., :3], im[..., 3]
    pal = np.stack([hexrgb(F['colours'][k]) for k in ORDER])
    near = np.argmin(((rgb[..., None, :] - pal) ** 2).sum(-1), -1)
    solid = a >= 128
    part = {k: solid & (near == i) for i, k in enumerate(ORDER)}
    eye = solid
    # each layer reaches under the layers drawn over it, so no seams show between them
    grow = lambda m, n: ndi.binary_dilation(m, iterations=n)
    layer = {
        'white': grow(part['white'] | part['iris'] | part['shade'] | part['shine'], 3) & eye,
        'iris': grow(part['iris'] | part['shade'] | (part['shine'] & grow(part['iris'] | part['shade'], 6)), 3) & (eye & ~part['white']),
        'shade': part['shade'], 'ink': part['ink'], 'shine': part['shine'],
    }
    vx, vy, vw, vh = fr['viewBox']; u = vw / fr['width']
    body = []
    for k in ORDER:
        m = ndi.binary_opening(layer[k], iterations=1) if k in ('white', 'iris') else layer[k]
        if not m.any(): continue
        paths = trace_mask(m)
        # into the eye's own coordinates (paths are absolute M/C/Z), so the file reads like the others
        def place(d):
            n = iter(re.findall(r'-?\d+\.?\d*|[A-Za-z]', d)); out = []
            for t in n:
                if t.isalpha(): out.append(t); continue
                out.append(f'{float(t) * u + vx:.2f} {float(next(n)) * u + vy:.2f}')
            return ' '.join(out)
        body.extend(f'<path style="{styles[k]}" d="{place(d)}"/>' for d in paths)
    # the crease sits behind everything, as before
    svg = re.sub(r'<g id="art">[\s\S]*</g>\s*</svg>', '<g id="art">' + ''.join(crease) + ''.join(body) + '</g></svg>', old)
    open(os.environ.get('EYE_OUT') or src, 'w').write(svg)
    print(name, {k: int(layer[k].sum()) for k in ORDER})
