# Copies the drawn marks (1254 x 1254, on assets/clothes_templates/kid_marks_template.png) into assets/marks_src under
# their mark ids, with the placement changes agreed with the artist: the cheek birthmark 70 px higher, the dimples 26 px
# further out and 10 px up, and a right lip mole that is the left one mirrored. Usage: prep.py <upload dir>
import sys, os
from PIL import Image, ImageOps
up = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'marks_src')
SRC = {'mole_lip_left': 'fcb60af4', 'mole_cheek': '58d88809', 'mole_eye': '9a6f5963', 'mole_chin': '32e4c69a',
       'birthmark_cheek': '78c37769', 'birthmark_forehead': 'dcde9b5d', 'dimples': '54aaa7d2',
       'freckles': '253b668e', 'dense_freckles': '9f44366d'}
def shift(im, dx, dy):
    o = Image.new('RGBA', im.size, (0, 0, 0, 0)); o.alpha_composite(im, (max(dx, 0), max(dy, 0)), (max(-dx, 0), max(-dy, 0))); return o
def clean(im):  # the generator's faint haze: anything mostly see-through is dropped
    px = im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            if px[x, y][3] < 128 or sum(px[x, y][:3]) > 600: px[x, y] = (0, 0, 0, 0)  # and the near-white specks
            else: px[x, y] = px[x, y][:3] + (255,)
    return im
ims = {k: clean(Image.open(os.path.join(up, f'{v}-image.png')).convert('RGBA')) for k, v in SRC.items()}
ims['birthmark_cheek'] = shift(ims['birthmark_cheek'], 0, -70)
d = ims['dimples']; W, H = d.size
l = Image.new('RGBA', d.size, (0, 0, 0, 0)); l.paste(d.crop((0, 0, W // 2, H)), (0, 0))
r = Image.new('RGBA', d.size, (0, 0, 0, 0)); r.paste(d.crop((W // 2, 0, W, H)), (W // 2, 0))
ims['dimples'] = shift(l, -26, -10); ims['dimples'].alpha_composite(shift(r, 26, -10))
ims['mole_lip_right'] = shift(ImageOps.mirror(ims['mole_lip_left']), 1, 0)  # mirrored about x 627 (the face's middle)
for k, im in ims.items(): im.save(os.path.join(OUT, f'{k}.png'), optimize=True)
print(sorted(ims))
