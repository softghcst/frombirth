#!/usr/bin/env python3
"""Prepare the supplied scrapbook artwork for the landing page.

The supplied PNGs are the masters. Nothing is redrawn: each one is only cropped to its artwork (with a margin so the
painted shadows stay), scaled to a size that is sharp on a phone, and saved as WebP. Also:
  - the sticker sheet is split into its five stickers;
  - the two empty Polaroids (Design a Life, the saved-life card) each give a mask of the photo window, taken from the
    window's own pixels, so a portrait shows only where the empty photo was (the pencil and the tape stay on top).

The buttons and the life card are also made longer (to the proportions of the agreed design), by showing a stretch of
their own plain middle twice: see widen(). Their ends (the dice, the Polaroids, the pencil, the tape, the icons) are
untouched.

Usage: python3 scripts/build-scrapbook-assets.py <folder with the supplied PNGs>
Writes assets/scrapbook/ and prints the geometry the CSS uses (in percent of each cropped image).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'scrapbook'
OUT.mkdir(parents=True, exist_ok=True)
geometry = {}


def bbox(im, threshold=10):
    return im.split()[3].point(lambda v: 255 if v > threshold else 0).getbbox()


def crop(im, margin=3):
    x0, y0, x1, y1 = bbox(im)
    return im.crop((max(0, x0 - margin), max(0, y0 - margin), min(im.width, x1 + margin), min(im.height, y1 + margin))), (max(0, x0 - margin), max(0, y0 - margin))


def save(im, name, width, quality=84):
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / name, 'WEBP', quality=quality, method=6)
    geometry[name] = {'w': im.width, 'h': im.height, 'ratio': round(im.width / im.height, 4)}
    return im


def photo_window(im, seed, tolerance=90):
    """The empty photo of a Polaroid: the pixels like the seed's, grown from it; holes closed, edges softened."""
    rgb = im.convert('RGB')
    px = rgb.load()
    w, h = rgb.size
    c0 = px[seed]
    seen = {seed}
    stack = [seed]
    while stack:
        x, y = stack.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen:
                p = px[nx, ny]
                if abs(p[0] - c0[0]) + abs(p[1] - c0[1]) + abs(p[2] - c0[2]) < tolerance:
                    seen.add((nx, ny))
                    stack.append((nx, ny))
    mask = Image.new('L', (w, h), 0)
    mp = mask.load()
    for x, y in seen:
        mp[x, y] = 255
    # Close the speckles the paper grain leaves, then soften the edge by a pixel.
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    return mask


def widen(im, ratio, start, end, overlap=40):
    """Make a long, flat piece (a button, the life card) longer, to `ratio` (width / height), without stretching it:
    a stretch of its own plain middle (between `start` and `end`, as shares of its width) is shown twice. The length
    repeated is the one, near what is needed, at which the texture (gingham, stitches, paper) lines up with itself, and
    the join is faded over `overlap` pixels, so it does not show. Everything left of the middle keeps its place."""
    w, h = im.size
    want = round(h * ratio) - w
    if want <= 0:
        return im, 0
    a = np.asarray(im).astype(np.float32)
    m = round(start * w)
    limit = round(end * w) - overlap - m
    best = None
    for d in range(max(overlap, want - round(.06 * w)), min(limit, want + round(.06 * w)) + 1):
        diff = np.abs(a[:, m + d:m + d + overlap] - a[:, m:m + overlap]).mean()
        if best is None or diff < best[0]:
            best = (diff, d)
    assert best, f'not enough plain middle to lengthen this piece ({want}px wanted)'
    d = best[1]
    out = np.zeros((h, w + d, 4), np.float32)
    out[:, :m + d] = a[:, :m + d]
    out[:, m + d + overlap:] = a[:, m + overlap:]
    t = (np.arange(overlap, dtype=np.float32) + 1) / (overlap + 1)
    out[:, m + d:m + d + overlap] = a[:, m + d:m + d + overlap] * (1 - t)[None, :, None] + a[:, m:m + overlap] * t[None, :, None]
    return Image.fromarray(out.round().clip(0, 255).astype(np.uint8), 'RGBA'), d


def card_like(name, out, width, seed=None, longer=None):
    im = Image.open(SRC / name).convert('RGBA')
    cropped, (ox, oy) = crop(im)
    if longer:
        cropped, _ = widen(cropped, *longer)
    info = {}
    if seed:
        mask = photo_window(im, seed)
        mx0, my0, mx1, my1 = mask.getbbox()
        # Where the photo window sits, in percent of the cropped artwork.
        info = {'left': round((mx0 - ox) / cropped.width * 100, 3), 'top': round((my0 - oy) / cropped.height * 100, 3),
                'width': round((mx1 - mx0) / cropped.width * 100, 3), 'height': round((my1 - my0) / cropped.height * 100, 3)}
        m = mask.crop((mx0, my0, mx1, my1))
        m = m.resize((m.width // 2, m.height // 2), Image.LANCZOS)
        alpha = Image.new('RGBA', m.size, (0, 0, 0, 0))
        alpha.putalpha(m)
        alpha.save(OUT / out.replace('.webp', '-photo.png'), optimize=True)
    save(cropped, out, width)
    if info:
        geometry[out]['photo'] = info


header = Image.open(SRC / 'header.png').convert('RGB')
save(header, 'header.webp', 1240, quality=82)
# The paper repeats down the page, so it is made into a seamless tile: four rings long (the rings are about 360px
# apart, at 151, 506, 866 and 1230; the fifth, at 1596, is where the next tile's first one falls), with its last
# rows faded into its first, so neither the paper's shading nor the spine shows a line where one tile meets the next.
master = Image.open(SRC / 'page_background.png').convert('RGB')
TILE, BLEND = 1445, 100
page = master.crop((0, 0, master.width, TILE))
for y in range(BLEND):
    w = y / BLEND  # 0 at the top (all continuation), 1 at the end of the blend (all the tile's own row)
    row = Image.blend(master.crop((0, TILE + y, master.width, TILE + y + 1)), master.crop((0, y, master.width, y + 1)), w)
    page.paste(row, (0, y))
save(page, 'page.webp', 887, quality=80)

# The binder by itself (the spine and its rings, cut from the page): laid over the torn paper, so the paper is tucked
# under the binding. Everything that is not plain paper next to the spine is kept, at the page's own size.
SPINE_EDGE, RING_REACH = 43, 120
spine = Image.new('RGBA', (RING_REACH, page.height), (0, 0, 0, 0))
pp, sp = page.load(), spine.load()
def gold(c):
    return 120 < c[0] < 232 and 60 < c[1] < 190 and c[2] < 70 and c[0] - c[2] > 110


# The rows a ring crosses onto the paper (a band around each), found by its gold.
ringish = [sum(gold(pp[x, y]) for x in range(SPINE_EDGE + 4, 100)) > 4 for y in range(page.height)]
band = [any(ringish[max(0, y - 14):y + 15]) for y in range(page.height)]
for y in range(page.height):
    ref = [pp[x, y] for x in range(RING_REACH + 4, RING_REACH + 24)]
    paper = tuple(sorted(c[i] for c in ref)[len(ref) // 2] for i in range(3))
    for x in range(RING_REACH):
        c = pp[x, y]
        if x < SPINE_EDGE:
            a = 255
        elif x < SPINE_EDGE + 3:
            a = 200 - (x - SPINE_EDGE) * 60      # the spine's own soft edge
        elif band[y] and x < 104:
            d = abs(c[0] - paper[0]) + abs(c[1] - paper[1]) + abs(c[2] - paper[2])
            a = max(0, min(255, (d - 66) * 5))
        else:
            a = 0
        sp[x, y] = (*c, a)
# Fill the speckles inside each ring, keep its outline soft.
alpha = spine.split()[3].filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
spine.putalpha(alpha)
spine.save(OUT / 'page-binder.webp', 'WEBP', quality=86, method=6)
geometry['page-binder.webp'] = {'w': spine.width, 'h': spine.height, 'share_of_page': round(RING_REACH / page.width, 5),
                                'spine_edge': round(SPINE_EDGE / page.width, 5)}

card_like('button_random_life.png', 'button-random.webp', 1200, longer=(5.44, .36, .84))
card_like('button_design_life.png', 'button-design.webp', 1200, seed=(380, 400), longer=(5.8, .36, .8))
card_like('button_world.png', 'button-world.webp', 640, longer=(4.45, .4, .9))
card_like('button_settings.png', 'button-settings.webp', 640, longer=(4.23, .42, .9))
card_like('button_continue.png', 'button-continue.webp', 420)
card_like('saved_life_card.png', 'life-card.webp', 1200, seed=(270, 330), longer=(4.5, .27, .72))
card_like('cloud_sync.png', 'cloud-sync.webp', 1080)
card_like('your_lives_banner.png', 'your-lives.webp', 720)
card_like('decoration_leaves.png', 'leaves.webp', 420)
card_like('decoration_crayons.png', 'crayons.webp', 420)
card_like('decoration_torn_paper.png', 'torn-paper.webp', 200)

# The sticker sheet: five stickers side by side, split at the clear columns between them.
sheet = Image.open(SRC / 'sticker_sheet.png').convert('RGBA')
alpha = sheet.split()[3]
cols = [any(alpha.getpixel((x, y)) > 200 for y in range(0, sheet.height, 2)) for x in range(sheet.width)]
runs, start = [], None
for x, on in enumerate(cols + [False]):
    if on and start is None:
        start = x
    elif not on and start is not None:
        if x - start > 40:
            runs.append((start, x))
        start = None
names = ['star', 'rainbow', 'ball', 'flower', 'heart']
assert len(runs) == 5, runs
# Each sticker keeps its soft shadow: the cut is halfway between one sticker's solid edge and the next one's.
cuts = [0] + [(runs[i][1] + runs[i + 1][0]) // 2 for i in range(len(runs) - 1)] + [sheet.width]
for name, x0, x1 in zip(names, cuts, cuts[1:]):
    piece = sheet.crop((x0, 0, x1, sheet.height))
    piece, _ = crop(piece, margin=6)
    save(piece, f'sticker-{name}.webp', 240)

print(json.dumps(geometry, indent=1))
