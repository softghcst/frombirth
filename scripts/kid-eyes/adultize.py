"""Draws the grown-up eyes from the kid eyes: one drawing per eye shape and gender, for life (js/avatar/curation.js EYE_SHAPES).

    python3 scripts/kid-eyes/adultize.py            then  python3 scripts/build-avatar-manifest.py

Each eye of a kid pair (assets/avatars/eyes/eyes_kid_girl_2N_<shape>.svg, eyes_kid_boy_2N_<shape>.svg; drawn on the kid
template, eyes centred at x 207 and 305, y 312) is moved onto the grown-up template's eye centres and scaled about its own
centre, into eyes_woman_0N_<shape>.svg and eyes_man_0N_<shape>.svg. The renderer then fits those to each grown-up head
(fitTransforms in js/CharacterAvatar.js), as it does every grown-up feature.

The size and place were measured from the grown-up eyes these replaced: the same width (about 65 template units each,
outer corners at x 177), centred where theirs were (x 210.5 and 301.5, y 301), so they sit as far in from the cheeks on
every head. Round is the tallest drawing: at that size its lid crease would run into the brows, so it is drawn a little
smaller and lower, which leaves its crease as far under a typical brow as the others'.
"""
import os, re

EYES = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'avatars', 'eyes')
SHAPES = ['round', 'almond', 'upturned', 'downturned', 'hooded', 'monolid', 'doe', 'deep_set']
KID = {'left': 207.0, 'right': 305.0, 'y': 312.0}
GROWN = {'left': 210.5, 'right': 301.5}
FIT = {'round': (0.98, 304.0)}  # shape: (scale, eye centre y); every other shape:
DEFAULT_FIT = (1.1, 301.0)
TOK = re.compile(r'[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?')


def move(d, k, cy):
    """Each subpath goes with the eye it lies on (left of the centre line or right of it)."""
    subs, cur = [], []
    for t in TOK.findall(d):
        if t in 'Mm' and cur:
            subs.append(cur)
            cur = []
        cur.append(t)
    if cur:
        subs.append(cur)
    out = []
    for sp in subs:
        if any(t.isalpha() and t not in 'MLCQZ' for t in sp):
            raise SystemExit('only absolute M, L, C, Q and Z are handled')
        nums = [float(t) for t in sp if not t.isalpha()]
        xs = nums[0::2]
        side = 'left' if sum(xs) / len(xs) < 256 else 'right'
        res, i = [], 0
        for t in sp:
            if t.isalpha():
                res.append(t)
                i = 0
                continue
            v = float(t)
            res.append(f'{GROWN[side] + k * (v - KID[side]):.2f}' if i % 2 == 0 else f'{cy + k * (v - KID["y"]):.2f}')
            i += 1
        out.append(' '.join(res))
    return ' '.join(out)


for n, shape in enumerate(SHAPES, 1):
    k, cy = FIT.get(shape, DEFAULT_FIT)
    for kid, grown in (('girl', 'woman'), ('boy', 'man')):
        src = open(os.path.join(EYES, f'eyes_kid_{kid}_2{n}_{shape}.svg'), encoding='utf-8').read()
        svg = re.sub(r' d="([^"]*)"', lambda m: f' d="{move(m.group(1), k, cy)}"', src)
        svg = re.sub(r'data-source-viewbox="[^"]*"', 'data-source-viewbox="0 0 512 512"', svg)
        open(os.path.join(EYES, f'eyes_{grown}_0{n}_{shape}.svg'), 'w', encoding='utf-8').write(svg)
        print(f'eyes_{grown}_0{n}_{shape}')
