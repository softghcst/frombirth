# Copies the drawn marks (1254 x 1254, on assets/clothes_templates/kid_marks_template.png) into assets/marks_src under
# their mark ids, with the placement changes agreed with the artist: the cheek birthmark 70 px higher, the dimples 26 px
# further out and 10 px up, a right lip mole that is the left one mirrored, both freckles 45 px up (across the bridge of
# the nose), and on the lots of freckles, the spots on the nose 20 px higher again and those on the chin 45 px. Usage: prep.py <upload dir>
import sys, os
from PIL import Image, ImageOps, ImageFilter
up = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'marks_src')
SRC = {'mole_lip_left': 'fcb60af4', 'mole_cheek': '58d88809', 'mole_eye': '9a6f5963', 'mole_chin': '32e4c69a',
       'birthmark_cheek': '78c37769', 'birthmark_forehead': 'dcde9b5d', 'dimples': '54aaa7d2',
       'freckles': '253b668e', 'dense_freckles': '9f44366d', 'vitiligo_1': '4385b750', 'vitiligo_2': '8e5f05fb',
       'vitiligo_3': '413fe7c7', 'vitiligo_4': 'e7ee9b34', 'vitiligo_5': 'd55a9d93', 'vitiligo_6': '391240f0'}
def shift(im, dx, dy):
    o = Image.new('RGBA', im.size, (0, 0, 0, 0)); o.alpha_composite(im, (max(dx, 0), max(dy, 0)), (max(-dx, 0), max(-dy, 0))); return o
def clean(im, light=False):  # the generator's faint haze: anything mostly see-through is dropped
    px = im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            if px[x, y][3] < 128 or (not light and sum(px[x, y][:3]) > 600): px[x, y] = (0, 0, 0, 0)  # and near-white specks
            else: px[x, y] = px[x, y][:3] + (255,)
    return im
ims = {k: clean(Image.open(os.path.join(up, f'{v}-image.png')).convert('RGBA'), k.startswith('vitiligo')) for k, v in SRC.items()}
ims['birthmark_cheek'] = shift(ims['birthmark_cheek'], 0, -70)
d = ims['dimples']; W, H = d.size
l = Image.new('RGBA', d.size, (0, 0, 0, 0)); l.paste(d.crop((0, 0, W // 2, H)), (0, 0))
r = Image.new('RGBA', d.size, (0, 0, 0, 0)); r.paste(d.crop((W // 2, 0, W, H)), (W // 2, 0))
ims['dimples'] = shift(l, -26, -10); ims['dimples'].alpha_composite(shift(r, 26, -10))
ims['freckles'] = shift(ims['freckles'], 0, -45)
def spots(im, move):
    # each spot moved by move(its centre) (dx, dy)
    W, H = im.size; px = im.load(); seen = set(); o = Image.new('RGBA', im.size, (0, 0, 0, 0)); q = o.load()
    for y in range(H):
        for x in range(W):
            if px[x, y][3] < 128 or (x, y) in seen: continue
            st, c = [(x, y)], []; seen.add((x, y))
            while st:
                a, b = st.pop(); c.append((a, b))
                for n in ((a+1, b), (a-1, b), (a, b+1), (a, b-1), (a+1, b+1), (a-1, b-1), (a+1, b-1), (a-1, b+1)):
                    if 0 <= n[0] < W and 0 <= n[1] < H and n not in seen and px[n][3] >= 128: seen.add(n); st.append(n)
            dx, dy = move(sum(p[0] for p in c) / len(c), sum(p[1] for p in c) / len(c))
            for a, b in c:
                if 0 <= a + dx < W and 0 <= b + dy < H: q[a + dx, b + dy] = px[a, b]
    return o
NOSE = lambda x, y: 565 <= x <= 690 and 835 <= y <= 905  # the spots on the nose, as drawn
ims['dense_freckles'] = spots(ims['dense_freckles'], lambda x, y: (0, -45 - (20 if NOSE(x, y) else 45 if y > 1050 else 0)))
def patch(im, box, k, to):
    """The patch inside box made k times its size and centred on to (the rest left where it is)."""
    x0, y0, x1, y1 = box; part = im.crop((x0, y0, x1 + 1, y1 + 1)); rest = im.copy()
    rest.paste((0, 0, 0, 0), (x0, y0, x1 + 1, y1 + 1))
    part = part.resize((max(1, round(part.width * k)), max(1, round(part.height * k))), Image.LANCZOS)
    rest.alpha_composite(part, (round(to[0] - part.width / 2), round(to[1] - part.height / 2))); return rest
# vitiligo, as agreed: 1 the big patch half the size and onto the right cheek; 4 30 px up; 5 the patches at the sides
# smaller and onto the face; 6 45 px up
ims['vitiligo_1'] = patch(ims['vitiligo_1'], (774, 659, 1000, 1127), 0.5, (795, 915))
ims['vitiligo_4'] = shift(ims['vitiligo_4'], 0, -30)
for box, to in (((342, 551, 450, 766), (440, 625)), ((820, 584, 942, 818), (814, 640)), ((318, 774, 387, 892), (428, 850)),
                ((845, 806, 907, 910), (826, 850)), ((393, 933, 467, 1005), (452, 960))):
    ims['vitiligo_5'] = patch(ims['vitiligo_5'], box, 0.7, to)
ims['vitiligo_6'] = shift(ims['vitiligo_6'], 0, -45)
for i in range(1, 7):
    # each patch has lost its colour fully in the middle, partly at its edges (the outer 8 px, and all of a small patch)
    k = f'vitiligo_{i}'; a = ims[k].split()[3].point(lambda v: 255 if v >= 128 else 0)
    core = a.filter(ImageFilter.MinFilter(17)); o = Image.new('RGBA', a.size, (0, 0, 0, 0))
    o.paste((0xf6, 0xe2, 0xd3, 255), mask=a); o.paste((0xff, 0xff, 0xff, 255), mask=core); ims[k] = o
ims['mole_lip_right'] = shift(ImageOps.mirror(ims['mole_lip_left']), 1, 0)  # mirrored about x 627 (the face's middle)
for k, im in ims.items(): im.save(os.path.join(OUT, f'{k}.png'), optimize=True)
print(sorted(ims))
